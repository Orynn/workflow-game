import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EFFORT, EFFORT_MAX, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import type { VueCombat } from '../src/ui/combat'
import type { Reglages } from '../src/ui/stockage'
import { CLES, dictionnaire } from '../src/ui/textes'

const reglages = (langue: 'fr' | 'en'): Reglages => ({ fiches: [], groupe: [], rencontre: 'pont', difficulte: 'modérée', libre: [], partie: null, depart: null, rapide: false, langue, auto: [] }) as unknown as Reglages
const partie = (): Partie => nouvellePartie([nouvelleFiche('guerrier', 3), nouvelleFiche('clerc', 3)], ['ogre', 'mage'], 3)
const vue = (p: Partie): VueCombat => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] }) as unknown as VueCombat
const CLES_AIDE = ['esquive', 'rang', 'fouiller-avant', 'fouiller-arriere', 'fin', 'action', 'bonus', 'mouvement', 'reaction', 'auto', 'destin-heros', 'destin-monstres', 'effort|u1', 'avant|heros', 'arriere|heros', 'vitesse']
const aide = (cle: string, p: Partie, langue: 'fr' | 'en') => bulle(`aide|${cle}`, vue(p), reglages(langue))!
const sansAlerte = (h: string) => h.replace(/<span class="alerte-bulle"[^>]*>.*?<\/span>/g, '')
const texte = (h: string) => h.replace(/<[^>]+>/g, ' ')

const ETATS: Record<string, (p: Partie) => void> = {
  depart: () => {},
  utilise: (p) => { const h = p.heros[0]; h.action = false; h.bonus = false; h.mouvement = false; h.reaction = false },
  arriere: (p) => { p.heros[0].rang = 'arriere' },
  destin: (p) => { p.destin.heros = [12, 3, 7]; p.destin.monstres = [] },
  deuxactions: (p) => { p.heros[1].action = true },
  aucune: (p) => { for (const h of p.heros) h.action = false },
}

describe('infobulles du combat : langue', () => {
  it('1. les 16 infobulles d’aide existent en anglais, sans mot français', () => {
    const FRANCAIS = /\b(le|la|les|un|une|des|du|de|pour|par|manche|héros|esquiver|reculer|avancer|fouiller|finir|déplacement|réaction|avant|arrière|destin|paquet|restent|toutes|sacrifier|carte|cartes|vitesse|animations|disponible|utilisé|chaque|jusqu|aux|aux|sinon|quand|tant|que|dé)\b/i
    for (const [nom, f] of Object.entries(ETATS)) for (const cle of CLES_AIDE) {
      const p = partie()
      f(p)
      const h = sansAlerte(aide(cle, p, 'en'))
      expect(texte(h), `${nom} ${cle}`).not.toMatch(/[éèêàçùôî]|«|»/)
      // « Front » et « Back » sont de l'anglais : on ne cherche que les mots français qui ne sont pas anglais.
      const mots = texte(h).split(/\s+/).filter((m) => /^(le|la|les|un|une|des|du|pour|par|manche|héros|esquiver|reculer|avancer|fouiller|finir|déplacement|réaction|destin|paquet|restent|toutes|sacrifier|carte|vitesse|disponible|utilisé|chaque|jusqu|sinon|quand|tant)$/i.test(m))
      expect(mots, `${nom} ${cle}`).toEqual([])
    }
    expect(FRANCAIS.test('Dodge')).toBe(false)
  })

  it('2. titre, sous-titre, phrase d’aide, « Left: » et « Already used this round. »', () => {
    const p = partie()
    expect(aide('esquive', p, 'en')).toContain('>Dodge<')
    expect(aide('esquive', p, 'en')).toContain('>Action<')
    expect(aide('esquive', p, 'en')).toContain('Until the next round, attacks against this hero have disadvantage.')
    expect(aide('fin', p, 'en')).toContain('The monsters strike with the announced attacks, then each hero regains their actions and draws 2 cards.')
    expect(aide('destin-heros', partie(), 'en')).toContain('<b>Left:</b>')
    const q = partie()
    q.heros[0].action = false
    expect(aide('action', q, 'en')).toContain('Already used this round.')
  })

  it('3. paquet plein : « All: the deck has just been shuffled » ; entamé : nombres triés', () => {
    const p = partie()
    p.destin.heros = []
    expect(aide('destin-heros', p, 'en')).toContain('All: the deck has just been shuffled')
    expect(aide('destin-heros', p, 'fr')).toContain('toutes : le paquet vient d’être mélangé')
    p.destin.heros = [12, 3, 7]
    expect(aide('destin-heros', p, 'en')).toContain('3, 7, 12')
    expect(aide('destin-heros', p, 'fr')).toContain('3, 7, 12')
  })

  it('4. « Action encore disponible » est traduit, avec 0, 1 ou 2 héros ; les noms sont échappés', () => {
    const p = partie()
    const [a, b] = p.heros
    // Un héros d'exemple prend son nom anglais ; un nom saisi ne change pas.
    expect(aide('fin', p, 'en')).toContain('Action still available: Brunhild, Anselm.')
    expect(aide('fin', p, 'fr')).toContain(`Action encore disponible : ${a.nom}, ${b.nom}.`)
    a.action = false
    expect(aide('fin', p, 'en')).toContain('Action still available: Anselm.')
    b.action = false
    expect(aide('fin', p, 'en')).not.toContain('Action still available')
    expect(aide('fin', p, 'fr')).not.toContain('Action encore disponible')
    b.action = true
    b.nom = 'Zo<é & Cie'
    expect(aide('fin', p, 'en')).toContain('Zo&#60;é &#38; Cie')
    expect(aide('fin', p, 'fr')).toContain('Action encore disponible : Zo&#60;é &#38; Cie.')
    expect(aide('fin', p, 'en')).not.toContain('Zo<é')
  })

  it('5. les titres reprennent les mots du pupitre', () => {
    const p = partie()
    const titre = (cle: string, q = p) => /titre-bulle[^>]*>([^<]*)</.exec(aide(cle, q, 'en'))![1]
    expect(titre('esquive')).toBe('Dodge')
    expect(titre('rang')).toBe('Fall back')
    const r = partie()
    r.heros[0].rang = 'arriere'
    expect(titre('rang', r)).toBe('Move up')
    expect(titre('fouiller-avant')).toBe('Search the front row')
    expect(titre('fin')).toBe('End the round')
    expect(titre('action')).toBe('Action')
    expect(titre('bonus')).toBe('Bonus action')
    expect(titre('mouvement')).toBe('Move')
    expect(titre('reaction')).toBe('Reaction')
    expect(titre('auto')).toBe('Auto reactions')
    expect(titre('destin-heros')).toBe('Party’s fate')
    expect(titre('destin-monstres')).toBe('Monsters’ fate')
    expect(titre('effort|u1')).toBe('Sacrifice a card')
    expect(aide('effort|u1', p, 'en')).toContain(`+${EFFORT}`)
    expect(aide('effort|u1', p, 'en')).toContain(`${EFFORT_MAX} cards at most.`)
    expect(aide('effort|u1', p, 'en')).toContain('spell’s DC')
  })

  it('6. en français, le rendu est identique à la copie de référence', () => {
    const ref = JSON.parse(readFileSync(new URL('./langue-bulles-aide.reference.json', import.meta.url), 'utf8')) as Record<string, Record<string, string>>
    for (const [nom, f] of Object.entries(ETATS)) {
      const p = partie()
      f(p)
      for (const cle of CLES_AIDE) expect(aide(cle, p, 'fr'), `${nom} ${cle}`).toBe(ref[nom][cle])
    }
  })

  it('7. la langue est celle des réglages ; sans VueCombat, rien', () => {
    for (const cle of CLES_AIDE) {
      expect(bulle(`aide|${cle}`, null, reglages('en')), cle).toBeNull()
      expect(bulle(`aide|${cle}`, null, reglages('fr')), cle).toBeNull()
    }
    expect(aide('esquive', partie(), 'en')).not.toBe(aide('esquive', partie(), 'fr'))
  })

  it('8. lang="en" sur les éléments de aide| en anglais seulement', () => {
    const p = partie()
    const h = aide('fin', p, 'en')
    expect(h).toMatch(/<strong class="titre-bulle" lang="en">/)
    expect(h).toMatch(/<span class="ligne" lang="en">/)
    expect(aide('action', Object.assign(partie(), {}), 'en')).not.toMatch(/<(strong|span)(?![^>]*lang="en")[^>]*class="(titre-bulle|sous|alerte-bulle|ligne)"/)
    const q = partie()
    q.heros[0].action = false
    expect(aide('action', q, 'en')).toMatch(/<span class="alerte-bulle" lang="en">/)
    expect(aide('esquive', p, 'en')).toMatch(/<span class="sous" lang="en">/)
    expect(aide('fin', p, 'fr')).not.toContain('lang=')
    const v = vue(p)
    // Les infobulles de cartes, des héros et des monstres (#59) sont traduites : seul le terrain reste sans langue.
    for (const cle of ['terrain|x']) expect(bulle(cle, v, reglages('en')), cle).not.toContain('lang=')
  })

  it('9. la structure et le HTML échappé ne changent pas', () => {
    const h = aide('rang', partie(), 'en')
    expect(h).toMatch(/^<strong class="titre-bulle" lang="en">Fall back<\/strong><span class="sous" lang="en">Move<\/span>/)
    expect(aide('destin-heros', partie(), 'fr')).toMatch(/<span class="ligne"><b>Restent :<\/b> /)
    expect(bulle('aide|x', vue(partie()), reglages('en'))).toBeNull()
    expect(bulle('aide|effort|u1', vue(partie()), reglages('en'))).toBeTruthy()
  })

  it('10. les dictionnaires restent complets', () => {
    const fr = dictionnaire('fr')
    const en = dictionnaire('en')
    const cles = CLES.filter((c) => c.startsWith('bulle.aide.'))
    expect(cles.length).toBeGreaterThan(20)
    const accolades = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const c of cles) {
      expect(en[c], c).toBeTruthy()
      expect(accolades(en[c]), c).toEqual(accolades(fr[c]))
    }
  })
})

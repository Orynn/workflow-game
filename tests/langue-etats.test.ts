import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { NOMS_ETATS } from '../src/moteur/combat'
import type { Etat } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { vueCombat } from '../src/ui/combat'
import { ETATS_EN } from '../src/ui/noms'
import { CLES, dictionnaire } from '../src/ui/textes'
import { ETATS, partie, reglages, rendu, VARIANTES, vue } from './langue-etats.rendu'

const texte = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const MOTS_FR = /\b(avantage|désavantage|perd|perdu|mêlée|ne peut|manche|manches|dégâts|sauvegarde|jusqu|chaque|prochaine|prochain|attaques?|héros|toucher|touche|coup|coups|tour|tours)\b|[éèêàçùôî]/i
const REFERENCE: Record<string, string> = JSON.parse(readFileSync(new URL('./langue-etats.reference.json', import.meta.url), 'utf8'))

/** Combat dont le premier héros et le premier monstre portent l'état donné. */
function avec(etat: Etat, variante = 'nu', langue: 'fr' | 'en' = 'en') {
  const p = partie()
  p.heros[0].etats = Object.fromEntries([[etat, VARIANTES[variante](p)]])
  p.monstres[0].etats = Object.fromEntries([[etat, VARIANTES[variante](p)]])
  return { p, v: vue(p, langue) }
}
/** Pastilles d'état des figures (une par porteur : le premier héros et le premier monstre). */
const pastilles = (v: ReturnType<typeof vue>) => (vueCombat(v).match(/<span class="etat"[^>]*>[^<]*<\/span>/g) ?? [])
  .filter((x) => x.includes(`|${v.partie.heros[0].id}|`) || x.includes(`|${v.partie.monstres[0].id}|`))

describe('états du combat : langue', () => {
  it('1. la pastille vient de ETATS_EN en anglais ; « effraye » reste distinct en français', () => {
    for (const e of ETATS) {
      const { v } = avec(e)
      const en = pastilles(v)
      expect(en, e).toHaveLength(2)
      for (const x of en) expect(x, e).toContain(`>${ETATS_EN[e]}</span>`)
      const fr = pastilles({ ...v, langue: 'fr' })
      expect(fr[0], e).toContain(`>${e === 'effraye' ? 'effrayé' : NOMS_ETATS[e]}</span>`)
      expect(fr[1], e).toContain(`>${NOMS_ETATS[e]}</span>`)
    }
    const { v } = avec('effraye')
    expect(pastilles(v).every((x) => x.includes('>frightened<'))).toBe(true)
  })

  it('2. le titre de l’infobulle est le nom de l’état, avec une majuscule', () => {
    const { p, v } = avec('endormi')
    for (const c of [p.heros[0], p.monstres[0]]) expect(bulle(`etat|${c.id}|endormi`, v, reglages('en'))).toContain('>Asleep</strong>')
    const f = avec('effraye', 'nu', 'fr')
    expect(bulle(`etat|${f.p.heros[0].id}|effraye`, f.v, reglages('fr'))).toContain('>Effrayé</strong>')
    expect(bulle(`etat|${f.p.monstres[0].id}|effraye`, f.v, reglages('fr'))).toContain('>En fuite</strong>')
    expect(bulle(`etat|${f.p.monstres[0].id}|effraye`, f.v, reglages('en'))).toContain('>Frightened</strong>')
  })

  it('3. les 66 états ont un texte anglais, sans mot français', () => {
    expect(ETATS).toHaveLength(Object.keys(ETATS_EN).length)
    for (const e of ETATS) for (const nom of Object.keys(VARIANTES)) for (const camp of ['heros', 'monstres'] as const) {
      const h = texte(rendu(e, nom, camp, 'en')).replace(/ (Brunehaut|Ogre) /, ' ')
      expect(h, `${e} ${nom} ${camp}`).not.toMatch(MOTS_FR)
      expect(h, `${e} ${nom} ${camp}`).not.toContain('{')
    }
    expect(texte(rendu('endormi', 'nu', 'monstres', 'en'))).toContain('Loses their turns until the next wound. Attacks against them have advantage; in melee, a hit is always a critical hit.')
  })

  it('3. variantes : valeur, type de dégâts, mirage, « à terre » et « effrayé » des héros, peau, géant, enduit', () => {
    expect(texte(rendu('ronge', 'complet', 'monstres', 'en'))).toContain('3 damage (fire) at the start of each round.')
    expect(texte(rendu('ronge', 'arme', 'monstres', 'en'))).toContain('2 damage at the start of each round.')
    expect(texte(rendu('armure', 'complet', 'heros', 'en'))).toContain('AC of at least 3.')
    expect(texte(rendu('armeMagique', 'complet', 'heros', 'en'))).toContain('+3.7 to hit')
    expect(texte(rendu('aTerre', 'nu', 'heros', 'en'))).toContain('Getting up will cost them their movement.')
    expect(texte(rendu('aTerre', 'nu', 'monstres', 'en'))).not.toContain('Getting up')
    expect(texte(rendu('effraye', 'nu', 'heros', 'en'))).toContain('Disadvantage on their attacks.')
    expect(texte(rendu('effraye', 'nu', 'monstres', 'en'))).toContain('Cannot act until the next wound.')
    expect(texte(rendu('peau', 'arme', 'heros', 'en'))).toContain('Weapon hits no longer wound them.')
    expect(texte(rendu('peau', 'complet', 'heros', 'en'))).toContain('Each hit deals 3 less damage.')
    expect(texte(rendu('geant', 'nu', 'heros', 'en'))).toContain('The next hit has one more effect.')
    expect(texte(rendu('geant', 'complet', 'heros', 'en'))).toContain('3 damage (fire) more on the next hit.')
    expect(texte(rendu('enduit', 'nu', 'heros', 'en'))).toContain('The next weapon hit has one more effect.')
    expect(texte(rendu('enduit', 'complet', 'heros', 'en'))).toContain('3 damage (fire) more on the next weapon hit.')
    expect(texte(rendu('enduit', 'arme', 'heros', 'en'))).toContain('2 damage, depending on a save, on the next weapon hit.')
  })

  it('3. mirage : une image, trois images', () => {
    const un = rendu('mirage', 'manche', 'heros', 'en')
    expect(un).toContain('1 image: each takes a hit in their place.')
    expect(rendu('mirage', 'arme', 'heros', 'en')).toContain('2 images: each')
    expect(rendu('mirage', 'complet', 'heros', 'fr')).toContain('3.7 images : chacune')
  })

  it('4. phrases ajoutées : fin, durée, sauvegarde, concentration', () => {
    const monstre = texte(rendu('endormi', 'complet', 'monstres', 'en'))
    expect(monstre).toContain('Ends as soon as they attack. For 3 more rounds. Wisdom save (DC 13) at the end of each turn to break free. Held by')
    expect(texte(rendu('endormi', 'complet', 'heros', 'en'))).toContain('Ends as soon as they attack or cast an offensive spell. For 3 more rounds. Held by')
    expect(texte(rendu('endormi', 'complet', 'heros', 'en'))).not.toContain('save (DC')
    expect(texte(rendu('endormi', 'manche', 'monstres', 'en'))).toContain('Until the end of the round.')
    expect(texte(rendu('endormi', 'nu', 'monstres', 'en'))).not.toMatch(/round|Held|Ends/)
  })

  it('5. en français, le rendu est identique à la copie de référence', () => {
    const cles = Object.keys(REFERENCE)
    expect(cles).toHaveLength(ETATS.length * Object.keys(VARIANTES).length * 2)
    for (const cle of cles) {
      const [e, nom, camp] = cle.split('|')
      expect(rendu(e as Etat, nom, camp as 'heros' | 'monstres', 'fr'), cle).toBe(REFERENCE[cle])
    }
  })

  it('6. en anglais, titre, effet et phrases portent lang="en", la pastille aussi, pas le sous-titre', () => {
    const h = rendu('endormi', 'complet', 'monstres', 'en')
    expect(h).toContain('<strong class="titre-bulle" lang="en">')
    // Le nom du monstre, devenu anglais, porte lang="en" comme le reste.
    expect(h).toContain('<span class="sous" lang="en">Ogre</span>')
    expect(h).toContain('<span class="ligne" lang="en">')
    expect(pastilles(avec('endormi').v)[0]).toContain('lang="en"')
    expect(pastilles(avec('endormi', 'nu', 'fr').v)[0]).not.toContain('lang')
    expect(rendu('endormi', 'complet', 'monstres', 'fr')).not.toContain('lang=')
  })

  it('7. data-bulle, classes et échappement ne changent pas', () => {
    const { p, v } = avec('endormi')
    expect(pastilles(v)[0]).toContain(`class="etat" data-bulle="etat|${p.heros[0].id}|endormi"`)
    p.heros[0].nom = 'A<b>&"'
    const h = bulle(`etat|${p.heros[0].id}|endormi`, v, reglages('en'))!
    expect(h).toContain('<span class="sous">A&#60;b&#62;&#38;&#34;</span>')
    expect(h).not.toContain('<b>')
  })

  it('7. la figure| d’un monstre liste ses états dans la langue (depuis le #59)', () => {
    const { p, v } = avec('endormi')
    const h = bulle(`figure|${p.monstres[0].id}`, v, reglages('en'))!
    expect(h).toContain('Asleep')
    expect(h).toContain('Loses their turns')
    expect(h).not.toContain('Perd ses tours')
    expect(bulle(`figure|${p.monstres[0].id}`, v, reglages('fr'))).toContain('Perd ses tours')
    expect(bulle(`etat|${p.heros[0].id}|aucun`, v, reglages('en'))).toBeNull()
  })

  it('8. mêmes clés et mêmes {marques} en français et en anglais, un texte par état', () => {
    const fr = dictionnaire('fr')
    const en = dictionnaire('en')
    const marques = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
    for (const cle of CLES.filter((c) => c.startsWith('bulle.etat.'))) {
      expect(en[cle], cle).toBeTruthy()
      expect(marques(en[cle]), cle).toBe(marques(fr[cle]))
    }
    for (const e of Object.keys(NOMS_ETATS)) {
      const cle = e === 'mirage' ? 'bulle.etat.mirage.un' : `bulle.etat.${e}`
      expect(fr[cle as keyof typeof fr], e).toBeTruthy()
      expect(en[cle as keyof typeof en], e).toBeTruthy()
    }
  })
})

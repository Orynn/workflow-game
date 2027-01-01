import { describe, expect, it } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { CARTES } from '../src/moteur/cartes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { vueCombat, vuePupitre, type VueCombat } from '../src/ui/combat'
import { CLES, dictionnaire } from '../src/ui/textes'

type L = 'fr' | 'en' | undefined
type Modif = (v: VueCombat) => void

/** Trois héros inventés, le héros `i` est actif ; `f` ajuste la vue. */
const vue = (langue: L, i = 0, f: Modif = () => {}, niveau = 1): VueCombat => {
  const p = nouvellePartie([nouvelleFiche('guerrier', niveau), nouvelleFiche('clerc', niveau), nouvelleFiche('magicien', niveau)], ['ogre'], 1)
  const v: VueCombat = { partie: p, actif: p.heros[i].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue }
  f(v)
  return v
}
const actif = (v: VueCombat) => v.partie.heros.find((h) => h.id === v.actif)!
const attr = (html: string, nom: string) => [...html.matchAll(new RegExp(`${nom}="([^"]*)"`, 'g'))].map((m) => m[1])
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
const statut = (html: string) => html.match(/<div class="etat-heros">[\s\S]*?<\/div>/)![0]
/** Le pupitre sans les icônes, le détail de carte ni la main : ce qui doit être traduit. */
const haut = (html: string) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').split('<p class="detail">')[0].split('<ul class="main">')[0]
const sansLang =(html: string) => html.replaceAll(' lang="en"', '')
const deux = (i = 0, f: Modif = () => {}, niveau = 1) => ({ fr: vuePupitre(vue('fr', i, f, niveau)), en: vuePupitre(vue('en', i, f, niveau)) })
/** Clerc de niveau 5 avec « Rayon guide » choisi : le sort se lance à plusieurs niveaux. */
const soins: Modif = (v) => {
  const h = actif(v)
  h.main = [{ uid: 'x-soins', carte: 'eclair-guidant' }, ...h.main]
  v.choisie = 'x-soins'
}

describe('pupitre du combat', () => {
  it('1. aucun mot français en anglais', () => {
    const cas = [deux(0).en, deux(1, soins, 5).en, deux(2, (v) => { v.auto = [actif(v).id] }).en, deux(0, (v) => { actif(v).pv = 0 }).en, deux(0, (v) => { actif(v).rang = 'avant' }).en]
    for (const h of cas.map(haut)) {
      for (const x of ['Esquiver', 'Reculer', 'Avancer', 'Fouiller', 'Finir', 'Déplacement', 'Pioche', 'défausse', 'Réaction', 'Jouer', 'Sacrifi', 'disponible', 'utilisé', 'à terre', 'Attaque ', 'Sorts :', 'niv.', 'DD ', 'Lancer', 'restant', 'gratuit', 'Main de', 'prête', 'a joué', 'hors de combat']) expect(h, x).not.toContain(x)
    }
  })
  it('2. les quatre états d’onglet', () => {
    const etats = (langue: 'fr' | 'en') => {
      const v = vue(langue, 0, (w) => {
        const [a, b, c] = w.partie.heros
        a.action = true
        b.action = false; b.bonus = true
        c.action = false; c.bonus = false
      })
      v.partie.heros.push({ ...v.partie.heros[0], id: 'h-mort', nom: 'Tombé', pv: 0, action: true })
      return [...vuePupitre(v).matchAll(/data-a="actif"[^>]*>[^<]*<small>([^<]*)<\/small>/g)].map((m) => m[1])
    }
    expect(etats('en')).toEqual(['action ready', 'bonus ready', 'has played', 'out of the fight'])
    expect(etats('fr')).toEqual(['action prête', 'bonus prêt', 'a joué', 'hors de combat'])
  })
  it('3. jetons libres et utilisés, avec le mot pour lecteur d’écran', () => {
    const f: Modif = (v) => { const h = actif(v); h.action = false; h.reaction = false }
    const jetons = (h: string) => [...h.matchAll(/<li tabindex="-?\d" data-bulle="aide\|(\w+)" data-reste="(\w+)"[^>]*><svg.*?<\/svg><span class="nom">([^<]*)<\/span><span class="sr"> ([^<]*)<\/span>/g)].map((m) => m.slice(1))
    expect(jetons(deux(0, f).en)).toEqual([['action', 'false', 'Action', 'used'], ['bonus', 'true', 'Bonus', 'available'], ['mouvement', 'true', 'Move', 'available'], ['reaction', 'false', 'Reaction', 'used']])
    expect(jetons(deux(0, f).fr)).toEqual([['action', 'false', 'Action', 'utilisé'], ['bonus', 'true', 'Bonus', 'disponible'], ['mouvement', 'true', 'Déplacement', 'disponible'], ['reaction', 'false', 'Réaction', 'utilisé']])
  })
  it('4. ligne de statut : attaque, DC, sorts, concentration, pioche et défausse', () => {
    const v = vue('en', 2)
    expect(statut(vuePupitre(v))).toContain('<p lang="en">Attack +')
    expect(statut(vuePupitre(v))).toMatch(/Attack \+\d, DC \d+\. Spells: lvl 1 ×2\. Draw pile \d+, discard 0\.<\/p>/)
    const un = (n: number[]) => statut(vuePupitre(vue('en', 2, (w) => { actif(w).emplacements = n })))
    expect(un([1, 0, 0])).toContain('Spells: lvl 1 ×1.')
    expect(un([0, 0, 0])).toContain('. No spell slots left. Draw pile')
    expect(un([0, 2, 1])).toContain('Spells: lvl 1 ×0, lvl 2 ×2, lvl 3 ×1.')
    const c = statut(vuePupitre(vue('en', 1, (w) => { actif(w).concentration = 'arme-spirituelle' })))
    expect(c).toContain('. Concentrating on Spiritual Weapon. Draw pile')
    expect(statut(vuePupitre(vue('fr', 1, (w) => { actif(w).concentration = 'arme-spirituelle' })))).toContain('. Concentré sur Arme spirituelle. Pioche')
    expect(statut(vuePupitre(vue('en', 0)))).not.toContain('Spells')
  })
  it('5. choix du niveau de sort', () => {
    const { en, fr } = deux(1, soins, 5)
    const h = vue('en', 1, soins, 5)
    const e = actif(h).emplacements
    expect(en).toContain('<div class="niveaux" role="group" aria-label="Spell slot to spend" lang="en"><span>Cast at level</span>')
    expect(en).toContain(`aria-label="Level 1, ${e[0]} left" lang="en">1<small>×${e[0]}</small>`)
    expect(fr).toContain('aria-label="Emplacement de sort à dépenser"><span>Lancer au niveau</span>')
    expect(fr).toContain(`aria-label="Niveau 1, ${e[0]} restants">1<small>×${e[0]}</small>`)
    expect(en).not.toContain('Attack +')
  })
  it('5b. un seul restant (singulier), et sans emplacement', () => {
    const f: Modif = (v) => { soins(v); actif(v).emplacements = [1, 2, 0] }
    expect(deux(1, f, 5).fr).toContain('aria-label="Niveau 1, 1 restant"')
    expect(deux(1, f, 5).fr).toContain('aria-label="Niveau 2, 2 restants"')
    expect(deux(1, f, 5).en).toContain('aria-label="Level 1, 1 left"')
    expect(deux(1, f, 5).en).toContain('aria-label="Level 2, 2 left"')
  })
  it('5c. sort sans emplacement (« gratuit »)', () => {
    const f: Modif = (v) => { const h = actif(v); h.main = [{ uid: 'x-p', carte: 'projectile' }, ...h.main]; v.choisie = 'x-p' }
    const { fr, en } = deux(2, f, 18)
    expect(en).toContain('aria-label="No slot" lang="en">free</button>')
    expect(fr).toContain('aria-label="Sans emplacement">gratuit</button>')
    expect(en).toContain('data-niveau="0"')
  })
  it('6. Jouer, Sacrifier et Sacrifiée ; le reste de la carte ne change pas', () => {
    const f: Modif = (v) => { const h = actif(v); h.main = [{ uid: 'x-j', carte: 'second-souffle' }, ...h.main]; v.choisie = 'x-j' }
    const { fr, en } = deux(0, f)
    expect(fr).toContain('data-cle="jouer">Jouer</button>')
    expect(en).toContain('data-cle="jouer" lang="en">Play</button>')
  })
  it('6b. sacrifier une carte : bouton traduit, face inchangée', () => {
    const { fr, en } = deux(1, soins, 5)
    expect(fr).toMatch(/aria-pressed="false" >Sacrifier, \+3<\/button>/)
    expect(en).toMatch(/aria-pressed="false"\s+lang="en">Sacrifice, \+3<\/button>/)
    const g: Modif = (v) => { soins(v); v.effort = [actif(v).main[1].uid] }
    expect(deux(1, g, 5).fr).toContain('>Sacrifiée, +3</button>')
    expect(deux(1, g, 5).en).toContain('>Sacrificed, +3</button>')
    expect(haut(en)).not.toContain('Sacrifier')
    expect(en).toContain('<span class="ruban">')
    expect(en).toContain('Guiding Bolt')
    expect(en).not.toContain('Rayon guide')
  })
  it('7. en français, rendu identique à la copie de référence', () => {
    const { fr } = deux(0)
    const h = vue('fr', 0)
    const a = actif(h)
    expect(fr).toContain('aria-label="Main de ' + a.nom + '"')
    expect(fr).toContain('<small>action prête</small>')
    expect(fr).toContain('Esquiver</button>')
    expect(fr).toContain('Reculer')
    expect(fr).toContain('Fouiller l’avant</button>')
    expect(fr).toContain('Fouiller l’arrière</button>')
    expect(fr).toContain('Finir la manche</button>')
    expect(fr).toContain('Déplacement</span><span class="sr"> disponible</span>')
    expect(statut(fr)).toBe('<div class="etat-heros"><button class="secondaire bascule" data-a="auto" data-id="guerrier" data-cle="auto" data-bulle="aide|auto" aria-pressed="false">Réactions auto : non</button><p>Attaque +5, DD 13. Pioche 6, défausse 0.</p></div>')
    expect(statut(vuePupitre(vue('fr', 2)))).toContain('<p>Attaque +5, DD 13. Sorts : niv. 1 ×2. Pioche 4, défausse 0.</p>')
    expect(fr).not.toContain('lang=')
    expect(sansLang(deux(0).en)).not.toBe(fr)
  })
  it('7b. français : sorts, singulier et pluriel', () => {
    expect(statut(vuePupitre(vue('fr', 2)))).toMatch(/DD \d+\. Sorts : niv\. 1 ×2\. Pioche/)
    expect(statut(vuePupitre(vue('fr', 2, (v) => { actif(v).emplacements = [0, 0, 0] })))).toContain('. Plus d’emplacement de sort. Pioche')
  })
  it('8. la langue est celle de la vue ; sans langue, le français', () => {
    expect(vuePupitre(vue(undefined))).toBe(vuePupitre(vue('fr')))
    expect(vueCombat(vue(undefined))).toBe(vueCombat(vue('fr')))
    expect(vueCombat(vue('en'))).toContain('Dodge')
    expect(vueCombat(vue('en'))).toContain('End the round')
  })
  it('9. lang="en" en anglais seulement, jamais sur les faces de carte', () => {
    const f: Modif = (v) => { v.choisie = 'base'; v.auto = [actif(v).id] }
    const en = vuePupitre(vue('en', 2, f))
    expect(en).toContain('lang="en"')
    expect(vuePupitre(vue('fr', 2, f))).not.toContain('lang=')
    for (const b of en.match(/<button class="face"[^>]*>/g)!) expect(b).not.toContain('lang=')
    for (const s of ['data-cle="esquive" data-bulle="aide|esquive" aria-disabled="false" aria-keyshortcuts="E" lang="en">', 'data-cle="fin" data-bulle="aide|fin" aria-keyshortcuts="N" lang="en">End the round</button>', 'aria-keyshortcuts="T" lang="en">End the turn<span', 'lang="en">Auto reactions: on</button>']) expect(en.includes(s), s).toBe(true)
  })
  it('10. attributs, classes et ordre des boutons identiques dans les deux langues', () => {
    for (const [i, f, n] of [[0, () => {}, 1], [1, soins, 5], [2, (v: VueCombat) => { v.auto = [actif(v).id] }, 1], [0, (v: VueCombat) => { actif(v).rang = 'avant' }, 1]] as [number, Modif, number][]) {
      const { fr, en } = deux(i, f, n)
      for (const nom of ['data-a', 'data-id', 'data-uid', 'data-cle', 'data-bulle', 'data-niveau', 'aria-disabled', 'aria-pressed', 'class', 'data-reste']) expect(attr(en, nom), nom).toEqual(attr(fr, nom))
    }
  })
  it('10b. aria-disabled suit les jetons', () => {
    const { en } = deux(0, (v) => { const h = actif(v); h.action = false; h.mouvement = false })
    expect(attr(en, 'aria-disabled')).toEqual(['true', 'true', 'true', 'true'])
  })
  it('héros à terre : aucune carte, message traduit', () => {
    const f: Modif = (v) => { actif(v).pv = 0 }
    const { fr, en } = deux(0, f)
    const nom = actif(vue('en', 0)).nom
    expect(en).toContain('<li class="vide" lang="en">Brunhild is down. Healing can bring them back up.</li>')
    expect(fr).toContain(`<li class="vide">${nom} est à terre. Un soin peut le relever.</li>`)
    expect(en).not.toContain('class="carte')
  })
  it('héros sans carte de réaction : pas de bouton auto ; avec : oui / non', () => {
    const bouton = (h: string) => h.match(/data-a="auto"[^>]*>([^<]*)</)?.[1]
    const i = [0, 1, 2].find((k) => bouton(deux(k).en))!
    expect(i).toBeDefined()
    expect(bouton(deux(i).en)).toBe('Auto reactions: off')
    expect(bouton(deux(i, (v) => { v.auto = [actif(v).id] }).en)).toBe('Auto reactions: on')
    expect(bouton(deux(i, (v) => { v.auto = [actif(v).id] }).fr)).toBe('Réactions auto : oui')
    expect(bouton(deux(i).fr)).toBe('Réactions auto : non')
    const sans: Modif = (v) => {
      const h = actif(v)
      const ok = (c: { carte: string }) => !CARTES[c.carte].reaction
      h.main = h.main.filter(ok); h.pioche = h.pioche.filter(ok); h.defausse = h.defausse.filter(ok)
    }
    expect(bouton(deux(i, sans).en)).toBeUndefined()
    expect(bouton(deux(i, sans).fr)).toBeUndefined()
  })
  it('à l’avant avec un monstre qui menace : « expose à un coup » ; reculer / avancer', () => {
    const { en, fr } = deux(0, (v) => { actif(v).rang = 'avant' })
    expect(fr).toContain('Reculer<small>expose à un coup</small>')
    expect(en).toContain('Fall back<small>exposes to a hit</small>')
    const a = deux(0, (v) => { actif(v).rang = 'arriere' })
    expect(a.en).toContain('Move up</button>')
    expect(a.fr).toContain('Avancer</button>')
    const sansMouv = deux(0, (v) => { const h = actif(v); h.rang = 'avant'; h.mouvement = false })
    expect(sansMouv.en).not.toContain('exposes')
    expect(en).toContain('Search front</button>')
    expect(en).toContain('Search back</button>')
  })
  it('nom de héros échappé', () => {
    const f: Modif = (v) => { actif(v).nom = 'A<b>&Co'; actif(v).pv = 0 }
    for (const h of [deux(0, f).fr, deux(0, f).en]) {
      expect(h).not.toContain('<b>')
      expect(h).toContain('A&#60;b&#62;&#38;Co')
    }
    expect(deux(0, f).en).toContain('A&#60;b&#62;&#38;Co is down.')
    expect(deux(0, f).en).toContain('aria-label="A&#60;b&#62;&#38;Co’s hand"')
  })
  it('un héros qui a déjà joué : onglet « has played »', () => {
    const { en } = deux(0, (v) => { const h = actif(v); h.action = false; h.bonus = false })
    expect(en).toContain('<small>has played</small>')
  })
  it('11. clés combat.pupitre.* dans les deux dictionnaires, avec les mêmes marques', () => {
    const c = CLES.filter((x) => x.startsWith('combat.pupitre.'))
    expect(c.length).toBeGreaterThanOrEqual(35)
    for (const k of c) {
      expect(dictionnaire('en')[k], k).toBeTruthy()
      expect(marques(dictionnaire('en')[k]), k).toEqual(marques(dictionnaire('fr')[k]))
    }
  })
  it('un message du moteur est traduit ; un texte français déjà écrit reste sous lang="fr" ; le cadre, le nom et le texte des cartes sont traduits (tickets #50, #68 et #71)', () => {
    const { en } = deux(0, (v) => { v.message = { cle: 'refus.action' } })
    expect(en).toContain('<p class="detail" lang="en">Action already used this round.</p>')
    expect(deux(0, (v) => { v.message = 'Il manque une cible.' }).en).toContain('<p class="detail" lang="en"><span lang="fr">Il manque une cible.</span></p>')
    expect(deux(0, (v) => { v.message = { cle: 'refus.action' } }).fr).toContain('<p class="detail">Action déjà utilisée cette manche.</p>')
    expect(en).toContain('class="ruban"')
    expect(en).toContain('<span lang="en">Action</span>')
    expect(en).toContain('<strong lang="en">Longsword</strong>')
    expect(en).toContain('<span class="texte" lang="en">Melee attack.</span>')
  })
})

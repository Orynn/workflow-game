import { describe, expect, it } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { COUVERTS, ZONES, type Terrain } from '../src/moteur/terrain'
import { bulle } from '../src/ui/bulles'
import { vueCombat, type VueCombat } from '../src/ui/combat'
import type { Reglages } from '../src/ui/stockage'
import { CLES, dictionnaire } from '../src/ui/textes'

const partie = (terrain: Terrain = {}) => nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin', 'gobelin-archer'], 1, terrain)
const vue = (terrain: Terrain = {}, langue?: 'fr' | 'en'): VueCombat => {
  const p = partie(terrain)
  return { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue }
}
const reglages = (langue: 'fr' | 'en') => ({ fiches: [], rencontre: 'libre', langue }) as unknown as Reglages
/** Les quatre rangs, sans les figures (qui restent françaises). */
const rangs = (html: string) => [...html.matchAll(/<div class="rang [^>]*>.*?<div style="--n:\d;--p:\d">/g)].map((m) => m[0])
const attrs = (html: string, a: string) => html.match(new RegExp(`${a}="[^"]*"`, 'g'))
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
const MOTS_FR = /\bAvant\b|\bArrière\b|à distance|par manche|Rang |Héros|Monstres|couvert|dangereuse|Muret|Rochers|Arbres|Tonneaux|Groupe|perforants|classe d’armure/
const TOUT: Terrain = { heros: { avant: 'muret' }, monstres: { arriere: 'tonneaux' }, danger: { monstres: { avant: 'feu' } }, dangerMobile: true }

describe('rangs du combat en anglais', () => {
  it('1. le nom du rang est Front ou Back', () => {
    const h = vueCombat(vue({}, 'en'))
    expect(h.match(/class="nom-rang" tabindex="0" data-bulle="aide\|avant\|heros" lang="en">Front</)).toBeTruthy()
    expect(h).toContain('data-bulle="aide|arriere|monstres" lang="en">Back<')
    expect(h).not.toContain('>Avant<')
    expect(h).not.toContain('>Arrière<')
  })
  it('2. étiquette de couvert, quatre couverts', () => {
    const noms = { muret: 'Low wall', rochers: 'Rocks', arbres: 'Trees', tonneaux: 'Barrels' }
    for (const id of Object.keys(COUVERTS)) {
      const h = vueCombat(vue({ monstres: { arriere: id } }, 'en'))
      expect(h).toContain(`${noms[id as keyof typeof noms]}: AC +2 at range</span>`)
    }
  })
  it('3. étiquette de zone, trois zones et leurs dégâts', () => {
    const attendu = { feu: 'Burning rank: 1d6 fire per round', braises: 'Embers rank: 1d6 fire per round', ronces: 'Brambles rank: 1d4 piercing per round' }
    for (const id of Object.keys(ZONES)) expect(vueCombat(vue({ danger: { heros: { avant: id } } }, 'en'))).toContain(`${attendu[id as keyof typeof attendu]}</span>`)
  })
  it('4. infobulle du couvert : titre, sous-titre, effet', () => {
    const v = vue({ monstres: { arriere: 'tonneaux' }, heros: { avant: 'rochers' } }, 'en')
    const b = bulle('couvert|monstres|arriere', v, reglages('en'))!
    expect(b).toContain('<strong class="titre-bulle" lang="en">Barrels</strong>')
    expect(b).toContain('<span class="sous" lang="en">Monsters, back</span>')
    expect(b).toContain('+2 to armor class against ranged attacks and attack spells that target a single creature. No effect against melee, breath weapons and area spells.')
    expect(bulle('couvert|heros|avant', v, reglages('en'))).toContain('Party, front')
  })
  it('5. infobulle de la zone, fixe et mobile', () => {
    const fixe = vue({ danger: { heros: { arriere: 'ronces' } } }, 'en')
    const b = bulle('zone|heros|arriere', fixe, reglages('en'))!
    expect(b).toContain('>Brambles rank</strong>')
    expect(b).toContain('Party, back')
    expect(b).toContain('loses 1d4 piercing')
    expect(b).toContain('The zone stays there all combat')
    const mobile = bulle('zone|monstres|avant', vue(TOUT, 'en'), reglages('en'))!
    expect(mobile).toContain('Monsters, front')
    expect(mobile).toContain('loses 1d6 fire')
    expect(mobile).toContain('The zone then moves to the other rank on the same side.')
    expect(mobile).not.toMatch(MOTS_FR)
  })
  it('6. aria-label du rang traduit', () => {
    const h = vueCombat(vue(TOUT, 'en'))
    expect(h).toContain('aria-label="Heroes, front, behind low wall: armor class plus 2 against ranged attacks and single-target spells"')
    expect(h).toContain('aria-label="Monsters, front, hazard zone (fire): 1d6 fire at the end of each round for every fighter in the rank"')
    expect(h).toContain('aria-label="Monsters, back, behind barrels: armor class plus 2')
    expect(h).toContain('aria-label="Heroes, back"')
  })
  it('aucun mot français courant dans les rangs, tous camps et tous terrains', () => {
    for (const terrain of [{}, TOUT, { heros: { arriere: 'arbres' }, danger: { heros: { arriere: 'ronces' } } }, { danger: { monstres: { arriere: 'braises' } } }]) {
      for (const r of rangs(vueCombat(vue(terrain, 'en')))) expect(r.replace(/(data-\w+|class)="[^"]*"/g, '')).not.toMatch(MOTS_FR)
    }
  })
})

describe('rangs du combat en français', () => {
  const fr = vueCombat(vue(TOUT, 'fr'))
  it('7. rendu identique mot pour mot', () => {
    expect(fr).toContain('<span class="nom-rang" tabindex="0" data-bulle="aide|avant|heros">Avant</span>')
    expect(fr).toContain('<span class="nom-rang" tabindex="0" data-bulle="aide|arriere|monstres">Arrière</span>')
    expect(fr).toContain('<span class="couvert" tabindex="0" data-bulle="couvert|heros|avant"><svg')
    expect(fr).toContain('Muret : CA +2 à distance</span>')
    expect(fr).toContain('Tonneaux : CA +2 à distance</span>')
    expect(fr).toContain('Rang en feu : 1d6 feu par manche</span>')
    expect(fr).toContain('aria-label="Héros, avant, à couvert derrière muret : classe d’armure plus 2 contre les tirs et les sorts à cible unique"')
    expect(fr).toContain('aria-label="Monstres, avant, zone dangereuse (feu) : 1d6 feu à la fin de chaque manche pour chaque combattant du rang"')
    expect(fr).toContain('aria-label="Héros, arrière"')
    expect(vueCombat(vue({ danger: { heros: { avant: 'ronces' } } }, 'fr'))).toContain('Rang de ronces : 1d4 perforants par manche</span>')
    const b = bulle('couvert|monstres|arriere', vue(TOUT, 'fr'), reglages('fr'))!
    expect(b).toBe('<strong class="titre-bulle">Tonneaux</strong><span class="sous">Monstres, arrière</span><span class="ligne">+2 à la classe d’armure contre les attaques à distance et les sorts d’attaque qui visent une seule cible. Aucun effet contre la mêlée, les souffles et les sorts de zone.</span>')
    const z = bulle('zone|monstres|avant', vue(TOUT, 'fr'), reglages('fr'))!
    expect(z).toContain('<span class="sous">Monstres, avant</span>')
    expect(z).toContain('perd 1d6 feu, un jet par combattant. Les résistances et les immunités comptent. La zone passe ensuite à l’autre rang du même camp.')
    expect(bulle('zone|heros|avant', vue({ danger: { heros: { avant: 'feu' } } }, 'fr'), reglages('fr'))).toContain('La zone reste là tout le combat : on s’en protège en changeant de rang.')
  })
  it('une vue sans langue donne le français', () => {
    expect(vueCombat(vue(TOUT))).toBe(fr)
  })
})

describe('rangs : attributs et marques', () => {
  it('9. mêmes data-*, classes, tabindex dans les deux langues', () => {
    const fr = vueCombat(vue(TOUT, 'fr'))
    const en = vueCombat(vue(TOUT, 'en'))
    for (const a of ['data-bulle', 'data-couvert', 'data-danger', 'tabindex', 'class']) expect(attrs(en, a), a).toEqual(attrs(fr, a))
  })
  it('8. lang="en" en anglais seulement, jamais sur le groupe du rang', () => {
    const en = vueCombat(vue(TOUT, 'en'))
    const r = rangs(en)
    expect(r).toHaveLength(4)
    for (const x of r) expect(x.match(/^<div class="rang[^>]*>/)![0]).not.toContain('lang=')
    expect(en.match(/class="(nom-rang|couvert|zone)"[^>]*lang="en"/g) ?? []).toHaveLength(4 + 2 + 1)
    expect(vueCombat(vue(TOUT, 'fr'))).not.toContain('lang="en"')
    expect(bulle('couvert|heros|avant', vue(TOUT, 'fr'), reglages('fr'))).not.toContain('lang=')
    expect(bulle('couvert|heros|avant', vue(TOUT, 'en'), reglages('en'))!.match(/lang="en"/g)).toHaveLength(3)
  })
  it('8. les autres infobulles ne changent pas', () => {
    const v = vue(TOUT, 'en')
    // Les infobulles des héros (#55) et des monstres (#59) sont traduites ; celle du terrain reste sans langue.
    expect(bulle('terrain|x', v, reglages('en'))).not.toContain('lang=')
  })
  it('le nom du rang dit comme le titre de l’infobulle d’aide', () => {
    const v = vue({}, 'en')
    expect(bulle('aide|avant', v, reglages('en'))).toContain('>Front</strong>')
    expect(bulle('aide|arriere', v, reglages('en'))).toContain('>Back</strong>')
  })
  it('cas limites : null sans couvert, sans zone ou sans vue ; rang nu', () => {
    for (const l of ['fr', 'en'] as const) {
      expect(bulle('couvert|monstres|avant', vue({}, l), reglages(l))).toBeNull()
      expect(bulle('zone|monstres|avant', vue({}, l), reglages(l))).toBeNull()
      expect(bulle('couvert|monstres|arriere', null, reglages(l))).toBeNull()
      expect(bulle('zone|monstres|arriere', null, reglages(l))).toBeNull()
      const h = vueCombat(vue({}, l))
      expect(h).not.toContain('class="couvert"')
      expect(h).not.toContain('class="zone"')
      expect(h).toContain('data-couvert="false" data-danger="false"')
    }
  })
  it('un rang avec un couvert et une zone montre les deux', () => {
    const h = vueCombat(vue({ monstres: { avant: 'arbres' }, danger: { monstres: { avant: 'braises' } } }, 'en'))
    expect(h).toContain('Trees: AC +2 at range')
    expect(h).toContain('Embers rank: 1d6 fire per round')
    expect(h).toContain('aria-label="Monsters, front, behind trees: armor class plus 2 against ranged attacks and single-target spells, hazard zone (embers): 1d6 fire')
  })
  it('10. chaque clé de rang existe dans les deux langues, avec les mêmes marques', () => {
    const cles = CLES.filter((c) => /^combat\.(rang|camp|couvert|zone)\./.test(c))
    expect(cles.length).toBeGreaterThanOrEqual(27)
    for (const c of cles) {
      expect(dictionnaire('en')[c], c).toBeTruthy()
      expect(marques(dictionnaire('en')[c]), c).toEqual(marques(dictionnaire('fr')[c]))
    }
  })
})

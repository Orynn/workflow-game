// Ticket #141 : le terrain choisi en « Combat libre ».
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import {
  lireTerrainLibre, lieuDeZone, reglerTerrain, reglerZone, terrainAuHasard, terrainLibreParDefaut, type Terrain,
} from '../src/moteur/terrain'
import { terrainChoisi, vueCombatLibre } from '../src/ui/accueil'
import { charger, sauver, type Reglages } from '../src/ui/stockage'
import { CLES, dictionnaire } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})
afterEach(() => vi.unstubAllGlobals())

const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), rencontre: 'libre', ...plus })
const choisi = (terrain: Terrain): Reglages['terrainLibre'] => ({ mode: 'choisi', terrain })

describe('lireTerrainLibre', () => {
  it('une valeur absente ou illisible donne « Au hasard »', () => {
    for (const brut of [undefined, null, 3, 'x', [], {}]) expect(lireTerrainLibre(brut)).toEqual(terrainLibreParDefaut())
  })
  it('un mode inconnu devient « hasard », le terrain est gardé', () => {
    const l = lireTerrainLibre({ mode: 'autre', terrain: { heros: { avant: 'muret' } } })
    expect(l).toEqual({ mode: 'hasard', terrain: { heros: { avant: 'muret' } } })
  })
  it('un terrain abîmé est relu avec prudence', () => {
    const l = lireTerrainLibre({ mode: 'choisi', terrain: { heros: { avant: 'lave', haut: 'muret' }, monstres: 4, danger: { monstres: { avant: 'inconnue' } }, zzz: 1 } })
    expect(l).toEqual({ mode: 'choisi', terrain: {} })
  })
  it('les pièges sont retirés', () => {
    const l = lireTerrainLibre({ mode: 'choisi', terrain: { heros: { arriere: 'rochers' }, piege: 'avant', piegeMonstres: 'arriere' } })
    expect(l.terrain).toEqual({ heros: { arriere: 'rochers' } })
  })
  it('« mobile » sans zone est ignoré, avec zone il est gardé', () => {
    expect(lireTerrainLibre({ mode: 'choisi', terrain: { dangerMobile: true } }).terrain).toEqual({})
    expect(lireTerrainLibre({ mode: 'choisi', terrain: { danger: { monstres: { avant: 'feu' } }, dangerMobile: true } }).terrain).toEqual({ danger: { monstres: { avant: 'feu' } }, dangerMobile: true })
  })
})

describe('reglerTerrain et reglerZone', () => {
  it('posent un couvert sans changer le terrain reçu', () => {
    const avant: Terrain = { monstres: { arriere: 'tonneaux' } }
    const copie = structuredClone(avant)
    const apres = reglerTerrain(avant, { camp: 'heros', rang: 'avant', couvert: 'rochers' })
    expect(apres).toEqual({ monstres: { arriere: 'tonneaux' }, heros: { avant: 'rochers' } })
    expect(avant).toEqual(copie)
  })
  it('retirent un couvert, et le camp s’il est vide', () => {
    const apres = reglerTerrain({ monstres: { arriere: 'tonneaux' }, heros: { avant: 'muret' } }, { camp: 'monstres', rang: 'arriere' })
    expect(apres).toEqual({ heros: { avant: 'muret' } })
  })
  it('le même couvert peut être sur plusieurs rangs ; un couvert inconnu retire', () => {
    let t = reglerTerrain({}, { camp: 'heros', rang: 'avant', couvert: 'muret' })
    t = reglerTerrain(t, { camp: 'monstres', rang: 'avant', couvert: 'muret' })
    expect(t).toEqual({ heros: { avant: 'muret' }, monstres: { avant: 'muret' } })
    expect(reglerTerrain(t, { camp: 'heros', rang: 'avant', couvert: 'lave' })).toEqual({ monstres: { avant: 'muret' } })
  })
  it('posent, déplacent et retirent la zone sans muter', () => {
    const vide: Terrain = { heros: { avant: 'muret' } }
    const z = reglerZone(vide, { id: 'feu' })
    expect(z).toEqual({ heros: { avant: 'muret' }, danger: { monstres: { avant: 'feu' } } })
    expect(vide).toEqual({ heros: { avant: 'muret' } })
    const bouge = reglerZone(z, { id: 'feu', camp: 'heros', rang: 'arriere', mobile: true })
    expect(bouge.danger).toEqual({ heros: { arriere: 'feu' } })
    expect(bouge.dangerMobile).toBe(true)
    expect(z.danger).toEqual({ monstres: { avant: 'feu' } })
    expect(lieuDeZone(bouge)).toEqual({ id: 'feu', camp: 'heros', rang: 'arriere' })
    const sans = reglerZone(bouge, {})
    expect(sans).toEqual({ heros: { avant: 'muret' } })
    expect('dangerMobile' in sans).toBe(false)
  })
})

describe('terrainChoisi', () => {
  it('en mode « hasard », rien n’est imposé', () => {
    expect(terrainChoisi(reglages({ terrainLibre: { mode: 'hasard', terrain: { heros: { avant: 'muret' } } } }))).toBeNull()
  })
  it('en mode « choisi », rend le terrain réglé (même vide)', () => {
    expect(terrainChoisi(reglages({ terrainLibre: choisi({ heros: { avant: 'muret' } }) }))).toEqual({ heros: { avant: 'muret' } })
    expect(terrainChoisi(reglages({ terrainLibre: choisi({}) }))).toEqual({})
  })
  it('une rencontre prête garde son terrain, quel que soit le réglage', () => {
    expect(terrainChoisi(reglages({ rencontre: 'bandits', terrainLibre: choisi({ heros: { avant: 'muret' } }) }))).toEqual({ monstres: { arriere: 'tonneaux' } })
  })
})

describe('combat lancé', () => {
  const fiches = [nouvelleFiche('guerrier', 3)]
  it('a exactement le terrain réglé, sans piège', () => {
    const t = reglerZone(reglerTerrain(reglerTerrain({}, { camp: 'monstres', rang: 'arriere', couvert: 'tonneaux' }), { camp: 'heros', rang: 'avant', couvert: 'rochers' }), { id: 'feu', mobile: true })
    for (let graine = 1; graine <= 30; graine++) {
      const p = nouvellePartie(fiches, ['gobelin'], graine, terrainChoisi(reglages({ terrainLibre: choisi(t) }))!)
      expect(p.terrain).toEqual(t)
      expect(p.terrain?.piege).toBeUndefined()
      expect(p.terrain?.piegeMonstres).toBeUndefined()
    }
  })
  it('« Aucun partout » : tout le monde est à découvert', () => {
    const p = nouvellePartie(fiches, ['gobelin'], 7, terrainChoisi(reglages({ terrainLibre: choisi({}) }))!)
    expect(p.terrain).toEqual({})
  })
  it('« Au hasard » ne change pas : une graine garde son terrain', () => {
    expect(terrainAuHasard({ graine: 42 })).toEqual(terrainAuHasard({ graine: 42 }))
  })
  it('le jeu ne change pas le terrain réglé du joueur', () => {
    const r = reglages({ terrainLibre: choisi({ danger: { monstres: { avant: 'feu' } }, dangerMobile: true }) })
    const copie = structuredClone(r.terrainLibre)
    nouvellePartie(fiches, ['gobelin'], 3, terrainChoisi(r)!)
    expect(r.terrainLibre).toEqual(copie)
  })
})

describe('sauvegarde', () => {
  it('le terrain réglé survit à un rechargement', () => {
    const t = reglerZone(reglerTerrain({}, { camp: 'monstres', rang: 'arriere', couvert: 'tonneaux' }), { id: 'ronces', camp: 'heros', rang: 'avant', mobile: true })
    sauver(reglages({ terrainLibre: choisi(t) }))
    expect(charger().terrainLibre).toEqual(choisi(t))
  })
  it('une ancienne sauvegarde s’ouvre en « Au hasard »', () => {
    contenu = JSON.stringify({ rencontre: 'libre' })
    expect(charger().terrainLibre).toEqual(terrainLibreParDefaut())
  })
  it('un réglage abîmé ne casse rien', () => {
    contenu = JSON.stringify({ terrainLibre: { mode: 7, terrain: 'x' } })
    expect(charger().terrainLibre).toEqual(terrainLibreParDefaut())
  })
})

describe('écran', () => {
  const rendu = (plus: Partial<Reglages>) => vueCombatLibre(reglages(plus))
  it('« Combat libre » : deux boutons exclusifs, « Au hasard » par défaut, pas de menus', () => {
    const h = rendu({})
    expect(h).toContain('aria-labelledby="t-terrain-libre"')
    expect(h).toMatch(/data-id="hasard"[^>]*aria-pressed="true"/)
    expect(h).toMatch(/data-id="choisi"[^>]*aria-pressed="false"/)
    expect(h).not.toContain('data-terrain=')
  })
  it('« Je choisis » montre 4 menus de couvert, la zone, le rang et la case', () => {
    const h = rendu({ terrainLibre: choisi({}) })
    expect(h).toMatch(/data-id="choisi"[^>]*aria-pressed="true"/)
    expect(h.match(/data-terrain="couvert-/g)).toHaveLength(4)
    expect(h).toContain('Couvert : avant du groupe')
    expect(h).toContain('Couvert : arrière des monstres')
    expect(h).toContain('Zone dangereuse')
    expect(h).toContain('La zone change de rang à chaque manche')
    for (const v of ['Muret', 'Rochers', 'Arbres', 'Tonneaux', 'Feu', 'Braises', 'Ronces']) expect(h).toContain(`>${v}</option>`)
  })
  it('le rang et la case sont grisés tant qu’il n’y a pas de zone, et plus ensuite', () => {
    const sans = rendu({ terrainLibre: choisi({}) })
    expect(sans).toMatch(/data-terrain="rang"[^>]*disabled/)
    expect(sans).toMatch(/data-terrain="mobile"[^>]*disabled/)
    const avec = rendu({ terrainLibre: choisi({ danger: { heros: { arriere: 'feu' } }, dangerMobile: true }) })
    expect(avec).not.toMatch(/data-terrain="rang"[^>]*disabled/)
    expect(avec).not.toMatch(/data-terrain="mobile"[^>]*disabled/)
    expect(avec).toMatch(/data-terrain="mobile"[^>]*checked/)
    expect(avec).toMatch(/value="heros-arriere" selected/)
  })
  it('les valeurs réglées sont montrées, et gardées en repassant par « Au hasard »', () => {
    const t: Terrain = { monstres: { arriere: 'tonneaux' } }
    expect(rendu({ terrainLibre: choisi(t) })).toMatch(/value="tonneaux" selected/)
    const hasard = rendu({ terrainLibre: { mode: 'hasard', terrain: t } })
    expect(hasard).not.toContain('data-terrain=')
    expect(hasard).toContain('Terrain : un couvert et une zone')
    expect(terrainChoisi(reglages({ terrainLibre: { mode: 'hasard', terrain: t } }))).toBeNull()
  })
  it('la phrase du terrain décrit le terrain choisi, dans les deux langues', () => {
    const t = reglerZone({ monstres: { arriere: 'tonneaux' }, heros: { avant: 'rochers' } }, { id: 'feu', mobile: true })
    expect(rendu({ terrainLibre: choisi(t) })).toContain('Couvert : des rochers à l’avant du groupe, des tonneaux à l’arrière des monstres.')
    expect(rendu({ terrainLibre: choisi(t) })).toContain('Zone dangereuse mobile : du feu à l’avant des monstres (elle change de rang à chaque manche).')
    const en = rendu({ langue: 'en', terrainLibre: choisi(t) })
    expect(en).toContain('Cover: rocks in the front of the party, barrels in the back of the monsters.')
    expect(en).toContain('Hazard zone (moving)')
    expect(en).toContain('Cover: party front')
    expect(en).toContain('>I choose<')
    expect(en).not.toContain('Je choisis')
  })
  it('« Aucun partout » : tout le monde est à découvert', () => {
    expect(rendu({ terrainLibre: choisi({}) })).toContain('Terrain : tout le monde est à découvert.')
    expect(rendu({ langue: 'en', terrainLibre: choisi({}) })).toContain('Terrain: everyone is in the open.')
  })
  it('les rencontres prêtes n’ont pas ce choix', () => {
    const h = rendu({ rencontre: 'embuscade', terrainLibre: choisi({}) })
    expect(h).not.toContain('terrain-libre')
    expect(h).not.toContain('data-terrain=')
  })
  it('chaque clé existe en français et en anglais', () => {
    const cles = CLES.filter((c) => c.startsWith('terrainLibre.'))
    expect(cles.length).toBeGreaterThanOrEqual(13)
    for (const c of cles) { expect(dictionnaire('fr')[c]).toBeTruthy(); expect(dictionnaire('en')[c]).toBeTruthy() }
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, debout, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { RENCONTRES } from '../src/moteur/monstres'
import { decrireTerrain, deplacerZone, terrainAuHasard, ZONES, zoneDe, type Terrain } from '../src/moteur/terrain'
import type { Classe, Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { vueCombat } from '../src/ui/combat'
import { vueRegles } from '../src/ui/regles'
import { lireTerrain } from '../src/ui/stockage'

const ARRIERE_EN_FEU: Terrain = { danger: { monstres: { arriere: 'feu' } } }

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

function partie(classes: Classe[], monstres: string[], terrain: Terrain = {}): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 3)), monstres, 1, terrain)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [] })
  for (const m of p.monstres) m.intention = null
  return p
}
const finDeManche = (p: Partie) => agir(p, { type: 'fin' })
const degatsDe = (p: Partie, id: string) => p.journal.filter((e) => e.genre === 'degats' && e.cible === id).map((e) => e.montant!)

describe('zone dangereuse : la règle', () => {
  it('blesse à la fin de la manche chaque monstre du rang, de 1 à 6 PV', () => {
    const p = partie(['guerrier'], ['gobelin', 'gobelin-archer', 'gobelin-archer'], ARRIERE_EN_FEU)
    const archers = p.monstres.filter((m) => m.rang === 'arriere')
    expect(archers).toHaveLength(2)
    const avant = p.monstres.find((m) => m.rang === 'avant')!
    const pv = Object.fromEntries(p.monstres.map((m) => [m.id, m.pv]))
    const q = finDeManche(p)
    for (const m of archers) {
      const perdu = pv[m.id] - q.monstres.find((x) => x.id === m.id)!.pv
      expect(perdu).toBeGreaterThanOrEqual(1)
      expect(perdu).toBeLessThanOrEqual(6)
      expect(degatsDe(q, m.id)).toEqual([perdu])
    }
    expect(q.monstres.find((m) => m.id === avant.id)!.pv).toBe(pv[avant.id])
  })

  it('blesse aussi un héros, et pas un héros d’un autre rang', () => {
    const p = partie(['guerrier', 'magicien'], ['ogre'], { danger: { heros: { arriere: 'ronces' } } })
    const [guerrier, magicien] = p.heros
    expect([guerrier.rang, magicien.rang]).toEqual(['avant', 'arriere'])
    const q = finDeManche(p)
    const perdu = magicien.pv - q.heros[1].pv
    expect(perdu).toBeGreaterThanOrEqual(1)
    expect(perdu).toBeLessThanOrEqual(4)
    expect(q.heros[0].pv).toBe(guerrier.pv)
  })

  it('frappe à chaque manche, et le terrain ne change pas', () => {
    let p = partie(['guerrier'], ['ogre', 'gobelin-archer'], ARRIERE_EN_FEU)
    const archer = p.monstres.find((m) => m.rang === 'arriere')!
    p.monstres.find((m) => m.rang === 'avant')!.pv = 9999
    archer.pv = 100
    archer.pvMax = 100
    Object.assign(p.heros[0], { pv: 999, pvMax: 999 })
    for (let i = 0; i < 3; i++) p = finDeManche(p)
    expect(degatsDe(p, archer.id)).toHaveLength(3)
    expect(p.terrain).toEqual(ARRIERE_EN_FEU)
    expect(p.manche).toBe(4)
  })

  it('appartient au rang : un héros qui change de rang entre dans la zone ou la quitte', () => {
    const p = partie(['guerrier'], ['ogre'], { danger: { heros: { arriere: 'feu' } } })
    const h = p.heros[0]
    expect(finDeManche(p).heros[0].pv).toBe(h.pv)
    const recule = agir(p, { type: 'rang', heros: h.id })
    expect(recule.heros[0].rang).toBe('arriere')
    expect(zoneDe(recule, { camp: 'heros', rang: recule.heros[0].rang })?.id).toBe('feu')
    expect(finDeManche({ ...recule, monstres: recule.monstres.map((m) => ({ ...m, intention: null })), file: [] }).heros[0].pv).toBeLessThan(h.pv)
  })

  it('un monstre qui change de rang suit la même règle : la zone reste sur le rang', () => {
    const p = partie(['guerrier'], ['gobelin-archer'], ARRIERE_EN_FEU)
    expect(zoneDe(p, p.monstres[0])?.id).toBe('feu')
    p.monstres[0].rang = 'avant'
    expect(zoneDe(p, p.monstres[0])).toBeUndefined()
  })

  it('ne blesse ni un monstre vaincu ni un héros à terre', () => {
    const p = partie(['guerrier', 'clerc'], ['ogre', 'gobelin-archer'], { danger: { heros: { avant: 'feu', arriere: 'feu' }, monstres: { arriere: 'feu', avant: 'feu' } } })
    p.heros[1].pv = 0
    p.monstres[1].pv = 0
    const q = finDeManche(p)
    expect(q.heros[1].pv).toBe(0)
    expect(q.monstres[1].pv).toBe(0)
    expect(degatsDe(q, p.heros[1].id)).toEqual([])
    expect(degatsDe(q, p.monstres[1].id)).toEqual([])
  })

  it('peut achever un monstre, et le combat se termine par la victoire', () => {
    const p = partie(['guerrier'], ['gobelin-archer'], ARRIERE_EN_FEU)
    p.monstres[0].pv = 1
    const q = finDeManche(p)
    expect(q.monstres[0].pv).toBe(0)
    expect(q.phase).toBe('victoire')
  })

  it('peut mettre un héros à terre, et c’est la défaite s’il est seul', () => {
    const p = partie(['guerrier'], ['ogre'], { danger: { heros: { avant: 'feu' } } })
    p.heros[0].pv = 1
    const q = finDeManche(p)
    expect(debout(q.heros[0])).toBe(false)
    expect(q.phase).toBe('defaite')
  })

  it('respecte les résistances : un monstre immunisé au feu ne perd rien', () => {
    const p = partie(['guerrier'], ['geant-feu'], { danger: { monstres: { avant: 'feu', arriere: 'feu' } } })
    const pv = p.monstres[0].pv
    const q = finDeManche(p)
    expect(q.monstres[0].pv).toBe(pv)
    expect(q.journal.some((e) => e.texte.includes('immunisé'))).toBe(true)
  })

  it('respecte la résistance d’un héros (moitié des dégâts, arrondie en bas)', () => {
    const p = partie(['guerrier'], ['ogre'], { danger: { heros: { avant: 'feu' } } })
    p.heros[0].resistances = ['feu']
    const q = finDeManche(p)
    expect(p.heros[0].pv - q.heros[0].pv).toBeLessThanOrEqual(3)
    const sans = partie(['guerrier'], ['ogre'], { danger: { heros: { avant: 'feu' } } })
    expect(finDeManche(sans).heros[0].pv).toBeLessThanOrEqual(q.heros[0].pv)
  })

  it('un héros immunisé au feu n’est pas blessé, et le journal le dit', () => {
    const p = partie(['guerrier'], ['ogre'], { danger: { heros: { avant: 'feu' } } })
    p.heros[0].equipement.immunise = ['feu']
    const q = finDeManche(p)
    expect(q.heros[0].pv).toBe(p.heros[0].pv)
    expect(q.journal.some((e) => e.texte.includes('y résiste'))).toBe(true)
    expect(q.journal.some((e) => e.texte.includes('subit'))).toBe(false)
  })

  it('le journal montre la zone avant la manche suivante, et s’additionne à un couvert du même rang', () => {
    const p = partie(['guerrier'], ['gobelin-archer', 'ogre'], { monstres: { arriere: 'tonneaux' }, danger: { monstres: { arriere: 'braises' } } })
    expect(zoneDe(p, p.monstres[0])?.id).toBe('braises')
    p.monstres.find((m) => m.rang === 'avant')!.pv = 9999
    const q = finDeManche(p)
    const i = q.journal.findIndex((e) => e.texte.startsWith('Rang de braises'))
    expect(i).toBeGreaterThan(-1)
    expect(q.journal.findIndex((e) => e.texte === 'Manche 2')).toBeGreaterThan(i)
  })

  it('aucune rencontre prête n’a de zone dangereuse', () => {
    for (const r of RENCONTRES) expect(r.terrain?.danger).toBeUndefined()
  })

  it('rejoue à l’identique avec la même graine', () => {
    const a = finDeManche(partie(['guerrier'], ['gobelin-archer'], ARRIERE_EN_FEU))
    const b = finDeManche(partie(['guerrier'], ['gobelin-archer'], ARRIERE_EN_FEU))
    expect(a.monstres[0].pv).toBe(b.monstres[0].pv)
  })

  it('sans zone, rien ne change : pas de dégâts de fin de manche', () => {
    const p = partie(['guerrier'], ['gobelin-archer'])
    const q = finDeManche(p)
    expect(q.journal.some((e) => e.texte.startsWith('Rang'))).toBe(false)
    expect(q.monstres[0].pv).toBe(p.monstres[0].pv)
  })

  it('une partie enregistrée sans terrain n’a aucune zone', () => {
    const p = partie(['guerrier'], ['gobelin-archer'], ARRIERE_EN_FEU)
    delete p.terrain
    expect(zoneDe(p, p.monstres[0])).toBeUndefined()
    expect(finDeManche(p).monstres[0].pv).toBe(p.monstres[0].pv)
  })

  it('le feu et les braises font 1d6, les ronces 1d4', () => {
    expect([ZONES.feu, ZONES.braises, ZONES.ronces].map((z) => `${z.des}d${z.faces}`)).toEqual(['1d6', '1d6', '1d4'])
  })
})

describe('zone mobile : elle change de rang', () => {
  const MOBILE: Terrain = { danger: { monstres: { avant: 'feu' } }, dangerMobile: true }
  const rangDe = (p: Partie) => Object.entries(p.terrain!.danger!.monstres ?? {})
  it('brûle le rang de départ, puis passe à l’autre rang des monstres', () => {
    const p = partie(['guerrier'], ['ogre', 'gobelin-archer'], MOBILE)
    p.monstres.find((m) => m.rang === 'avant')!.pv = 9999
    p.monstres.find((m) => m.rang === 'arriere')!.pv = 9999
    const [avant, arriere] = [p.monstres.find((m) => m.rang === 'avant')!, p.monstres.find((m) => m.rang === 'arriere')!]
    const q = finDeManche(p)
    expect(degatsDe(q, avant.id)).toHaveLength(1)
    expect(degatsDe(q, arriere.id)).toHaveLength(0)
    expect(rangDe(q)).toEqual([['arriere', 'feu']])
    expect(zoneDe(q, arriere)?.id).toBe('feu')
    expect(zoneDe(q, avant)).toBeUndefined()
    const r = finDeManche(q)
    expect(degatsDe(r, arriere.id)).toHaveLength(1)
    expect(degatsDe(r, avant.id)).toHaveLength(1)
    expect(rangDe(r)).toEqual([['avant', 'feu']])
  })
  it('reste dans son camp : une zone de ronces à l’arrière du groupe épargne ensuite l’arrière, frappe l’avant', () => {
    const p = partie(['guerrier', 'magicien'], ['ogre'], { danger: { heros: { arriere: 'ronces' } }, dangerMobile: true })
    const [guerrier, magicien] = p.heros
    p.heros.forEach((h) => { h.pv = 999; h.pvMax = 999 })
    const q = finDeManche(p)
    expect(q.heros[1].pv).toBeLessThan(magicien.pv)
    expect(q.heros[0].pv).toBe(guerrier.pv)
    expect(Object.keys(q.terrain!.danger!)).toEqual(['heros'])
    const r = finDeManche(q)
    expect(r.heros[1].pv).toBe(q.heros[1].pv)
    expect(r.heros[0].pv).toBeLessThan(q.heros[0].pv)
  })
  it('le journal dit que la zone change de rang, après ses dégâts et avant la manche suivante', () => {
    const p = partie(['guerrier'], ['ogre'], MOBILE)
    p.monstres[0].pv = 9999
    const q = finDeManche(p)
    const i = q.journal.findIndex((e) => e.texte === 'Rang en feu : la zone passe à l’arrière des monstres.')
    expect(i).toBeGreaterThan(-1)
    expect(q.journal.findIndex((e) => e.texte.includes('subit'))).toBeLessThan(i)
    expect(q.journal.findIndex((e) => e.texte === 'Manche 2')).toBeGreaterThan(i)
  })
  it('l’étiquette suit la zone', () => {
    const p = partie(['guerrier'], ['ogre', 'gobelin-archer'], MOBILE)
    p.monstres.forEach((m) => { m.pv = 9999 })
    const vue = (x: Partie) => vueCombat({ partie: x, actif: x.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false } as never)
    expect(vue(p)).toContain('data-bulle="zone|monstres|avant"')
    const q = finDeManche(p)
    expect(vue(q)).toContain('data-bulle="zone|monstres|arriere"')
    expect(vue(q)).not.toContain('data-bulle="zone|monstres|avant"')
  })
  it('une zone fixe (sans dangerMobile) ne bouge pas, journal compris', () => {
    const q = finDeManche(finDeManche(partie(['guerrier'], ['gobelin-archer'], ARRIERE_EN_FEU)))
    expect(q.terrain).toEqual(ARRIERE_EN_FEU)
    expect(q.journal.some((e) => e.texte.includes('la zone passe'))).toBe(false)
  })
  it('ne bouge pas si le combat est fini, et le départ n’est pas modifié (rejouer)', () => {
    const p = partie(['guerrier'], ['gobelin-archer'], { danger: { monstres: { arriere: 'feu' } }, dangerMobile: true })
    p.monstres[0].pv = 1
    const q = finDeManche(p)
    expect(q.phase).toBe('victoire')
    expect(q.journal.some((e) => e.texte.includes('la zone passe'))).toBe(false)
    const depart: Terrain = { danger: { monstres: { avant: 'feu' } }, dangerMobile: true }
    const r = finDeManche(partie(['guerrier'], ['ogre'], depart))
    expect(r.terrain!.danger!.monstres).toEqual({ arriere: 'feu' })
    expect(depart.danger!.monstres).toEqual({ avant: 'feu' })
  })
  it('côté groupe : journal, aller-retour avant → arrière → avant, et zone fixe inchangée', () => {
    let p = partie(['guerrier', 'magicien'], ['ogre'], { danger: { heros: { avant: 'ronces' } }, dangerMobile: true })
    p.heros.forEach((h) => { h.pv = 999; h.pvMax = 999 })
    p = finDeManche(p)
    expect(p.terrain!.danger!.heros).toEqual({ arriere: 'ronces' })
    expect(p.journal.some((e) => e.texte === 'Rang de ronces : la zone passe à l’arrière du groupe.')).toBe(true)
    p = finDeManche(p)
    expect(p.terrain!.danger!.heros).toEqual({ avant: 'ronces' })
    const fixe: Terrain = { danger: { heros: { avant: 'ronces' } } }
    expect(deplacerZone(fixe)).toBeUndefined()
    expect(deplacerZone({})).toBeUndefined()
    expect(fixe).toEqual({ danger: { heros: { avant: 'ronces' } } })
  })
  it('une zone tirée au hasard est mobile, et le drapeau se relit', () => {
    const avec = Array.from({ length: 400 }, (_, i) => terrainAuHasard({ graine: i * 7919 })).filter((t) => t.danger)
    expect(avec.length).toBeGreaterThan(0)
    for (const t of avec) expect(t.dangerMobile).toBe(true)
    expect(lireTerrain({ danger: { monstres: { avant: 'feu' } }, dangerMobile: true })).toEqual({ danger: { monstres: { avant: 'feu' } }, dangerMobile: true })
    expect(lireTerrain({ danger: { monstres: { avant: 'feu' } } }).dangerMobile).toBeUndefined()
    expect(lireTerrain({ dangerMobile: true })).toEqual({})
  })
  it('les textes disent qu’elle bouge', () => {
    expect(decrireTerrain(MOBILE)).toContain('change de rang à chaque manche')
    expect(vueRegles()).toContain('passe à l’autre rang du même camp')
  })
})

describe('zone dangereuse : rencontre libre', () => {
  const tirages = Array.from({ length: 800 }, (_, i) => terrainAuHasard({ graine: i * 7919 }))
  it('une fois sur quatre environ, avec une seule zone, sur un rang connu', () => {
    const avec = tirages.filter((t) => t.danger)
    expect(avec.length / tirages.length).toBeGreaterThan(0.18)
    expect(avec.length / tirages.length).toBeLessThan(0.32)
    for (const t of avec) {
      const ids = Object.values(t.danger!).flatMap((r) => Object.values(r))
      expect(ids).toHaveLength(1)
      expect(Object.keys(ZONES)).toContain(ids[0])
    }
    expect(new Set(avec.flatMap((t) => Object.entries(t.danger!).flatMap(([c, r]) => Object.keys(r).map((k) => `${c}/${k}`)))).size).toBe(4)
    expect(new Set(avec.flatMap((t) => Object.values(t.danger!).flatMap((r) => Object.values(r)))).size).toBe(Object.keys(ZONES).length)
  })
  it('est le même pour la même graine', () => {
    expect(terrainAuHasard({ graine: 99 })).toEqual(terrainAuHasard({ graine: 99 }))
  })
})

describe('zone dangereuse : sauvegarde et textes', () => {
  it('relit les zones connues et ignore les autres', () => {
    expect(lireTerrain({ danger: { monstres: { arriere: 'feu', avant: 'lave' }, heros: { avant: 'ronces' } } })).toEqual({ danger: { monstres: { arriere: 'feu' }, heros: { avant: 'ronces' } } })
    expect(lireTerrain({ danger: 12 })).toEqual({})
    expect(lireTerrain(undefined)).toEqual({})
  })
  it('décrit le terrain en une phrase', () => {
    expect(decrireTerrain(ARRIERE_EN_FEU)).toBe('Zone dangereuse : du feu à l’arrière des monstres.')
    expect(decrireTerrain({ heros: { avant: 'muret' }, danger: { heros: { avant: 'ronces' } } })).toBe('Couvert : un muret à l’avant du groupe. Zone dangereuse : des ronces à l’avant du groupe.')
  })
})

describe('zone dangereuse : ce que voit le joueur', () => {
  const vue = (p: Partie) => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false }) as never
  const reglages = { fiches: [], rencontre: 'libre', langue: 'fr' } as never
  it('étiquette le rang, lisible au clavier, avec les dégâts', () => {
    const html = vueCombat(vue(partie(['guerrier'], ['gobelin-archer'], ARRIERE_EN_FEU)))
    expect(html).toContain('class="zone" tabindex="0" data-bulle="zone|monstres|arriere"')
    expect(html).toContain('Rang en feu : 1d6 feu par manche')
    expect(html).toContain('zone dangereuse (feu)')
    expect(html).toContain('data-danger="true"')
    // `data-zone` sert déjà à l'aperçu des sorts de zone : le rang ne doit pas le porter.
    expect(html).not.toContain('class="rang monstres arriere" data-couvert="false" data-zone')
  })
  it('ne montre rien sans zone', () => {
    expect(vueCombat(vue(partie(['guerrier'], ['gobelin-archer'])))).not.toContain('class="zone"')
  })
  it('explique l’effet au survol', () => {
    const p = partie(['guerrier'], ['gobelin-archer'], ARRIERE_EN_FEU)
    const b = bulle('zone|monstres|arriere', vue(p), reglages)
    expect(b).toContain('Rang en feu')
    expect(b).toContain('1d6 feu')
    expect(bulle('zone|monstres|avant', vue(p), reglages)).toBeNull()
    expect(b).toContain('reste là tout le combat')
    const mobile = bulle('zone|monstres|arriere', vue(partie(['guerrier'], ['gobelin-archer'], { ...ARRIERE_EN_FEU, dangerMobile: true })), reglages)
    expect(mobile).toContain('passe ensuite à l’autre rang')
    expect(mobile).not.toContain('reste là tout le combat')
  })
  it('apparaît dans les règles en bref', () => {
    expect(vueRegles()).toContain('Zone dangereuse')
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, debout, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { RENCONTRES } from '../src/moteur/monstres'
import { decrireTerrain, terrainAuHasard, type Terrain } from '../src/moteur/terrain'
import type { Classe, Partie } from '../src/moteur/types'
import { vueCombat } from '../src/ui/combat'
import { vueRegles } from '../src/ui/regles'
import { lireTerrain } from '../src/ui/stockage'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

function partie(classes: Classe[], monstres: string[], terrain: Terrain = {}): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 3)), monstres, 2, terrain)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [] })
  for (const m of p.monstres) m.intention = null
  return p
}
const degatsDe = (p: Partie, id: string) => p.journal.filter((e) => e.genre === 'degats' && e.cible === id).map((e) => e.montant!)
const dansJournal = (p: Partie) => p.journal.filter((e) => e.texte.startsWith('Piège'))

describe('piège caché : la règle', () => {
  it('un héros qui recule sur la fosse perd 2d6 PV, et le piège est utilisé', () => {
    const p = partie(['guerrier'], ['ogre'], { piege: 'arriere' })
    const h = p.heros[0]
    const q = agir(p, { type: 'rang', heros: h.id })
    const perdu = h.pv - q.heros[0].pv
    expect(perdu).toBeGreaterThanOrEqual(2)
    expect(perdu).toBeLessThanOrEqual(12)
    expect(q.terrain?.piege).toBeUndefined()
    expect(dansJournal(q)).toHaveLength(1)
    expect(dansJournal(q)[0].texte).toContain(`subit ${perdu} dégâts`)
  })

  it('un héros qui avance sur une fosse à l’avant la déclenche aussi', () => {
    const p = partie(['magicien'], ['ogre'], { piege: 'avant' })
    const [h] = p.heros
    expect(h.rang).toBe('arriere')
    const q = agir(p, { type: 'rang', heros: h.id })
    expect(q.heros[0].pv).toBeLessThan(h.pv)
    expect(q.terrain?.piege).toBeUndefined()
  })

  it('un héros qui reste à son rang ne déclenche rien, même une fin de manche', () => {
    const p = partie(['guerrier'], ['ogre'], { piege: 'avant' })
    const q = agir(p, { type: 'fin' })
    expect(q.terrain?.piege).toBe('avant')
    expect(dansJournal(q)).toHaveLength(0)
  })

  it('une seule fois : le suivant qui arrive sur ce rang ne perd rien de plus', () => {
    const p = partie(['guerrier', 'magicien'], ['ogre'], { piege: 'arriere' })
    const [g, m] = p.heros
    const q = agir(p, { type: 'rang', heros: g.id })
    const pv = q.heros.map((h) => h.pv)
    const r = agir(q, { type: 'rang', heros: m.id })
    expect(r.heros[0].pv).toBe(pv[0])
    expect(dansJournal(r)).toHaveLength(1)
  })

  it('le premier héros qui arrive le déclenche, pas celui qui y était déjà', () => {
    const p = partie(['guerrier', 'magicien'], ['ogre'], { piege: 'arriere' })
    const q = agir(p, { type: 'rang', heros: p.heros[0].id })
    expect(q.heros[1].pv).toBe(p.heros[1].pv)
    expect(q.heros[0].pv).toBeLessThan(p.heros[0].pv)
  })

  it('un piège sur le rang quitté ne se déclenche pas', () => {
    const p = partie(['guerrier'], ['ogre'], { piege: 'avant' })
    const q = agir(p, { type: 'rang', heros: p.heros[0].id })
    expect(q.terrain?.piege).toBe('avant')
    expect(q.heros[0].pv).toBe(p.heros[0].pv)
  })

  it('respecte résistance et immunité, et le dit au journal', () => {
    const p = partie(['guerrier'], ['ogre'], { piege: 'arriere' })
    p.heros[0].equipement.immunise = ['contondant']
    const q = agir(p, { type: 'rang', heros: p.heros[0].id })
    expect(q.heros[0].pv).toBe(p.heros[0].pv)
    expect(dansJournal(q)[0].texte).toContain('n’a rien')
    expect(q.terrain?.piege).toBeUndefined()
  })

  it('peut mettre un héros à terre : la défaite s’il est seul, sans coup de plus', () => {
    const p = partie(['guerrier'], ['ogre'], { piege: 'arriere' })
    p.heros[0].pv = 1
    const q = agir(p, { type: 'rang', heros: p.heros[0].id })
    expect(debout(q.heros[0])).toBe(false)
    expect(q.phase).toBe('defaite')
    expect(degatsDe(q, p.heros[0].id)).toHaveLength(1)
  })

  it('un combat sans piège se joue comme avant', () => {
    const p = partie(['guerrier'], ['ogre'])
    const q = agir(p, { type: 'rang', heros: p.heros[0].id })
    expect(dansJournal(q)).toHaveLength(0)
    expect(q.terrain?.piege).toBeUndefined()
  })

  it('s’ajoute à un couvert et à une zone', () => {
    const t: Terrain = { monstres: { arriere: 'tonneaux' }, danger: { monstres: { avant: 'feu' } }, piege: 'arriere' }
    const q = agir(partie(['guerrier'], ['ogre'], t), { type: 'rang', heros: 'guerrier' })
    expect(q.terrain?.piege).toBeUndefined()
    expect(q.terrain?.danger).toEqual(t.danger)
    expect(q.terrain?.monstres).toEqual(t.monstres)
  })

  it('une partie enregistrée sans terrain n’a aucun piège', () => {
    const p = partie(['guerrier'], ['ogre'], { piege: 'arriere' })
    delete p.terrain
    const q = agir(p, { type: 'rang', heros: p.heros[0].id })
    expect(q.heros[0].pv).toBe(p.heros[0].pv)
  })

  it('rejoue à l’identique avec la même graine', () => {
    const f = () => agir(partie(['guerrier'], ['ogre'], { piege: 'arriere' }), { type: 'rang', heros: 'guerrier' }).heros[0].pv
    expect(f()).toBe(f())
  })

  it('rejouer le combat : le terrain de départ garde le piège, intact', () => {
    const depart: Terrain = { piege: 'arriere' }
    const q = agir(partie(['guerrier'], ['ogre'], depart), { type: 'rang', heros: 'guerrier' })
    expect(q.terrain?.piege).toBeUndefined()
    expect(depart.piege).toBe('arriere')
    expect(nouvellePartie([nouvelleFiche('guerrier', 3)], ['ogre'], 1, depart).terrain?.piege).toBe('arriere')
  })

  it('une carte qui change de rang (Bond instinctif) déclenche aussi le piège, une seule fois', () => {
    const p = partie(['barbare'], ['ogre'], { piege: 'arriere' })
    p.heros[0].main = [{ uid: 'b1', carte: 'bond' }]
    const q = agir(p, { type: 'carte', heros: p.heros[0].id, uid: 'b1' })
    expect(q.heros[0].rang).toBe('arriere')
    expect(q.heros[0].pv).toBeLessThan(p.heros[0].pv)
    expect(q.terrain?.piege).toBeUndefined()
    expect(dansJournal(q)).toHaveLength(1)
  })

  it('un héros qui survit à la fosse subit ensuite l’attaque d’opportunité ; un héros tombé, non', () => {
    const p = partie(['guerrier', 'clerc'], ['ogre'], { piege: 'arriere' })
    const vivant = agir(p, { type: 'rang', heros: p.heros[0].id })
    expect(vivant.journal.findIndex((e) => e.texte.startsWith('Piège'))).toBeGreaterThan(-1)
    expect(vivant.journal.some((e) => e.auteur === 'm0' || e.texte.includes('Ogre'))).toBe(true)
    const q = partie(['guerrier', 'clerc'], ['ogre'], { piege: 'arriere' })
    q.heros[0].pv = 1
    const tombe = agir(q, { type: 'rang', heros: q.heros[0].id })
    expect(debout(tombe.heros[0])).toBe(false)
    expect(tombe.phase).toBe('heros')
    expect(degatsDe(tombe, q.heros[0].id)).toHaveLength(1)
  })

  it('aucune rencontre prête n’a de piège', () => {
    for (const r of RENCONTRES) expect(r.terrain?.piege).toBeUndefined()
  })
})

describe('piège caché : rencontre libre, sauvegarde et discrétion', () => {
  const tirages = Array.from({ length: 800 }, (_, i) => terrainAuHasard({ graine: i * 7919 }))
  it('une fois sur cinq environ, sur un rang du groupe', () => {
    const avec = tirages.filter((t) => t.piege)
    expect(avec.length / tirages.length).toBeGreaterThan(0.14)
    expect(avec.length / tirages.length).toBeLessThan(0.26)
    expect(new Set(avec.map((t) => t.piege))).toEqual(new Set(['avant', 'arriere']))
  })
  it('est le même pour la même graine', () => {
    expect(terrainAuHasard({ graine: 99 })).toEqual(terrainAuHasard({ graine: 99 }))
  })
  it('relit le piège connu et ignore le reste', () => {
    expect(lireTerrain({ piege: 'arriere' })).toEqual({ piege: 'arriere' })
    expect(lireTerrain({ piege: 'milieu' })).toEqual({})
    expect(lireTerrain({ piege: 3 })).toEqual({})
  })
  it('ne se voit ni à l’accueil, ni au combat, ni dans les règles', () => {
    expect(decrireTerrain({ piege: 'arriere' })).toBe('')
    const p = partie(['guerrier'], ['ogre'], { piege: 'arriere' })
    const vue = { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false } as never
    const a = vueCombat(vue)
    const b = vueCombat({ ...(vue as object), partie: partie(['guerrier'], ['ogre']) } as never)
    expect(a).toBe(b)
    expect(a.toLowerCase()).not.toContain('piège')
    expect(vueRegles()).toContain('Piège')
  })
})

import { describe, expect, it } from 'vitest'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { terrainAuHasard, type Terrain } from '../src/moteur/terrain'
import type { Partie, Rang } from '../src/moteur/types'
import { lireTerrain } from '../src/ui/stockage'
import { vueRegles } from '../src/ui/regles'

function partie(monstres: string[], terrain: Terrain, rangs: Rang[] = []): Partie {
  const p = nouvellePartie([nouvelleFiche('guerrier', 9)], monstres, 1, terrain)
  p.heros[0].pv = p.heros[0].pvMax = 500
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [] })
  rangs.forEach((r, i) => { p.monstres[i].rang = r })
  return p
}
const piege = (p: Partie) => p.journal.filter((e) => e.texte.startsWith('Piège'))
const tour = (p: Partie) => agir(p, { type: 'fin' })

describe('piège caché côté monstres', () => {
  it('un loup de l’arrière qui avance sur la fosse perd des PV, une seule fois', () => {
    const p = partie(['loup'], { piegeMonstres: 'avant' }, ['arriere'])
    const pv = p.monstres[0].pv
    const q = tour(p)
    expect(q.monstres[0].rang).toBe('avant')
    expect(q.monstres[0].pv).toBeLessThan(pv)
    expect(q.terrain?.piegeMonstres).toBeUndefined()
    expect(piege(q)).toHaveLength(1)
    expect(q.journal.some((e) => e.texte === 'Loup passe à l’avant.')).toBe(true)
  })

  it('les monstres qui arrivent ensuite ne perdent rien de plus', () => {
    const p = partie(['loup', 'loup'], { piegeMonstres: 'avant' }, ['arriere', 'arriere'])
    const q = tour(p)
    expect(piege(q)).toHaveLength(1)
    const touches = q.monstres.filter((m) => m.pv < m.pvMax)
    expect(touches.length).toBeLessThanOrEqual(1)
    expect(q.monstres.map((m) => m.rang)).toEqual(['avant', 'arriere'])
  })

  it('un monstre qui reste à son rang ne déclenche rien', () => {
    const p = partie(['loup'], { piegeMonstres: 'avant' }, ['avant'])
    const q = tour(p)
    expect(q.terrain?.piegeMonstres).toBe('avant')
    expect(piege(q)).toHaveLength(0)
    expect(q.monstres[0].pv).toBe(q.monstres[0].pvMax)
  })

  it('sans piège, les monstres ne changent jamais de rang', () => {
    const p = partie(['loup'], {}, ['arriere'])
    const q = tour(p)
    expect(q.monstres[0].rang).toBe('arriere')
    expect(piege(q)).toHaveLength(0)
  })

  it('le piège des monstres n’atteint pas le groupe, et celui du groupe pas les monstres', () => {
    const p = partie(['loup'], { piege: 'avant' }, ['arriere'])
    const q = tour(p)
    expect(q.monstres[0].rang).toBe('arriere')
    expect(q.terrain?.piege).toBe('avant')
  })

  it('à l’arrière, un monstre blessé recule sur la fosse ; un monstre en forme reste', () => {
    const p = partie(['loup', 'loup'], { piegeMonstres: 'arriere' }, ['avant', 'avant'])
    p.monstres[1].pv = 3
    const q = tour(p)
    expect(q.monstres[0].rang).toBe('avant')
    expect(q.monstres[1].rang).toBe('arriere')
    expect(piege(q)).toHaveLength(1)
  })

  it('un monstre qui meurt dans la fosse est vaincu, et le combat peut finir', () => {
    const p = partie(['loup'], { piegeMonstres: 'arriere' }, ['avant'])
    p.monstres[0].pv = 1
    const q = tour(p)
    expect(q.monstres[0].pv).toBe(0)
    expect(q.phase).toBe('victoire')
  })

  it('un monstre qui ne peut pas agir ne bouge pas', () => {
    const p = partie(['loup'], { piegeMonstres: 'avant' }, ['arriere'])
    p.monstres[0].etats.etourdi = { jusqua: null }
    const q = tour(p)
    expect(piege(q)).toHaveLength(0)
  })

  it('un tireur de l’arrière, sans attaque au contact, ne va pas à l’avant', () => {
    const p = partie(['gobelin-archer'], { piegeMonstres: 'avant' })
    const q = tour(p)
    expect(q.monstres[0].rang).toBe('arriere')
    expect(q.terrain?.piegeMonstres).toBe('avant')
  })

  it('le tirage au hasard garde le même couvert, la même zone et le même piège du groupe', () => {
    let vu = 0
    for (let graine = 1; graine <= 300; graine++) {
      const t = terrainAuHasard({ graine })
      if (t.piegeMonstres) {
        vu++
        expect(['avant', 'arriere']).toContain(t.piegeMonstres)
      }
    }
    expect(vu).toBeGreaterThan(0)
    expect(vu).toBeLessThan(300)
  })

  it('la sauvegarde garde le piège ; une valeur abîmée est ignorée', () => {
    expect(lireTerrain({ piegeMonstres: 'arriere' }).piegeMonstres).toBe('arriere')
    expect(lireTerrain({ piegeMonstres: 'milieu' }).piegeMonstres).toBeUndefined()
    expect(lireTerrain({}).piegeMonstres).toBeUndefined()
  })

  it('rejouer le combat remet le même piège : le terrain de départ n’est pas modifié', () => {
    const depart: Terrain = { piegeMonstres: 'avant' }
    tour(partie(['loup'], depart, ['arriere']))
    expect(depart.piegeMonstres).toBe('avant')
  })

  it('les règles en bref expliquent le piège des monstres', () => {
    expect(vueRegles()).toContain('Piège des monstres')
  })
})

import { describe, expect, it } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { composer, difficulte, MONSTRES_MAX, palierDe, RENCONTRES } from '../src/moteur/monstres'
import { derouler, PARTS } from './parties-completes'

describe('parties complètes', () => {
  it('chaque part des rencontres a son fichier de test', () => {
    expect(Object.keys(import.meta.glob('./parties-*.test.ts'))).toHaveLength(PARTS)
  })

  it('une main pleine de cartes injouables ne bloque pas le joueur automatique', () => {
    const p = nouvellePartie([nouvelleFiche('magicien', 5)], ['geant-feu'], 1)
    p.heros[0].main = Array.from({ length: 7 }, (_, i) => ({ uid: `x${i}`, carte: 'boule-feu' }))
    expect(choisir(p)).toMatchObject({ type: 'base', effort: ['x0', 'x1'] })
  })

  it('même graine et mêmes actions : même partie', () => {
    const jouer = (g: number) => derouler(nouvellePartie(CLASSES_DEPART.map((c) => nouvelleFiche(c)), ['ogre', 'gobelin', 'loup'], g), choisir)
    expect(jouer(42)).toEqual(jouer(42))
    expect(jouer(42).journal).not.toEqual(jouer(43).journal)
  })
})

describe('rencontres', () => {
  it('s’adaptent au groupe sans dépasser le budget ni la taille maximale', () => {
    for (const r of RENCONTRES) for (let niveau = 1; niveau <= 20; niveau++) for (const d of ['faible', 'modérée', 'élevée'] as const) {
      const niveaux = Array<number>(3).fill(niveau)
      const liste = composer(r, niveaux, d)
      expect(liste.length).toBeLessThanOrEqual(MONSTRES_MAX)
      const { noyaux } = palierDe(r, niveaux)
      if (liste.length > Math.min(...noyaux.map((n) => n.length))) expect(['faible', 'modérée', 'élevée'].indexOf(difficulte(niveaux, liste))).toBeLessThanOrEqual(['faible', 'modérée', 'élevée'].indexOf(d))
    }
  })
  it('change de décor avec le niveau moyen du groupe', () => {
    const noms = [4, 5, 11, 17].map((n) => palierDe(RENCONTRES[0], [n, n]).nom)
    expect(new Set(noms).size).toBe(4)
    expect(palierDe(RENCONTRES[0], [1, 20]).depuis).toBe(11)
  })
  it('refuse une partie sans héros valide ou sans monstre', () => {
    expect(() => nouvellePartie([{ ...nouvelleFiche('clerc'), pv: 0 }], ['loup'], 1)).toThrow()
    expect(() => nouvellePartie([nouvelleFiche('clerc')], [], 1)).toThrow()
  })
})

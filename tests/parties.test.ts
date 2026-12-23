import { describe, expect, it } from 'vitest'
import { agir, MAIN_MAX, nouvellePartie } from '../src/moteur/combat'
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { alea } from '../src/moteur/hasard'
import { choisir } from '../src/moteur/ia'
import { composer, difficulte, MONSTRES_MAX, palierDe, RENCONTRES } from '../src/moteur/monstres'
import { BASES } from '../src/moteur/cartes'
import { refus } from '../src/moteur/combat'
import type { Action, Classe, Partie } from '../src/moteur/types'

const enCours = (p: Partie) => p.phase === 'heros' || p.phase === 'reaction'

function verifier(p: Partie) {
  for (const c of [...p.heros, ...p.monstres]) {
    expect(c.pv).toBeGreaterThanOrEqual(0)
    expect(c.pv).toBeLessThanOrEqual(c.pvMax)
  }
  for (const h of p.heros) {
    expect(h.main.length).toBeLessThanOrEqual(MAIN_MAX)
    expect(Math.min(...h.emplacements)).toBeGreaterThanOrEqual(0)
    const cartes = [...h.main, ...h.pioche, ...h.defausse].map((c) => c.uid)
    expect(new Set(cartes).size).toBe(cartes.length)
  }
  for (const pile of [p.destin.heros, p.destin.monstres]) expect(new Set(pile).size).toBe(pile.length)
  if (p.phase === 'reaction') expect(p.attente!.options.length).toBeGreaterThan(0)
}

function derouler(p: Partie, joueur: (p: Partie) => Action) {
  for (let i = 0; enCours(p); i++) {
    if (i > 3000) throw new Error('partie sans fin')
    p = agir(p, joueur(p))
    verifier(p)
  }
  return p
}

/** Joueur qui tire au sort parmi les actions permises. */
function auHasard(graine: number) {
  const g = { graine }
  return (p: Partie): Action => {
    if (p.phase === 'reaction') {
      const o = p.attente!.options[Math.floor(alea(g) * p.attente!.options.length)]
      return alea(g) < 0.7 ? { type: 'reagir', heros: o.heros, uid: o.uid } : { type: 'laisser' }
    }
    const cibles = [undefined, ...p.monstres.map((m) => m.id), ...p.heros.map((h) => h.id)]
    const toutes: Action[] = p.heros.flatMap((h): Action[] => [
      { type: 'esquive', heros: h.id }, { type: 'rang', heros: h.id },
      ...cibles.flatMap((cible): Action[] => [
        ...(BASES[h.classe] && cible ? [{ type: 'base', heros: h.id, cible } as Action] : []),
        ...h.main.map((c): Action => ({ type: 'carte', heros: h.id, uid: c.uid, cible, effort: alea(g) < 0.3 ? h.main.filter((x) => x !== c).slice(0, 2).map((x) => x.uid) : [] })),
      ]),
    ])
    const permises = toutes.filter((a) => !refus(p, a))
    return permises.length && alea(g) < 0.9 ? permises[Math.floor(alea(g) * permises.length)] : { type: 'fin' }
  }
}

describe('parties complètes', () => {
  const groupes: Classe[][] = [['guerrier'], ['magicien'], ['guerrier', 'clerc', 'magicien', 'roublard'], ['barbare', 'barde', 'druide', 'ensorceleur'], ['moine', 'occultiste', 'paladin', 'rodeur']]
  describe.each(RENCONTRES)('$id', (r) => {
    it.each([1, 2, 3, 4, 5, 8, 11, 15, 17, 20])('niveau %i : se termine et respecte les invariants', (niveau) => {
      for (const [i, groupe] of groupes.entries()) {
        const fiches = groupe.map((c) => nouvelleFiche(c, niveau))
        const monstres = composer(r, groupe.map(() => niveau), 'élevée')
        for (let g = 0; g < 3; g++) {
          derouler(nouvellePartie(fiches, monstres, g + i * 10), choisir)
          derouler(nouvellePartie(fiches, monstres, g + i * 10), auHasard(g))
        }
      }
    })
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

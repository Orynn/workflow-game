// Parties jouées jusqu'au bout sur chaque rencontre. C'est de loin le test le plus long : il est réparti
// entre `parties-1.test.ts`, `parties-2.test.ts`… car Vitest ne fait tourner en même temps que des fichiers différents.
import { describe, expect, it } from 'vitest'
import { agir, MAIN_MAX, nouvellePartie, refus } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { alea } from '../src/moteur/hasard'
import { choisir } from '../src/moteur/ia'
import { composer, RENCONTRES } from '../src/moteur/monstres'
import { BASES } from '../src/moteur/cartes'
import type { Action, Classe, Partie } from '../src/moteur/types'

/** Nombre de fichiers `parties-N.test.ts`. Chaque rencontre, même nouvelle, tombe dans l'un d'eux. */
export const PARTS = 3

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

export function derouler(p: Partie, joueur: (p: Partie) => Action) {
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

/** Les rencontres de la part `part` (de 0 à PARTS - 1). */
export function partiesCompletes(part: number) {
  const groupes: Classe[][] = [['guerrier'], ['magicien'], ['guerrier', 'clerc', 'magicien', 'roublard'], ['barbare', 'barde', 'druide', 'ensorceleur'], ['moine', 'occultiste', 'paladin', 'rodeur']]
  describe.each(RENCONTRES.filter((_, i) => i % PARTS === part))('$id', (r) => {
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
}

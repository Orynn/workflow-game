// Fabrique les rendus des infobulles d'un héros, pour comparer le français à la copie de référence.
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Classe, Heros, Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import type { VueCombat } from '../src/ui/combat'
import type { Reglages } from '../src/ui/stockage'

export const reglages = (langue: 'fr' | 'en'): Reglages => ({ fiches: [], groupe: [], rencontre: 'pont', difficulte: 'modérée', libre: [], partie: null, depart: null, rapide: false, langue, auto: [] }) as unknown as Reglages
export const vue = (p: Partie): VueCombat => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] }) as unknown as VueCombat

export const CLASSES: Classe[] = ['barbare', 'barde', 'clerc', 'druide', 'ensorceleur', 'guerrier', 'magicien', 'moine', 'occultiste', 'paladin', 'rodeur', 'roublard']

/** Situations d'un héros. */
export const SITUATIONS: Record<string, (h: Heros) => void> = {
  debout: () => {},
  blesse: (h) => { h.pv = Math.max(1, h.pvMax - 6) },
  temporaires: (h) => { h.temporaires = 5 },
  zero0: (h) => { h.pv = 0; h.succes = 0; h.echecs = 0 },
  zero1: (h) => { h.pv = 0; h.succes = 1; h.echecs = 1 },
  zero2: (h) => { h.pv = 0; h.succes = 2; h.echecs = 2 },
  mort: (h) => { h.pv = 0; h.mort = true },
  concentre: (h) => { h.concentration = 'benediction' },
  resistant: (h) => { h.resistances = ['feu', 'froid'] },
  rien: (h) => { h.action = false; h.bonus = false; h.mouvement = false; h.reaction = false },
  beni: (h) => { h.etats.beni = { jusqua: null } },
  maudit: (h) => { h.etats.maudit = { jusqua: null } },
  etats: (h) => { h.etats.gene = { jusqua: null }; h.etats.effraye = { jusqua: null } },
}

export function partieDe(classe: Classe, niveau: number): Partie {
  return nouvellePartie([nouvelleFiche(classe, niveau)], ['ogre'], 3)
}

/** Infobulle `figure|` ou `onglet|` du premier héros, dans une situation. */
export function rendu(classe: Classe, niveau: number, situation: string, genre: 'figure' | 'onglet', langue: 'fr' | 'en'): string {
  const p = partieDe(classe, niveau)
  SITUATIONS[situation](p.heros[0])
  return bulle(`${genre}|${p.heros[0].id}`, vue(p), reglages(langue))!
}

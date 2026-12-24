// Les événements des étapes sans combat de la campagne : des créations originales (noms et textes dans `src/ui/textes-campagne.ts`).
// Chaque événement offre deux choix ; un choix a une caractéristique, un degré de difficulté, ce qu'il rapporte s'il réussit et ce qu'il coûte s'il rate.
// Les valeurs chiffrées (DD, or, PV) sont dans `REGLES` (`campagne.ts`).
import type { Carac } from './types'

/** `facile` et `difficile` : le DD se règle dans `REGLES.dd`. */
export type DegreEvenement = 'facile' | 'difficile'
/** Ce que rapporte une réussite : de l'or, un objet à choisir, ou une carte gagnée pour le héros qui a tenté. */
export type GainEvenement = 'or' | 'objet' | 'carte'
/** Ce que coûte un échec : des PV au héros (jamais sous 1 PV) ou de l'or (jamais sous 0). */
export type PerteEvenement = 'pv' | 'or'

export interface ChoixEvenement { carac: Carac; dd: DegreEvenement; gain: GainEvenement; perte: PerteEvenement }
export interface Evenement { id: string; choix: [ChoixEvenement, ChoixEvenement] }

export const EVENEMENTS: Evenement[] = [
  { id: 'pont', choix: [{ carac: 'dex', dd: 'facile', gain: 'or', perte: 'pv' }, { carac: 'sag', dd: 'difficile', gain: 'objet', perte: 'or' }] },
  { id: 'puits', choix: [{ carac: 'con', dd: 'difficile', gain: 'objet', perte: 'pv' }, { carac: 'int', dd: 'facile', gain: 'carte', perte: 'or' }] },
  { id: 'caravane', choix: [{ carac: 'int', dd: 'facile', gain: 'or', perte: 'or' }, { carac: 'for', dd: 'difficile', gain: 'carte', perte: 'pv' }] },
  { id: 'bosquet', choix: [{ carac: 'cha', dd: 'facile', gain: 'carte', perte: 'pv' }, { carac: 'dex', dd: 'difficile', gain: 'or', perte: 'pv' }] },
]

// Les campagnes avec une histoire : niveaux, boss et nombre de lieux. Les textes (créations originales) sont dans `src/ui/textes-recits.ts`.
import type { Fiche } from './types'

export type IdRecit = 'givre' | 'nuit' | 'gouffre'
/** `libre` : la campagne sans histoire, pour n'importe quel groupe. */
export type IdCampagne = IdRecit | 'libre'

export interface Recit {
  id: IdRecit
  /** Niveau des héros au départ (le plus bas permis), puis niveau atteint après chacune des étapes de `REGLES.niveauApres`. Le dernier est aussi le plus haut permis au départ. */
  niveaux: [number, number, number, number]
  /** Combat de la dernière étape : le monstre, et la rencontre d'où il vient avec ses renforts. */
  boss: { rencontre: string; monstre: string; /** À la place des renforts de la rencontre. */ renforts?: string[] }
}

export const RECITS: Recit[] = [
  { id: 'givre', niveaux: [1, 2, 4, 5], boss: { rencontre: 'dragon', monstre: 'jeune-dragon-blanc', renforts: ['chef-gobelin', 'dragon-blanc'] } },
  { id: 'nuit', niveaux: [5, 7, 9, 11], boss: { rencontre: 'crypte', monstre: 'vampire' } },
  { id: 'gouffre', niveaux: [11, 14, 17, 20], boss: { rencontre: 'crypte', monstre: 'liche' } },
]

export const recitDe = (id: IdCampagne): Recit | undefined => RECITS.find((r) => r.id === id)
/** Niveaux permis au départ. */
export const plageDe = (r: Recit): [number, number] => [r.niveaux[0], r.niveaux[3]]
/** Tous les héros ont un niveau de la plage. */
export const groupeAdmis = (r: Recit, heros: Pick<Fiche, 'niveau'>[]): boolean => {
  const [bas, haut] = plageDe(r)
  return heros.length > 0 && heros.every((f) => f.niveau >= bas && f.niveau <= haut)
}

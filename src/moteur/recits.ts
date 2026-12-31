// Les campagnes avec une histoire : niveaux, rencontres, boss et nombre de lieux. Les textes (créations originales) sont dans `src/ui/textes-recits.ts`.
import { RENCONTRES, type Rencontre } from './monstres'
import { RENCONTRE_BOSS_FORGE, RENCONTRE_BOSS_MARE, RENCONTRE_BOSS_TOMBEAU, RENCONTRES_FORGE, RENCONTRES_GIVRE, RENCONTRES_GOUFFRE, RENCONTRES_MARE, RENCONTRES_NUIT, RENCONTRES_TOMBEAU } from './rencontres-recits'
import type { Fiche } from './types'

export type IdRecit = 'mare' | 'givre' | 'nuit' | 'gouffre' | 'tombeau' | 'forge'
/** `libre` : la campagne sans histoire, pour n'importe quel groupe. */
export type IdCampagne = IdRecit | 'libre'

export interface Recit {
  id: IdRecit
  /** Niveau des héros au départ (le plus bas permis), puis niveau atteint après chacune des étapes de `REGLES.niveauApres`. Le dernier est aussi le plus haut permis au départ. */
  niveaux: [number, number, number, number]
  /** Les troupes de l'histoire : les deux chemins de chaque étape en viennent, à la place des rencontres générales. */
  rencontres: Rencontre[]
  /** Combat de la dernière étape : le monstre, et la rencontre d'où il vient avec ses renforts. */
  boss: { rencontre: string; monstre: string; /** À la place des renforts de la rencontre. */ renforts?: string[] }
  /** La rencontre du boss, quand elle est propre à l'histoire. Absente : `boss.rencontre` est une des `RENCONTRES` générales. */
  rencontreBoss?: Rencontre
}

export const RECITS: Recit[] = [
  { id: 'mare', niveaux: [1, 2, 4, 5], rencontres: RENCONTRES_MARE, boss: { rencontre: 'mare-guenaude', monstre: 'green-hag', renforts: ['giant-crocodile', 'will-o-wisp', 'giant-toad'] }, rencontreBoss: RENCONTRE_BOSS_MARE },
  { id: 'givre', niveaux: [1, 2, 4, 5], rencontres: RENCONTRES_GIVRE, boss: { rencontre: 'dragon', monstre: 'jeune-dragon-blanc', renforts: ['chef-gobelin', 'dragon-blanc'] } },
  { id: 'nuit', niveaux: [5, 7, 9, 11], rencontres: RENCONTRES_NUIT, boss: { rencontre: 'crypte', monstre: 'vampire' } },
  { id: 'tombeau', niveaux: [5, 7, 9, 11], rencontres: RENCONTRES_TOMBEAU, boss: { rencontre: 'tombeau-seigneur', monstre: 'seigneur-momie' }, rencontreBoss: RENCONTRE_BOSS_TOMBEAU },
  { id: 'gouffre', niveaux: [11, 14, 17, 20], rencontres: RENCONTRES_GOUFFRE, boss: { rencontre: 'crypte', monstre: 'liche', renforts: ['ame-en-peine', 'vampirien', 'shield-guardian'] } },
  { id: 'forge', niveaux: [11, 14, 17, 20], rencontres: RENCONTRES_FORGE, boss: { rencontre: 'forge-balor', monstre: 'balor' }, rencontreBoss: RENCONTRE_BOSS_FORGE },
]

export const recitDe = (id: IdCampagne): Recit | undefined => RECITS.find((r) => r.id === id)
/** Une rencontre par son identifiant : les rencontres générales, puis celles des histoires (y compris celle d'un boss). */
export const rencontreParId = (id: string): Rencontre | undefined =>
  RENCONTRES.find((r) => r.id === id) ?? RECITS.flatMap((r) => [...r.rencontres, ...(r.rencontreBoss ? [r.rencontreBoss] : [])]).find((r) => r.id === id)
/** Les troupes proposées en « Combat libre » : les rencontres générales, ou celles d'une histoire (sans son boss). */
export const troupesDe = (id: IdRecit | 'generales'): Rencontre[] => (id === 'generales' ? RENCONTRES : (RECITS.find((r) => r.id === id)?.rencontres ?? []))
/** L'histoire d'une troupe de « Combat libre » (`generales` pour une rencontre générale) ; `undefined` pour un boss ou un identifiant inconnu. */
export const histoireDe = (idRencontre: string): IdRecit | 'generales' | undefined =>
  RENCONTRES.some((r) => r.id === idRencontre) ? 'generales' : RECITS.find((r) => r.rencontres.some((x) => x.id === idRencontre))?.id
/** Niveaux permis au départ. */
export const plageDe = (r: Recit): [number, number] => [r.niveaux[0], r.niveaux[3]]
/** Tous les héros ont un niveau de la plage. */
export const groupeAdmis = (r: Recit, heros: Pick<Fiche, 'niveau'>[]): boolean => {
  const [bas, haut] = plageDe(r)
  return heros.length > 0 && heros.every((f) => f.niveau >= bas && f.niveau <= haut)
}

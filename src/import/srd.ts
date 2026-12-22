import type { Carac } from '../moteur/types'
import type { SortSrd } from '../moteur/sorts'
import donnees from '../donnees/srd.json'

export interface ClasseSrd { nom: string; de: number; sauvegardes: Carac[]; sorts: 'complet' | 'demi' | 'pacte' | null; sousClasses: string[] }

/** Noms et valeurs du SRD 5.2.1, en anglais comme sur les feuilles. Générés par `npm run srd`. */
export const SRD = donnees as unknown as Omit<typeof donnees, 'classes' | 'sorts'> & { classes: ClasseSrd[]; sorts: Record<string, SortSrd> }

/** « CLASS  LEVEL », « Classe et niveau » : seuls comptent les lettres et les chiffres. */
export const cle = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

const sansParentheses = (s: string) => s.replace(/[([].*$/, '').trim()
/** « Heward's Handy Haversack » : le SRD retire le nom propre de certains sorts et objets, et garde le reste. */
function sansNomPropre(s: string): string {
  const reste = s.replace(/^\S+['’]s\s+/i, '')
  return RENOMMES.has(cle(reste)) ? reste : s
}

/** Mots d'un nom d'objet, sans ordre ni pluriel : « Clothes, Traveler's » et « Longsword, +1 » s'écrivent aussi dans l'autre sens. */
function mots(s: string): string[] {
  const l = s.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
    .map((m) => m.replace(/(ch|sh|x)es$/, '$1').replace(/([^s])s$/, '$1'))
  const sansArmure = l.filter((m) => m !== 'armor')
  return (sansArmure.some((m) => /[a-z]/.test(m)) ? sansArmure : l).sort()
}
const cleObjet = (s: string) => mots(s).join(' ')

const parCle = <T>(l: T[], noms: (x: T) => string[]) => new Map(l.flatMap((x) => noms(x).map((n) => [cle(n), x] as const)))
const CLASSES = parCle(SRD.classes, (c) => [c.nom])
const NIVEAUX = new Map(Object.entries(SRD.sorts).map(([n, s]) => [cle(n), s.niveau]))
const NOMS = new Map(Object.keys(SRD.sorts).map((n) => [cle(n), n]))
const DONS = new Set(SRD.dons.map(cle))
const ARMES = new Set(SRD.armes.map(cleObjet))
const OBJETS = new Set(SRD.objets.map(cleObjet))
const RENOMMES = new Set(SRD.renommes.map(cle))
const MAGIE = SRD.magie.map(mots)

/** Noms de la version française du SRD, pour les feuilles remplies en français. */
const ESPECES_FR: Record<string, string> = { drakeide: 'Dragonborn', nain: 'Dwarf', naine: 'Dwarf', elfe: 'Elf', gnome: 'Gnome', goliath: 'Goliath', halfelin: 'Halfling', halfeline: 'Halfling', humain: 'Human', humaine: 'Human', orc: 'Orc', orque: 'Orc', tieffelin: 'Tiefling', tieffeline: 'Tiefling' }
const HISTORIQUES_FR: Record<string, string> = { acolyte: 'Acolyte', criminel: 'Criminal', criminelle: 'Criminal', sage: 'Sage', soldat: 'Soldier', soldate: 'Soldier' }

const ESPECES = new Set([
  ...SRD.especes.flatMap((e) => [e.nom, ...e.lignees.flatMap((l) => (mots(l).includes(mots(e.nom)[0]) ? [l] : [l, `${l} ${e.nom}`]))]).map(cleObjet),
  ...Object.keys(ESPECES_FR),
])
const HISTORIQUES = new Set([...SRD.historiques.map(cle), ...Object.keys(HISTORIQUES_FR)])

export const classeSrd = (nom: string) => CLASSES.get(cle(nom))
export const especeConnue = (nom: string) => ESPECES.has(cleObjet(nom))
export const historiqueConnu = (nom: string) => HISTORIQUES.has(cle(nom))
export const sousClasseConnue = (classe: ClasseSrd, nom: string) => classe.sousClasses.some((s) => cle(s) === cle(nom))
export const donConnu = (nom: string) => DONS.has(cle(nom)) || DONS.has(cle(sansParentheses(nom)))

/** Nom qu'un sort porte dans le SRD ; `undefined` s'il n'y est pas. */
export function nomDuSort(nom: string): string | undefined {
  const n = sansParentheses(nom)
  return NOMS.get(cle(sansNomPropre(n)))
}

/** Niveau d'un sort du SRD, 0 pour un sort mineur ; `undefined` s'il n'y est pas. */
export const niveauDuSort = (nom: string): number | undefined => {
  const n = sansParentheses(nom)
  return NIVEAUX.get(cle(sansNomPropre(n)))
}

/** Objet du SRD, ou arme et armure du SRD avec un ajout magique du SRD (« +1 Longsword »). */
export function objetConnu(nom: string): boolean {
  return [nom, sansParentheses(nom)].some((n) => {
    if (OBJETS.has(cleObjet(sansNomPropre(n)))) return true
    const m = mots(n)
    return MAGIE.some((ajout) => ajout.every((x) => m.includes(x)) && ARMES.has(m.filter((x) => !ajout.includes(x)).join(' ')))
  })
}

/** Plus haut niveau de sort d'une classe à un niveau donné ; 0 si elle n'en lance pas. */
export function sortMax(c: ClasseSrd, niveau: number): number {
  if (!c.sorts) return 0
  return c.sorts === 'demi' ? Math.min(5, Math.ceil(niveau / 4)) : Math.min(9, Math.ceil(niveau / 2))
}

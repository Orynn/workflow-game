// Les rencontres maison : une troupe de « Rencontre libre » gardée sous un nom, dans le navigateur du joueur.
// Une rencontre est une liste d'identifiants de monstres, comme `Reglages.libre`, et facultativement le terrain réglé (mode « Je choisis »).
import { MONSTRES_MAX, difficulte, type Difficulte } from './monstres'
import { nomCopie, sansAccents } from './monstres-maison'
import { lireTerrainLibre, type Terrain, type TerrainLibre } from './terrain'

export interface RencontreMaison {
  /** `maison-rencontre-<n>`. */
  id: string
  nom: string
  /** De 1 à `MONSTRES_MAX` identifiants, dans l'ordre, doublons compris. */
  monstres: string[]
  /** Le terrain réglé, sans piège. Absent : tiré au hasard à chaque combat. `{}` : tout le monde à découvert. */
  terrain?: Terrain
}

/** Le terrain à garder pour un réglage de « Combat libre » : celui du mode « Je choisis » (copié), rien en mode « Au hasard ». */
export const terrainDeRencontre = (libre: TerrainLibre): Terrain | undefined => (libre.mode === 'choisi' ? structuredClone(libre.terrain) : undefined)

export const BORNES = {
  nomMax: 40,
  /** Nombre de rencontres gardées. */
  total: 20,
}

/** Le champ faux (`nom` ou `troupe`) et la clé du message qui le dit. */
export interface ErreurRencontre { champ: 'nom' | 'troupe'; cle: 'rencontreMaison.err.nom.vide' | 'rencontreMaison.err.nom.long' | 'rencontreMaison.err.nom.pris' | 'rencontreMaison.err.troupe.vide' | 'rencontreMaison.err.plein' }

const numeroDe = (id: string) => Number(/^maison-rencontre-(\d+)$/.exec(id)?.[1] ?? NaN)

/** Premier numéro libre : `maison-rencontre-<n>`. */
export function nouvelIdentifiant(defs: RencontreMaison[]): string {
  const pris = new Set(defs.map((d) => numeroDe(d.id)))
  let n = 1
  while (pris.has(n)) n++
  return `maison-rencontre-${n}`
}

/**
 * Vérifie un nom et une troupe avant l'enregistrement ; renvoie la première erreur, ou rien.
 * `autres` : les rencontres déjà enregistrées. Le nom est unique sans tenir compte des accents ni des majuscules.
 */
export function validerRencontre(nom: string, monstres: string[], autres: RencontreMaison[]): ErreurRencontre | undefined {
  if (autres.length >= BORNES.total) return { champ: 'troupe', cle: 'rencontreMaison.err.plein' }
  if (!monstres.length) return { champ: 'troupe', cle: 'rencontreMaison.err.troupe.vide' }
  const propre = typeof nom === 'string' ? nom.trim() : ''
  if (!propre) return { champ: 'nom', cle: 'rencontreMaison.err.nom.vide' }
  if (propre.length > BORNES.nomMax) return { champ: 'nom', cle: 'rencontreMaison.err.nom.long' }
  if (autres.some((a) => sansAccents(a.nom) === sansAccents(propre))) return { champ: 'nom', cle: 'rencontreMaison.err.nom.pris' }
  return undefined
}

/**
 * Relit les rencontres d'une sauvegarde, avec prudence : une entrée abîmée est écartée, un nom déjà pris est retiré, la troupe est ramenée à
 * `MONSTRES_MAX` monstres, le terrain est relu par `lireTerrainLibre` (sans piège ; absent ou abîmé : pas de terrain), un identifiant de monstre inconnu (`connu` dit faux) est retiré, une rencontre sans monstre est écartée, et au plus `BORNES.total` sont gardées.
 */
export function lireRencontresMaison(brut: unknown, connu: (id: string) => boolean): RencontreMaison[] {
  const lues: RencontreMaison[] = []
  const ids = new Set<string>()
  const noms = new Set<string>()
  for (const x of Array.isArray(brut) ? brut : []) {
    if (lues.length >= BORNES.total) break
    if (!x || typeof x !== 'object') continue
    const m = x as Record<string, unknown>
    const nom = typeof m.nom === 'string' ? m.nom.trim().slice(0, BORNES.nomMax).trim() : ''
    const monstres = (Array.isArray(m.monstres) ? m.monstres : []).filter((id): id is string => typeof id === 'string' && connu(id)).slice(0, MONSTRES_MAX)
    if (!nom || !monstres.length || noms.has(sansAccents(nom))) continue
    const id = typeof m.id === 'string' && Number.isInteger(numeroDe(m.id)) && numeroDe(m.id) > 0 && !ids.has(m.id) ? m.id : nouvelIdentifiant(lues)
    ids.add(id)
    noms.add(sansAccents(nom))
    const terrain = m.terrain && typeof m.terrain === 'object' && !Array.isArray(m.terrain) ? lireTerrainLibre({ mode: 'choisi', terrain: m.terrain }).terrain : undefined
    lues.push(terrain ? { id, nom, monstres, terrain } : { id, nom, monstres })
  }
  return lues
}

/** La troupe en groupes : un identifiant et son nombre, dans l'ordre de première apparition. */
export function resumer(monstres: string[]): { id: string; n: number }[] {
  const compte = new Map<string, number>()
  for (const id of monstres) compte.set(id, (compte.get(id) ?? 0) + 1)
  return [...compte].map(([id, n]) => ({ id, n }))
}

/** Renomme une rencontre : même identifiant, même place, même troupe et même terrain. Identifiant inconnu : liste inchangée. Le nom doit déjà être vérifié. */
export function renommerRencontre(liste: RencontreMaison[], id: string, nom: string): RencontreMaison[] {
  return liste.map((x) => (x.id === id ? { ...x, nom: nom.trim() } : x))
}

/** Copie une rencontre, posée juste sous l'original : nouvel identifiant, nom « <nom> (copie) », même troupe et même terrain (copiés, pas partagés). Identifiant inconnu ou liste pleine : liste inchangée. */
export function copierRencontre(liste: RencontreMaison[], id: string, suffixe: string): RencontreMaison[] {
  const i = liste.findIndex((x) => x.id === id)
  if (i < 0 || liste.length >= BORNES.total) return liste
  const o = liste[i]
  const copie: RencontreMaison = { id: nouvelIdentifiant(liste), nom: nomCopie(o.nom, suffixe, liste.map((x) => x.nom)), monstres: [...o.monstres], ...(o.terrain ? { terrain: structuredClone(o.terrain) } : {}) }
  return [...liste.slice(0, i + 1), copie, ...liste.slice(i + 1)]
}

/** Ce que « Jouer » lance : la troupe (8 monstres au plus, ordre et doublons gardés) et le terrain gardé, copié (`{}` compris). Sans terrain gardé, `terrain` est absent : il sera tiré au hasard. Identifiant inconnu : `undefined`. */
export function departDeRencontre(liste: RencontreMaison[], id: string): { monstres: string[]; terrain?: Terrain } | undefined {
  const x = liste.find((y) => y.id === id)
  if (!x) return undefined
  return { monstres: x.monstres.slice(0, MONSTRES_MAX), ...(x.terrain ? { terrain: structuredClone(x.terrain) } : {}) }
}

export const DIFFICULTES: Difficulte[] = ['faible', 'modérée', 'élevée', 'extrême']

/** Les rencontres du niveau voulu pour ce groupe, dans l'ordre. `'toutes'` rend la même liste (même objet). Sans héros (`niveaux` vide) : aucune pour un niveau. */
export function rencontresDeDifficulte(liste: RencontreMaison[], niveaux: number[], voulue: Difficulte | 'toutes'): RencontreMaison[] {
  if (voulue === 'toutes') return liste
  if (!niveaux.length) return []
  return liste.filter((x) => difficulte(niveaux, x.monstres) === voulue)
}

/** Comment « Mes rencontres » range l'affichage : l'ordre enregistré, le nom, ou la difficulté pour le groupe. */
export type TriRencontres = 'enregistre' | 'nom' | 'difficulte'

/**
 * Les rencontres rangées pour l'affichage ; la liste reçue n'est jamais modifiée.
 * `'enregistre'` rend la même liste (même objet). `'nom'` : sans accents ni majuscules, nombres dans l'ordre, selon `langue`.
 * `'difficulte'` : de faible à extrême ; sans héros (`niveaux` vide), liste inchangée. À égalité, l'ordre enregistré décide (tri stable).
 */
export function rencontresTriees(liste: RencontreMaison[], niveaux: number[], tri: TriRencontres, langue: string): RencontreMaison[] {
  if (tri === 'nom') {
    const cle = new Map(liste.map((x) => [x, sansAccents(x.nom)]))
    return [...liste].sort((a, b) => cle.get(a)!.localeCompare(cle.get(b)!, langue, { numeric: true }))
  }
  if (tri === 'difficulte' && niveaux.length) {
    const cle = new Map(liste.map((x) => [x, DIFFICULTES.indexOf(difficulte(niveaux, x.monstres))]))
    return [...liste].sort((a, b) => cle.get(a)! - cle.get(b)!)
  }
  return liste
}

/**
 * Le nouvel ordre enregistré : la liste rangée comme `affichees` (par identifiant). Une rencontre absente de `affichees` va à la fin, dans l'ordre enregistré ;
 * un identifiant d'`affichees` absent de la liste est ignoré. Déjà dans cet ordre : la même liste (même objet). Aucun argument n'est modifié.
 */
export function garderOrdre(liste: RencontreMaison[], affichees: RencontreMaison[]): RencontreMaison[] {
  const rang = new Map<string, number>()
  for (const x of affichees) if (!rang.has(x.id)) rang.set(x.id, rang.size)
  const dedans = liste.filter((x) => rang.has(x.id)).sort((a, b) => rang.get(a.id)! - rang.get(b.id)!)
  const dehors = liste.filter((x) => !rang.has(x.id))
  const suite = [...dedans, ...dehors]
  return suite.every((x, i) => x === liste[i]) ? liste : suite
}

/** Les mots cherchés : sans accents ni majuscules, séparés par des espaces. Texte vide ou d'espaces : aucun mot. */
export const motsCherches = (texte: string): string[] => sansAccents(texte).split(' ').filter(Boolean)

/**
 * Les rencontres dont chaque mot tapé est dans le nom ou dans le nom d'un monstre (sans accents ni majuscules), dans l'ordre.
 * Sans mot : la même liste (même objet). `nomsMonstre` donne le nom d'un monstre dans la langue choisie.
 */
export function rencontresCherchees(liste: RencontreMaison[], texte: string, nomsMonstre: (id: string) => string): RencontreMaison[] {
  const mots = motsCherches(texte)
  if (!mots.length) return liste
  return liste.filter((x) => {
    const sac = sansAccents(`${x.nom} ${x.monstres.map(nomsMonstre).join(' ')}`)
    return mots.every((m) => sac.includes(m))
  })
}

/** Combien de rencontres pour chacun des quatre niveaux (la somme fait le total quand le groupe n'est pas vide). */
export function compterParDifficulte(liste: RencontreMaison[], niveaux: number[]): Record<Difficulte, number> {
  return Object.fromEntries(DIFFICULTES.map((d) => [d, rencontresDeDifficulte(liste, niveaux, d).length])) as Record<Difficulte, number>
}

/**
 * « Au hasard » : l'identifiant d'une rencontre tirée, chacune avec la même chance. `alea` : un nombre de 0 (inclus) à 1 (exclu), donné par l'appelant.
 * Avec 2 rencontres ou plus, `derniere` (le dernier tirage, si elle existe encore) est écartée. Liste vide : `undefined`.
 */
export function tirerRencontre(liste: RencontreMaison[], derniere: string | null, alea: number): string | undefined {
  const choix = liste.length > 1 ? liste.filter((x) => x.id !== derniere) : liste
  if (!choix.length) return undefined
  const i = Math.min(Math.max(Math.floor(alea * choix.length), 0), choix.length - 1)
  return choix[i].id
}

/**
 * Ce que « Garder cette rencontre » enregistre : la troupe de départ du combat (ordre et doublons gardés, `MONSTRES_MAX` au plus, monstres inconnus retirés)
 * et son terrain relu sans piège caché. `null` si la troupe est vide. Terrain absent : `terrain` absent ; `{}` reste `{}`.
 */
export function departEnRencontre(depart: { monstres: string[]; terrain?: Terrain }, connu: (id: string) => boolean): { monstres: string[]; terrain?: Terrain } | null {
  const monstres = depart.monstres.filter(connu).slice(0, MONSTRES_MAX)
  if (!monstres.length) return null
  if (!depart.terrain) return { monstres }
  return { monstres, terrain: lireTerrainLibre({ mode: 'choisi', terrain: structuredClone(depart.terrain) }).terrain }
}

/** Échange une rencontre avec sa voisine : `-1` vers le haut, `1` vers le bas. Identifiant inconnu ou déjà au bout : liste inchangée. */
export function deplacerRencontre(liste: RencontreMaison[], id: string, sens: -1 | 1): RencontreMaison[] {
  const i = liste.findIndex((x) => x.id === id)
  const j = i + sens
  if (i < 0 || j < 0 || j >= liste.length) return liste
  const suite = [...liste]
  ;[suite[i], suite[j]] = [suite[j], suite[i]]
  return suite
}

/** Remplace la troupe et le terrain d'une rencontre ; le nom, l'identifiant et la place restent. `terrain` absent : la rencontre n'a plus de terrain. */
export function remplacerRencontre(liste: RencontreMaison[], id: string, monstres: string[], terrain: Terrain | undefined): RencontreMaison[] {
  return liste.map((x) => (x.id === id ? { id: x.id, nom: x.nom, monstres: [...monstres], ...(terrain ? { terrain: structuredClone(terrain) } : {}) } : x))
}

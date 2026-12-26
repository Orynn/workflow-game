// La sauvegarde dans un fichier : exporter ses héros, ses cartes maison et ses monstres maison, et les relire ailleurs.
// Pur et sans navigateur : le fichier est un simple texte JSON, jamais exécuté. Tout est relu avec les fonctions de la sauvegarde du navigateur.
import { CARTES_MAISON_PAR_HEROS, enregistrerCartesMaison, lireCartesMaison, nouvelIdentifiant as nouvelIdCarte, BORNES as BORNES_CARTES, type DefCarte } from './cartes-maison'
import { INFOS, normaliser } from './fiches'
import { MONSTRES_MAX, PROFILS } from './monstres'
import { BORNES as BORNES_RENCONTRES, lireRencontresMaison, nouvelIdentifiant as nouvelIdRencontre, type RencontreMaison } from './rencontres-maison'
import { BORNES as BORNES_MONSTRES, lireMonstresMaison, nouvelIdentifiant as nouvelIdMonstre, sansAccents, type DefMonstre } from './monstres-maison'
import type { Fiche } from './types'

export const JEU = 'lames-et-destin'
export const VERSION = 1
/** Taille du texte lu, au plus (en caractères). */
export const TAILLE_MAX = 2 * 1024 * 1024

export interface Partage {
  jeu: typeof JEU
  version: typeof VERSION
  fiches: Fiche[]
  cartesMaison: DefCarte[]
  monstresMaison: DefMonstre[]
  rencontresMaison: RencontreMaison[]
}

export interface Creations { fiches: Fiche[]; cartesMaison: DefCarte[]; monstresMaison: DefMonstre[]; rencontresMaison: RencontreMaison[] }

export type Raison = 'taille' | 'json' | 'jeu' | 'version' | 'vide'

/** Ce qui a été ajouté, et ce qui a été laissé de côté. */
export interface Bilan {
  heros: number
  cartes: number
  monstres: number
  rencontres: number
  /** Camp plein : `FICHES_MAX` héros. */
  herosLaisses: number
  /** Plus de place : 30 cartes maison. */
  cartesLaissees: number
  /** Plus de place : 30 monstres maison. */
  monstresLaisses: number
  /** Cartes et monstres dont le nom était déjà pris. */
  nomsPris: number
  /** Rencontres sans monstre, au nom déjà pris, ou en trop (au-delà de 20). */
  rencontresLaissees: number
}

/** Le fichier à écrire : seulement les fiches, les cartes, les monstres et les rencontres maison. */
export function exporter(r: Creations): Partage {
  return { jeu: JEU, version: VERSION, fiches: structuredClone(r.fiches), cartesMaison: structuredClone(r.cartesMaison), monstresMaison: structuredClone(r.monstresMaison), rencontresMaison: structuredClone(r.rencontresMaison) }
}

const objet = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)

/**
 * Relit un fichier : refuse ce qui est trop gros, n'est pas du JSON, n'est pas du jeu, est plus récent, ou ne contient rien à reprendre.
 * Les cartes maison citées par une fiche restent des identifiants du fichier : `fusionner` les remplace.
 */
export function lirePartage(texte: string): { ok: true; partage: Partage } | { ok: false; raison: Raison } {
  if (typeof texte !== 'string' || texte.length > TAILLE_MAX) return { ok: false, raison: 'taille' }
  let lu: unknown
  try {
    lu = JSON.parse(texte)
  } catch {
    return { ok: false, raison: 'json' }
  }
  if (!objet(lu) || lu.jeu !== JEU) return { ok: false, raison: 'jeu' }
  if (lu.version !== VERSION) return { ok: false, raison: 'version' }
  const cartesMaison = lireCartesMaison(lu.cartesMaison)
  const monstresMaison = lireMonstresMaison(lu.monstresMaison)
  // Connu : un monstre du fichier, ou du SRD. `PROFILS` contient aussi les monstres maison d'ici, à ne pas confondre avec ceux du fichier.
  const dansFichier = new Set(monstresMaison.map((m) => m.id))
  const rencontresMaison = lireRencontresMaison(lu.rencontresMaison, (id) => dansFichier.has(id) || (!id.startsWith('maison-') && Object.hasOwn(PROFILS, id)))
  const fiches: Fiche[] = []
  for (const f of Array.isArray(lu.fiches) ? lu.fiches : []) {
    if (!objet(f) || typeof f.classe !== 'string' || !Object.hasOwn(INFOS, f.classe)) continue
    try {
      const ids = (Array.isArray(f.cartesMaison) ? f.cartesMaison : []).filter((id): id is string => typeof id === 'string')
      // `normaliser` ne connaît pas encore les cartes du fichier : elles sont remises à part, puis relues par `fusionner`.
      const fiche = normaliser({ ...f, cartesMaison: undefined } as unknown as Fiche)
      fiches.push(ids.length ? { ...fiche, cartesMaison: [...new Set(ids)] } : fiche)
    } catch { /* une fiche trop abîmée est écartée */ }
  }
  if (!fiches.length && !cartesMaison.length && !monstresMaison.length && !rencontresMaison.length) return { ok: false, raison: 'vide' }
  return { ok: true, partage: { jeu: JEU, version: VERSION, fiches, cartesMaison, monstresMaison, rencontresMaison } }
}

/** Deux cartes au contenu identique, sans regarder leur identifiant ni l'ordre des champs. */
function memeCarte(a: DefCarte, b: DefCarte): boolean {
  const contenu = (c: DefCarte) => JSON.stringify(Object.entries({ ...c, id: '' }).sort(([x], [y]) => (x < y ? -1 : 1)))
  return contenu(a) === contenu(b)
}

/** Deux monstres au contenu identique, sans regarder leur identifiant ni l'ordre des champs. */
function memeMonstre(a: DefMonstre, b: DefMonstre): boolean {
  const contenu = (m: DefMonstre) => JSON.stringify(Object.entries({ ...m, id: '' }).sort(([x], [y]) => (x < y ? -1 : 1)))
  return contenu(a) === contenu(b)
}

/**
 * Ajoute le contenu du fichier à la sauvegarde, sans rien supprimer ni remplacer. Chaque héros, carte et monstre reçoit un nouvel identifiant ;
 * les cartes maison des héros suivent. Les limites du jeu restent vraies, et un nom déjà pris (sans accents ni majuscules) n'est pas repris.
 * `fichesMax` : la taille du camp (`FICHES_MAX`, qui vit dans l'interface). Seul effet de bord : les cartes maison fusionnées sont enregistrées, pour que `normaliser` les connaisse.
 */
export function fusionner(actuel: Creations, partage: Partage, nouvelId: () => string, fichesMax: number): { reglages: Creations; bilan: Bilan } {
  const bilan: Bilan = { heros: 0, cartes: 0, monstres: 0, rencontres: 0, herosLaisses: 0, cartesLaissees: 0, monstresLaisses: 0, nomsPris: 0, rencontresLaissees: 0 }

  const monstres = [...actuel.monstresMaison]
  const parNomMonstre = new Map(monstres.map((m) => [sansAccents(m.nom), m]))
  // Ancien identifiant du fichier → identifiant ici. Un monstre maison absent de la table est retiré des rencontres.
  const tableMonstres = new Map<string, string>()
  for (const m of partage.monstresMaison) {
    const pris = parNomMonstre.get(sansAccents(m.nom))
    if (pris) {
      bilan.nomsPris++
      // Le même monstre, déjà là : la rencontre le cite. Un autre monstre du même nom ne le remplace pas.
      if (memeMonstre(pris, m)) tableMonstres.set(m.id, pris.id)
    } else if (monstres.length >= BORNES_MONSTRES.total) bilan.monstresLaisses++
    else {
      const ajoute = { ...m, id: nouvelIdMonstre(monstres) }
      parNomMonstre.set(sansAccents(m.nom), ajoute)
      monstres.push(ajoute)
      tableMonstres.set(m.id, ajoute.id)
      bilan.monstres++
    }
  }

  const cartes = [...actuel.cartesMaison]
  const parNom = new Map(cartes.map((c) => [sansAccents(c.nom), c]))
  const table = new Map<string, string>()
  for (const c of partage.cartesMaison) {
    const prise = parNom.get(sansAccents(c.nom))
    if (prise) {
      bilan.nomsPris++
      // La même carte, déjà là : le héros importé garde la sienne. Une autre carte du même nom ne la remplace pas.
      if (memeCarte(prise, c)) table.set(c.id, prise.id)
    } else if (cartes.length >= BORNES_CARTES.total) bilan.cartesLaissees++
    else {
      const id = nouvelIdCarte(cartes)
      const ajoutee = { ...c, id }
      cartes.push(ajoutee)
      parNom.set(sansAccents(c.nom), ajoutee)
      table.set(c.id, id)
      bilan.cartes++
    }
  }
  // `normaliser` ne garde que les cartes maison connues : la liste fusionnée est enregistrée d'abord.
  enregistrerCartesMaison(cartes)

  const fiches = [...actuel.fiches]
  const ids = new Set(fiches.map((f) => f.id))
  for (const f of partage.fiches) {
    if (fiches.length >= fichesMax) {
      bilan.herosLaisses++
      continue
    }
    let id = nouvelId()
    while (ids.has(id)) id = nouvelId()
    ids.add(id)
    const maison = [...new Set((f.cartesMaison ?? []).map((x) => table.get(x)).filter((x): x is string => !!x))].slice(0, CARTES_MAISON_PAR_HEROS)
    fiches.push(normaliser({ ...f, id, cartesMaison: maison }))
    bilan.heros++
  }

  const rencontres = [...actuel.rencontresMaison]
  const nomsRencontres = new Set(rencontres.map((x) => sansAccents(x.nom)))
  for (const x of partage.rencontresMaison) {
    // SRD : inchangé. Monstre maison : son nouvel identifiant, ou retiré s'il n'a pas été repris.
    const troupe = x.monstres.flatMap((id) => (id.startsWith('maison-') ? (tableMonstres.has(id) ? [tableMonstres.get(id)!] : []) : [id])).slice(0, MONSTRES_MAX)
    if (!troupe.length || nomsRencontres.has(sansAccents(x.nom)) || rencontres.length >= BORNES_RENCONTRES.total) {
      bilan.rencontresLaissees++
      continue
    }
    nomsRencontres.add(sansAccents(x.nom))
    rencontres.push({ id: nouvelIdRencontre(rencontres), nom: x.nom, monstres: troupe, ...(x.terrain ? { terrain: structuredClone(x.terrain) } : {}) })
    bilan.rencontres++
  }
  return { reglages: { fiches, cartesMaison: cartes, monstresMaison: monstres, rencontresMaison: rencontres }, bilan }
}

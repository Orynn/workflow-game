import { CLASSES, normaliser } from '../moteur/fiches'
import { MONSTRES_MAX, PROFILS, RENCONTRES, type Difficulte } from '../moteur/monstres'
import type { Classe, Fiche, Partie } from '../moteur/types'

const CLE = 'lames-et-destin-1'

export interface Reglages {
  fiches: Fiche[]
  groupe: Classe[]
  rencontre: string
  difficulte: Difficulte
  libre: string[]
  rapide: boolean
  /** Héros dont les réactions se jouent toutes seules. */
  auto: Classe[]
  partie: Partie | null
  /** Fiches et monstres au début du combat en cours, pour le rejouer. */
  depart: { fiches: Fiche[]; monstres: string[] } | null
}

const DIFFICULTES: Difficulte[] = ['faible', 'modérée', 'élevée', 'extrême']

/** Relit la sauvegarde du navigateur ; tout champ absent ou abîmé reprend sa valeur par défaut. */
export function charger(): Reglages {
  let lu: Partial<Reglages> = {}
  try {
    lu = JSON.parse(localStorage.getItem(CLE) ?? '{}') ?? {}
  } catch { /* stockage indisponible ou illisible : on repart de zéro */ }
  const groupe = Array.isArray(lu.groupe) ? CLASSES.filter((c) => lu.groupe!.includes(c)) : []
  const libre = Array.isArray(lu.libre) ? lu.libre.filter((m) => typeof m === 'string' && Object.hasOwn(PROFILS, m)).slice(0, MONSTRES_MAX) : []
  return {
    fiches: CLASSES.map((classe) => normaliser({ ...(Array.isArray(lu.fiches) ? lu.fiches.find((f) => f?.classe === classe) : undefined), classe })),
    groupe: groupe.length ? groupe : ['guerrier', 'clerc', 'magicien'],
    rencontre: lu.rencontre === 'libre' || RENCONTRES.some((r) => r.id === lu.rencontre) ? lu.rencontre! : 'embuscade',
    difficulte: DIFFICULTES.includes(lu.difficulte!) ? lu.difficulte! : 'modérée',
    libre: libre.length ? libre : ['gobelin', 'gobelin', 'loup'],
    rapide: lu.rapide === true,
    auto: Array.isArray(lu.auto) ? CLASSES.filter((c) => lu.auto!.includes(c)) : [],
    partie: lu.partie && lu.partie.heros?.length > 0 && lu.partie.monstres?.length > 0 ? lu.partie : null,
    depart: lu.depart && Array.isArray(lu.depart.fiches) && Array.isArray(lu.depart.monstres) ? lu.depart : null,
  }
}

export function sauver(r: Reglages) {
  try {
    localStorage.setItem(CLE, JSON.stringify(r))
  } catch { /* navigation privée : la partie continue sans sauvegarde */ }
}

// Les messages du multijoueur et leur lecture. Tout ce qui vient d'un autre joueur est relu ici avant de servir :
// un message abîmé est ignoré, une valeur inconnue est écartée.
import { enregistrerCartesMaison, lireCartesMaison, type DefCarte } from '../moteur/cartes-maison'
import { GROUPE_MAX, INFOS, normaliser } from '../moteur/fiches'
import { nouvellePartie } from '../moteur/combat'
import { MONSTRES_MAX, PROFILS } from '../moteur/monstres'
import { enregistrerMonstresMaison, lireMonstresMaison, type DefMonstre } from '../moteur/monstres-maison'
import { TAILLE_MAX } from '../moteur/partage'
import { lireTerrain, type Terrain } from '../moteur/terrain'
import type { Action, Classe, Fiche, Message, Partie } from '../moteur/types'

/** À augmenter à chaque changement des messages : deux versions différentes ne jouent pas ensemble. */
export const PROTOCOLE = 1
export const NOM_MAX = 20
/** Actions par message `suite`, au plus. */
export const LOT = 500

/** Tout ce qu'il faut pour rejouer le combat à l'identique sur chaque appareil. */
export interface Depart {
  fiches: Fiche[]
  monstres: string[]
  graine: number
  terrain: Terrain
  meneur: boolean
  cartesMaison: DefCarte[]
  monstresMaison: DefMonstre[]
}

/** D'un joueur vers l'hôte. */
export type Demande =
  | { t: 'bonjour'; protocole: number; nom: string; /** Secret gardé par l'appareil, pour retrouver sa place après une coupure. */ jeton: string }
  | { t: 'heros'; /** Le texte de `exporter` : relu par `lirePartage`. */ partage: string }
  | { t: 'auto'; heros: string[] }
  | { t: 'action'; combat: number; /** Nombre d'actions déjà vues : une réponse à un coup déjà résolu est refusée. */ n: number; action: Action }
  | { t: 'fin'; combat: number; manche: number; pret: boolean; /** L'hôte seul : finir sans attendre les autres. */ forcer?: boolean }
  | { t: 'reprendre'; combat: number; n: number }

export interface JoueurVu { id: string; nom: string; present: boolean; heros: { nom: string; classe: Classe; niveau: number }[] }

/** L'état de la salle, toujours entier : en perdre un ne gêne pas, le suivant le remplace. */
export interface Salon {
  t: 'salon'
  /** Identifiant de celui qui reçoit ce message. */
  toi: string
  hote: string
  joueurs: JoueurVu[]
  /** Le joueur qui joue les monstres ; `null` : l'ordinateur. */
  meneur: string | null
  /** Numéro du combat en cours, 0 avant le premier. */
  combat: number
  /** Nombre d'actions du combat. */
  n: number
  /** Qui joue chaque héros du combat, et de quelle fiche il vient chez son joueur. */
  heros: { id: string; joueur: string; fiche: string; /** Celui qui le joue en ce moment : l'hôte remplace un absent. */ joue: string }[]
  /** Joueurs qui ont demandé la fin de la manche. */
  prets: string[]
  /** Joueurs que la fin de manche attend encore. */
  attendus: string[]
}

/** `ailleurs` : le même joueur a ouvert la partie dans une autre page ; `finie` : l'hôte l'a fermée. */
export type RaisonEntree = 'protocole' | 'pleine' | 'commencee' | 'exclu' | 'ailleurs' | 'finie'
export type RaisonReseau = 'reseau.pas.a.toi' | 'reseau.trop.tard' | 'reseau.heros'

/** De l'hôte vers un joueur. */
export type Annonce =
  | Salon
  | { t: 'depart'; combat: number; depart: Depart; empreinte: string }
  | { t: 'suite'; combat: number; /** Rang de la première de ces actions. */ n: number; actions: Action[]; /** Empreinte de la partie après la dernière. */ empreinte: string }
  | { t: 'refus'; /** Du moteur (`refus.…`) ou du réseau (`reseau.…`). */ raison: Message }
  | { t: 'ferme'; raison: RaisonEntree }

const objet = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const texte = (x: unknown, max = 60): x is string => typeof x === 'string' && x.length > 0 && x.length <= max
const entier = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0
const textes = (x: unknown, max: number): string[] => (Array.isArray(x) ? x : []).filter((v): v is string => texte(v)).slice(0, max)

/** Une action relue champ par champ, ou `null`. Le moteur dit ensuite si elle est permise. */
export function lireAction(x: unknown): Action | null {
  if (!objet(x)) return null
  const { type, heros, uid, cible, emplacement, rang, monstre, attaque } = x
  const effort = Array.isArray(x.effort) && x.effort.length ? { effort: textes(x.effort, 8) } : {}
  switch (type) {
    case 'carte':
      return texte(heros) && texte(uid) ? { type, heros, uid, ...(texte(cible) && { cible }), ...effort, ...(entier(emplacement) && { emplacement }) } : null
    case 'base':
      return texte(heros) && texte(cible) ? { type, heros, cible, ...effort } : null
    case 'esquive':
    case 'rang':
      return texte(heros) ? { type, heros } : null
    case 'fouiller':
      return texte(heros) && (rang === 'avant' || rang === 'arriere') ? { type, heros, rang } : null
    case 'reagir':
      return texte(heros) && texte(uid) ? { type, heros, uid, ...(x.auto === true && { auto: true }) } : null
    case 'meneur':
      if (!texte(monstre)) return null
      return x.auto === true ? { type, monstre, auto: true } : entier(attaque) ? { type, monstre, attaque, ...(texte(cible) && { cible }) } : null
    case 'laisser':
    case 'fin':
      return { type }
    default:
      return null
  }
}

function lireJson(brut: unknown): Record<string, unknown> | null {
  // Une fiche partagée est un texte dans le message : ses guillemets échappés prennent de la place en plus.
  if (typeof brut !== 'string' || brut.length > TAILLE_MAX * 1.5) return null
  try {
    const lu: unknown = JSON.parse(brut)
    return objet(lu) ? lu : null
  } catch {
    return null
  }
}

export function lireDemande(brut: unknown): Demande | null {
  const m = lireJson(brut)
  if (!m) return null
  switch (m.t) {
    case 'bonjour': {
      if (!texte(m.jeton, 80) || m.jeton.length < 16) return null
      const nom = typeof m.nom === 'string' ? m.nom.trim().slice(0, NOM_MAX).trim() : ''
      return { t: 'bonjour', protocole: Number(m.protocole), nom, jeton: m.jeton }
    }
    case 'heros':
      return typeof m.partage === 'string' ? { t: 'heros', partage: m.partage } : null
    case 'auto':
      return { t: 'auto', heros: textes(m.heros, GROUPE_MAX) }
    case 'action': {
      const action = lireAction(m.action)
      return action && entier(m.combat) && entier(m.n) ? { t: 'action', combat: m.combat, n: m.n, action } : null
    }
    case 'fin':
      return entier(m.combat) && entier(m.manche) ? { t: 'fin', combat: m.combat, manche: m.manche, pret: m.pret === true, ...(m.forcer === true && { forcer: true }) } : null
    case 'reprendre':
      return entier(m.combat) && entier(m.n) ? { t: 'reprendre', combat: m.combat, n: m.n } : null
    default:
      return null
  }
}

/**
 * Relit un départ et lance le combat. Les cartes et monstres maison du départ remplacent ceux du joueur dans le moteur, le temps du combat :
 * l'interface remet les siens en sortant (`enregistrerCartesMaison` et `enregistrerMonstresMaison`).
 */
export function ouvrirDepart(lu: unknown): { depart: Depart; partie: Partie } | null {
  if (!objet(lu) || !Number.isInteger(lu.graine)) return null
  const cartesMaison = lireCartesMaison(lu.cartesMaison)
  const monstresMaison = lireMonstresMaison(lu.monstresMaison)
  enregistrerCartesMaison(cartesMaison)
  enregistrerMonstresMaison(monstresMaison)
  try {
    const fiches = (Array.isArray(lu.fiches) ? lu.fiches : []).slice(0, GROUPE_MAX).filter((f) => objet(f) && Object.hasOwn(INFOS, String(f.classe))).map((f) => normaliser(f as unknown as Fiche))
    const monstres = textes(lu.monstres, MONSTRES_MAX).filter((id) => Object.hasOwn(PROFILS, id))
    const depart: Depart = { fiches, monstres, graine: lu.graine as number, terrain: lireTerrain(lu.terrain), meneur: lu.meneur === true, cartesMaison, monstresMaison }
    // `nouvellePartie` refuse un groupe sans héros debout et une rencontre vide.
    return { depart, partie: nouvellePartie(depart.fiches, depart.monstres, depart.graine, depart.terrain, depart.meneur) }
  } catch {
    return null
  }
}

/** Un message du moteur ou du réseau : seule sa clé et des paramètres simples passent. */
function lireRaison(x: unknown): Message | null {
  if (!objet(x) || !texte(x.cle, 80) || !/^(refus|reseau)\.[a-z.]+$/.test(x.cle)) return null
  const params = objet(x.params) ? Object.fromEntries(Object.entries(x.params).filter((e): e is [string, string | number] => typeof e[1] === 'number' || texte(e[1], 200))) : undefined
  return { cle: x.cle, ...(params && { params }) }
}

function lireSalon(m: Record<string, unknown>): Salon | null {
  if (!texte(m.toi) || !texte(m.hote) || !entier(m.combat) || !entier(m.n)) return null
  const liste = (x: unknown) => (Array.isArray(x) ? x : []).filter(objet).slice(0, 12)
  return {
    t: 'salon', toi: m.toi, hote: m.hote, combat: m.combat, n: m.n,
    meneur: texte(m.meneur) ? m.meneur : null,
    joueurs: liste(m.joueurs).flatMap((j) => (texte(j.id) ? [{
      id: j.id, nom: typeof j.nom === 'string' ? j.nom.slice(0, NOM_MAX) : '', present: j.present === true,
      heros: liste(j.heros).flatMap((h) => (typeof h.nom === 'string' && Object.hasOwn(INFOS, String(h.classe)) && entier(h.niveau) ? [{ nom: h.nom.slice(0, NOM_MAX), classe: h.classe as Classe, niveau: h.niveau }] : [])),
    }] : [])),
    heros: liste(m.heros).flatMap((h) => (texte(h.id) && texte(h.joueur) && texte(h.fiche) && texte(h.joue) ? [{ id: h.id, joueur: h.joueur, fiche: h.fiche, joue: h.joue }] : [])),
    prets: textes(m.prets, 12), attendus: textes(m.attendus, 12),
  }
}

/** Comme `Annonce`, sauf le départ : il reste à ouvrir avec `ouvrirDepart`. */
export type AnnonceLue = Exclude<Annonce, { t: 'depart' }> | { t: 'depart'; combat: number; depart: unknown; empreinte: string }

export function lireAnnonce(brut: unknown): AnnonceLue | null {
  const m = lireJson(brut)
  if (!m) return null
  switch (m.t) {
    case 'salon':
      return lireSalon(m)
    case 'depart':
      return entier(m.combat) && texte(m.empreinte) ? { t: 'depart', combat: m.combat, depart: m.depart, empreinte: m.empreinte } : null
    case 'suite': {
      if (!entier(m.combat) || !entier(m.n) || !texte(m.empreinte) || !Array.isArray(m.actions) || m.actions.length > LOT) return null
      const actions = m.actions.map(lireAction)
      return actions.every((a) => a !== null) ? { t: 'suite', combat: m.combat, n: m.n, actions, empreinte: m.empreinte } : null
    }
    case 'refus': {
      const raison = lireRaison(m.raison)
      return raison && { t: 'refus', raison }
    }
    case 'ferme':
      return { t: 'ferme', raison: (['protocole', 'pleine', 'commencee', 'exclu', 'ailleurs', 'finie'] as const).find((r) => r === m.raison) ?? 'exclu' }
    default:
      return null
  }
}

/** Résumé court de la partie (FNV-1a) : deux appareils qui ont la même ont la même partie. Le journal n'y compte que par sa longueur. */
export function empreinte(p: Partie): string {
  const { journal, ...reste } = p
  const s = `${journal.length}|${JSON.stringify(reste)}`
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(16)
}

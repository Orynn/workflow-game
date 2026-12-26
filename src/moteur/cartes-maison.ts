// Les cartes maison : inventées par le joueur, gardées dans son navigateur, jouées comme celles du SRD.
// Une carte est saisie sous la forme simple `DefCarte` (trois modèles : attaque, soin, sauvegarde), puis devient une `Carte` complète (`carteDe`).
import { CARTES } from './cartes'
import { CARACS_MAISON, nomCopie, sansAccents, TYPES_DEGATS, type Erreur } from './monstres-maison'
import { decrire } from './sorts'
import type { Carac, Carte, TypeDegats } from './types'

export const MODELES = ['attaque', 'soin', 'sauvegarde'] as const
export type Modele = (typeof MODELES)[number]

/** Icônes déjà utilisées par des cartes du jeu : le joueur en choisit une. */
export const ICONES_CARTES = ['broadsword', 'warhammer', 'sword-spin', 'crossed-swords', 'bow-arrow', 'shouting', 'fireball', 'fire-ray', 'sunbeams', 'lightning-branches', 'healing', 'heart-plus', 'health-increase', 'templar-shield', 'prayer'] as const

export const BORNES = {
  nomMax: 40, descriptionMax: 200, coupsMin: 1, coupsMax: 3, degatsMin: 1, degatsMax: 40, soinMin: 1, soinMax: 40, sauvegardeMax: 60,
  /** Nombre de cartes maison gardées. */
  total: 30,
}
/** Cartes maison au plus sur une fiche. */
export const CARTES_MAISON_PAR_HEROS = 4

/** Ce que le joueur saisit. Les champs d'un autre modèle gardent leur valeur : ils ne servent pas. */
export interface DefCarte {
  /** `maison-carte-<n>`. */
  id: string
  nom: string
  modele: Modele
  icone: string
  /** Facultative : sans elle, la carte décrit ce qu'elle fait. */
  description: string
  /** Une seule fois par combat. */
  unique: boolean
  moment: 'action' | 'bonus'
  /** Attaque : mêlée ou distance. */
  portee: 'melee' | 'distance'
  /** Attaque : nombre de coups. */
  coups: number
  /** Attaque (par coup) et sauvegarde : dégâts moyens. */
  degats: number
  type: TypeDegats
  /** Attaque : ajoute le modificateur aux dégâts. */
  mod: boolean
  /** Soin : un allié ou soi. */
  cible: 'allie' | 'soi'
  /** Soin : PV rendus. */
  pv: number
  /** Sauvegarde : caractéristique, et moitié des dégâts si réussie. */
  carac: Carac
  moitie: boolean
}

const entier = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x)
const dans = (x: unknown, min: number, max: number): x is number => entier(x) && x >= min && x <= max
const numeroDe = (id: string) => Number(/^maison-carte-(\d+)$/.exec(id)?.[1] ?? NaN)

/** Une carte vide, pour « Créer une carte ». `id` est choisi à l'enregistrement. */
export const carteVide = (id = ''): DefCarte => ({
  id, nom: '', modele: 'attaque', icone: ICONES_CARTES[0], description: '', unique: false, moment: 'action',
  portee: 'melee', coups: 1, degats: 8, type: 'arme', mod: false, cible: 'allie', pv: 7, carac: 'dex', moitie: false,
})

/** Premier numéro libre : `maison-carte-<n>`. */
export function nouvelIdentifiant(defs: DefCarte[]): string {
  const pris = new Set(defs.map((d) => numeroDe(d.id)))
  let n = 1
  while (pris.has(n)) n++
  return `maison-carte-${n}`
}

/** Copie d'une carte maison : tous les champs, un identifiant libre et un nom libre. Rien n'est enregistré. */
export const copierCarte = (def: DefCarte, autres: DefCarte[], suffixe: string): DefCarte => ({ ...structuredClone(def), id: nouvelIdentifiant(autres), nom: nomCopie(def.nom, suffixe, autres.map((a) => a.nom)) })

/** Les dégâts d'un modèle : bornes et clé du message d'erreur. */
const degatsDe = (modele: Modele) => (modele === 'sauvegarde' ? { max: BORNES.sauvegardeMax, cle: 'carteMaison.err.degats.sauvegarde' } : { max: BORNES.degatsMax, cle: 'carteMaison.err.degats.attaque' })

/**
 * Vérifie une carte et renvoie toutes les erreurs d'un coup, dans l'ordre des champs.
 * `autres` : les autres cartes maison (sans celle qu'on modifie), pour l'unicité du nom.
 */
export function validerCarte(def: DefCarte, autres: DefCarte[]): Erreur[] {
  const e: Erreur[] = []
  const mal = (champ: string, cle: string) => e.push({ champ, cle })
  const nom = typeof def.nom === 'string' ? def.nom.trim() : ''
  if (!nom) mal('nom', 'carteMaison.err.nom.vide')
  else if (nom.length > BORNES.nomMax) mal('nom', 'carteMaison.err.nom.long')
  else if (autres.some((a) => sansAccents(a.nom) === sansAccents(nom))) mal('nom', 'carteMaison.err.nom.pris')
  if (!MODELES.includes(def.modele)) mal('modele', 'carteMaison.err.modele')
  if (!(ICONES_CARTES as readonly string[]).includes(def.icone)) mal('icone', 'carteMaison.err.icone')
  if (typeof def.description !== 'string' || def.description.length > BORNES.descriptionMax) mal('description', 'carteMaison.err.description')
  if (def.moment !== 'action' && def.moment !== 'bonus') mal('moment', 'carteMaison.err.moment')
  if (def.modele === 'attaque') {
    if (def.portee !== 'melee' && def.portee !== 'distance') mal('portee', 'carteMaison.err.portee')
    if (!dans(def.coups, BORNES.coupsMin, BORNES.coupsMax)) mal('coups', 'carteMaison.err.coups')
  }
  if (def.modele === 'attaque' || def.modele === 'sauvegarde') {
    const { max, cle } = degatsDe(def.modele)
    if (!dans(def.degats, BORNES.degatsMin, max)) mal('degats', cle)
    if (!TYPES_DEGATS.includes(def.type)) mal('type', 'carteMaison.err.type')
  }
  if (def.modele === 'soin') {
    if (def.cible !== 'allie' && def.cible !== 'soi') mal('cible', 'carteMaison.err.cible')
    if (!dans(def.pv, BORNES.soinMin, BORNES.soinMax)) mal('pv', 'carteMaison.err.pv')
  }
  if (def.modele === 'sauvegarde' && !CARACS_MAISON.includes(def.carac)) mal('carac', 'carteMaison.err.carac')
  return e
}

/** La carte complète que le combat joue : sans niveau requis, sans emplacement, sans état, sans zone, sans concentration, sans réaction. */
export function carteDe(def: DefCarte): Carte {
  const nom = def.nom.trim()
  const base = {
    id: def.id, nom, type: def.moment === 'bonus' ? 'bonus' : 'action', niveau: 1, emplacement: 0, copies: 1, icone: def.icone, maison: true,
    ...(def.unique && { unique: true }),
  } as const
  let carte: Carte
  if (def.modele === 'soin') carte = { ...base, cible: def.cible === 'soi' ? 'soi' : 'allie', texte: '', soin: { des: def.pv, plus: 'rien' } }
  else if (def.modele === 'sauvegarde') carte = { ...base, cible: 'ennemi', portee: 'distance', texte: '', sauvegarde: { carac: def.carac, des: def.degats, degats: def.type, moitie: def.moitie } }
  else carte = { ...base, cible: 'ennemi', portee: def.portee, texte: '', attaque: { nombre: def.coups, des: def.degats, mod: def.mod, genre: 'arme', degats: def.type } }
  // Sans description du joueur, la carte dit ce qu'elle fait avec la phrase du moteur : elle se traduit comme celles du SRD.
  return { ...carte, texte: def.description.trim() || decrire(carte) }
}

/**
 * Remplace les cartes maison de `CARTES` par celles-ci : une seule source, jamais de copie.
 * Les cartes du SRD ne sont pas touchées.
 */
export function enregistrerCartesMaison(defs: DefCarte[]): void {
  for (const id of Object.keys(CARTES)) if (CARTES[id].maison) delete CARTES[id]
  for (const d of defs) CARTES[d.id] = carteDe(d)
}

/** Les cartes maison de `CARTES`, dans l'ordre où elles ont été enregistrées. */
export const cartesMaison = (): Carte[] => Object.values(CARTES).filter((c) => c.maison)

type Zones = { heros: { main: { carte: string }[]; pioche: { carte: string }[]; defausse: { carte: string }[] }[] }

/** La carte est dans le paquet d'un héros du combat en cours : elle ne peut alors être ni modifiée ni supprimée. */
export const utiliseParPartie = (partie: Zones | null | undefined, id: string) => !!partie?.heros.some((h) => [...h.main, ...h.pioche, ...h.defausse].some((c) => c.carte === id))

/** Une carte maison citée par un combat enregistré n'existe plus : le combat est écarté. Les cartes du SRD ne comptent pas ici. */
export const partieConnue = (partie: Partial<Zones> | null | undefined) =>
  (Array.isArray(partie?.heros) ? partie.heros : []).every((h) => [...(h?.main ?? []), ...(h?.pioche ?? []), ...(h?.defausse ?? [])].every((c) => !String(c?.carte).startsWith('maison-carte-') || CARTES[c.carte]?.maison))

/** Une fiche lue citait une carte maison qui n'existe plus : « Rejouer ce combat » est écarté. */
export const fichesConnues = (fiches: unknown) =>
  (Array.isArray(fiches) ? fiches : []).every((f) => !Array.isArray(f?.cartesMaison) || f.cartesMaison.every((id: unknown) => typeof id === 'string' && !!CARTES[id]?.maison))

const bornee = (x: unknown, min: number, max: number, defaut: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : defaut)
const parmi = <T extends string>(x: unknown, permis: readonly T[]): T | null => (permis.includes(x as T) ? (x as T) : null)

/**
 * Relit les cartes maison d'une sauvegarde, avec prudence : une entrée abîmée est écartée, une valeur hors bornes est ramenée aux bornes,
 * un identifiant en double ou un nom déjà pris est retiré, et au plus `BORNES.total` cartes sont gardées.
 */
export function lireCartesMaison(lu: unknown): DefCarte[] {
  const defs: DefCarte[] = []
  const ids = new Set<string>()
  const noms = new Set<string>()
  for (const x of Array.isArray(lu) ? lu : []) {
    if (defs.length >= BORNES.total) break
    if (!x || typeof x !== 'object') continue
    const c = x as Record<string, unknown>
    const id = typeof c.id === 'string' && numeroDe(c.id) > 0 ? c.id : null
    const modele = parmi(c.modele, MODELES)
    const nom = typeof c.nom === 'string' ? c.nom.trim().slice(0, BORNES.nomMax).trim() : ''
    if (!id || !modele || !nom || ids.has(id) || noms.has(sansAccents(nom))) continue
    ids.add(id)
    noms.add(sansAccents(nom))
    const vide = carteVide(id)
    const { max } = degatsDe(modele)
    defs.push({
      id, nom, modele,
      icone: parmi(c.icone, ICONES_CARTES) ?? vide.icone,
      description: typeof c.description === 'string' ? c.description.slice(0, BORNES.descriptionMax) : '',
      unique: c.unique === true,
      moment: parmi(c.moment, ['action', 'bonus'] as const) ?? 'action',
      portee: parmi(c.portee, ['melee', 'distance'] as const) ?? 'melee',
      coups: bornee(c.coups, BORNES.coupsMin, BORNES.coupsMax, 1),
      degats: bornee(c.degats, BORNES.degatsMin, max, vide.degats),
      type: parmi(c.type, TYPES_DEGATS) ?? 'arme',
      mod: c.mod === true,
      cible: parmi(c.cible, ['allie', 'soi'] as const) ?? 'allie',
      pv: bornee(c.pv, BORNES.soinMin, BORNES.soinMax, vide.pv),
      carac: parmi(c.carac, CARACS_MAISON) ?? 'dex',
      moitie: c.moitie === true,
    })
  }
  return defs
}

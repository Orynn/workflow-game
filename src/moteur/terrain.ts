import { alea } from './hasard'
import type { Combattant, Partie, Rang, TypeDegats } from './types'

/** Bonus de classe d'armure d'un rang à couvert, contre un tir ou un sort qui vise une seule cible. */
export const BONUS_COUVERT = 2

export interface Couvert { id: string; nom: string; /** Avec son article, pour les phrases : « des tonneaux ». */ de: string }

export const COUVERTS: Record<string, Couvert> = {
  muret: { id: 'muret', nom: 'Muret', de: 'un muret' },
  rochers: { id: 'rochers', nom: 'Rochers', de: 'des rochers' },
  arbres: { id: 'arbres', nom: 'Arbres', de: 'des arbres' },
  tonneaux: { id: 'tonneaux', nom: 'Tonneaux', de: 'des tonneaux' },
}

export type Camp = 'heros' | 'monstres'

/** Une zone dangereuse : à la fin de chaque manche, chaque occupant du rang subit `des` dés à `faces` faces de dégâts. */
export interface Zone { id: string; nom: string; /** Pour l'étiquette du rang : « Rang en feu ». */ etiquette: string; icone: string; /** Avec son article, pour les phrases : « des ronces ». */ de: string; des: number; faces: number; degats: TypeDegats }

export const ZONES: Record<string, Zone> = {
  feu: { id: 'feu', nom: 'Feu', etiquette: 'Rang en feu', icone: 'fire-wave', de: 'du feu', des: 1, faces: 6, degats: 'feu' },
  braises: { id: 'braises', nom: 'Braises', etiquette: 'Rang de braises', icone: 'fire-ring', de: 'des braises', des: 1, faces: 6, degats: 'feu' },
  ronces: { id: 'ronces', nom: 'Ronces', etiquette: 'Rang de ronces', icone: 'berry-bush', de: 'des ronces', des: 1, faces: 4, degats: 'arme' },
}

/** Identifiant de couvert (ou de zone) de chaque rang de chaque camp. Un rang absent n'en a pas. */
export type Rangs = { [C in Camp]?: { [R in Rang]?: string } }

/** Couvert de chaque rang (par son identifiant dans `COUVERTS`) et, sous `danger`, zone dangereuse de chaque rang (`ZONES`). */
export type Terrain = Rangs & {
  danger?: Rangs
  /** La zone passe à l'autre rang de son camp à la fin de chaque manche. Absent : elle reste où elle est (combats enregistrés avant les zones mobiles). */
  dangerMobile?: true
  /** Rang du groupe qui cache une fosse. Jamais montré au joueur ; effacé dès qu'un héros l'a déclenchée. */
  piege?: Rang
  /** Rang des monstres qui cache une fosse. Même règle : jamais montré, effacé dès qu'un monstre l'a déclenchée. */
  piegeMonstres?: Rang
}

/** Dégâts de la fosse cachée : 2d6 contondants, une seule fois. */
export const PIEGE = { des: 2, faces: 6, degats: 'contondant' as TypeDegats }

/** Fouille d'un rang : carte du destin + modificateur de Sagesse, à atteindre ou dépasser pour trouver et désamorcer la fosse. */
export const FOUILLE = { carac: 'sag' as const, seuil: 12 }

/** Terrain de la partie : les anciennes sauvegardes n'en ont pas, tout y est à découvert. */
export const terrainDe = (p: Pick<Partie, 'terrain'>): Terrain => p.terrain ?? {}

/** Couvert du rang où se trouve ce combattant, s'il y en a un. */
export function couvertDe(p: Pick<Partie, 'terrain'>, c: Pick<Combattant, 'rang'> & { camp: Camp }): Couvert | undefined {
  const id = terrainDe(p)[c.camp]?.[c.rang]
  return id ? COUVERTS[id] : undefined
}

/** Zone dangereuse du rang où se trouve ce combattant, s'il y en a une. */
export function zoneDe(p: Pick<Partie, 'terrain'>, c: Pick<Combattant, 'rang'> & { camp: Camp }): Zone | undefined {
  const id = terrainDe(p).danger?.[c.camp]?.[c.rang]
  return id ? ZONES[id] : undefined
}

/** Dégâts de la zone en notation de dés : « 1d6 feu ». */
export const textDegatsZone = (z: Zone) => `${z.des}d${z.faces} ${z.degats === 'arme' ? 'perforants' : z.degats}`

/** CA gagnée contre une attaque : seulement un tir ou un sort à cible unique (`vise`), jamais la mêlée ni une zone. */
export const bonusCouvert = (p: Pick<Partie, 'terrain'>, cible: Pick<Combattant, 'rang'> & { camp: Camp }, vise: boolean) => (vise && couvertDe(p, cible) ? BONUS_COUVERT : 0)

const RANGS: [Camp, Rang][] = [['heros', 'avant'], ['heros', 'arriere'], ['monstres', 'avant'], ['monstres', 'arriere']]

/** Une chance sur trois de n'avoir aucun couvert, sinon un couvert au hasard sur l'un des quatre rangs. Ensuite, une chance sur quatre d'avoir aussi une zone dangereuse sur un rang. */
export function terrainAuHasard(source: { graine: number }): Terrain {
  const t: Terrain = {}
  if (alea(source) >= 1 / 3) {
    const [camp, rang] = RANGS[Math.floor(alea(source) * RANGS.length)]
    const ids = Object.keys(COUVERTS)
    t[camp] = { [rang]: ids[Math.floor(alea(source) * ids.length)] }
  }
  // Les tirages de la zone viennent après ceux du couvert.
  if (alea(source) < 1 / 4) {
    const [camp, rang] = RANGS[Math.floor(alea(source) * RANGS.length)]
    const ids = Object.keys(ZONES)
    t.danger = { [camp]: { [rang]: ids[Math.floor(alea(source) * ids.length)] } }
    t.dangerMobile = true
  }
  // Le tirage du piège vient après les autres : une graine garde son couvert et sa zone. Une chance sur cinq, sur un rang du groupe.
  if (alea(source) < 1 / 5) t.piege = alea(source) < 0.5 ? 'avant' : 'arriere'
  // Celui des monstres vient en dernier : une graine garde tout le reste. Une chance sur cinq aussi.
  if (alea(source) < 1 / 5) t.piegeMonstres = alea(source) < 0.5 ? 'avant' : 'arriere'
  return t
}

/** Terrain relu : seuls les couverts connus sont gardés, un terrain absent ou abîmé n'a aucun couvert. */
export function lireTerrain(lu: unknown): Terrain {
  const t: Terrain = {}
  for (const camp of ['heros', 'monstres'] as const) for (const rang of ['avant', 'arriere'] as const) {
    const id = (lu as Terrain | null | undefined)?.[camp]?.[rang]
    if (typeof id === 'string' && Object.hasOwn(COUVERTS, id)) (t[camp] ??= {})[rang] = id
    const zone = (lu as Terrain | null | undefined)?.danger?.[camp]?.[rang]
    if (typeof zone === 'string' && Object.hasOwn(ZONES, zone)) ((t.danger ??= {})[camp] ??= {})[rang] = zone
  }
  if (t.danger && (lu as Terrain | null | undefined)?.dangerMobile === true) t.dangerMobile = true
  const piege = (lu as Terrain | null | undefined)?.piege
  if (piege === 'avant' || piege === 'arriere') t.piege = piege
  const piegeMonstres = (lu as Terrain | null | undefined)?.piegeMonstres
  if (piegeMonstres === 'avant' || piegeMonstres === 'arriere') t.piegeMonstres = piegeMonstres
  return t
}

/** Terrain de « Combat libre » : tiré au sort au lancement (`hasard`) ou posé par le joueur (`choisi`, sans piège caché). */
export interface TerrainLibre { mode: 'hasard' | 'choisi'; terrain: Terrain }

export const terrainLibreParDefaut = (): TerrainLibre => ({ mode: 'hasard', terrain: {} })

/** Terrain réglé relu : comme `lireTerrain`, sans piège (un piège choisi ne serait plus caché) et sans `dangerMobile` s'il n'y a pas de zone. Un mode inconnu devient `hasard`. */
export function lireTerrainLibre(brut: unknown): TerrainLibre {
  const b = brut && typeof brut === 'object' ? brut as Partial<TerrainLibre> : {}
  const terrain = lireTerrain(b.terrain)
  delete terrain.piege
  delete terrain.piegeMonstres
  return { mode: b.mode === 'choisi' ? 'choisi' : 'hasard', terrain }
}

/** Terrain avec un autre couvert (ou aucun, si `couvert` est absent) sur un rang. Ne change pas le terrain reçu. */
export function reglerTerrain(terrain: Terrain, { camp, rang, couvert }: { camp: Camp; rang: Rang; couvert?: string }): Terrain {
  const suite: Terrain = { ...terrain }
  const rangs = { ...terrain[camp] }
  if (couvert && Object.hasOwn(COUVERTS, couvert)) rangs[rang] = couvert
  else delete rangs[rang]
  if (Object.keys(rangs).length) suite[camp] = rangs
  else delete suite[camp]
  return suite
}

/** Terrain avec cette seule zone (ou aucune, si `id` est absent), fixe ou mobile. Une zone sans rang va à l'avant des monstres. Ne change pas le terrain reçu. */
export function reglerZone(terrain: Terrain, { id, camp = 'monstres', rang = 'avant', mobile = false }: { id?: string; camp?: Camp; rang?: Rang; mobile?: boolean }): Terrain {
  const suite: Terrain = { ...terrain }
  delete suite.danger
  delete suite.dangerMobile
  if (!id || !Object.hasOwn(ZONES, id)) return suite
  suite.danger = { [camp]: { [rang]: id } }
  if (mobile) suite.dangerMobile = true
  return suite
}

/** Zone d'un terrain avec son camp et son rang, s'il y en a une. */
export function lieuDeZone(terrain: Terrain): { id: string; camp: Camp; rang: Rang } | undefined {
  for (const camp of ['heros', 'monstres'] as const) for (const rang of ['avant', 'arriere'] as const) {
    const id = terrain.danger?.[camp]?.[rang]
    if (id) return { id, camp, rang }
  }
  return undefined
}

const ou = (rang: Rang, camp: Camp) => `${rang === 'avant' ? 'à l’avant' : 'à l’arrière'} ${camp === 'heros' ? 'du groupe' : 'des monstres'}`

/** Le terrain en une phrase, pour l'accueil. */
export function decrireTerrain(t: Terrain): string {
  const liste = (noms: Record<string, { de: string }>, l: Rangs | undefined) => (['heros', 'monstres'] as Camp[]).flatMap((camp) => (['avant', 'arriere'] as Rang[]).flatMap((rang) => {
    const id = l?.[camp]?.[rang]
    return id ? [`${noms[id].de} ${ou(rang, camp)}`] : []
  }))
  const c = liste(COUVERTS, t)
  const z = liste(ZONES, t.danger)
  return [c.length && `Couvert : ${c.join(', ')}.`, z.length && `Zone dangereuse${t.dangerMobile ? ' mobile' : ''} : ${z.join(', ')}${t.dangerMobile ? ' (elle change de rang à chaque manche)' : ''}.`].filter(Boolean).join(' ')
}

/** Fait passer la zone mobile à l'autre rang de son camp (elle change le terrain). Rend ce qui a bougé, ou `undefined` si la zone est fixe ou absente. */
export function deplacerZone(t: Terrain): { camp: Camp; vers: Rang; id: string } | undefined {
  if (!t.dangerMobile || !t.danger) return undefined
  for (const camp of ['heros', 'monstres'] as Camp[]) for (const de of ['avant', 'arriere'] as Rang[]) {
    const id = t.danger[camp]?.[de]
    if (!id) continue
    const vers: Rang = de === 'avant' ? 'arriere' : 'avant'
    t.danger[camp] = { [vers]: id }
    return { camp, vers, id }
  }
  return undefined
}

/** Ce que fait une zone dangereuse, pour les infobulles et les règles. */
export const effetZone = (z: Zone, mobile: boolean) => `À la fin de chaque manche, chaque héros et chaque monstre de ce rang perd ${textDegatsZone(z)}, un jet par combattant. Les résistances et les immunités comptent. ${mobile ? 'La zone passe ensuite à l’autre rang du même camp.' : 'La zone reste là tout le combat : on s’en protège en changeant de rang.'}`

/** Ce que change un couvert, pour les infobulles et les règles. */
export const EFFET_COUVERT = `+${BONUS_COUVERT} à la classe d’armure contre les attaques à distance et les sorts d’attaque qui visent une seule cible. Aucun effet contre la mêlée, les souffles et les sorts de zone.`

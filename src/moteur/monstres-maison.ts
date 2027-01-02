// Les monstres maison : inventés par le joueur, gardés dans son navigateur, joués comme ceux du SRD.
// Un monstre maison est saisi sous la forme simple `DefMonstre`, puis devient un `ProfilMonstre` complet (`profilDe`).
import { MONSTRES, NOMS_TYPES, PROFILS } from './monstres'
import type { AttaqueMonstre, Carac, ProfilMonstre, Rang, TypeDegats, TypeMonstre } from './types'

export const CARACS_MAISON: Carac[] = ['for', 'dex', 'con', 'int', 'sag', 'cha']
export const TYPES_DEGATS: TypeDegats[] = ['arme', 'contondant', 'feu', 'froid', 'force', 'radiant', 'acide', 'poison', 'tonnerre', 'foudre', 'necrotique', 'psychique', 'elementaire']
export const TYPES_MONSTRE = Object.keys(NOMS_TYPES) as TypeMonstre[]
export const GENRES_ATTAQUE = ['melee', 'distance', 'souffle'] as const
export type GenreAttaque = (typeof GENRES_ATTAQUE)[number]

/** Icônes déjà utilisées par des monstres du jeu : le joueur en choisit une. */
export const ICONES_MAISON = ['goblin', 'wolf-head', 'spider-face', 'bat-wing', 'ghost', 'imp', 'skeleton', 'shambling-zombie', 'ogre', 'troll', 'spectre', 'dragon-head', 'bestial-fangs', 'fangs'] as const

/** Facteurs de puissance et leur expérience, d'après le SRD 5.2.1. */
export const FP_XP: Record<string, number> = {
  '0': 10, '1/8': 25, '1/4': 50, '1/2': 100, '1': 200, '2': 450, '3': 700, '4': 1100, '5': 1800, '6': 2300, '7': 2900, '8': 3900, '9': 5000, '10': 5900,
  '11': 7200, '12': 8400, '13': 10000, '14': 11500, '15': 13000, '16': 15000, '17': 18000, '18': 20000, '19': 22000, '20': 25000,
  '21': 33000, '22': 41000, '23': 50000, '24': 62000, '25': 75000, '26': 90000, '27': 105000, '28': 120000, '29': 135000, '30': 155000,
}

export const BORNES = {
  nomMax: 40, descriptionMax: 200, attaqueNomMax: 30, caMin: 1, caMax: 30, pvMin: 1, pvMax: 1000, sauvegardeMax: 10,
  attaquesMin: 1, attaquesMax: 3, coupsMin: 1, coupsMax: 4, toucheMin: -5, toucheMax: 20, degatsMin: 0, degatsMax: 200, ddMin: 1, ddMax: 30,
  /** Nombre de monstres maison gardés. */
  total: 30,
}

export interface DefAttaque {
  nom: string
  genre: GenreAttaque
  coups: number
  /** Bonus pour toucher (mêlée et distance). */
  bonus: number
  /** Dégâts moyens par coup. */
  degats: number
  type: TypeDegats
  /** Souffle : sauvegarde des héros visés. */
  sauvegarde?: { carac: Carac; dd: number }
  /** Souffle : ne vise qu'un héros. */
  seul?: boolean
  toutOuRien?: boolean
}

/** Ce que le joueur saisit. */
export interface DefMonstre {
  /** `maison-<n>`. */
  id: string
  nom: string
  type: TypeMonstre
  icone: string
  ca: number
  pv: number
  rang: Rang
  /** Facteur de puissance : une clé de `FP_XP`. */
  fp: string
  description: string
  /** Un seul bonus pour les six sauvegardes. */
  sauvegardes: number
  attaques: DefAttaque[]
  resistances: TypeDegats[]
  vulnerabilites: TypeDegats[]
  immunites: TypeDegats[]
}

/** Un champ faux (`champ` : `nom`, `ca`, `attaque0.bonus`…) et la clé du message qui le dit. */
export interface Erreur { champ: string; cle: string }

/** Minuscules sans accents : « Éléphant » et « elephant » sont le même nom. */
export const sansAccents = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/\s+/g, ' ')

const entier = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x)
const dans = (x: unknown, min: number, max: number): x is number => entier(x) && x >= min && x <= max
const numeroDe = (id: string) => Number(/^maison-(\d+)$/.exec(id)?.[1] ?? NaN)

/** Une attaque vide, pour le bouton « Ajouter une attaque ». */
export const attaqueVide = (): DefAttaque => ({ nom: '', genre: 'melee', coups: 1, bonus: 0, degats: 0, type: 'arme' })

/** Un monstre vide, pour « Créer un monstre ». `id` est choisi à l'enregistrement. */
export const monstreVide = (id = ''): DefMonstre => ({ id, nom: '', type: 'bete', icone: ICONES_MAISON[0], ca: 12, pv: 10, rang: 'avant', fp: '1/4', description: '', sauvegardes: 0, attaques: [attaqueVide()], resistances: [], vulnerabilites: [], immunites: [] })

/** Premier numéro libre : `maison-<n>`. */
export function nouvelIdentifiant(defs: DefMonstre[]): string {
  const pris = new Set(defs.map((d) => numeroDe(d.id)))
  let n = 1
  while (pris.has(n)) n++
  return `maison-${n}`
}

/**
 * Vérifie un monstre et renvoie toutes les erreurs d'un coup, dans l'ordre des champs.
 * `autres` : les autres monstres maison (sans celui qu'on modifie), pour l'unicité du nom.
 */
export function validerMonstre(def: DefMonstre, autres: DefMonstre[]): Erreur[] {
  const e: Erreur[] = []
  const mal = (champ: string, cle: string) => e.push({ champ, cle })
  const nom = typeof def.nom === 'string' ? def.nom.trim() : ''
  if (!nom) mal('nom', 'maison.err.nom.vide')
  else if (nom.length > BORNES.nomMax) mal('nom', 'maison.err.nom.long')
  else if (autres.some((a) => sansAccents(a.nom) === sansAccents(nom))) mal('nom', 'maison.err.nom.pris')
  if (!TYPES_MONSTRE.includes(def.type)) mal('type', 'maison.err.type')
  if (!(ICONES_MAISON as readonly string[]).includes(def.icone)) mal('icone', 'maison.err.icone')
  if (!dans(def.ca, BORNES.caMin, BORNES.caMax)) mal('ca', 'maison.err.ca')
  if (!dans(def.pv, BORNES.pvMin, BORNES.pvMax)) mal('pv', 'maison.err.pv')
  if (def.rang !== 'avant' && def.rang !== 'arriere') mal('rang', 'maison.err.rang')
  if (!Object.hasOwn(FP_XP, def.fp)) mal('fp', 'maison.err.fp')
  if (typeof def.description !== 'string' || def.description.length > BORNES.descriptionMax) mal('description', 'maison.err.description')
  if (!dans(def.sauvegardes, 0, BORNES.sauvegardeMax)) mal('sauvegardes', 'maison.err.sauvegardes')
  if (!Array.isArray(def.attaques) || def.attaques.length < BORNES.attaquesMin || def.attaques.length > BORNES.attaquesMax) mal('attaques', 'maison.err.attaques')
  else def.attaques.forEach((a, i) => {
    const c = (x: string) => `attaque${i}.${x}`
    const an = typeof a.nom === 'string' ? a.nom.trim() : ''
    if (!an || an.length > BORNES.attaqueNomMax) mal(c('nom'), an ? 'maison.err.attaque.nom.long' : 'maison.err.attaque.nom.vide')
    if (!GENRES_ATTAQUE.includes(a.genre)) mal(c('genre'), 'maison.err.attaque.genre')
    if (!dans(a.coups, BORNES.coupsMin, BORNES.coupsMax)) mal(c('coups'), 'maison.err.attaque.coups')
    if (a.genre !== 'souffle' && !dans(a.bonus, BORNES.toucheMin, BORNES.toucheMax)) mal(c('bonus'), 'maison.err.attaque.bonus')
    if (!dans(a.degats, BORNES.degatsMin, BORNES.degatsMax)) mal(c('degats'), 'maison.err.attaque.degats')
    if (!TYPES_DEGATS.includes(a.type)) mal(c('type'), 'maison.err.attaque.type')
    if (a.genre === 'souffle') {
      if (!a.sauvegarde || !CARACS_MAISON.includes(a.sauvegarde.carac)) mal(c('carac'), 'maison.err.attaque.carac')
      if (!a.sauvegarde || !dans(a.sauvegarde.dd, BORNES.ddMin, BORNES.ddMax)) mal(c('dd'), 'maison.err.attaque.dd')
    }
  })
  const listes = [def.resistances, def.vulnerabilites, def.immunites]
  const bonnes = listes.every((l) => Array.isArray(l) && l.every((x) => TYPES_DEGATS.includes(x)))
  if (!bonnes || TYPES_DEGATS.some((x) => listes.filter((l) => l.includes(x)).length > 1)) mal('resistances', 'maison.err.degats')
  return e
}

/**
 * Le nom d'une copie : « <nom> <suffixe> », coupé pour tenir dans `BORNES.nomMax`, puis suivi de « 2 », « 3 »… tant qu'un nom de `pris` est le même
 * (sans tenir compte des accents ni des majuscules). C'est le nom qui est coupé, jamais le suffixe ni le numéro.
 */
export function nomCopie(nom: string, suffixe: string, pris: string[]): string {
  const base = nom.trim()
  const dejaPris = new Set(pris.map(sansAccents))
  for (let n = 1; ; n++) {
    const fin = n === 1 ? ` ${suffixe}` : ` ${suffixe} ${n}`
    const candidat = `${base.slice(0, Math.max(0, BORNES.nomMax - fin.length)).trimEnd()}${fin}`.trim()
    if (!dejaPris.has(sansAccents(candidat))) return candidat
  }
}

/** Copie d'un monstre maison : tous les champs, un identifiant libre et un nom libre. Rien n'est enregistré. */
export function copierMonstre(def: DefMonstre, autres: DefMonstre[], suffixe: string): DefMonstre {
  return { ...structuredClone(def), id: nouvelIdentifiant(autres), nom: nomCopie(def.nom, suffixe, autres.map((a) => a.nom)) }
}

/** Les clés des capacités d'un monstre du SRD que la copie laisse de côté (`maison.copie.laisse.<clé>`). */
export type Laisse = 'etat' | 'recharge' | 'fois' | 'phases' | 'legendaire' | 'invocation' | 'trait' | 'attaques' | 'soutien'

/** Ce que l'on dit à l'écran, dans cet ordre. */
export const ORDRE_LAISSE: Laisse[] = ['etat', 'recharge', 'fois', 'phases', 'legendaire', 'invocation', 'trait', 'attaques', 'soutien']

const borner = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

/** Ce que l'on lit à l'écran pour un monstre du SRD : son nom, sa description et le nom de chaque attaque, dans la langue choisie. */
export interface TextesAffiches { nom: string; description: string; attaques: string[]; suffixe: string }

/**
 * Un monstre du SRD devient un monstre maison de départ. La copie est un point de départ : elle ne rejoue pas toute la mécanique du SRD.
 * Les attaques copiables (mêlée, distance, souffle avec sauvegarde) sont reprises dans l'ordre, 3 au plus.
 * Renvoie `null` quand il ne reste aucune attaque ; `laisse` dit ce qui n'a pas été repris.
 */
export function defDepuisProfil(profil: ProfilMonstre, autres: DefMonstre[], textes: TextesAffiches): { def: DefMonstre; laisse: Laisse[] } | null {
  const laisse = new Set<Laisse>()
  const copiables: [AttaqueMonstre, string][] = []
  profil.attaques.forEach((a, i) => {
    if (a.type === 'soutien' || (a.type === 'souffle' && !a.sauvegarde)) laisse.add('soutien')
    else copiables.push([a, textes.attaques[i] ?? a.nom])
  })
  if (copiables.length > BORNES.attaquesMax) laisse.add('attaques')
  const attaques = copiables.slice(0, BORNES.attaquesMax)
  if (!attaques.length) return null
  for (const [a] of attaques) {
    if (a.surTouche) laisse.add('etat')
    if (a.recharge) laisse.add('recharge')
    if (a.fois) laisse.add('fois')
    if (a.siAvantage || a.proche || a.magie || a.si || a.puis || a.ensuite || a.dechainement || a.lycanthropie || a.rongeArmure || a.aussi || a.antennes || a.possession) laisse.add('trait')
  }
  if (profil.phases?.length) laisse.add('phases')
  if (profil.phases?.some((f) => f.invoque) || profil.membre || profil.leve || profil.arbres) laisse.add('invocation')
  if (profil.tetes || profil.antennesReflexes || profil.consomme || profil.disparition || profil.flou || profil.aversionFeu || profil.cri || profil.colle || profil.protection) laisse.add('trait')
  if (profil.legendaire) laisse.add('legendaire')
  if (profil.trait || profil.regeneration || profil.resistanceMagie || profil.invisible || profil.cache || profil.esquive || profil.absorbe || profil.parade || profil.bouclier || profil.fureur || profil.berserk || profil.epines || profil.explosion || profil.puanteur || profil.auras?.length || profil.autorite || profil.rongeArmes || profil.corrosionMentale || profil.redirige || profil.tourbillon || profil.poursuite || profil.ingeniosite || profil.detourne || profil.carapace || profil.divise || profil.coups || profil.immunitesEtats.length) laisse.add('trait')

  // La copie n'absorbe pas (capacité laissée de côté) : elle reste au moins immunisée à cet élément, au lieu d'y devenir vulnérable.
  const immunites = [...new Set([...profil.immunites, ...(profil.absorbe ?? [])])]
  const resistances = [...new Set(profil.resistances ?? [])].filter((d) => !immunites.includes(d))
  const vulnerabilites = [...new Set(profil.vulnerabilites)].filter((d) => !immunites.includes(d) && !resistances.includes(d))
  const mods = CARACS_MAISON.map((k) => profil.sauvegardes[k])
  const def: DefMonstre = {
    id: nouvelIdentifiant(autres), nom: nomCopie(textes.nom, textes.suffixe, autres.map((a) => a.nom)), type: profil.type,
    icone: (ICONES_MAISON as readonly string[]).includes(profil.icone) ? profil.icone : ICONES_MAISON[0],
    ca: borner(Math.round(profil.ca), BORNES.caMin, BORNES.caMax), pv: borner(Math.round(profil.pv), BORNES.pvMin, BORNES.pvMax), rang: profil.rang, fp: profil.fp,
    description: textes.description.slice(0, BORNES.descriptionMax),
    sauvegardes: borner(Math.round(mods.reduce((t, x) => t + x, 0) / mods.length), 0, BORNES.sauvegardeMax),
    attaques: attaques.map(([a, nom]): DefAttaque => ({
      nom: nom.trim().slice(0, BORNES.attaqueNomMax).trim() || a.nom.slice(0, BORNES.attaqueNomMax), genre: a.type as GenreAttaque,
      coups: borner(Math.round(a.nombre), BORNES.coupsMin, BORNES.coupsMax), bonus: a.type === 'souffle' ? 0 : borner(Math.round(a.bonus), BORNES.toucheMin, BORNES.toucheMax),
      degats: borner(Math.floor(a.des + a.plus), BORNES.degatsMin, BORNES.degatsMax), type: a.element?.degats ?? 'arme',
      ...(a.type === 'souffle' && { sauvegarde: { carac: a.sauvegarde!.carac, dd: borner(Math.round(a.sauvegarde!.dd), BORNES.ddMin, BORNES.ddMax) }, ...(a.seul && { seul: true }), ...(a.toutOuRien && { toutOuRien: true }) }),
    })),
    resistances, vulnerabilites, immunites,
  }
  return { def, laisse: ORDRE_LAISSE.filter((k) => laisse.has(k)) }
}

/** Phrase de repli quand le joueur n'écrit pas de description. */
export const descriptionDeRepli = (def: Pick<DefMonstre, 'type' | 'fp'>) => `${NOMS_TYPES[def.type]} de puissance ${def.fp}.`

function attaqueDe(a: DefAttaque): AttaqueMonstre {
  const base = { nom: a.nom.trim(), icone: a.genre === 'distance' ? 'bow-arrow' : a.genre === 'souffle' ? 'dragon-breath' : 'crossed-swords', type: a.genre, nombre: a.coups, bonus: a.genre === 'souffle' ? 0 : a.bonus, des: a.degats, plus: 0, poids: 1 }
  const element = a.type === 'arme' ? {} : { element: { degats: a.type } }
  if (a.genre !== 'souffle') return { ...base, ...element }
  return { ...base, ...element, sauvegarde: { carac: a.sauvegarde!.carac, dd: a.sauvegarde!.dd }, ...(a.seul && { seul: true }), ...(a.toutOuRien && { toutOuRien: true }) }
}

/** Le profil complet que le combat joue, comme celui d'un monstre du SRD. */
export function profilDe(def: DefMonstre): ProfilMonstre {
  const nom = def.nom.trim()
  const s = def.sauvegardes
  return {
    id: def.id, srd: nom, fp: def.fp, nom, icone: def.icone, ca: def.ca, pv: def.pv, xp: FP_XP[def.fp], rang: def.rang, type: def.type,
    sauvegardes: { for: s, dex: s, con: s, int: s, sag: s, cha: s },
    immunites: [...def.immunites], resistances: [...def.resistances], vulnerabilites: [...def.vulnerabilites], immunitesEtats: [],
    description: def.description.trim() || descriptionDeRepli(def), maison: true, attaques: def.attaques.map(attaqueDe),
  }
}

/**
 * Remplace les monstres maison de `PROFILS` et de `MONSTRES` par ceux-ci : une seule source, jamais de copie.
 * Les monstres du SRD ne sont pas touchés.
 */
export function enregistrerMonstresMaison(defs: DefMonstre[]): void {
  for (let i = MONSTRES.length - 1; i >= 0; i--) if (MONSTRES[i].maison) MONSTRES.splice(i, 1)
  for (const id of Object.keys(PROFILS)) if (PROFILS[id].maison) delete PROFILS[id]
  for (const d of defs) {
    const p = profilDe(d)
    MONSTRES.push(p)
    PROFILS[p.id] = p
  }
}

/** Le monstre est dans le combat en cours : il ne peut alors être ni modifié ni supprimé. */
export const utiliseParPartie = (partie: { monstres: { profil: string }[] } | null | undefined, id: string) => !!partie?.monstres.some((m) => m.profil === id)

const bornee = (x: unknown, min: number, max: number, defaut: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : defaut)
const liste = <T extends string>(x: unknown, permis: readonly T[]): T[] => [...new Set(Array.isArray(x) ? x.filter((v): v is T => permis.includes(v as T)) : [])]
const parmi = <T extends string>(x: unknown, permis: readonly T[]): T | null => (permis.includes(x as T) ? (x as T) : null)

function lireAttaque(lu: unknown): DefAttaque | null {
  if (!lu || typeof lu !== 'object') return null
  const a = lu as Record<string, unknown>
  const genre = parmi(a.genre, GENRES_ATTAQUE)
  const type = parmi(a.type, TYPES_DEGATS)
  const nom = typeof a.nom === 'string' ? a.nom.trim().slice(0, BORNES.attaqueNomMax) : ''
  if (!genre || !type || !nom) return null
  const sauvegarde = a.sauvegarde as Record<string, unknown> | undefined
  const carac = parmi(sauvegarde?.carac, CARACS_MAISON)
  if (genre === 'souffle' && !carac) return null
  return {
    nom, genre, type, coups: bornee(a.coups, BORNES.coupsMin, BORNES.coupsMax, 1), bonus: bornee(a.bonus, BORNES.toucheMin, BORNES.toucheMax, 0), degats: bornee(a.degats, BORNES.degatsMin, BORNES.degatsMax, 0),
    ...(genre === 'souffle' && { sauvegarde: { carac: carac!, dd: bornee(sauvegarde?.dd, BORNES.ddMin, BORNES.ddMax, 10) }, ...(a.seul === true && { seul: true }), ...(a.toutOuRien === true && { toutOuRien: true }) }),
  }
}

/**
 * Relit les monstres maison d'une sauvegarde, avec prudence : une entrée abîmée est écartée, une valeur hors bornes est ramenée aux bornes,
 * un identifiant en double ou un nom déjà pris est retiré, et au plus `BORNES.total` monstres sont gardés.
 */
export function lireMonstresMaison(lu: unknown): DefMonstre[] {
  const defs: DefMonstre[] = []
  const ids = new Set<string>()
  const noms = new Set<string>()
  for (const x of Array.isArray(lu) ? lu : []) {
    if (defs.length >= BORNES.total) break
    if (!x || typeof x !== 'object') continue
    const m = x as Record<string, unknown>
    const id = typeof m.id === 'string' && Number.isInteger(numeroDe(m.id)) && numeroDe(m.id) > 0 ? m.id : null
    const type = parmi(m.type, TYPES_MONSTRE)
    const rang = parmi(m.rang, ['avant', 'arriere'] as const)
    const fp = typeof m.fp === 'string' && Object.hasOwn(FP_XP, m.fp) ? m.fp : null
    const nom = typeof m.nom === 'string' ? m.nom.trim().slice(0, BORNES.nomMax).trim() : ''
    const attaques = (Array.isArray(m.attaques) ? m.attaques : []).slice(0, BORNES.attaquesMax).map(lireAttaque).filter((a): a is DefAttaque => !!a)
    if (!id || !type || !rang || !fp || !nom || !attaques.length || ids.has(id) || noms.has(sansAccents(nom))) continue
    ids.add(id)
    noms.add(sansAccents(nom))
    const immunites = liste(m.immunites, TYPES_DEGATS)
    const resistances = liste(m.resistances, TYPES_DEGATS).filter((d) => !immunites.includes(d))
    const vulnerabilites = liste(m.vulnerabilites, TYPES_DEGATS).filter((d) => !immunites.includes(d) && !resistances.includes(d))
    defs.push({
      id, nom, type, rang, fp, attaques, resistances, vulnerabilites, immunites,
      icone: parmi(m.icone, ICONES_MAISON) ?? ICONES_MAISON[0], ca: bornee(m.ca, BORNES.caMin, BORNES.caMax, 10), pv: bornee(m.pv, BORNES.pvMin, BORNES.pvMax, 1),
      description: typeof m.description === 'string' ? m.description.slice(0, BORNES.descriptionMax) : '', sauvegardes: bornee(m.sauvegardes, 0, BORNES.sauvegardeMax, 0),
    })
  }
  return defs
}

import { ARMES, ARMURES, caArmure, DEUX_MAINS } from './armes'
import { CARTES, cartesPrenables, cartesRetirables, paquetDe, PERSO_MAX, sortsConseilles, sortsDeClasse } from './cartes'
import { CARACS, CLASSES, compterObjet, INFOS, lanceur, normaliser, nouvelleFiche, peutPrendre, pvSelonConstitution } from './fiches'
import { DONS, ESPECES, HISTORIQUES, NIVEAU_EPIQUE } from './origines'
import { carteDuSort } from './sorts'
import type { Carac, Carte, Classe, Fiche, Mods } from './types'

/**
 * Le créateur de héros : les choix du joueur, et la fiche du jeu que l'on en tire. Tout est prérempli : des choix de départ donnent déjà un héros jouable.
 * PV, CA, modificateurs et caractéristique d'attaque sont calculés ici, jamais saisis.
 */
export interface Choix {
  classe: Classe
  niveau: number
  nom: string
  /** 0 : équilibré (les conseils du jeu) ; 1 et 2 : les deux styles de la classe. */
  style: number
  espece: string
  /** Don d'origine de l'humain. */
  donHumain: string
  /** Un historique du SRD, ou `mesure` : bonus et don libres (règle maison). */
  historique: string
  donMesure: string
  /** Où vont le +2 et le +1 de l'historique ; `null` : au plus utile. */
  bonus: { deux: Carac; un: Carac } | null
  /** Valeurs des six caractéristiques ; `null` : la répartition conseillée, qui suit la classe, le style et l'historique. */
  scores: Record<Carac, number> | null
  dons: string[]
  /** `null` : les sorts du style, qui suivent le niveau. */
  sorts: string[] | null
  /** Vide : l'attaque de la classe. */
  arme: string
  /** Vide : la tenue de la classe. */
  armure: string
  bouclier: boolean
  objets: string[]
  retirees: string[]
  prises: string[]
}

/** La répartition standard du SRD. */
export const VALEURS = [15, 14, 13, 12, 10, 8]

/** Les trois caractéristiques que chaque historique du SRD peut augmenter. */
export const CARACS_HISTORIQUE: Record<string, Carac[]> = { acolyte: ['int', 'sag', 'cha'], criminel: ['dex', 'con', 'int'], sage: ['con', 'int', 'sag'], soldat: ['for', 'dex', 'con'] }
export const caracsPermises = (historique: string): Carac[] => CARACS_HISTORIQUE[historique] ?? CARACS

/** Dons d'origine du SRD, à choisir pour un humain ou un historique sur mesure. */
export const DONS_ORIGINE = ['vigilant', 'initie-clerc', 'initie-druide', 'initie-magicien', 'sauvagerie', 'doue']

/** Ce que règle un style de jeu. `sorts` : noms du SRD, cherchés en premier. `tete` : la caractéristique qui passe devant. */
export interface Style { arme?: string; armure?: string; bouclier?: boolean; sorts?: string[]; tete?: Carac }
const FEU = ['Fireball', 'Lightning Bolt', 'Scorching Ray', 'Shatter', 'Chromatic Orb', 'Magic Missile', 'Burning Hands']
export const STYLES: Record<Classe, [Style, Style]> = {
  barbare: [{ arme: 'hallebarde' }, { arme: 'hache-bataille', armure: 'ecailles', bouclier: true }],
  barde: [{ sorts: ['Mass Healing Word', 'Aid', 'Cure Wounds', 'Healing Word', 'Heroism', 'Lesser Restoration'] }, { sorts: ['Hypnotic Pattern', 'Slow', 'Hold Person', 'Suggestion', 'Hideous Laughter', 'Sleep', 'Color Spray'] }],
  clerc: [{ sorts: ['Mass Healing Word', 'Revivify', 'Aid', 'Cure Wounds', 'Healing Word', 'Sanctuary'] }, { sorts: ['Spirit Guardians', 'Spiritual Weapon', 'Hold Person', 'Guiding Bolt', 'Inflict Wounds', 'Command', 'Bane'] }],
  druide: [{ sorts: ['Fireball', 'Call Lightning', 'Moonbeam', 'Flaming Sphere', 'Burning Hands', 'Thunderwave', 'Ice Knife'] }, { sorts: ['Sleet Storm', 'Spike Growth', 'Web', 'Entangle', 'Faerie Fire', 'Sleep', 'Barkskin'] }],
  ensorceleur: [{ sorts: FEU }, { sorts: ['Hypnotic Pattern', 'Invisibility', 'Mirror Image', 'Blur', 'Color Spray', 'Sleep', 'Phantasmal Force'] }],
  guerrier: [{ arme: 'espadon', armure: 'cotte-mailles' }, { arme: 'rapiere', armure: 'cuir-cloute', bouclier: true, tete: 'dex' }],
  magicien: [{ sorts: FEU }, { sorts: ['Slow', 'Hypnotic Pattern', 'Web', 'Hold Person', 'Grease', 'Sleep', 'Hideous Laughter', 'Fog Cloud'] }],
  moine: [{ arme: 'lance' }, { arme: 'epee-courte' }],
  occultiste: [{ sorts: ['Fireball', 'Scorching Ray', 'Hex', 'Hellish Rebuke', 'Burning Hands', 'Mind Spike'] }, { sorts: ['Fear', 'Hypnotic Pattern', 'Hold Person', 'Darkness', 'Hideous Laughter', 'Bane'] }],
  paladin: [{ arme: 'espadon', armure: 'cotte-mailles', sorts: ['Shining Smite', 'Divine Smite', 'Searing Smite', 'Divine Favor'] }, { arme: 'epee-longue', armure: 'cotte-mailles', bouclier: true, sorts: ['Warding Bond', 'Aid', 'Shield of Faith', 'Cure Wounds', 'Heroism'] }],
  rodeur: [{ arme: 'cimeterre' }, { arme: 'arc-long', sorts: ['Spike Growth', 'Silence', 'Entangle', 'Fog Cloud', 'Ensnaring Strike'] }],
  roublard: [{ arme: 'rapiere' }, { arme: 'arc-court' }],
}
const styleDe = (c: Pick<Choix, 'classe' | 'style'>): Style => (c.style ? STYLES[c.classe][c.style - 1] : {})

const ARMES_LANCEUR = ['baton', 'dague', 'masse', 'lance', 'arbalete-legere', 'serpe']
const ARMES_CLASSE: Partial<Record<Classe, string[]>> = {
  barbare: ['grande-hache', 'espadon', 'maillet', 'hallebarde', 'hache-bataille', 'javeline'], guerrier: ['epee-longue', 'espadon', 'hallebarde', 'marteau-guerre', 'rapiere', 'arc-long'],
  paladin: ['epee-longue', 'espadon', 'marteau-guerre', 'morgenstern', 'coutille', 'javeline'], rodeur: ['arc-long', 'epee-courte', 'cimeterre', 'rapiere', 'arbalete-lourde', 'lance'],
  roublard: ['rapiere', 'epee-courte', 'dague', 'cimeterre', 'arc-court', 'arbalete-poing'], moine: ['baton', 'epee-courte', 'lance', 'dague', 'masse', 'javeline'],
}
/** Les armes montrées en premier pour une classe. */
export const armesConseillees = (classe: Classe): string[] => ARMES_CLASSE[classe] ?? ARMES_LANCEUR

/** Les armures que la classe sait porter ; aucune : elle se bat sans armure. */
export const ARMURES_CLASSE: Record<Classe, string[]> = {
  barbare: ['cuir', 'cuir-cloute', 'peau', 'chemise-mailles', 'ecailles', 'demi-plate'], barde: ['cuir', 'cuir-cloute'], clerc: ['cuir-cloute', 'chemise-mailles', 'ecailles', 'cuirasse', 'demi-plate'], druide: ['cuir', 'cuir-cloute'],
  guerrier: ['cuir-cloute', 'ecailles', 'demi-plate', 'cotte-mailles', 'clibanion', 'harnois'], paladin: ['cuir-cloute', 'ecailles', 'demi-plate', 'cotte-mailles', 'clibanion', 'harnois'], rodeur: ['cuir', 'cuir-cloute', 'chemise-mailles', 'ecailles', 'demi-plate'],
  roublard: ['cuir', 'cuir-cloute'], occultiste: ['cuir', 'cuir-cloute'], ensorceleur: [], magicien: [], moine: [],
}
const BOUCLIER: Classe[] = ['barbare', 'clerc', 'druide', 'guerrier', 'paladin', 'rodeur']
/** Le bouclier se choisit avec une armure : la tenue de la classe compte déjà ce qu'il faut. */
export const bouclierPossible = (c: Choix): boolean => BOUCLIER.includes(c.classe) && !!c.armure
export const aDeuxMains = (c: Pick<Choix, 'arme'>): boolean => DEUX_MAINS.includes(c.arme)

/** Caractéristiques qui changent la CA de la tenue de la classe. Les classes en armure lourde n'en ont pas. */
const CA_TENUE: Partial<Record<Classe, Carac[]>> = { barbare: ['dex', 'con'], barde: ['dex'], druide: ['dex'], ensorceleur: ['dex'], magicien: ['dex'], moine: ['dex', 'sag'], occultiste: ['dex'], rodeur: ['dex'], roublard: ['dex'] }
export const compteDansCa = (c: Choix, carac: Carac): boolean => (c.armure ? carac === 'dex' && ARMURES[c.armure].dex > 0 : !!CA_TENUE[c.classe]?.includes(carac))

// ---------- Répartition des valeurs ----------

const permutations = (l: number[]): number[][] => (l.length < 2 ? [l] : l.flatMap((x, i) => permutations([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])))
const TOUTES = permutations(VALEURS)
const mod = (score: number) => Math.floor((score - 10) / 2)

export interface Repartition { scores: Record<Carac, number>; bonus: { deux: Carac; un: Carac } }
const memoire = new Map<string, Repartition & { note: number }>()

/** La meilleure répartition des valeurs et des bonus, d'après le personnage type de la classe. Ce que le joueur a choisi ne bouge pas. */
function repartir(c: Pick<Choix, 'classe' | 'style' | 'historique' | 'bonus' | 'scores'>): Repartition & { note: number } {
  const { tete } = styleDe(c)
  const cle = JSON.stringify([c.classe, tete, c.historique, c.bonus, c.scores && CARACS.map((x) => c.scores![x])])
  const connue = memoire.get(cle)
  if (connue) return connue
  const i = INFOS[c.classe]
  const premiere = tete ?? i.attaque
  // Le style échange les rôles de deux caractéristiques (le bretteur attaque avec la Dextérité).
  const visee = (x: Carac) => i.mods[x === premiere ? i.attaque : x === i.attaque ? premiere : x]
  const poids = (x: Carac) => (x === premiere ? 12 : x === i.magie ? 6 : x === 'con' ? 5 : x === 'dex' ? 4 : 1)
  const permises = caracsPermises(c.historique)
  const paires = c.bonus ? [c.bonus] : permises.flatMap((deux) => permises.filter((un) => un !== deux).map((un) => ({ deux, un })))
  const possibles = c.scores ? [CARACS.map((x) => c.scores![x])] : TOUTES
  let meilleure: (Repartition & { note: number }) | null = null
  for (const bonus of paires) for (const v of possibles) {
    // À peu près à égalité, le +2 va à la caractéristique principale : c'est le choix qu'on attend.
    let note = bonus.deux === premiere ? 1.2 : 0
    CARACS.forEach((x, k) => {
      const score = v[k] + (x === bonus.deux ? 2 : x === bonus.un ? 1 : 0)
      const m = mod(score)
      // D'abord rejoindre le personnage type, puis, à égalité, ce qui dépasse dans le plus utile.
      note += poids(x) * (Math.min(m, visee(x)) + Math.max(0, m - visee(x)) * 0.1 + score * 0.001)
    })
    if (!meilleure || note > meilleure.note + 1e-9) meilleure = { scores: Object.fromEntries(CARACS.map((x, k) => [x, v[k]])) as Record<Carac, number>, bonus, note }
  }
  if (memoire.size > 400) memoire.clear()
  memoire.set(cle, meilleure!)
  return meilleure!
}
export const repartitionDe = (c: Choix): Repartition => repartir(c)

/** L'historique qui va le mieux à la classe. À peu près à égalité, celui qui lui ressemble. */
function historiqueConseille(classe: Classe): string {
  const evident: Partial<Record<Classe, string>> = { magicien: 'sage', clerc: 'acolyte', druide: 'sage', roublard: 'criminel' }
  const note = (h: string) => repartir({ classe, style: 0, historique: h, bonus: null, scores: null }).note + (evident[classe] === h ? 2 : 0)
  return Object.keys(HISTORIQUES).sort((a, b) => note(b) - note(a))[0]
}

// ---------- Choix de départ, et fiche ----------

/** Tout ce qui dépend de la classe, à ses valeurs conseillées. */
export const departClasse = (classe: Classe): Pick<Choix, 'classe' | 'style' | 'historique' | 'bonus' | 'scores' | 'sorts' | 'arme' | 'armure' | 'bouclier' | 'objets' | 'retirees' | 'prises'> =>
  ({ classe, style: 0, historique: historiqueConseille(classe), bonus: null, scores: null, sorts: null, arme: '', armure: '', bouclier: false, objets: [], retirees: [], prises: [] })

export const choixDepart = (classe: Classe = 'guerrier'): Choix => ({ niveau: 3, nom: '', espece: 'humain', donHumain: 'vigilant', donMesure: 'vigilant', dons: [], ...departClasse(classe) })

/** Ce que règle un style, sans toucher au reste. */
export function choisirStyle(c: Choix, style: number): Choix {
  const s = styleDe({ classe: c.classe, style })
  return { ...c, style, arme: s.arme ?? '', armure: s.armure ?? '', bouclier: !!s.bouclier, sorts: null, scores: null, bonus: null, retirees: [], prises: [] }
}

/** Sorts d'un style : ceux qu'il cherche d'abord, puis les conseils du jeu, sans changer leur nombre. */
function sortsDuStyle(c: Choix): string[] | undefined {
  const { sorts } = styleDe(c)
  if (!sorts || !lanceur(c.classe)) return undefined
  const conseils = sortsConseilles(c.classe, c.niveau)
  const permis = new Set(sortsDeClasse(c.classe, c.niveau).map((x) => x.id))
  return [...new Set([...sorts.map((srd) => carteDuSort(srd)!).filter((id) => permis.has(id)), ...conseils])].slice(0, conseils.length)
}

/** Le don que l'historique donne déjà. */
export const donDonne = (c: Choix): string => (c.historique === 'mesure' ? c.donMesure : HISTORIQUES[c.historique].don)
/** Le don de l'humain : jamais le même que celui de l'historique. */
export const donHumain = (c: Choix): string => (c.donHumain === donDonne(c) ? DONS_ORIGINE.find((d) => d !== donDonne(c))! : c.donHumain)

/** Dons à ajouter librement : ni ceux de l'origine, ni l'amélioration de caractéristiques, que le niveau compte déjà. */
export const donsLibres = (c: Choix): string[] => Object.keys(DONS).filter((d) => d !== 'carac' && d !== donDonne(c) && !(c.espece === 'humain' && d === donHumain(c)) && (c.niveau >= NIVEAU_EPIQUE || !DONS[d].epique))

/** La caractéristique des attaques, d'après l'arme. */
function attaqueDe(c: Choix, mods: Mods): Carac {
  const i = INFOS[c.classe]
  if (!i.armes || !c.arme || c.classe === 'moine') return i.attaque
  const a = ARMES[c.arme]
  return a.portee === 'distance' || (a.finesse && mods.dex > mods.for) ? 'dex' : 'for'
}

/** La fiche du jeu que donnent ces choix, par les règles du jeu. */
export function ficheDe(c: Choix, id = 'nouveau'): Fiche {
  const [un, type] = [nouvelleFiche(c.classe, 1), nouvelleFiche(c.classe, c.niveau)]
  const { scores, bonus } = repartitionDe(c)
  // Les améliorations de caractéristiques des niveaux sont celles du personnage type.
  const mods = Object.fromEntries(CARACS.map((x) => [x, mod(scores[x] + (x === bonus.deux ? 2 : x === bonus.un ? 1 : 0)) + type.mods[x] - un.mods[x]])) as Mods
  const dons = [...new Set([...(c.historique === 'mesure' ? [c.donMesure] : []), ...(c.espece === 'humain' ? [donHumain(c)] : []), ...c.dons])].filter((d) => c.niveau >= NIVEAU_EPIQUE || !DONS[d].epique)
  const tenue = type.ca + (CA_TENUE[c.classe] ?? []).reduce((s, x) => s + mods[x] - type.mods[x], 0)
  const pvMax = pvSelonConstitution(c.classe, c.niveau, mods.con) + (c.espece === 'nain' ? c.niveau : 0) + (c.classe === 'ensorceleur' && c.niveau >= 3 ? c.niveau : 0)
  const bouclier = c.bouclier && bouclierPossible(c) && !aDeuxMains(c)
  const sorts = c.sorts ?? sortsDuStyle(c)
  let f: Fiche = {
    ...type, id, nom: c.nom, mods, attaque: attaqueDe(c, mods), pvMax, pv: pvMax,
    ca: (c.armure ? caArmure(c.armure, mods.dex, bouclier) : tenue) + Number(dons.includes('defense')),
    espece: c.espece, dons, ...(c.historique !== 'mesure' && { historique: c.historique }), ...(sorts && { sorts }),
    ...(c.arme && { arme: c.arme }), ...(c.armure && { armure: c.armure, bouclier }), objets: c.objets, cartesRetirees: c.retirees, cartesPrises: c.prises,
  }
  for (const o of new Set(c.objets)) f = compterObjet(f, o, 1)
  return normaliser(f)
}

/** Les choix après un changement : ce que la classe ou le niveau ne permet plus s'en va. */
export function changer(c: Choix, plus: Partial<Choix>): Choix {
  const suite = { ...c, ...plus }
  if (aDeuxMains(suite)) suite.bouclier = false
  const f = ficheDe(suite)
  return { ...suite, retirees: f.cartesRetirees ?? [], prises: f.cartesPrises ?? [] }
}

/** Un sort entre dans le paquet ou en sort. */
export function basculerSort(c: Choix, id: string): Choix {
  const pris = sortsPris(c)
  return changer(c, { sorts: pris.includes(id) ? pris.filter((x) => x !== id) : [...pris, id] })
}
export const sortsPris = (c: Choix): string[] => ficheDe(c).sorts ?? sortsConseilles(c.classe, c.niveau)

/** Cartes de classe, gardées ou mises de côté, et cartes à prendre en échange. `choix` : ce que donne un clic ; absent, le clic est interdit. */
export function cartesDeClasse(c: Choix): { gardees: { carte: Carte; prise: boolean; choix?: Choix }[]; avenir: { carte: Carte; prise: boolean; choix?: Choix }[] } {
  const f = ficheDe(c)
  const essai = (plus: Pick<Choix, 'retirees' | 'prises'>) => {
    const g = ficheDe({ ...c, ...plus })
    const tient = (g.cartesRetirees?.length ?? 0) === plus.retirees.length && (g.cartesPrises?.length ?? 0) === plus.prises.length
    return tient ? { choix: { ...c, ...plus } } : {}
  }
  return {
    gardees: cartesRetirables({ ...f, cartesRetirees: [] }).map((carte) => {
      if (!c.retirees.includes(carte.id)) return { carte, prise: true, ...(c.retirees.length < PERSO_MAX && essai({ retirees: [...c.retirees, carte.id], prises: c.prises })) }
      const retirees = c.retirees.filter((x) => x !== carte.id)
      return { carte, prise: false, ...essai({ retirees, prises: c.prises.slice(0, retirees.length) }) }
    }),
    avenir: cartesPrenables({ ...f, cartesPrises: [] }).map((carte) => {
      const prise = c.prises.includes(carte.id)
      return { carte, prise, ...((prise || c.prises.length < c.retirees.length) && essai({ retirees: c.retirees, prises: prise ? c.prises.filter((x) => x !== carte.id) : [...c.prises, carte.id] })) }
    }),
  }
}

export const objetPossible = (c: Choix, id: string): boolean => peutPrendre(ficheDe(c), id)

/** Les cartes qu'un changement fait entrer dans le paquet, et celles qu'il en fait sortir. */
export function difference(avant: Choix, apres: Choix): { entrent: string[]; sortent: string[] } {
  const [a, b] = [avant, apres].map((c) => new Set(paquetDe(ficheDe(c)).map((x) => x.id)))
  return { entrent: [...b].filter((x) => !a.has(x)), sortent: [...a].filter((x) => !b.has(x)) }
}

/** Un héros tiré au hasard : classe, style et espèce. Le niveau ne change pas. `de` rend un nombre de 0 (compris) à 1 (exclu). */
export function auHasard(niveau: number, de: () => number): Choix {
  const un = <T>(l: T[]): T => l[Math.floor(de() * l.length)]
  const c = { ...choixDepart(un(CLASSES)), niveau, espece: un(Object.keys(ESPECES)) }
  return choisirStyle(c, un([0, 1, 2]))
}
export const carteDe = (id: string): Carte => CARTES[id]

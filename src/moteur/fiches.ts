import { CARTES, cartesPrenables, cartesRetirables, PAQUET_PLANCHER, paquetDe, parcheminLisible, PERSO_MAX, tailleDuPaquet } from './cartes'
import { CLASSES, emplacementsMax, INFOS, lanceur, sortMaximal, sortsMax } from './classes'
import { ARMES, ARMURES, lamePossible, LAMES } from './armes'
import { OBJETS, objetsValides } from './objets'
import { CARTES_MAISON_PAR_HEROS } from './cartes-maison'
import { DONS, ESPECES, HISTORIQUES, NIVEAU_EPIQUE } from './origines'
import type { Carac, Classe, Fiche, Mods } from './types'

export { CLASSES, emplacementsMax, INFOS, lanceur }

export const NIVEAU_MAX = 20
export const maitrise = (niveau: number) => 2 + Math.floor((niveau - 1) / 4)
/** Bornes acceptées sur une fiche. */
export const BORNES = { pv: 999, caMin: 8, caMax: 30, modMin: -5, modMax: 10 }
export const CARACS: Carac[] = ['for', 'dex', 'con', 'int', 'sag', 'cha']
export const GROUPE_MAX = 4
/** Cartes gagnées au plus sur une fiche : trois choix par campagne, avec de la marge. */
export const CARTES_PLUS_MAX = 12
export const NOMS: Record<Carac, string> = { for: 'Force', dex: 'Dextérité', con: 'Constitution', int: 'Intelligence', sag: 'Sagesse', cha: 'Charisme' }
/** Modificateurs d'un personnage type : la caractéristique d'attaque puis la Constitution montent avec le niveau. */
function modsConseilles(classe: Classe, niveau: number): Mods {
  const { mods, attaque, magie } = INFOS[classe]
  const seconde = magie && { [magie]: mods[magie] + Number(niveau >= 12) + Number(niveau >= 16) }
  const conseil: Mods = { ...mods, [attaque]: mods[attaque] + Number(niveau >= 5) + Number(niveau >= 8), ...seconde, con: mods.con + Number(niveau >= 12) + Number(niveau >= 16) }
  // Au niveau 20, le barbare et le moine gagnent 4 points dans deux caractéristiques.
  for (const c of niveau < 20 ? [] : classe === 'barbare' ? ['for', 'con'] as const : classe === 'moine' ? ['dex', 'sag'] as const : []) conseil[c] += 2
  return conseil
}

/** Classe d'armure d'un personnage type, avec un meilleur équipement à haut niveau. */
const caConseillee = (classe: Classe, niveau: number) => INFOS[classe].ca + Number(niveau >= 9) + Number(niveau >= 14) + Number(niveau >= 18)

/** PV maximum d'une classe pour une Constitution donnée, avec les valeurs moyennes. */
export function pvSelonConstitution(classe: Classe, niveau: number, con: number): number {
  const [premier, suivant] = INFOS[classe].vie
  return Math.max(1, premier + con) + (niveau - 1) * Math.max(1, suivant + con)
}

/** PV maximum d'un personnage type : la résistance draconique et le nain donnent 1 PV de plus par niveau. */
const pvConseilles = (f: Pick<Fiche, 'classe' | 'niveau' | 'espece'>, con: number) =>
  pvSelonConstitution(f.classe, f.niveau, con) + (f.classe === 'ensorceleur' && f.niveau >= 3 ? f.niveau : 0) + (f.espece === 'nain' ? f.niveau : 0)

export function nouvelleFiche(classe: Classe, niveau = 3): Fiche {
  const i = INFOS[classe]
  const mods = modsConseilles(classe, niveau)
  const pv = pvConseilles({ classe, niveau }, mods.con)
  return { id: classe, classe, nom: i.exemple, niveau, pvMax: pv, pv, ca: caConseillee(classe, niveau), mods, attaque: i.attaque, emplacements: emplacementsMax(classe, niveau) }
}

const borne = (v: unknown, min: number, max: number, defaut: number) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : defaut
}

/** Sorts connus du jeu, sans doublon, que le niveau permet de lancer. */
const sortsValides = (sorts: unknown[], classe: Classe, niveau: number): string[] =>
  [...new Set(sorts)].filter((id): id is string => typeof id === 'string' && Object.hasOwn(CARTES, id) && !!CARTES[id].srd && CARTES[id].copies > 0 && CARTES[id].emplacement <= sortMaximal(classe, niveau)).slice(0, sortsMax(classe, niveau))

/** Un identifiant connu de la table, sinon rien. */
const connu = (id: unknown, table: object): string | undefined => (typeof id === 'string' && Object.hasOwn(table, id) ? id : undefined)

/** Ramène une fiche saisie ou relue du stockage dans les bornes du jeu. */
export function normaliser(f: Partial<Fiche> & { classe: Classe }): Fiche {
  const niveau = borne(f.niveau, 1, NIVEAU_MAX, 3)
  const base = nouvelleFiche(f.classe, niveau)
  const pvMax = borne(f.pvMax, 1, BORNES.pv, base.pvMax)
  const perdus = borne(f.pvMaxPerdus, 0, pvMax, 0)
  const max = base.emplacements
  const dons = [...new Set(Array.isArray(f.dons) ? f.dons : [])].filter((x) => connu(x, DONS) && (niveau >= NIVEAU_EPIQUE || !DONS[x].epique))
  const arme = connu(f.arme, ARMES)
  const lame = connu(f.lame, LAMES)
  const magie = lame && lamePossible(lame, arme) ? lame : undefined
  const objets = objetsValides(f.objets, magie)
  const cartesPlus = [...new Set(Array.isArray(f.cartesPlus) ? f.cartesPlus : [])].filter((id) => !!connu(id, CARTES) && !CARTES[id].id.startsWith('base-') && !CARTES[id].maison && CARTES[id].copies > 0).slice(0, CARTES_PLUS_MAX)
  const cartesMaison = [...new Set(Array.isArray(f.cartesMaison) ? f.cartesMaison : [])].filter((id) => typeof id === 'string' && Object.hasOwn(CARTES, id) && CARTES[id].maison).slice(0, CARTES_MAISON_PAR_HEROS)
  const sorts = lanceur(f.classe) && Array.isArray(f.sorts) ? sortsValides(f.sorts, f.classe, niveau) : undefined
  // Le plancher ne compte ni les cartes gagnées en campagne ni les cartes maison : elles peuvent disparaître sans que la fiche soit relue.
  const { cartesRetirees, cartesPrises } = choixPaquet(f, { classe: f.classe, niveau, sorts, espece: connu(f.espece, ESPECES), historique: connu(f.historique, HISTORIQUES), dons, arme, lame: magie, objets })
  return {
    id: typeof f.id === 'string' && /^[a-z0-9-]{1,40}$/.test(f.id) ? f.id : f.classe,
    classe: f.classe,
    niveau,
    nom: (typeof f.nom === 'string' ? f.nom.trim().slice(0, 20) : '') || base.nom,
    pvMax,
    pv: borne(f.pv, 0, pvMax - perdus, pvMax - perdus),
    ...(perdus && { pvMaxPerdus: perdus }),
    ...(f.lycanthropie === true && { lycanthropie: true as const }),
    ca: borne(f.ca, BORNES.caMin, BORNES.caMax, base.ca),
    mods: Object.fromEntries(CARACS.map((c) => [c, borne(f.mods?.[c], BORNES.modMin, BORNES.modMax, base.mods[c])])) as Mods,
    attaque: CARACS.includes(f.attaque!) ? f.attaque! : base.attaque,
    emplacements: max.map((m, i) => borne(f.emplacements?.[i], 0, m, m)),
    ...(sorts && { sorts }),
    ...(connu(f.espece, ESPECES) && { espece: f.espece }),
    ...(connu(f.historique, HISTORIQUES) && { historique: f.historique }),
    ...(dons.length && { dons }),
    ...(arme && { arme }),
    ...(magie && { lame: magie }),
    ...(connu(f.armure, ARMURES) && { armure: f.armure }),
    ...(f.bouclier === true && { bouclier: true }),
    ...(objets.length && { objets }),
    ...(cartesPlus.length && { cartesPlus }),
    ...(cartesMaison.length && { cartesMaison }),
    ...(cartesRetirees.length && { cartesRetirees }),
    ...(cartesPrises.length && { cartesPrises }),
  }
}

/**
 * Cartes de classe mises de côté et cartes prises à leur place, relues avec prudence : ids connus de la liste de la classe,
 * sans doublon, 3 mises de côté au plus, jamais plus de prises que de mises de côté, jamais un paquet sous `PAQUET_PLANCHER` cartes.
 * `reste` : le reste de la fiche, déjà ramené dans les bornes.
 */
function choixPaquet(f: Partial<Fiche>, reste: Parameters<typeof paquetDe>[0]): { cartesRetirees: string[]; cartesPrises: string[] } {
  const ids = (v: unknown) => [...new Set(Array.isArray(v) ? v : [])].filter((x): x is string => typeof x === 'string')
  const retirables = new Set(cartesRetirables(reste).map((c) => c.id))
  let retirees = ids(f.cartesRetirees).filter((id) => retirables.has(id)).slice(0, PERSO_MAX)
  // Un retrait qui ferait tomber le paquet sous le plancher est écarté, en commençant par le dernier. Une carte prise le remplit déjà.
  const valides = (r: string[]) => {
    const prenables = new Set(cartesPrenables({ ...reste, cartesRetirees: r }).map((c) => c.id))
    return ids(f.cartesPrises).filter((id) => prenables.has(id)).slice(0, r.length)
  }
  while (retirees.length && tailleDuPaquet({ ...reste, cartesRetirees: retirees, cartesPrises: valides(retirees) }) < PAQUET_PLANCHER) retirees = retirees.slice(0, -1)
  return { cartesRetirees: retirees, cartesPrises: valides(retirees) }
}

/**
 * Fiche dont on vient de changer la classe ou le niveau. Ce qui suivait encore les valeurs conseillées continue de les suivre ;
 * ce que le joueur a saisi ne bouge pas.
 */
export function suivreConseils(avant: Fiche, apres: Fiche): Fiche {
  const [ancien, nouveau] = [avant, apres].map((f) => nouvelleFiche(f.classe, f.niveau))
  // Les bonus des objets, et la CA de l'armure choisie, ne comptent pas comme une retouche du joueur.
  const objets = [...new Set(apres.objets ?? [])].map((id) => OBJETS[id])
  const plus = (c: Carac) => objets.reduce((s, o) => s + (o.gain?.[c] ?? 0), 0)
  const caObjets = objets.reduce((s, o) => s + (o.ca ?? 0), 0)
  const typique = CARACS.every((c) => apres.mods[c] - plus(c) === ancien.mods[c]) && (!!apres.armure || apres.ca - caObjets === ancien.ca)
  const mods = typique ? Object.fromEntries(CARACS.map((c) => [c, nouveau.mods[c] + plus(c)])) as Mods : apres.mods
  const ca = typique && !apres.armure ? nouveau.ca + caObjets : apres.ca
  const pvSuivis = apres.pvMax === pvConseilles(avant, apres.mods.con)
  const pvMax = pvSuivis ? pvConseilles(apres, mods.con) : apres.pvMax
  return { ...apres, mods: { ...mods }, ca, pvMax, pv: apres.pv === apres.pvMax ? pvMax : Math.min(apres.pv, pvMax) }
}

/** Fin d'un combat libre : la vie drainée et la lycanthropie ne sont pas gardées, la fiche retrouve son maximum (ses PV restent ceux de la fin du combat). */
export const rendreVieDrainee = (f: Fiche): Fiche => {
  const { pvMaxPerdus: _perdus, lycanthropie: _lycanthropie, ...sans } = f
  return sans
}

/** Un repos long rend tous les PV, les PV maximum perdus (vie drainée) et guérit la lycanthropie. */
export const reposLong = (f: Fiche): Fiche => {
  const { pvMaxPerdus: _perdus, lycanthropie: _lycanthropie, ...sans } = f
  return { ...sans, pv: f.pvMax, emplacements: emplacementsMax(f.classe, f.niveau) }
}

/** La fiche compte les bonus d'un objet (CA, caractéristiques) quand elle le reçoit (`sens` 1) ou le perd (-1). L'appelant s'assure que l'objet est bien arrivé ou parti. */
export function compterObjet(f: Fiche, id: string, sens: 1 | -1): Fiche {
  const o = OBJETS[id]
  return { ...f, ca: f.ca + sens * (o.ca ?? 0), mods: Object.fromEntries(CARACS.map((c) => [c, f.mods[c] + sens * (o.gain?.[c] ?? 0)])) as Mods }
}

/** Le héros peut porter cet objet de plus : un parchemin que sa classe sait lire, pas déjà là (sauf consommable), place libre pour l'armure, le bouclier et les munitions, moins de trois objets harmonisés, moins de `OBJETS_MAX` objets. */
export function peutPrendre(f: Fiche, id: string): boolean {
  const avant = f.objets ?? []
  return parcheminLisible(f.classe, id) && objetsValides([...avant, id], f.lame).length > avant.length
}

/** La fiche avec un objet de plus et ses bonus comptés, comme quand on l'ajoute sur la fiche ; `null` si elle ne peut pas le porter. */
export function recevoirObjet(f: Fiche, id: string): Fiche | null {
  if (!peutPrendre(f, id)) return null
  const neuf = !f.objets?.includes(id)
  const avec = { ...f, objets: [...(f.objets ?? []), id] }
  return normaliser(neuf ? compterObjet(avec, id, 1) : avec)
}

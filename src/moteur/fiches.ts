import { CARTES, sortMaximal, sortsMax } from './cartes'
import type { Carac, Classe, Fiche, Mods } from './types'

export const NIVEAU_MAX = 20
export const maitrise = (niveau: number) => 2 + Math.floor((niveau - 1) / 4)
/** Bornes acceptées sur une fiche. */
export const BORNES = { pv: 999, caMin: 8, caMax: 30, modMin: -5, modMax: 10 }
export const CARACS: Carac[] = ['for', 'dex', 'con', 'int', 'sag', 'cha']
export const GROUPE_MAX = 4
export const CLASSES: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']

export const NOMS: Record<Carac, string> = { for: 'Force', dex: 'Dextérité', con: 'Constitution', int: 'Intelligence', sag: 'Sagesse', cha: 'Charisme' }
export const INFOS: Record<Classe, { nom: string; icone: string; attaque: Carac; sauvegardes: Carac[]; lanceur: boolean; rang: 'avant' | 'arriere'; ca: number; mods: Mods; exemple: string }> = {
  guerrier: { nom: 'Guerrier', icone: 'visored-helm', attaque: 'for', sauvegardes: ['for', 'con'], lanceur: false, rang: 'avant', ca: 18, mods: { for: 3, dex: 1, con: 2, int: 0, sag: 1, cha: 0 }, exemple: 'Brunehaut' },
  roublard: { nom: 'Roublard', icone: 'cowled', attaque: 'dex', sauvegardes: ['dex', 'int'], lanceur: false, rang: 'arriere', ca: 15, mods: { for: 0, dex: 3, con: 2, int: 1, sag: 1, cha: 0 }, exemple: 'Pipistrelle' },
  clerc: { nom: 'Clerc', icone: 'pope-crown', attaque: 'sag', sauvegardes: ['sag', 'cha'], lanceur: true, rang: 'avant', ca: 18, mods: { for: 2, dex: 0, con: 2, int: 0, sag: 3, cha: 1 }, exemple: 'Anselme' },
  magicien: { nom: 'Magicien', icone: 'wizard-face', attaque: 'int', sauvegardes: ['int', 'sag'], lanceur: true, rang: 'arriere', ca: 15, mods: { for: -1, dex: 2, con: 2, int: 3, sag: 1, cha: 0 }, exemple: 'Mélusine' },
}

/** Emplacements d'un lanceur à chaque niveau, à partir des sorts de niveau 1. */
const EMPLACEMENTS = [
  [2, 0], [3, 0], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
]
export const emplacementsMax = (classe: Classe, niveau: number): number[] => (INFOS[classe].lanceur ? [...EMPLACEMENTS[niveau - 1]] : [0, 0])

/** Modificateurs d'un personnage type : la caractéristique d'attaque puis la Constitution montent avec le niveau. */
function modsConseilles(classe: Classe, niveau: number): Mods {
  const { mods, attaque } = INFOS[classe]
  return { ...mods, [attaque]: mods[attaque] + Number(niveau >= 5) + Number(niveau >= 8), con: mods.con + Number(niveau >= 12) + Number(niveau >= 16) }
}

/** Classe d'armure d'un personnage type, avec un meilleur équipement à haut niveau. */
const caConseillee = (classe: Classe, niveau: number) => INFOS[classe].ca + Number(niveau >= 9) + Number(niveau >= 14) + Number(niveau >= 18)

/** PV du premier niveau puis de chaque niveau suivant, hors Constitution. */
const DES_DE_VIE: Record<Classe, [number, number]> = { guerrier: [10, 6], roublard: [8, 5], clerc: [8, 5], magicien: [6, 4] }

/** PV maximum d'une classe pour une Constitution donnée, avec les valeurs moyennes. */
export function pvSelonConstitution(classe: Classe, niveau: number, con: number): number {
  const [premier, suivant] = DES_DE_VIE[classe]
  return Math.max(1, premier + con) + (niveau - 1) * Math.max(1, suivant + con)
}

export function nouvelleFiche(classe: Classe, niveau = 3): Fiche {
  const i = INFOS[classe]
  const mods = modsConseilles(classe, niveau)
  const pv = pvSelonConstitution(classe, niveau, mods.con)
  return { id: classe, classe, nom: i.exemple, niveau, pvMax: pv, pv, ca: caConseillee(classe, niveau), mods, attaque: i.attaque, emplacements: emplacementsMax(classe, niveau) }
}

const borne = (v: unknown, min: number, max: number, defaut: number) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : defaut
}

/** Sorts connus du jeu, sans doublon, que le niveau permet de lancer. */
const sortsValides = (sorts: unknown[], niveau: number): string[] =>
  [...new Set(sorts)].filter((id): id is string => typeof id === 'string' && Object.hasOwn(CARTES, id) && !!CARTES[id].srd && CARTES[id].copies > 0 && CARTES[id].emplacement <= sortMaximal(niveau)).slice(0, sortsMax(niveau))

/** Ramène une fiche saisie ou relue du stockage dans les bornes du jeu. */
export function normaliser(f: Partial<Fiche> & { classe: Classe }): Fiche {
  const niveau = borne(f.niveau, 1, NIVEAU_MAX, 3)
  const base = nouvelleFiche(f.classe, niveau)
  const pvMax = borne(f.pvMax, 1, BORNES.pv, base.pvMax)
  const max = base.emplacements
  return {
    id: typeof f.id === 'string' && /^[a-z0-9-]{1,40}$/.test(f.id) ? f.id : f.classe,
    classe: f.classe,
    niveau,
    nom: (typeof f.nom === 'string' ? f.nom.trim().slice(0, 20) : '') || base.nom,
    pvMax,
    pv: borne(f.pv, 0, pvMax, pvMax),
    ca: borne(f.ca, BORNES.caMin, BORNES.caMax, base.ca),
    mods: Object.fromEntries(CARACS.map((c) => [c, borne(f.mods?.[c], BORNES.modMin, BORNES.modMax, base.mods[c])])) as Mods,
    attaque: CARACS.includes(f.attaque!) ? f.attaque! : base.attaque,
    emplacements: max.map((m, i) => borne(f.emplacements?.[i], 0, m, m)),
    ...(INFOS[f.classe].lanceur && Array.isArray(f.sorts) && { sorts: sortsValides(f.sorts, niveau) }),
  }
}

/**
 * Fiche dont on vient de changer la classe ou le niveau. Ce qui suivait encore les valeurs conseillées continue de les suivre ;
 * ce que le joueur a saisi ne bouge pas.
 */
export function suivreConseils(avant: Fiche, apres: Fiche): Fiche {
  const [ancien, nouveau] = [avant, apres].map((f) => nouvelleFiche(f.classe, f.niveau))
  const typique = CARACS.every((c) => apres.mods[c] === ancien.mods[c]) && apres.ca === ancien.ca
  const { mods, ca } = typique ? nouveau : apres
  const pvSuivis = apres.pvMax === pvSelonConstitution(avant.classe, avant.niveau, apres.mods.con)
  const pvMax = pvSuivis ? pvSelonConstitution(apres.classe, apres.niveau, mods.con) : apres.pvMax
  return { ...apres, mods: { ...mods }, ca, pvMax, pv: apres.pv === apres.pvMax ? pvMax : Math.min(apres.pv, pvMax) }
}

export const reposLong = (f: Fiche): Fiche => ({ ...f, pv: f.pvMax, emplacements: emplacementsMax(f.classe, f.niveau) })

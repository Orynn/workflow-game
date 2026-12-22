import type { Carac, Classe, Mods } from './types'

export const CLASSES: Classe[] = ['barbare', 'barde', 'clerc', 'druide', 'ensorceleur', 'guerrier', 'magicien', 'moine', 'occultiste', 'paladin', 'rodeur', 'roublard']
/** Classes des personnages proposés au premier lancement. */
export const CLASSES_DEPART: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']

export interface InfosClasse {
  nom: string
  icone: string
  /** Caractéristique des attaques, et des sorts si `magie` est absent. */
  attaque: Carac
  /** Caractéristique des sorts et du DD, quand ce n'est pas celle des attaques. */
  magie?: Carac
  sauvegardes: Carac[]
  /** Rythme des emplacements de sorts du SRD. Absent : pas de sorts. */
  progression?: 'complet' | 'demi' | 'pacte'
  /** Se bat avec une arme de Force ou de Dextérité. */
  armes?: boolean
  /** Attaque deux fois par action dès le niveau 5. */
  double?: boolean
  rang: 'avant' | 'arriere'
  /** PV du premier niveau puis de chaque niveau suivant, hors Constitution. */
  vie: [number, number]
  ca: number
  mods: Mods
  exemple: string
  /** Sous-classe du SRD, suivie d'office à partir du niveau 3, et ses sorts toujours accessibles. */
  sousClasse: { nom: string; srd: string; sorts: string[] }
}

const mods = (v: Record<Carac, number>): Mods => v

export const INFOS: Record<Classe, InfosClasse> = {
  barbare: {
    nom: 'Barbare', icone: 'barbarian', attaque: 'for', sauvegardes: ['for', 'con'], armes: true, double: true, rang: 'avant', vie: [12, 7], ca: 16, mods: mods({ for: 3, dex: 2, con: 3, int: -1, sag: 1, cha: 0 }), exemple: 'Hrodgar',
    sousClasse: { nom: 'Voie du berserker', srd: 'Path of the Berserker', sorts: [] },
  },
  barde: {
    nom: 'Barde', icone: 'lyre', attaque: 'cha', sauvegardes: ['dex', 'cha'], progression: 'complet', rang: 'arriere', vie: [8, 5], ca: 15, mods: mods({ for: 0, dex: 2, con: 2, int: 0, sag: 1, cha: 3 }), exemple: 'Isaure',
    sousClasse: { nom: 'Collège du savoir', srd: 'College of Lore', sorts: [] },
  },
  clerc: {
    nom: 'Clerc', icone: 'pope-crown', attaque: 'sag', sauvegardes: ['sag', 'cha'], progression: 'complet', rang: 'avant', vie: [8, 5], ca: 18, mods: mods({ for: 2, dex: 0, con: 2, int: 0, sag: 3, cha: 1 }), exemple: 'Anselme',
    sousClasse: { nom: 'Domaine de la vie', srd: 'Life Domain', sorts: ['Aid', 'Bless', 'Cure Wounds', 'Lesser Restoration', 'Mass Healing Word', 'Revivify', 'Aura of Life', 'Death Ward', 'Greater Restoration', 'Mass Cure Wounds'] },
  },
  druide: {
    nom: 'Druide', icone: 'deer-head', attaque: 'sag', sauvegardes: ['int', 'sag'], progression: 'complet', rang: 'arriere', vie: [8, 5], ca: 16, mods: mods({ for: 0, dex: 1, con: 2, int: 1, sag: 3, cha: 0 }), exemple: 'Aubépine',
    sousClasse: {
      nom: 'Cercle de la terre', srd: 'Circle of the Land',
      sorts: ['Blur', 'Burning Hands', 'Fire Bolt', 'Fireball', 'Blight', 'Wall of Stone', 'Fog Cloud', 'Hold Person', 'Ray of Frost', 'Sleet Storm', 'Ice Storm', 'Cone of Cold', 'Misty Step', 'Shocking Grasp', 'Sleep', 'Lightning Bolt', 'Freedom of Movement', 'Acid Splash', 'Ray of Sickness', 'Web', 'Stinking Cloud', 'Polymorph', 'Insect Plague'],
    },
  },
  ensorceleur: {
    nom: 'Ensorceleur', icone: 'dragon-head', attaque: 'cha', sauvegardes: ['con', 'cha'], progression: 'complet', rang: 'arriere', vie: [6, 4], ca: 15, mods: mods({ for: -1, dex: 2, con: 2, int: 0, sag: 1, cha: 3 }), exemple: 'Séraphin',
    sousClasse: { nom: 'Sorcellerie draconique', srd: 'Draconic Sorcery', sorts: ['Chromatic Orb', 'Command', 'Dragon\'s Breath', 'Fear', 'Fly', 'Charm Monster', 'Summon Dragon'] },
  },
  guerrier: {
    nom: 'Guerrier', icone: 'visored-helm', attaque: 'for', sauvegardes: ['for', 'con'], armes: true, rang: 'avant', vie: [10, 6], ca: 18, mods: mods({ for: 3, dex: 1, con: 2, int: 0, sag: 1, cha: 0 }), exemple: 'Brunehaut',
    sousClasse: { nom: 'Champion', srd: 'Champion', sorts: [] },
  },
  magicien: {
    nom: 'Magicien', icone: 'wizard-face', attaque: 'int', sauvegardes: ['int', 'sag'], progression: 'complet', rang: 'arriere', vie: [6, 4], ca: 15, mods: mods({ for: -1, dex: 2, con: 2, int: 3, sag: 1, cha: 0 }), exemple: 'Mélusine',
    sousClasse: { nom: 'Évocateur', srd: 'Evoker', sorts: [] },
  },
  moine: {
    nom: 'Moine', icone: 'monk-face', attaque: 'dex', magie: 'sag', sauvegardes: ['for', 'dex'], armes: true, double: true, rang: 'avant', vie: [8, 5], ca: 16, mods: mods({ for: 1, dex: 3, con: 2, int: 0, sag: 2, cha: 0 }), exemple: 'Colomban',
    sousClasse: { nom: 'Combattant de la main ouverte', srd: 'Warrior of the Open Hand', sorts: [] },
  },
  occultiste: {
    nom: 'Occultiste', icone: 'warlock-eye', attaque: 'cha', sauvegardes: ['sag', 'cha'], progression: 'pacte', rang: 'arriere', vie: [8, 5], ca: 15, mods: mods({ for: 0, dex: 2, con: 2, int: 0, sag: 1, cha: 3 }), exemple: 'Morgane',
    sousClasse: { nom: 'Protecteur fiélon', srd: 'Fiend Patron', sorts: ['Burning Hands', 'Command', 'Scorching Ray', 'Suggestion', 'Fireball', 'Stinking Cloud', 'Fire Shield', 'Wall of Fire', 'Insect Plague'] },
  },
  paladin: {
    nom: 'Paladin', icone: 'winged-shield', attaque: 'for', magie: 'cha', sauvegardes: ['sag', 'cha'], progression: 'demi', armes: true, double: true, rang: 'avant', vie: [10, 6], ca: 18, mods: mods({ for: 3, dex: 0, con: 2, int: 0, sag: 0, cha: 2 }), exemple: 'Aliénor',
    sousClasse: { nom: 'Serment de dévotion', srd: 'Oath of Devotion', sorts: ['Protection from Evil and Good', 'Shield of Faith', 'Aid', 'Beacon of Hope', 'Freedom of Movement', 'Guardian of Faith', 'Flame Strike'] },
  },
  rodeur: {
    nom: 'Rôdeur', icone: 'bowman', attaque: 'dex', magie: 'sag', sauvegardes: ['for', 'dex'], progression: 'demi', armes: true, double: true, rang: 'arriere', vie: [10, 6], ca: 16, mods: mods({ for: 1, dex: 3, con: 2, int: 0, sag: 2, cha: 0 }), exemple: 'Gauvain',
    sousClasse: { nom: 'Chasseur', srd: 'Hunter', sorts: [] },
  },
  roublard: {
    nom: 'Roublard', icone: 'cowled', attaque: 'dex', sauvegardes: ['dex', 'int'], armes: true, rang: 'arriere', vie: [8, 5], ca: 15, mods: mods({ for: 0, dex: 3, con: 2, int: 1, sag: 1, cha: 0 }), exemple: 'Pipistrelle',
    sousClasse: { nom: 'Voleur', srd: 'Thief', sorts: [] },
  },
}

/** Classes qui connaissent les bottes d'armes. */
export const CLASSES_BOTTES: Classe[] = ['barbare', 'guerrier', 'paladin', 'rodeur', 'roublard']

export const lanceur = (classe: Classe) => !!INFOS[classe].progression

/** Emplacements d'un lanceur complet à chaque niveau, à partir des sorts de niveau 1. */
const EMPLACEMENTS = [
  [2, 0], [3, 0], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
]

/** Niveau de l'emplacement de pacte, le même pour tous. */
const niveauPacte = (niveau: number) => Math.min(5, Math.ceil(niveau / 2))

export function emplacementsMax(classe: Classe, niveau: number): number[] {
  const { progression } = INFOS[classe]
  if (progression === 'complet') return [...EMPLACEMENTS[niveau - 1]]
  if (progression === 'demi') return [...EMPLACEMENTS[Math.ceil(niveau / 2) - 1]]
  if (progression !== 'pacte') return [0, 0]
  // Les arcanes mystiques, un sort par niveau de 6 à 9, suivent les emplacements de pacte.
  const nombre = 1 + Number(niveau >= 2) + Number(niveau >= 11) + Number(niveau >= 17)
  const pacte = Array.from({ length: Math.max(2, niveauPacte(niveau)) }, (_, i) => (i + 1 === niveauPacte(niveau) ? nombre : 0))
  return [...pacte, ...[11, 13, 15, 17].filter((n) => niveau >= n).map(() => 1)]
}

/** Plus haut niveau de sort qu'une classe peut lancer. */
export function sortMaximal(classe: Classe, niveau: number): number {
  const { progression } = INFOS[classe]
  return !progression ? 0 : progression === 'demi' ? Math.min(5, Math.ceil(niveau / 4)) : Math.min(9, Math.ceil(niveau / 2))
}

const PREPARES = {
  complet: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  magicien: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25],
  ensorceleur: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  demi: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
  pacte: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
}
/** Sorts au choix dans le paquet : la table du SRD, plus 4 pour les sorts mineurs et ceux de la sous-classe. */
export function sortsMax(classe: Classe, niveau: number): number {
  const { progression } = INFOS[classe]
  return progression ? (classe === 'magicien' || classe === 'ensorceleur' ? PREPARES[classe] : PREPARES[progression])[niveau - 1] + 4 : 0
}

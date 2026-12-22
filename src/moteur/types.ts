export type Carac = 'for' | 'dex' | 'con' | 'int' | 'sag' | 'cha'
export type Classe = 'guerrier' | 'roublard' | 'clerc' | 'magicien'
export type Rang = 'avant' | 'arriere'
export type TypeCarte = 'action' | 'bonus' | 'reaction' | 'libre'
export type TypeDegats = 'arme' | 'contondant' | 'feu' | 'froid' | 'force' | 'radiant' | 'acide' | 'poison' | 'tonnerre'
export type Mods = Record<Carac, number>

export type Etat =
  | 'gene' // désavantage à sa prochaine attaque
  | 'vise' // la prochaine attaque contre lui a l'avantage
  | 'aTerre'
  | 'empoisonne'
  | 'entrave'
  | 'endormi'
  | 'effraye'
  | 'esquive'
  | 'avantage' // avantage à sa prochaine attaque
  | 'bouclier' // +5 CA
  | 'beni' // +2 attaques et sauvegardes
  | 'foi' // +2 CA

export interface EtatActif {
  /** Dernière manche où l'état s'applique ; null : jusqu'à consommation ou fin de concentration. */
  jusqua: number | null
  /** Héros dont la concentration maintient l'état. */
  source?: string
  /** Sauvegarde retentée à la fin de chaque tour du porteur. */
  sauvegarde?: { carac: Carac; dd: number }
}

export interface Effet {
  etat: Etat
  /** Nombre de manches après la manche en cours ; null : jusqu'à consommation ou fin de concentration. */
  duree: number | null
  /** Sauvegarde qui évite l'effet. */
  sauvegarde?: Carac
  /** La sauvegarde est retentée à chaque tour. */
  repete?: Carac
}

export interface Attaque {
  nombre: number
  des: number
  /** Ajoute le modificateur aux dégâts. */
  mod: boolean
  genre: 'arme' | 'sort'
  degats: TypeDegats
  surTouche?: Effet[]
  /** Dégâts « dés » infligés à un deuxième ennemi du même rang en cas de touche. */
  enchaine?: number
}

export interface Carte {
  id: string
  nom: string
  classe: Classe
  type: TypeCarte
  /** Niveau de personnage requis. */
  niveau: number
  /** Niveau d'emplacement de sort dépensé. */
  emplacement: 0 | 1 | 2
  copies: number
  icone: string
  texte: string
  cible: 'ennemi' | 'allie' | 'soi' | 'aucune'
  portee?: 'melee' | 'distance' | 'souple'
  /** Touche aussi deux voisins du même rang. */
  zone?: boolean
  /** Retirée du combat après usage. */
  unique?: boolean
  concentration?: boolean
  attaque?: Attaque
  sauvegarde?: { carac: Carac; des: number; degats: TypeDegats; moitie: boolean; effets?: Effet[]; seulement?: 'mort-vivant' }
  auto?: { des: number; degats: TypeDegats }
  soin?: { des: number; plus: 'mod' | 'niveau' }
  effets?: Effet[]
  reaction?: { pour: 'soi' | 'allie'; ca?: number; reduction?: number; plus?: Carac | 'maitrise'; persiste?: boolean }
  special?: 'fougue' | 'recharge' | 'foulee' | 'defi' | 'visee' | 'cacher' | 'benediction' | 'arme-spirituelle'
}

export interface Fiche {
  id: string
  classe: Classe
  nom: string
  niveau: number
  pvMax: number
  pv: number
  ca: number
  mods: Mods
  /** Caractéristique des attaques, des sorts et du DD. */
  attaque: Carac
  /** Emplacements restants de niveau 1 et 2. */
  emplacements: [number, number]
}

export interface Combattant {
  id: string
  nom: string
  pv: number
  pvMax: number
  ca: number
  rang: Rang
  etats: Partial<Record<Etat, EtatActif>>
}

export interface CarteEnJeu { uid: string; carte: string }

export interface Heros extends Combattant {
  camp: 'heros'
  classe: Classe
  niveau: number
  mods: Mods
  attaque: Carac
  emplacements: [number, number]
  main: CarteEnJeu[]
  pioche: CarteEnJeu[]
  defausse: CarteEnJeu[]
  action: boolean
  bonus: boolean
  reaction: boolean
  mouvement: boolean
  /** Attaque sournoise déjà infligée cette manche. */
  sournoise: boolean
  concentration: string | null
  succes: number
  echecs: number
  mort: boolean
}

export interface AttaqueMonstre {
  nom: string
  icone: string
  type: 'melee' | 'distance' | 'souffle'
  nombre: number
  bonus: number
  des: number
  plus: number
  /** Dégâts ajoutés quand l'attaque a l'avantage. */
  siAvantage?: number
  surTouche?: { etat: Etat; duree: number | null; sauvegarde?: { carac: Carac; dd: number } }
  /** Pour un souffle : sauvegarde de chaque héros du rang. */
  sauvegarde?: { carac: Carac; dd: number }
  /** Chance d'être disponible à chaque manche une fois utilisée. */
  recharge?: number
  poids: number
}

export interface ProfilMonstre {
  id: string
  nom: string
  icone: string
  ca: number
  pv: number
  xp: number
  sauvegardes: Mods
  rang: Rang
  type: 'fee' | 'mort-vivant' | 'bete' | 'geant' | 'dragon'
  immunites: TypeDegats[]
  vulnerabilites: TypeDegats[]
  immunitesEtats: Etat[]
  trait?: 'meute' | 'robuste'
  description: string
  attaques: AttaqueMonstre[]
}

export interface Monstre extends Combattant {
  camp: 'monstres'
  profil: string
  intention: { attaque: number; cible: string } | null
  epuisees: number[]
  opportunite: boolean
}

export type Resultat = 'critique' | 'touche' | 'effleure' | 'rate'

export interface Evenement {
  genre: 'attaque' | 'sauvegarde' | 'soin' | 'degats' | 'etat' | 'info' | 'manche' | 'chute' | 'fin'
  texte: string
  auteur?: string
  cible?: string
  destin?: { tirees: number[]; gardee: number; bonus: number; total: number; contre: number; camp: 'heros' | 'monstres' }
  resultat?: Resultat | 'reussie' | 'manquee'
  montant?: number
  /** PV de chacun juste après l'événement, pour rejouer la scène. */
  pvs: Record<string, number>
}

/** Un coup de monstre à résoudre. */
export interface Coup { monstre: string; attaque: number; cible: string; premier: boolean; dernier: boolean; opportunite: boolean }

/** Un coup qui porte, en attente d'une réaction. */
export interface Attente {
  coup: Coup
  cible: string
  naturel: number
  total: number
  avantage: boolean
  resultat: Resultat
  degats: number
  options: { heros: string; uid: string }[]
}

export interface Partie {
  graine: number
  manche: number
  phase: 'heros' | 'reaction' | 'victoire' | 'defaite'
  heros: Heros[]
  monstres: Monstre[]
  destin: { heros: number[]; monstres: number[] }
  file: Coup[]
  attente: Attente | null
  journal: Evenement[]
}

export type Action =
  | { type: 'carte'; heros: string; uid: string; cible?: string; effort?: string[] }
  | { type: 'base'; heros: string; cible: string; effort?: string[] }
  | { type: 'esquive'; heros: string }
  | { type: 'rang'; heros: string }
  | { type: 'reagir'; heros: string; uid: string; auto?: boolean }
  | { type: 'laisser' }
  | { type: 'fin' }

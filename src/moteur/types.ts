import type { Terrain } from './terrain'

export type Carac = 'for' | 'dex' | 'con' | 'int' | 'sag' | 'cha'
export type Classe = 'barbare' | 'barde' | 'clerc' | 'druide' | 'ensorceleur' | 'guerrier' | 'magicien' | 'moine' | 'occultiste' | 'paladin' | 'rodeur' | 'roublard'
export type Rang = 'avant' | 'arriere'
export type TypeCarte = 'action' | 'bonus' | 'reaction' | 'libre'
export type TypeDegats = 'arme' | 'contondant' | 'feu' | 'froid' | 'force' | 'radiant' | 'acide' | 'poison' | 'tonnerre' | 'foudre' | 'necrotique' | 'psychique' | 'elementaire'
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
  | 'fascine' // n'agit pas, jusqu'à être blessé
  | 'paralyse' // n'agit pas, coups critiques en mêlée
  | 'aveugle'
  | 'invisible'
  | 'aura' // avantage aux sauvegardes, désavantage aux attaques subies
  | 'chance' // 20 garanti à sa prochaine attaque
  // États donnés par les cartes de classe
  | 'rage' // moitié des dégâts de mêlée et de tir, dégâts d'arme en plus
  | 'temeraire' // avantage à ses attaques d'arme, et à celles contre lui
  | 'inspire' // « valeur » ajoutée à sa prochaine attaque ou sauvegarde
  | 'sacree' // « valeur » ajoutée à ses attaques d'arme
  | 'abri' // +2 CA
  | 'innee' // avantage aux attaques de sort, DD +1
  | 'intensifie' // DD de son prochain sort à sauvegarde +4
  | 'surcharge' // dégâts presque maximaux à son prochain sort de niveau 1 à 5
  // États donnés par les sorts aux ennemis
  | 'tenu' // aucune attaque d'opportunité
  | 'interdit' // perd son tour
  | 'etourdi' // n'agit pas, attaques contre lui avec avantage
  | 'banni' // hors du combat
  | 'domine' // frappe son propre camp
  | 'confus' // agit au hasard
  | 'souleve' // aucune attaque de mêlée
  | 'ralenti' // une seule attaque, -2 CA et sauvegardes
  | 'maudit' // -2 attaques et sauvegardes
  | 'affaibli' // dégâts réduits de « valeur »
  | 'illumine' // attaques contre lui avec avantage
  | 'marque' // « valeur » de plus à chaque touche de l'auteur
  | 'amorce' // une conclusion d'un autre héros, du même `combo`, profite de la cible
  | 'ronge' // « valeur » de dégâts à chaque manche (sur un héros : `durables`)
  | 'sansSoin' // aucun soin : un soin ne rend rien
  // États donnés par les monstres qui tiennent un héros
  | 'etreint' // agrippé par un monstre : entravé, jusqu'à ce qu'il se libère ou que le monstre lâche
  | 'avale' // avalé par un monstre : entravé, à l'abri des autres coups, jusqu'à ce qu'il soit recraché ou que le monstre tombe
  // États donnés par les monstres qui rongent le matériel d'un héros, jusqu'à la fin du combat (la fiche ne change pas)
  | 'armureRongee' // CA réduite de « valeur », sans passer sous 10
  | 'armeRongee' // « valeur » de moins pour toucher avec une arme non magique
  | 'possede' // possédé par un fantôme (`monstre`) : entravé, son corps frappe un autre héros au tour du fantôme ; `valeur` : manche où la possession a commencé
  // États donnés par les sorts aux héros
  | 'arme' // « valeur » de plus à chaque touche d'arme
  | 'armeMagique' // « valeur » de plus pour toucher et aux dégâts d'arme
  | 'essaim' // « valeur » de plus à chaque attaque qui touche, arme ou sort
  | 'chatiment' // « valeur » de plus à la prochaine touche d'arme
  | 'armure' // CA d'au moins « valeur »
  | 'hate' // +2 CA, une attaque d'arme de plus
  | 'vol' // hors de portée de la mêlée tant qu'un autre héros ne l'est pas
  | 'mirage' // « valeur » images qui prennent chacune un coup
  | 'sanctuaire' // n'est pas pris pour cible
  | 'epines' // « valeur » de dégâts à qui le touche en mêlée
  | 'peau' // dégâts des coups réduits de « valeur »
  | 'resistance' // moitié des dégâts de mêlée et de tir
  | 'isole' // moitié des dégâts des souffles
  | 'lien' // moitié des dégâts, l'auteur subit l'autre
  | 'sursis' // reste à 1 PV la première fois qu'il tomberait
  | 'heroisme' // PV temporaires à chaque manche
  | 'auraVie' // relève les héros à 0 PV à chaque manche
  | 'espoir' // soins plus forts, avantage aux sauvegardes
  | 'rempart' // désavantage des attaques d'êtres surnaturels
  | 'geant' // dégâts et effets à la prochaine touche (goliath)
  | 'enduit' // dégâts et effets à la prochaine touche d'arme (poison, charge d'un bâton)
  | 'antidote' // avantage contre l'empoisonnement
  | 'libre' // ne peut être ni entravé ni paralysé
  // Contre la magie
  | 'silence' // ne lance aucun sort
  | 'globe' // les sorts de niveau 1 à 5 ne l'atteignent pas
  | 'antimagie' // aucun sort ne l'atteint, et il n'en lance pas
  | 'esprit' // ni charme ni dégâts psychiques

/** Une paire de cartes : un héros amorce, un autre conclut. */
export type Combo = 'faille' | 'brasier' | 'sacre' | 'desequilibre' | 'resonance' | 'spores'

export interface EtatActif {
  /** Dernière manche où l'état s'applique ; null : jusqu'à consommation ou fin de concentration. */
  jusqua: number | null
  /** Héros dont la concentration maintient l'état. */
  source?: string
  /** Sauvegarde retentée à la fin de chaque tour du porteur. */
  sauvegarde?: { carac: Carac; dd: number; magie: boolean }
  valeur?: number
  degats?: TypeDegats
  /** Héros qui a posé l'état, quand il ne dépend pas de sa concentration. */
  auteur?: string
  /** Disparaît quand le porteur attaque ou lance un sort. */
  fragile?: boolean
  /** Effets posés quand l'état se déclenche. */
  suite?: Effet[]
  epreuve?: Effet['epreuve']
  /** Combo d'une amorce. */
  combo?: Combo
  /** Amorce relayée : identifiant du héros qui a relayé. */
  relais?: string
  /** Monstre qui tient le héros (`etreint`, `avale`), ou dont viennent les dégâts qui durent (`ronge`). */
  monstre?: string
  /** Soins bloqués : état dont ils dépendent. Quand un sort ou une potion l'enlève, les soins reviennent. */
  lie?: Etat
  /** Dégâts à chaque manche. Sans `degats`, ce sont des PV perdus : aucune résistance n'y change rien. */
  durables?: { des: number; degats?: TypeDegats }[]
  /** `fin` : après les coups du monstre ; sinon au début de la manche. */
  quand?: 'fin'
  /** Un seul passage de dégâts, puis le monstre lâche le héros. */
  unTour?: true
  /** DD pour se libérer ; 0 : une action suffit. */
  libere?: number
  /** Agrippé seulement (le SRD ne dit pas « entravé ») : le héros est tenu, mais pas entravé. */
  agrippe?: true
  /** Le jet pour se libérer se fait avec désavantage (colle de la mimique). */
  desavantage?: true
  /** Un soin met fin aux dégâts. */
  finSoin?: true
  /** Avalé : le monstre recrache sa proie s'il perd `seuil` PV ou plus en un tour à cause d'elle, sauf sauvegarde de Constitution. */
  recrache?: { seuil: number; dd: number }
}

export interface Effet {
  etat: Etat
  /** Nombre de manches après la manche en cours ; null : jusqu'à consommation ou fin de concentration. */
  duree: number | null
  /** Sauvegarde qui évite l'effet. */
  sauvegarde?: Carac
  /** La sauvegarde est retentée à chaque tour. */
  repete?: Carac
  /** Puissance de l'état : un nombre, le modificateur du lanceur, ou l'armure du mage. */
  valeur?: number | 'mod' | 'armure' | 'inspiration'
  /** Puissance selon le niveau d'emplacement, à partir de celui du sort. */
  paliers?: number[]
  /** Dégâts gagnés par niveau d'emplacement au-dessus de celui du sort. */
  parNiveau?: number
  degats?: TypeDegats
  fragile?: boolean
  suite?: Effet[]
  /** Sauvegarde qui réduit ou évite ce qui se déclenche (arme enduite). */
  epreuve?: { carac: Carac; dd: number; moitie: boolean }
  /** L'immunité à cet autre état protège aussi. */
  comme?: Etat
  /** Combo d'une amorce. */
  combo?: Combo
}

/** Type de coup d'une arme ou d'une attaque : une étiquette en plus du type de dégâts, qui ne le remplace pas. */
export type TypeCoup = 'tranchant' | 'perforant' | 'contondant'

export interface Attaque {
  nombre: number
  des: number
  /** Ajoute le modificateur aux dégâts. */
  mod: boolean
  genre: 'arme' | 'sort'
  degats: TypeDegats
  /** Type de coup. Absent : celui de l'arme tenue pour une attaque « avec l'arme », sinon aucun. */
  coup?: TypeCoup
  surTouche?: Effet[]
  /** Dégâts « dés » infligés à un deuxième ennemi du même rang en cas de touche. */
  enchaine?: number
  /** Une attaque ratée fait quand même la moitié des dégâts. */
  demi?: boolean
  /** Part des dégâts rendue en PV au lanceur. */
  draine?: number
}

export interface Carte {
  id: string
  /** Créée par le joueur (carte maison) : gardée dans le navigateur, absente du SRD, de la campagne et du lecteur. */
  maison?: true
  nom: string
  /** Classe des cartes qui ne sont pas des sorts. */
  classe?: Classe
  /** Nom anglais du sort dans le SRD. */
  srd?: string
  /** Sort donné par une espèce ou un don : son nom dans le SRD. */
  inne?: string
  /** Caractéristique du DD et des attaques, si ce n'est pas celle de la classe. `mentale` : la meilleure de l'Intelligence, de la Sagesse et du Charisme. `agile` : la meilleure de la Force et de la Dextérité. */
  carac?: Carac | 'mentale' | 'agile'
  /** DD et bonus d'attaque propres à un objet magique. */
  dd?: number
  toucher?: number
  /** Consommable de la fiche que la carte dépense. */
  objet?: string
  /** Énergies dont les dégâts sont divisés par deux jusqu'à la fin du combat. */
  resiste?: TypeDegats[]
  /** Modificateur de Force au moins égal à cette valeur jusqu'à la fin du combat. */
  force?: number
  /** Effets que le lanceur reçoit en plus de ceux de la carte. */
  effetSoi?: Effet[]
  /** Créature appelée par un objet : une seule à la fois. */
  appel?: boolean
  /** Ne vise qu'un ennemi qui ne peut pas agir. */
  siHorsJeu?: boolean
  /** Effet du sort nettement simplifié. */
  simplifie?: boolean
  type: TypeCarte
  /** Niveau de personnage requis. */
  niveau: number
  /** Dernier niveau où la carte est dans le paquet : une meilleure la remplace ensuite. */
  fin?: number
  /** Niveau d'emplacement de sort dépensé. */
  emplacement: number
  /** Gain par niveau d'emplacement au-dessus de celui du sort. */
  surclasse?: { des?: number; nombre?: number; cibles?: number }
  /** Carte de conclusion : dés en plus si la cible porte l'amorce de l'un de ces combos, posée par un autre héros. */
  conclusion?: { combo: Combo | Combo[]; des: number }
  /** Carte de relais : si elle touche l'amorce de ce combo posée par un autre héros, l'amorce est relayée (la conclusion d'un troisième héros vaut le double). */
  relais?: { combo: Combo }
  /** Conclusion de soutien : carte de soin ou de PV temporaires, sans attaque. La part en dés de `conclusion.des` s'y ajoute si un autre héros a laissé l'amorce du combo sur un ennemi. */
  soutien?: true
  /** La part de dés double au niveau 5, triple au niveau 11, quadruple au niveau 17. */
  croissance?: boolean
  /** Avec `croissance` : ce sont les attaques qui se multiplient, pas les dés. */
  rayons?: boolean
  /** Dés d'arts martiaux du moine : écrits en d6, ils grandissent avec le niveau. */
  arts?: boolean
  /** Dés de la sauvegarde et du soin à partir d'un niveau de personnage. */
  paliersDes?: Record<number, number>
  copies: number
  /** Nombre de copies à partir d'un niveau. */
  renfort?: { niveau: number; copies: number }
  icone: string
  texte: string
  cible: 'ennemi' | 'allie' | 'soi' | 'aucune'
  portee?: 'melee' | 'distance' | 'souple'
  /** Voisins du même rang, tout le rang, ou tous les ennemis. */
  zone?: 'voisins' | 'rang' | 'tous'
  /** Nombre maximal de cibles de la zone. */
  cibles?: number
  /** Retirée du combat après usage. */
  unique?: boolean
  concentration?: boolean
  attaque?: Attaque
  sauvegarde?: { carac: Carac; des: number; degats: TypeDegats; moitie: boolean; effets?: Effet[] }
  /** Types de créatures visées. */
  seulement?: TypeMonstre[]
  /** Types de créatures que la carte ne peut pas viser. */
  sauf?: TypeMonstre[]
  /** Plus haut niveau d'emplacement que la carte peut rendre, 5 si absent. */
  plafond?: number
  /** Effets posés sur les ennemis visés, sans sauvegarde. */
  impose?: Effet[]
  /** Au-dessus de ce nombre de PV, l'ennemi ne craint rien. */
  seuil?: number
  /** Recommence seul au début de chaque manche, contre l'ennemi le plus blessé. */
  repete?: boolean
  /** Reste en main tant que dure la concentration, et se rejoue sans emplacement avec cette ressource. */
  maintien?: 'action' | 'bonus'
  auto?: { des: number; degats: TypeDegats; plus?: 'mod+maitrise' }
  /** `partage` : une réserve répartie entre les héros sous la moitié de leurs PV. `plusBlesse` : va seul au héros le plus entamé. */
  soin?: { des: number; plus: 'mod' | 'niveau' | 'imposition' | 'reserve' | 'maitrise' | 'rien'; tous?: boolean; max?: boolean; temporaire?: boolean; partage?: boolean; plusBlesse?: boolean }
  /** PV que le lanceur regagne quand ce sort soigne un autre héros. Calculé au moment de jouer. */
  retour?: number
  /** États retirés à la cible. */
  purge?: Etat[]
  effets?: Effet[]
  /** Les effets vont à tous les héros debout. */
  effetsTous?: boolean
  reaction?: { pour: 'soi' | 'allie' | 'tous'; ca?: number | 'inspiration'; reduction?: number; plus?: Carac | 'maitrise' | 'deviation'; persiste?: boolean; moitie?: boolean; /** Seulement contre un tir. */ contre?: 'distance'; /** Fait échouer un sort ennemi : sauvegarde du monstre, ou d'office jusqu'à ce niveau si le sort ne vise que le héros. */ contresort?: 'sauvegarde' | number; riposte?: 'arme' | { carac?: Carac; des: number; degats: TypeDegats } }
  special?: 'pas-brumeux' | 'ranimer' | 'stabiliser' | 'arret-temps' | 'fougue' | 'recharge' | 'foulee' | 'defi' | 'visee' | 'cacher' | 'benediction' | 'aura' | 'mot-mortel' | 'chance'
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
  /** Caractéristique des attaques, et des sorts pour les classes qui n'en ont pas une autre. */
  attaque: Carac
  /** Emplacements restants, à partir du niveau 1. */
  emplacements: number[]
  /** Sorts choisis, par leur identifiant de carte. Absent : ceux que le jeu conseille. */
  sorts?: string[]
  /** Espèce, historique et dons, par leur identifiant dans `origines.ts`. */
  espece?: string
  historique?: string
  dons?: string[]
  /** Arme et armure portées, par leur identifiant dans `armes.ts`. */
  arme?: string
  /** Magie de l'arme. */
  lame?: string
  armure?: string
  bouclier?: boolean
  /** Objets, par leur identifiant dans `objets.ts`. Un consommable y est autant de fois qu'il y a d'exemplaires. */
  objets?: string[]
  /** Cartes gagnées pendant une campagne, par leur identifiant de carte. Elles disparaissent à la fin de la campagne. */
  cartesPlus?: string[]
  /** Cartes maison cochées sur la fiche (4 au plus), par identifiant de carte. Une copie de chacune entre dans le paquet. */
  cartesMaison?: string[]
  /** Cartes de classe mises de côté (3 au plus), par identifiant : elles sortent du paquet avec toutes leurs copies. */
  cartesRetirees?: string[]
  /** Cartes de la même classe, à venir, prises à leur place (au plus autant que de cartes mises de côté). Une copie de chacune. */
  cartesPrises?: string[]
  /** PV maximum perdus à cause d'un monstre (vie drainée) : `pvMax` reste le maximum de la fiche, le héros joue avec `pvMax - pvMaxPerdus`. Un repos long les rend. */
  pvMaxPerdus?: number
  /** Maudit par la lycanthropie d'un monstre : le héros commence chaque combat maudit (−2 aux attaques et sauvegardes) jusqu'à un repos long. Un combat libre ne la garde pas. */
  lycanthropie?: true
}

/** Effets permanents des objets portés, additionnés une fois au début du combat. */
export interface Equipement {
  lame?: string
  sauvegardes: number
  sort: number
  dd: number
  tirToucher: number
  tirDegats: number
  resistances: TypeDegats[]
  immunise: TypeDegats[]
  insensible: Etat[]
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
  /** Espèce et dons qui ont un effet permanent. */
  traits: string[]
  /** Dégâts divisés par deux. */
  resistances: TypeDegats[]
  /** Caractéristique du sort inné en train d'être lancé, si ce n'est pas celle de la classe. */
  magie?: Carac
  /** DD et bonus d'attaque de l'objet magique en train d'être utilisé. */
  fixe?: { dd?: number; toucher?: number }
  /** Caractéristique de l'arme en train de frapper, si ce n'est pas celle de la classe. */
  prise?: Carac
  arme?: string
  /** Armure portée (identifiant dans `armes.ts`), pour savoir si elle est en métal. Absent d'un combat enregistré avant les antennes du rouilleur : aucune armure connue. */
  armure?: string
  bouclier?: boolean
  equipement: Equipement
  /** Consommables utilisés pendant ce combat. */
  consommes: string[]
  /** PV maximum perdus (vie drainée) : `pvMax` est déjà réduit de ce nombre. Reporté sur la fiche à la fin du combat. */
  pvMaxPerdus?: number
  /** Maudit par la lycanthropie : l'état `maudit` revient au début de chaque combat, jusqu'au repos long. Reporté sur la fiche. */
  lycanthropie?: true
  /** Déjà blessé cette manche. */
  blesse?: boolean
  /** Sauvegardes de Dextérité que l'anneau d'évasion peut encore réussir. */
  evasion?: number
  /** Sorts gagnés en campagne, pas encore lancés dans ce combat : le premier lancer ne dépense pas d'emplacement. */
  offertes?: string[]
  /** Dons d'une fois par manche déjà utilisés. */
  sauvage?: boolean
  prouesse?: boolean
  emplacements: number[]
  main: CarteEnJeu[]
  pioche: CarteEnJeu[]
  defausse: CarteEnJeu[]
  action: boolean
  bonus: boolean
  reaction: boolean
  mouvement: boolean
  /** Dégâts en plus d'une fois par manche déjà infligés : attaque sournoise, frénésie, tueur de colosses. */
  sournoise: boolean
  concentration: string | null
  /** Sorts sans concentration qui recommencent à chaque manche. */
  presences: { carte: string; niveau: number }[]
  temporaires: number
  /** Niveau d'emplacement dépensé pour le sort de concentration en cours. */
  concentrationNiveau: number
  /** Rang où une zone qui recommence à chaque manche est posée. */
  concentrationRang?: Rang
  /** PV maximum gagnés par le sort Aide, qui ne s'ajoute pas à lui-même. */
  aide?: number
  /** Une deuxième proie a déjà été blessée cette manche (rôdeur). */
  proie?: boolean
  /** Nombre de fois où la rage a déjà évité la chute. */
  implacable?: number
  /** Sauvegardes ratées que le héros peut encore retirer (Inflexible). */
  inflexible: number
  succes: number
  echecs: number
  mort: boolean
}

/**
 * Un coup du SRD qui change selon une condition. Un seul mécanisme pour toutes ces capacités :
 * - `elan` : le premier coup de mêlée du monstre dans le combat (voir `Monstre.elanPris`), `des` en plus, et le héros touché tombe à terre si `chute` ;
 * - `blesse` : le monstre a perdu la moitié de ses PV ou plus ;
 * - `cibleBlessee` : le héros visé a perdu la moitié de ses PV ou plus ;
 * - `cibleEntravee` : le héros visé est entravé.
 */
export interface ConditionAttaque {
  quand: 'elan' | 'blesse' | 'cibleBlessee' | 'cibleEntravee'
  /** Dégâts en plus (en moins si négatif). */
  des: number
  chute?: boolean
  /** Élan : après un coup qui touche et jette le héros à terre, une autre attaque du monstre (son numéro) part sur lui (l'allosaure : Claws puis Bite). */
  suite?: number
}

/**
 * Ce que le SRD fait durer après un coup : tenir un héros, l'avaler, ou le ronger.
 * - `etreinte` : le héros est agrippé (entravé) jusqu'à ce qu'il se libère ou que le monstre ne puisse plus le tenir ;
 * - `avalement` : le héros est avalé, un seul à la fois par monstre ;
 * - `durable` : des dégâts à chaque manche sans que le héros soit tenu (poison, plaie infernale).
 */
export interface PriseMonstre {
  genre: 'etreinte' | 'avalement' | 'durable'
  /** DD pour se libérer ; 0 : une action suffit. */
  libere?: number
  /** Étreinte : le héros est agrippé seulement, sans être entravé (le SRD ne parle que de « Grappled »). */
  agrippe?: true
  /** Dégâts à chaque manche tant que l'effet dure. */
  durables?: { des: number; degats?: TypeDegats }[]
  /** `fin` : à la fin du tour du monstre. Sinon au début de la manche. */
  quand?: 'fin'
  /** Un seul passage de dégâts, puis le monstre lâche le héros. */
  unTour?: true
  /** Sauvegarde que le héros retente à la fin de chaque tour ; une réussite met fin à l'effet. */
  sauvegarde?: { carac: Carac; dd: number }
  /** Un soin met fin aux dégâts. */
  finSoin?: true
  /** Avalement : le monstre recrache sa proie s'il perd `seuil` PV ou plus en un tour à cause d'elle, sauf sauvegarde de Constitution. */
  recrache?: { seuil: number; dd: number }
  /** Avalement : tant qu'il a une proie, le monstre ne mord plus (grenouille, crapaud). */
  sansMorsure?: true
  /** Étreinte : le monstre ne tient qu'un héros à la fois, et ne refait pas ce coup tant qu'il le tient. */
  unSeul?: true
  /** Étreinte : le jet pour se libérer se fait avec désavantage. */
  desavLibere?: true
  /** Sauvegarde que le héros fait quand le coup porte, avant de subir l'effet (une attaque dont la phrase porte son propre jet). */
  epreuve?: { carac: Carac; dd: number }
}

/** Un état que le coup d'un monstre pose sur un héros. */
export interface EffetMonstre {
  etat: Etat
  duree: number | null
  sauvegarde?: { carac: Carac; dd: number }
  /** Vient d'un charme. */
  charme?: boolean
  /** Le charme prend fin à la mort du monstre (le charme du vampire) : l'état garde le monstre pour source. */
  jusquaMort?: true
  /** Puissance de l'état (`affaibli` : dégâts retirés à chaque coup). */
  valeur?: number
  /** Le héros retente la sauvegarde du souffle à la fin de chacun de ses tours : une réussite met fin à l'état. */
  repete?: true
}

export interface AttaqueMonstre {
  nom: string
  icone: string
  /** `souffle` : une sauvegarde de tout un rang, ou d'un seul héros. `soutien` : soigne le monstre le plus blessé. */
  type: 'melee' | 'distance' | 'souffle' | 'soutien'
  nombre: number
  bonus: number
  des: number
  plus: number
  /** Type de coup du SRD (Slashing, Piercing, Bludgeoning). Absent d'un monstre maison ou d'avant : aucun. */
  coup?: TypeCoup
  /** Part des dés qui n'est pas physique. Sans `des` : toute l'attaque. */
  element?: { des?: number; degats: TypeDegats }
  /** Dégâts ajoutés quand l'attaque a l'avantage. */
  siAvantage?: number
  /** Dégâts changés (en plus, ou en moins si `des` est négatif) quand une condition du SRD est remplie. Voir `ConditionAttaque`. */
  si?: ConditionAttaque[]
  /** Attaques (numéros dans la liste du monstre) qui suivent, dans la même manche, après le dernier coup : la première qui est disponible part, sur la même cible. */
  puis?: number[]
  /** Ne part que derrière une attaque qui la nomme dans `puis` : jamais seule. */
  ensuite?: true
  /** Déchaînement : après avoir blessé un héros déjà blessé avec cette attaque, un coup de plus, une fois par combat. */
  dechainement?: true
  surTouche?: EffetMonstre
  /** Un second état posé en même temps que `surTouche` (le nuage du dretch : empoisonné et ralenti). */
  aussi?: EffetMonstre
  /** Lycanthropie : si le héros touché rate cette sauvegarde, il est maudit jusqu'au prochain repos long (campagne) ou la fin du combat (combat libre). Une réussite l'en protège jusqu'à la fin du combat. */
  lycanthropie?: { carac: Carac; dd: number }
  /** Corrosion : chaque coup qui touche retire 1 point de CA à l'armure du héros, jusqu'à la fin du combat, sans passer sous 10. */
  rongeArmure?: true
  /** Antennes (Antennae) : une sauvegarde de Dextérité d'un héros au contact dont l'armure ou l'arme est en métal non magique ; ratée, l'armure perd 1 de CA, sinon l'arme 1 pour toucher. Ne part que derrière la morsure (`puis`). */
  antennes?: true
  /** Nombre de fois que l'attaque enchaînée (`puis`) part derrière le dernier coup. Absent : une fois. */
  suiteFois?: number
  /** Possession : le fantôme entre dans le corps du héros (voir `posseder` dans combat.ts). */
  possession?: true
  /** Tenir, avaler ou ronger, quand le coup porte ou que la sauvegarde est ratée. */
  prise?: PriseMonstre
  /** Vie drainée : quand le coup porte (ou la sauvegarde est ratée), les PV maximum du héros baissent des dégâts subis (la part `element` si elle existe). `rend` : le monstre regagne autant de PV. */
  drain?: { rend?: true }
  /** Pas de soin pour le héros touché tant que dure l'état de `surTouche` (empoisonné, maudit) ; sans `surTouche`, jusqu'à la fin du combat. */
  sansSoin?: true
  /** Ne vise qu'un héros entravé, agrippé, paralysé, étourdi ou endormi (morsure du vampire : cible consentante ou immobilisée). */
  siEntrave?: true
  /** Ne vise qu'un héros que ce monstre tient déjà (Swallow, Pummel). */
  tenu?: true
  /** Un héros qui a ce nombre de PV ou moins subit tout de suite l'effet, au lieu des dégâts : il tombe à 0 PV (`chute`) ou est entravé (`entrave`). */
  siFaible?: { pv: number; effet: 'chute' | 'entrave' }
  /** Le souffle ne vise qu'un héros. */
  seul?: boolean
  /** Le souffle ne porte qu'au contact. */
  proche?: boolean
  /** Une sauvegarde réussie évite tous les dégâts au lieu de la moitié. */
  toutOuRien?: boolean
  /** Pour un souffle : sauvegarde de chaque héros visé. Absente : rien ne l'évite. */
  sauvegarde?: { carac: Carac; dd: number }
  /** Sort : les protections contre la magie y servent. */
  magie?: boolean
  /** Niveau du sort. */
  niveau?: number
  /** Nombre d'utilisations par combat. */
  fois?: number
  /** Chance d'être disponible à chaque manche une fois utilisée. */
  recharge?: number
  /** Usages partagés (« Divine Aid, 3/Day ») : les attaques de même réserve comptent leurs `fois` ensemble. */
  reserve?: string
  /** Sort lancé en action bonus, au début du tour du monstre, sans perdre son attaque : jamais choisi comme attaque principale. */
  actionBonus?: true
  /** Bénédiction (Bless) : jusqu'à trois alliés debout, le monstre compris, reçoivent l'état `beni`, tant que le monstre se concentre. */
  soutien?: 'beni'
  /** Pas brumeux (Misty Step) : le monstre change de rang. */
  rang?: 'change'
  /**
   * Sort de protection (type `soutien`, sans dégâts), joué seulement s'il sert, à la place de l'attaque ou en action bonus (`actionBonus`) selon le SRD :
   * `sanctuaire` (allié blessé, les héros ne le visent plus jusqu'à son prochain coup), `mirage` (trois images sur le lanceur),
   * `esprit` (Esprit impénétrable : ni charme ni dégâts psychiques, sur le lanceur).
   */
  protege?: 'sanctuaire' | 'mirage' | 'esprit'
  /** Restaurations, Calme des émotions, Dissipation du Mal et du Bien : lève ces états sur le lanceur ou sur un allié (tous les alliés pour `tous`). */
  leve?: { etats: Etat[]; tous?: true }
  /** Dissipation de la magie : retire un effet de sort (le plus récent) à un héros. */
  dissipe?: true
  /** Ténèbres, nuage (Darkness, Fog Cloud) : le rang du monstre est voilé, les attaques y ont un désavantage. */
  zone?: 'voile'
  /** Le lanceur voit à travers sa zone (vision lucide du SRD) : il n'a pas de désavantage à l'intérieur. */
  voitTout?: true
  poids: number
}

export type TypeMonstre = 'aberration' | 'artificiel' | 'bete' | 'celeste' | 'dragon' | 'elementaire' | 'fee' | 'fielon' | 'geant' | 'humanoide' | 'monstruosite' | 'mort-vivant' | 'plante' | 'vase'

/** Un palier de combat d'un boss : il commence quand ses PV passent à ce seuil ou en dessous, une seule fois. */
export interface PhaseMonstre {
  /** Part des PV max (0 à 1) : la phase commence quand les PV sont à ce niveau ou en dessous. */
  sous: number
  /** Identifiant, propre au boss : il porte le message du journal (`journal.phase.<id>`) et le nom anglais. */
  id: string
  nom: string
  /** CA en plus, jusqu'à la fin du combat. */
  ca?: number
  /** Attaques en plus, placées à la suite de celles du profil. */
  attaques?: AttaqueMonstre[]
  /** PV rendus au début de la phase, en part des PV max. */
  soin?: number
  /** PV regagnés à chaque manche : la plus forte valeur des phases commencées remplace celle du profil si elle est plus haute. */
  regeneration?: number
  /** Monstres qui rejoignent le combat quand la phase commence, chacun sur le rang de son profil. */
  invoque?: { profil: string; nombre: number }
}

/**
 * Une action légendaire du SRD. Une seule de ces formes, sauf le soin qui peut accompagner un `sort` (Drain psychique) : `attaque` (numéro dans la liste du monstre),
 * `sort` (un sort ou un pouvoir à sauvegarde, écrit ici : il ne sert pas pendant le tour du monstre) ou `soin` (PV rendus au monstre), `etat` (le monstre devient invisible jusqu'à son attaque suivante).
 */
export interface ActionLegendaire {
  /** Nom français affiché. */
  nom: string
  /** Nom du SRD, pour l'anglais. */
  srd: string
  attaque?: number
  sort?: AttaqueMonstre
  soin?: { des: number; plus: number }
  etat?: 'invisible'
  /** Bouclier scintillant (Shimmering Shield) : le monstre ou un allié gagne `pv` PV temporaires et `ca` à la CA jusqu'à la fin du prochain tour du monstre. */
  bouclier?: { pv: number; ca: number }
  /** Condition : le monstre tient un héros (agrippé ou avalé). */
  sans?: 'charmeOuAgrippe'
  /** « Ne peut pas être reprise avant le début de son prochain tour » : une fois par manche. */
  unParTour?: true
}

/**
 * Une aura ou un regard d'un monstre (peur, babillage), joué au début du tour de chaque héros à portée : le héros fait la sauvegarde, et en cas d'échec subit l'effet.
 * La portée est en pieds, comme le SRD ; le jeu la lit en rangs (voir `auraAPortee` dans combat.ts).
 */
export interface AuraMonstre {
  /** Nom français, traduit comme celui d'une attaque. */
  nom: string
  /** `peur` : le héros est effrayé. `babil` : le héros est entravé jusqu'à la fin de la manche (un héros ne perd jamais son tour). */
  genre: 'peur' | 'babil'
  pieds: number
  carac: Carac
  dd: number
  /** Réaction du monstre : une seule fois par manche, sur le premier héros qui la subit (le regard du diable enchaîné). */
  reaction?: true
  /** Le héros doit voir le monstre : ni aveuglé ni avalé, et le monstre n'est pas invisible. */
  vue?: true
  /** Une réussite protège le héros contre cette aura jusqu'à la fin du combat (les 24 heures du SRD). */
  unique?: true
}

export interface ProfilMonstre {
  id: string
  /** Nom dans le SRD. */
  srd: string
  /** Facteur de puissance. */
  fp: string
  /** Capacités de combat du SRD que ce profil ne joue pas, sous leur nom d'origine. */
  simplifie?: string[]
  nom: string
  icone: string
  ca: number
  pv: number
  xp: number
  sauvegardes: Mods
  rang: Rang
  type: TypeMonstre
  immunites: TypeDegats[]
  resistances?: TypeDegats[]
  vulnerabilites: TypeDegats[]
  /** Immunité, résistance ou vulnérabilité à un seul des deux coups tranchant ou perforant : elle vise seulement ce coup d'arme (« Slashing or Piercing only »). */
  coups?: { immunites?: TypeCoup[]; resistances?: TypeCoup[]; vulnerabilites?: TypeCoup[] }
  /** Division (Split) : un coup de ces types, ou qui le fait passer à la moitié de ses PV, partage en deux le monstre debout avec au moins `seuil` PV, `fois` fois au plus (une taille de moins à chaque fois). */
  divise?: { seuil: number; types: (TypeCoup | 'foudre')[]; fois: number }
  immunitesEtats: Etat[]
  trait?: 'meute' | 'robuste'
  /** PV regagnés à chaque manche, sauf après une blessure de feu ou d'acide. */
  regeneration?: number
  /** Avantage aux sauvegardes contre la magie. */
  resistanceMagie?: boolean
  /** Volontés : effets évités d'office. Coups : actions supplémentaires à chaque manche, tirées dans `actions` (sans `actions` : la première attaque du profil). */
  legendaire?: { volontes: number; coups: number; actions?: ActionLegendaire[] }
  /** `toujours`, ou jusqu'à son premier coup. */
  invisible?: 'toujours' | 'debut'
  /** Fuite agile (Nimble Escape, Cunning Action) : après son attaque, une fois par manche, il tente de se cacher (d20 + `bonus` contre `dd`). Réussi, il est invisible jusqu'à son prochain coup. */
  cache?: { dd: number; bonus: number; /** Discrétion de l'ombre (Shadow Stealth) : seulement sur un rang voilé par des ténèbres. */ tenebres?: true }
  /** Tourbillon de sable (Whirlwind of Sand, réaction) : un jet d'attaque le touche ; sa CA monte de `ca` contre ce coup, il change de rang, et les héros proches de sa nouvelle place sont aveuglés jusqu'à la fin de son prochain tour. Une réaction par manche. */
  tourbillon?: { ca: number }
  /** Poursuite (Pursuit, réaction) : un héros finit un changement de rang ; le monstre, à l'arrière, se téléporte à l'avant pour se rapprocher de lui. Une réaction par manche. */
  poursuite?: true
  /** Éclair d'ingéniosité (Burst of Ingenuity, réaction) : +`bonus` à une sauvegarde de lui-même ou d'un allié, `fois` fois par combat, seulement si cela change l'échec en réussite. */
  ingeniosite?: { bonus: number; fois: number }
  /** Contresort (Counterspell, réaction) : quand un héros lance un sort qui coûte un emplacement, le monstre peut le contrer, une fois par manche, `fois` fois par combat (sans `fois` : à volonté). Le héros fait une sauvegarde de Constitution contre `dd` ; ratée, le sort n'a aucun effet et l'action est perdue, mais l'emplacement est gardé. */
  contresort?: { dd: number; fois?: number }
  /** Esquive (Evasion) : une sauvegarde de Dextérité réussie contre des dégâts ne coûte rien, une ratée coûte la moitié. */
  esquive?: true
  /** Absorption (Acid, Lightning, Fire Absorption) : un coup de ces éléments rend au monstre des PV égaux aux dégâts, au lieu de le blesser. Remplace une immunité ou une résistance. */
  absorbe?: TypeDegats[]
  /** CA ajoutée contre un coup de mêlée par manche ; à partir de 5, contre n'importe quelle attaque. */
  parade?: number
  /** La parade est le sort Bouclier : elle vaut aussi à distance, et le silence l'empêche. */
  bouclier?: boolean
  /** Réactif (Reactive) : une parade à chaque coup de mêlée, au lieu d'une seule par manche. */
  reactif?: true
  /** Riposte (Riposte) : une parade de mêlée qui fait rater le coup en rend un, au contact, contre l'attaquant. */
  riposte?: { nom: string; bonus: number; des: number; plus: number }
  /** Avantage quand il a perdu la moitié de ses PV, ou contre un héros déjà blessé. */
  fureur?: 'soi' | 'cible'
  /** Berserk : sous la moitié de ses PV, il peut se déchaîner (1 chance sur 6 au début de chaque manche) et frappe alors n'importe qui, alliés compris. */
  berserk?: true
  /** Dégâts à qui le touche en mêlée. */
  epines?: { des: number; degats: TypeDegats }
  /** Puanteur (Stench) : au début de chaque manche, chaque héros à l'avant fait cette sauvegarde ou est empoisonné jusqu'à la fin de la manche. `unique` : une réussite l'en protège pour le combat. Seulement quand le monstre est à l'avant. */
  puanteur?: { carac: Carac; dd: number; unique?: true }
  /** Forme corrosive (Corrosive Form) : chaque touche de mêlée d'une arme non magique retire 1 à ses jets pour toucher, jusqu'à 4 (l'arme n'est jamais détruite). */
  rongeArmes?: true
  /** Antennes réflexes (Reflexive Antennae, réaction) : quand un jet d'attaque le touche, une attaque d'antennes sur l'attaquant s'il est au contact. Une réaction par manche. */
  antennesReflexes?: true
  /** Têtes au départ (Multiple Heads, Reactive Heads) : autant de morsures, une réaction d'opportunité de plus par tête au-delà de la première, une tête perdue quand un héros lui fait 25 dégâts ou plus en un tour. Absent : pas de têtes à compter. */
  tetes?: number
  /** Auras et regards (Fear Aura, Unnerving Gaze, Vile Appearance, Gibbering) : une sauvegarde au début du tour de chaque héros à portée, tant que le monstre est debout et capable d'agir. */
  auras?: AuraMonstre[]
  /** Aura d'autorité (Aura of Authority) : le monstre et ses alliés à portée (en pieds) ont l'avantage aux attaques et aux sauvegardes, tant qu'il est debout et capable d'agir. */
  autorite?: { pieds: number }
  /** Taille Grande ou plus : un chef gobelin ne l'échange pas contre lui (Redirect Attack : « Small or Medium ally »). Absent : Petit ou Moyen. */
  grand?: true
  /** Redirection (Redirect Attack, réaction) : quand un héros l'attaque, le monstre échange son rang avec un allié Petit ou Moyen debout, qui devient la cible. Une réaction par manche. */
  redirige?: true
  /** Déviation (Deflect Missile, réaction, recharge) : un tir qui touche et fait des dégâts contondants, perforants ou tranchants perd `reduit` ; à 0, un héros visible fait une sauvegarde de Dextérité (`dd`) ou subit `force` dégâts de force. `recharge` : comme les attaques à recharge (chance de la retrouver à chaque manche). */
  detourne?: { reduit: number; dd: number; force: number; recharge: number }
  /** Carapace réfléchissante (Reflective Carapace) : Projectile magique ou un sort à jet d'attaque à distance qui le vise. 1d6 : de 1 à 5 sans effet, à 6 sans effet et le sort se retourne contre le lanceur. */
  carapace?: true
  /** Corrosion mentale (Mind Corrosion) : un héros dont le sort ou l'effet magique est raté par la sauvegarde du monstre subit ces dégâts psychiques. */
  corrosionMentale?: number
  /** Sauvegarde des héros au contact quand il tombe. */
  explosion?: AttaqueMonstre
  /** Membres détachés (Loathsome Limbs) : quand un même tour de héros lui fait subir `seuil` dégâts tranchants ou plus et qu'il finit blessé, un membre devient un monstre de ce `profil`. `fois` membres au plus par combat (4 par jour dans le SRD). */
  membre?: { profil: string; seuil: number; fois: number }
  /** Esprit qui se lève (Create Specter) : un héros qui meurt à portée devient un monstre de ce `profil`, au service de celui-ci. `max` au plus à la fois. */
  leve?: { profil: string; max: number }
  /** Arbres animés (Animate Trees, une fois par combat) : jusqu'à `nombre` monstres de ce `profil` viennent se battre pour lui. Ils n'ont pas cette capacité. */
  arbres?: { profil: string; nombre: number }
  /** Vol de vie (Consume Life, action bonus) : un héros à 0 PV, encore vivant, fait une sauvegarde de Constitution contre `dd` ; raté, il meurt et le monstre regagne `des` dés à `faces` faces de PV. */
  consomme?: { dd: number; des: number; faces: number }
  /** Disparition (Vanish, action bonus) : invisible, en se concentrant, jusqu'à sa prochaine attaque ou son vol de vie. */
  disparition?: true
  /** Forme floue (Blurred Form) : toute attaque d'un héros contre lui a le désavantage, sauf s'il ne peut pas agir. */
  flou?: true
  /** Aversion au feu (Aversion to Fire) : des dégâts de feu lui donnent le désavantage à ses attaques jusqu'à la fin de son prochain tour. */
  aversionFeu?: true
  /** Cri de guerre (War Cry, recharge) : au début de son tour, le monstre se donne `des` dés + `plus` PV temporaires et l'avantage à ses attaques jusqu'au début de son prochain tour. `recharge` : chance de le retrouver à chaque manche. */
  cri?: { des: number; plus: number; recharge: number }
  /** Protection (gardien animé, réaction) : bonus de CA donné au porteur de l'amulette quand une attaque le touche. */
  protection?: true
  /** Colle (Adhesive) : un héros qui le touche au corps à corps est agrippé (libération au DD `dd`, avec désavantage). */
  colle?: { dd: number }
  description: string
  /** Créé par le joueur (monstre maison) : gardé dans le navigateur, absent du SRD, de la campagne et des rencontres prêtes. */
  maison?: true
  attaques: AttaqueMonstre[]
  /** Phases du combat, dans l'ordre des seuils décroissants. */
  phases?: PhaseMonstre[]
}

export interface Monstre extends Combattant {
  camp: 'monstres'
  /** Dernier héros touché pendant ce tour. */
  touche?: string
  profil: string
  intention: { attaque: number; cible: string } | null
  epuisees: number[]
  /** Utilisations des attaques limitées, par leur place dans le profil. */
  usages: Record<number, number>
  /** Parade déjà faite cette manche. */
  pare?: boolean
  /** Actions légendaires `unParTour` déjà jouées cette manche (leur place dans `actions`). */
  legendairesPrises?: number[]
  opportunite: boolean
  volontes: number
  /** Blessé par le feu ou l'acide depuis le début de la manche. */
  brule: boolean
  /** Nombre de phases déjà commencées. Absent d'un combat enregistré avant les phases : 0. */
  phase?: number
  /** Combien de fois ce monstre a déjà été divisé (chaque moitié est d'une taille de moins). Absent : jamais. */
  divisions?: number
  /** Manche où il a été invoqué : il n'agit pas cette manche-là. Absent d'un monstre présent dès le départ. */
  arrivee?: number
  /** L'élan est dépensé : son premier coup de mêlée a eu lieu. Absent : il en a encore un. Effacé quand le monstre change de rang. */
  elanPris?: true
  /** Le déchaînement de cette partie est déjà joué. */
  dechaine?: true
  /** Manche du dernier sort lancé en action bonus (un par manche). */
  bonusManche?: number
  /** Contresorts déjà lancés ce combat. Absent d'un combat enregistré avant le ticket : aucun. */
  contres?: number
  /** Manche du dernier contresort (une réaction par manche). */
  contreManche?: number
  /** Manche de sa dernière réaction de redirection ou de déviation (une réaction par manche). Absent d'un combat enregistré avant le ticket : aucune. */
  reagiManche?: number
  /** Éclairs d'ingéniosité déjà dépensés ce combat. Absent d'un combat enregistré avant le ticket : aucun. */
  ingenieux?: number
  /** Déviation épuisée : elle se recharge au début d'une manche, sur un 5 ou un 6. Absent : prête. */
  detourneEpuisee?: true
  /** Sort de concentration en cours : Bénédiction (`beni`) ou ténèbres et nuage (`voile`). Absent : aucune concentration. */
  concentre?: 'beni' | 'voile' | 'disparition'
  /** Monstre qui l'a fait venir (un membre, un spectre, un arbre animé). Absent d'un monstre présent dès le départ ou venu d'une phase. */
  maitre?: string
  /** Membres déjà détachés, et dégâts tranchants subis pendant le tour de héros en cours. Absents d'un combat enregistré avant : 0. */
  membres?: number
  tranchant?: number
  /** Les arbres sont déjà animés (une fois par combat). */
  arbresAnimes?: true
  /** Berserk : il est déchaîné jusqu'à ce qu'il remonte au-dessus de la moitié de ses PV. */
  furieux?: true
  /** PV perdus cette manche par les coups d'un héros qu'il a avalé : de quoi le faire recracher. Absent d'un combat enregistré avant l'avalement. */
  dedans?: number
  /** Héros qui ont résisté à sa puanteur, à sa malédiction ou à son aura (`puanteur:<héros>`, `lycanthropie:<héros>`, `aura:<nom>:<héros>`) : ils n'ont plus rien à craindre de cet effet pour le combat. */
  epargnes?: string[]
  /** Aversion au feu : désavantage à ses attaques jusqu'à la fin de son tour de cette manche. Absent : aucun. */
  aversion?: number
  /** Têtes vivantes. Absent : celles du profil (`tetes`). */
  tetes?: number
  /** Têtes perdues depuis la fin de son dernier tour : elles repoussent à la fin de son tour. */
  tetesMortes?: number
  /** Dégâts subis cette manche, par héros : une tête meurt quand un même héros en fait 25 ou plus en un tour. */
  degatsTour?: Record<string, number>
  /** Blessé par le feu depuis la fin de son dernier tour : ses têtes ne repoussent pas. */
  feu?: true
  /** Attaques d'opportunité de plus cette manche (une réaction de plus par tête au-delà de la première). Absent : aucune. */
  opportunites?: number
  /** Dernière manche où ce monstre a commencé son tour. */
  tourManche?: number
  /** Cri de guerre : avantage à ses attaques jusqu'au début de son prochain tour. Absent : aucun. */
  criActif?: true
  /** Cri de guerre joué : il se recharge au début d'une manche. */
  criEpuise?: true
  /** PV temporaires (cri de guerre). Absent : 0. */
  temporaires?: number
}

export type Resultat = 'critique' | 'touche' | 'effleure' | 'rate'

/** Un message du moteur : une clé de `messages.ts` et ses paramètres. Le texte français s'en déduit ; l'interface le traduit. */
export interface Message { cle: string; params?: Record<string, string | number> }

export interface Evenement {
  genre: 'attaque' | 'sauvegarde' | 'soin' | 'degats' | 'etat' | 'info' | 'manche' | 'chute' | 'fin'
  /** Texte français, la référence. Un combat enregistré avant les messages n'a que lui. */
  texte: string
  /** Message structuré, pour traduire à l'affichage. Absent d'un combat enregistré avant les messages. */
  cle?: string
  params?: Record<string, string | number>
  auteur?: string
  cible?: string
  destin?: { tirees: number[]; gardee: number; bonus: number; total: number; contre: number; camp: 'heros' | 'monstres' }
  resultat?: Resultat | 'reussie' | 'manquee'
  montant?: number
  /** PV de chacun juste après l'événement, pour rejouer la scène. */
  pvs: Record<string, number>
}

/** Un coup de monstre à résoudre. */
export interface Coup { monstre: string; /** Le corps d'un héros possédé frappe : le fantôme, caché, joue son tour. */ corps?: true; attaque: number; cible: string; premier: boolean; dernier: boolean; opportunite: boolean; legendaire?: boolean; /** Action légendaire tirée (sa place dans `actions`) ; `sort` : l'attaque jouée quand l'action est un sort. */ action?: number; sort?: AttaqueMonstre; /** Sort que personne n'a contré. */ passe?: boolean; /** Attaque enchaînée après la précédente (`puis`). */ suite?: boolean; /** Coup de plus d'un déchaînement. */ deplus?: boolean }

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
  /** Le coup profite de l'élan du monstre. */
  elan?: boolean
  /** Un sort qu'on peut contrer, avant qu'il parte. `degats` en est une estimation. */
  sort?: boolean
}

export interface Partie {
  /** Présent dès les phases qui invoquent (ticket #76) : les phases de la liche comptent celle de l'invocation. Absent d'un combat enregistré avant. */
  invocations?: true
  graine: number
  /** Mode meneur : une personne choisit l'attaque et la cible de chaque monstre. Absent hors de ce mode. */
  meneur?: true
  /** Monstres qui attendent le choix du meneur, au début de la manche. Absent quand la liste est vide. */
  attenteMeneur?: string[]
  /** Rang des monstres voilé par Ténèbres ou un nuage : les attaques contre ce qui s'y trouve (et celles de ce qui s'y trouve) ont un désavantage. Une seule zone à la fois. Absent : aucune. */
  voile?: { rang: Rang; /** Dernière manche où la zone tient. */ jusqua: number; /** Monstre qui s'y concentre. */ source: string; /** Nom français du sort. */ nom: string; voitTout?: true }
  /** Couvert de chaque rang. Absent dans les combats enregistrés avant le terrain : tout y est à découvert. */
  terrain?: Terrain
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
  | { type: 'carte'; heros: string; uid: string; cible?: string; effort?: string[]; emplacement?: number }
  | { type: 'base'; heros: string; cible: string; effort?: string[] }
  | { type: 'esquive'; heros: string }
  | { type: 'rang'; heros: string }
  | { type: 'fouiller'; heros: string; rang: Rang }
  | { type: 'reagir'; heros: string; uid: string; auto?: boolean }
  | { type: 'laisser' }
  | { type: 'meneur'; monstre: string; attaque?: number; cible?: string; auto?: true }
  | { type: 'fin' }

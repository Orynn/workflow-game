import type { Etat, Mods, ProfilMonstre } from './types'

const mods = (f: number, d: number, c: number, i: number, s: number, ch: number): Mods => ({ for: f, dex: d, con: c, int: i, sag: s, cha: ch })
/** Un mort-vivant ne dort pas et ne craint pas le poison. */
const mortVivant: Etat[] = ['empoisonne', 'endormi']
/** Un golem n'a ni souffle ni esprit. */
const golem: Etat[] = ['empoisonne', 'endormi', 'fascine', 'paralyse']

/** Caractéristiques reprises du SRD 5.2.1 (CC-BY-4.0) ; dégâts moyens. */
export const MONSTRES: ProfilMonstre[] = [
  {
    id: 'gobelin', nom: 'Gobelin', icone: 'goblin', ca: 15, pv: 10, xp: 50, rang: 'avant', type: 'fee', sauvegardes: mods(-1, 2, 0, 0, -1, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Fragile mais difficile à toucher. Frappe plus fort avec l’avantage.',
    attaques: [{ nom: 'Cimeterre', icone: 'crossed-swords', type: 'melee', nombre: 1, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 1 }],
  },
  {
    id: 'gobelin-archer', nom: 'Gobelin archer', icone: 'goblin-head', ca: 15, pv: 10, xp: 50, rang: 'arriere', type: 'fee', sauvegardes: mods(-1, 2, 0, 0, -1, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Tire depuis l’arrière sur n’importe quel héros.',
    attaques: [{ nom: 'Arc court', icone: 'bow-arrow', type: 'distance', nombre: 1, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 1 }],
  },
  {
    id: 'chef-gobelin', nom: 'Chef gobelin', icone: 'troll', ca: 17, pv: 21, xp: 200, rang: 'avant', type: 'fee', sauvegardes: mods(0, 2, 0, 0, -1, 0),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Deux attaques par manche.',
    attaques: [
      { nom: 'Cimeterres', icone: 'crossed-swords', type: 'melee', nombre: 2, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 3 },
      { nom: 'Arc court', icone: 'bow-arrow', type: 'distance', nombre: 2, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 1 },
    ],
  },
  {
    id: 'loup', nom: 'Loup', icone: 'wolf-head', ca: 12, pv: 11, xp: 50, rang: 'avant', type: 'bete', sauvegardes: mods(2, 2, 1, -4, 1, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], trait: 'meute', description: 'Avantage si un autre monstre est à l’avant. Sa morsure met à terre.',
    attaques: [{ nom: 'Morsure', icone: 'fangs', type: 'melee', nombre: 1, bonus: 4, des: 3.5, plus: 2, surTouche: { etat: 'aTerre', duree: null }, poids: 1 }],
  },
  {
    id: 'squelette', nom: 'Squelette', icone: 'skeleton', ca: 14, pv: 13, xp: 50, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(0, 3, 2, -2, -1, -3),
    immunites: ['poison'], vulnerabilites: ['contondant'], immunitesEtats: mortVivant, description: 'Précis à l’épée comme à l’arc.',
    attaques: [
      { nom: 'Épée courte', icone: 'crossed-swords', type: 'melee', nombre: 1, bonus: 5, des: 3.5, plus: 3, poids: 3 },
      { nom: 'Arc court', icone: 'bow-arrow', type: 'distance', nombre: 1, bonus: 5, des: 3.5, plus: 3, poids: 1 },
    ],
  },
  {
    id: 'zombie', nom: 'Zombie', icone: 'shambling-zombie', ca: 8, pv: 15, xp: 50, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(1, -2, 3, -4, 0, -3),
    immunites: ['poison'], vulnerabilites: [], immunitesEtats: mortVivant, trait: 'robuste', description: 'Facile à toucher, mais peut se relever avec 1 PV sauf critique ou dégâts radiants.',
    attaques: [{ nom: 'Coup', icone: 'fist', type: 'melee', nombre: 1, bonus: 3, des: 4.5, plus: 1, poids: 1 }],
  },
  {
    id: 'goule', nom: 'Goule', icone: 'bestial-fangs', ca: 12, pv: 22, xp: 200, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(1, 2, 0, -2, 0, -2),
    immunites: ['poison'], vulnerabilites: [], immunitesEtats: mortVivant, description: 'Rapide et vorace : deux morsures par manche.',
    attaques: [{ nom: 'Morsures', icone: 'fangs', type: 'melee', nombre: 2, bonus: 4, des: 7, plus: 2, element: { des: 3.5, degats: 'necrotique' }, poids: 1 }],
  },
  {
    id: 'ogre', nom: 'Ogre', icone: 'ogre', ca: 11, pv: 68, xp: 450, rang: 'avant', type: 'geant', sauvegardes: mods(4, -1, 3, -3, -2, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Beaucoup de PV et des coups dévastateurs.',
    attaques: [
      { nom: 'Massue', icone: 'bone-mace', type: 'melee', nombre: 1, bonus: 6, des: 9, plus: 4, poids: 3 },
      { nom: 'Javelot', icone: 'thrown-spear', type: 'distance', nombre: 1, bonus: 6, des: 7, plus: 4, poids: 1 },
    ],
  },
  {
    id: 'dragon-blanc', nom: 'Dragonnet blanc', icone: 'dragon-head', ca: 16, pv: 32, xp: 450, rang: 'avant', type: 'dragon', sauvegardes: mods(2, 2, 2, -3, 2, 0),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], description: 'Son souffle glacial frappe tout un rang.',
    attaques: [
      { nom: 'Griffes', icone: 'claw-slashes', type: 'melee', nombre: 2, bonus: 4, des: 7, plus: 2, element: { des: 2.5, degats: 'froid' }, poids: 1 },
      { nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 22.5, plus: 0, sauvegarde: { carac: 'con', dd: 12 }, recharge: 1 / 3, element: { degats: 'froid' }, poids: 2 },
    ],
  },
  {
    id: 'manticore', nom: 'Manticore', icone: 'spiked-dragon-head', ca: 14, pv: 68, xp: 700, rang: 'avant', type: 'bete', sauvegardes: mods(3, 3, 3, -2, 1, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Griffes de près, volée de piquants de loin.',
    attaques: [
      { nom: 'Griffes', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 5, des: 4.5, plus: 3, poids: 2 },
      { nom: 'Piquants', icone: 'spiked-tail', type: 'distance', nombre: 3, bonus: 5, des: 4.5, plus: 3, poids: 1 },
    ],
  },
  {
    id: 'bleme', nom: 'Blême', icone: 'ghost', ca: 13, pv: 36, xp: 450, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(3, 3, 0, 0, 2, -1),
    immunites: ['poison'], resistances: ['necrotique'], vulnerabilites: [], immunitesEtats: [...mortVivant, 'fascine'], description: 'Cousin affamé de la goule. Ses griffes engourdissent.',
    attaques: [
      { nom: 'Morsure', icone: 'fangs', type: 'melee', nombre: 1, bonus: 5, des: 13.5, plus: 3, element: { des: 9, degats: 'necrotique' }, poids: 1 },
      { nom: 'Griffes', icone: 'claw-slashes', type: 'melee', nombre: 1, bonus: 5, des: 7, plus: 3, surTouche: { etat: 'entrave', duree: 1, sauvegarde: { carac: 'con', dd: 10 } }, poids: 1 },
    ],
  },
  {
    id: 'necrophage', nom: 'Nécrophage', icone: 'skeletal-hand', ca: 14, pv: 82, xp: 700, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(2, 2, 3, 0, 1, 2),
    immunites: ['poison'], resistances: ['necrotique'], vulnerabilites: [], immunitesEtats: mortVivant, description: 'Guerrier mort-vivant, aussi sûr à l’épée qu’à l’arc.',
    attaques: [
      { nom: 'Épée nécrotique', icone: 'crossed-swords', type: 'melee', nombre: 2, bonus: 4, des: 9, plus: 2, element: { des: 4.5, degats: 'necrotique' }, poids: 2 },
      { nom: 'Arc nécrotique', icone: 'bow-arrow', type: 'distance', nombre: 2, bonus: 4, des: 9, plus: 2, element: { des: 4.5, degats: 'necrotique' }, poids: 1 },
    ],
  },
  {
    id: 'momie', nom: 'Momie', icone: 'mummy-head', ca: 11, pv: 58, xp: 700, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(3, -1, 2, -2, 3, 1),
    immunites: ['necrotique', 'poison'], vulnerabilites: ['feu'], immunitesEtats: [...mortVivant, 'fascine', 'paralyse'], description: 'Lente, mais son poing pourrit la chair. Craint le feu.',
    attaques: [
      { nom: 'Poing putréfiant', icone: 'fist', type: 'melee', nombre: 2, bonus: 5, des: 16, plus: 3, element: { des: 10.5, degats: 'necrotique' }, poids: 1 },
    ],
  },
  {
    id: 'ame-en-peine', nom: 'Âme-en-peine', icone: 'spectre', ca: 13, pv: 67, xp: 1800, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(-2, 3, 3, 1, 2, 2),
    immunites: ['necrotique', 'poison'], resistances: ['acide', 'arme', 'contondant', 'feu', 'froid'], vulnerabilites: [], immunitesEtats: [...mortVivant, 'aTerre', 'entrave', 'fascine', 'paralyse'], description: 'Sans corps : les armes et le feu ne lui font que la moitié des dégâts.',
    attaques: [
      { nom: 'Absorption de vie', icone: 'spectre', type: 'melee', nombre: 1, bonus: 6, des: 18, plus: 3, element: { degats: 'necrotique' }, poids: 1 },
    ],
  },
  {
    id: 'vampirien', nom: 'Vampirien', icone: 'vampire-cape', ca: 16, pv: 90, xp: 1800, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(3, 6, 3, 0, 3, 1),
    immunites: [], resistances: ['necrotique'], vulnerabilites: [], immunitesEtats: [], description: 'Serviteur d’un vampire, rapide et résistant.',
    attaques: [
      { nom: 'Griffes et morsure', icone: 'fangs', type: 'melee', nombre: 3, bonus: 6, des: 7, plus: 3, poids: 1 },
    ],
  },
  {
    id: 'vampire', nom: 'Vampire', icone: 'vampire-dracula', ca: 16, pv: 195, xp: 10000, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(4, 9, 9, 3, 7, 9),
    immunites: [], resistances: ['necrotique'], vulnerabilites: [], immunitesEtats: [], legendaire: { volontes: 3, coups: 3 }, description: 'Seigneur de la nuit. Frappe encore entre vos tours.',
    attaques: [
      { nom: 'Frappe funeste', icone: 'fangs', type: 'melee', nombre: 3, bonus: 9, des: 12, plus: 4, element: { des: 7, degats: 'necrotique' }, poids: 1 },
    ],
  },
  {
    id: 'seigneur-momie', nom: 'Seigneur momie', icone: 'pharoah', ca: 17, pv: 187, xp: 13000, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(4, 0, 3, 5, 9, 3),
    immunites: ['necrotique', 'poison'], vulnerabilites: ['feu'], immunitesEtats: [...mortVivant, 'fascine', 'paralyse'], resistanceMagie: true, legendaire: { volontes: 3, coups: 3 }, description: 'Roi maudit, protégé contre la magie. Craint le feu.',
    attaques: [
      { nom: 'Poing putréfiant', icone: 'fist', type: 'melee', nombre: 2, bonus: 9, des: 21.5, plus: 4, element: { des: 10.5, degats: 'necrotique' }, poids: 2 },
      { nom: 'Énergie négative', icone: 'death-zone', type: 'distance', nombre: 2, bonus: 9, des: 21, plus: 4, element: { degats: 'necrotique' }, poids: 1 },
    ],
  },
  {
    id: 'liche', nom: 'Liche', icone: 'crowned-skull', ca: 20, pv: 315, xp: 33000, rang: 'arriere', type: 'mort-vivant', sauvegardes: mods(0, 10, 10, 12, 9, 3),
    immunites: ['necrotique', 'poison'], resistances: ['foudre', 'froid'], vulnerabilites: [], immunitesEtats: [...mortVivant, 'fascine', 'paralyse'], legendaire: { volontes: 4, coups: 1 }, description: 'Mage immortel. Ses éclats de force atteignent n’importe qui.',
    attaques: [
      { nom: 'Éclat occulte', icone: 'bolt-spell-cast', type: 'distance', nombre: 3, bonus: 12, des: 26, plus: 5, element: { degats: 'force' }, poids: 3 },
      { nom: 'Rupture vitale', icone: 'death-zone', type: 'souffle', magie: true, nombre: 1, bonus: 0, des: 31.5, plus: 0, sauvegarde: { carac: 'con', dd: 20 }, recharge: 1 / 2, element: { degats: 'necrotique' }, poids: 1 },
    ],
  },
  {
    id: 'troll', nom: 'Troll', icone: 'troll', ca: 15, pv: 94, xp: 1800, rang: 'avant', type: 'geant', sauvegardes: mods(4, 1, 5, -2, -1, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], regeneration: 15, description: 'Regagne 15 PV par manche, sauf s’il a été brûlé par le feu ou l’acide.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 7, des: 7, plus: 4, poids: 1 },
    ],
  },
  {
    id: 'geant-collines', nom: 'Géant des collines', icone: 'giant', ca: 13, pv: 105, xp: 1800, rang: 'avant', type: 'geant', sauvegardes: mods(5, -1, 4, -3, -1, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Son gourdin jette les héros à terre.',
    attaques: [
      { nom: 'Gourdin', icone: 'bone-mace', type: 'melee', nombre: 2, bonus: 8, des: 13.5, plus: 5, surTouche: { etat: 'aTerre', duree: null }, poids: 2 },
      { nom: 'Jet d’ordures', icone: 'thrown-charcoal', type: 'distance', nombre: 2, bonus: 8, des: 11, plus: 5, surTouche: { etat: 'empoisonne', duree: 1 }, poids: 1 },
    ],
  },
  {
    id: 'geant-pierre', nom: 'Géant de pierre', icone: 'rock-golem', ca: 17, pv: 126, xp: 2900, rang: 'avant', type: 'geant', sauvegardes: mods(6, 5, 8, 0, 4, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Patient et précis. Ses rochers renversent.',
    attaques: [
      { nom: 'Massue de pierre', icone: 'bone-mace', type: 'melee', nombre: 2, bonus: 9, des: 16.5, plus: 6, poids: 2 },
      { nom: 'Rocher', icone: 'falling-boulder', type: 'distance', nombre: 2, bonus: 9, des: 9, plus: 6, surTouche: { etat: 'aTerre', duree: null }, poids: 1 },
    ],
  },
  {
    id: 'geant-givre', nom: 'Géant du givre', icone: 'barbarian', ca: 15, pv: 149, xp: 3900, rang: 'avant', type: 'geant', sauvegardes: mods(6, -1, 8, -1, 3, 4),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], description: 'Pillard des glaces, à la hache comme à l’arc.',
    attaques: [
      { nom: 'Hache de givre', icone: 'battle-axe', type: 'melee', nombre: 2, bonus: 9, des: 22, plus: 6, element: { des: 9, degats: 'froid' }, poids: 2 },
      { nom: 'Grand arc', icone: 'bow-arrow', type: 'distance', nombre: 2, bonus: 9, des: 18, plus: 6, element: { des: 7, degats: 'froid' }, poids: 1 },
    ],
  },
  {
    id: 'geant-feu', nom: 'Géant du feu', icone: 'fire-shield', ca: 18, pv: 162, xp: 5000, rang: 'avant', type: 'geant', sauvegardes: mods(7, 3, 10, 0, 2, 5),
    immunites: ['feu'], vulnerabilites: [], immunitesEtats: [], description: 'Forgeron en armure lourde, à l’épée enflammée.',
    attaques: [
      { nom: 'Épée de flammes', icone: 'flaming-claw', type: 'melee', nombre: 2, bonus: 11, des: 24.5, plus: 7, element: { des: 10.5, degats: 'feu' }, poids: 2 },
      { nom: 'Lancer de marteau', icone: 'warhammer', type: 'distance', nombre: 2, bonus: 11, des: 21, plus: 7, surTouche: { etat: 'gene', duree: null }, element: { des: 4.5, degats: 'feu' }, poids: 1 },
    ],
  },
  {
    id: 'golem-pierre', nom: 'Golem de pierre', icone: 'stone-tower', ca: 18, pv: 220, xp: 5900, rang: 'avant', type: 'artificiel', sauvegardes: mods(6, -1, 5, -4, 0, -5),
    immunites: ['poison', 'psychique'], vulnerabilites: [], immunitesEtats: golem, resistanceMagie: true, description: 'Statue animée, protégée contre la magie.',
    attaques: [
      { nom: 'Coup', icone: 'fist', type: 'melee', nombre: 2, bonus: 10, des: 18, plus: 6, element: { des: 9, degats: 'force' }, poids: 2 },
      { nom: 'Trait de force', icone: 'bolt-spell-cast', type: 'distance', nombre: 2, bonus: 9, des: 22, plus: 0, element: { degats: 'force' }, poids: 1 },
    ],
  },
  {
    id: 'golem-fer', nom: 'Golem de fer', icone: 'robot-golem', ca: 20, pv: 252, xp: 15000, rang: 'avant', type: 'artificiel', sauvegardes: mods(7, -1, 5, -4, 0, -5),
    immunites: ['feu', 'poison', 'psychique'], vulnerabilites: [], immunitesEtats: golem, resistanceMagie: true, description: 'Colosse de métal. Son souffle empoisonné frappe tout un rang.',
    attaques: [
      { nom: 'Bras tranchant', icone: 'battered-axe', type: 'melee', nombre: 2, bonus: 12, des: 24, plus: 7, element: { des: 10.5, degats: 'feu' }, poids: 2 },
      { nom: 'Trait ardent', icone: 'fire-ray', type: 'distance', nombre: 2, bonus: 10, des: 36, plus: 0, element: { degats: 'feu' }, poids: 1 },
      { nom: 'Souffle empoisonné', icone: 'poison-cloud', type: 'souffle', nombre: 1, bonus: 0, des: 55, plus: 0, sauvegarde: { carac: 'con', dd: 18 }, recharge: 1 / 6, element: { degats: 'poison' }, poids: 2 },
    ],
  },
  {
    id: 'jeune-dragon-blanc', nom: 'Jeune dragon blanc', icone: 'dragon-head', ca: 17, pv: 123, xp: 2300, rang: 'avant', type: 'dragon', sauvegardes: mods(4, 3, 4, -2, 3, 1),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], description: 'Chasseur des glaces au souffle glacial.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 7, des: 7.5, plus: 4, element: { des: 2.5, degats: 'froid' }, poids: 2 },
      { nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 40.5, plus: 0, sauvegarde: { carac: 'con', dd: 15 }, recharge: 1 / 3, element: { degats: 'froid' }, poids: 2 },
    ],
  },
  {
    id: 'jeune-dragon-rouge', nom: 'Jeune dragon rouge', icone: 'sea-dragon', ca: 18, pv: 178, xp: 5900, rang: 'avant', type: 'dragon', sauvegardes: mods(6, 4, 5, 2, 4, 4),
    immunites: ['feu'], vulnerabilites: [], immunitesEtats: [], description: 'Arrogant et vorace. Son souffle brûle tout un rang.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 10, des: 10.5, plus: 6, element: { des: 3.5, degats: 'feu' }, poids: 2 },
      { nom: 'Souffle de feu', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 56, plus: 0, sauvegarde: { carac: 'dex', dd: 17 }, recharge: 1 / 3, element: { degats: 'feu' }, poids: 2 },
    ],
  },
  {
    id: 'dragon-blanc-adulte', nom: 'Dragon blanc adulte', icone: 'dragon-head', ca: 18, pv: 200, xp: 10000, rang: 'avant', type: 'dragon', sauvegardes: mods(6, 5, 6, -1, 6, 1),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], legendaire: { volontes: 3, coups: 3 }, description: 'Terreur des sommets. Frappe encore entre vos tours.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 11, des: 11.5, plus: 6, element: { des: 4.5, degats: 'froid' }, poids: 2 },
      { nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 54, plus: 0, sauvegarde: { carac: 'con', dd: 19 }, recharge: 1 / 3, element: { degats: 'froid' }, poids: 2 },
    ],
  },
  {
    id: 'dragon-rouge-adulte', nom: 'Dragon rouge adulte', icone: 'sea-dragon', ca: 19, pv: 256, xp: 18000, rang: 'avant', type: 'dragon', sauvegardes: mods(8, 6, 7, 3, 7, 6),
    immunites: ['feu'], vulnerabilites: [], immunitesEtats: [], legendaire: { volontes: 3, coups: 3 }, description: 'Tyran des volcans. Frappe encore entre vos tours.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 14, des: 10.5, plus: 8, element: { des: 5, degats: 'feu' }, poids: 2 },
      { nom: 'Souffle de feu', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 59.5, plus: 0, sauvegarde: { carac: 'dex', dd: 21 }, recharge: 1 / 3, element: { degats: 'feu' }, poids: 2 },
    ],
  },
  {
    id: 'dragon-blanc-ancien', nom: 'Dragon blanc ancien', icone: 'dragon-head', ca: 20, pv: 333, xp: 25000, rang: 'avant', type: 'dragon', sauvegardes: mods(8, 6, 8, 0, 7, 4),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], legendaire: { volontes: 4, coups: 3 }, description: 'Des siècles de chasse et de froid.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 14, des: 16, plus: 8, element: { des: 7, degats: 'froid' }, poids: 2 },
      { nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 63, plus: 0, sauvegarde: { carac: 'con', dd: 22 }, recharge: 1 / 3, element: { degats: 'froid' }, poids: 2 },
    ],
  },
  {
    id: 'dragon-rouge-ancien', nom: 'Dragon rouge ancien', icone: 'sea-dragon', ca: 22, pv: 507, xp: 62000, rang: 'avant', type: 'dragon', sauvegardes: mods(10, 7, 9, 4, 9, 8),
    immunites: ['feu'], vulnerabilites: [], immunitesEtats: [], legendaire: { volontes: 4, coups: 3 }, description: 'La plus terrible des créatures ailées.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 17, des: 19.5, plus: 10, element: { des: 10.5, degats: 'feu' }, poids: 2 },
      { nom: 'Souffle de feu', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 91, plus: 0, sauvegarde: { carac: 'dex', dd: 24 }, recharge: 1 / 3, element: { degats: 'feu' }, poids: 2 },
    ],
  },
  {
    id: 'hezrou', nom: 'Hezrou', icone: 'toad-teeth', ca: 18, pv: 157, xp: 3900, rang: 'avant', type: 'fielon', sauvegardes: mods(7, 3, 8, -3, 4, 1),
    immunites: ['poison'], resistances: ['feu', 'foudre', 'froid'], vulnerabilites: [], immunitesEtats: ['empoisonne'], resistanceMagie: true, description: 'Démon crapaud, protégé contre la magie.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 7, des: 11.5, plus: 4, element: { des: 9, degats: 'poison' }, poids: 1 },
    ],
  },
  {
    id: 'glabrezu', nom: 'Glabrezu', icone: 'crab-claw', ca: 17, pv: 189, xp: 5000, rang: 'avant', type: 'fielon', sauvegardes: mods(9, 2, 9, 4, 7, 7),
    immunites: ['poison'], resistances: ['feu', 'foudre', 'froid'], vulnerabilites: [], immunitesEtats: ['empoisonne'], resistanceMagie: true, description: 'Démon aux grandes pinces, protégé contre la magie.',
    attaques: [
      { nom: 'Pinces', icone: 'crab-claw', type: 'melee', nombre: 3, bonus: 9, des: 11, plus: 5, poids: 1 },
    ],
  },
  {
    id: 'marilith', nom: 'Marilith', icone: 'medusa-head', ca: 16, pv: 220, xp: 15000, rang: 'avant', type: 'fielon', sauvegardes: mods(9, 5, 10, 4, 8, 10),
    immunites: ['poison'], resistances: ['feu', 'foudre', 'froid'], vulnerabilites: [], immunitesEtats: ['empoisonne'], resistanceMagie: true, description: 'Six bras, six lames.',
    attaques: [
      { nom: 'Lames du pacte', icone: 'crossed-swords', type: 'melee', nombre: 6, bonus: 10, des: 12.5, plus: 5, element: { des: 7, degats: 'necrotique' }, poids: 1 },
    ],
  },
  {
    id: 'balor', nom: 'Balor', icone: 'devil-mask', ca: 19, pv: 287, xp: 22000, rang: 'avant', type: 'fielon', sauvegardes: mods(8, 2, 12, 5, 9, 6),
    immunites: ['feu', 'poison'], resistances: ['foudre', 'froid'], vulnerabilites: [], immunitesEtats: ['empoisonne', 'fascine'], resistanceMagie: true, legendaire: { volontes: 3, coups: 0 }, description: 'Seigneur démon, armé d’un fouet de flammes et d’une lame de foudre.',
    attaques: [
      { nom: 'Fouet et lame', icone: 'whip', type: 'melee', nombre: 2, bonus: 14, des: 31, plus: 8, surTouche: { etat: 'aTerre', duree: null }, element: { des: 19.75, degats: 'foudre' }, poids: 2 },
      { nom: 'Fouet de flammes', icone: 'whip', type: 'distance', nombre: 1, bonus: 14, des: 28, plus: 8, element: { des: 17.5, degats: 'feu' }, poids: 1 },
    ],
  },
]

export const PROFILS: Record<string, ProfilMonstre> = Object.fromEntries(MONSTRES.map((m) => [m.id, m]))

export type Difficulte = 'faible' | 'modérée' | 'élevée' | 'extrême'
export const MONSTRES_MAX = 8
/** Taille visée quand une rencontre s'adapte au groupe. */
const TAILLE_VISEE = 6

/** Version d'une rencontre à partir d'un niveau de groupe. */
export interface Palier {
  depuis: number
  nom: string
  texte: string
  /** Du plus fort au plus faible : le premier qui tient dans le budget sert de noyau. */
  noyaux: string[][]
  renforts: string[]
}
export interface Rencontre { id: string; paliers: Palier[] }

export const RENCONTRES: Rencontre[] = [
  { id: 'embuscade', paliers: [
    { depuis: 1, nom: 'Embuscade sur la route', texte: 'Des gobelins et leurs loups sortent des fourrés.', noyaux: [['gobelin', 'loup']], renforts: ['gobelin-archer', 'gobelin', 'loup', 'chef-gobelin', 'ogre'] },
    { depuis: 5, nom: 'Les trolls des collines', texte: 'Des trolls affamés et tout ce qui les suit.', noyaux: [['troll']], renforts: ['ogre', 'chef-gobelin', 'manticore', 'troll', 'geant-collines'] },
    { depuis: 11, nom: 'Le raid des géants', texte: 'Plusieurs clans de géants ont fait alliance.', noyaux: [['geant-pierre']], renforts: ['troll', 'geant-collines', 'geant-pierre', 'geant-givre', 'geant-feu'] },
    { depuis: 17, nom: 'La brèche des démons', texte: 'Un portail s’est ouvert, et ils arrivent.', noyaux: [['hezrou']], renforts: ['hezrou', 'glabrezu', 'marilith', 'balor'] },
  ] },
  { id: 'crypte', paliers: [
    { depuis: 1, nom: 'La crypte oubliée', texte: 'Les morts se relèvent, lents mais tenaces.', noyaux: [['squelette', 'zombie']], renforts: ['squelette', 'zombie', 'goule'] },
    { depuis: 5, nom: 'Le mausolée profané', texte: 'Des guerriers morts gardent encore leur roi.', noyaux: [['necrophage', 'bleme']], renforts: ['goule', 'bleme', 'necrophage', 'momie', 'ame-en-peine', 'vampirien'] },
    { depuis: 11, nom: 'La cour du vampire', texte: 'Le maître des lieux reçoit, et il a soif.', noyaux: [['vampire'], ['vampirien', 'vampirien']], renforts: ['momie', 'ame-en-peine', 'vampirien'] },
    { depuis: 17, nom: 'Le trône de la liche', texte: 'Un savoir interdit, et ceux qui le protègent.', noyaux: [['liche'], ['seigneur-momie']], renforts: ['ame-en-peine', 'vampirien', 'vampire'] },
  ] },
  { id: 'pont', paliers: [
    { depuis: 1, nom: 'Le péage de l’ogre', texte: 'Un ogre tient le pont, des archers le couvrent.', noyaux: [['ogre']], renforts: ['gobelin-archer', 'chef-gobelin', 'ogre'] },
    { depuis: 5, nom: 'Le péage des géants', texte: 'Le pont a changé de maître, et le prix a monté.', noyaux: [['geant-pierre'], ['geant-collines']], renforts: ['chef-gobelin', 'ogre', 'manticore', 'geant-collines'] },
    { depuis: 11, nom: 'Le pont des golems', texte: 'Des gardiens de pierre et de fer barrent la route.', noyaux: [['golem-fer'], ['golem-pierre']], renforts: ['geant-collines', 'geant-pierre', 'golem-pierre'] },
    { depuis: 17, nom: 'La forge des géants', texte: 'Leurs colosses de fer ne dorment jamais.', noyaux: [['golem-fer']], renforts: ['geant-feu', 'golem-pierre', 'golem-fer'] },
  ] },
  { id: 'dragon', paliers: [
    { depuis: 1, nom: 'La grotte de givre', texte: 'Un jeune dragon et les gobelins qui le nourrissent.', noyaux: [['dragon-blanc']], renforts: ['gobelin', 'chef-gobelin', 'dragon-blanc'] },
    { depuis: 5, nom: 'Le nid du dragon', texte: 'Il a grandi, et son trésor aussi.', noyaux: [['jeune-dragon-rouge'], ['jeune-dragon-blanc'], ['dragon-blanc', 'dragon-blanc']], renforts: ['chef-gobelin', 'dragon-blanc', 'ogre'] },
    { depuis: 11, nom: 'L’antre du dragon', texte: 'Un dragon adulte, dans toute sa force.', noyaux: [['dragon-rouge-adulte'], ['dragon-blanc-adulte'], ['jeune-dragon-rouge']], renforts: ['jeune-dragon-blanc', 'geant-collines'] },
    { depuis: 17, nom: 'Le dragon des légendes', texte: 'Les chansons parlent de lui depuis des siècles.', noyaux: [['dragon-rouge-ancien'], ['dragon-blanc-ancien'], ['dragon-rouge-adulte']], renforts: ['jeune-dragon-blanc', 'jeune-dragon-rouge', 'geant-feu'] },
  ] },
]

/** Version de la rencontre qui correspond au niveau moyen du groupe. */
export function palierDe(r: Rencontre, niveaux: number[]): Palier {
  const moyen = Math.round(niveaux.reduce((s, n) => s + n, 0) / Math.max(1, niveaux.length))
  return r.paliers.findLast((x) => x.depuis <= moyen) ?? r.paliers[0]
}

/** Budget d'expérience par personnage du SRD (faible, modérée, élevée), niveaux 1 à 20. */
const BUDGETS = [
  [50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100],
  [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000],
]
/**
 * Part du budget gardée dans ce jeu. À haut niveau, tous les monstres sont à portée dès la première manche
 * et les fiches n'ont pas d'objets magiques : le budget entier donne des combats presque perdus d'avance.
 */
const part = (niveau: number) => (niveau < 5 ? 1 : niveau < 17 ? 0.8 : niveau < 20 ? 0.7 : 0.55)
const budget = (niveaux: number[], i: number) => niveaux.reduce((s, n) => s + BUDGETS[n - 1][i] * part(n), 0)
const experience = (monstres: string[]) => monstres.reduce((s, m) => s + PROFILS[m].xp, 0)

/** Nombre maximal d'un même monstre, pour varier les rencontres. */
function exemplaires(id: string, depuis: number) {
  const { xp } = PROFILS[id]
  if (depuis > 1) return xp >= 10000 ? 2 : 3
  return xp >= 400 ? 2 : xp >= 200 ? 3 : 4
}

export function difficulte(niveaux: number[], monstres: string[]): Difficulte {
  const xp = experience(monstres)
  return xp <= budget(niveaux, 0) ? 'faible' : xp <= budget(niveaux, 1) ? 'modérée' : xp <= budget(niveaux, 2) ? 'élevée' : 'extrême'
}

/** Complète le noyau d'une rencontre jusqu'au budget du groupe. Le plus faible noyau reste, même s'il le dépasse. */
export function composer(r: Rencontre, niveaux: number[], voulue: Difficulte): string[] {
  const { noyaux, renforts, depuis } = palierDe(r, niveaux)
  const total = voulue === 'extrême' ? budget(niveaux, 2) * 1.5 : budget(niveaux, ['faible', 'modérée', 'élevée'].indexOf(voulue))
  const liste = [...(noyaux.find((n) => experience(n) <= total) ?? noyaux.at(-1)!)]
  let reste = total - experience(liste)
  while (liste.length < (depuis > 1 ? TAILLE_VISEE : MONSTRES_MAX)) {
    const ideal = reste / Math.max(1, TAILLE_VISEE - liste.length)
    const nombre = (id: string) => liste.filter((x) => x === id).length
    const [choix] = renforts.filter((id) => PROFILS[id].xp <= reste && nombre(id) < exemplaires(id, depuis))
      .sort((a, b) => Math.abs(PROFILS[a].xp - ideal) - Math.abs(PROFILS[b].xp - ideal) || nombre(a) - nombre(b))
    if (!choix) break
    liste.push(choix)
    reste -= PROFILS[choix].xp
  }
  return liste
}

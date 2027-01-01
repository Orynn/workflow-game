import donnees from '../donnees/monstres.json'
import type { Terrain } from './terrain'
import type { AttaqueMonstre, Etat, Mods, PhaseMonstre, ProfilMonstre, TypeCoup, TypeMonstre } from './types'

const mods = (f: number, d: number, c: number, i: number, s: number, ch: number): Mods => ({ for: f, dex: d, con: c, int: i, sag: s, cha: ch })
/** Un mort-vivant ne dort pas et ne craint pas le poison. */
const mortVivant: Etat[] = ['empoisonne', 'endormi']
/** Un golem n'a ni souffle ni esprit. */
const golem: Etat[] = ['empoisonne', 'endormi', 'fascine', 'paralyse']

/** Rayon ardent (Scorching Ray) d'un dragon rouge : 3 rayons au niveau 2, 4 au niveau 3. */
const rayonArdent = (niveau: number, bonus: number): AttaqueMonstre => ({ nom: 'Rayon ardent', icone: 'fire-ray', type: 'distance', magie: true, niveau, nombre: 1 + niveau, bonus, des: 7, plus: 0, element: { degats: 'feu' }, poids: 1 })
/** Injonction (Command) : le héros tombe à terre. */
const injonction = (dd: number): AttaqueMonstre => ({ nom: 'Injonction', icone: 'sonic-screech', type: 'souffle', magie: true, niveau: 2, nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: 'sag', dd }, seul: true, surTouche: { etat: 'aTerre', duree: null }, poids: 1 })

/** Caractéristiques reprises du SRD 5.2.1 (CC-BY-4.0) ; dégâts moyens. */
const ECRITS: ProfilMonstre[] = [
  {
    id: 'gobelin', srd: 'Goblin Warrior', fp: '1/4', cache: { dd: 15, bonus: 6 }, nom: 'Gobelin', icone: 'goblin', ca: 15, pv: 10, xp: 50, rang: 'avant', type: 'fee', sauvegardes: mods(-1, 2, 0, 0, -1, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Fragile mais difficile à toucher. Frappe plus fort avec l’avantage.',
    attaques: [{ nom: 'Cimeterre', icone: 'crossed-swords', type: 'melee', nombre: 1, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 1 }],
  },
  {
    id: 'gobelin-archer', srd: 'Goblin Warrior', fp: '1/4', cache: { dd: 15, bonus: 6 }, nom: 'Gobelin archer', icone: 'goblin-head', ca: 15, pv: 10, xp: 50, rang: 'arriere', type: 'fee', sauvegardes: mods(-1, 2, 0, 0, -1, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Tire depuis l’arrière sur n’importe quel héros.',
    attaques: [{ nom: 'Arc court', icone: 'bow-arrow', type: 'distance', nombre: 1, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 1 }],
  },
  {
    id: 'chef-gobelin', srd: 'Goblin Boss', fp: '1', cache: { dd: 15, bonus: 6 }, redirige: true, nom: 'Chef gobelin', icone: 'troll', ca: 17, pv: 21, xp: 200, rang: 'avant', type: 'fee', sauvegardes: mods(0, 2, 0, 0, -1, 0),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Deux attaques par manche.',
    attaques: [
      { nom: 'Cimeterres', icone: 'crossed-swords', type: 'melee', nombre: 2, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 3 },
      { nom: 'Arc court', icone: 'bow-arrow', type: 'distance', nombre: 2, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 1 },
    ],
  },
  {
    id: 'loup', srd: 'Wolf', fp: '1/4', nom: 'Loup', icone: 'wolf-head', ca: 12, pv: 11, xp: 50, rang: 'avant', type: 'bete', sauvegardes: mods(2, 2, 1, -4, 1, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], trait: 'meute', description: 'Avantage si un autre monstre est à l’avant. Sa morsure met à terre.',
    attaques: [{ nom: 'Morsure', icone: 'fangs', type: 'melee', nombre: 1, bonus: 4, des: 3.5, plus: 2, surTouche: { etat: 'aTerre', duree: null }, poids: 1 }],
  },
  {
    id: 'squelette', srd: 'Skeleton', fp: '1/4', nom: 'Squelette', icone: 'skeleton', ca: 14, pv: 13, xp: 50, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(0, 3, 2, -2, -1, -3),
    immunites: ['poison'], vulnerabilites: ['contondant'], immunitesEtats: mortVivant, description: 'Précis à l’épée comme à l’arc.',
    attaques: [
      { nom: 'Épée courte', icone: 'crossed-swords', type: 'melee', nombre: 1, bonus: 5, des: 3.5, plus: 3, poids: 3 },
      { nom: 'Arc court', icone: 'bow-arrow', type: 'distance', nombre: 1, bonus: 5, des: 3.5, plus: 3, poids: 1 },
    ],
  },
  {
    id: 'zombie', srd: 'Zombie', fp: '1/4', nom: 'Zombie', icone: 'shambling-zombie', ca: 8, pv: 15, xp: 50, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(1, -2, 3, -4, 0, -3),
    immunites: ['poison'], vulnerabilites: [], immunitesEtats: mortVivant, trait: 'robuste', description: 'Facile à toucher, mais peut se relever avec 1 PV sauf critique ou dégâts radiants.',
    attaques: [{ nom: 'Coup', icone: 'fist', type: 'melee', nombre: 1, bonus: 3, des: 4.5, plus: 1, poids: 1 }],
  },
  {
    id: 'goule', srd: 'Ghoul', fp: '1', nom: 'Goule', icone: 'bestial-fangs', ca: 12, pv: 22, xp: 200, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(1, 2, 0, -2, 0, -2),
    immunites: ['poison'], vulnerabilites: [], immunitesEtats: mortVivant, description: 'Rapide et vorace : deux morsures par manche.',
    attaques: [
      { nom: 'Morsures', icone: 'fangs', type: 'melee', nombre: 2, bonus: 4, des: 7, plus: 2, element: { des: 3.5, degats: 'necrotique' }, poids: 5 },
      // Une sauvegarde de Constitution (DD 10) évite d'être paralysé jusqu'à la fin de son prochain tour (entravé, comme tout état de ce genre).
      { nom: 'Griffe', icone: 'claw-slashes', type: 'melee', nombre: 1, bonus: 4, des: 2.5, plus: 2, surTouche: { etat: 'entrave', duree: 1, sauvegarde: { carac: 'con', dd: 10 } }, poids: 1 },
    ],
  },
  {
    id: 'ogre', srd: 'Ogre', fp: '2', nom: 'Ogre', icone: 'ogre', ca: 11, pv: 68, xp: 450, rang: 'avant', type: 'geant', sauvegardes: mods(4, -1, 3, -3, -2, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Beaucoup de PV et des coups dévastateurs.',
    attaques: [
      { nom: 'Massue', icone: 'bone-mace', type: 'melee', nombre: 1, bonus: 6, des: 9, plus: 4, poids: 3 },
      { nom: 'Javelot', icone: 'thrown-spear', type: 'distance', nombre: 1, bonus: 6, des: 7, plus: 4, poids: 1 },
    ],
  },
  {
    id: 'dragon-blanc', srd: 'White Dragon Wyrmling', fp: '2', nom: 'Dragonnet blanc', icone: 'dragon-head', ca: 16, pv: 32, xp: 450, rang: 'avant', type: 'dragon', sauvegardes: mods(2, 2, 2, -3, 2, 0),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], description: 'Son souffle glacial frappe tout un rang.',
    attaques: [
      { nom: 'Griffes', icone: 'claw-slashes', type: 'melee', nombre: 2, bonus: 4, des: 7, plus: 2, element: { des: 2.5, degats: 'froid' }, poids: 1 },
      { nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 22.5, plus: 0, sauvegarde: { carac: 'con', dd: 12 }, recharge: 1 / 3, element: { degats: 'froid' }, poids: 2 },
    ],
  },
  {
    id: 'manticore', srd: 'Manticore', fp: '3', nom: 'Manticore', icone: 'spiked-dragon-head', ca: 14, pv: 68, xp: 700, rang: 'avant', type: 'bete', sauvegardes: mods(3, 3, 3, -2, 1, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Griffes de près, volée de piquants de loin.',
    attaques: [
      { nom: 'Griffes', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 5, des: 4.5, plus: 3, poids: 2 },
      { nom: 'Piquants', icone: 'spiked-tail', type: 'distance', nombre: 3, bonus: 5, des: 4.5, plus: 3, poids: 1 },
    ],
  },
  {
    id: 'bleme', srd: 'Ghast', fp: '2', puanteur: { carac: 'con', dd: 10, unique: true }, nom: 'Blême', icone: 'ghost', ca: 13, pv: 36, xp: 450, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(3, 3, 0, 0, 2, -1),
    immunites: ['poison'], resistances: ['necrotique'], vulnerabilites: [], immunitesEtats: [...mortVivant, 'fascine'], description: 'Cousin affamé de la goule. Ses griffes engourdissent.',
    attaques: [
      { nom: 'Morsure', icone: 'fangs', type: 'melee', nombre: 1, bonus: 5, des: 13.5, plus: 3, element: { des: 9, degats: 'necrotique' }, poids: 1 },
      { nom: 'Griffes', icone: 'claw-slashes', type: 'melee', nombre: 1, bonus: 5, des: 7, plus: 3, surTouche: { etat: 'entrave', duree: 1, sauvegarde: { carac: 'con', dd: 10 } }, poids: 1 },
    ],
  },
  {
    id: 'necrophage', srd: 'Wight', fp: '3', nom: 'Nécrophage', icone: 'skeletal-hand', ca: 14, pv: 82, xp: 700, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(2, 2, 3, 0, 1, 2),
    immunites: ['poison'], resistances: ['necrotique'], vulnerabilites: [], immunitesEtats: mortVivant, description: 'Guerrier mort-vivant, aussi sûr à l’épée qu’à l’arc.',
    attaques: [
      { nom: 'Épée nécrotique', icone: 'crossed-swords', type: 'melee', nombre: 2, bonus: 4, des: 9, plus: 2, element: { des: 4.5, degats: 'necrotique' }, poids: 2 },
      { nom: 'Arc nécrotique', icone: 'bow-arrow', type: 'distance', nombre: 2, bonus: 4, des: 9, plus: 2, element: { des: 4.5, degats: 'necrotique' }, poids: 1 },
      // Le SRD : une Absorption de vie à la place d'une des deux attaques ; ici, une manche sur sa propre action.
      { nom: 'Absorption de vie', icone: 'death-zone', type: 'souffle', seul: true, proche: true, toutOuRien: true, nombre: 1, bonus: 0, des: 6.5, plus: 0, element: { degats: 'necrotique' }, sauvegarde: { carac: 'con', dd: 13 }, drain: {}, poids: 1 },
    ],
  },
  {
    id: 'momie', srd: 'Mummy', fp: '3', simplifie: ['Drain'], nom: 'Momie', icone: 'mummy-head', ca: 11, pv: 58, xp: 700, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(3, -1, 2, -2, 3, 1),
    immunites: ['necrotique', 'poison'], vulnerabilites: ['feu'], immunitesEtats: [...mortVivant, 'fascine', 'paralyse'], description: 'Lente, mais son poing pourrit la chair. Craint le feu.',
    attaques: [
      { nom: 'Poing putréfiant', icone: 'fist', type: 'melee', nombre: 2, bonus: 5, des: 16, plus: 3, element: { des: 10.5, degats: 'necrotique' }, surTouche: { etat: 'maudit', duree: null }, sansSoin: true, puis: [1], poids: 2 },
      { nom: 'Regard terrifiant', icone: 'evil-eyes', type: 'souffle', seul: true, nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: 'sag', dd: 11 }, recharge: 1 / 3, surTouche: { etat: 'effraye', duree: 1 }, ensuite: true, poids: 1 },
    ],
  },
  {
    id: 'ame-en-peine', srd: 'Wraith', fp: '5', leve: { profil: 'specter', max: 7 }, nom: 'Âme-en-peine', icone: 'spectre', ca: 13, pv: 67, xp: 1800, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(-2, 3, 3, 1, 2, 2),
    immunites: ['necrotique', 'poison'], resistances: ['acide', 'arme', 'contondant', 'feu', 'froid'], vulnerabilites: [], immunitesEtats: [...mortVivant, 'aTerre', 'entrave', 'fascine', 'paralyse'], description: 'Sans corps : les armes et le feu ne lui font que la moitié des dégâts.',
    attaques: [
      { nom: 'Absorption de vie', icone: 'spectre', type: 'melee', nombre: 1, bonus: 6, des: 18, plus: 3, element: { degats: 'necrotique' }, drain: {}, poids: 1 },
    ],
  },
  {
    id: 'vampirien', srd: 'Vampire Spawn', fp: '5', nom: 'Vampirien', icone: 'vampire-cape', ca: 16, pv: 90, xp: 1800, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(3, 6, 3, 0, 3, 1),
    immunites: [], resistances: ['necrotique'], vulnerabilites: [], immunitesEtats: [], description: 'Serviteur d’un vampire, rapide et résistant.',
    attaques: [
      // Le SRD : deux griffes qui agrippent, puis la morsure.
      { nom: 'Griffe', icone: 'claw-slashes', type: 'melee', nombre: 2, bonus: 6, des: 5, plus: 3, prise: { genre: 'etreinte', libere: 13, agrippe: true }, puis: [1], poids: 1 },
      // Le SRD : seulement sur une cible consentante, agrippée, neutralisée ou entravée ; PV maximum de la cible réduits des dégâts nécrotiques, PV rendus au vampirien.
      { nom: 'Morsure', icone: 'fangs', type: 'souffle', seul: true, proche: true, toutOuRien: true, nombre: 1, bonus: 0, des: 16, plus: 0, element: { des: 10.5, degats: 'necrotique' }, sauvegarde: { carac: 'con', dd: 14 }, drain: { rend: true }, siEntrave: true, ensuite: true, poids: 1 },
    ],
  },
  {
    id: 'vampire', srd: 'Vampire', fp: '13', nom: 'Vampire', icone: 'vampire-dracula', ca: 16, pv: 195, xp: 10000, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(4, 9, 9, 3, 7, 9),
    immunites: [], resistances: ['necrotique'], vulnerabilites: [], immunitesEtats: [], legendaire: {
      volontes: 3, coups: 3,
      // Le SRD : se déplace de la moitié de sa vitesse et fait une Frappe funeste ; le déplacement n'est pas joué.
      actions: [{ nom: 'Frappe immortelle', srd: 'Deathless Strike', sort: { nom: 'Frappe funeste', icone: 'fangs', type: 'melee', nombre: 1, bonus: 9, des: 11.5, plus: 4, element: { des: 7, degats: 'necrotique' }, prise: { genre: 'etreinte', libere: 14, agrippe: true }, poids: 1 } }],
    }, description: 'Seigneur de la nuit. Frappe encore entre vos tours.',
    attaques: [
      // Le SRD : deux frappes qui agrippent, puis la morsure.
      { nom: 'Frappe funeste', icone: 'fangs', type: 'melee', nombre: 2, bonus: 9, des: 11.5, plus: 4, element: { des: 7, degats: 'necrotique' }, prise: { genre: 'etreinte', libere: 14, agrippe: true }, puis: [1], poids: 1 },
      // Le SRD : seulement sur une cible consentante, agrippée, neutralisée ou entravée ; PV maximum de la cible réduits des dégâts nécrotiques, PV rendus au vampire.
      { nom: 'Morsure', icone: 'fangs', type: 'souffle', seul: true, proche: true, toutOuRien: true, nombre: 1, bonus: 0, des: 20, plus: 0, element: { des: 13.5, degats: 'necrotique' }, sauvegarde: { carac: 'con', dd: 17 }, drain: { rend: true }, siEntrave: true, ensuite: true, poids: 1 },
      // Le SRD (Charm, action bonus, recharge 5–6) : Charme-personne (DD 17, Sagesse) pendant 24 heures, donc jusqu'à la mort du vampire. Même état que les autres charmes des monstres ; il se lance au début du tour sans coûter l'attaque (`jouerBonus`).
      { nom: 'Charme', icone: 'evil-eyes', type: 'souffle', magie: true, niveau: 1, seul: true, actionBonus: true, nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: 'sag', dd: 17 }, surTouche: { etat: 'gene', duree: null, charme: true, jusquaMort: true }, recharge: 1 / 3, poids: 1 },
    ],
    phases: [{ sous: 0.5, id: 'brume', nom: 'Forme de brume', regeneration: 20 }],
  },
  {
    id: 'seigneur-momie', srd: 'Mummy Lord', fp: '15', simplifie: ['Drain', 'Whirlwind of Sand'], nom: 'Seigneur momie', icone: 'pharoah', ca: 17, pv: 187, xp: 13000, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(4, 0, 3, 5, 9, 3),
    immunites: ['necrotique', 'poison'], vulnerabilites: ['feu'], immunitesEtats: [...mortVivant, 'fascine', 'paralyse'], resistanceMagie: true, legendaire: {
      volontes: 3, coups: 3,
      // Regard terrifiant et Poing putréfiant sont les attaques 4 et 0 ci-dessous.
      actions: [{ nom: 'Regard', srd: 'Glare', attaque: 4, unParTour: true }, { nom: 'Frappe nécrotique', srd: 'Necrotic Strike', attaque: 0 }],
    }, description: 'Roi maudit, protégé contre la magie. Craint le feu.',
    attaques: [
      // Le SRD : un Poing putréfiant ou une Énergie négative, puis le Regard terrifiant dans la même manche.
      { nom: 'Poing putréfiant', icone: 'fist', type: 'melee', nombre: 1, bonus: 9, des: 21.5, plus: 4, element: { des: 10.5, degats: 'necrotique' }, surTouche: { etat: 'maudit', duree: null }, sansSoin: true, puis: [4], poids: 2 },
      { nom: 'Énergie négative', icone: 'death-zone', type: 'distance', nombre: 1, bonus: 9, des: 21, plus: 4, element: { degats: 'necrotique' }, puis: [4], poids: 1 },
      { nom: 'Contamination', icone: 'death-zone', type: 'souffle', magie: true, niveau: 6, nombre: 1, bonus: 0, des: 49, plus: 0, sauvegarde: { carac: 'con', dd: 17 }, element: { degats: 'necrotique' }, fois: 1, seul: true, poids: 1 },
      { nom: 'Fléau d’insectes', icone: 'bee', type: 'souffle', magie: true, niveau: 7, nombre: 1, bonus: 0, des: 33, plus: 0, sauvegarde: { carac: 'con', dd: 17 }, fois: 1, poids: 1 },
      { nom: 'Regard terrifiant', icone: 'evil-eyes', type: 'souffle', seul: true, nombre: 1, bonus: 0, des: 25, plus: 0, sauvegarde: { carac: 'sag', dd: 17 }, toutOuRien: true, element: { degats: 'psychique' }, surTouche: { etat: 'entrave', duree: 1 }, ensuite: true, poids: 1 },
      { nom: 'Dissipation de la magie', icone: 'cancel', type: 'soutien', magie: true, niveau: 3, nombre: 1, bonus: 0, des: 0, plus: 0, dissipe: true, poids: 1 },
    ],
    phases: [{ sous: 0.5, id: 'sarcophages', nom: 'Sarcophages ouverts', invoque: { profil: 'momie', nombre: 2 } }],
  },
  {
    id: 'liche', srd: 'Lich', fp: '21', contresort: { dd: 20 }, nom: 'Liche', icone: 'crowned-skull', ca: 20, pv: 315, xp: 33000, rang: 'arriere', type: 'mort-vivant', sauvegardes: mods(0, 10, 10, 12, 9, 3),
    immunites: ['necrotique', 'poison'], resistances: ['foudre', 'froid'], vulnerabilites: [], immunitesEtats: [...mortVivant, 'fascine', 'paralyse'], legendaire: {
      volontes: 4, coups: 1,
      // Rupture vitale (Disrupt Life) est l'attaque 1 ci-dessous. Téléportation mortelle : les héros proches de l'endroit quitté, sans sauvegarde.
      actions: [
        { nom: 'Téléportation mortelle', srd: 'Deathly Teleport', sort: { nom: 'Téléportation mortelle', icone: 'death-zone', type: 'souffle', proche: true, nombre: 1, bonus: 0, des: 11, plus: 0, element: { degats: 'necrotique' }, poids: 1 } },
        { nom: 'Rupture vitale', srd: 'Disrupt Life', attaque: 1, unParTour: true },
      ],
    }, parade: 5, bouclier: true, description: 'Mage immortel. Ses sorts atteignent n’importe qui.',
    attaques: [
      { nom: 'Éclat occulte', icone: 'bolt-spell-cast', type: 'distance', nombre: 3, bonus: 12, des: 26, plus: 5, element: { degats: 'force' }, poids: 3 },
      { nom: 'Rupture vitale', icone: 'death-zone', type: 'souffle', magie: true, nombre: 1, bonus: 0, des: 31.5, plus: 0, niveau: 9, sauvegarde: { carac: 'con', dd: 20 }, recharge: 1 / 2, element: { degats: 'necrotique' }, poids: 1 },
      { nom: 'Boule de feu', icone: 'fireball', type: 'souffle', magie: true, niveau: 5, nombre: 1, bonus: 0, des: 35, plus: 0, sauvegarde: { carac: 'dex', dd: 20 }, element: { degats: 'feu' }, poids: 1 },
      { nom: 'Chaîne d’éclairs', icone: 'lightning-tree', type: 'souffle', magie: true, niveau: 6, nombre: 1, bonus: 0, des: 45, plus: 0, sauvegarde: { carac: 'dex', dd: 20 }, element: { degats: 'foudre' }, fois: 1, poids: 1 },
      { nom: 'Doigt de mort', icone: 'death-zone', type: 'souffle', magie: true, niveau: 7, nombre: 1, bonus: 0, des: 61.5, plus: 0, sauvegarde: { carac: 'con', dd: 20 }, element: { degats: 'necrotique' }, fois: 1, seul: true, poids: 1 },
      { nom: 'Mot de pouvoir mortel', icone: 'death-skull', type: 'souffle', magie: true, niveau: 9, nombre: 1, bonus: 0, des: 78, plus: 0, element: { degats: 'psychique' }, fois: 1, seul: true, poids: 1 },
      { nom: 'Dissipation de la magie', icone: 'cancel', type: 'soutien', magie: true, niveau: 3, nombre: 1, bonus: 0, des: 0, plus: 0, dissipe: true, poids: 1 },
    ],
    phases: [{
      sous: 0.65, id: 'releve', nom: 'Les morts se relèvent', invoque: { profil: 'ame-en-peine', nombre: 2 },
    }, {
      sous: 0.35, id: 'phylactere', nom: 'Phylactère', ca: 2, soin: 0.1,
      attaques: [{ nom: 'Terreur', icone: 'evil-eyes', type: 'souffle', magie: true, niveau: 3, nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: 'sag', dd: 20 }, surTouche: { etat: 'effraye', duree: 2 }, poids: 2 }],
    }],
  },
  {
    id: 'troll', srd: 'Troll', fp: '5', membre: { profil: 'troll-limb', seuil: 15, fois: 4 }, nom: 'Troll', icone: 'troll', ca: 15, pv: 94, xp: 1800, rang: 'avant', type: 'geant', sauvegardes: mods(4, 1, 5, -2, -1, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], regeneration: 15, description: 'Regagne 15 PV par manche, sauf s’il a été brûlé par le feu ou l’acide.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 7, des: 7, plus: 4, poids: 1 },
    ],
  },
  {
    id: 'geant-collines', srd: 'Hill Giant', fp: '5', nom: 'Géant des collines', icone: 'giant', ca: 13, pv: 105, xp: 1800, rang: 'avant', type: 'geant', sauvegardes: mods(5, -1, 4, -3, -1, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Son gourdin jette les héros à terre.',
    attaques: [
      { nom: 'Gourdin', icone: 'bone-mace', type: 'melee', nombre: 2, bonus: 8, des: 13.5, plus: 5, surTouche: { etat: 'aTerre', duree: null }, poids: 2 },
      { nom: 'Jet d’ordures', icone: 'thrown-charcoal', type: 'distance', nombre: 2, bonus: 8, des: 11, plus: 5, surTouche: { etat: 'empoisonne', duree: 1 }, poids: 1 },
    ],
  },
  {
    id: 'geant-pierre', srd: 'Stone Giant', fp: '7', detourne: { reduit: 11, dd: 17, force: 11, recharge: 1 / 3 }, nom: 'Géant de pierre', icone: 'rock-golem', ca: 17, pv: 126, xp: 2900, rang: 'avant', type: 'geant', sauvegardes: mods(6, 5, 8, 0, 4, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Patient et précis. Ses rochers renversent.',
    attaques: [
      { nom: 'Massue de pierre', icone: 'bone-mace', type: 'melee', nombre: 2, bonus: 9, des: 16.5, plus: 6, poids: 2 },
      { nom: 'Rocher', icone: 'falling-boulder', type: 'distance', nombre: 2, bonus: 9, des: 9, plus: 6, surTouche: { etat: 'aTerre', duree: null }, poids: 1 },
    ],
  },
  {
    id: 'geant-givre', srd: 'Frost Giant', fp: '8', cri: { des: 2, plus: 5, recharge: 1 / 3 }, nom: 'Géant du givre', icone: 'barbarian', ca: 15, pv: 149, xp: 3900, rang: 'avant', type: 'geant', sauvegardes: mods(6, -1, 8, -1, 3, 4),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], description: 'Pillard des glaces, à la hache comme à l’arc.',
    attaques: [
      { nom: 'Hache de givre', icone: 'battle-axe', type: 'melee', nombre: 2, bonus: 9, des: 22, plus: 6, element: { des: 9, degats: 'froid' }, poids: 2 },
      { nom: 'Grand arc', icone: 'bow-arrow', type: 'distance', nombre: 2, bonus: 9, des: 18, plus: 6, element: { des: 7, degats: 'froid' }, poids: 1 },
    ],
  },
  {
    id: 'geant-feu', srd: 'Fire Giant', fp: '9', nom: 'Géant du feu', icone: 'fire-shield', ca: 18, pv: 162, xp: 5000, rang: 'avant', type: 'geant', sauvegardes: mods(7, 3, 10, 0, 2, 5),
    immunites: ['feu'], vulnerabilites: [], immunitesEtats: [], description: 'Forgeron en armure lourde, à l’épée enflammée.',
    attaques: [
      { nom: 'Épée de flammes', icone: 'flaming-claw', type: 'melee', nombre: 2, bonus: 11, des: 24.5, plus: 7, element: { des: 10.5, degats: 'feu' }, poids: 2 },
      { nom: 'Lancer de marteau', icone: 'warhammer', type: 'distance', nombre: 2, bonus: 11, des: 21, plus: 7, surTouche: { etat: 'gene', duree: null }, element: { des: 4.5, degats: 'feu' }, poids: 1 },
    ],
  },
  {
    id: 'golem-pierre', srd: 'Stone Golem', fp: '10', nom: 'Golem de pierre', icone: 'stone-tower', ca: 18, pv: 220, xp: 5900, rang: 'avant', type: 'artificiel', sauvegardes: mods(6, -1, 5, -4, 0, -5),
    immunites: ['poison', 'psychique'], vulnerabilites: [], immunitesEtats: golem, resistanceMagie: true, description: 'Statue animée, protégée contre la magie.',
    attaques: [
      { nom: 'Coup', icone: 'fist', type: 'melee', nombre: 2, bonus: 10, des: 18, plus: 6, element: { des: 9, degats: 'force' }, poids: 2 },
      { nom: 'Trait de force', icone: 'bolt-spell-cast', type: 'distance', nombre: 2, bonus: 9, des: 22, plus: 0, element: { degats: 'force' }, poids: 1 },
      // Slow (recharge 5-6) : le sort Lenteur, DD 17 ; la sauvegarde est de Sagesse, comme dans le sort. Un rang entier, une sauvegarde retentée à la fin de chaque tour.
      { nom: 'Lenteur', icone: 'snail', type: 'souffle', magie: true, niveau: 3, nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: 'sag', dd: 17 }, surTouche: { etat: 'ralenti', duree: null, repete: true }, recharge: 1 / 3, poids: 1 },
    ],
  },
  {
    id: 'golem-fer', srd: 'Iron Golem', fp: '16', absorbe: ['feu'], nom: 'Golem de fer', icone: 'robot-golem', ca: 20, pv: 252, xp: 15000, rang: 'avant', type: 'artificiel', sauvegardes: mods(7, -1, 5, -4, 0, -5),
    immunites: ['poison', 'psychique'], vulnerabilites: [], immunitesEtats: golem, resistanceMagie: true, description: 'Colosse de métal. Son souffle empoisonné frappe tout un rang.',
    attaques: [
      { nom: 'Bras tranchant', icone: 'battered-axe', type: 'melee', nombre: 2, bonus: 12, des: 24, plus: 7, element: { des: 10.5, degats: 'feu' }, poids: 2 },
      { nom: 'Trait ardent', icone: 'fire-ray', type: 'distance', nombre: 2, bonus: 10, des: 36, plus: 0, element: { degats: 'feu' }, poids: 1 },
      { nom: 'Souffle empoisonné', icone: 'poison-cloud', type: 'souffle', nombre: 1, bonus: 0, des: 55, plus: 0, sauvegarde: { carac: 'con', dd: 18 }, recharge: 1 / 6, element: { degats: 'poison' }, poids: 2 },
    ],
    phases: [{ sous: 0.5, id: 'forge', nom: 'Cœur de forge', regeneration: 15 }],
  },
  {
    id: 'jeune-dragon-blanc', srd: 'Young White Dragon', fp: '6', nom: 'Jeune dragon blanc', icone: 'dragon-head', ca: 17, pv: 123, xp: 2300, rang: 'avant', type: 'dragon', sauvegardes: mods(4, 3, 4, -2, 3, 1),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], description: 'Chasseur des glaces au souffle glacial.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 7, des: 7.5, plus: 4, element: { des: 2.5, degats: 'froid' }, poids: 2 },
      { nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 40.5, plus: 0, sauvegarde: { carac: 'con', dd: 15 }, recharge: 1 / 3, element: { degats: 'froid' }, poids: 2 },
    ],
  },
  {
    id: 'jeune-dragon-rouge', srd: 'Young Red Dragon', fp: '10', nom: 'Jeune dragon rouge', icone: 'sea-dragon', ca: 18, pv: 178, xp: 5900, rang: 'avant', type: 'dragon', sauvegardes: mods(6, 4, 5, 2, 4, 4),
    immunites: ['feu'], vulnerabilites: [], immunitesEtats: [], description: 'Arrogant et vorace. Son souffle brûle tout un rang.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 10, des: 10.5, plus: 6, element: { des: 3.5, degats: 'feu' }, poids: 2 },
      { nom: 'Souffle de feu', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 56, plus: 0, sauvegarde: { carac: 'dex', dd: 17 }, recharge: 1 / 3, element: { degats: 'feu' }, poids: 2 },
    ],
  },
  {
    id: 'dragon-blanc-adulte', srd: 'Adult White Dragon', fp: '13', nom: 'Dragon blanc adulte', icone: 'dragon-head', ca: 18, pv: 200, xp: 10000, rang: 'avant', type: 'dragon', sauvegardes: mods(6, 5, 6, -1, 6, 1),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], legendaire: {
      volontes: 3, coups: 3,
      // Le SRD : Bond se déplace d'abord, Éclat de givre met la vitesse à 0. Sans déplacement libre, ces deux parties n'ont pas d'usage ici.
      actions: [
        { nom: 'Bond', srd: 'Pounce', sort: { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 1, bonus: 11, des: 11.5, plus: 6, element: { des: 4.5, degats: 'froid' }, poids: 1 } },
        { nom: 'Éclat de givre', srd: 'Freezing Burst', sort: { nom: 'Éclat de givre', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 7, plus: 0, element: { degats: 'froid' }, sauvegarde: { carac: 'con', dd: 14 }, toutOuRien: true, poids: 1 }, unParTour: true },
      ],
    }, description: 'Terreur des sommets. Frappe encore entre vos tours.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 11, des: 11.5, plus: 6, element: { des: 4.5, degats: 'froid' }, poids: 2 },
      { nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 54, plus: 0, sauvegarde: { carac: 'con', dd: 19 }, recharge: 1 / 3, element: { degats: 'froid' }, poids: 2 },
    ],
    phases: [{
      sous: 0.5, id: 'blizzard', nom: 'Blizzard',
      attaques: [{ nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 54, plus: 0, sauvegarde: { carac: 'con', dd: 19 }, element: { degats: 'froid' }, poids: 2 }],
    }],
  },
  {
    id: 'dragon-rouge-adulte', srd: 'Adult Red Dragon', fp: '17', nom: 'Dragon rouge adulte', icone: 'sea-dragon', ca: 19, pv: 256, xp: 18000, rang: 'avant', type: 'dragon', sauvegardes: mods(8, 6, 7, 3, 7, 6),
    immunites: ['feu'], vulnerabilites: [], immunitesEtats: [], legendaire: {
      volontes: 3, coups: 3,
      actions: [
        { nom: 'Rayons de feu', srd: 'Fiery Rays', sort: rayonArdent(2, 11), unParTour: true },
        { nom: 'Présence impérieuse', srd: 'Commanding Presence', sort: injonction(19), unParTour: true },
        { nom: 'Bond', srd: 'Pounce', sort: { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 1, bonus: 14, des: 10.5, plus: 8, element: { des: 5, degats: 'feu' }, poids: 1 } },
      ],
    }, description: 'Tyran des volcans. Frappe encore entre vos tours.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 14, des: 10.5, plus: 8, element: { des: 5, degats: 'feu' }, poids: 2 },
      { nom: 'Souffle de feu', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 59.5, plus: 0, sauvegarde: { carac: 'dex', dd: 21 }, recharge: 1 / 3, element: { degats: 'feu' }, poids: 2 },
      { nom: 'Boule de feu', icone: 'fireball', type: 'souffle', magie: true, niveau: 3, nombre: 1, bonus: 0, des: 28, plus: 0, sauvegarde: { carac: 'dex', dd: 20 }, element: { degats: 'feu' }, fois: 1, poids: 1 },
    ],
    phases: [{
      sous: 0.5, id: 'fureur', nom: 'Fureur',
      attaques: [{ nom: 'Souffle de feu', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 59.5, plus: 0, sauvegarde: { carac: 'dex', dd: 21 }, element: { degats: 'feu' }, poids: 3 }],
    }],
  },
  {
    id: 'dragon-blanc-ancien', srd: 'Ancient White Dragon', fp: '20', nom: 'Dragon blanc ancien', icone: 'dragon-head', ca: 20, pv: 333, xp: 25000, rang: 'avant', type: 'dragon', sauvegardes: mods(8, 6, 8, 0, 7, 4),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], legendaire: {
      volontes: 4, coups: 3,
      actions: [
        { nom: 'Bond', srd: 'Pounce', sort: { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 1, bonus: 14, des: 16, plus: 8, element: { des: 7, degats: 'froid' }, poids: 1 } },
        { nom: 'Éclat de givre', srd: 'Freezing Burst', sort: { nom: 'Éclat de givre', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 14, plus: 0, element: { degats: 'froid' }, sauvegarde: { carac: 'con', dd: 20 }, toutOuRien: true, poids: 1 }, unParTour: true },
      ],
    }, description: 'Des siècles de chasse et de froid.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 14, des: 16, plus: 8, element: { des: 7, degats: 'froid' }, poids: 2 },
      { nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 63, plus: 0, sauvegarde: { carac: 'con', dd: 22 }, recharge: 1 / 3, element: { degats: 'froid' }, poids: 2 },
    ],
    phases: [{
      sous: 0.5, id: 'givre', nom: 'Givre', ca: 1,
      attaques: [{ nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 63, plus: 0, sauvegarde: { carac: 'con', dd: 22 }, element: { degats: 'froid' }, poids: 4 }],
    }],
  },
  {
    id: 'dragon-rouge-ancien', srd: 'Ancient Red Dragon', fp: '24', nom: 'Dragon rouge ancien', icone: 'sea-dragon', ca: 22, pv: 507, xp: 62000, rang: 'avant', type: 'dragon', sauvegardes: mods(10, 7, 9, 4, 9, 8),
    immunites: ['feu'], vulnerabilites: [], immunitesEtats: [], legendaire: {
      volontes: 4, coups: 3,
      actions: [
        { nom: 'Rayons de feu', srd: 'Fiery Rays', sort: rayonArdent(3, 15), unParTour: true },
        { nom: 'Présence impérieuse', srd: 'Commanding Presence', sort: injonction(23), unParTour: true },
        { nom: 'Bond', srd: 'Pounce', sort: { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 1, bonus: 17, des: 19.5, plus: 10, element: { des: 10.5, degats: 'feu' }, poids: 1 } },
      ],
    }, description: 'La plus terrible des créatures ailées.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 17, des: 19.5, plus: 10, element: { des: 10.5, degats: 'feu' }, poids: 2 },
      { nom: 'Souffle de feu', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 91, plus: 0, sauvegarde: { carac: 'dex', dd: 24 }, recharge: 1 / 3, element: { degats: 'feu' }, poids: 2 },
      { nom: 'Boule de feu', icone: 'fireball', type: 'souffle', magie: true, niveau: 6, nombre: 1, bonus: 0, des: 38.5, plus: 0, sauvegarde: { carac: 'dex', dd: 23 }, element: { degats: 'feu' }, fois: 1, poids: 1 },
    ],
    phases: [{
      sous: 0.5, id: 'furie', nom: 'Furie',
      attaques: [{ nom: 'Souffle de feu', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 91, plus: 0, sauvegarde: { carac: 'dex', dd: 24 }, element: { degats: 'feu' }, poids: 4 }],
    }],
  },
  {
    id: 'hezrou', srd: 'Hezrou', fp: '8', puanteur: { carac: 'con', dd: 16 }, nom: 'Hezrou', icone: 'toad-teeth', ca: 18, pv: 157, xp: 3900, rang: 'avant', type: 'fielon', sauvegardes: mods(7, 3, 8, -3, 4, 1),
    immunites: ['poison'], resistances: ['feu', 'foudre', 'froid'], vulnerabilites: [], immunitesEtats: ['empoisonne'], resistanceMagie: true, description: 'Démon crapaud, protégé contre la magie.',
    attaques: [
      { nom: 'Lacération', icone: 'claw-slashes', type: 'melee', nombre: 3, bonus: 7, des: 11.5, plus: 4, element: { des: 9, degats: 'poison' }, poids: 1 },
    ],
  },
  {
    id: 'glabrezu', srd: 'Glabrezu', fp: '9', nom: 'Glabrezu', icone: 'crab-claw', ca: 17, pv: 189, xp: 5000, rang: 'avant', type: 'fielon', sauvegardes: mods(9, 2, 9, 4, 7, 7),
    immunites: ['poison'], resistances: ['feu', 'foudre', 'froid'], vulnerabilites: [], immunitesEtats: ['empoisonne'], resistanceMagie: true, description: 'Démon aux grandes pinces, protégé contre la magie.',
    attaques: [
      // Deux pinces agrippent (DD 15), puis le martèlement d'un héros tenu : sauvegarde de Dextérité DD 17, la moitié si elle est réussie.
      { nom: 'Pinces', icone: 'crab-claw', type: 'melee', nombre: 2, bonus: 9, des: 11, plus: 5, prise: { genre: 'etreinte', libere: 15, agrippe: true }, puis: [3], poids: 3 },
      { nom: 'Confusion', icone: 'psychic-waves', type: 'souffle', magie: true, niveau: 4, nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: 'sag', dd: 16 }, fois: 1, surTouche: { etat: 'effraye', duree: 2 }, poids: 1 },
      { nom: 'Mot de pouvoir étourdissant', icone: 'psychic-waves', type: 'souffle', magie: true, niveau: 8, seul: true, nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: 'con', dd: 16 }, fois: 1, surTouche: { etat: 'entrave', duree: 2 }, poids: 1 },
      { nom: 'Martèlement', icone: 'fist', type: 'souffle', nombre: 1, bonus: 0, des: 10.5, plus: 5, sauvegarde: { carac: 'dex', dd: 17 }, seul: true, proche: true, tenu: true, ensuite: true, poids: 1 },
      // Ténèbres (Darkness), à volonté : le glabrezu voit à travers (vision lucide), pas les héros.
      { nom: 'Dissipation de la magie', icone: 'cancel', type: 'soutien', magie: true, niveau: 3, nombre: 1, bonus: 0, des: 0, plus: 0, dissipe: true, poids: 1 },
      { nom: 'Ténèbres', icone: 'moon-bats', type: 'soutien', magie: true, niveau: 2, nombre: 1, bonus: 0, des: 0, plus: 0, zone: 'voile', voitTout: true, poids: 1 },
    ],
  },
  {
    id: 'marilith', srd: 'Marilith', fp: '16', nom: 'Marilith', icone: 'medusa-head', ca: 16, pv: 220, xp: 15000, rang: 'avant', type: 'fielon', sauvegardes: mods(9, 5, 10, 4, 8, 10),
    immunites: ['poison'], resistances: ['feu', 'foudre', 'froid'], vulnerabilites: [], immunitesEtats: ['empoisonne'], resistanceMagie: true, parade: 5, reactif: true, description: 'Six bras, six lames.',
    attaques: [
      // Six lames du pacte, puis la constriction : sauvegarde de Force DD 17, agrippé (DD 14 pour se libérer) et entravé.
      { nom: 'Lames du pacte', icone: 'crossed-swords', type: 'melee', nombre: 6, bonus: 10, des: 12.5, plus: 5, element: { des: 7, degats: 'necrotique' }, puis: [1], poids: 1 },
      { nom: 'Constriction', icone: 'curled-tentacle', type: 'souffle', nombre: 1, bonus: 0, des: 11, plus: 4, sauvegarde: { carac: 'for', dd: 17 }, seul: true, proche: true, toutOuRien: true, prise: { genre: 'etreinte', libere: 14 }, ensuite: true, poids: 1 },
    ],
    phases: [{
      sous: 0.5, id: 'danse', nom: 'Danse des lames', ca: 2,
      attaques: [{ nom: 'Lames du pacte', icone: 'crossed-swords', type: 'melee', nombre: 8, bonus: 10, des: 12.5, plus: 5, element: { des: 7, degats: 'necrotique' }, poids: 2 }],
    }],
  },
  {
    id: 'balor', srd: 'Balor', fp: '19', nom: 'Balor', icone: 'devil-mask', ca: 19, pv: 287, xp: 22000, rang: 'avant', type: 'fielon', sauvegardes: mods(8, 2, 12, 5, 9, 6),
    immunites: ['feu', 'poison'], resistances: ['foudre', 'froid'], vulnerabilites: [], immunitesEtats: ['empoisonne', 'fascine'], resistanceMagie: true, legendaire: { volontes: 3, coups: 0 }, epines: { des: 13.5, degats: 'feu' },
    explosion: { nom: 'Explosion', icone: 'crowned-explosion', type: 'souffle', nombre: 1, bonus: 0, des: 63, plus: 0, sauvegarde: { carac: 'dex', dd: 20 }, element: { degats: 'feu' }, poids: 1 }, description: 'Seigneur démon, armé d’un fouet de flammes et d’une lame de foudre.',
    attaques: [
      { nom: 'Fouet et lame', icone: 'whip', type: 'melee', nombre: 2, bonus: 14, des: 31, plus: 8, surTouche: { etat: 'aTerre', duree: null }, element: { des: 19.75, degats: 'foudre' }, poids: 2 },
      { nom: 'Fouet de flammes', icone: 'whip', type: 'distance', nombre: 1, bonus: 14, des: 28, plus: 8, element: { des: 17.5, degats: 'feu' }, poids: 1 },
    ],
    phases: [{
      sous: 0.33, id: 'embrasement', nom: 'Embrasement',
      attaques: [{ nom: 'Fouet de flammes', icone: 'whip', type: 'souffle', nombre: 1, bonus: 0, des: 45, plus: 0, sauvegarde: { carac: 'dex', dd: 20 }, element: { degats: 'feu' }, poids: 2 }],
    }],
  },
]

export const NOMS_TYPES: Record<TypeMonstre, string> = { aberration: 'Aberration', artificiel: 'Créature artificielle', bete: 'Bête', celeste: 'Céleste', dragon: 'Dragon', elementaire: 'Élémentaire', fee: 'Fée', fielon: 'Fiélon', geant: 'Géant', humanoide: 'Humanoïde', monstruosite: 'Monstruosité', 'mort-vivant': 'Mort-vivant', plante: 'Plante', vase: 'Vase' }

export type Allure = 'aucune' | 'sortsArriere' | 'sorts' | 'arriere' | 'rang' | 'multiple' | 'corps'

/** La façon de se battre d'un monstre converti, avec son nombre de coups quand elle en donne un. */
export function allureDe({ attaques, rang }: Pick<ProfilMonstre, 'attaques' | 'rang'>): { allure: Allure; n: number } {
  const sorts = attaques.some((a) => a.magie)
  const allure: Allure = !attaques.length ? 'aucune' : sorts && rang === 'arriere' ? 'sortsArriere' : sorts ? 'sorts' : rang === 'arriere' ? 'arriere' : attaques.some((a) => a.type === 'souffle' && !a.seul) ? 'rang' : attaques[0].nombre > 1 ? 'multiple' : 'corps'
  return { allure, n: attaques[0]?.nombre ?? 0 }
}

const ALLURES: Record<Allure, (n: number) => string> = {
  aucune: () => 'Ne sait pas se battre', sortsArriere: () => 'Lance ses sorts depuis l’arrière', sorts: () => 'Connaît quelques sorts', arriere: () => 'Tire depuis l’arrière',
  rang: () => 'Frappe tout un rang à la fois', multiple: (n) => `Frappe ${n} fois par manche`, corps: () => 'Se bat au corps à corps',
}

/** Présentation d'un monstre converti : son type, sa puissance et sa façon de se battre. */
function decrire(p: Omit<ProfilMonstre, 'description'>): string {
  const { allure, n } = allureDe(p)
  return `${NOMS_TYPES[p.type]} de puissance ${p.fp}. ${ALLURES[allure](n)}.`
}

/**
 * Phases ajoutées à des monstres convertis. Elles valent partout où le monstre combat (rencontre libre, rencontres maison, campagnes) :
 * la guenaude verte est le boss de « La mare aux fées », et sa phase la suit en combat libre.
 */
const PHASES_AJOUTEES: Record<string, PhaseMonstre[]> = {
  'green-hag': [{ sous: 0.5, id: 'chaudron', nom: 'Chaudron de la mare', invoque: { profil: 'giant-frog', nombre: 2 } }],
}
/** Monstres à phases qui ne sont boss que dans une histoire : la campagne libre ne les prend jamais pour boss. */
export const BOSS_DE_RECIT_SEUL = ['green-hag']

/**
 * Type de coup des attaques des monstres écrits à la main : pour chaque monstre, le numéro de l'attaque et son coup, lu dans le SRD.
 * Une attaque qui n'a que des dégâts d'élément (souffle, sort, nécrotique…) n'en a pas. Les monstres convertis le reçoivent de `npm run monstres`.
 */
const COUPS_ECRITS: Record<string, Record<number, TypeCoup>> = {
  gobelin: { 0: 'tranchant' }, 'gobelin-archer': { 0: 'perforant' }, 'chef-gobelin': { 0: 'tranchant', 1: 'perforant' }, loup: { 0: 'perforant' },
  squelette: { 0: 'perforant', 1: 'perforant' }, zombie: { 0: 'contondant' }, goule: { 0: 'perforant', 1: 'tranchant' }, ogre: { 0: 'contondant', 1: 'perforant' },
  'dragon-blanc': { 0: 'tranchant' }, manticore: { 0: 'tranchant', 1: 'perforant' }, bleme: { 0: 'perforant', 1: 'tranchant' }, necrophage: { 0: 'tranchant', 1: 'perforant' },
  momie: { 0: 'contondant' }, vampirien: { 0: 'tranchant' }, vampire: { 0: 'contondant' }, 'seigneur-momie': { 0: 'contondant' }, troll: { 0: 'tranchant' },
  'geant-collines': { 0: 'contondant', 1: 'contondant' }, 'geant-pierre': { 0: 'contondant', 1: 'contondant' }, 'geant-givre': { 0: 'tranchant', 1: 'perforant' },
  'geant-feu': { 0: 'tranchant', 1: 'contondant' }, 'golem-pierre': { 0: 'contondant' }, 'golem-fer': { 0: 'tranchant' },
  'jeune-dragon-blanc': { 0: 'tranchant' }, 'jeune-dragon-rouge': { 0: 'tranchant' }, 'dragon-blanc-adulte': { 0: 'tranchant' }, 'dragon-rouge-adulte': { 0: 'tranchant' },
  'dragon-blanc-ancien': { 0: 'tranchant' }, 'dragon-rouge-ancien': { 0: 'tranchant' }, hezrou: { 0: 'tranchant' }, glabrezu: { 0: 'tranchant' }, marilith: { 0: 'tranchant' },
}
for (const m of ECRITS) for (const [i, coup] of Object.entries(COUPS_ECRITS[m.id] ?? {})) m.attaques[Number(i)].coup = coup

/** Monstres écrits à la main de taille Grande ou plus (le SRD : Large, Huge, Gargantuan) : un chef gobelin ne les échange pas contre lui. Les monstres convertis portent `grand` dans `monstres.json`. */
const GRANDS_ECRITS = ['ogre', 'manticore', 'troll', 'geant-collines', 'geant-pierre', 'geant-givre', 'geant-feu', 'golem-pierre', 'golem-fer', 'jeune-dragon-blanc', 'jeune-dragon-rouge', 'dragon-blanc-adulte', 'dragon-rouge-adulte', 'dragon-blanc-ancien', 'dragon-rouge-ancien', 'hezrou', 'glabrezu', 'marilith', 'balor']
for (const m of ECRITS) if (GRANDS_ECRITS.includes(m.id)) m.grand = true

/** Les autres monstres du SRD, convertis par `npm run monstres`. */
const CONVERTIS = (donnees as Omit<ProfilMonstre, 'description'>[]).map((p): ProfilMonstre => ({ ...p, description: decrire(p), ...(PHASES_AJOUTEES[p.id] && { phases: PHASES_AJOUTEES[p.id] }) }))

export const MONSTRES: ProfilMonstre[] = [...ECRITS, ...CONVERTIS]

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
  /** Nombre d'exemplaires d'un renfort au plus, quand il en faut moins que la règle commune (`exemplaires`). */
  maximum?: Record<string, number>
}
export interface Rencontre { id: string; paliers: Palier[]; /** Les deux chemins d'une étape d'histoire viennent de deux familles différentes, quand les rencontres en ont une. */ famille?: string; /** Couvert posé au début du combat. Absent : tout le monde est à découvert. */ terrain?: Terrain }

export const RENCONTRES: Rencontre[] = [
  { id: 'embuscade', paliers: [
    { depuis: 1, nom: 'Embuscade sur la route', texte: 'Des gobelins et leurs loups sortent des fourrés.', noyaux: [['gobelin', 'loup']], renforts: ['gobelin-archer', 'gobelin', 'loup', 'chef-gobelin', 'ogre'] },
    { depuis: 5, nom: 'Les trolls des collines', texte: 'Des trolls affamés et tout ce qui les suit.', noyaux: [['troll']], renforts: ['ogre', 'chef-gobelin', 'manticore', 'troll', 'geant-collines'] },
    { depuis: 11, nom: 'Le raid des géants', texte: 'Plusieurs clans de géants ont fait alliance.', noyaux: [['geant-pierre']], renforts: ['troll', 'geant-collines', 'geant-pierre', 'geant-givre', 'geant-feu'], maximum: { 'geant-givre': 1, 'geant-feu': 2 } },
    { depuis: 17, nom: 'La brèche des démons', texte: 'Un portail s’est ouvert, et ils arrivent.', noyaux: [['hezrou']], renforts: ['hezrou', 'glabrezu', 'marilith', 'balor'] },
  ] },
  { id: 'crypte', paliers: [
    { depuis: 1, nom: 'La crypte oubliée', texte: 'Les morts se relèvent, lents mais tenaces.', noyaux: [['squelette', 'zombie']], renforts: ['squelette', 'zombie', 'goule'] },
    { depuis: 5, nom: 'Le mausolée profané', texte: 'Des guerriers morts gardent encore leur roi.', noyaux: [['necrophage', 'bleme']], renforts: ['goule', 'bleme', 'necrophage', 'momie', 'ame-en-peine', 'vampirien'], maximum: { momie: 1, necrophage: 2 } },
    { depuis: 11, nom: 'La cour du vampire', texte: 'Le maître des lieux reçoit, et il a soif.', noyaux: [['vampire'], ['vampirien', 'vampirien']], renforts: ['momie', 'ame-en-peine', 'vampirien'] },
    { depuis: 17, nom: 'Le trône de la liche', texte: 'Un savoir interdit, et ceux qui le protègent.', noyaux: [['liche'], ['seigneur-momie']], renforts: ['ame-en-peine', 'vampirien', 'vampire'], maximum: { 'ame-en-peine': 2, vampirien: 2, vampire: 0 } },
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
  { id: 'bandits', terrain: { monstres: { arriere: 'tonneaux' } }, paliers: [
    // Chaque noyau a un combattant de mêlée : sans personne à l'avant, la mêlée passerait derrière le couvert.
    { depuis: 1, nom: 'Le camp des bandits', texte: 'Des chiens et des loups montent la garde, les archers tirent derrière des tonneaux.', noyaux: [['mastiff', 'bandit']], renforts: ['bandit', 'mastiff', 'dire-wolf', 'bandit-captain'] },
    { depuis: 5, nom: 'Le repaire du capitaine', texte: 'Le chef a engagé des brutes pour tenir devant, et des tireurs à l’abri.', noyaux: [['bandit-captain', 'berserker'], ['bandit-captain', 'tough']], renforts: ['tough', 'scout', 'berserker', 'warrior-veteran', 'tough-boss'] },
    { depuis: 11, nom: 'La guilde des ombres', texte: 'Un assassin mène la bande, et ses tireurs ne ratent pas.', noyaux: [['assassin', 'tough-boss'], ['gladiator', 'berserker']], renforts: ['berserker', 'warrior-veteran', 'tough-boss', 'gladiator', 'assassin'] },
    { depuis: 17, nom: 'Le sanctuaire du mage noir', texte: 'Un mage puissant, protégé par ses golems et ses tueurs.', noyaux: [['mage', 'shield-guardian'], ['archmage', 'clay-golem']], renforts: ['shield-guardian', 'assassin', 'clay-golem'], maximum: { mage: 1, archmage: 1, assassin: 1 } },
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
  const { noyaux, renforts, depuis, maximum } = palierDe(r, niveaux)
  const total = voulue === 'extrême' ? budget(niveaux, 2) * 1.5 : budget(niveaux, ['faible', 'modérée', 'élevée'].indexOf(voulue))
  const liste = [...(noyaux.find((n) => experience(n) <= total) ?? noyaux.at(-1)!)]
  let reste = total - experience(liste)
  while (liste.length < (depuis > 1 ? TAILLE_VISEE : MONSTRES_MAX)) {
    const ideal = reste / Math.max(1, TAILLE_VISEE - liste.length)
    const nombre = (id: string) => liste.filter((x) => x === id).length
    const [choix] = renforts.filter((id) => PROFILS[id].xp <= reste && nombre(id) < Math.min(exemplaires(id, depuis), maximum?.[id] ?? Infinity))
      .sort((a, b) => Math.abs(PROFILS[a].xp - ideal) - Math.abs(PROFILS[b].xp - ideal) || nombre(a) - nombre(b))
    if (!choix) break
    liste.push(choix)
    reste -= PROFILS[choix].xp
  }
  return liste
}

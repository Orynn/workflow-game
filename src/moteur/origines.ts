import type { Carte, Classe, Effet, Etat, Fiche, TypeDegats } from './types'

/** Espèces, historiques et dons du SRD 5.2.1 : ce qui sert en combat devient une carte ou un effet permanent. */
export interface Espece {
  nom: string
  /** Nom dans le SRD, puis celui de la lignée. */
  srd: string
  lignee?: string
  texte: string
  resistances?: TypeDegats[]
  /** Cartes ajoutées au paquet. */
  cartes?: string[]
}
export interface Don { nom: string; srd: string; texte: string; cartes?: string[]; epique?: boolean; historique?: boolean }

const d = (n: number, faces: number) => (n * (faces + 1)) / 2
const e = (etat: Etat, duree: number | null = null, plus: Partial<Effet> = {}): Effet => ({ etat, duree, ...plus })

const DRAGONS: [string, string, string, TypeDegats, string][] = [
  ['noir', 'noir', 'Black', 'acide', 'l’acide'], ['bleu', 'bleu', 'Blue', 'foudre', 'la foudre'], ['airain', 'd’airain', 'Brass', 'feu', 'le feu'], ['bronze', 'de bronze', 'Bronze', 'foudre', 'la foudre'], ['cuivre', 'de cuivre', 'Copper', 'acide', 'l’acide'],
  ['or', 'd’or', 'Gold', 'feu', 'le feu'], ['vert', 'vert', 'Green', 'poison', 'le poison'], ['rouge', 'rouge', 'Red', 'feu', 'le feu'], ['argent', 'd’argent', 'Silver', 'froid', 'le froid'], ['blanc', 'blanc', 'White', 'froid', 'le froid'],
]
const GEANTS: [string, string, string, string, string][] = [
  ['nuages', 'des nuages', 'Cloud Giant', 'o-saut-nuages', 'se téléporte d’un rang à l’autre'], ['feu', 'du feu', 'Fire Giant', 'o-brulure', 'brûle un ennemi touché'], ['givre', 'du givre', 'Frost Giant', 'o-gel', 'gèle un ennemi touché'],
  ['collines', 'des collines', 'Hill Giant', 'o-renversement', 'renverse un ennemi touché'], ['pierre', 'de pierre', 'Stone Giant', 'o-endurance', 'encaisse une partie d’un coup'], ['tempetes', 'des tempêtes', 'Storm Giant', 'o-tonnerre', 'foudroie un attaquant'],
]

export const ESPECES: Record<string, Espece> = {
  ...Object.fromEntries(DRAGONS.map(([id, nom, lignee, element, du]): [string, Espece] => [`drakeide-${id}`, { nom: `Drakéide, dragon ${nom}`, srd: 'Dragonborn', lignee, resistances: [element], cartes: ['o-souffle', 'o-ailes'], texte: `Moitié des dégâts contre ${du}, un souffle, et des ailes au niveau 5.` }])),
  'elfe-drow': { nom: 'Elfe, drow', srd: 'Elf', lignee: 'Drow', cartes: ['o-faerie-fire', 'o-darkness'], texte: 'Lueurs féeriques au niveau 3 et Ténèbres au niveau 5, sans emplacement.' },
  'elfe-haut': { nom: 'Elfe, haut-elfe', srd: 'Elf', lignee: 'High Elf', cartes: ['o-misty-step'], texte: 'Pas brumeux au niveau 5, sans emplacement.' },
  'elfe-sylvestre': { nom: 'Elfe sylvestre', srd: 'Elf', lignee: 'Wood Elf', texte: 'Ses avantages ne servent pas en combat.' },
  'gnome-forets': { nom: 'Gnome des forêts', srd: 'Gnome', lignee: 'Forest Gnome', texte: 'Avantage aux sauvegardes d’Intelligence, de Sagesse et de Charisme.' },
  'gnome-roches': { nom: 'Gnome des roches', srd: 'Gnome', lignee: 'Rock Gnome', texte: 'Avantage aux sauvegardes d’Intelligence, de Sagesse et de Charisme.' },
  ...Object.fromEntries(GEANTS.map(([id, nom, lignee, carte, texte]): [string, Espece] => [`goliath-${id}`, { nom: `Goliath, géant ${nom}`, srd: 'Goliath', lignee, cartes: [carte], texte: `Deux fois par combat, ${texte}.` }])),
  halfelin: { nom: 'Halfelin', srd: 'Halfling', texte: 'Un 1 tiré à une attaque ou une sauvegarde est remplacé par une nouvelle carte du destin.' },
  humain: { nom: 'Humain', srd: 'Human', cartes: ['o-inspiration'], texte: 'Inspiration héroïque une fois par combat, et un don d’origine à choisir plus bas.' },
  nain: { nom: 'Nain', srd: 'Dwarf', resistances: ['poison'], texte: 'Moitié des dégâts de poison, avantage contre l’empoisonnement, 1 PV de plus par niveau (à compter dans les PV maximum).' },
  orc: { nom: 'Orc', srd: 'Orc', cartes: ['o-ruee'], texte: 'Reste à 1 PV la première fois qu’il devrait tomber. Deux ruées par combat.' },
  'tieffelin-abyssal': { nom: 'Tieffelin abyssal', srd: 'Tiefling', lignee: 'Abyssal', resistances: ['poison'], cartes: ['o-poison-spray', 'o-ray-of-sickness', 'o-hold-person'], texte: 'Moitié des dégâts de poison, et trois sorts sans emplacement (niveaux 1, 3 et 5).' },
  'tieffelin-chthonien': { nom: 'Tieffelin chthonien', srd: 'Tiefling', lignee: 'Chthonic', resistances: ['necrotique'], cartes: ['o-chill-touch', 'o-false-life', 'o-ray-of-enfeeblement'], texte: 'Moitié des dégâts nécrotiques, et trois sorts sans emplacement (niveaux 1, 3 et 5).' },
  'tieffelin-infernal': { nom: 'Tieffelin infernal', srd: 'Tiefling', lignee: 'Infernal', resistances: ['feu'], cartes: ['o-fire-bolt', 'o-hellish-rebuke', 'o-darkness'], texte: 'Moitié des dégâts de feu, et trois sorts sans emplacement (niveaux 1, 3 et 5).' },
}

export const DONS: Record<string, Don> = {
  vigilant: { nom: 'Vigilant', srd: 'Alert', texte: 'Une carte de plus à la première manche.' },
  'initie-clerc': { nom: 'Initié à la magie (clerc)', srd: 'Magic Initiate', texte: 'Flamme sacrée, et Soins une fois par combat sans emplacement.', cartes: ['o-sacred-flame', 'o-cure-wounds'] },
  'initie-druide': { nom: 'Initié à la magie (druide)', srd: 'Magic Initiate', texte: 'Lueur étoilée, et Mot de guérison une fois par combat sans emplacement.', cartes: ['o-starry-wisp', 'o-healing-word'] },
  'initie-magicien': { nom: 'Initié à la magie (magicien)', srd: 'Magic Initiate', texte: 'Trait de feu, et Projectile magique une fois par combat sans emplacement.', cartes: ['o-fire-bolt', 'o-magic-missile'] },
  sauvagerie: { nom: 'Sauvagerie martiale', srd: 'Savage Attacker', texte: 'Un quart de dés de dégâts en plus à la première touche d’arme de la manche.' },
  doue: { nom: 'Doué', srd: 'Skilled', texte: 'Des compétences : sans effet en combat.' },
  carac: { nom: 'Amélioration de caractéristiques', srd: 'Ability Score Improvement', texte: 'À compter dans les modificateurs.' },
  lutteur: { nom: 'Lutteur', srd: 'Grappler', texte: 'Une carte Empoignade, qui entrave la cible.', cartes: ['o-empoignade'] },
  archerie: { nom: 'Style : archerie', srd: 'Archery', texte: '+2 aux attaques d’arme à distance.' },
  defense: { nom: 'Style : défense', srd: 'Defense', texte: '+1 à la CA, à compter dans la fiche.' },
  'deux-mains': { nom: 'Style : arme à deux mains', srd: 'Great Weapon Fighting', texte: 'Un dixième de dés en plus aux attaques de mêlée faites avec une action.' },
  'deux-armes': { nom: 'Style : deux armes', srd: 'Two-Weapon Fighting', texte: 'Les attaques d’arme en action bonus ajoutent le modificateur aux dégâts.' },
  prouesse: { nom: 'Faveur : prouesse martiale', srd: 'Boon of Combat Prowess', epique: true, texte: 'Une fois par manche, une attaque qui ne touche pas touche quand même.' },
  voyage: { nom: 'Faveur : voyage dimensionnel', srd: 'Boon of Dimensional Travel', epique: true, texte: 'Changer de rang n’expose jamais à une attaque d’opportunité.' },
  destin: { nom: 'Faveur : destin', srd: 'Boon of Fate', epique: true, texte: 'Une fois par combat, +5 à la prochaine attaque ou sauvegarde d’un héros.', cartes: ['o-destin'] },
  irresistible: { nom: 'Faveur : attaque irrésistible', srd: 'Boon of Irresistible Offense', epique: true, texte: 'Les armes ignorent les résistances ; dégâts en plus sur un 20.' },
  rappel: { nom: 'Faveur : rappel de sort', srd: 'Boon of Spell Recall', epique: true, texte: 'Une chance sur quatre de ne pas dépenser un emplacement de niveau 1 à 4.' },
  nuit: { nom: 'Faveur : esprit de la nuit', srd: 'Boon of the Night Spirit', epique: true, texte: 'Une carte pour se fondre dans l’ombre.', cartes: ['o-ombre'] },
  verite: { nom: 'Faveur : vision parfaite', srd: 'Boon of Truesight', epique: true, texte: 'Aucun désavantage contre une cible invisible, ni à cause d’un aveuglement.' },
}

/** Chaque historique du SRD donne un don d'origine. */
export const HISTORIQUES: Record<string, { nom: string; srd: string; don: string }> = {
  acolyte: { nom: 'Acolyte', srd: 'Acolyte', don: 'initie-clerc' },
  criminel: { nom: 'Criminel', srd: 'Criminal', don: 'vigilant' },
  sage: { nom: 'Sage', srd: 'Sage', don: 'initie-magicien' },
  soldat: { nom: 'Soldat', srd: 'Soldier', don: 'sauvagerie' },
}

/** Niveau à partir duquel une faveur épique se choisit. */
export const NIVEAU_EPIQUE = 19

type Origine = Pick<Fiche, 'niveau' | 'espece' | 'historique' | 'dons'>

/** Dons d'un personnage, celui de son historique compris. */
export const donsDe = (f: Origine): string[] =>
  [...new Set([...(f.historique ? [HISTORIQUES[f.historique].don] : []), ...(f.dons ?? [])])].filter((x) => f.niveau >= NIVEAU_EPIQUE || !DONS[x].epique)

/** Identifiants que le moteur consulte : espèce et dons. */
export const traitsDe = (f: Origine): string[] => [...(f.espece ? [f.espece] : []), ...donsDe(f)]

const carte = (id: string, nom: string, niveau: number, copies: number, c: Omit<Carte, 'id' | 'nom' | 'niveau' | 'copies' | 'emplacement'>): Carte => ({ id: `o-${id}`, nom, niveau, copies, emplacement: 0, unique: true, ...c })

const CARTES_PROPRES: Carte[] = [
  carte('souffle', 'Souffle draconique', 1, 2, { type: 'action', cible: 'ennemi', portee: 'distance', zone: 'rang', cibles: 3, croissance: true, carac: 'con', icone: 'dragon-breath', texte: '3 ennemis du même rang : sauvegarde de Dextérité, dégâts de l’élément de l’ancêtre, moitié si réussie.', sauvegarde: { carac: 'dex', des: d(1, 10), degats: 'elementaire', moitie: true } }),
  carte('ailes', 'Vol draconique', 5, 1, { type: 'bonus', cible: 'soi', icone: 'dragon-spiral', texte: 'Hors de portée de la mêlée tant qu’un allié tient au sol.', effets: [e('vol')] }),
  carte('saut-nuages', 'Saut des nuages', 1, 2, { type: 'bonus', cible: 'soi', icone: 'cloudy-fork', texte: 'Change de rang sans attaque d’opportunité.', special: 'pas-brumeux' }),
  carte('brulure', 'Brûlure du feu', 1, 2, { type: 'libre', cible: 'soi', icone: 'fire-punch', texte: 'Sa prochaine attaque qui touche inflige aussi des dégâts de feu.', effets: [e('geant', null, { valeur: d(1, 10), degats: 'feu' })] }),
  carte('gel', 'Morsure du givre', 1, 2, { type: 'libre', cible: 'soi', icone: 'frozen-orb', texte: 'Sa prochaine attaque qui touche inflige aussi des dégâts de froid et ralentit la cible cette manche.', effets: [e('geant', null, { valeur: d(1, 6), degats: 'froid', suite: [e('ralenti', 0)] })] }),
  carte('renversement', 'Culbute des collines', 1, 2, { type: 'libre', cible: 'soi', icone: 'falling', texte: 'Sa prochaine attaque qui touche met la cible à terre.', effets: [e('geant', null, { valeur: 0, degats: 'contondant', suite: [e('aTerre', 0)] })] }),
  carte('endurance', 'Endurance de la pierre', 1, 2, { type: 'reaction', cible: 'aucune', icone: 'stone-block', texte: 'Réduit les dégâts d’un coup reçu, selon la Constitution.', reaction: { pour: 'soi', reduction: d(1, 12), plus: 'con' } }),
  carte('tonnerre', 'Tonnerre des tempêtes', 1, 2, { type: 'reaction', cible: 'aucune', icone: 'lightning-storm', texte: 'Après un coup reçu, l’attaquant subit des dégâts de tonnerre.', reaction: { pour: 'soi', riposte: { des: d(1, 8), degats: 'tonnerre' } } }),
  carte('ruee', 'Ruée d’adrénaline', 1, 2, { type: 'bonus', cible: 'soi', icone: 'sprint', texte: 'Change de rang sans attaque d’opportunité et gagne des PV temporaires.', special: 'pas-brumeux', soin: { des: 0, plus: 'maitrise', temporaire: true } }),
  carte('inspiration', 'Inspiration héroïque', 1, 1, { type: 'libre', cible: 'soi', icone: 'inner-self', texte: 'Avantage à sa prochaine attaque de la manche.', effets: [e('avantage', 0)] }),
  carte('empoignade', 'Empoignade', 1, 2, { type: 'action', cible: 'ennemi', portee: 'melee', unique: false, icone: 'grab', texte: 'Attaque de mêlée à mains nues. Si elle touche, sauvegarde de Force ou la cible est entravée 2 manches.', attaque: { nombre: 1, des: d(1, 4), mod: true, genre: 'arme', degats: 'contondant', surTouche: [e('entrave', 1, { sauvegarde: 'for' })] } }),
  carte('destin', 'Coup de pouce du destin', 19, 1, { type: 'libre', cible: 'allie', icone: 'rolling-dices', texte: 'Un héros a +5 à sa prochaine attaque ou sauvegarde.', effets: [e('inspire', null, { valeur: d(2, 4) })] }),
  carte('ombre', 'Fondu dans l’ombre', 19, 2, { type: 'bonus', cible: 'soi', icone: 'shadow-follower', texte: 'Invisible jusqu’à sa prochaine attaque, et moitié des dégâts d’arme jusqu’à la fin de la manche suivante.', effets: [e('invisible', 1, { fragile: true }), e('resistance', 1)] }),
]

/** Sorts d'espèce ou de don : lancés sans emplacement, avec la meilleure caractéristique mentale. Nom du SRD et niveau de personnage. */
const SORTS_INNES: [string, number][] = [
  ['Faerie Fire', 3], ['Darkness', 5], ['Misty Step', 5], ['Poison Spray', 1], ['Ray of Sickness', 3], ['Hold Person', 5], ['Chill Touch', 1], ['False Life', 3], ['Ray of Enfeeblement', 5], ['Fire Bolt', 1], ['Hellish Rebuke', 3],
  ['Sacred Flame', 1], ['Cure Wounds', 1], ['Starry Wisp', 1], ['Healing Word', 1], ['Magic Missile', 1],
]

/** Toutes les cartes d'espèce et de don, à partir de celles des sorts. */
export function cartesOrigines(sort: (srd: string) => Carte): Carte[] {
  return [...CARTES_PROPRES, ...SORTS_INNES.map(([srd, niveau]): Carte => {
    const { srd: _, classe: __, surclasse: ___, renfort: ____, fin: _____, ...c } = sort(srd)
    return { ...c, texte: c.texte.replace(/ Gratuit .*/, ''), id: `o-${srd.toLowerCase().replace(/ /g, '-')}`, inne: srd, carac: 'mentale', niveau, copies: 1, emplacement: 0, ...(c.emplacement > 0 && { unique: true }) }
  })]
}

/** Cartes d'origine d'un personnage. Un sort mineur qui est déjà son attaque de base n'est pas ajouté. */
export function origineDe(f: Origine & { classe: Classe }, cartes: Record<string, Carte>, base?: string): Carte[] {
  const ids = new Set([...(f.espece ? (ESPECES[f.espece].cartes ?? []) : []), ...donsDe(f).flatMap((x) => DONS[x].cartes ?? [])])
  return [...ids].map((id) => cartes[id]).filter((c) => c.niveau <= f.niveau && !(c.inne && c.inne === base))
}

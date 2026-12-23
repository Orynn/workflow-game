/**
 * Textes du jeu dans chaque langue.
 *
 * Pour traduire un nouvel écran :
 * 1. ajouter ses phrases dans `FR` (clé en minuscules, regroupées par écran : `accueil.titre`) ;
 * 2. ajouter la même clé dans `EN` : le compilateur refuse un oubli ;
 * 3. écrire `t(langue, 'accueil.titre')` dans la vue, avec la langue de `Reglages.langue`.
 * Une valeur peut contenir `{nom}` : `t(langue, 'cle', { nom: 'x' })` le remplace.
 * Pour un nombre, `nb(langue, n, 'cle')` choisit entre `cle.un` et `cle.plusieurs`.
 * Le texte venu des règles du jeu (monstres, cartes, objets, journal…) n'est pas ici : il suivra dans les tickets suivants.
 */
export type Langue = 'fr' | 'en'

export const LANGUES: readonly Langue[] = ['fr', 'en']

/** Nom d'une langue dans sa propre langue, pour le sélecteur. */
export const NOM_LANGUE: Record<Langue, string> = { fr: 'Français', en: 'English' }

const FR = {
  'langue.groupe': 'Langue / Language',

  'accueil.titre': 'Lames et destin',
  'accueil.consigne': 'Vos fiches de personnage, des cartes à la place des dés. Composez le groupe, choisissez l’ennemi, battez-vous.',
  'accueil.regles': 'Lire les règles',
  'accueil.srd': 'Consulter le SRD',

  'groupe.titre': 'Le groupe',
  'groupe.repos': 'Repos long : tout récupérer',
  'groupe.importer': 'Importer une feuille PDF',
  'groupe.creer': 'Créer un personnage',
  'groupe.aide': 'Export PDF de D&amp;D Beyond ou feuille 5.5 remplissable. Le fichier reste sur votre appareil. Quatre héros au plus dans le groupe.',
  'groupe.modifier': 'Modifier la fiche',
  'groupe.classeNiveau': '{classe} de niveau {niveau}',
  'groupe.chiffres': '{pv}/{pvMax} PV, CA {ca}',
  'groupe.sorts.un': '{n} sort',
  'groupe.sorts.plusieurs': '{n} sorts',
  'groupe.horsCombat': 'Hors de combat',
  'groupe.dedans': 'Dans le groupe',
  'groupe.complet': 'Groupe complet',
  'groupe.camp': 'Reste au camp',
  'groupe.alerte': 'Il faut au moins un héros en état de combattre dans le groupe.',

  'rencontre.titre': 'La rencontre',
  'rencontre.groupe': 'Rencontre',
  'rencontre.libre.nom': 'Rencontre libre',
  'rencontre.libre.texte': 'Choisissez vous-même les monstres.',
  'rencontre.lancer': 'Lancer le combat',
  'rencontre.retirer': 'Retirer',
  'rencontre.retirerNom': 'Retirer : {nom}',
  'rencontre.ajouterNom': 'Ajouter : {nom}',
  'rencontre.reelle': 'Difficulté pour ce groupe : <strong>{difficulte}</strong>{reserve}.',
  'rencontre.reserve': ' (la rencontre a un minimum et un maximum de monstres)',

  'difficulte.groupe': 'Difficulté',
  'difficulte.faible': 'faible',
  'difficulte.modérée': 'modérée',
  'difficulte.élevée': 'élevée',
  'difficulte.extrême': 'extrême',

  'terrain.hasard': 'Terrain : un couvert et une zone dangereuse (qui change de rang à chaque manche) peuvent être tirés au sort au début du combat.',
  'terrain.nu': 'Terrain : tout le monde est à découvert.',
  'terrain.couvert': 'Couvert : {liste}.',
  'terrain.zone': 'Zone dangereuse{mobile} : {liste}{change}.',
  'terrain.mobile': ' mobile',
  'terrain.change': ' (elle change de rang à chaque manche)',
  'terrain.avant': 'à l’avant',
  'terrain.arriere': 'à l’arrière',
  'terrain.heros': 'du groupe',
  'terrain.monstres': 'des monstres',
  'terrain.muret': 'un muret',
  'terrain.rochers': 'des rochers',
  'terrain.arbres': 'des arbres',
  'terrain.tonneaux': 'des tonneaux',
  'terrain.feu': 'du feu',
  'terrain.braises': 'des braises',
  'terrain.ronces': 'des ronces',

  'libre.nom': 'Nom du monstre',
  'libre.exemple': 'dragon, araignée…',
  'libre.famille': 'Famille',
  'libre.puissance': 'Puissance',
  'libre.toutes': 'Toutes',
  'libre.aucun': 'Aucun monstre ne correspond.',
  'libre.compte.un': '{n} monstre',
  'libre.compte.plusieurs': '{n} monstres',
  'libre.autres': 'Montrer les {n} autres',
  'libre.profil': 'Puissance {fp}, {pv} PV, CA {ca}',
  'libre.tranche.0 à 1/2': '0 à 1/2',
  'libre.tranche.1 à 4': '1 à 4',
  'libre.tranche.5 à 10': '5 à 10',
  'libre.tranche.11 à 16': '11 à 16',
  'libre.tranche.17 et plus': '17 et plus',
  'libre.type.aberration': 'Aberration',
  'libre.type.artificiel': 'Créature artificielle',
  'libre.type.bete': 'Bête',
  'libre.type.celeste': 'Céleste',
  'libre.type.dragon': 'Dragon',
  'libre.type.elementaire': 'Élémentaire',
  'libre.type.fee': 'Fée',
  'libre.type.fielon': 'Fiélon',
  'libre.type.geant': 'Géant',
  'libre.type.humanoide': 'Humanoïde',
  'libre.type.monstruosite': 'Monstruosité',
  'libre.type.mort-vivant': 'Mort-vivant',
  'libre.type.plante': 'Plante',
  'libre.type.vase': 'Vase',

  'mentions.texte': 'Jeu de fans, compatible 5E. {attribution} Règles adaptées en jeu de cartes. Icônes : <a href="https://game-icons.net">game-icons.net</a>, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.',
} as const

export type Cle = keyof typeof FR

const EN: Record<Cle, string> = {
  'langue.groupe': 'Langue / Language',

  'accueil.titre': 'Blades and Destiny',
  'accueil.consigne': 'Your character sheets, with cards in place of dice. Build your party, pick the enemy, and fight.',
  'accueil.regles': 'Read the rules',
  'accueil.srd': 'Browse the SRD',

  'groupe.titre': 'The party',
  'groupe.repos': 'Long rest: recover everything',
  'groupe.importer': 'Import a PDF sheet',
  'groupe.creer': 'Create a character',
  'groupe.aide': 'PDF export from D&amp;D Beyond or the fillable 5.5 sheet. The file stays on your device. Up to four heroes in the party.',
  'groupe.modifier': 'Edit the sheet',
  'groupe.classeNiveau': '{classe}, level {niveau}',
  'groupe.chiffres': '{pv}/{pvMax} HP, AC {ca}',
  'groupe.sorts.un': '{n} spell',
  'groupe.sorts.plusieurs': '{n} spells',
  'groupe.horsCombat': 'Out of action',
  'groupe.dedans': 'In the party',
  'groupe.complet': 'Party full',
  'groupe.camp': 'Stays at camp',
  'groupe.alerte': 'The party needs at least one hero fit to fight.',

  'rencontre.titre': 'The encounter',
  'rencontre.groupe': 'Encounter',
  'rencontre.libre.nom': 'Custom encounter',
  'rencontre.libre.texte': 'Pick the monsters yourself.',
  'rencontre.lancer': 'Start combat',
  'rencontre.retirer': 'Remove',
  'rencontre.retirerNom': 'Remove: {nom}',
  'rencontre.ajouterNom': 'Add: {nom}',
  'rencontre.reelle': 'Difficulty for this party: <strong>{difficulte}</strong>{reserve}.',
  'rencontre.reserve': ' (the encounter has a minimum and a maximum number of monsters)',

  'difficulte.groupe': 'Difficulty',
  'difficulte.faible': 'low',
  'difficulte.modérée': 'moderate',
  'difficulte.élevée': 'high',
  'difficulte.extrême': 'extreme',

  'terrain.hasard': 'Terrain: cover and a hazard zone (which changes rank every round) may be drawn at random when combat starts.',
  'terrain.nu': 'Terrain: everyone is in the open.',
  'terrain.couvert': 'Cover: {liste}.',
  'terrain.zone': 'Hazard zone{mobile}: {liste}{change}.',
  'terrain.mobile': ' (moving)',
  'terrain.change': ' (it changes rank every round)',
  'terrain.avant': 'in the front',
  'terrain.arriere': 'in the back',
  'terrain.heros': 'of the party',
  'terrain.monstres': 'of the monsters',
  'terrain.muret': 'a low wall',
  'terrain.rochers': 'rocks',
  'terrain.arbres': 'trees',
  'terrain.tonneaux': 'barrels',
  'terrain.feu': 'fire',
  'terrain.braises': 'embers',
  'terrain.ronces': 'brambles',

  'libre.nom': 'Monster name',
  'libre.exemple': 'dragon, spider…',
  'libre.famille': 'Type',
  'libre.puissance': 'Challenge',
  'libre.toutes': 'All',
  'libre.aucun': 'No monster matches.',
  'libre.compte.un': '{n} monster',
  'libre.compte.plusieurs': '{n} monsters',
  'libre.autres': 'Show the other {n}',
  'libre.profil': 'Challenge {fp}, {pv} HP, AC {ca}',
  'libre.tranche.0 à 1/2': '0 to 1/2',
  'libre.tranche.1 à 4': '1 to 4',
  'libre.tranche.5 à 10': '5 to 10',
  'libre.tranche.11 à 16': '11 to 16',
  'libre.tranche.17 et plus': '17 and up',
  'libre.type.aberration': 'Aberration',
  'libre.type.artificiel': 'Construct',
  'libre.type.bete': 'Beast',
  'libre.type.celeste': 'Celestial',
  'libre.type.dragon': 'Dragon',
  'libre.type.elementaire': 'Elemental',
  'libre.type.fee': 'Fey',
  'libre.type.fielon': 'Fiend',
  'libre.type.geant': 'Giant',
  'libre.type.humanoide': 'Humanoid',
  'libre.type.monstruosite': 'Monstrosity',
  'libre.type.mort-vivant': 'Undead',
  'libre.type.plante': 'Plant',
  'libre.type.vase': 'Ooze',

  'mentions.texte': 'Fan game, 5E compatible. {attribution} Rules adapted into a card game. Icons: <a href="https://game-icons.net">game-icons.net</a>, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.',
}

/** Nom et texte de chaque version des rencontres prêtes, par `<id>-<niveau de départ>`. Le français vient des données du jeu. */
export const RENCONTRES_EN: Record<string, { nom: string; texte: string }> = {
  'embuscade-1': { nom: 'Ambush on the road', texte: 'Goblins and their wolves burst out of the bushes.' },
  'embuscade-5': { nom: 'The hill trolls', texte: 'Starving trolls and everything that follows them.' },
  'embuscade-11': { nom: 'The giants’ raid', texte: 'Several giant clans have joined forces.' },
  'embuscade-17': { nom: 'The demon breach', texte: 'A portal has opened, and they are coming through.' },
  'crypte-1': { nom: 'The forgotten crypt', texte: 'The dead rise, slow but relentless.' },
  'crypte-5': { nom: 'The desecrated mausoleum', texte: 'Dead warriors still guard their king.' },
  'crypte-11': { nom: 'The vampire’s court', texte: 'The master of the house receives guests, and he is thirsty.' },
  'crypte-17': { nom: 'The lich’s throne', texte: 'Forbidden knowledge, and those who protect it.' },
  'pont-1': { nom: 'The ogre’s toll', texte: 'An ogre holds the bridge, with archers covering him.' },
  'pont-5': { nom: 'The giants’ toll', texte: 'The bridge has a new master, and the price has gone up.' },
  'pont-11': { nom: 'The golem bridge', texte: 'Guardians of stone and iron bar the way.' },
  'pont-17': { nom: 'The giants’ forge', texte: 'Their iron colossi never sleep.' },
  'dragon-1': { nom: 'The frost cave', texte: 'A young dragon and the goblins who feed it.' },
  'dragon-5': { nom: 'The dragon’s nest', texte: 'It has grown, and so has its hoard.' },
  'dragon-11': { nom: 'The dragon’s lair', texte: 'A full-grown dragon at the height of its power.' },
  'dragon-17': { nom: 'The dragon of legend', texte: 'Songs have spoken of it for centuries.' },
  'bandits-1': { nom: 'The bandit camp', texte: 'Dogs and wolves stand guard while archers shoot from behind barrels.' },
  'bandits-5': { nom: 'The captain’s hideout', texte: 'The chief has hired brutes to hold the front, and shooters under cover.' },
  'bandits-11': { nom: 'The shadow guild', texte: 'An assassin leads the gang, and its shooters never miss.' },
  'bandits-17': { nom: 'The sanctuary of the dark mage', texte: 'A powerful mage, guarded by golems and killers.' },
}

const TABLES: Record<Langue, Record<Cle, string>> = { fr: FR, en: EN }

/** Texte d'une clé dans la langue voulue, `{nom}` remplacé par `valeurs.nom`. */
export function t(langue: Langue, cle: Cle, valeurs: Record<string, string | number> = {}): string {
  return TABLES[langue][cle].replace(/\{(\w+)\}/g, (m, k: string) => (k in valeurs ? String(valeurs[k]) : m))
}

/** Comme `t`, avec le singulier (`cle.un`) ou le pluriel (`cle.plusieurs`). En français, 0 et 1 sont au singulier ; en anglais, seul 1 l'est. `{n}` donne le nombre. */
export function nb(langue: Langue, n: number, cle: string, valeurs: Record<string, string | number> = {}): string {
  const un = langue === 'fr' ? n <= 1 : n === 1
  return t(langue, `${cle}.${un ? 'un' : 'plusieurs'}` as Cle, { n, ...valeurs })
}

/** Toutes les clés d'un dictionnaire, pour les tests. */
export const CLES = Object.keys(FR) as Cle[]
export const dictionnaire = (langue: Langue): Record<Cle, string> => TABLES[langue]

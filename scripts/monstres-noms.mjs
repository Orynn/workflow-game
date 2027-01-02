// Noms français et icônes des monstres du SRD, puis noms français de leurs attaques.

const COULEURS = { Black: 'noir', Blue: 'bleu', Brass: 'd’airain', Bronze: 'de bronze', Copper: 'de cuivre', Gold: 'd’or', Green: 'vert', Silver: 'd’argent' }
const dragons = Object.entries(COULEURS).flatMap(([en, fr]) => [
  [`${en} Dragon Wyrmling`, `Dragonnet ${fr}`, 'dragon-head'], [`Young ${en} Dragon`, `Jeune dragon ${fr}`, 'dragon-head'],
  [`Adult ${en} Dragon`, `Dragon ${fr} adulte`, 'spiked-dragon-head'], [`Ancient ${en} Dragon`, `Dragon ${fr} ancien`, 'sea-dragon'],
])

export const NOMS = Object.fromEntries([['Red Dragon Wyrmling', 'Dragonnet rouge', 'dragon-head'], ...dragons, ...`
Aboleth|Aboleth|kraken-tentacle
Air Elemental|Élémentaire d’air|whirlwind
Allosaurus|Allosaure|dinosaur-rex
Animated Armor|Armure animée|armor-vest
Animated Flying Sword|Épée volante|flying-dagger
Animated Rug of Smothering|Tapis étouffeur|rolled-cloth
Ankheg|Ankheg|maggot
Ankylosaurus|Ankylosaure|spiked-shell
Ape|Singe|gorilla
Archelon|Archélon|sea-turtle
Archmage|Archimage|wizard-face
Assassin|Assassin|hooded-assassin
Awakened Shrub|Buisson éveillé|berry-bush
Awakened Tree|Arbre éveillé|evil-tree
Axe Beak|Bec-de-hache|ostrich
Azer Sentinel|Sentinelle azer|dwarf-face
Baboon|Babouin|monkey
Badger|Blaireau|badger
Bandit|Bandit|bandit
Bandit Captain|Capitaine bandit|brutal-helm
Barbed Devil|Diable barbelé|spiked-halo
Basilisk|Basilic|gecko
Bat|Chauve-souris|bat
Bearded Devil|Diable barbu|beard
Behir|Béhir|snake-spiral
Berserker|Berserker|barbarian
Black Bear|Ours noir|bear-face
Black Pudding|Pouding noir|slime
Blink Dog|Chien clignotant|jumping-dog
Blood Hawk|Faucon sanguinaire|eagle-head
Boar|Sanglier|boar
Bone Devil|Diable osseux|horned-skull
Brown Bear|Ours brun|bear-head
Bugbear Stalker|Gobelours traqueur|bully-minion
Bugbear Warrior|Gobelours|bully-minion
Bulette|Bulette|shark-jaws
Camel|Dromadaire|camel
Cat|Chat|cat
Centaur Trooper|Centaure|centaur
Chain Devil|Diable à chaînes|crossed-chains
Chimera|Chimère|lion
Chuul|Chuul|crab
Clay Golem|Golem d’argile|golem-head
Cloaker|Manteleur|cape
Cloud Giant|Géant des nuages|giant
Cockatrice|Cocatrix|rooster
Commoner|Roturier|person
Constrictor Snake|Serpent constricteur|snake
Couatl|Couatl|feathered-wing
Crab|Crabe|crab
Crocodile|Crocodile|croc-jaws
Cultist|Cultiste|cultist
Cultist Fanatic|Fanatique de culte|cultist
Darkmantle|Mantobscur|octopus
Death Dog|Molosse de la mort|hound
Deer|Cerf|deer
Deva|Deva|angel-wings
Dire Wolf|Loup géant|direwolf
Djinni|Djinn|djinn
Doppelganger|Doppelganger|double-face-mask
Draft Horse|Cheval de trait|horse-head
Dragon Turtle|Tortue dragon|turtle
Dretch|Dretch|imp-laugh
Drider|Drider|spider-alt
Druid|Druide|oak-leaf
Dryad|Dryade|curly-mask
Dust Mephit|Méphite de poussière|dust-cloud
Eagle|Aigle|eagle-head
Earth Elemental|Élémentaire de terre|stone-pile
Efreeti|Éfrit|unfriendly-fire
Elephant|Éléphant|elephant
Elk|Élan|deer-head
Erinyes|Érinye|evil-wings
Ettercap|Ettercap|spider-face
Ettin|Ettin|ogre
Fire Elemental|Élémentaire de feu|flame-spin
Flesh Golem|Golem de chair|frankenstein-creature
Flying Snake|Serpent volant|snake-totem
Frog|Grenouille|frog
Gargoyle|Gargouille|gargoyle
Gelatinous Cube|Cube gélatineux|cube
Ghost|Fantôme|ghost
Giant Ape|Singe géant|gorilla
Giant Badger|Blaireau géant|badger
Giant Bat|Chauve-souris géante|bat-wing
Giant Boar|Sanglier géant|boar-tusks
Giant Centipede|Mille-pattes géant|centipede
Giant Constrictor Snake|Serpent constricteur géant|snake
Giant Crab|Crabe géant|crab-claw
Giant Crocodile|Crocodile géant|croc-jaws
Giant Eagle|Aigle géant|eagle-head
Giant Elk|Élan géant|deer-head
Giant Fire Beetle|Scarabée de feu géant|scarab-beetle
Giant Frog|Grenouille géante|frog
Giant Goat|Chèvre géante|goat
Giant Hyena|Hyène géante|hyena-head
Giant Lizard|Lézard géant|lizardman
Giant Octopus|Pieuvre géante|giant-squid
Giant Owl|Hibou géant|owl
Giant Rat|Rat géant|rat
Giant Scorpion|Scorpion géant|scorpion
Giant Seahorse|Hippocampe géant|seahorse
Giant Shark|Requin géant|shark-jaws
Giant Spider|Araignée géante|masked-spider
Giant Toad|Crapaud géant|toad-teeth
Giant Venomous Snake|Serpent venimeux géant|snake-bite
Giant Vulture|Vautour géant|vulture
Giant Wasp|Guêpe géante|wasp-sting
Giant Weasel|Belette géante|squirrel
Giant Wolf Spider|Araignée-loup géante|hanging-spider
Gibbering Mouther|Babilleur|gluttonous-smile
Gladiator|Gladiateur|spartan-helmet
Gnoll Warrior|Gnoll|hyena-head
Goat|Chèvre|goat
Goblin Minion|Sbire gobelin|goblin-head
Gorgon|Gorgone|bull
Gray Ooze|Vase grise|gooey-daemon
Green Hag|Guenaude verte|witch-face
Grick|Grick|earth-worm
Griffon|Griffon|griffin-symbol
Grimlock|Grimlock|troglodyte
Guard|Garde|guards
Guard Captain|Capitaine de la garde|visored-helm
Guardian Naga|Naga gardien|cobra
Half-Dragon|Demi-dragon|dragon-spiral
Harpy|Harpie|harpy
Hawk|Faucon|bird-claw
Hell Hound|Molosse infernal|wolf-howl
Hippogriff|Hippogriffe|griffin-symbol
Hippopotamus|Hippopotame|gluttonous-smile
Hobgoblin Captain|Capitaine hobgobelin|orc-head
Hobgoblin Warrior|Hobgobelin|orc-head
Homunculus|Homoncule|imp
Horned Devil|Diable cornu|horned-helm
Hunter Shark|Requin chasseur|shark-fin
Hydra|Hydre|hydra
Hyena|Hyène|hyena-head
Ice Devil|Diable glacé|ice-golem
Ice Mephit|Méphite de glace|ice-cube
Imp|Diablotin|imp
Incubus|Incube|diablo-skull
Invisible Stalker|Traqueur invisible|invisible
Jackal|Chacal|fox-head
Killer Whale|Orque épaulard|whale-tail
Knight|Chevalier|mounted-knight
Kobold Warrior|Kobold|lizardman
Kraken|Kraken|giant-squid
Lamia|Lamia|egyptian-sphinx
Lemure|Lémure|gooey-daemon
Lion|Lion|lion
Lizard|Lézard|gecko
Mage|Mage|wizard-face
Magma Mephit|Méphite de magma|small-fire
Magmin|Magmin|burning-embers
Mammoth|Mammouth|mammoth
Mastiff|Mastiff|sitting-dog
Medusa|Méduse|medusa-head
Merfolk Skirmisher|Homme-poisson|mermaid
Merrow|Merrow|fish-monster
Mimic|Mimique|mimic-chest
Minotaur of Baphomet|Minotaure|minotaur
Minotaur Skeleton|Squelette de minotaure|bull-horns
Mule|Mule|donkey
Nalfeshnee|Nalfeshnie|pig-face
Night Hag|Guenaude nocturne|witch-flight
Nightmare|Destrier noir|cavalry
Noble|Noble|crown
Ochre Jelly|Gelée ocre|slime
Octopus|Pieuvre|octopus
Ogre Zombie|Ogre zombie|raise-zombie
Oni|Oni|oni
Otyugh|Otyugh|sharp-lips
Owl|Hibou|owl
Owlbear|Hibours|bear-face
Panther|Panthère|feline
Pegasus|Pégase|pegasus
Phase Spider|Araignée de phase|spider-mask
Piranha|Piranha|piranha
Pirate|Pirate|pirate-hat
Pirate Captain|Capitaine pirate|pirate-captain
Pit Fiend|Diantrefosse|daemon-skull
Planetar|Planétar|angel-outfit
Plesiosaurus|Plésiosaure|sea-serpent
Polar Bear|Ours polaire|polar-bear
Pony|Poney|horse-head
Priest|Prêtre|pope-crown
Priest Acolyte|Acolyte|prayer
Pseudodragon|Pseudodragon|spiked-dragon-head
Psychic Gray Ooze|Vase grise psychique|gooey-eyed-sun
Pteranodon|Ptéranodon|pterodactylus
Purple Worm|Ver pourpre|worm-mouth
Quasit|Quasit|imp-laugh
Rakshasa|Rakshasa|tiger-head
Rat|Rat|rat
Raven|Corbeau|raven
Reef Shark|Requin de récif|shark-fin
Remorhaz|Rémorhaz|centipede
Rhinoceros|Rhinocéros|rhinoceros-horn
Riding Horse|Cheval de selle|horse-head
Roc|Roc|vulture
Roper|Enlaceur|stalagtite
Rust Monster|Rouilleur|spotted-bug
Saber-Toothed Tiger|Tigre à dents de sabre|saber-toothed-cat-head
Sahuagin Warrior|Sahuagin|fish-monster
Salamander|Salamandre|salamander
Satyr|Satyre|ram-profile
Scorpion|Scorpion|scorpion
Scout|Éclaireur|high-shot
Sea Hag|Guenaude marine|witch-face
Seahorse|Hippocampe|seahorse
Shadow|Ombre|shadow-follower
Shambling Mound|Tertre errant|swamp
Shield Guardian|Gardien animé|robot-golem
Shrieker Fungus|Criard|mushroom-gills
Solar|Solar|angel-wings
Specter|Spectre|spectre
Sphinx of Lore|Sphinx du savoir|egyptian-sphinx
Sphinx of Valor|Sphinx de la valeur|egyptian-sphinx
Sphinx of Wonder|Sphinx des merveilles|egyptian-sphinx
Spider|Araignée|spider-alt
Spirit Naga|Naga spirituel|cobra
Sprite|Esprit follet|fairy
Spy|Espion|spy
Steam Mephit|Méphite de vapeur|steam
Stirge|Strige|insect-jaws
Storm Giant|Géant des tempêtes|thor-hammer
Succubus|Succube|female-vampire
Swarm of Bats|Nuée de chauves-souris|bat
Swarm of Crawling Claws|Nuée de mains rampantes|half-dead
Swarm of Insects|Nuage d’insectes|bee
Swarm of Piranhas|Nuée de piranhas|piranha
Swarm of Rats|Nuée de rats|rat
Swarm of Ravens|Nuée de corbeaux|raven
Swarm of Venomous Snakes|Nuée de serpents venimeux|snake-totem
Tarrasque|Tarrasque|spiked-dragon-head
Tiger|Tigre|tiger
Tough|Brute|bully-minion
Tough Boss|Chef des brutes|brutal-helm
Treant|Tréant|evil-tree
Triceratops|Tricératops|triceratops-head
Troll Limb|Membre de troll|severed-hand
Tyrannosaurus Rex|Tyrannosaure|dinosaur-rex
Unicorn|Licorne|unicorn
Vampire Familiar|Familier de vampire|vampire-cape
Venomous Snake|Serpent venimeux|snake-bite
Violet Fungus|Champignon violet|mushrooms
Vrock|Vrock|vulture
Vulture|Vautour|vulture
Warhorse|Cheval de guerre|cavalry
Warhorse Skeleton|Squelette de cheval de guerre|horse-head
Warrior Infantry|Fantassin|spears
Warrior Veteran|Vétéran|visored-helm
Water Elemental|Élémentaire d’eau|water-splash
Weasel|Belette|squirrel
Werebear|Ours-garou|bear-head
Wereboar|Sanglier-garou|boar-tusks
Wererat|Rat-garou|rat
Weretiger|Tigre-garou|tiger-head
Werewolf|Loup-garou|werewolf
Will-o'-Wisp|Feu follet|candle-light
Winter Wolf|Loup arctique|wolf-head
Worg|Worg|direwolf
Wyvern|Vouivre|wyvern
Xorn|Xorn|triple-claws`.trim().split('\n').map((l) => l.split('|'))].map(([srd, nom, icone]) => [srd, { nom, icone }]))

/** Attaques et pouvoirs : « nom français, icône ». Sans icône : selon la forme de l'attaque. */
export const ATTAQUES = Object.fromEntries(`
Tentacle|Tentacule
Tentacles|Tentacules
Consume Memories|Vol de souvenirs
Dominate Mind|Domination
Rend|Griffes et crocs
Acid Breath|Souffle acide
Cloud of Insects|Nuage d’insectes
Lightning Breath|Souffle de foudre
Fire Breath|Souffle de feu
Sleep Breath|Souffle soporifique
Scorching Sands|Sables brûlants
Repulsion Breath|Souffle répulsif
Thunderclap|Coup de tonnerre
Slowing Breath|Souffle ralentissant
Giggling Magic|Magie hilarante
Weakening Breath|Souffle affaiblissant
Banish|Bannissement
Poison Breath|Souffle empoisonné
Noxious Miasma|Miasme nocif
Cold Breath|Souffle glacial
Paralyzing Breath|Souffle paralysant
Cold Gale|Bourrasque glaciale
Thunderous Slam|Coup tonnant
Whirlwind|Tourbillon
Bite|Morsure
Bites|Morsures
Claw|Griffe
Claws|Griffes
Slam|Coup
Slash|Entaille
Smother|Étouffement
Swallow|Avalement
Pummel|Martèlement
Acid Spray|Jet d’acide
Tail|Queue
Fist|Poing
Rock|Rocher
Arcane Burst|Décharge arcanique
Shortsword|Épée courte
Light Crossbow|Arbalète légère
Heavy Crossbow|Arbalète lourde
Hand Crossbow|Arbalète de poing
Rake|Lacération
Beak|Bec
Beaks|Becs
Burning Hammer|Marteau brûlant
Scimitar|Cimeterre
Pistol|Pistolet
Hurl Flame|Jet de flammes
Petrifying Gaze|Regard pétrifiant
Beard|Barbe
Infernal Glaive|Coutille infernale
Constrict|Constriction
Greataxe|Grande hache
Dissolving Pseudopod|Pseudopode dissolvant
Gore|Cornes
Infernal Sting|Dard infernal
Javelin|Javelot
Morningstar|Morgenstern
Quick Grapple|Saisie rapide
Grab|Saisie
Light Hammer|Marteau léger
Deadly Leap|Bond mortel
Scratch|Griffure
Pike|Pique
Longbow|Arc long
Shortbow|Arc court
Trampling Charge|Charge
Chain|Chaîne
Conjure Infernal Chain|Chaîne infernale
Unnerving Gaze|Regard troublant
Fear Aura|Aura de terreur
Vile Appearance|Aspect répugnant
Gibbering|Babillage
Darkness Aura|Aura de ténèbres
Ram|Coup de tête
Pincer|Pince
Paralyzing Tentacles|Tentacules paralysants
Attach|Étreinte
Moan|Gémissement
Thunderous Mace|Masse tonnante
Thundercloud|Nuage d’orage
Petrifying Bite|Morsure pétrifiante
Club|Gourdin
Ritual Sickle|Serpe rituelle
Pact Blade|Lame du pacte
Crush|Écrasement
Holy Mace|Masse sacrée
Storm Blade|Lame de tempête
Storm Bolt|Trait de tempête
Create Whirlwind|Tourbillon
Unsettling Visage|Visage troublant
Hooves|Sabots
Steam Breath|Souffle de vapeur
Fetid Cloud|Nuage fétide
Foreleg|Patte
Poison Burst|Jet de poison
Vine Staff|Bâton de liane
Verdant Wisp|Feu verdoyant
Vine Lash|Liane
Thorn Burst|Jet d’épines
Blinding Breath|Souffle aveuglant
Talons|Serres
Rock Launch|Jet de rocher
Heated Blade|Lame ardente
Trample|Piétinement
Withering Sword|Épée flétrissante
Entangling Rope|Corde magique
Web Strand|Fil de toile
Battleaxe|Hache de bataille
Burn|Brûlure
Pseudopod|Pseudopode
Engulf|Engloutissement
Withering Touch|Contact flétrissant
Horrific Visage|Visage d’horreur
Possession|Possession
Boulder Toss|Jet de rocher
Sting|Dard
Web|Toile
Gouge|Entaille
Blinding Spittle|Crachat aveuglant
Spear|Lance
Shield Bash|Coup de bouclier
Bone Bow|Arc d’os
Dagger|Dague
Petrifying Breath|Souffle pétrifiant
Bone Cudgel|Gourdin d’os
Longsword|Épée longue
Poisonous Spittle|Crachat empoisonné
Dragon's Breath|Souffle de dragon
Luring Song|Chant envoûtant
Greatsword|Espadon
Searing Fork|Fourche brûlante
Infernal Tail|Queue infernale
Ice Spear|Lance de glace
Frost Breath|Souffle de givre
Restless Touch|Contact troublant
Nightmare|Cauchemar
Wind Swipe|Rafale
Vortex|Vortex
Fling|Projection
Lightning Strike|Foudre
Toxic Ink|Encre toxique
Corrupting Touch|Contact corrupteur
Vile Slime|Bave immonde
Roar|Rugissement
Touch|Contact brûlant
Snake Hair|Chevelure de serpents
Poison Ray|Rayon empoisonné
Ocean Spear|Lance marine
Harpoon|Harpon
Abyssal Glaive|Coutille abyssale
Horror Nimbus|Nimbe d’horreur
Rapier|Rapière
Nightmare Ray|Rayon de cauchemar
Tentacle Slam|Fracas de tentacules
Enthralling Panache|Panache envoûtant
Captain's Charm|Charme du capitaine
Devilish Claw|Griffe diabolique
Fiery Mace|Masse ardente
Radiant Sword|Épée radieuse
Holy Burst|Éclat sacré
Mace|Masse d’armes
Radiant Flame|Flamme radieuse
Psychic Crush|Écrasement mental
Tail Stinger|Dard caudal
Scare|Effroi
Cursed Touch|Contact maudit
Baleful Command|Ordre funeste
Antennae|Antennes
Flame Spear|Lance de flammes
Mockery|Moquerie
Death Glare|Regard de mort
Draining Swipe|Contact d’ombre
Charged Tendril|Vrille électrique
Flying Sword|Épée volante
Slaying Bow|Arc tueur
Blinding Gaze|Regard aveuglant
Radiant Teleport|Téléportation radieuse
Life Drain|Absorption de vie
Mind-Rending Roar|Rugissement mental
Weight of Years|Poids des ans
Necrotic Ray|Rayon nécrotique
Needle Sword|Épée-aiguille
Enchanting Bow|Arc enchanteur
Proboscis|Trompe
Storm Sword|Épée de tempête
Thunderbolt|Éclair
Lightning Storm|Orage
Fiendish Touch|Contact fiélon
Draining Kiss|Baiser drainant
Swarm of Grasping Hands|Mains agrippantes
Cacophony|Cacophonie
Thunderous Bellow|Mugissement tonnant
Warhammer|Marteau de guerre
Hail of Bark|Grêle d’écorce
Radiant Horn|Corne radieuse
Umbral Dagger|Dague d’ombre
Rotting Touch|Contact putréfiant
Shred|Déchirure
Spores|Spores
Stunning Screech|Cri étourdissant
Whelm|Submersion
Handaxe|Hachette
Tusk|Défense
Shock|Décharge
Consume Life|Vol de vie`.trim().split('\n').map((l) => l.split('|')))

/** Actions légendaires que le jeu joue : nom du SRD, nom français. Les autres restent notées dans « simplifie ». */
export const LEGENDAIRES = {
  Lash: 'Coup de fouet', 'Psychic Drain': 'Drain psychique', Pounce: 'Bond', 'Sonic Boom': 'Déflagration sonore', 'Fiery Rays': 'Rayons de feu', 'Commanding Presence': 'Présence impérieuse',
  'Blazing Light': 'Lumière embrasée', 'Guiding Light': 'Lumière guide', 'Mind Invasion': 'Intrusion mentale', Chill: 'Frisson', 'Charging Horn': 'Corne chargeante',
  'Frightful Presence': 'Présence terrifiante', 'Tail Swipe': 'Coup de queue', 'Mind Jolt': 'Secousse mentale', 'Storm Bolt': 'Éclair d’orage', 'Necrotic Strike': 'Frappe nécrotique', 'Arcane Prowl': 'Rôde arcanique', Onslaught: 'Assaut', 'Deathless Strike': 'Frappe immortelle',
  'Cloud of Insects': 'Nuage d’insectes', 'Scorching Sands': 'Sables brûlants', Thunderclap: 'Coup de tonnerre', 'Giggling Magic': 'Magie hilarante', Banish: 'Bannissement', 'Noxious Miasma': 'Miasme nocif', 'Cold Gale': 'Bourrasque glaciale',
  'Toxic Ink': 'Encre toxique', 'Blinding Gaze': 'Regard aveuglant', 'Weight of Years': 'Poids des ans', 'Radiant Teleport': 'Téléportation radieuse', 'World-Shaking Movement': 'Pas qui ébranle le monde', 'Cloaked Flight': 'Vol dissimulé', 'Shimmering Shield': 'Bouclier scintillant',
}

/**
 * Capacités retirées de `simplifie` sans être jouées, parce qu'elles ne changent rien à un combat à deux rangs contre des héros : la raison de chacune
 * (voir docs/combat-cartes.md, « Les auras et les regards des monstres »). Un nom absent d'ici et non joué reste dans `simplifie`.
 */
export const RAISONS_SANS_USAGE = {
  'Aberrant Ground': 'le terrain difficile ralentit un déplacement en mètres ; le jeu n’a que deux rangs, et changer de rang coûte un déplacement quel que soit le sol',
  Shriek: 'le cri prévient les monstres alentour qu’ils ne sont plus surpris ni cachés ; le jeu ne connaît aucune surprise (tous les monstres sont prêts dès la première manche) et le cri ne révèle pas un monstre qui se cache',
  Shapechange: 'la forme (un animal, une brume, un autre visage) sert à passer inaperçu ou à voyager, pas à mieux se battre : le monstre garde ses attaques et sa fiche, et les héros sont déjà face à lui',
  'Major Image': 'une illusion sans matière qui ne blesse personne et ne change ni un coup ni une défense : le jeu n’a ni décor à tromper ni jet d’enquête pour la percer',
  'Mucus Cloud': 'le nuage de mucus n’existe que sous l’eau : aucun combat du jeu ne s’y joue',
  'Ink Cloud': 'le nuage d’encre n’existe que sous l’eau : aucun combat du jeu ne s’y joue',
  'Troll Spawn': 'le membre devient un troll après 24 heures, ou se flétrit : un combat ne dure pas ce temps, et le membre est déjà un monstre qui se bat seul',
  Ephemeral: 'le feu follet ne peut ni porter ni tenir d’objet : cela ne change rien à ses attaques, à sa défense ni à ses déplacements',
  'Confer Fire Resistance': 'le cauchemar donne sa résistance au feu à un cavalier qui le monte : aucun héros du jeu ne monte un destrier noir, le monstre se bat seul',
  'Draconic Origin': 'un choix du meneur de jeu (l’élément du dragon parent) qui ne change rien seul : le demi-dragon a déjà son profil, ses résistances et son souffle',
  'Deathless Agility': 'se désengager et foncer ne sont pas joués (le jeu n’a pas de déplacement libre, comme pour la fuite agile du ticket #209) : la réaction n’a plus rien à faire',
  'Hit Point maximum': 'la maladie (molosse de la mort, otyugh) joue à chaque repos long ou toutes les 24 heures, hors combat : un combat ne dure pas ce temps ; l’état empoisonné du coup reste joué',
  Drain: 'la malédiction de la momie et du seigneur momie dure 24 heures, et le jeu ne compte pas les heures ; les soins bloqués du coup sont joués',
  'Fire Form': 'l’élémentaire de feu entre dans l’espace d’une créature et la brûle ; le jeu n’a pas d’espaces où entrer, seulement des rangs',
}

/** Noms d'attaque qui changent avec l'anatomie du monstre. */
const DEFENSES = { Gore: 'Défenses' }
const PINCE = { Claw: 'Pince' }
const SERRES = { Rend: 'Serres et bec' }
export const PROPRES = { Boar: DEFENSES, 'Giant Boar': DEFENSES, Elephant: DEFENSES, Mammoth: DEFENSES, Crab: PINCE, 'Giant Crab': PINCE, 'Giant Scorpion': PINCE, 'Giant Eagle': SERRES, Griffon: SERRES, Hippogriff: SERRES, Owlbear: SERRES }

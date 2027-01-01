// Les rencontres propres à chaque histoire : des troupes de son thème, à la place des rencontres générales (`RENCONTRES`).
// Chaque rencontre a un palier par tranche de niveaux de l'histoire ; `composer` les remplit comme les autres, avec le même budget.
// Les noms anglais sont dans `src/ui/textes-recits.ts`, par `<id>-<niveau de départ>`.
import type { Palier, Rencontre } from './monstres'

const palier = (depuis: number, nom: string, texte: string, noyaux: string[][], renforts: string[]): Palier => ({ depuis, nom, texte, noyaux, renforts })

/** « Le dernier col » (niveaux 1 à 5) : loups, ours, gobelins du col et méphites de glace. */
export const RENCONTRES_GIVRE: Rencontre[] = [
  { id: 'givre-meute', paliers: [
    palier(1, 'La meute du col', 'Des loups maigres suivent vos traces dans la neige.', [['loup', 'loup']], ['loup', 'dire-wolf']),
    palier(4, 'Les loups blancs', 'Leur chef a la fourrure de la neige, et il n’a pas peur du feu.', [['winter-wolf'], ['dire-wolf', 'dire-wolf']], ['dire-wolf', 'loup', 'winter-wolf']),
  ] },
  { id: 'givre-ours', paliers: [
    palier(1, 'La combe de l’ours', 'Un ours affamé a pris la grotte des chasseurs.', [['brown-bear']], ['black-bear', 'giant-badger', 'brown-bear']),
    palier(4, 'Les ours des glaces', 'Un grand ours blanc, et sa portée.', [['polar-bear', 'brown-bear']], ['brown-bear', 'polar-bear', 'black-bear']),
  ] },
  { id: 'givre-gobelins', paliers: [
    palier(1, 'Le guet des gobelins', 'Les gobelins du col guettent les voyageurs, perchés sur un rocher.', [['gobelin', 'gobelin-archer']], ['gobelin', 'gobelin-archer', 'chef-gobelin']),
    palier(4, 'Le camp du col', 'Des soldats hobgobelins ont rejoint les gobelins.', [['hobgoblin-captain', 'hobgoblin-warrior']], ['gobelin-archer', 'hobgoblin-warrior', 'chef-gobelin', 'hobgoblin-captain']),
  ] },
  { id: 'givre-mephites', paliers: [
    palier(1, 'Les méphites de glace', 'De petits êtres glacés jaillissent des congères.', [['ice-mephit', 'steam-mephit']], ['steam-mephit', 'swarm-of-ravens']),
    palier(4, 'La bourrasque vivante', 'Un élémentaire d’air hurle dans la gorge, ses méphites tourbillonnent autour de lui.', [['air-elemental'], ['ice-mephit', 'ice-mephit']], ['ice-mephit', 'steam-mephit', 'winter-wolf']),
  ] },
]

/** « La nuit longue » (niveaux 5 à 11) : serviteurs du vampire, morts, bêtes de la nuit et gardiens de pierre. */
export const RENCONTRES_NUIT: Rencontre[] = [
  { id: 'nuit-serviteurs', paliers: [
    palier(5, 'Les gens du manoir', 'Des domestiques aux yeux vides portent encore la livrée de la maison.', [['cultist-fanatic', 'vampire-familiar']], ['cultist', 'cultist-fanatic', 'spy', 'priest', 'vampire-familiar']),
    palier(9, 'La maison du vampire', 'Les plus fidèles ont déjà goûté à sa morsure.', [['vampirien', 'cultist-fanatic']], ['cultist-fanatic', 'priest', 'vampire-familiar', 'vampirien', 'spy']),
  ] },
  { id: 'nuit-morts', paliers: [
    palier(5, 'Les morts du cimetière', 'La terre est retournée, et ses habitants marchent.', [['ogre-zombie', 'specter']], ['specter', 'shadow', 'ogre-zombie', 'warhorse-skeleton', 'minotaur-skeleton']),
    palier(9, 'La procession des ombres', 'Des spectres en deuil suivent un cercueil vide.', [['ghost', 'specter']], ['ghost', 'specter', 'shadow', 'ame-en-peine', 'swarm-of-crawling-claws', 'minotaur-skeleton']),
  ] },
  { id: 'nuit-betes', paliers: [
    palier(5, 'Les bêtes de la nuit', 'Les loups hurlent sans lune, et d’autres créatures leur répondent.', [['werewolf', 'dire-wolf']], ['dire-wolf', 'giant-bat', 'swarm-of-bats', 'wererat', 'death-dog']),
    palier(9, 'La chasse sans lune', 'Les garous mènent la chasse, une nuée de chauves-souris au-dessus d’eux.', [['werebear', 'werewolf'], ['wereboar', 'werewolf']], ['werewolf', 'dire-wolf', 'swarm-of-bats', 'weretiger', 'wereboar', 'death-dog']),
  ] },
  { id: 'nuit-gardiens', paliers: [
    palier(5, 'Les gardiens du manoir', 'Les armures de la salle d’armes se sont levées toutes seules.', [['animated-armor', 'gargoyle']], ['animated-armor', 'gargoyle', 'animated-flying-sword', 'flesh-golem']),
    palier(9, 'La salle des statues', 'Les statues du vestibule tournent la tête.', [['flesh-golem', 'gargoyle']], ['gargoyle', 'animated-armor', 'flesh-golem', 'shield-guardian']),
  ] },
]

/** « Le gouffre sans fond » (niveaux 11 à 20) : spectres, ossements, créatures des profondeurs et diables. */
export const RENCONTRES_GOUFFRE: Rencontre[] = [
  { id: 'gouffre-cloches', paliers: [
    palier(11, 'Les cloches qui sonnent', 'Chaque coup de cloche réveille un spectre.', [['vampire'], ['ame-en-peine', 'vampirien'], ['ame-en-peine', 'specter']], ['ghost', 'ame-en-peine', 'vampirien', 'specter']),
    palier(14, 'Le chœur des spectres', 'Ils chantent faux, et chaque note vous glace.', [['vampire', 'vampirien'], ['ghost', 'ame-en-peine', 'vampirien'], ['ghost', 'ame-en-peine']], ['ghost', 'ame-en-peine', 'vampirien']),
    { ...palier(17, 'Le glas', 'Un seigneur de la nuit conduit le chœur.', [['vampire', 'vampire'], ['vampire'], ['ame-en-peine', 'ame-en-peine', 'vampirien']], ['vampirien', 'vampire', 'seigneur-momie']), maximum: { 'seigneur-momie': 0 } },
  ] },
  { id: 'gouffre-garde', paliers: [
    palier(11, 'Les sentinelles', 'Les gardes de pierre de la ville montent toujours la garde.', [['golem-pierre'], ['clay-golem', 'shield-guardian'], ['flesh-golem', 'shield-guardian']], ['shield-guardian', 'clay-golem', 'flesh-golem', 'gargoyle']),
    palier(14, 'La garnison de fer', 'Les gardes de fer n’ont jamais reçu l’ordre de s’arrêter.', [['golem-fer'], ['golem-pierre', 'golem-pierre'], ['clay-golem', 'shield-guardian']], ['golem-pierre', 'clay-golem', 'shield-guardian', 'gargoyle']),
    { ...palier(17, 'La garde du dernier roi', 'Les gardes du dernier roi n’ont jamais quitté leur poste.', [['seigneur-momie'], ['golem-fer', 'golem-fer'], ['golem-fer']], ['golem-fer', 'seigneur-momie', 'vampirien']), maximum: { 'seigneur-momie': 0, vampirien: 3, 'golem-fer': 1 } },
  ] },
  { id: 'gouffre-profondeurs', paliers: [
    palier(11, 'Les galeries du fond', 'Quelque chose creuse sous la ville, et il a faim.', [['roper', 'otyugh'], ['cloaker']], ['grick', 'otyugh', 'roper', 'chuul', 'cloaker', 'gibbering-mouther']),
    palier(14, 'Le lac noir', 'Des yeux sans paupières vous regardent hors de l’eau.', [['purple-worm'], ['aboleth'], ['cloaker', 'chuul']], ['chuul', 'otyugh', 'cloaker', 'drider', 'aboleth']),
    palier(17, 'Le ver des abîmes', 'La terre tremble : quelque chose de très long passe dessous.', [['purple-worm', 'aboleth'], ['purple-worm']], ['aboleth', 'cloaker', 'roper', 'drider', 'otyugh', 'purple-worm']),
  ] },
  { id: 'gouffre-tresor', paliers: [
    palier(11, 'Le trésor de la ville', 'Un dragon rouge a élu domicile dans la salle du trésor engloutie.', [['jeune-dragon-rouge', 'dragon-blanc'], ['jeune-dragon-rouge']], ['dragon-blanc', 'jeune-dragon-rouge']),
    palier(14, 'La couche du dragon', 'Il dort sur l’or d’une ville entière, et son sommeil est léger.', [['dragon-rouge-adulte'], ['jeune-dragon-rouge', 'jeune-dragon-rouge']], ['jeune-dragon-rouge', 'dragon-rouge-adulte']),
    palier(17, 'Le dragon des profondeurs', 'Il est vieux comme la ville, et des siècles sans soleil lui ont appris la patience.', [['dragon-blanc-ancien'], ['dragon-rouge-adulte', 'dragon-rouge-adulte'], ['dragon-rouge-adulte']], ['jeune-dragon-rouge', 'geant-feu', 'dragon-rouge-adulte']),
  ] },
  { id: 'gouffre-diables', paliers: [
    palier(11, 'Les créanciers', 'Des diables viennent réclamer ce que la ville leur doit.', [['barbed-devil', 'bearded-devil']], ['bearded-devil', 'imp', 'barbed-devil', 'chain-devil', 'quasit']),
    palier(14, 'La cour de fer', 'Des chaînes cliquettent derrière chaque porte.', [['ice-devil', 'chain-devil'], ['bone-devil'], ['chain-devil', 'barbed-devil']], ['barbed-devil', 'chain-devil', 'bone-devil', 'erinyes']),
    palier(17, 'Le tribunal d’en bas', 'Le jugement est rendu avant que vous ayez parlé.', [['pit-fiend'], ['horned-devil', 'erinyes']], ['erinyes', 'horned-devil', 'bone-devil', 'ice-devil']),
  ] },
]

/** « La mare aux fées » (niveaux 1 à 5) : trois rencontres du marais et trois des fées. Chaque étape propose une de chaque famille. */
export const RENCONTRES_MARE: Rencontre[] = [
  { id: 'mare-crapauds', famille: 'marais', paliers: [
    palier(1, 'Les crapauds de la berge', 'Des grenouilles grosses comme des chiens bondissent hors des roseaux.', [['giant-toad', 'giant-frog'], ['giant-frog', 'giant-frog']], ['giant-frog', 'frog', 'giant-toad']),
    palier(4, 'Le chant des crapauds', 'Ça croasse, ça mord, et quelque chose de bien plus gros attend dans l’eau.', [['giant-crocodile'], ['giant-toad', 'giant-toad']], ['giant-toad', 'crocodile', 'ochre-jelly', 'giant-crocodile']),
  ] },
  { id: 'mare-serpents', famille: 'marais', paliers: [
    palier(1, 'Les serpents des roseaux', 'Quelque chose glisse sous la vase, et siffle.', [['giant-constrictor-snake'], ['constrictor-snake', 'constrictor-snake']], ['venomous-snake', 'flying-snake', 'constrictor-snake']),
    palier(4, 'Le nid des vipères', 'Un énorme serpent veille sur un nid grouillant.', [['swarm-of-venomous-snakes', 'giant-constrictor-snake'], ['giant-constrictor-snake']], ['giant-constrictor-snake', 'swarm-of-venomous-snakes', 'giant-venomous-snake']),
  ] },
  { id: 'mare-vase', famille: 'marais', paliers: [
    palier(1, 'Dans la vase', 'Un crocodile somnole, les yeux à fleur d’eau.', [['crocodile', 'giant-lizard']], ['giant-crab', 'giant-lizard', 'crocodile']),
    palier(4, 'La vase qui avance', 'Une gelée jaune sort de la boue, et elle ronge tout.', [['shambling-mound'], ['ochre-jelly', 'crocodile']], ['crocodile', 'gray-ooze', 'ochre-jelly', 'shambling-mound']),
  ] },
  { id: 'mare-lutins', famille: 'fees', paliers: [
    palier(1, 'Les lutins de la rive', 'De minuscules ailes, de grands éclats de rire, et des flèches dans le dos.', [['sprite', 'sprite']], ['sprite', 'blink-dog', 'satyr']),
    palier(4, 'La ronde des satyres', 'La flûte joue, et vos pieds veulent suivre.', [['centaur-trooper', 'satyr', 'dryad'], ['satyr', 'dryad']], ['blink-dog', 'satyr', 'dryad', 'centaur-trooper', 'giant-elk']),
  ] },
  { id: 'mare-bois', famille: 'fees', paliers: [
    palier(1, 'La haie des dryades', 'Les buissons de la berge se referment derrière vous.', [['dryad']], ['awakened-shrub', 'blink-dog', 'sprite', 'dryad']),
    palier(4, 'Le bosquet éveillé', 'Les arbres ont des bras, et la dryade les mène.', [['awakened-tree', 'awakened-tree', 'dryad'], ['awakened-tree', 'dryad']], ['dryad', 'awakened-tree', 'giant-owl', 'giant-elk']),
  ] },
  { id: 'mare-feux', famille: 'fees', paliers: [
    palier(1, 'Les lumières de la mare', 'De petites lumières dansent au-dessus de l’eau. Elles vous appellent.', [['sprite', 'blink-dog']], ['sprite', 'blink-dog', 'swarm-of-insects']),
    palier(4, 'Les feux follets', 'Les lumières se sont rapprochées, et elles ne sont pas amicales.', [['will-o-wisp', 'will-o-wisp', 'sprite'], ['will-o-wisp', 'sprite']], ['will-o-wisp', 'sprite', 'blink-dog', 'centaur-trooper']),
  ] },
]

/** Le combat final de « La mare aux fées » : la guenaude, et les renforts choisis par `Recit.boss.renforts`. */
export const RENCONTRE_BOSS_MARE: Rencontre = {
  // Deux feux follets au plus : depuis qu'ils boivent la vie d'un héros tombé (ticket #229), trois font trop pencher le combat.
  id: 'mare-guenaude', paliers: [{ ...palier(5, 'La cabane de la guenaude', 'Elle cuit sa soupe dans la mare, et vous êtes invités.', [['green-hag']], ['giant-crocodile', 'will-o-wisp', 'giant-toad']), maximum: { 'will-o-wisp': 2 } }],
}

/** « Le tombeau du soleil » (niveaux 5 à 11) : momies, morts du sable, bêtes du désert, gnolls et statues vivantes. */
export const RENCONTRES_TOMBEAU: Rencontre[] = [
  { id: 'tombeau-momies', paliers: [
    palier(5, 'Les bandelettes', 'Des momies sortent des tombes ouvertes, et traînent derrière elles des lambeaux de lin.', [['momie', 'momie'], ['momie', 'goule']], ['momie', 'goule', 'giant-scorpion', 'momie']),
    palier(7, 'La procession funéraire', 'Les porteurs de cercueils marchent encore, au rythme d’un chant que personne n’entend.', [['momie', 'momie', 'momie'], ['momie', 'momie', 'goule']], ['momie', 'goule', 'necrophage', 'ame-en-peine']),
  ] },
  { id: 'tombeau-sable', paliers: [
    palier(5, 'Les ombres des dunes', 'Des ombres se détachent des dunes et filent à ras du sol.', [['shadow', 'goule']], ['shadow', 'goule', 'bleme', 'specter']),
    palier(7, 'Le vent des morts', 'Un souffle chaud porte des voix, et les voix ont des mains.', [['ame-en-peine', 'specter', 'shadow'], ['specter', 'shadow', 'necrophage']], ['specter', 'shadow', 'necrophage', 'ame-en-peine', 'vampirien']),
  ] },
  { id: 'tombeau-betes', paliers: [
    palier(5, 'Les bêtes du désert', 'Un scorpion grand comme un cheval sort des rochers, et des chacals suivent pour les restes.', [['giant-scorpion', 'jackal']], ['jackal', 'giant-vulture', 'scorpion', 'giant-scorpion', 'giant-hyena']),
    palier(7, 'Le nid du sable', 'Quelque chose a creusé un nid sous le sable, et des queues à dard en sortent.', [['sphinx-of-lore', 'giant-scorpion'], ['lamia', 'giant-scorpion', 'giant-scorpion']], ['giant-scorpion', 'giant-vulture', 'giant-hyena', 'lamia', 'sphinx-of-lore']),
  ] },
  { id: 'tombeau-gnolls', paliers: [
    palier(5, 'Les pillards à crocs', 'Des gnolls rient dans la nuit. Ils ont suivi l’odeur de votre eau.', [['gnoll-warrior', 'gnoll-warrior', 'giant-hyena'], ['gnoll-warrior', 'giant-hyena']], ['gnoll-warrior', 'giant-hyena', 'lamia', 'giant-scorpion']),
    palier(7, 'La meute du sable', 'Leur bande est nombreuse, et leurs hyènes sont plus grosses que des chevaux.', [['sphinx-of-lore', 'gnoll-warrior', 'gnoll-warrior'], ['manticore', 'gnoll-warrior', 'gnoll-warrior'], ['lamia', 'gnoll-warrior', 'gnoll-warrior'], ['gnoll-warrior', 'gnoll-warrior', 'giant-hyena']], ['manticore', 'lamia', 'gnoll-warrior', 'giant-scorpion', 'giant-hyena']),
  ] },
  { id: 'tombeau-statues', paliers: [
    palier(5, 'Les gardiens de grès', 'Des statues de grès bloquent l’allée, et leurs yeux de verre vous suivent.', [['gargoyle', 'animated-armor']], ['gargoyle', 'animated-armor', 'animated-flying-sword', 'flesh-golem']),
    palier(7, 'L’allée des sphinx', 'Les statues de l’allée tournent la tête, puis l’une d’elles descend de son socle.', [['sphinx-of-wonder', 'gargoyle'], ['flesh-golem', 'gargoyle']], ['gargoyle', 'animated-armor', 'flesh-golem', 'clay-golem', 'sphinx-of-wonder']),
  ] },
]

/** Le combat final du « Tombeau du soleil » : le seigneur momie, et les renforts de la rencontre (ou ceux de `Recit.boss.renforts`). */
export const RENCONTRE_BOSS_TOMBEAU: Rencontre = {
  // Une momie et une âme en peine au plus, pas de spectre : depuis que le sable tourne autour du seigneur (ticket #235), il aveugle le groupe et se dérobe aux coups.
  id: 'tombeau-seigneur', paliers: [{ ...palier(11, 'La chambre du soleil noir', 'Il se lève de son sarcophage d’or, et le sable se met à tourner autour de lui.', [['seigneur-momie']], ['momie', 'momie', 'ame-en-peine', 'specter']), maximum: { momie: 1, 'ame-en-peine': 1, specter: 0 } }],
}

/** « La forge du volcan » (niveaux 11 à 20) : créatures de feu, diables, golems de fer, molosses, géants et dragons de la montagne. */
export const RENCONTRES_FORGE: Rencontre[] = [
  { id: 'forge-braises', paliers: [
    palier(11, 'Les gardiens de braise', 'De petits êtres de bronze et de flamme battent le fer sans jamais lever la tête.', [['fire-elemental', 'azer-sentinel'], ['azer-sentinel', 'azer-sentinel']], ['magmin', 'magma-mephit', 'azer-sentinel', 'salamander', 'fire-elemental']),
    palier(14, 'La coulée vivante', 'La lave s’est levée, et elle a des poings.', [['fire-elemental', 'azer-sentinel'], ['salamander']], ['azer-sentinel', 'magmin', 'salamander', 'fire-elemental']),
    palier(17, 'Les seigneurs de la flamme', 'Ici, le feu a ses princes, et tout ce qui brûle leur obéit.', [['efreeti', 'salamander'], ['efreeti'], ['fire-elemental', 'salamander']], ['salamander', 'fire-elemental', 'efreeti', 'azer-sentinel']),
  ] },
  { id: 'forge-diables', paliers: [
    palier(11, 'Les contremaîtres', 'Des diables surveillent les galeries, un fouet de chaîne à la main.', [['barbed-devil', 'bearded-devil'], ['chain-devil', 'imp']], ['bearded-devil', 'imp', 'barbed-devil', 'chain-devil', 'quasit']),
    palier(14, 'Le comptoir des diables', 'Chaque ouvrier a signé, et chaque signature se paie en flammes.', [['horned-devil', 'barbed-devil'], ['bone-devil'], ['chain-devil', 'barbed-devil']], ['barbed-devil', 'chain-devil', 'bone-devil', 'imp']),
    palier(17, 'Les maîtres de forge', 'Les grands diables ont quitté leurs bureaux pour surveiller la dernière coulée.', [['horned-devil', 'bone-devil'], ['horned-devil', 'vrock'], ['bone-devil', 'vrock']], ['horned-devil', 'bone-devil', 'vrock', 'barbed-devil']),
  ] },
  { id: 'forge-golems', paliers: [
    palier(11, 'Les marteaux mécaniques', 'Les marteaux s’abattent sans ouvrier : un golem guide leur cadence.', [['golem-pierre'], ['clay-golem', 'animated-armor']], ['animated-armor', 'clay-golem', 'flesh-golem', 'golem-pierre']),
    palier(14, 'Les golems du four', 'Ils sortent du four, encore rouges, et leur seule consigne est de frapper.', [['golem-fer'], ['golem-pierre', 'golem-pierre'], ['clay-golem', 'golem-pierre']], ['golem-pierre', 'clay-golem', 'animated-armor', 'flesh-golem']),
    palier(17, 'La chaîne de montage', 'Les golems se succèdent sans fin sur le tapis de fer.', [['golem-fer', 'golem-fer'], ['golem-fer', 'golem-pierre'], ['golem-fer']], ['golem-fer', 'golem-pierre', 'clay-golem']),
  ] },
  { id: 'forge-chiens', paliers: [
    palier(11, 'Les chiens de la forge', 'Des molosses à la gueule de braise rôdent entre les enclumes.', [['vrock', 'hell-hound'], ['hell-hound', 'hell-hound']], ['hell-hound', 'magmin', 'vrock', 'salamander']),
    palier(14, 'La meute enflammée', 'Ils sont plus nombreux, et un diable les tient en laisse.', [['hell-hound', 'hell-hound', 'chain-devil'], ['hell-hound', 'barbed-devil']], ['hell-hound', 'barbed-devil', 'chain-devil', 'magmin']),
    palier(17, 'Les molosses du maître', 'Un vrock hurle, et la meute avance dans le feu.', [['vrock', 'hell-hound', 'hell-hound'], ['vrock']], ['hell-hound', 'vrock', 'horned-devil', 'salamander']),
  ] },
  { id: 'forge-geants', paliers: [
    palier(11, 'La grande enclume', 'Une épée grande comme une porte refroidit sur l’enclume, et elle est bien gardée.', [['geant-feu'], ['hell-hound', 'azer-sentinel']], ['hell-hound', 'magmin', 'azer-sentinel', 'geant-feu']),
    palier(14, 'Les fours hauts', 'Géants et dragons se partagent ces fours, et ils n’aiment pas les visites.', [['jeune-dragon-rouge', 'geant-feu'], ['jeune-dragon-rouge'], ['geant-feu', 'geant-feu']], ['geant-feu', 'jeune-dragon-rouge', 'hell-hound', 'salamander']),
    palier(17, 'Le bord du cratère', 'Une ombre immense se lève du cratère, et le ciel devient rouge.', [['dragon-rouge-adulte'], ['geant-feu', 'geant-feu'], ['jeune-dragon-rouge', 'geant-feu']], ['jeune-dragon-rouge', 'geant-feu', 'dragon-rouge-adulte', 'salamander']),
  ] },
]

/** Le combat final de « La forge du volcan » : le balor, et les renforts de la rencontre (ou ceux de `Recit.boss.renforts`). */
export const RENCONTRE_BOSS_FORGE: Rencontre = {
  id: 'forge-balor', paliers: [palier(17, 'Le cœur du volcan', 'Il se dresse au milieu de la lave, ailes ouvertes, et son fouet de feu claque.', [['balor']], ['imp', 'quasit', 'lemure', 'magmin'])],
}

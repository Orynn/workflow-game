import { carteDuSort, CARTES_SORTS, REPRIS, SORTS_SRD } from './sorts'
import { BASES_ARMES, BASES_SORTS, CARTES_CLASSES, CONSEILS } from './cartes-classes'
import { INFOS, sortMaximal } from './classes'
import { baseArmee, cartesArme, CARTES_ARMES } from './armes'
import { melanger } from './hasard'
import { cartesObjets, cartesPortees, OBJETS } from './objets'
import { cartesOrigines, origineDe } from './origines'
import type { Carte, Classe, Combo, Fiche } from './types'

/** Valeur moyenne de n dés à f faces. */
const d = (n: number, f: number) => (n * (f + 1)) / 2

const liste: Carte[] = [
  // Guerrier
  { id: 'frappe-lourde', nom: 'Frappe lourde', classe: 'guerrier', type: 'action', niveau: 1, emplacement: 0, copies: 2, icone: 'broadsword', cible: 'ennemi', portee: 'melee', texte: 'Attaque de mêlée à deux mains, plus puissante que l’attaque de base.', attaque: { nombre: 1, des: d(2, 6), mod: true, genre: 'arme', degats: 'arme' } },
  { id: 'renversement', nom: 'Renversement', classe: 'guerrier', type: 'action', niveau: 1, emplacement: 0, copies: 2, icone: 'warhammer', cible: 'ennemi', portee: 'melee', texte: 'Attaque de mêlée au marteau. Si elle touche, sauvegarde de Constitution ou la cible est à terre.', attaque: { nombre: 1, des: d(1, 10), mod: true, genre: 'arme', degats: 'contondant', surTouche: [{ etat: 'aTerre', duree: 0, sauvegarde: 'con' }] } },
  { id: 'enchainement', nom: 'Enchaînement', classe: 'guerrier', type: 'action', niveau: 1, emplacement: 0, copies: 2, icone: 'sword-spin', cible: 'ennemi', portee: 'melee', texte: 'Attaque de mêlée. Si elle touche, blesse aussi un autre ennemi du même rang.', attaque: { nombre: 1, des: d(1, 12), mod: true, genre: 'arme', degats: 'arme', enchaine: d(1, 12) } },
  { id: 'sape', nom: 'Sape', classe: 'guerrier', type: 'action', niveau: 1, emplacement: 0, copies: 1, icone: 'sword-break', cible: 'ennemi', portee: 'melee', texte: 'Attaque de mêlée. Si elle touche, la prochaine attaque de la cible a un désavantage.', attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'arme', degats: 'arme', surTouche: [{ etat: 'gene', duree: null }] } },
  { id: 'defi', nom: 'Cri de défi', classe: 'guerrier', type: 'bonus', niveau: 1, emplacement: 0, copies: 1, icone: 'shouting', cible: 'ennemi', texte: 'Le monstre choisi change de cible et vise le guerrier.', special: 'defi' },
  { id: 'second-souffle', nom: 'Second souffle', classe: 'guerrier', type: 'bonus', niveau: 1, emplacement: 0, copies: 1, icone: 'heart-plus', croissance: true, cible: 'soi', unique: true, texte: 'Le guerrier récupère des PV.', soin: { des: d(1, 10), plus: 'niveau' } },
  { id: 'fougue', nom: 'Fougue', classe: 'guerrier', type: 'libre', niveau: 2, emplacement: 0, copies: 1, icone: 'sprint', renfort: { niveau: 17, copies: 2 }, cible: 'soi', unique: true, texte: 'Le guerrier regagne son action.', special: 'fougue' },
  { id: 'parade', nom: 'Parade', classe: 'guerrier', type: 'reaction', niveau: 1, emplacement: 0, copies: 2, icone: 'crossed-swords', croissance: true, cible: 'aucune', texte: 'Réduit les dégâts d’un coup reçu.', reaction: { pour: 'soi', reduction: d(1, 10), plus: 'for' } },
  { id: 'interposition', nom: 'Interposition', classe: 'guerrier', type: 'reaction', niveau: 1, emplacement: 0, copies: 1, icone: 'shield-reflect', croissance: true, cible: 'aucune', texte: 'Réduit les dégâts d’un coup reçu par un allié.', reaction: { pour: 'allie', reduction: d(1, 10), plus: 'maitrise' } },
  { id: 'frappe-ajustee', nom: 'Frappe ajustée', classe: 'guerrier', type: 'action', niveau: 5, emplacement: 0, copies: 2, icone: 'sword-wound', cible: 'ennemi', portee: 'melee', texte: 'Attaque de mêlée. Si elle touche, la prochaine attaque contre la cible a l’avantage.', attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'arme', degats: 'arme', surTouche: [{ etat: 'vise', duree: null }] } },
  { id: 'elan-heroique', nom: 'Élan héroïque', classe: 'guerrier', type: 'libre', niveau: 10, emplacement: 0, copies: 2, icone: 'laurel-crown', cible: 'soi', texte: 'Avantage à la prochaine attaque de la manche.', effets: [{ etat: 'avantage', duree: 0 }] },

  // Roublard
  { id: 'seconde-lame', nom: 'Seconde lame', classe: 'roublard', type: 'bonus', niveau: 1, emplacement: 0, copies: 2, icone: 'daggers', cible: 'ennemi', portee: 'souple', texte: 'Attaque légère supplémentaire, sans bonus aux dégâts.', attaque: { nombre: 1, des: d(1, 6), mod: false, genre: 'arme', degats: 'arme' } },
  { id: 'ouverture', nom: 'Ouverture', classe: 'roublard', type: 'action', niveau: 1, emplacement: 0, copies: 2, icone: 'piercing-sword', cible: 'ennemi', portee: 'souple', texte: 'Attaque. Si elle touche, la prochaine attaque contre la cible a l’avantage.', attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'arme', degats: 'arme', surTouche: [{ etat: 'vise', duree: null }] } },
  { id: 'lame-empoisonnee', nom: 'Lame empoisonnée', classe: 'roublard', type: 'action', niveau: 1, emplacement: 0, copies: 1, icone: 'dripping-sword', cible: 'ennemi', portee: 'souple', texte: 'Attaque. Si elle touche, sauvegarde de Constitution ou la cible est empoisonnée jusqu’à la fin de la manche suivante.', attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'arme', degats: 'arme', surTouche: [{ etat: 'empoisonne', duree: 1, sauvegarde: 'con' }] } },
  { id: 'fiole-acide', nom: 'Fiole d’acide', classe: 'roublard', type: 'action', niveau: 1, emplacement: 0, copies: 1, icone: 'round-bottom-flask', fin: 10, cible: 'ennemi', portee: 'distance', texte: 'Sauvegarde de Dextérité ou la cible subit des dégâts d’acide, moitié si réussie.', sauvegarde: { carac: 'dex', des: d(4, 6), degats: 'acide', moitie: true } },
  { id: 'visee', nom: 'Visée stable', classe: 'roublard', type: 'bonus', niveau: 3, emplacement: 0, copies: 2, icone: 'archery-target', cible: 'soi', texte: 'Avantage à la prochaine attaque de la manche. Coûte aussi le déplacement.', special: 'visee' },
  { id: 'cacher', nom: 'Se cacher', classe: 'roublard', type: 'bonus', niveau: 1, emplacement: 0, copies: 1, icone: 'hood', cible: 'soi', texte: 'Depuis l’arrière : avantage à la prochaine attaque et désavantage aux attaques subies, pour cette manche.', special: 'cacher' },
  { id: 'foulee', nom: 'Foulée rusée', classe: 'roublard', type: 'bonus', niveau: 2, emplacement: 0, copies: 1, icone: 'running-ninja', cible: 'soi', texte: 'Change de rang sans attaque d’opportunité et pioche une carte.', special: 'foulee' },
  { id: 'roulade', nom: 'Roulade', classe: 'roublard', type: 'reaction', niveau: 1, emplacement: 0, copies: 2, icone: 'dodging', cible: 'aucune', texte: '+4 à la CA contre le coup reçu.', reaction: { pour: 'soi', ca: 4 } },
  { id: 'esquive-instinctive', nom: 'Esquive instinctive', classe: 'roublard', type: 'reaction', niveau: 5, emplacement: 0, copies: 2, icone: 'back-forth', cible: 'aucune', texte: 'Réduit de moitié les dégâts du coup reçu.', reaction: { pour: 'soi', moitie: true } },
  { id: 'croc-en-jambe', nom: 'Croc-en-jambe', classe: 'roublard', type: 'action', niveau: 5, emplacement: 0, copies: 1, icone: 'falling', cible: 'ennemi', portee: 'souple', texte: 'Attaque. Si elle touche, sauvegarde de Dextérité ou la cible est à terre.', attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'arme', degats: 'arme', surTouche: [{ etat: 'aTerre', duree: 0, sauvegarde: 'dex' }] } },
  { id: 'poudre-aveuglante', nom: 'Poudre aveuglante', classe: 'roublard', type: 'action', niveau: 14, emplacement: 0, copies: 1, icone: 'sight-disabled', cible: 'ennemi', portee: 'souple', texte: 'Attaque. Si elle touche, sauvegarde de Dextérité ou la cible est aveuglée jusqu’à la fin de la manche suivante.', attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'arme', degats: 'arme', surTouche: [{ etat: 'aveugle', duree: 1, sauvegarde: 'dex' }] } },
  { id: 'assommer', nom: 'Assommer', classe: 'roublard', type: 'action', niveau: 14, emplacement: 0, copies: 1, icone: 'knockout', cible: 'ennemi', portee: 'souple', texte: 'Attaque. Si elle touche, sauvegarde de Constitution ou la cible dort jusqu’à être blessée. Nouvel essai à chaque tour.', attaque: { nombre: 1, des: d(1, 6), mod: true, genre: 'arme', degats: 'arme', surTouche: [{ etat: 'endormi', duree: null, sauvegarde: 'con', repete: 'con' }] } },
  { id: 'reflexes-voleur', nom: 'Réflexes de voleur', classe: 'roublard', type: 'libre', niveau: 17, emplacement: 0, copies: 1, icone: 'running-shoe', cible: 'soi', unique: true, texte: 'Le roublard regagne son action, et peut refaire une attaque sournoise.', special: 'fougue' },
  { id: 'coup-de-chance', nom: 'Coup de chance', classe: 'roublard', type: 'libre', niveau: 20, emplacement: 0, copies: 1, icone: 'clover', cible: 'soi', unique: true, texte: 'Sa prochaine attaque de la manche est un 20 : critique garanti.', special: 'chance' },

  // Clerc
  { id: 'eclair-guidant', nom: 'Rayon guide', classe: 'clerc', type: 'action', niveau: 1, emplacement: 1, copies: 2, icone: 'sunbeams', fin: 10, surclasse: { des: d(1, 6) }, cible: 'ennemi', portee: 'distance', texte: 'Attaque de sort. Si elle touche, la prochaine attaque contre la cible a l’avantage.', attaque: { nombre: 1, des: d(4, 6), mod: false, genre: 'sort', degats: 'radiant', surTouche: [{ etat: 'vise', duree: null }] } },
  { id: 'soins', nom: 'Soins', classe: 'clerc', type: 'action', niveau: 1, emplacement: 1, copies: 2, icone: 'healing', surclasse: { des: d(2, 8) }, cible: 'allie', texte: 'Un héros récupère beaucoup de PV. Relève un héros inconscient, qui peut encore agir.', soin: { des: d(2, 8), plus: 'mod' } },
  { id: 'mot-guerison', nom: 'Mot de guérison', classe: 'clerc', type: 'bonus', niveau: 1, emplacement: 1, copies: 2, icone: 'health-increase', surclasse: { des: d(2, 4) }, cible: 'allie', texte: 'Un héros récupère des PV. Relève un héros inconscient, qui peut encore agir.', soin: { des: d(2, 4), plus: 'mod' } },
  { id: 'benediction', nom: 'Bénédiction', classe: 'clerc', type: 'action', niveau: 1, emplacement: 1, copies: 1, icone: 'prayer', cible: 'aucune', concentration: true, texte: 'Tous les héros debout : +2 aux attaques et aux sauvegardes.', special: 'benediction' },
  { id: 'bouclier-foi', nom: 'Bouclier de la foi', classe: 'clerc', type: 'bonus', niveau: 1, emplacement: 1, copies: 1, icone: 'templar-shield', fin: 12, cible: 'allie', concentration: true, texte: 'Un héros gagne +2 à la CA.', effets: [{ etat: 'foi', duree: null }] },
  { id: 'etincelle', nom: 'Étincelle divine', classe: 'clerc', type: 'action', niveau: 2, fin: 12, emplacement: 0, copies: 1, icone: 'sun-radiations', cible: 'ennemi', portee: 'distance', unique: true, texte: 'Sauvegarde de Constitution : dégâts radiants, moitié si réussie.', sauvegarde: { carac: 'con', des: d(3, 8), degats: 'radiant', moitie: true } },
  { id: 'renvoi', nom: 'Renvoi des morts-vivants', classe: 'clerc', type: 'action', niveau: 2, emplacement: 0, copies: 1, icone: 'holy-symbol', cible: 'aucune', zone: 'tous', seulement: ['mort-vivant'], unique: true, texte: 'Morts-vivants : sauvegarde de Sagesse ou fuir jusqu’à être blessé, 2 manches au plus.', sauvegarde: { carac: 'sag', des: 0, degats: 'radiant', moitie: false, effets: [{ etat: 'effraye', duree: 1 }] } },
  { id: 'arme-spirituelle', nom: 'Arme spirituelle', classe: 'clerc', type: 'bonus', niveau: 3, emplacement: 2, copies: 1, icone: 'winged-sword', surclasse: { des: d(1, 8) }, cible: 'ennemi', portee: 'distance', concentration: true, texte: 'Attaque de sort, puis nouvelle attaque au début de chaque manche contre l’ennemi le plus blessé.', attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'sort', degats: 'force' }, repete: true },
  { id: 'esprits-gardiens', repete: true, nom: 'Esprits gardiens', classe: 'clerc', type: 'action', niveau: 5, emplacement: 3, surclasse: { des: d(1, 8) }, copies: 1, icone: 'angel-outfit', cible: 'aucune', zone: 'rang', concentration: true, texte: 'Ennemis au contact, à chaque manche : sauvegarde de Sagesse, moitié des dégâts si réussie.', sauvegarde: { carac: 'sag', des: d(3, 8), degats: 'radiant', moitie: true } },
  { id: 'guerison-groupe', nom: 'Mot de guérison de groupe', classe: 'clerc', type: 'bonus', niveau: 5, emplacement: 3, surclasse: { des: d(1, 4) }, copies: 1, icone: 'three-friends', cible: 'aucune', texte: 'Soigne tous les héros, même inconscients.', soin: { des: d(2, 4), plus: 'mod', tous: true } },
  { id: 'gardien-foi', nom: 'Gardien de la foi', classe: 'clerc', type: 'action', niveau: 7, fin: 12, emplacement: 4, copies: 1, icone: 'guarded-tower', cible: 'ennemi', portee: 'distance', zone: 'rang', cibles: 3, texte: 'Trois ennemis du même rang : sauvegarde de Dextérité, moitié des dégâts si réussie.', sauvegarde: { carac: 'dex', des: 20, degats: 'radiant', moitie: true } },
  { id: 'colonne-flamme', nom: 'Colonne de flamme', classe: 'clerc', type: 'action', niveau: 9, emplacement: 5, surclasse: { des: d(2, 6) }, copies: 1, icone: 'fire-silhouette', cible: 'ennemi', portee: 'distance', zone: 'voisins', texte: 'La cible et deux voisins du même rang : sauvegarde de Dextérité, moitié des dégâts si réussie.', sauvegarde: { carac: 'dex', des: d(10, 6), degats: 'radiant', moitie: true } },
  { id: 'soins-groupe', nom: 'Soins de groupe', classe: 'clerc', type: 'action', niveau: 9, emplacement: 5, surclasse: { des: d(1, 8) }, copies: 1, icone: 'heart-wings', cible: 'aucune', texte: 'Tous les héros récupèrent beaucoup de PV, même inconscients.', soin: { des: d(5, 8), plus: 'mod', tous: true } },
  { id: 'intervention', nom: 'Intervention divine', classe: 'clerc', type: 'action', niveau: 10, emplacement: 0, copies: 1, icone: 'holy-grail', cible: 'aucune', unique: true, texte: 'Soins de groupe sans dépenser d’emplacement.', soin: { des: d(5, 8), plus: 'mod', tous: true } },
  { id: 'guerison', nom: 'Guérison', classe: 'clerc', type: 'action', niveau: 11, emplacement: 6, surclasse: { des: 10 }, copies: 1, icone: 'remedy', cible: 'allie', texte: 'Un héros récupère 70 PV, même inconscient.', soin: { des: 70, plus: 'rien' } },
  { id: 'contamination', nom: 'Contamination', classe: 'clerc', type: 'action', niveau: 11, emplacement: 6, copies: 1, icone: 'poison-cloud', cible: 'ennemi', portee: 'distance', texte: 'Sauvegarde de Constitution : lourds dégâts nécrotiques, moitié si réussie.', sauvegarde: { carac: 'con', des: d(14, 6), degats: 'necrotique', moitie: true } },
  { id: 'tempete-feu', nom: 'Tempête de feu', classe: 'clerc', type: 'action', niveau: 13, emplacement: 7, copies: 1, icone: 'burning-forest', cible: 'aucune', zone: 'tous', texte: 'Tous les ennemis : sauvegarde de Dextérité, moitié des dégâts si réussie.', sauvegarde: { carac: 'dex', des: d(7, 10), degats: 'feu', moitie: true } },
  { id: 'aura-sacree', nom: 'Aura sacrée', classe: 'clerc', type: 'action', niveau: 15, emplacement: 8, copies: 1, icone: 'aura', cible: 'aucune', concentration: true, texte: 'Tous les héros debout : avantage aux sauvegardes et désavantage aux attaques contre eux.', special: 'aura' },
  { id: 'guerison-totale', nom: 'Guérison de groupe', classe: 'clerc', type: 'action', niveau: 17, emplacement: 9, copies: 1, icone: 'life-support', cible: 'aucune', texte: 'Tous les héros récupèrent tous leurs PV, même inconscients.', soin: { des: 999, plus: 'rien', tous: true } },

  // Magicien
  { id: 'rayon-givre', nom: 'Rayon de givre', classe: 'magicien', type: 'action', niveau: 1, emplacement: 0, copies: 2, icone: 'ice-bolt', fin: 12, croissance: true, cible: 'ennemi', portee: 'distance', texte: 'Attaque de sort. Si elle touche, la prochaine attaque de la cible a un désavantage.', attaque: { nombre: 1, des: d(1, 8), mod: false, genre: 'sort', degats: 'froid', surTouche: [{ etat: 'gene', duree: null }] } },
  { id: 'projectile', nom: 'Projectile magique', classe: 'magicien', type: 'action', niveau: 1, emplacement: 1, copies: 2, icone: 'missile-swarm', surclasse: { des: d(1, 4) + 1 }, cible: 'ennemi', portee: 'distance', texte: 'Trois traits de force qui touchent toujours. Gratuit à partir du niveau 18.', auto: { des: d(3, 4) + 3, degats: 'force' } },
  { id: 'mains-brulantes', nom: 'Mains brûlantes', classe: 'magicien', type: 'action', niveau: 1, emplacement: 1, copies: 2, icone: 'fire-ray', fin: 4, surclasse: { des: d(1, 6) }, cible: 'ennemi', portee: 'distance', zone: 'voisins', texte: 'La cible et deux voisins du même rang : sauvegarde de Dextérité, moitié des dégâts si réussie.', sauvegarde: { carac: 'dex', des: d(3, 6), degats: 'feu', moitie: true } },
  { id: 'sommeil', nom: 'Sommeil', classe: 'magicien', type: 'action', niveau: 1, emplacement: 1, copies: 1, icone: 'night-sleep', fin: 6, cible: 'ennemi', portee: 'distance', zone: 'voisins', concentration: true, texte: 'La cible et deux voisins : sauvegarde de Sagesse ou dormir jusqu’à être blessé. Nouvel essai à chaque tour.', sauvegarde: { carac: 'sag', des: 0, degats: 'force', moitie: false, effets: [{ etat: 'endormi', duree: null, repete: 'sag' }] } },
  { id: 'recuperation', nom: 'Récupération arcanique', classe: 'magicien', type: 'bonus', niveau: 1, emplacement: 0, copies: 1, icone: 'spell-book', cible: 'soi', unique: true, texte: 'Récupère un emplacement dépensé, de niveau 5 au plus, et pioche une carte.', special: 'recharge' },
  { id: 'bouclier', nom: 'Bouclier', classe: 'magicien', type: 'reaction', niveau: 1, emplacement: 1, copies: 2, icone: 'magic-shield', cible: 'aucune', texte: '+5 à la CA contre le coup reçu et jusqu’à la prochaine manche.', reaction: { pour: 'soi', ca: 5, persiste: true } },
  { id: 'rayon-ardent', nom: 'Rayon ardent', classe: 'magicien', type: 'action', niveau: 3, emplacement: 2, copies: 1, icone: 'flame-spin', fin: 10, surclasse: { nombre: 1 }, cible: 'ennemi', portee: 'distance', texte: 'Trois attaques de sort contre la cible. Si elle tombe, les suivantes passent à un autre ennemi.', attaque: { nombre: 3, des: d(2, 6), mod: false, genre: 'sort', degats: 'feu' } },
  { id: 'fracas', nom: 'Fracas', classe: 'magicien', type: 'action', niveau: 3, emplacement: 2, copies: 1, icone: 'sonic-boom', fin: 8, surclasse: { des: d(1, 8) }, cible: 'ennemi', portee: 'distance', zone: 'voisins', texte: 'La cible et deux voisins du même rang : sauvegarde de Constitution, moitié des dégâts si réussie.', sauvegarde: { carac: 'con', des: d(3, 8), degats: 'tonnerre', moitie: true } },
  { id: 'toile', nom: 'Toile d’araignée', classe: 'magicien', type: 'action', niveau: 3, emplacement: 2, copies: 1, icone: 'spider-web', fin: 10, cible: 'ennemi', portee: 'distance', zone: 'voisins', concentration: true, texte: 'La cible et deux voisins du même rang : sauvegarde de Dextérité ou être entravé. Nouvel essai à chaque tour.', sauvegarde: { carac: 'dex', des: 0, degats: 'force', moitie: false, effets: [{ etat: 'entrave', duree: null, repete: 'dex' }] } },
  { id: 'boule-feu', nom: 'Boule de feu', classe: 'magicien', type: 'action', niveau: 5, emplacement: 3, surclasse: { des: d(1, 6) }, copies: 2, icone: 'burning-meteor', cible: 'ennemi', portee: 'distance', zone: 'rang', cibles: 4, texte: 'Quatre ennemis du même rang : sauvegarde de Dextérité, moitié des dégâts si réussie.', sauvegarde: { carac: 'dex', des: d(8, 6), degats: 'feu', moitie: true } },
  { id: 'motif-hypnotique', nom: 'Motif hypnotique', classe: 'magicien', type: 'action', niveau: 5, emplacement: 3, copies: 1, icone: 'spiral-lollipop', cible: 'ennemi', portee: 'distance', zone: 'rang', cibles: 4, concentration: true, texte: 'Quatre ennemis du même rang : sauvegarde de Sagesse ou être fasciné, sans agir, jusqu’à être blessé.', sauvegarde: { carac: 'sag', des: 0, degats: 'force', moitie: false, effets: [{ etat: 'fascine', duree: null }] } },
  { id: 'fletrissement', nom: 'Flétrissement', classe: 'magicien', type: 'action', niveau: 7, emplacement: 4, surclasse: { des: d(1, 8) }, copies: 1, icone: 'dead-wood', cible: 'ennemi', portee: 'distance', texte: 'Sauvegarde de Constitution : dégâts nécrotiques, moitié si réussie.', sauvegarde: { carac: 'con', des: d(8, 8), degats: 'necrotique', moitie: true } },
  { id: 'invisibilite', nom: 'Invisibilité supérieure', classe: 'magicien', type: 'action', niveau: 7, emplacement: 4, copies: 1, icone: 'invisible', cible: 'allie', concentration: true, texte: 'Un héros a l’avantage à ses attaques, et les attaques contre lui ont un désavantage.', effets: [{ etat: 'invisible', duree: null }] },
  { id: 'cone-froid', nom: 'Cône de froid', classe: 'magicien', type: 'action', niveau: 9, emplacement: 5, surclasse: { des: d(1, 8) }, copies: 1, icone: 'snowflake-1', cible: 'ennemi', portee: 'distance', zone: 'rang', texte: 'Tout un rang ennemi : sauvegarde de Constitution, moitié des dégâts si réussie.', sauvegarde: { carac: 'con', des: d(8, 8), degats: 'froid', moitie: true } },
  { id: 'immobilisation', nom: 'Immobilisation de monstre', classe: 'magicien', type: 'action', niveau: 9, emplacement: 5, surclasse: { cibles: 1 }, copies: 1, icone: 'stone-sphere', cible: 'ennemi', portee: 'distance', zone: 'tous', cibles: 1, concentration: true, texte: 'Sauvegarde de Sagesse ou être paralysé. Mêlée : critique. Nouvel essai à chaque tour.', sauvegarde: { carac: 'sag', des: 0, degats: 'force', moitie: false, effets: [{ etat: 'paralyse', duree: null, repete: 'sag' }] } },
  { id: 'chaine-eclairs', nom: 'Chaîne d’éclairs', classe: 'magicien', type: 'action', niveau: 11, emplacement: 6, surclasse: { cibles: 1 }, copies: 1, icone: 'lightning-branches', cible: 'ennemi', portee: 'distance', zone: 'tous', cibles: 4, texte: 'Quatre ennemis, même de rangs différents : sauvegarde de Dextérité, moitié des dégâts si réussie.', sauvegarde: { carac: 'dex', des: d(10, 8), degats: 'foudre', moitie: true } },
  { id: 'desintegration', nom: 'Désintégration', classe: 'magicien', type: 'action', niveau: 11, emplacement: 6, surclasse: { des: d(3, 6) }, copies: 1, icone: 'laser-blast', cible: 'ennemi', portee: 'distance', texte: 'Sauvegarde de Dextérité ou subir d’énormes dégâts de force. Aucun effet si réussie.', sauvegarde: { carac: 'dex', des: d(10, 6) + 40, degats: 'force', moitie: false } },
  { id: 'doigt-mort', nom: 'Doigt de mort', classe: 'magicien', type: 'action', niveau: 13, emplacement: 7, copies: 1, icone: 'skeletal-hand', cible: 'ennemi', portee: 'distance', texte: 'Sauvegarde de Constitution : lourds dégâts nécrotiques, moitié si réussie.', sauvegarde: { carac: 'con', des: d(7, 8) + 30, degats: 'necrotique', moitie: true } },
  { id: 'eclat-soleil', nom: 'Éclat du soleil', classe: 'magicien', type: 'action', niveau: 15, emplacement: 8, copies: 1, icone: 'sun', cible: 'aucune', zone: 'tous', texte: 'Tous les ennemis : sauvegarde de Constitution ou dégâts et cécité, sinon demi-dégâts. Nouvel essai à chaque tour.', sauvegarde: { carac: 'con', des: d(12, 6), degats: 'radiant', moitie: true, effets: [{ etat: 'aveugle', duree: null, repete: 'con' }] } },
  { id: 'nuee-meteores', nom: 'Nuée de météores', classe: 'magicien', type: 'action', niveau: 17, emplacement: 9, copies: 1, icone: 'meteor-impact', cible: 'aucune', zone: 'tous', texte: 'Tous les ennemis : sauvegarde de Dextérité, moitié des dégâts si réussie. Compte comme contondant.', sauvegarde: { carac: 'dex', des: d(40, 6), degats: 'contondant', moitie: true } },
  { id: 'mot-mortel', nom: 'Mot de pouvoir mortel', classe: 'magicien', type: 'action', niveau: 17, emplacement: 9, copies: 1, icone: 'death-note', cible: 'ennemi', portee: 'distance', texte: 'Tue sans jet un ennemi à 100 PV ou moins. Sinon, dégâts psychiques.', auto: { des: d(12, 12), degats: 'psychique' }, special: 'mot-mortel' },

  ...CARTES_CLASSES,
]

/** Attaque de base de chaque classe, toujours disponible. */
const sortDeBase = (classe: Classe): Carte => ({ ...CARTES_SORTS.find((c) => c.srd === BASES_SORTS[classe])!, id: `base-${classe}`, classe, copies: 0 })
export const BASES: Record<Classe, Carte> = {
  ...(BASES_ARMES as Record<'barbare' | 'moine' | 'paladin' | 'rodeur', Carte>), ...Object.fromEntries(Object.keys(BASES_SORTS).map((c) => [c, sortDeBase(c as Classe)])) as Record<'barde' | 'druide' | 'ensorceleur' | 'occultiste', Carte>,
  guerrier: { id: 'base-guerrier', nom: 'Épée longue', classe: 'guerrier', type: 'action', niveau: 1, emplacement: 0, copies: 0, icone: 'pointy-sword', cible: 'ennemi', portee: 'melee', texte: 'Attaque de mêlée.', attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'arme', degats: 'arme', coup: 'tranchant' } },
  roublard: { id: 'base-roublard', nom: 'Lame ou arc court', classe: 'roublard', type: 'action', niveau: 1, emplacement: 0, copies: 0, icone: 'plain-dagger', cible: 'ennemi', portee: 'souple', texte: 'Mêlée à l’avant, distance à l’arrière.', attaque: { nombre: 1, des: d(1, 6), mod: true, genre: 'arme', degats: 'arme', coup: 'perforant' } },
  clerc: { id: 'base-clerc', srd: 'Sacred Flame', nom: 'Flamme sacrée', classe: 'clerc', type: 'action', niveau: 1, emplacement: 0, copies: 0, icone: 'small-fire', croissance: true, cible: 'ennemi', portee: 'distance', texte: 'Sauvegarde de Dextérité ou dégâts radiants.', sauvegarde: { carac: 'dex', des: d(1, 8), degats: 'radiant', moitie: false } },
  magicien: { id: 'base-magicien', srd: 'Fire Bolt', nom: 'Trait de feu', classe: 'magicien', type: 'action', niveau: 1, emplacement: 0, copies: 0, icone: 'fireball', croissance: true, cible: 'ennemi', portee: 'distance', texte: 'Attaque de sort.', attaque: { nombre: 1, des: d(1, 10), mod: false, genre: 'sort', degats: 'feu' } },
}

const NOMS_SRD = new Map(Object.entries(REPRIS).map(([srd, id]) => [id, srd]))
export const CARTES: Record<string, Carte> = Object.fromEntries([...liste, ...Object.values(BASES), ...CARTES_SORTS].map((c) => [c.id, NOMS_SRD.has(c.id) ? { ...c, srd: NOMS_SRD.get(c.id) } : c]))
for (const c of cartesOrigines((srd) => CARTES[carteDuSort(srd)!])) CARTES[c.id] = c
for (const c of [...CARTES_ARMES, ...cartesObjets((srd) => CARTES[carteDuSort(srd)!], Object.values(CARTES).filter((c) => c.srd && c.copies))]) CARTES[c.id] = c

/** Attaque de base d'un personnage : celle de sa classe, ou l'arme qu'il porte. */
export const baseDe = (f: Pick<Fiche, 'classe' | 'arme' | 'bouclier' | 'objets'>): Carte => baseArmee(f, BASES[f.classe])

/** Lettre de chaque classe dans les listes de sorts du SRD. */
const LISTES: Partial<Record<Classe, string>> = { barde: 'B', clerc: 'C', druide: 'D', ensorceleur: 'S', magicien: 'M', occultiste: 'W', paladin: 'P', rodeur: 'R' }

/** La classe a accès à ce sort : sa liste, celle de sa sous-classe, puis les secrets d'autres magies pour le barde. */
function accessible(classe: Classe, niveau: number, c: Carte): boolean {
  const { listes } = SORTS_SRD[c.srd!]
  if (listes.includes(LISTES[classe] ?? '-') || (niveau >= 3 && INFOS[classe].sousClasse.sorts.includes(c.srd!))) return true
  return classe === 'barde' && (niveau >= 10 || (niveau >= 6 && c.emplacement <= 3)) && /[CDM]/.test(listes)
}

/** Cartes conseillées à un niveau donné, avec leur nombre de copies. */
const conseillees = (classe: Classe, niveau: number): Carte[] => liste.filter((c) => c.classe === classe && c.niveau <= niveau && niveau <= (c.fin ?? 20))
  .map((c) => (c.renfort && niveau >= c.renfort.niveau ? { ...c, copies: c.renfort.copies } : c)).map((c) => ({ ...CARTES[c.id], copies: c.copies }))

/** Sorts que le jeu conseille à une classe. */
export const sortsConseilles = (classe: Classe, niveau: number): string[] => [
  ...conseillees(classe, niveau).filter((c) => c.srd).map((c) => c.id),
  ...(CONSEILS[classe] ?? []).filter(([, debut, fin]) => debut <= niveau && niveau <= (fin ?? 20)).map(([srd]) => carteDuSort(srd)!),
]

/** Sorts jouables en combat qu'une classe peut choisir, du plus bas au plus haut niveau. L'attaque de base n'en fait pas partie. */
export const sortsDeClasse = (classe: Classe, niveau: number): Carte[] => Object.values(CARTES)
  .filter((c) => c.srd && c.copies && c.srd !== BASES[classe].srd && c.emplacement <= sortMaximal(classe, niveau) && accessible(classe, niveau, c))
  .sort((a, b) => a.emplacement - b.emplacement || a.nom.localeCompare(b.nom, 'fr'))

const PAQUET_MIN = 14

/** Un parchemin ne se lit que si son sort est dans la liste de la classe. */
export const parcheminLisible = (classe: Classe, id: string): boolean => {
  const srd = OBJETS[id].sortSrd
  return !srd || accessible(classe, 20, CARTES[carteDuSort(srd)!])
}

type PourPaquet = Pick<Fiche, 'classe' | 'niveau' | 'sorts' | 'espece' | 'historique' | 'dons' | 'arme' | 'lame' | 'objets' | 'cartesPlus' | 'cartesMaison' | 'cartesRetirees' | 'cartesPrises'>

/** Paquet complet d'une fiche : classe, sorts, espèce, dons, arme et objets, puis les cartes prises sur la fiche, puis les cartes gagnées en campagne qui n'y sont pas déjà (une copie de chacune). */
export const paquetDe = (f: PourPaquet): Carte[] => {
  // Les cartes de classe mises de côté partent avec toutes leurs copies (jamais un sort, une carte combinée ni l'attaque de base).
  const retirees = new Set(f.cartesRetirees)
  const classe = cartesDe(f.classe, f.niveau, f.sorts).filter((c) => !retirees.has(c.id) || c.srd || comboDe(c))
  const base = [...classe, ...origineDe(f, CARTES, BASES[f.classe].srd), ...cartesArme(f).map((id) => CARTES[id]), ...cartesPortees({ ...f, objets: f.objets?.filter((id) => parcheminLisible(f.classe, id)) }, CARTES)]
  const pris = new Set(base.map((c) => c.id))
  const prises = (f.cartesPrises ?? []).filter((id) => Object.hasOwn(CARTES, id) && !pris.has(id) && pris.add(id)).map((id) => ({ ...CARTES[id], copies: 1 }))
  const gagnees = (f.cartesPlus ?? []).filter((id) => Object.hasOwn(CARTES, id) && !pris.has(id) && pris.add(id)).map((id) => ({ ...CARTES[id], copies: 1 }))
  // Les cartes maison cochées viennent en dernier : une copie de chacune, sans doublon, un identifiant inconnu est ignoré.
  const maison = (f.cartesMaison ?? []).filter((id) => CARTES[id]?.maison && !pris.has(id) && pris.add(id)).map((id) => ({ ...CARTES[id], copies: 1 }))
  return [...base, ...prises, ...gagnees, ...maison]
}

/** Cartes de classe qu'un héros peut mettre de côté : au plus 3. */
export const PERSO_MAX = 3
/** Un paquet ne tombe jamais sous ce nombre de cartes (copies comprises). */
export const PAQUET_PLANCHER = 10

/** Nombre de cartes du paquet, copies comprises. */
export const tailleDuPaquet = (f: PourPaquet): number => paquetDe(f).reduce((s, c) => s + c.copies, 0)

/** Cartes de classe qu'on peut mettre de côté : ni sort, ni carte combinée, ni attaque de base (une carte déjà mise de côté y reste, pour la reprendre). */
export const cartesRetirables = (f: PourPaquet): Carte[] => cartesDe(f.classe, f.niveau, f.sorts).filter((c) => !c.srd && !comboDe(c) && c.classe === f.classe)

/** Avance maximale, en niveaux, des cartes de classe proposées à un héros qui ne lance pas de sorts. */
export const AVANCE_MAX = 10

/**
 * Cartes qu'un héros peut gagner en campagne : une carte de sa classe qu'il n'a pas dans son paquet, jamais une carte combinée.
 * Un lanceur de sorts : un sort de sa classe que son niveau permet (sans limite de sorts choisis). Les autres : une carte de classe
 * de un à `AVANCE_MAX` niveaux plus haut. Dans l'ordre fixe du jeu.
 */
export function cartesCandidates(f: Fiche): Carte[] {
  const ids = new Set(paquetDe(f).map((c) => c.id))
  const libre = (c: Carte) => !ids.has(c.id) && !comboDe(c)
  if (INFOS[f.classe].progression) return sortsDeClasse(f.classe, f.niveau).filter(libre)
  return liste.filter((c) => c.classe === f.classe && libre(c) && c.copies > 0 && c.niveau > f.niveau && c.niveau <= f.niveau + AVANCE_MAX && (c.fin ?? 20) >= c.niveau)
}

/** Cartes de sa classe qu'un héros peut prendre à la place de celles mises de côté : à venir dans 1 à `AVANCE_MAX` niveaux, sans sort ni carte combinée, pas déjà au paquet. */
export function cartesPrenables(f: PourPaquet): Carte[] {
  const ids = new Set(paquetDe({ ...f, cartesPrises: [] }).map((c) => c.id))
  // `liste` ne marque pas les sorts : c'est `CARTES` qui porte leur nom du SRD.
  return liste.filter((c) => c.classe === f.classe && !CARTES[c.id].srd && !comboDe(c) && c.copies > 0 && !ids.has(c.id) && c.niveau > f.niveau && c.niveau <= f.niveau + AVANCE_MAX && (c.fin ?? 20) >= c.niveau).map((c) => CARTES[c.id])
}

/** Jusqu'à `n` cartes différentes à proposer à un héros, tirées avec la graine (moins s'il y en a moins, aucune s'il n'y en a pas). */
export const cartesProposees = (f: Fiche, graine: number, n = 3): Carte[] => melanger({ graine }, cartesCandidates(f)).slice(0, n)

/** Combos qu'une conclusion sait finir (un seul, ou plusieurs). */
export const combosDe = (k: NonNullable<Carte['conclusion']>): Combo[] => [k.combo].flat()

/** Combos d'une carte combinée, et son rôle : `amorce` ou `conclusion`. Une amorce n'a qu'un combo, une conclusion peut en avoir plusieurs. Rien pour les autres cartes. */
export const comboDe = (c: Carte): { combos: Combo[]; role: 'amorce' | 'relais' | 'conclusion' } | undefined => {
  if (c.conclusion) return { combos: combosDe(c.conclusion), role: 'conclusion' }
  if (c.relais) return { combos: [c.relais.combo], role: 'relais' }
  const combo = c.attaque?.surTouche?.find((e) => e.etat === 'amorce')?.combo
  return combo && { combos: [combo], role: 'amorce' }
}

/**
 * Paquets d'un groupe, dans l'ordre des fiches. Une carte combinée n'y entre que si un autre héros a l'autre moitié du combo :
 * seule, elle ne serait qu'une attaque simple qui prend la place d'une meilleure carte.
 */
export function paquetsDuGroupe(fiches: Fiche[]): Carte[][] {
  const paquets = fiches.map(paquetDe)
  const roles = paquets.map((x) => x.flatMap((c) => comboDe(c) ?? []))
  /** Les héros autres que `i` qui ont ce rôle pour l'un de ces combos. */
  const avec = (i: number, role: string, combos: Combo[]) => roles.flatMap((autres, j) => (j !== i && autres.some((y) => y.role === role && y.combos.some((o) => combos.includes(o))) ? [j] : []))
  return paquets.map((x, i) => x.filter((c) => {
    const k = comboDe(c)
    if (!k) return true
    // Un relais demande deux autres héros : l'un amorce, un troisième conclut.
    if (k.role === 'relais') return avec(i, 'amorce', k.combos).some((a) => avec(i, 'conclusion', k.combos).some((b) => b !== a))
    return avec(i, k.role === 'amorce' ? 'conclusion' : 'amorce', k.combos).length > 0
  }))
}

/** Cartes de classe et sorts, avec leur nombre de copies. `sorts` remplace les sorts conseillés par ceux du joueur. */
export function cartesDe(classe: Classe, niveau: number, sorts?: string[]): Carte[] {
  const base = conseillees(classe, niveau)
  if (!sorts && !CONSEILS[classe]) return base
  const choisis = (sorts ?? sortsConseilles(classe, niveau)).map((id) => ({ ...CARTES[id], copies: 1 }))
  const paquet = [...base.filter((c) => !c.srd), ...choisis]
  // Un petit choix de sorts est doublé, dans l'ordre, pour ne pas vider la pioche. Une carte combinée ne compte pas : elle peut manquer.
  let manque = PAQUET_MIN - paquet.reduce((s, c) => s + (comboDe(c) ? 0 : c.copies), 0)
  for (const c of choisis) if (manque-- > 0) c.copies++
  return paquet
}

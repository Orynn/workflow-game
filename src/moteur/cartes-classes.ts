import type { Attaque, Carte, Classe, Effet, Etat } from './types'

/** Valeur moyenne de n dés à f faces. */
const d = (n: number, f: number) => (n * (f + 1)) / 2

type Reste = Partial<Carte> & Pick<Carte, 'type' | 'icone' | 'texte'>
const e = (etat: Etat, duree: number | null, plus: Partial<Effet> = {}): Effet => ({ etat, duree, ...plus })
const arme = (des: number, plus: Partial<Attaque> = {}): Attaque => ({ nombre: 1, des, mod: true, genre: 'arme', degats: 'arme', ...plus })
const MELEE = { type: 'action', cible: 'ennemi', portee: 'melee' } as const
const TIR = { type: 'action', cible: 'ennemi', portee: 'souple' } as const
const SOI = { cible: 'soi', unique: true } as const

const fabrique = (classe: Classe) => (id: string, nom: string, niveau: number, copies: number, reste: Reste): Carte => ({ id, nom, classe, niveau, copies, emplacement: 0, cible: 'aucune', ...reste })
const barbare = fabrique('barbare')
const barde = fabrique('barde')
const clerc = fabrique('clerc')
const guerrier = fabrique('guerrier')
const druide = fabrique('druide')
const ensorceleur = fabrique('ensorceleur')
const magicien = fabrique('magicien')
const moine = fabrique('moine')
const occultiste = fabrique('occultiste')
const paladin = fabrique('paladin')
const rodeur = fabrique('rodeur')
const roublard = fabrique('roublard')

const BRUTAL = 'Attaque de mêlée brutale. Si elle touche, '

export const CARTES_CLASSES: Carte[] = [
  barbare('rage', 'Rage', 1, 2, { ...SOI, type: 'bonus', icone: 'enrage', texte: 'Jusqu’à la fin du combat : moitié des dégâts de mêlée et de tir, et dégâts d’arme en plus.', effets: [e('rage', null)] }),
  barbare('fauchage', 'Fauchage', 1, 2, { ...MELEE, icone: 'battle-axe', texte: 'Attaque de mêlée. Si elle touche, blesse aussi un autre ennemi du même rang.', attaque: arme(d(1, 12), { enchaine: d(1, 12) }) }),
  barbare('coup-de-maillet', 'Coup de maillet', 1, 2, { ...MELEE, icone: 'flat-hammer', texte: 'Attaque de mêlée. Si elle touche, sauvegarde de Constitution ou la cible est à terre.', attaque: arme(d(2, 6), { degats: 'contondant', surTouche: [e('aTerre', 0, { sauvegarde: 'con' })] }) }),
  barbare('hachette', 'Lancer de hachette', 1, 2, { type: 'action', cible: 'ennemi', portee: 'distance', icone: 'thrown-spear', texte: 'Attaque à distance. Si elle touche, la prochaine attaque contre la cible a l’avantage.', attaque: arme(d(1, 6), { surTouche: [e('vise', null)] }) }),
  barbare('temeraire', 'Attaque téméraire', 2, 3, { type: 'libre', cible: 'soi', icone: 'bull-horns', texte: 'Avantage à toutes ses attaques d’arme de la manche, mais les ennemis ont l’avantage contre lui.', effets: [e('temeraire', 0)] }),
  barbare('bond', 'Bond instinctif', 7, 1, { type: 'libre', cible: 'soi', icone: 'jump-across', texte: 'Change de rang sans attaque d’opportunité et pioche une carte.', special: 'foulee' }),
  barbare('brutal-force', 'Coup de force', 9, 1, { ...MELEE, fin: 16, icone: 'crush', texte: `${BRUTAL}la cible est repoussée : pas de mêlée cette manche.`, attaque: arme(d(1, 12) + d(1, 10) / 2, { surTouche: [e('souleve', 0)] }) }),
  barbare('brutal-jarret', 'Coup au jarret', 9, 1, { ...MELEE, fin: 16, icone: 'leg', texte: `${BRUTAL}la cible est ralentie cette manche.`, attaque: arme(d(1, 12) + d(1, 10) / 2, { surTouche: [e('ralenti', 0)] }) }),
  barbare('riposte-barbare', 'Représailles', 10, 2, { type: 'reaction', icone: 'sword-clash', texte: 'Après un coup de mêlée reçu, frappe l’attaquant.', reaction: { pour: 'soi', riposte: 'arme' } }),
  barbare('brutal-choc', 'Coup étourdissant', 13, 1, { ...MELEE, fin: 16, icone: 'hammer-drop', texte: `${BRUTAL}la cible a un désavantage à sa prochaine attaque.`, attaque: arme(d(1, 12) + d(1, 10) / 2, { surTouche: [e('gene', null)] }) }),
  barbare('presence', 'Présence intimidante', 14, 1, { type: 'bonus', unique: true, icone: 'terror', zone: 'tous', texte: 'Tous les ennemis : sauvegarde de Sagesse ou fuir jusqu’à être blessé. Nouvel essai à chaque tour.', sauvegarde: { carac: 'sag', des: 0, degats: 'psychique', moitie: false, effets: [e('effraye', null, { repete: 'sag' })] } }),
  barbare('brutal-double', 'Double coup brutal', 17, 2, { ...MELEE, icone: 'crush', texte: `${BRUTAL}la cible est ralentie et repoussée : pas de mêlée cette manche.`, attaque: arme(d(1, 12) + d(2, 10) / 2, { surTouche: [e('souleve', 0), e('ralenti', 0)] }) }),

  barde('inspiration', 'Inspiration bardique', 1, 3, { type: 'bonus', cible: 'allie', unique: true, icone: 'musical-notes', renfort: { niveau: 5, copies: 4 }, texte: 'Un héros ajoute le dé d’inspiration à sa prochaine attaque ou sauvegarde.', effets: [e('inspire', null, { valeur: 'inspiration' })] }),
  barde('rapiere', 'Botte à la rapière', 1, 1, { type: 'action', cible: 'ennemi', portee: 'melee', fin: 8, icone: 'piercing-sword', texte: 'Attaque de mêlée. Si elle touche, la prochaine attaque contre la cible a l’avantage.', attaque: arme(d(1, 8), { surTouche: [e('vise', null)] }) }),
  barde('mots-cinglants', 'Mots cinglants', 3, 2, { type: 'reaction', icone: 'sonic-shout', texte: 'Retire un dé d’inspiration au jet d’attaque reçu par un héros.', reaction: { pour: 'tous', ca: 'inspiration' } }),
  barde('talent', 'Talent sans égal', 14, 2, { ...SOI, type: 'libre', icone: 'rolling-dices', texte: 'Ajoute le dé d’inspiration à sa prochaine attaque ou sauvegarde.', effets: [e('inspire', null, { valeur: 'inspiration' })] }),

  clerc('preservation', 'Préservation de la vie', 3, 1, { type: 'action', unique: true, icone: 'life-tap', texte: 'Soigne les héros sous la moitié de leurs PV, sans dépasser cette moitié : 5 PV par niveau à répartir.', soin: { des: 0, plus: 'reserve', tous: true, partage: true } }),

  druide('forme-sauvage', 'Forme sauvage', 2, 2, { type: 'bonus', cible: 'ennemi', portee: 'souple', unique: true, simplifie: true, icone: 'bear-head', texte: 'Bondit en ours et griffe : attaque, puis des PV temporaires égaux à son niveau.', attaque: arme(d(2, 6), { coup: 'tranchant' }), soin: { des: 0, plus: 'niveau', temporaire: true } }),
  druide('aide-terre', 'Aide de la terre', 3, 1, { type: 'action', cible: 'ennemi', portee: 'distance', unique: true, icone: 'vine-flower', zone: 'voisins', texte: 'Trois ennemis voisins : sauvegarde de Constitution, moitié des dégâts si réussie. Soigne le héros le plus blessé.', paliersDes: { 10: d(3, 6), 14: d(4, 6) }, sauvegarde: { carac: 'con', des: d(2, 6), degats: 'necrotique', moitie: true }, soin: { des: d(2, 6), plus: 'rien', plusBlesse: true } }),
  druide('recuperation-naturelle', 'Récupération naturelle', 6, 1, { ...SOI, type: 'libre', icone: 'sprout', texte: 'Récupère un emplacement dépensé, de niveau 5 au plus, et pioche une carte.', special: 'recharge' }),
  druide('resurgence', 'Résurgence sauvage', 5, 1, { ...SOI, type: 'libre', icone: 'paw', texte: 'Récupère un emplacement de niveau 1 dépensé et pioche une carte.', plafond: 1, special: 'recharge' }),
  druide('sanctuaire-naturel', 'Sanctuaire de la nature', 14, 1, { type: 'action', unique: true, icone: 'forest', texte: 'Héros debout : +2 à la CA et moitié des dégâts des souffles, tout le combat.', effets: [e('abri', null), e('isole', null)], effetsTous: true }),

  ensorceleur('sorcellerie-innee', 'Sorcellerie innée', 1, 2, { ...SOI, type: 'bonus', icone: 'embrassed-energy', texte: 'Jusqu’à la fin du combat : avantage à ses attaques de sort et DD de ses sorts +1.', effets: [e('innee', null)] }),
  ensorceleur('source-magie', 'Source de magie', 2, 1, { ...SOI, type: 'bonus', icone: 'crystal-growth', renfort: { niveau: 9, copies: 2 }, texte: 'Récupère un emplacement dépensé, de niveau 5 au plus, et pioche une carte.', special: 'recharge' }),
  ensorceleur('sort-accelere', 'Sort accéléré', 2, 1, { ...SOI, type: 'bonus', icone: 'speedometer', renfort: { niveau: 10, copies: 2 }, texte: 'L’ensorceleur regagne son action.', special: 'fougue' }),
  ensorceleur('sort-guide', 'Sort guidé', 2, 1, { ...SOI, type: 'libre', icone: 'targeting', renfort: { niveau: 17, copies: 2 }, texte: 'Avantage à la prochaine attaque de la manche.', effets: [e('avantage', 0)] }),
  ensorceleur('sort-intense', 'Sort intensifié', 2, 1, { ...SOI, type: 'libre', simplifie: true, icone: 'eclipse-flare', renfort: { niveau: 10, copies: 2 }, texte: 'Son prochain sort à sauvegarde a un DD de +4.', effets: [e('intensifie', null)] }),
  ensorceleur('ailes', 'Ailes de dragon', 14, 1, { ...SOI, type: 'bonus', icone: 'dragon-spiral', texte: 'Hors de portée de la mêlée tant qu’un allié tient au sol.', effets: [e('vol', null)] }),
  ensorceleur('compagnon-dragon', 'Compagnon draconique', 18, 1, { type: 'action', cible: 'ennemi', portee: 'distance', unique: true, repete: true, simplifie: true, icone: 'double-dragon', texte: 'Un dragon attaque deux fois à chaque manche, sans concentration.', attaque: { nombre: 2, des: d(1, 6) + 9, mod: false, genre: 'sort', degats: 'elementaire' } }),

  magicien('surcharge', 'Surcharge', 14, 1, { ...SOI, type: 'libre', simplifie: true, icone: 'thunder-struck', texte: 'Son prochain sort de niveau 1 à 5 inflige des dégâts presque maximaux.', effets: [e('surcharge', null)] }),

  moine('baton', 'Coup de bâton', 1, 2, { ...MELEE, fin: 10, icone: 'wizard-staff', texte: 'Attaque de mêlée.', attaque: arme(d(1, 8), { degats: 'contondant' }) }),
  moine('coup-de-paume', 'Coup de paume', 1, 3, { ...MELEE, type: 'bonus', arts: true, icone: 'high-five', texte: 'Attaque à mains nues supplémentaire.', attaque: arme(d(1, 6), { degats: 'contondant' }) }),
  moine('coup-tournoyant', 'Coup de pied tournoyant', 1, 3, { ...MELEE, arts: true, icone: 'high-kick', texte: 'Attaque de mêlée. Si elle touche, blesse aussi un autre ennemi du même rang.', attaque: arme(d(1, 6), { degats: 'contondant', enchaine: d(1, 6) }) }),
  moine('metabolisme', 'Métabolisme surprenant', 2, 1, { ...SOI, type: 'libre', arts: true, icone: 'meditation', texte: 'Le moine récupère des PV.', soin: { des: d(1, 6), plus: 'niveau' } }),
  moine('deluge', 'Déluge de coups', 2, 2, { ...MELEE, type: 'bonus', arts: true, fin: 2, icone: 'punch-blast', texte: 'Deux attaques à mains nues.', attaque: arme(d(1, 6), { nombre: 2, degats: 'contondant' }) }),
  moine('paume-ouverte', 'Déluge de la main ouverte', 3, 2, { ...MELEE, type: 'bonus', arts: true, fin: 9, icone: 'open-palm', texte: 'Deux attaques à mains nues. Si l’une touche, sauvegarde de Dextérité ou la cible est à terre.', attaque: arme(d(1, 6), { nombre: 2, degats: 'contondant', surTouche: [e('aTerre', 0, { sauvegarde: 'dex' })] }) }),
  moine('paume-superieure', 'Grand déluge', 10, 2, { ...MELEE, type: 'bonus', arts: true, icone: 'open-palm', texte: 'Trois attaques à mains nues. Si l’une touche, sauvegarde de Dextérité ou la cible est à terre.', attaque: arme(d(1, 6), { nombre: 3, degats: 'force', surTouche: [e('aTerre', 0, { sauvegarde: 'dex' })] }) }),
  moine('defense-patiente', 'Défense patiente', 2, 1, { type: 'bonus', cible: 'soi', fin: 9, icone: 'yin-yang', texte: 'Désavantage aux attaques contre le moine cette manche.', effets: [e('esquive', 0)] }),
  moine('defense-superieure', 'Grande défense patiente', 10, 1, { type: 'bonus', cible: 'soi', arts: true, icone: 'yin-yang', texte: 'Désavantage aux attaques contre le moine cette manche, et PV temporaires.', soin: { des: d(2, 6), plus: 'rien', temporaire: true }, effets: [e('esquive', 0)] }),
  moine('pas-du-vent', 'Pas du vent', 2, 1, { type: 'bonus', cible: 'soi', icone: 'wind-slap', texte: 'Change de rang sans attaque d’opportunité et pioche une carte.', special: 'foulee' }),
  moine('deviation', 'Parade de projectiles et de coups', 3, 2, { type: 'reaction', icone: 'arrow-dunk', texte: 'Réduit fortement les dégâts d’un coup reçu.', reaction: { pour: 'soi', reduction: d(1, 10), plus: 'deviation' } }),
  moine('frappe-etourdissante', 'Frappe étourdissante', 5, 2, { ...MELEE, arts: true, icone: 'star-swirl', texte: 'Attaque de mêlée. Si elle touche, sauvegarde de Constitution ou la cible est étourdie cette manche.', attaque: arme(d(1, 6), { degats: 'contondant', surTouche: [e('etourdi', 0, { sauvegarde: 'con' })] }) }),
  moine('plenitude', 'Plénitude du corps', 6, 2, { ...SOI, type: 'bonus', arts: true, icone: 'body-balance', texte: 'Le moine récupère des PV.', soin: { des: d(1, 6), plus: 'mod' } }),
  moine('paume-vibratoire', 'Paume vibratoire', 17, 1, { ...MELEE, unique: true, icone: 'heartburn', texte: 'Sauvegarde de Constitution : énormes dégâts de force, moitié si réussie.', sauvegarde: { carac: 'con', des: d(10, 12), degats: 'force', moitie: true } }),
  moine('defense-ultime', 'Défense ultime', 18, 1, { ...SOI, type: 'libre', icone: 'aura', texte: 'Moitié de tous les dégâts jusqu’à la fin du combat.', effets: [e('resistance', null), e('isole', null)] }),

  occultiste('lame-pacte', 'Pacte de la lame', 1, 1, { ...MELEE, fin: 8, icone: 'spinning-sword', texte: 'Attaque de mêlée avec l’arme de pacte.', attaque: { nombre: 1, des: d(2, 6), mod: true, genre: 'sort', degats: 'necrotique' } }),
  occultiste('decharge-repulsive', 'Décharge répulsive', 5, 1, { type: 'action', cible: 'ennemi', portee: 'distance', croissance: true, rayons: true, icone: 'wind-hole', texte: 'Décharge occulte. Si elle touche, la cible est repoussée : ralentie cette manche.', attaque: { nombre: 1, des: d(1, 10), mod: true, genre: 'sort', degats: 'force', surTouche: [e('ralenti', 0)] } }),
  occultiste('ruse-magique', 'Ruse magique', 2, 1, { ...SOI, type: 'bonus', icone: 'magick-trick', renfort: { niveau: 11, copies: 2 }, texte: 'Récupère un emplacement de pacte et pioche une carte.', special: 'recharge' }),
  occultiste('chance-tenebreux', 'Chance du Ténébreux', 6, 2, { ...SOI, type: 'libre', icone: 'devil-mask', texte: 'Ajoute un dé à 10 faces à sa prochaine attaque ou sauvegarde.', simplifie: true, effets: [e('inspire', null, { valeur: d(1, 10) })] }),
  occultiste('traversee-enfers', 'Traversée des enfers', 14, 1, { type: 'bonus', cible: 'ennemi', portee: 'distance', unique: true, simplifie: true, sauf: ['fielon'], icone: 'evil-book', texte: 'Sauf fiélon : sauvegarde de Charisme ou lourds dégâts psychiques, et étourdi 2 manches.', sauvegarde: { carac: 'cha', des: d(8, 10), degats: 'psychique', moitie: false, effets: [e('etourdi', 1)] } }),

  paladin('imposition', 'Imposition des mains', 1, 2, { type: 'bonus', cible: 'allie', unique: true, icone: 'glowing-hands', texte: 'Un héros récupère la moitié de la réserve du paladin, 5 PV par niveau, et n’est plus empoisonné.', soin: { des: 0, plus: 'imposition' }, purge: ['empoisonne'] }),
  paladin('espadon', 'Coup d’espadon', 1, 2, { ...MELEE, icone: 'broadsword', texte: 'Attaque de mêlée à deux mains, plus puissante que l’attaque de base.', attaque: arme(d(2, 6)) }),
  paladin('coup-de-bouclier', 'Coup de bouclier', 1, 1, { ...MELEE, icone: 'shield-bash', texte: 'Attaque de mêlée. Si elle touche, sauvegarde de Constitution ou la cible est à terre.', attaque: arme(d(1, 8), { degats: 'contondant', surTouche: [e('aTerre', 0, { sauvegarde: 'con' })] }) }),
  paladin('protection-paladin', 'Interception', 2, 2, { type: 'reaction', croissance: true, icone: 'shield-reflect', texte: 'Réduit les dégâts d’un coup reçu par un allié.', reaction: { pour: 'allie', reduction: d(1, 10), plus: 'maitrise' } }),
  paladin('chatiment-paladin', 'Châtiment du paladin', 2, 1, { ...SOI, type: 'bonus', icone: 'winged-emblem', texte: 'Châtiment divin sans dépenser d’emplacement : dégâts radiants en plus à la prochaine touche d’arme.', effets: [e('chatiment', null, { valeur: d(2, 8), degats: 'radiant' })] }),
  paladin('arme-sacree', 'Arme sacrée', 3, 1, { ...SOI, type: 'libre', icone: 'shining-sword', texte: 'Ajoute son Charisme à ses attaques d’arme jusqu’à la fin du combat.', effets: [e('sacree', null, { valeur: 'mod' })] }),
  paladin('abjuration', 'Abjuration des ennemis', 9, 1, { type: 'action', cible: 'ennemi', portee: 'distance', unique: true, zone: 'tous', cibles: 3, icone: 'holy-symbol', texte: '3 ennemis : sauvegarde de Sagesse ou fuir jusqu’à être blessé.', sauvegarde: { carac: 'sag', des: 0, degats: 'psychique', moitie: false, effets: [e('effraye', null)] } }),
  paladin('nimbe', 'Nimbe sacré', 20, 1, { type: 'bonus', unique: true, repete: true, zone: 'tous', icone: 'sun-radiations', texte: 'Tous les ennemis subissent des dégâts radiants, puis de nouveau à chaque manche.', auto: { des: 0, degats: 'radiant', plus: 'mod+maitrise' } }),

  rodeur('ennemi-jure', 'Ennemi juré', 1, 2, { type: 'bonus', cible: 'ennemi', portee: 'distance', unique: true, concentration: true, icone: 'crosshair', renfort: { niveau: 9, copies: 3 }, texte: 'Marque du chasseur sans dépenser d’emplacement : dégâts de plus à chacune de ses touches.', impose: [e('marque', null, { valeur: d(1, 6), degats: 'force' })] }),
  rodeur('fleche-percante', 'Flèche perçante', 1, 2, { ...TIR, icone: 'high-shot', texte: 'Attaque. Si elle touche, la prochaine attaque contre la cible a l’avantage.', attaque: arme(d(1, 8), { surTouche: [e('vise', null)] }) }),
  rodeur('fleche-lente', 'Flèche au genou', 1, 1, { ...TIR, icone: 'broken-arrow', texte: 'Attaque. Si elle touche, la prochaine attaque de la cible a un désavantage.', attaque: arme(d(1, 8), { surTouche: [e('gene', null)] }) }),
  rodeur('lames-jumelles', 'Lames jumelles', 2, 2, { ...TIR, type: 'bonus', icone: 'crossed-swords', texte: 'Attaque légère supplémentaire.', attaque: arme(d(1, 6)) }),
  rodeur('briseur-de-hordes', 'Briseur de hordes', 3, 2, { ...TIR, icone: 'arrow-cluster', texte: 'Attaque. Si elle touche, blesse aussi un autre ennemi du même rang.', attaque: arme(d(1, 8), { enchaine: d(1, 8) }) }),
  rodeur('infatigable', 'Infatigable', 10, 2, { type: 'bonus', cible: 'soi', unique: true, simplifie: true, icone: 'mountain-climbing', texte: 'Le rôdeur gagne des PV temporaires.', soin: { des: d(1, 8), plus: 'mod', temporaire: true } }),
  rodeur('voile-nature', 'Voile de la nature', 14, 2, { ...SOI, type: 'bonus', icone: 'high-grass', texte: 'Invisible jusqu’à la fin de la manche suivante : avantage à ses attaques, désavantage contre lui.', effets: [e('invisible', 1)] }),
  rodeur('defense-chasseur', 'Défense du chasseur', 15, 2, { type: 'reaction', icone: 'back-forth', texte: 'Réduit de moitié les dégâts du coup reçu.', reaction: { pour: 'soi', moitie: true } }),
  // Cartes combinées : l'amorce d'un héros, la conclusion d'un autre (voir `bonusCombo`).
  guerrier('breche', 'Brèche', 3, 1, { ...MELEE, icone: 'sword-break', texte: 'Attaque de mêlée. Si elle touche, ouvre une faille dans la défense de la cible, jusqu’à la fin de la manche : un autre héros peut en profiter.', attaque: arme(d(2, 6), { surTouche: [e('amorce', 0, { combo: 'faille' })] }) }),
  barbare('coup-breche', 'Coup dans la brèche', 3, 1, { ...MELEE, croissance: true, icone: 'battle-axe', texte: 'Attaque de mêlée. Si elle touche une faille ouverte par un autre héros, des dés de dégâts en plus (2d6 au niveau 3, davantage ensuite), et ce héros pioche une carte.', attaque: arme(d(1, 12)), conclusion: { combo: 'faille', des: d(2, 6) } }),
  magicien('embrasement', 'Embrasement', 3, 1, { type: 'action', cible: 'ennemi', portee: 'distance', croissance: true, icone: 'flame', texte: 'Attaque de sort. Si elle touche, la cible prend feu jusqu’à la fin de la manche : un autre héros peut en profiter.', attaque: { nombre: 1, des: d(2, 8), mod: false, genre: 'sort', degats: 'feu', surTouche: [e('amorce', 0, { combo: 'brasier' })] } }),
  rodeur('fleche-enflammee', 'Flèche enflammée', 3, 1, { ...TIR, croissance: true, icone: 'barbed-arrow', texte: 'Attaque de tir. Si elle touche une cible embrasée par un autre héros, des dés de dégâts de feu en plus (2d6 au niveau 3, davantage ensuite), et ce héros pioche une carte.', attaque: arme(d(1, 8), { degats: 'feu' }), conclusion: { combo: 'brasier', des: d(2, 6) } }),
  clerc('marque-sacree', 'Marque sacrée', 3, 1, { type: 'action', cible: 'ennemi', portee: 'distance', croissance: true, icone: 'sun-radiations', texte: 'Attaque de sort. Si elle touche, la cible porte une marque sacrée jusqu’à la fin de la manche : un autre héros peut en profiter.', attaque: { nombre: 1, des: d(2, 8), mod: false, genre: 'sort', degats: 'radiant', surTouche: [e('amorce', 0, { combo: 'sacre' })] } }),
  paladin('chatiment-conjoint', 'Châtiment conjoint', 3, 1, { ...MELEE, croissance: true, icone: 'winged-sword', texte: 'Attaque de mêlée. Si elle touche une cible portant la marque sacrée d’un autre héros, des dés de dégâts radiants en plus (2d6 au niveau 3, davantage ensuite), et ce héros pioche une carte.', attaque: arme(d(2, 6)), conclusion: { combo: 'sacre', des: d(2, 6) } }),
  // Six autres classes : trois combos de plus. L'Estocade du roublard conclut aussi la Brèche du guerrier.
  moine('paume-desequilibrante', 'Paume déséquilibrante', 3, 1, { ...MELEE, arts: true, icone: 'magic-palm', texte: 'Attaque de mêlée. Si elle touche, la cible est déséquilibrée jusqu’à la fin de la manche : un autre héros peut en profiter.', attaque: arme(d(2, 6), { degats: 'contondant', surTouche: [e('amorce', 0, { combo: 'desequilibre' })] }) }),
  roublard('estocade', 'Estocade', 3, 1, { ...TIR, croissance: true, icone: 'flying-dagger', texte: 'Attaque. Si elle profite d’une faille ou d’un déséquilibre dû à un autre héros, des dés de dégâts en plus (2d6 au niveau 3, davantage ensuite), et ce héros pioche une carte.', attaque: arme(d(1, 10)), conclusion: { combo: ['faille', 'desequilibre'], des: d(2, 6) } }),
  barde('note-dissonante', 'Note dissonante', 3, 1, { type: 'action', cible: 'ennemi', portee: 'distance', croissance: true, icone: 'sonic-shout', texte: 'Attaque de sort. Si elle touche, la cible vibre en résonance jusqu’à la fin de la manche : un autre héros peut en profiter.', attaque: { nombre: 1, des: d(2, 8), mod: false, genre: 'sort', degats: 'tonnerre', surTouche: [e('amorce', 0, { combo: 'resonance' })] } }),
  ensorceleur('onde-amplifiee', 'Onde amplifiée', 3, 1, { type: 'action', cible: 'ennemi', portee: 'distance', croissance: true, icone: 'sound-waves', texte: 'Attaque de sort. Si elle touche une cible en résonance sous l’effet d’un autre héros, des dés de dégâts de tonnerre en plus (2d6 au niveau 3, davantage ensuite), et ce héros pioche une carte.', attaque: { nombre: 1, des: d(2, 8), mod: false, genre: 'sort', degats: 'tonnerre' }, conclusion: { combo: 'resonance', des: d(2, 6) } }),
  druide('spores-brume', 'Spores de brume', 3, 1, { type: 'action', cible: 'ennemi', portee: 'distance', croissance: true, icone: 'mushrooms', texte: 'Attaque de sort. Si elle touche, la cible est couverte de spores jusqu’à la fin de la manche : un autre héros peut en profiter.', attaque: { nombre: 1, des: d(2, 8), mod: false, genre: 'sort', degats: 'poison', surTouche: [e('amorce', 0, { combo: 'spores' })] } }),
  occultiste('eclair-brume', 'Éclair dans la brume', 3, 1, { type: 'action', cible: 'ennemi', portee: 'distance', croissance: true, icone: 'lightning-branches', texte: 'Attaque de sort. Si elle touche une cible couverte de spores par un autre héros, des dés de dégâts de foudre en plus (2d6 au niveau 3, davantage ensuite), et ce héros pioche une carte.', attaque: { nombre: 1, des: d(2, 8), mod: false, genre: 'sort', degats: 'foudre' }, conclusion: { combo: 'spores', des: d(2, 6) } }),
  // Relais (niveau 5) : un troisième héros entre entre l'amorce et la conclusion, et la conclusion vaut alors le double.
  clerc('eclat-faille', 'Éclat dans la faille', 5, 1, { type: 'bonus', cible: 'ennemi', portee: 'distance', croissance: true, icone: 'sun-radiations', texte: 'Attaque de sort. Si elle touche, elle relaie la faille ouverte par un autre héros : la conclusion d’un troisième double ses dés en plus, et les deux premiers piochent.', attaque: { nombre: 1, des: d(2, 8), mod: false, genre: 'sort', degats: 'radiant' }, relais: { combo: 'faille' } }),
  druide('souffle-braise', 'Souffle sur la braise', 5, 1, { type: 'bonus', cible: 'ennemi', portee: 'distance', croissance: true, icone: 'flame', texte: 'Attaque de sort. Si elle touche, elle relaie le brasier allumé par un autre héros : la conclusion d’un troisième double ses dés en plus, et les deux premiers piochent.', attaque: { nombre: 1, des: d(2, 8), mod: false, genre: 'sort', degats: 'feu' }, relais: { combo: 'brasier' } }),
  barde('chant-consacre', 'Chant consacré', 5, 1, { type: 'bonus', cible: 'ennemi', portee: 'distance', croissance: true, icone: 'musical-notes', texte: 'Attaque de sort. Si elle touche, elle relaie la marque sacrée posée par un autre héros : la conclusion d’un troisième double ses dés en plus, et les deux premiers piochent.', attaque: { nombre: 1, des: d(2, 8), mod: false, genre: 'sort', degats: 'radiant' }, relais: { combo: 'sacre' } }),
  // Conclusions de soutien (niveau 3, action bonus) : un petit soin ou une petite protection, plus forts si un autre héros a laissé l'amorce du combo.
  // Le soin de base ne grandit pas avec `croissance` (des: 0) : seule la part du combo grandit.
  paladin('secours-breche', 'Secours dans la brèche', 3, 1, { type: 'bonus', cible: 'allie', croissance: true, icone: 'healing', texte: 'Soigne un allié de son niveau en PV. Si un autre héros a ouvert une faille sur un ennemi : 2d6 de plus (davantage ensuite), et ce héros pioche une carte.', soin: { des: 0, plus: 'niveau' }, conclusion: { combo: 'faille', des: d(2, 6) }, soutien: true }),
  clerc('priere-breche', 'Prière dans la brèche', 3, 1, { type: 'bonus', cible: 'allie', croissance: true, icone: 'prayer', texte: 'Soigne un allié de son niveau en PV. Si un autre héros a ouvert une faille sur un ennemi : 2d6 de plus (davantage ensuite), et ce héros pioche une carte.', soin: { des: 0, plus: 'niveau' }, conclusion: { combo: 'faille', des: d(2, 6) }, soutien: true }),
  rodeur('ecran-braise', 'Écran de braise', 3, 1, { ...SOI, type: 'bonus', croissance: true, icone: 'small-fire', texte: 'Gagne des PV temporaires égaux à son niveau. Si un autre héros a embrasé un ennemi : 2d6 de plus (davantage ensuite), et ce héros pioche une carte.', soin: { des: 0, plus: 'niveau', temporaire: true }, conclusion: { combo: 'brasier', des: d(2, 6) }, soutien: true }),
  moine('souffle-apaisant', 'Souffle apaisant', 3, 1, { type: 'bonus', cible: 'allie', croissance: true, icone: 'meditation', texte: 'Soigne un allié de son niveau en PV. Si un autre héros a marqué un ennemi du sceau sacré : 2d6 de plus (davantage ensuite), et ce héros pioche une carte.', soin: { des: 0, plus: 'niveau' }, conclusion: { combo: 'sacre', des: d(2, 6) }, soutien: true }),
]

/** Attaques de base des classes dont l'arme n'est pas un sort mineur. */
export const BASES_ARMES: Partial<Record<Classe, Carte>> = {
  barbare: barbare('base-barbare', 'Grande hache', 1, 0, { ...MELEE, icone: 'battered-axe', texte: 'Attaque de mêlée.', attaque: arme(d(1, 12), { coup: 'tranchant' }) }),
  moine: moine('base-moine', 'Poing', 1, 0, { ...MELEE, arts: true, icone: 'fist', texte: 'Attaque à mains nues.', attaque: arme(d(1, 6), { degats: 'contondant', coup: 'contondant' }) }),
  paladin: paladin('base-paladin', 'Épée longue', 1, 0, { ...MELEE, icone: 'pointy-sword', texte: 'Attaque de mêlée.', attaque: arme(d(1, 8), { coup: 'tranchant' }) }),
  rodeur: rodeur('base-rodeur', 'Arc long ou épée', 1, 0, { ...TIR, icone: 'bow-arrow', texte: 'Mêlée à l’avant, distance à l’arrière.', attaque: arme(d(1, 8), { coup: 'perforant' }) }),
}
/** Sort mineur qui sert d'attaque de base. */
export const BASES_SORTS: Partial<Record<Classe, string>> = { barde: 'Vicious Mockery', druide: 'Starry Wisp', ensorceleur: 'Sorcerous Burst', occultiste: 'Eldritch Blast' }

/** Sorts conseillés aux classes ajoutées : nom du SRD, premier niveau de personnage, puis dernier s'il y en a un. */
export const CONSEILS: Partial<Record<Classe, [string, number, number?][]>> = {
  barde: [
    ['Healing Word', 1], ['Cure Wounds', 1], ['Dissonant Whispers', 1, 8], ['Hideous Laughter', 1, 8], ['Faerie Fire', 1, 6], ['Thunderwave', 1, 4], ['Shatter', 3, 10], ['Blindness/Deafness', 3, 8], ['Aid', 3, 10], ['Hypnotic Pattern', 5], ['Mass Healing Word', 5],
    ['Fireball', 6, 16], ['Greater Invisibility', 7], ['Confusion', 7, 14], ['Mass Cure Wounds', 9], ['Hold Monster', 9], ['Cone of Cold', 10], ['Irresistible Dance', 11], ['Chain Lightning', 11], ['Fire Storm', 13], ['Power Word Stun', 15], ['Sunburst', 15], ['Power Word Heal', 17], ['Power Word Kill', 17],
  ],
  druide: [
    ['Cure Wounds', 1], ['Healing Word', 1], ['Entangle', 1, 8], ['Thunderwave', 1, 6], ['Faerie Fire', 1, 4], ['Moonbeam', 3, 10], ['Burning Hands', 3, 4], ['Barkskin', 3, 6], ['Call Lightning', 5, 14], ['Fireball', 5, 14], ['Conjure Animals', 5, 10], ['Ice Storm', 7, 14], ['Blight', 7, 12],
    ['Mass Cure Wounds', 9], ['Cone of Cold', 9], ['Insect Plague', 9, 16], ['Heal', 11], ['Sunbeam', 11], ['Fire Storm', 13], ['Reverse Gravity', 13], ['Sunburst', 15], ['Incendiary Cloud', 15], ['Storm of Vengeance', 17],
  ],
  ensorceleur: [
    ['Chromatic Orb', 1, 10], ['Burning Hands', 1, 6], ['Magic Missile', 1, 8], ['Sleep', 1, 6], ['Shield', 1], ['Scorching Ray', 3, 10], ['Mirror Image', 3], ['Web', 3, 8], ['Fireball', 5], ['Hypnotic Pattern', 5], ['Lightning Bolt', 5, 12], ['Ice Storm', 7, 12], ['Blight', 7, 12], ['Cone of Cold', 9], ['Hold Monster', 9], ['Summon Dragon', 9, 17],
    ['Chain Lightning', 11], ['Disintegrate', 11], ['Finger of Death', 13], ['Fire Storm', 13], ['Sunburst', 15], ['Incendiary Cloud', 15], ['Meteor Swarm', 17], ['Power Word Kill', 17],
  ],
  occultiste: [
    ['Hex', 1], ['Poison Spray', 1, 4], ['Hellish Rebuke', 1], ['Bane', 1, 4], ['Burning Hands', 3, 4], ['Scorching Ray', 3, 8], ['Mirror Image', 3], ['Hold Person', 5, 6], ['Fireball', 5], ['Hypnotic Pattern', 5], ['Vampiric Touch', 5, 8], ['Blight', 7], ['Fire Shield', 7], ['Banishment', 7], ['Hold Monster', 9], ['Insect Plague', 9],
    ['Circle of Death', 11], ['Finger of Death', 13], ['Power Word Stun', 15], ['Power Word Kill', 17],
  ],
  paladin: [
    ['Divine Smite', 1], ['Bless', 1], ['Cure Wounds', 1], ['Searing Smite', 1, 8], ['Shield of Faith', 3, 12], ['Aid', 5], ['Shining Smite', 5], ['Find Steed', 5], ['Magic Weapon', 5, 12], ['Revivify', 9], ['Banishment', 13], ['Death Ward', 13], ['Guardian of Faith', 13], ['Flame Strike', 17], ['Greater Restoration', 17],
  ],
  rodeur: [
    ['Hunter\'s Mark', 1], ['Cure Wounds', 1], ['Entangle', 1, 8], ['Ensnaring Strike', 1, 8], ['Spike Growth', 5], ['Aid', 5], ['Magic Weapon', 5, 12], ['Conjure Animals', 9], ['Wind Wall', 9, 16], ['Freedom of Movement', 13], ['Stoneskin', 13], ['Conjure Woodland Beings', 13],
  ],
}

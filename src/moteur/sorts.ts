import donnees from '../donnees/srd.json'
import type { Attaque, Carac, Carte, Effet, Etat, TypeCarte, TypeDegats, TypeMonstre } from './types'

/** Un sort du SRD : son niveau, les classes qui l'apprennent (une lettre chacune) et son temps d'incantation. */
export interface SortSrd { niveau: number; listes: string; temps: 'action' | 'bonus' | 'reaction' | 'long'; concentration?: boolean }
export const SORTS_SRD = donnees.sorts as Record<string, SortSrd>

/** Valeur moyenne de n dés à f faces. */
const d = (n: number, f: number) => (n * (f + 1)) / 2

type Plus = Partial<Carte>
const attaque = (des: number, degats: TypeDegats, plus: Partial<Attaque> = {}): Plus => ({ cible: 'ennemi', portee: 'distance', attaque: { nombre: 1, des, mod: false, genre: 'sort', degats, ...plus } })
/** Sauvegarde ou dégâts, moitié si elle est réussie. */
const souffle = (carac: Carac, des: number, degats: TypeDegats, effets?: Effet[]): Plus => ({ cible: 'ennemi', portee: 'distance', sauvegarde: { carac, des, degats, moitie: true, ...(effets && { effets }) } })
/** Sauvegarde ou effets, avec des dégâts éventuels qu'une réussite évite. */
const ou = (carac: Carac, effets: Effet[], des = 0, degats: TypeDegats = 'force'): Plus => ({ cible: 'ennemi', portee: 'distance', sauvegarde: { carac, des, degats, moitie: false, ...(effets.length && { effets }) } })
const impose = (...effets: Effet[]): Plus => ({ cible: 'ennemi', portee: 'distance', impose: effets })
const pour = (cible: 'soi' | 'allie', ...effets: Effet[]): Plus => ({ cible, effets })
const pourTous = (...effets: Effet[]): Plus => ({ cible: 'aucune', effets, effetsTous: true })
const e = (etat: Etat, duree: number | null = null, plus: Partial<Effet> = {}): Effet => ({ etat, duree, ...plus })

const VOISINS: Plus = { zone: 'voisins' }
const QUATRE: Plus = { zone: 'rang', cibles: 4 }
const TOUS: Plus = { cible: 'aucune', portee: undefined, zone: 'tous' }
/** Un ennemi, et un de plus par niveau d'emplacement. */
const UN_DE_PLUS: Plus = { zone: 'tous', cibles: 1, surclasse: { cibles: 1 } }
const CONTACT: Plus = { portee: 'melee' }
const REPETE: Plus = { repete: true }
const SIMPLE: Plus = { simplifie: true }
const par = (des: number): Plus => ({ surclasse: { des } })
const HUMAIN: Plus = { seulement: ['humanoide'] }

/** Nom du SRD, nom français, icône, puis tout ce que fait la carte. */
const COMBAT: [string, string, string, ...Plus[]][] = [
  // Sorts mineurs
  ['Acid Splash', 'Aspersion d’acide', 'acid-blob', ou('dex', [], d(1, 6), 'acide'), { zone: 'rang', cibles: 2 }],
  ['Chill Touch', 'Contact glacial', 'evil-hand', attaque(d(1, 10), 'necrotique'), CONTACT],
  ['Eldritch Blast', 'Décharge occulte', 'bolt-spell-cast', attaque(d(1, 10), 'force'), { rayons: true }],
  ['Fire Bolt', 'Trait de feu', 'fireball', attaque(d(1, 10), 'feu')],
  ['Poison Spray', 'Bouffée de poison', 'poison-gas', attaque(d(1, 12), 'poison')],
  ['Produce Flame', 'Flamme', 'flame', attaque(d(1, 8), 'feu'), { type: 'action' }],
  ['Resistance', 'Résistance', 'arrows-shield', pour('allie', e('peau', null, { valeur: 2 })), SIMPLE],
  ['Sacred Flame', 'Flamme sacrée', 'small-fire', ou('dex', [], d(1, 8), 'radiant')],
  ['Shillelagh', 'Gourdin magique', 'wood-club', attaque(d(1, 8), 'force', { mod: true }), CONTACT, { croissance: false, paliersDes: { 5: d(1, 10), 11: d(1, 12), 17: d(2, 6) } }, SIMPLE],
  ['Shocking Grasp', 'Poigne électrique', 'power-lightning', attaque(d(1, 8), 'foudre'), CONTACT, SIMPLE],
  ['Sorcerous Burst', 'Explosion ensorcelée', 'crowned-explosion', attaque(d(1, 8), 'elementaire'), SIMPLE],
  ['Spare the Dying', 'Stabilisation', 'heart-beats', { cible: 'allie', special: 'stabiliser' }],
  ['Starry Wisp', 'Lueur étoilée', 'star-struck', attaque(d(1, 8), 'radiant')],
  ['True Strike', 'Coup au but', 'sword-altar', attaque(d(1, 8), 'radiant', { genre: 'arme', mod: true }), { portee: 'souple' }, SIMPLE],
  ['Vicious Mockery', 'Moquerie cruelle', 'imp-laugh', ou('sag', [e('gene')], d(1, 6), 'psychique')],

  // Niveau 1
  ['Animal Friendship', 'Amitié avec les animaux', 'paw-heart', ou('sag', [e('fascine')]), UN_DE_PLUS, { seulement: ['bete'] }],
  ['Bane', 'Fléau', 'cursed-star', ou('cha', [e('maudit')]), { zone: 'tous', cibles: 3, surclasse: { cibles: 1 } }],
  ['Charm Person', 'Charme-personne', 'charm', ou('sag', [e('fascine')]), UN_DE_PLUS, HUMAIN],
  ['Chromatic Orb', 'Orbe chromatique', 'unstable-orb', attaque(d(3, 8), 'elementaire'), par(d(1, 8)), SIMPLE],
  ['Color Spray', 'Couleurs dansantes', 'rainbow-star', ou('con', [e('aveugle', 1)]), VOISINS],
  ['Command', 'Injonction', 'shouting', ou('sag', [e('interdit', 0), e('aTerre', 0)]), UN_DE_PLUS],
  ['Dissonant Whispers', 'Murmures dissonants', 'psychic-waves', souffle('sag', d(3, 6), 'psychique'), par(d(1, 6)), SIMPLE],
  ['Divine Favor', 'Faveur divine', 'sword-brandish', pour('soi', e('arme', null, { valeur: d(1, 4), degats: 'radiant' }))],
  ['Divine Smite', 'Châtiment divin', 'winged-emblem', pour('soi', e('chatiment', null, { valeur: d(2, 8), degats: 'radiant' })), par(d(1, 8))],
  ['Ensnaring Strike', 'Frappe piégeuse', 'vine-whip', pour('soi', e('chatiment', null, { valeur: 0, degats: 'arme', suite: [e('entrave', null, { sauvegarde: 'for', repete: 'for' }), e('ronge', 1, { valeur: d(1, 6), degats: 'arme', parNiveau: d(1, 6) })] })), { surclasse: {} }, SIMPLE],
  ['Entangle', 'Enchevêtrement', 'curling-vines', ou('for', [e('entrave', null, { repete: 'for' })]), VOISINS],
  ['Faerie Fire', 'Lueurs féeriques', 'fairy-wand', ou('dex', [e('illumine')]), VOISINS],
  ['False Life', 'Simulacre de vie', 'heart-armor', { cible: 'soi', soin: { des: d(2, 4) + 4, plus: 'rien', temporaire: true } }, par(5)],
  ['Fog Cloud', 'Nappe de brouillard', 'fog', pourTous(e('esquive')), SIMPLE],
  ['Goodberry', 'Baies nourricières', 'berries-bowl', { cible: 'allie', soin: { des: 1, plus: 'rien' } }, SIMPLE],
  ['Grease', 'Graisse', 'slow-blob', ou('dex', [e('aTerre', 0)]), VOISINS],
  ['Hellish Rebuke', 'Représailles infernales', 'fire-punch', { cible: 'aucune', reaction: { pour: 'soi', riposte: { carac: 'dex', des: d(2, 10), degats: 'feu' } } }, par(d(1, 10))],
  ['Heroism', 'Héroïsme', 'biceps', pour('allie', e('heroisme', null, { valeur: 'mod' }))],
  ['Hex', 'Maléfice', 'voodoo-doll', impose(e('marque', null, { valeur: d(1, 6), degats: 'necrotique' }))],
  ['Hideous Laughter', 'Fou rire', 'delighted', ou('sag', [e('interdit', null, { repete: 'sag' })]), UN_DE_PLUS],
  ['Hunter\'s Mark', 'Marque du chasseur', 'crosshair', impose(e('marque', null, { valeur: d(1, 6), degats: 'force' }))],
  ['Ice Knife', 'Couteau de glace', 'ice-spear', attaque(d(1, 10), 'froid', { enchaine: d(2, 6) }), par(d(1, 6)), SIMPLE],
  ['Inflict Wounds', 'Blessure', 'bleeding-heart', souffle('con', d(2, 10), 'necrotique'), CONTACT, par(d(1, 10))],
  ['Mage Armor', 'Armure du mage', 'cape-armor', pour('allie', e('armure', null, { valeur: 'armure' }))],
  ['Protection from Evil and Good', 'Protection contre le mal et le bien', 'holy-water', pour('allie', e('rempart'))],
  ['Ray of Sickness', 'Rayon empoisonné', 'death-juice', attaque(d(2, 8), 'poison', { surTouche: [e('empoisonne', 1)] }), par(d(1, 8))],
  ['Sanctuary', 'Sanctuaire', 'angel-wings', pour('allie', e('sanctuaire', null, { fragile: true })), SIMPLE],
  ['Searing Smite', 'Châtiment brûlant', 'flaming-claw', pour('soi', e('chatiment', null, { valeur: d(1, 6), degats: 'feu', suite: [e('ronge', null, { valeur: d(1, 6), degats: 'feu', repete: 'con', parNiveau: d(1, 6) })] })), par(d(1, 6))],
  ['Thunderwave', 'Vague tonnante', 'sound-waves', souffle('con', d(2, 8), 'tonnerre'), VOISINS, CONTACT, par(d(1, 8))],

  // Niveau 2
  ['Acid Arrow', 'Flèche acide', 'acid', attaque(d(4, 4), 'acide', { surTouche: [e('ronge', 1, { valeur: d(2, 4), degats: 'acide', parNiveau: d(1, 4) })] }), par(d(1, 4)), SIMPLE],
  ['Aid', 'Aide', 'health-normal', { cible: 'aucune', soin: { des: 5, plus: 'rien', tous: true, max: true } }, par(5)],
  ['Barkskin', 'Peau d’écorce', 'beech', pour('allie', e('armure', null, { valeur: 17 }))],
  ['Blindness/Deafness', 'Cécité/surdité', 'blindfold', ou('con', [e('aveugle', null, { repete: 'con' })]), UN_DE_PLUS],
  ['Blur', 'Flou', 'invisible-face', pour('soi', e('esquive'))],
  ['Calm Emotions', 'Apaisement des émotions', 'peace-dove', ou('cha', [e('fascine')]), VOISINS, HUMAIN],
  ['Darkness', 'Ténèbres', 'moon-bats', impose(e('aveugle')), VOISINS, SIMPLE],
  ['Dragon\'s Breath', 'Souffle du dragon', 'dragon-breath', souffle('dex', d(3, 6), 'elementaire'), VOISINS, { maintien: 'action' }, par(d(1, 6)), SIMPLE],
  ['Enlarge/Reduce', 'Agrandir/rétrécir', 'giant', pour('allie', e('arme', null, { valeur: d(1, 4), degats: 'arme' })), SIMPLE],
  ['Find Steed', 'Appel de destrier', 'horse-head', attaque(d(1, 8) + 2, 'radiant'), REPETE, par(1), SIMPLE],
  ['Flame Blade', 'Lame de feu', 'flaming-trident', attaque(d(3, 6), 'feu', { mod: true }), CONTACT, { maintien: 'action' }, par(d(1, 6)), SIMPLE],
  ['Flaming Sphere', 'Sphère de feu', 'fire-ring', souffle('dex', d(2, 6), 'feu'), REPETE, par(d(1, 6))],
  ['Gust of Wind', 'Bourrasque', 'wind-slap', ou('for', [e('souleve', 0)]), VOISINS, REPETE, SIMPLE],
  ['Heat Metal', 'Métal brûlant', 'heat-haze', { cible: 'ennemi', portee: 'distance', auto: { des: d(2, 8), degats: 'feu' }, impose: [e('gene', 0)] }, REPETE, par(d(1, 8)), SIMPLE],
  ['Hold Person', 'Immobilisation de personne', 'handcuffed', ou('sag', [e('paralyse', null, { repete: 'sag' })]), UN_DE_PLUS, HUMAIN],
  ['Invisibility', 'Invisibilité', 'domino-mask', pour('allie', e('invisible', null, { fragile: true }))],
  ['Lesser Restoration', 'Restauration partielle', 'bandaged', { cible: 'allie', purge: ['aveugle', 'paralyse', 'empoisonne', 'entrave'] }, SIMPLE],
  ['Levitate', 'Lévitation', 'floating-crystal', ou('con', [e('souleve')])],
  ['Magic Weapon', 'Arme magique', 'rune-sword', pour('allie', e('armeMagique', null, { valeur: 1, paliers: [1, 2, 2, 2, 3] })), { surclasse: {} }],
  ['Mind Spike', 'Pointe mentale', 'brain-leak', souffle('sag', d(3, 8), 'psychique'), par(d(1, 8))],
  ['Mirror Image', 'Image miroir', 'backup', pour('soi', e('mirage', null, { valeur: 3 })), SIMPLE],
  ['Misty Step', 'Pas brumeux', 'teleport', { cible: 'soi', special: 'pas-brumeux' }],
  ['Moonbeam', 'Rayon de lune', 'moon', souffle('con', d(2, 10), 'radiant'), REPETE, par(d(1, 10))],
  ['Phantasmal Force', 'Force fantasmagorique', 'brain-tentacle', ou('int', [e('ronge', null, { valeur: d(2, 8), degats: 'psychique', repete: 'int' })]), SIMPLE],
  ['Protection from Poison', 'Protection contre le poison', 'potion-of-madness', { cible: 'allie', purge: ['empoisonne'] }, SIMPLE],
  ['Ray of Enfeeblement', 'Rayon affaiblissant', 'despair', ou('con', [e('affaibli', null, { valeur: d(1, 8), repete: 'con' })]), SIMPLE],
  ['Shining Smite', 'Châtiment lumineux', 'shining-sword', pour('soi', e('chatiment', null, { valeur: d(2, 6), degats: 'radiant', suite: [e('illumine')] })), par(d(1, 6))],
  ['Spike Growth', 'Croissance d’épines', 'thorny-vine', impose(e('ronge', null, { valeur: d(2, 4), degats: 'arme' })), VOISINS, SIMPLE],
  ['Silence', 'Silence', 'silence', impose(e('silence')), { zone: 'rang' }, SIMPLE],
  ['Suggestion', 'Suggestion', 'conversation', ou('sag', [e('fascine')])],
  ['Warding Bond', 'Lien de protection', 'linked-rings', pour('allie', e('lien')), SIMPLE],

  // Niveau 3
  ['Beacon of Hope', 'Lueur d’espoir', 'lighthouse', pourTous(e('espoir')), SIMPLE],
  ['Bestow Curse', 'Malédiction', 'dread-skull', ou('sag', [e('maudit'), e('marque', null, { valeur: d(1, 8), degats: 'necrotique' })]), CONTACT, SIMPLE],
  ['Blink', 'Clignotement', 'star-swirl', pour('soi', e('esquive')), SIMPLE],
  ['Call Lightning', 'Appel de la foudre', 'lightning-storm', souffle('dex', d(3, 10), 'foudre'), VOISINS, { maintien: 'action' }, par(d(1, 10))],
  ['Conjure Animals', 'Invocation d’animaux', 'wolf-howl', ou('dex', [], d(3, 10), 'arme'), REPETE, par(d(1, 10))],
  ['Counterspell', 'Contresort', 'shield-reflect', { cible: 'aucune', reaction: { pour: 'tous', contresort: 'sauvegarde' } }],
  ['Dispel Magic', 'Dissipation de la magie', 'cancel', { cible: 'allie', purge: ['entrave', 'effraye', 'gene', 'aveugle', 'paralyse'] }, SIMPLE],
  ['Fear', 'Terreur', 'terror', ou('sag', [e('effraye')]), QUATRE],
  ['Fly', 'Vol', 'feathered-wing', pour('allie', e('vol'))],
  ['Haste', 'Hâte', 'wingfoot', pour('allie', e('hate')), SIMPLE],
  ['Lightning Bolt', 'Éclair', 'lightning-arc', souffle('dex', d(8, 6), 'foudre'), { zone: 'tous', cibles: 3 }, par(d(1, 6))],
  ['Protection from Energy', 'Protection contre une énergie', 'fire-shield', pour('allie', e('isole'))],
  ['Remove Curse', 'Délivrance des malédictions', 'broken-skull', { cible: 'allie', purge: ['maudit'] }],
  ['Revivify', 'Retour à la vie', 'heart-battery', { cible: 'allie', special: 'ranimer' }],
  ['Sleet Storm', 'Tempête de neige', 'snowing', ou('dex', [e('aTerre', 0)]), QUATRE, REPETE],
  ['Slow', 'Lenteur', 'snail', ou('sag', [e('ralenti', null, { repete: 'sag' })]), { zone: 'tous', cibles: 6 }],
  ['Stinking Cloud', 'Nuage nauséabond', 'gas-mask', ou('con', [e('interdit', 0, { comme: 'empoisonne' })]), VOISINS, REPETE],
  ['Vampiric Touch', 'Caresse du vampire', 'vampire-dracula', attaque(d(3, 6), 'necrotique', { draine: 0.5 }), CONTACT, { maintien: 'action' }, par(d(1, 6))],
  ['Wind Wall', 'Mur de vent', 'windy-stripes', souffle('for', d(4, 8), 'contondant'), VOISINS, SIMPLE],

  // Niveau 4
  ['Aura of Life', 'Aura de vie', 'life-in-the-balance', pour('soi', e('auraVie'))],
  ['Banishment', 'Bannissement', 'magic-portal', ou('cha', [e('banni')]), UN_DE_PLUS],
  ['Black Tentacles', 'Tentacules noirs', 'spiral-tentacle', ou('for', [e('entrave', 0)], d(3, 6), 'contondant'), VOISINS, REPETE],
  ['Charm Monster', 'Charme-monstre', 'chained-heart', ou('sag', [e('fascine')]), UN_DE_PLUS],
  ['Compulsion', 'Compulsion', 'puppet', ou('sag', [e('interdit', null, { repete: 'sag', comme: 'fascine' })]), VOISINS, SIMPLE],
  ['Confusion', 'Confusion', 'misdirection', ou('sag', [e('confus', null, { repete: 'sag' })]), VOISINS],
  ['Conjure Minor Elementals', 'Invocation d’élémentaires mineurs', 'triorb', pour('soi', e('essaim', null, { valeur: d(2, 8), degats: 'elementaire' })), par(d(1, 8))],
  ['Conjure Woodland Beings', 'Invocation d’êtres sylvestres', 'fairy', souffle('sag', d(5, 8), 'force'), { cible: 'aucune', zone: 'rang' }, REPETE, par(d(1, 8))],
  ['Death Ward', 'Protection contre la mort', 'tombstone', pour('allie', e('sursis'))],
  ['Dimension Door', 'Porte dimensionnelle', 'magic-gate', { cible: 'soi', special: 'pas-brumeux' }],
  ['Dominate Beast', 'Domination de bête', 'wolf-trap', ou('sag', [e('domine', null, { repete: 'sag', comme: 'fascine' })]), { seulement: ['bete'] }],
  ['Faithful Hound', 'Chien fidèle', 'sniffing-dog', ou('dex', [], d(4, 8), 'force'), REPETE],
  ['Fire Shield', 'Bouclier de feu', 'burning-round-shot', pour('soi', e('epines', null, { valeur: d(2, 8), degats: 'feu' })), SIMPLE],
  ['Freedom of Movement', 'Liberté de mouvement', 'breaking-chain', { ...pour('allie', e('libre')), purge: ['entrave', 'paralyse'] }],
  ['Giant Insect', 'Insecte géant', 'scarab-beetle', attaque(d(1, 6) + 7, 'poison', { nombre: 2 }), REPETE, { surclasse: { des: 1, nombre: 0.5 } }],
  ['Ice Storm', 'Tempête de grêle', 'ice-bomb', souffle('dex', d(2, 10) + d(4, 6), 'froid'), QUATRE, par(d(1, 10))],
  ['Phantasmal Killer', 'Assassin imaginaire', 'overlord-helm', souffle('sag', d(4, 10), 'psychique', [e('gene'), e('ronge', null, { valeur: d(4, 10), degats: 'psychique', repete: 'sag', parNiveau: d(1, 10) })]), par(d(1, 10)), SIMPLE],
  ['Polymorph', 'Métamorphose', 'sheep', ou('sag', [e('interdit')]), SIMPLE],
  ['Resilient Sphere', 'Sphère résiliente', 'bubble-field', ou('dex', [e('banni')])],
  ['Stoneskin', 'Peau de pierre', 'rock-golem', pour('allie', e('resistance'))],
  ['Vitriolic Sphere', 'Sphère de vitriol', 'boiling-bubbles', souffle('dex', d(10, 4), 'acide', [e('ronge', 1, { valeur: d(5, 4), degats: 'acide' })]), QUATRE, par(d(2, 4))],
  ['Wall of Fire', 'Mur de feu', 'firewall', souffle('dex', d(5, 8), 'feu'), QUATRE, REPETE, par(d(1, 8)), SIMPLE],

  // Niveau 5
  ['Animate Objects', 'Animation d’objets', 'flying-dagger', attaque(d(1, 4) + 3, 'force', { nombre: 4 }), REPETE, par(d(1, 4)), SIMPLE],
  ['Antilife Shell', 'Coquille antivie', 'shield-echoes', pourTous(e('esquive')), SIMPLE],
  ['Arcane Hand', 'Main arcanique', 'magic-palm', attaque(d(5, 8), 'force'), REPETE, par(d(2, 8)), SIMPLE],
  ['Cloudkill', 'Nuage mortel', 'skull-crossed-bones', souffle('con', d(5, 8), 'poison'), QUATRE, REPETE, par(d(1, 8))],
  ['Conjure Elemental', 'Invocation d’élémentaire', 'fire-wave', ou('dex', [e('entrave', null, { repete: 'dex' }), e('ronge', null, { valeur: d(4, 8), degats: 'elementaire', repete: 'dex' })], d(8, 8), 'elementaire'), par(d(1, 8)), SIMPLE],
  ['Contagion', 'Contagion', 'vomiting', ou('con', [e('empoisonne', null, { repete: 'con' })], d(11, 8), 'necrotique'), CONTACT],
  ['Dispel Evil and Good', 'Dissipation du mal et du bien', 'sun-priest', pour('soi', e('rempart')), SIMPLE],
  ['Dominate Person', 'Domination de personne', 'crowned-heart', ou('sag', [e('domine', null, { repete: 'sag', comme: 'fascine' })]), HUMAIN],
  ['Greater Restoration', 'Restauration suprême', 'health-potion', { cible: 'allie', purge: ['aveugle', 'paralyse', 'empoisonne', 'entrave', 'effraye', 'gene', 'aTerre'] }, SIMPLE],
  ['Insect Plague', 'Fléau d’insectes', 'bee', souffle('con', d(4, 10), 'arme'), QUATRE, REPETE, par(d(1, 10))],
  ['Mislead', 'Double illusoire', 'two-shadows', pour('soi', e('invisible', null, { fragile: true })), SIMPLE],
  ['Summon Dragon', 'Convocation de dragon', 'double-dragon', attaque(d(1, 6) + 9, 'elementaire', { nombre: 2.5 }), REPETE, { surclasse: { des: 1, nombre: 0.5 } }, SIMPLE],
  ['Telekinesis', 'Télékinésie', 'psychic-waves', ou('for', [e('entrave', null, { repete: 'for' }), e('souleve', null, { repete: 'for' })])],
  ['Wall of Force', 'Mur de force', 'crystal-bars', impose(e('souleve')), VOISINS, SIMPLE],
  ['Wall of Stone', 'Mur de pierre', 'stone-wall', ou('dex', [e('souleve')]), VOISINS, SIMPLE],

  // Niveau 6
  ['Blade Barrier', 'Barrière de lames', 'sword-array', souffle('dex', d(6, 10), 'force'), QUATRE, REPETE],
  ['Circle of Death', 'Cercle de mort', 'death-zone', souffle('con', d(8, 8), 'necrotique'), TOUS, par(d(2, 8))],
  ['Conjure Fey', 'Invocation de fée', 'fairy-wings', attaque(d(3, 12), 'psychique', { mod: true, surTouche: [e('gene')] }), REPETE, par(d(1, 12)), SIMPLE],
  ['Eyebite', 'Mauvais œil', 'evil-eyes', ou('sag', [e('endormi', null, { repete: 'sag' })]), { maintien: 'action' }, SIMPLE],
  ['Flesh to Stone', 'Chair en pierre', 'stone-bust', ou('con', [e('entrave', null, { repete: 'con' })]), SIMPLE],
  ['Freezing Sphere', 'Sphère glaciale', 'frozen-orb', souffle('con', d(10, 6), 'froid'), TOUS, par(d(1, 6))],
  ['Globe of Invulnerability', 'Globe d’invulnérabilité', 'base-dome', pourTous(e('globe'))],
  ['Irresistible Dance', 'Danse irrésistible', 'ballerina-shoes', ou('sag', [e('entrave', null, { repete: 'sag', comme: 'fascine' })])],
  ['Mass Suggestion', 'Suggestion de groupe', 'hive-mind', ou('sag', [e('fascine')]), TOUS],
  ['Sunbeam', 'Rayon de soleil', 'sun-spear', souffle('con', d(6, 8), 'radiant', [e('aveugle', 0)]), VOISINS, { maintien: 'action' }],
  ['Wall of Ice', 'Mur de glace', 'icebergs', souffle('dex', d(10, 6), 'froid'), QUATRE, par(d(2, 6)), SIMPLE],
  ['Wall of Thorns', 'Mur d’épines', 'thorn-helix', souffle('dex', d(7, 8), 'arme'), QUATRE, REPETE, par(d(1, 8)), SIMPLE],

  // Niveau 7
  ['Arcane Sword', 'Épée arcanique', 'energy-sword', attaque(d(4, 12), 'force', { mod: true }), REPETE],
  ['Conjure Celestial', 'Invocation de céleste', 'angel-outfit', souffle('dex', d(6, 12), 'radiant'), REPETE, par(d(1, 12)), SIMPLE],
  ['Delayed Blast Fireball', 'Boule de feu à retardement', 'fire-bomb', souffle('dex', d(12, 6), 'feu'), QUATRE, par(d(1, 6)), SIMPLE],
  ['Divine Word', 'Parole divine', 'holy-symbol', ou('cha', [e('etourdi', 1)]), TOUS, { seuil: 50 }, SIMPLE],
  ['Forcecage', 'Cage de force', 'bird-cage', impose(e('souleve')), SIMPLE],
  ['Prismatic Spray', 'Rayons prismatiques', 'ringed-beam', souffle('dex', d(12, 6), 'elementaire'), QUATRE, SIMPLE],
  ['Reverse Gravity', 'Inversion de la gravité', 'up-card', ou('dex', [e('souleve')]), TOUS],

  // Niveau 8
  ['Antimagic Field', 'Champ antimagie', 'interdiction', pour('soi', e('antimagie')), SIMPLE],
  ['Befuddlement', 'Hébétement', 'brainstorm', souffle('int', d(10, 12), 'psychique', [e('gene')])],
  ['Dominate Monster', 'Domination de monstre', 'imperial-crown', ou('sag', [e('domine', null, { repete: 'sag', comme: 'fascine' })])],
  ['Earthquake', 'Tremblement de terre', 'earth-crack', ou('dex', [e('aTerre', 0)]), TOUS, REPETE, SIMPLE],
  ['Incendiary Cloud', 'Nuage incendiaire', 'smoking-orb', souffle('dex', d(10, 8), 'feu'), QUATRE, REPETE],
  ['Mind Blank', 'Esprit impénétrable', 'brain', pour('allie', e('esprit'))],
  ['Maze', 'Labyrinthe', 'maze', impose(e('banni', null, { repete: 'int' }))],
  ['Power Word Stun', 'Mot de pouvoir étourdissant', 'knocked-out-stars', impose(e('etourdi', null, { repete: 'con' })), { seuil: 150 }],

  // Niveau 9
  ['Power Word Heal', 'Mot de pouvoir guérisseur', 'heart-shield', { cible: 'allie', soin: { des: 999, plus: 'rien' }, purge: ['aveugle', 'paralyse', 'empoisonne', 'entrave', 'effraye', 'aTerre'] }],
  ['Prismatic Wall', 'Mur prismatique', 'defensive-wall', souffle('dex', d(12, 6), 'elementaire', [e('aveugle', 1)]), QUATRE, SIMPLE],
  ['Storm of Vengeance', 'Tempête vengeresse', 'lightning-tree', souffle('con', d(5, 6), 'tonnerre'), TOUS, REPETE, SIMPLE],
  ['Time Stop', 'Arrêt du temps', 'sands-of-time', { cible: 'soi', special: 'arret-temps' }, SIMPLE],
  ['True Polymorph', 'Métamorphose suprême', 'butterfly', ou('sag', [e('interdit')]), SIMPLE],
  ['Weird', 'Ennemi subconscient', 'ghost', souffle('sag', d(10, 10), 'psychique', [e('gene'), e('ronge', null, { valeur: d(5, 10), degats: 'psychique', repete: 'sag' })]), TOUS, SIMPLE],
  ['Wish', 'Souhait', 'magic-lamp', { cible: 'aucune', soin: { des: 999, plus: 'rien', tous: true } }, SIMPLE],
]

/** Sorts qui avaient déjà leur carte : identifiant de la carte, ou de l'attaque de base. */
export const REPRIS: Record<string, string> = {
  'Ray of Frost': 'rayon-givre', 'Cure Wounds': 'soins', 'Healing Word': 'mot-guerison', Bless: 'benediction', 'Shield of Faith': 'bouclier-foi',
  'Guiding Bolt': 'eclair-guidant', 'Spiritual Weapon': 'arme-spirituelle', 'Spirit Guardians': 'esprits-gardiens', 'Mass Healing Word': 'guerison-groupe', 'Guardian of Faith': 'gardien-foi', 'Flame Strike': 'colonne-flamme',
  'Mass Cure Wounds': 'soins-groupe', Heal: 'guerison', Harm: 'contamination', 'Fire Storm': 'tempete-feu', 'Holy Aura': 'aura-sacree', 'Mass Heal': 'guerison-totale', 'Magic Missile': 'projectile', 'Burning Hands': 'mains-brulantes',
  Sleep: 'sommeil', Shield: 'bouclier', 'Scorching Ray': 'rayon-ardent', Shatter: 'fracas', Web: 'toile', Fireball: 'boule-feu', 'Hypnotic Pattern': 'motif-hypnotique', Blight: 'fletrissement', 'Greater Invisibility': 'invisibilite',
  'Cone of Cold': 'cone-froid', 'Hold Monster': 'immobilisation', 'Chain Lightning': 'chaine-eclairs', Disintegrate: 'desintegration', 'Finger of Death': 'doigt-mort', Sunburst: 'eclat-soleil', 'Meteor Swarm': 'nuee-meteores', 'Power Word Kill': 'mot-mortel',
}

const CARACS: Record<Carac, string> = { for: 'Force', dex: 'Dextérité', con: 'Constitution', int: 'Intelligence', sag: 'Sagesse', cha: 'Charisme' }
const TYPES: Record<TypeDegats, string> = { arme: 'dégâts physiques', contondant: 'dégâts contondants', feu: 'dégâts de feu', froid: 'dégâts de froid', force: 'dégâts de force', radiant: 'dégâts radiants', acide: 'dégâts d’acide', poison: 'dégâts de poison', tonnerre: 'dégâts de tonnerre', foudre: 'dégâts de foudre', necrotique: 'dégâts nécrotiques', psychique: 'dégâts psychiques', elementaire: 'dégâts de l’élément adapté' }
const PHRASES: Partial<Record<Etat, string>> = {
  gene: 'désavantage à son attaque', vise: 'exposé', aTerre: 'à terre', empoisonne: 'empoisonné', entrave: 'entravé', endormi: 'endormi', effraye: 'en fuite jusqu’à être blessé', fascine: 'fasciné jusqu’à être blessé', paralyse: 'paralysé',
  aveugle: 'aveuglé', interdit: 'privé de son tour', etourdi: 'étourdi', banni: 'hors du combat', domine: 'contraint de frapper son camp', confus: 'confus', souleve: 'privé de mêlée', ralenti: 'ralenti (1 attaque, −2 CA)',
  maudit: 'maudit (−2 attaques et sauvegardes)', affaibli: 'affaibli (moins de dégâts)', illumine: 'éclairé (avantage contre lui)', marque: 'dégâts de plus à chacune de vos touches', ronge: 'dégâts à chaque manche',
  arme: 'dégâts en plus à chaque touche d’arme', armeMagique: 'bonus aux attaques et dégâts d’arme', essaim: 'dégâts en plus à chaque attaque qui touche', chatiment: 'dégâts en plus à la prochaine touche d’arme', armure: 'meilleure CA si elle est basse',
  hate: '+2 CA et une attaque d’arme de plus', vol: 'hors de portée de la mêlée tant qu’un allié tient au sol', mirage: 'trois images prennent chacune un coup', sanctuaire: 'n’est plus visé tant qu’il n’attaque pas', epines: 'brûle qui le frappe en mêlée', peau: 'chaque coup fait 2 dégâts de moins',
  resistance: 'moitié des dégâts de mêlée et de tir', isole: 'moitié des dégâts des souffles', lien: 'moitié des dégâts, vous subissez l’autre', sursis: 'reste à 1 PV au lieu de tomber, une fois', heroisme: 'PV temporaires à chaque manche', auraVie: 'les héros à 0 PV se relèvent à chaque manche',
  espoir: 'soins renforcés et avantage aux sauvegardes', rempart: 'désavantage aux attaques des êtres surnaturels', libre: 'ni entravé ni paralysé', esquive: 'désavantage aux attaques contre lui', invisible: 'invisible',
  silence: 'ne lance plus de sorts', globe: 'les sorts de niveau 1 à 5 ne l’atteignent plus', antimagie: 'aucun sort ne vous atteint, et vous n’en lancez plus', esprit: 'ni charme ni dégâts psychiques',
  tenu: 'plus d’attaque d’opportunité', enduit: 'l’arme est enduite pour la prochaine touche', antidote: 'avantage contre l’empoisonnement', beni: '+2 aux attaques et sauvegardes', foi: '+2 CA', abri: '+2 CA', avantage: 'avantage à la prochaine attaque',
}

const TYPES_MONSTRES: Record<TypeMonstre, string> = { aberration: 'aberrations', artificiel: 'créatures artificielles', bete: 'bêtes', celeste: 'célestes', dragon: 'dragons', elementaire: 'élémentaires', fee: 'fées', fielon: 'fiélons', geant: 'géants', humanoide: 'humanoïdes', monstruosite: 'monstruosités', 'mort-vivant': 'morts-vivants', plante: 'plantes', vase: 'vases' }

const majuscule = (s: string) => s[0].toUpperCase() + s.slice(1)

function cibles(c: Carte): string {
  if (c.cible === 'aucune') return c.zone === 'tous' ? 'Tous les ennemis' : 'Ennemis au contact'
  if (c.zone === 'voisins') return 'Trois ennemis voisins'
  if (c.cibles && c.cibles > 1) return `${c.cibles} ennemis${c.zone === 'rang' ? ' du même rang' : ''}`
  return ''
}

/** Texte de la carte, tiré de ses effets pour ne jamais les contredire. */
export function decrire(c: Carte): string {
  const phrases: string[] = []
  // L'effet, puis sa durée quand elle ne va pas de soi.
  const etats = (l: Effet[]) => {
    const noms = l.map((x) => (x.etat === 'ronge' && x.duree === 1 ? 'dégâts à la manche suivante' : PHRASES[x.etat]!)).reduce((a, b, i, t) => a + (i === t.length - 1 ? ' et ' : ', ') + b)
    if (l.some((x) => x.repete)) return `${noms} (sauvegarde à chaque tour)`
    const durees = l.filter((x) => x.etat !== 'aTerre' && x.etat !== 'ronge').map((x) => x.duree)
    return durees.includes(1) ? `${noms} (2 manches)` : durees.includes(0) && !c.repete && !c.maintien ? `${noms} (cette manche)` : noms
  }
  const qui = cibles(c)
  const debut = qui ? `${qui} : ` : ''
  if (c.attaque) phrases.push(`${c.portee === 'melee' ? 'Attaque de mêlée' : c.portee === 'souple' ? 'Attaque d’arme' : c.attaque.genre === 'arme' ? 'Tir' : 'Attaque de sort'}${c.attaque.nombre > 1 ? ` ×${Math.floor(c.attaque.nombre)}` : ''}${c.attaque.des ? `, ${TYPES[c.attaque.degats]}` : ''}${c.attaque.surTouche ? `, puis ${etats(c.attaque.surTouche)}` : ''}${c.attaque.enchaine ? ' ; blesse aussi un voisin' : ''}${c.attaque.draine ? ' ; vous en récupérez la moitié' : ''}`)
  if (c.sauvegarde) {
    const { carac, des, degats, moitie, effets } = c.sauvegarde
    const issue = [...(des ? [TYPES[degats]] : []), ...(effets ? [etats(effets)] : [])].join(' ; ')
    phrases.push(majuscule(`${debut}sauvegarde de ${CARACS[carac]} ou ${issue}${moitie ? ' (moitié si réussie)' : ''}`))
  }
  if (c.auto) phrases.push(`${majuscule(TYPES[c.auto.degats])} sans jet`)
  if (c.impose) phrases.push(majuscule(`${debut}${etats(c.impose)}, sans sauvegarde`))
  if (c.soin) phrases.push(c.soin.temporaire ? 'Vous gagnez des PV temporaires' : `${c.soin.tous ? 'Tous les héros' : 'Un héros'} récupère${c.soin.tous ? 'nt' : ''} ${c.soin.des >= 999 ? 'tous ses PV'.replace('ses', c.soin.tous ? 'leurs' : 'ses') : c.soin.des === 1 ? '1 PV' : 'des PV'}${c.soin.max ? ', et leur maximum augmente' : ''}`)
  if (c.effets?.[0].etat === 'enduit') {
    const { valeur = 0, degats, epreuve, suite } = c.effets[0]
    const issues = [...(valeur ? [`${Math.floor(valeur as number)} ${TYPES[degats!]}`] : []), ...(suite ? [etats(suite)] : [])].join(' ; ')
    phrases.push(`La prochaine touche d’arme inflige en plus : ${epreuve ? `sauvegarde de ${CARACS[epreuve.carac]} ou ` : ''}${issues}${epreuve?.moitie ? ' (moitié si réussie)' : ''}`)
  } else if (c.effets?.length) phrases.push(`${c.effetsTous ? 'Héros debout' : c.cible === 'soi' ? 'Vous' : 'Un héros'} : ${etats(c.effets)}${c.effets.some((x) => x.suite) ? `, puis ${c.effets.flatMap((x) => (x.suite ? [etats(x.suite)] : [])).join(', ')}` : ''}`)
  if (c.purge) phrases.push(c.purge.length > 1 ? 'Libère un héros de ses entraves et maux' : c.purge[0] === 'maudit' ? 'Un héros n’est plus maudit' : 'Un héros n’est plus empoisonné')
  if (c.reaction?.contresort) phrases.push('Quand un ennemi lance un sort, il réussit une sauvegarde de Constitution ou le sort échoue')
  if (c.reaction?.riposte && c.reaction.riposte !== 'arme' && c.reaction.riposte.carac) phrases.push(`Après un coup reçu, l’attaquant subit une sauvegarde de ${CARACS[c.reaction.riposte.carac]} : ${TYPES[c.reaction.riposte.degats]}, moitié si réussie`)
  if (c.special === 'pas-brumeux') phrases.push('Change de rang sans attaque d’opportunité')
  if (c.special === 'ranimer') phrases.push('Ramène à 1 PV un héros mort pendant ce combat')
  if (c.special === 'stabiliser') phrases.push('Un héros à 0 PV est stable')
  if (c.special === 'arret-temps') phrases.push('Vous regagnez action et action bonus, et piochez 3 cartes')
  if (c.seulement) phrases.push(`${majuscule(c.seulement.map((x) => TYPES_MONSTRES[x]).join(', '))} seulement`)
  if (c.sauf) phrases.push(`Sans effet sur : ${c.sauf.map((x) => TYPES_MONSTRES[x]).join(', ')}`)
  if (c.effetSoi) phrases.push(`Vous : ${etats(c.effetSoi)}`)
  if (c.seuil) phrases.push(`Sans effet au-dessus de ${c.seuil} PV`)
  if ([...(c.impose ?? []), ...(c.sauvegarde?.effets ?? [])].some((x) => x.etat === 'banni')) phrases.push('Revient s’il est le dernier')
  if (c.repete) phrases.push('Recommence à chaque manche')
  if (c.maintien) phrases.push('Se rejoue sans emplacement')
  return `${phrases.map((x) => (x.startsWith('Vous') ? x.replace('contre lui', 'contre vous') : x)).join('. ')}.`
}

/** Niveau de personnage où une classe à magie complète atteint ce niveau de sort. */
const niveauRequis = (sort: number) => Math.max(1, sort * 2 - 1)

export const CARTES_SORTS: Carte[] = COMBAT.map(([srd, nom, icone, ...morceaux]) => {
  const s = SORTS_SRD[srd]
  if (!s) throw new Error(`Sort absent du SRD : ${srd}`)
  const effets = Object.assign({}, ...morceaux) as Plus
  const carte = {
    id: `s-${srd.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, srd, nom, icone, type: s.temps as TypeCarte, niveau: niveauRequis(s.niveau), emplacement: s.niveau, copies: 1, cible: 'ennemi', texte: '',
    ...(s.concentration && { concentration: true }), ...(s.niveau === 0 && effets.sauvegarde || s.niveau === 0 && effets.attaque ? { croissance: true } : {}), ...effets,
  } as Carte
  return { ...carte, texte: decrire(carte) }
})

export type Sortie = 'combat' | 'simplifie' | 'long' | 'utilitaire'
const CARTE_DE = new Map([...CARTES_SORTS.map((c) => [c.srd!, c.id] as const), ...Object.entries(REPRIS)])
const SIMPLIFIES = new Set(CARTES_SORTS.filter((c) => c.simplifie).map((c) => c.srd))

/** Carte qui joue ce sort du SRD, s'il en a une. */
export const carteDuSort = (srd: string): string | undefined => CARTE_DE.get(srd)

/** Ce que devient chaque sort du SRD dans le jeu. */
export const destinee = (srd: string): Sortie =>
  CARTE_DE.has(srd) ? (SIMPLIFIES.has(srd) ? 'simplifie' : 'combat') : SORTS_SRD[srd].temps === 'long' ? 'long' : 'utilitaire'

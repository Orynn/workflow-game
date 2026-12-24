import { ARMES, LAMES } from './armes'
import { decrire } from './sorts'
import type { Attaque, Carac, Carte, Effet, Equipement, Etat, Fiche, Mods, TypeDegats } from './types'

/** Objets du SRD 5.2.1. Ce qui sert en combat devient une carte ou un effet permanent. */

export type Genre = 'potion' | 'materiel' | 'porte' | 'baguette' | 'armure' | 'invocation' | 'parchemin' | 'sans'
export const GENRES: Record<Genre, string> = {
  potion: 'Potions et huiles', materiel: 'Fioles, poisons et matériel', porte: 'Objets portés', baguette: 'Baguettes, bâtons et sceptres', armure: 'Armures, boucliers et munitions magiques',
  invocation: 'Objets qui appellent une créature', parchemin: 'Parchemins de sort', sans: 'Sans effet en combat',
}

/** Sort que lance un objet, avec son propre DD ou celui du porteur. */
interface SortObjet { sort: string; dd?: number; toucher?: number; copies?: number; /** Niveau de lancement, si ce n'est pas celui du sort. */ niveau?: number; change?: Partial<Carte> }
type CarteObjet = SortObjet | (Partial<Carte> & Pick<Carte, 'type' | 'icone'>)

export interface Objet {
  nom: string
  /** Noms dans le SRD : plusieurs quand des tailles d'un même objet font la même chose. */
  srd: string[]
  genre: Genre
  cartes?: CarteObjet[]
  /** Compte parmi les trois objets harmonisés. */
  harmonie?: boolean
  /** Une utilisation, puis l'objet quitte la fiche. */
  consommable?: boolean
  /** Sort d'un parchemin, sous son nom du SRD. */
  sortSrd?: string
  simplifie?: boolean
  /** Sert en combat dans le SRD, mais pas dans le jeu : pourquoi. */
  laisse?: string
  /** Bonus de CA et de caractéristiques, à compter dans la fiche. */
  ca?: number
  gain?: Partial<Mods>
  /** Modificateur au moins égal à cette valeur. */
  caracs?: Partial<Mods>
  sauvegardes?: number
  /** Bonus aux attaques de sort, puis au DD. */
  sort?: number
  dd?: number
  /** Bonus aux tirs. */
  tir?: { toucher?: number; degats: number }
  resistances?: TypeDegats[]
  immunise?: TypeDegats[]
  insensible?: Etat[]
  /** Règle propre à l'objet, appliquée par le moteur. */
  note?: string
}

const d = (n: number, faces: number) => (n * (faces + 1)) / 2
const e = (etat: Etat, duree: number | null = null, plus: Partial<Effet> = {}): Effet => ({ etat, duree, ...plus })
const cle = (srd: string) => srd.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const OBJETS: Record<string, Objet> = {}
const ajouter = (genre: Genre, srd: string | string[], nom: string, plus: Partial<Objet> = {}) => {
  const noms = [srd].flat()
  OBJETS[cle(noms[0]).replace(/^(\d)/, 'n$1')] = { nom, srd: noms, genre, ...plus }
}
const H = { harmonie: true } as const
const U = { consommable: true } as const
const S = { simplifie: true } as const

// ---------- Formes de cartes ----------

const sort = (nom: string, plus: Omit<SortObjet, 'sort'> = {}): SortObjet => ({ sort: nom, ...plus })
const soi = (icone: string, effets: Effet[], plus: Partial<Carte> = {}): CarteObjet => ({ type: 'bonus', icone, cible: 'soi', effets, ...plus })
/** Sauvegarde ou effets et dégâts. */
const ou = (icone: string, carac: Carac, dd: number | undefined, effets: Effet[], plus: Partial<Carte> = {}, des = 0, degats: TypeDegats = 'force', moitie = false): CarteObjet =>
  ({ type: 'action', icone, cible: 'ennemi', portee: 'distance', ...(dd && { dd }), sauvegarde: { carac, des, degats, moitie, ...(effets.length && { effets }) }, ...plus })
/** L'arme est enduite : sa prochaine touche fait plus. */
const enduire = (icone: string, valeur: number, degats: TypeDegats, epreuve?: Effet['epreuve'], suite?: Effet[], plus: Partial<Carte> = {}): CarteObjet =>
  soi(icone, [e('enduit', null, { valeur, degats, ...(epreuve && { epreuve }), ...(suite?.length && { suite }) })], plus)
/** Créature qui attaque au début de chaque manche, jusqu'à la fin du combat. */
const allie = (icone: string, nombre: number, des: number, toucher: number, degats: TypeDegats = 'arme', surTouche?: Effet[]): CarteObjet =>
  ({ type: 'action', icone, cible: 'ennemi', portee: 'distance', repete: true, appel: true, toucher, attaque: { nombre, des, mod: false, genre: 'sort', degats, ...(surTouche && { surTouche }) } as Attaque })

const ELEMENTS: [string, string, TypeDegats, string][] = [
  ['Acid', 'à l’acide', 'acide', 'de l’acide'], ['Cold', 'au froid', 'froid', 'du froid'], ['Fire', 'au feu', 'feu', 'du feu'], ['Force', 'à la force', 'force', 'de la force'], ['Lightning', 'à la foudre', 'foudre', 'de la foudre'],
  ['Necrotic', 'aux dégâts nécrotiques', 'necrotique', 'nécrotique'], ['Poison', 'au poison', 'poison', 'du poison'], ['Psychic', 'aux dégâts psychiques', 'psychique', 'psychique'], ['Radiant', 'aux dégâts radiants', 'radiant', 'radiante'], ['Thunder', 'au tonnerre', 'tonnerre', 'du tonnerre'],
]
export const TOUS_DEGATS: TypeDegats[] = ['arme', ...ELEMENTS.map((x) => x[2])]

// ---------- Potions et huiles ----------

const potion = (srd: string, nom: string, cartes: CarteObjet[], plus: Partial<Objet> = {}) => ajouter('potion', srd, nom, { ...U, cartes, ...plus })
const soigne = (des: number): CarteObjet => ({ type: 'bonus', icone: 'health-potion', cible: 'allie', soin: { des, plus: 'rien' } })
potion('Potion of Healing', 'Potion de soins', [soigne(d(2, 4) + 2)])
potion('Potion of Greater Healing', 'Potion de soins supérieurs', [soigne(d(4, 4) + 4)])
potion('Potion of Superior Healing', 'Potion de soins excellents', [soigne(d(8, 4) + 8)])
potion('Potion of Supreme Healing', 'Potion de soins suprêmes', [soigne(d(10, 4) + 20)])
for (const [srd, nom, type] of ELEMENTS) potion(`Potion of ${srd} Resistance`, `Potion de résistance ${nom}`, [{ nom: `Résistance ${nom}`, type: 'bonus', icone: 'standing-potion', cible: 'soi', resiste: [type], texte: 'Moitié des dégâts de ce type jusqu’à la fin du combat.' }])
for (const [srd, nom, mod] of [['Hill', 'des collines', 5], ['Stone', 'de pierre', 6], ['Frost', 'du givre', 6], ['Fire', 'du feu', 7], ['Cloud', 'des nuages', 8], ['Storm', 'des tempêtes', 9]] as [string, string, number][]) {
  potion(`Potion of ${srd} Giant Strength`, `Potion de force de géant ${nom}`, [{ type: 'bonus', icone: 'strong', cible: 'soi', force: mod, texte: `Force d’au moins +${mod} jusqu’à la fin du combat.` }])
  ajouter('porte', `Belt of ${srd} Giant Strength`, `Ceinture de force de géant ${nom}`, { ...H, caracs: { for: mod } })
}
potion('Potion of Animal Friendship', 'Potion d’amitié avec les animaux', [sort('Animal Friendship', { dd: 13, niveau: 3 })])
potion('Potion of Flying', 'Potion de vol', [soi('feathered-wing', [e('vol')])])
potion('Potion of Gaseous Form', 'Potion de forme gazeuse', [soi('gas-mask', [e('resistance'), e('vol')])], S)
potion('Potion of Growth', 'Potion d’agrandissement', [soi('strong', [e('arme', null, { valeur: d(1, 4), degats: 'arme' })])])
potion('Potion of Heroism', 'Potion d’héroïsme', [soi('magic-potion', [e('beni')], { soin: { des: 10, plus: 'rien', temporaire: true } })])
potion('Potion of Invisibility', 'Potion d’invisibilité', [soi('invisible', [e('invisible', null, { fragile: true })])])
potion('Potion of Invulnerability', 'Potion d’invulnérabilité', [{ type: 'bonus', icone: 'shield-reflect', cible: 'soi', resiste: TOUS_DEGATS, texte: 'Moitié de tous les dégâts jusqu’à la fin du combat.' }])
potion('Potion of Speed', 'Potion de vitesse', [soi('sprint', [e('hate')])])
potion('Potion of Vitality', 'Potion de vitalité', [{ type: 'bonus', icone: 'heart-bottle', cible: 'allie', purge: ['empoisonne'] }])
potion('Potion of Poison', 'Potion de poison', [], { laisse: 'Un piège : personne ne la boit exprès.' })
potion('Potion of Diminution', 'Potion de rapetissement', [], { laisse: 'Rétrécir réduit les dégâts : la carte ne servirait pas.' })
potion('Elixir of Health', 'Élixir de santé', [{ type: 'bonus', icone: 'heart-bottle', cible: 'allie', purge: ['empoisonne', 'aveugle', 'paralyse'] }])
potion('Oil of Sharpness', 'Huile d’affûtage', [soi('oily-spiral', [e('armeMagique', null, { valeur: 3 })])], S)
potion('Oil of Slipperiness', 'Huile glissante', [soi('oil-can', [e('libre')])])
potion('Oil of Etherealness', 'Huile éthérée', [], { laisse: 'Elle fait quitter le combat.' })
potion('Philter of Love', 'Philtre d’amour', [], { laisse: 'Il charme celui qui le boit.' })
ajouter('potion', 'Restorative Ointment', 'Onguent restaurateur', { ...U, cartes: [{ type: 'action', icone: 'round-potion', cible: 'allie', soin: { des: d(2, 8) + 2, plus: 'rien' }, purge: ['empoisonne'] }] })

// ---------- Fioles, poisons et matériel ----------

const materiel = (srd: string, nom: string, cartes: CarteObjet[], plus: Partial<Objet> = {}) => ajouter('materiel', srd, nom, { ...U, cartes, ...plus })
/** Lancer d'une fiole : DD de Dextérité du porteur. */
const fiole = (icone: string, des: number, degats: TypeDegats, effets: Effet[] = [], plus: Partial<Carte> = {}) => ou(icone, 'dex', undefined, effets, { carac: 'dex', ...plus }, des, degats)
materiel('Acid', 'Acide', [fiole('round-bottom-flask', d(2, 6), 'acide')])
materiel('Alchemist\'s Fire', 'Feu grégeois', [fiole('fire-bottle', d(1, 4), 'feu', [e('ronge', null, { valeur: d(1, 4), degats: 'feu' })])])
materiel('Holy Water', 'Eau bénite', [fiole('holy-water', d(2, 8), 'radiant', [], { seulement: ['fielon', 'mort-vivant'] })])
materiel('Net', 'Filet', [fiole('fishing-net', 0, 'force', [e('entrave', null, { repete: 'for' })])], S)
materiel('Oil', 'Huile', [fiole('oil-drum', d(1, 4), 'feu', [e('ronge', 1, { valeur: 5, degats: 'feu' })])], S)
materiel('Ball Bearings', 'Billes', [ou('metal-disc', 'dex', 10, [e('aTerre', 0)], { zone: 'voisins' })], S)
materiel('Caltrops', 'Chausse-trappes', [ou('caltrops', 'dex', 15, [e('tenu', 1)], {}, 1, 'arme')], S)
materiel('Hunting Trap', 'Piège de chasse', [ou('wolf-trap', 'dex', 13, [e('entrave', null, { repete: 'for' })], {}, d(1, 4), 'arme')], S)
materiel('Chain', 'Chaîne', [], { laisse: 'Il faut d’abord immobiliser la cible, et le test prend une action.' })
materiel('Manacles', 'Menottes', [], { laisse: 'Il faut d’abord immobiliser la cible, et le test prend une action.' })
materiel('Antitoxin', 'Antidote', [soi('potion-ball', [e('antidote')], { purge: ['empoisonne'] })])
materiel('Healer\'s Kit', 'Trousse de soins', [{ type: 'action', icone: 'first-aid-kit', cible: 'allie', special: 'stabiliser' }], { consommable: false })
materiel('Torch', 'Torche', [{ type: 'action', icone: 'torch', cible: 'ennemi', portee: 'melee', carac: 'for', unique: false, attaque: { nombre: 1, des: 1, mod: false, genre: 'arme', degats: 'feu' } }], { consommable: false })
const poison = (srd: string, nom: string, dd: number, des: number, moitie: boolean, suite: Effet[] = [], plus: Partial<Objet> = {}) =>
  materiel(srd, nom, [enduire('poison-bottle', des, 'poison', { carac: 'con', dd, moitie }, suite)], plus)
materiel('Basic Poison', 'Poison ordinaire', [enduire('poison-bottle', d(1, 4), 'poison')])
poison('Assassin\'s Blood', 'Sang d’assassin', 10, d(1, 12), true, [e('empoisonne')], S)
poison('Burnt Othur Fumes', 'Vapeurs d’othur', 13, d(3, 6), false, [e('ronge', 1, { valeur: d(1, 6), degats: 'poison' })], S)
poison('Crawler Mucus (Contact)', 'Mucus de rampant', 13, 0, false, [e('paralyse', null, { repete: 'con', comme: 'empoisonne' })])
poison('Essence of Ether', 'Essence d’éther', 15, 0, false, [e('endormi', null, { comme: 'empoisonne' })], S)
poison('Malice', 'Malice', 15, 0, false, [e('empoisonne'), e('aveugle', null, { comme: 'empoisonne' })], S)
poison('Oil of Taggit', 'Huile de taggit', 13, 0, false, [e('endormi', null, { comme: 'empoisonne' })], S)
poison('Pale Tincture', 'Teinture pâle', 16, d(1, 6), false, [e('empoisonne')], S)
poison('Purple Worm Poison', 'Poison de ver pourpre', 21, d(10, 6), true)
poison('Serpent Venom', 'Venin de serpent', 11, d(3, 6), true)
poison('Torpor', 'Torpeur', 15, 0, false, [e('empoisonne'), e('tenu', null, { comme: 'empoisonne' })], S)
poison('Truth Serum', 'Sérum de vérité', 11, 0, false, [e('empoisonne')], S)
poison('Wyvern Poison', 'Poison de vouivre', 14, d(7, 6), true)
materiel('Midnight Tears', 'Larmes de minuit', [], { laisse: 'Le poison n’agit qu’à minuit.' })
ajouter('materiel', 'Bead of Force', 'Perle de force', { ...U, cartes: [ou('concentration-orb', 'dex', 15, [e('banni', 1)], {}, d(5, 4), 'force')], ...S })
ajouter('materiel', 'Dust of Disappearance', 'Poussière de disparition', { ...U, cartes: [{ type: 'action', icone: 'dust-cloud', cible: 'aucune', effetsTous: true, effets: [e('invisible', null, { fragile: true })] }] })
ajouter('materiel', 'Dust of Sneezing and Choking', 'Poussière à éternuer', { ...U, cartes: [ou('powder', 'con', 15, [e('interdit', null, { repete: 'con' })], { cible: 'aucune', portee: undefined, zone: 'tous', sauf: ['artificiel', 'elementaire', 'vase', 'plante', 'mort-vivant'], texte: 'Tous les ennemis qui respirent : sauvegarde de Constitution ou privés de leur tour (sauvegarde à chaque tour).' })], ...S })
ajouter('materiel', 'Dust of Dryness', 'Poussière de sécheresse', { ...U, cartes: [ou('pollen-dust', 'con', 13, [], { seulement: ['elementaire'] }, d(10, 6), 'necrotique', true)], ...S })
ajouter('materiel', 'Feather Token, Whip', 'Plume magique : fouet', { ...U, cartes: [allie('whip', 1, d(1, 6) + 5, 9, 'force')] })
ajouter('materiel', 'Necklace of Fireballs', 'Collier de boules de feu', { cartes: [sort('Fireball', { dd: 15, copies: 3 })], ...S })

// ---------- Objets portés ----------

const porte = (srd: string | string[], nom: string, plus: Partial<Objet>) => ajouter('porte', srd, nom, plus)
for (const [srd, nom, type] of ELEMENTS) porte(`Ring of ${srd} Resistance`, `Anneau de résistance ${nom}`, { resistances: [type] })
porte('Amulet of Health', 'Amulette de santé', { ...H, caracs: { con: 4 }, note: 'Les PV en plus sont à compter dans la fiche.' })
porte('Gauntlets of Ogre Power', 'Gantelets de force d’ogre', { ...H, caracs: { for: 4 } })
porte('Headband of Intellect', 'Bandeau d’intelligence', { ...H, caracs: { int: 4 } })
porte('Belt of Dwarvenkind', 'Ceinture des nains', { ...H, gain: { con: 1 }, resistances: ['poison'], note: 'Avantage contre l’empoisonnement.' })
porte('Boots of Levitation', 'Bottes de lévitation', { ...H, cartes: [soi('boots', [e('vol')], { type: 'action', concentration: true })] })
porte('Boots of Speed', 'Bottes de vitesse', { ...H, cartes: [{ type: 'bonus', icone: 'running-shoe', cible: 'soi', special: 'pas-brumeux', effets: [e('esquive', 0)], copies: 2 }], ...S })
porte('Boots of the Winterlands', 'Bottes des terres d’hiver', { ...H, resistances: ['froid'] })
porte('Bracers of Archery', 'Bracelets d’archer', { ...H, tir: { degats: 2 } })
porte('Bracers of Defense', 'Bracelets de défense', { ...H, ca: 2, note: 'Dans les règles, seulement sans armure ni bouclier.' })
porte('Brooch of Shielding', 'Broche de protection', { ...H, resistances: ['force'] })
porte('Broom of Flying', 'Balai volant', { ...H, cartes: [soi('magic-broom', [e('vol')], { type: 'action' })] })
porte(['Carpet of Flying, 3 ft. × 5 ft.', 'Carpet of Flying, 4 ft. × 6 ft.', 'Carpet of Flying, 5 ft. × 7 ft.', 'Carpet of Flying, 6 ft. × 9 ft.'], 'Tapis volant', { cartes: [soi('rolled-cloth', [e('vol')], { type: 'action' })] })
porte('Cape of the Mountebank', 'Cape du saltimbanque', { cartes: [sort('Dimension Door')] })
porte('Circlet of Blasting', 'Diadème d’assaut', { cartes: [sort('Scorching Ray', { toucher: 5 })] })
porte('Cloak of Arachnida', 'Cape d’arachnide', { ...H, resistances: ['poison'], cartes: [sort('Web', { dd: 13 })] })
porte('Cloak of Displacement', 'Cape de déplacement', { ...H, note: 'Désavantage aux attaques subies, jusqu’à la première blessure de la manche.' })
porte('Cloak of Invisibility', 'Cape d’invisibilité', { ...H, cartes: [soi('cloak', [e('invisible')], { type: 'action' })] })
porte('Cloak of Protection', 'Cape de protection', { ...H, ca: 1, sauvegardes: 1 })
porte('Cloak of the Bat', 'Cape de chauve-souris', { ...H, cartes: [soi('vampire-cape', [e('vol')], { type: 'action' })], ...S })
porte('Cube of Force', 'Cube de force', { ...H, cartes: [sort('Shield', { copies: 2 }), sort('Resilient Sphere', { dd: 17 }), sort('Wall of Force', { dd: 17 }), sort('Mage Armor')], ...S })
porte('Eyes of Charming', 'Yeux de charme', { ...H, cartes: [sort('Charm Person', { dd: 13, copies: 2 })] })
porte('Eversmoking Bottle', 'Bouteille fumigène', { cartes: [{ type: 'action', icone: 'smoke-bomb', cible: 'aucune', effetsTous: true, effets: [e('esquive', 1)] }], ...S })
porte('Gem of Brightness', 'Gemme de luminosité', { cartes: [ou('fire-gem', 'con', 15, [e('aveugle', null, { repete: 'con' })], { copies: 2 }), ou('sunbeams', 'con', 15, [e('aveugle', null, { repete: 'con' })], { zone: 'rang' })] })
porte('Gem of Seeing', 'Gemme de vision', { ...H, note: 'Aucun désavantage contre une cible invisible, ni à cause d’un aveuglement.' })
porte('Gloves of Missile Snaring', 'Gants piégeurs de projectiles', { ...H, cartes: [{ type: 'reaction', icone: 'gloves', cible: 'aucune', unique: false, copies: 2, reaction: { pour: 'soi', reduction: d(1, 10), plus: 'dex', contre: 'distance' }, texte: 'Réduit les dégâts d’un tir reçu.' }] })
porte('Helm of Brilliance', 'Heaume de brillance', { ...H, resistances: ['feu'], cartes: [sort('Fireball', { dd: 18 }), sort('Prismatic Spray', { dd: 18 }), sort('Wall of Fire', { dd: 18 }), soi('flaming-sheet', [e('arme', null, { valeur: d(1, 6), degats: 'feu' })], { type: 'action' })], ...S })
porte('Helm of Telepathy', 'Heaume de télépathie', { ...H, cartes: [sort('Suggestion', { dd: 13 })] })
porte('Helm of Teleportation', 'Heaume de téléportation', { ...H, laisse: 'La téléportation à longue distance fait quitter le combat.' })
porte('Horn of Blasting', 'Cor de destruction', { cartes: [ou('hunting-horn', 'con', 15, [], { zone: 'rang' }, d(5, 8), 'tonnerre', true)], ...S })
porte('Ioun Stone, Absorption', 'Pierre ioun d’absorption', { ...H, cartes: [{ type: 'reaction', icone: 'floating-crystal', cible: 'aucune', unique: false, copies: 2, reaction: { pour: 'soi', contresort: 4 }, texte: 'Annule un sort de niveau 4 ou moins qui ne vise que vous.' }] })
porte('Ioun Stone, Greater Absorption', 'Pierre ioun d’absorption supérieure', { ...H, cartes: [{ type: 'reaction', icone: 'floating-crystal', cible: 'aucune', unique: false, copies: 2, reaction: { pour: 'soi', contresort: 8 }, texte: 'Annule un sort de niveau 8 ou moins qui ne vise que vous.' }] })
for (const [srd, nom, c] of [['Agility', 'd’agilité', 'dex'], ['Fortitude', 'de robustesse', 'con'], ['Insight', 'de perspicacité', 'sag'], ['Intellect', 'd’intellect', 'int'], ['Leadership', 'd’autorité', 'cha'], ['Strength', 'de force', 'for']] as [string, string, Carac][]) porte(`Ioun Stone, ${srd}`, `Pierre ioun ${nom}`, { ...H, gain: { [c]: 1 } })
porte('Ioun Stone, Awareness', 'Pierre ioun de vigilance', { ...H, note: 'Une carte de plus à la première manche.' })
porte('Ioun Stone, Mastery', 'Pierre ioun de maîtrise', { ...H, note: 'Bonus de maîtrise +1.' })
porte('Ioun Stone, Protection', 'Pierre ioun de protection', { ...H, ca: 1 })
porte('Ioun Stone, Reserve', 'Pierre ioun de réserve', { ...H, cartes: [{ type: 'libre', icone: 'crystal-growth', cible: 'soi', special: 'recharge', plafond: 4, texte: 'Rend un emplacement dépensé, de niveau 4 au plus, et pioche une carte.' }], ...S })
porte('Iron Bands of Binding', 'Bandes de fer', { cartes: [{ type: 'action', icone: 'linked-rings', cible: 'ennemi', portee: 'distance', carac: 'dex', attaque: { nombre: 1, des: 0, mod: false, genre: 'sort', degats: 'force', surTouche: [e('entrave')] } }] })
porte('Iron Flask', 'Flasque de fer', { cartes: [ou('bottled-shadow', 'sag', 17, [e('banni')], { seulement: ['aberration', 'celeste', 'elementaire', 'fee', 'fielon'] })], ...S })
porte('Mantle of Spell Resistance', 'Mante de résistance aux sorts', { ...H, note: 'Avantage aux sauvegardes contre les sorts.' })
porte('Mirror of Life Trapping', 'Miroir d’emprisonnement', { laisse: 'Il pèse 25 kg et s’accroche à un mur.' })
porte('Mysterious Deck', 'Cartes merveilleuses', { laisse: 'Leurs effets changent toute l’aventure, pas un combat.' })
porte('Deck of Illusions', 'Cartes d’illusions', { cartes: [soi('card-random', [e('mirage', null, { valeur: 3 })], { type: 'action' })], ...S })
porte('Necklace of Adaptation', 'Collier d’adaptation', { ...H, note: 'Avantage contre l’empoisonnement.' })
porte('Necklace of Prayer Beads', 'Collier de prière', { ...H, cartes: [sort('Bless'), sort('Cure Wounds', { niveau: 2, copies: 2 }), sort('Shining Smite')].map((c) => ({ ...c, change: { type: 'bonus' } })), ...S })
porte('Dragon Orb', 'Orbe des dragons', { ...H, cartes: [sort('Cure Wounds', { niveau: 9 }), sort('Death Ward')], ...S })
porte('Pearl of Power', 'Perle de pouvoir', { ...H, cartes: [{ type: 'action', icone: 'oyster-pearl', cible: 'soi', special: 'recharge', plafond: 3, texte: 'Rend un emplacement dépensé, de niveau 3 au plus, et pioche une carte.' }] })
porte('Periapt of Health', 'Pendentif de santé', { ...H, cartes: [{ type: 'action', icone: 'heart-necklace', cible: 'soi', soin: { des: d(2, 4) + 2, plus: 'rien' } }], note: 'Avantage contre l’empoisonnement.' })
porte('Periapt of Proof against Poison', 'Pendentif contre le poison', { ...H, immunise: ['poison'], insensible: ['empoisonne'] })
porte('Periapt of Wound Closure', 'Pendentif cicatrisant', { ...H, note: 'À 0 PV, tirer 9 ou moins compte comme un succès.' })
porte('Pipes of Haunting', 'Flûte envoûtée', { cartes: [ou('pan-flute', 'sag', 15, [e('effraye', null, { repete: 'sag' })], { zone: 'tous', cibles: 4, copies: 2 })] })
porte('Ring of Animal Influence', 'Anneau d’influence animale', { cartes: [sort('Animal Friendship', { dd: 13 }), sort('Fear', { dd: 13, change: { seulement: ['bete'] } })] })
porte('Ring of Elemental Command (Air)', 'Anneau de maîtrise de l’air', { ...H, resistances: ['foudre'], cartes: [sort('Chain Lightning', { dd: 18 }), sort('Gust of Wind', { dd: 18 }), soi('feathered-wing', [e('vol')], { type: 'action' })], note: 'Avantage contre les élémentaires, et désavantage pour eux.' })
porte('Ring of Elemental Command (Earth)', 'Anneau de maîtrise de la terre', { ...H, resistances: ['acide'], cartes: [sort('Earthquake', { dd: 18 }), sort('Stoneskin'), sort('Wall of Stone', { dd: 18 })], note: 'Avantage contre les élémentaires, et désavantage pour eux.' })
porte('Ring of Elemental Command (Fire)', 'Anneau de maîtrise du feu', { ...H, immunise: ['feu'], cartes: [sort('Burning Hands', { dd: 18 }), sort('Fireball', { dd: 18 }), sort('Fire Storm', { dd: 18 }), sort('Wall of Fire', { dd: 18 })], note: 'Avantage contre les élémentaires, et désavantage pour eux.' })
porte('Ring of Elemental Command (Water)', 'Anneau de maîtrise de l’eau', { ...H, cartes: [sort('Ice Storm', { dd: 18, copies: 2 }), sort('Wall of Ice', { dd: 18 })], note: 'Avantage contre les élémentaires, et désavantage pour eux.' })
porte('Ring of Evasion', 'Anneau d’évasion', { ...H, note: 'Trois fois par combat, une sauvegarde de Dextérité ratée réussit.' })
porte('Ring of Free Action', 'Anneau de liberté de mouvement', { ...H, insensible: ['paralyse', 'entrave'] })
porte('Ring of Invisibility', 'Anneau d’invisibilité', { ...H, cartes: [soi('invisible', [e('invisible', null, { fragile: true })], { type: 'action', copies: 2 })] })
porte('Ring of Protection', 'Anneau de protection', { ...H, ca: 1, sauvegardes: 1 })
porte('Ring of Shooting Stars', 'Anneau d’étoiles filantes', { ...H, cartes: [sort('Faerie Fire'), ou('star-swirl', 'dex', 15, [], { zone: 'voisins', copies: 2 }, d(5, 4), 'radiant', true), ou('lightning-storm', 'dex', 15, [], { zone: 'tous', cibles: 4 }, d(2, 4), 'foudre', true)] })
porte('Ring of Spell Storing', 'Anneau de stockage de sorts', { ...H, cartes: [{ type: 'libre', icone: 'power-ring', cible: 'soi', special: 'recharge', plafond: 5, texte: 'Rend un emplacement dépensé, de niveau 5 au plus, et pioche une carte.' }], ...S })
porte('Ring of Spell Turning', 'Anneau de renvoi de sorts', { ...H, note: 'Avantage aux sauvegardes contre les sorts.', ...S })
porte('Ring of Telekinesis', 'Anneau de télékinésie', { ...H, cartes: [sort('Telekinesis')] })
porte('Ring of the Ram', 'Anneau du bélier', { ...H, cartes: [{ type: 'action', icone: 'ram', cible: 'ennemi', portee: 'distance', toucher: 7, copies: 2, attaque: { nombre: 1, des: d(3, 10), mod: false, genre: 'sort', degats: 'force', surTouche: [e('tenu', 0)] } }], ...S })
porte('Ring of Three Wishes', 'Anneau des trois souhaits', { cartes: [sort('Wish')] })
porte('Ring of Warmth', 'Anneau de chaleur', { ...H, resistances: ['froid'], ...S })
porte('Robe of Scintillating Colors', 'Robe chatoyante', { ...H, cartes: [ou('robe', 'sag', 15, [e('etourdi', 1)], { cible: 'aucune', portee: undefined, zone: 'tous', effetSoi: [e('esquive', 1)], copies: 2 })] })
porte('Robe of Eyes', 'Robe aux yeux', { ...H, note: 'Aucun désavantage contre une cible invisible, ni à cause d’un aveuglement.' })
porte('Robe of Stars', 'Robe étoilée', { ...H, sauvegardes: 1, cartes: [sort('Magic Missile', { niveau: 5, copies: 3 })], ...S })
porte('Robe of the Archmagi', 'Robe de l’archimage', { ...H, sort: 2, dd: 2, note: 'Avantage aux sauvegardes contre les sorts. CA de 15 plus la Dextérité sans armure, à compter dans la fiche.' })
porte('Rope of Entanglement', 'Corde d’enchevêtrement', { cartes: [ou('rope-coil', 'dex', 15, [e('entrave', null, { repete: 'dex' })])] })
porte('Scarab of Protection', 'Scarabée de protection', { ...H, ca: 1, note: 'Avantage aux sauvegardes contre les sorts.', ...S })
porte('Stone of Good Luck', 'Pierre porte-bonheur', { ...H, sauvegardes: 1 })
porte('Talisman of Pure Good', 'Talisman du bien pur', { ...H, sort: 2, cartes: [ou('holy-symbol', 'dex', 20, [], { sauf: ['celeste'] }, d(8, 6), 'radiant')], ...S })
porte('Talisman of Ultimate Evil', 'Talisman du mal absolu', { ...H, sort: 2, cartes: [ou('evil-book', 'dex', 20, [], { sauf: ['fielon', 'mort-vivant'] }, d(8, 6), 'necrotique')], ...S })
porte('Talisman of the Sphere', 'Talisman de la sphère', { ...H, laisse: 'Il ne sert qu’à diriger une sphère d’annihilation.' })
porte('Sphere of Annihilation', 'Sphère d’annihilation', { laisse: 'Elle détruit tout ce qu’elle touche, sans sauvegarde ni combat.' })
porte('Wind Fan', 'Éventail', { cartes: [sort('Gust of Wind', { dd: 13 })] })
porte('Winged Boots', 'Bottes ailées', { ...H, cartes: [soi('boots', [e('vol')], { type: 'action' })] })
porte('Wings of Flying', 'Ailes de vol', { ...H, cartes: [soi('wing-cloak', [e('vol')], { type: 'action' })] })
porte('Dimensional Shackles', 'Entraves dimensionnelles', { cartes: [{ type: 'action', icone: 'manacles', cible: 'ennemi', portee: 'distance', impose: [e('entrave')], siHorsJeu: true, texte: 'Entrave un ennemi qui ne peut déjà plus agir, jusqu’à la fin du combat.' }], ...S })
porte('Candle of Invocation', 'Bougie d’invocation', { ...H, cartes: [{ type: 'action', icone: 'candle-flame', cible: 'aucune', effetsTous: true, effets: [e('beni')] }], ...S })
porte('Instant Fortress', 'Forteresse instantanée', { ...H, laisse: 'S’enfermer dans une tour met fin au combat.' })
porte('Hat of Many Spells', 'Chapeau aux mille sorts', { ...H, cartes: [{ type: 'libre', icone: 'pointy-hat', cible: 'soi', special: 'recharge', plafond: 3, texte: 'Rend un emplacement dépensé, de niveau 3 au plus, et pioche une carte.' }], ...S })
porte('Bag of Beans', 'Sac de haricots', { cartes: [ou('beanstalk', 'dex', 15, [], { zone: 'rang' }, d(5, 4), 'force', true)], ...S })
porte('Bag of Devouring', 'Sac dévoreur', { laisse: 'Un piège pour celui qui l’ouvre.' })
porte('Decanter of Endless Water', 'Carafe intarissable', { cartes: [ou('water-splash', 'for', 13, [e('aTerre', 0)], { copies: 2 }, d(1, 4), 'contondant')] })

// ---------- Baguettes, bâtons et sceptres ----------

const baguette = (srd: string, nom: string, plus: Partial<Objet>) => ajouter('baguette', srd, nom, plus)
for (const n of [1, 2, 3]) baguette(`+${n} Wand of the War Mage`, `Baguette du mage de guerre +${n}`, { ...H, sort: n })
baguette('Wand of Binding', 'Baguette d’entraves', { ...H, cartes: [sort('Hold Monster', { dd: 17 }), sort('Hold Person', { dd: 17 })] })
baguette('Wand of Fear', 'Baguette de terreur', { ...H, cartes: [sort('Command', { dd: 15 }), sort('Fear', { dd: 15, copies: 2 })] })
baguette('Wand of Fireballs', 'Baguette de boules de feu', { ...H, cartes: [sort('Fireball', { dd: 15, copies: 2 }), sort('Fireball', { dd: 15, niveau: 5 })] })
baguette('Wand of Lightning Bolts', 'Baguette d’éclairs', { ...H, cartes: [sort('Lightning Bolt', { dd: 15, copies: 2 }), sort('Lightning Bolt', { dd: 15, niveau: 5 })] })
baguette('Wand of Magic Missiles', 'Baguette de projectiles magiques', { cartes: [sort('Magic Missile', { copies: 2 }), sort('Magic Missile', { niveau: 3 })] })
baguette('Wand of Paralysis', 'Baguette de paralysie', { ...H, cartes: [ou('crystal-wand', 'con', 15, [e('paralyse', null, { repete: 'con' })], { copies: 3 })] })
baguette('Wand of Polymorph', 'Baguette de métamorphose', { ...H, cartes: [sort('Polymorph', { dd: 15, copies: 2 })] })
baguette('Wand of Web', 'Baguette de toile d’araignée', { ...H, cartes: [sort('Web', { dd: 13, copies: 2 })] })
baguette('Wand of Wonder', 'Baguette merveilleuse', { ...H, cartes: [sort('Fireball', { dd: 15 }), sort('Lightning Bolt', { dd: 15 }), sort('Stinking Cloud', { dd: 15 }), sort('Slow', { dd: 15 })], ...S })
baguette('Rod of Absorption', 'Sceptre d’absorption', { ...H, cartes: [{ type: 'reaction', icone: 'winged-scepter', cible: 'aucune', unique: false, copies: 2, reaction: { pour: 'soi', contresort: 9 }, texte: 'Annule un sort de niveau 9 ou moins qui ne vise que vous.' }], ...S })
baguette('Rod of Alertness', 'Sceptre de vigilance', { ...H, note: 'Une carte de plus à la première manche.', cartes: [{ type: 'action', icone: 'winged-scepter', cible: 'aucune', effetsTous: true, effets: [e('foi'), e('beni')] }], ...S })
baguette('Rod of Resurrection', 'Sceptre de résurrection', { ...H, cartes: [sort('Heal'), { type: 'action', icone: 'winged-scepter', cible: 'allie', special: 'ranimer', texte: 'Ramène un héros mort pendant ce combat, à 1 PV.' }] })
baguette('Rod of Rulership', 'Sceptre de souveraineté', { ...H, cartes: [ou('bird-scepter', 'sag', 15, [e('fascine')], { cible: 'aucune', portee: undefined, zone: 'tous' })] })
baguette('Rod of Security', 'Sceptre de sécurité', { laisse: 'Il emmène tout le groupe hors du combat.' })
baguette('Staff of Charming', 'Bâton de charme', { ...H, cartes: [sort('Charm Person', { copies: 2 }), sort('Command', { copies: 2 })], ...S })
baguette('Staff of Fire', 'Bâton de feu', { ...H, resistances: ['feu'], cartes: [sort('Burning Hands', { copies: 2 }), sort('Fireball', { copies: 2 }), sort('Wall of Fire')] })
baguette('Staff of Frost', 'Bâton de givre', { ...H, resistances: ['froid'], cartes: [sort('Cone of Cold'), sort('Fog Cloud'), sort('Ice Storm'), sort('Wall of Ice')] })
baguette('Staff of Healing', 'Bâton de guérison', { ...H, cartes: [sort('Cure Wounds', { niveau: 4 }), sort('Cure Wounds'), sort('Lesser Restoration'), sort('Mass Cure Wounds')] })
baguette('Staff of Power', 'Bâton de puissance', { ...H, ca: 2, sauvegardes: 2, sort: 2, cartes: [sort('Cone of Cold'), sort('Fireball', { niveau: 5 }), sort('Lightning Bolt', { niveau: 5 }), sort('Hold Monster'), sort('Magic Missile', { copies: 2 }), sort('Ray of Enfeeblement'), sort('Wall of Force')], ...S })
baguette('Staff of Swarming Insects', 'Bâton d’essaim d’insectes', { ...H, cartes: [sort('Giant Insect'), sort('Insect Plague'), { type: 'action', icone: 'bee', cible: 'soi', effets: [e('esquive', 1)] }] })
baguette('Staff of the Magi', 'Bâton du mage', { ...H, sort: 2, cartes: [sort('Fireball', { niveau: 7 }), sort('Lightning Bolt', { niveau: 7 }), sort('Conjure Elemental'), sort('Ice Storm'), sort('Flaming Sphere'), sort('Invisibility'), sort('Telekinesis'), sort('Wall of Fire'), sort('Web')], note: 'Avantage aux sauvegardes contre les sorts.', ...S })
baguette('Staff of the Woodlands', 'Bâton des forêts', { ...H, sort: 2, cartes: [sort('Animal Friendship'), sort('Barkskin'), sort('Wall of Thorns')], ...S })

// ---------- Objets qui appellent une créature ----------

const appel = (srd: string, nom: string, cartes: CarteObjet[], plus: Partial<Objet> = {}) => ajouter('invocation', srd, nom, { cartes, ...plus })
const AIR = allie('whirlwind', 2, d(2, 8) + 5, 8, 'tonnerre')
const TERRE = allie('stone-pile', 2, d(2, 8) + 5, 8, 'contondant')
const FEU = allie('flame-spin', 2, d(2, 6) + 3, 6, 'feu', [e('ronge', 0, { valeur: d(1, 4), degats: 'feu' })])
const EAU = allie('water-splash', 2, d(2, 8) + 4, 7, 'contondant', [e('aTerre', 0)])
appel('Bowl of Commanding Water Elementals', 'Bol d’élémentaires d’eau', [EAU])
appel('Brazier of Commanding Fire Elementals', 'Brasero d’élémentaires de feu', [FEU])
appel('Censer of Controlling Air Elementals', 'Encensoir d’élémentaires d’air', [AIR])
appel('Stone of Controlling Earth Elementals', 'Pierre d’élémentaires de terre', [TERRE])
appel('Elemental Gem, Blue Sapphire', 'Gemme élémentaire : saphir', [AIR], U)
appel('Elemental Gem, Emerald', 'Gemme élémentaire : émeraude', [EAU], U)
appel('Elemental Gem, Red Corundum', 'Gemme élémentaire : corindon', [FEU], U)
appel('Elemental Gem, Yellow Diamond', 'Gemme élémentaire : diamant', [TERRE], U)
appel('Efreeti Bottle', 'Bouteille de l’éfrit', [allie('fire-bottle', 3, d(7, 6), 8, 'feu')], S)
appel('Ring of Djinni Summoning', 'Anneau du djinn', [{ ...allie('djinn', 3, d(3, 8), 9, 'tonnerre'), concentration: true } as CarteObjet], H)
appel('Bag of Tricks, Gray', 'Sac à malice gris', [allie('wolf-head', 1, 8.5, 5)], S)
appel('Bag of Tricks, Rust', 'Sac à malice rouille', [allie('lion', 1, 8.5, 5)], S)
appel('Bag of Tricks, Tan', 'Sac à malice brun', [allie('bear-head', 1, 8.5, 5)], S)
appel('Figurine of Wondrous Power, Bronze Griffon', 'Figurine : griffon de bronze', [allie('griffin-symbol', 2, d(1, 8) + 4, 6)])
appel('Figurine of Wondrous Power, Golden Lions', 'Figurine : lions d’or', [allie('lion', 4, d(1, 8) + 3, 5)])
appel('Figurine of Wondrous Power, Marble Elephant', 'Figurine : éléphant de marbre', [allie('elephant', 2, d(2, 8) + 6, 8)])
appel('Figurine of Wondrous Power, Obsidian Steed', 'Figurine : destrier d’obsidienne', [allie('horse-head', 1, d(2, 8) + 4 + d(3, 6), 6, 'feu')], S)
appel('Figurine of Wondrous Power, Onyx Dog', 'Figurine : chien d’onyx', [allie('sniffing-dog', 1, d(1, 6) + 1, 3, 'arme', [e('aTerre', 0)])])
appel('Figurine of Wondrous Power, Serpentine Owl', 'Figurine : hibou de serpentine', [allie('owl', 1, d(1, 10) + 2, 4)])
appel('Figurine of Wondrous Power, Ivory Goats', 'Figurine : chèvres d’ivoire', [allie('goat', 1, d(1, 6) + 3, 5, 'contondant'), ou('goat', 'sag', 15, [e('effraye', null, { repete: 'sag' })], { zone: 'rang' })], S)
appel('Horn of Valhalla, Silver', 'Cor du Valhalla d’argent', [allie('beer-horn', 2, d(1, 12) + 3, 5)])
appel('Horn of Valhalla, Brass', 'Cor du Valhalla de laiton', [allie('beer-horn', 3, d(1, 12) + 3, 5)])
appel('Horn of Valhalla, Bronze', 'Cor du Valhalla de bronze', [allie('beer-horn', 4, d(1, 12) + 3, 5)])
appel('Horn of Valhalla, Iron', 'Cor du Valhalla de fer', [allie('beer-horn', 5, d(1, 12) + 3, 5)])
appel('Staff of the Python', 'Bâton du python', [allie('snake', 2, 12, 6, 'arme')], { ...H, ...S })

// ---------- Armures, boucliers et munitions magiques ----------

const armure = (srd: string, nom: string, plus: Partial<Objet>) => ajouter('armure', srd, nom, plus)
for (const n of [1, 2, 3]) {
  armure(`+${n} Armor`, `Armure +${n}`, { ca: n })
  armure(`+${n} Shield`, `Bouclier +${n}`, { ca: n })
  armure(`+${n} Ammunition`, `Munitions +${n}`, { tir: { toucher: n, degats: n } })
}
armure('Ammunition of Slaying', 'Munition tueuse', { ...U, cartes: [enduire('thorned-arrow', d(6, 10), 'force', { carac: 'con', dd: 17, moitie: true }, undefined, { type: 'libre' })], ...S })
armure('Adamantine Armor', 'Armure d’adamantium', { note: 'Un coup critique reçu devient un coup normal.' })
for (const [srd, nom, type] of ELEMENTS) armure(`Armor of ${srd} Resistance`, `Armure de résistance ${nom}`, { ...H, resistances: [type] })
for (const [srd, nom] of [['Bludgeoning', 'contondant'], ['Piercing', 'perforant'], ['Slashing', 'tranchant']]) armure(`Armor of Vulnerability (${srd})`, `Armure de vulnérabilité (${nom})`, { ...H, laisse: 'Le jeu ne sépare pas les coups tranchants, perforants et contondants des monstres.' })
armure('Armor of Invulnerability', 'Armure d’invulnérabilité', { ...H, resistances: ['arme'], cartes: [soi('armor-upgrade', [e('peau', 1, { valeur: 0, degats: 'arme' })], { type: 'action', texte: 'Vous : aucun dégât des coups et des tirs jusqu’à la fin de la prochaine manche, sauf leur part élémentaire.' })], ...S })
armure('Demon Armor', 'Armure démoniaque', { ...H, ca: 1, ...S })
armure('Dwarven Plate', 'Harnois nain', { ca: 2 })
armure('Elven Chain', 'Mailles elfiques', { ca: 1 })
armure('Glamoured Studded Leather', 'Cuir clouté enchanté', { ca: 1 })
for (const [srd, nom, type] of [['Black', 'noir', 'acide'], ['Blue', 'bleu', 'foudre'], ['Brass', 'd’airain', 'feu'], ['Bronze', 'de bronze', 'foudre'], ['Copper', 'de cuivre', 'acide'], ['Gold', 'd’or', 'feu'], ['Green', 'vert', 'poison'], ['Red', 'rouge', 'feu'], ['Silver', 'd’argent', 'froid'], ['White', 'blanc', 'froid']] as [string, string, TypeDegats][]) {
  armure(`${srd} Dragon Scale Mail`, `Écailles de dragon ${nom}`, { ...H, ca: 1, resistances: [type], note: 'Avantage aux sauvegardes contre les souffles.' })
}
armure('Animated Shield', 'Bouclier animé', { ...H, note: 'Laisse les deux mains libres.' })
armure('Arrow-Catching Shield', 'Bouclier attrape-flèches', { ...H, note: '+2 à la CA contre les tirs.', ...S })
armure('Sentinel Shield', 'Bouclier de sentinelle', { note: 'Une carte de plus à la première manche.' })
armure('Shield of Missile Attraction', 'Bouclier attire-projectiles', { ...H, note: 'Moitié des dégâts des tirs.', ...S })
armure('Shield of the Cavalier', 'Bouclier du chevalier', { ...H, ca: 2, cartes: [
  { type: 'action', icone: 'shield-bash', cible: 'ennemi', portee: 'melee', carac: 'for', copies: 2, unique: false, attaque: { nombre: 1, des: d(2, 6) + 2, mod: true, genre: 'arme', degats: 'force', surTouche: [e('aTerre', 0)] } },
  { type: 'reaction', icone: 'shield-reflect', cible: 'aucune', copies: 1, reaction: { pour: 'tous', reduction: 999 }, texte: 'Un champ protecteur annule tous les dégâts d’un coup reçu par un héros.' },
], ...S })
armure('Spellguard Shield', 'Bouclier garde-sorts', { ...H, note: 'Avantage aux sauvegardes contre les sorts.' })
armure('Mithral Armor', 'Armure de mithral', { laisse: 'Elle ne change que la discrétion et la Force demandée.' })
armure('Plate Armor of Etherealness', 'Harnois éthéré', { ...H, laisse: 'Il fait quitter le combat.' })

// ---------- Sans effet en combat ----------

for (const [srd, nom] of [
  ['Amulet of Proof against Detection and Location', 'Amulette contre la détection'], ['Amulet of the Planes', 'Amulette des plans'], ['Apparatus of the Crab', 'Appareil du crabe'], ['Bag of Holding', 'Sac sans fond'], ['Bead of Nourishment', 'Perle nourricière'],
  ['Boots of Elvenkind', 'Bottes elfiques'], ['Boots of Striding and Springing', 'Bottes de marche et de saut'], ['Chime of Opening', 'Carillon d’ouverture'], ['Cloak of Elvenkind', 'Cape elfique'], ['Cloak of the Manta Ray', 'Cape de la raie manta'],
  ['Crystal Ball', 'Boule de cristal'], ['Crystal Ball of Mind Reading', 'Boule de cristal de lecture des pensées'], ['Crystal Ball of Telepathy', 'Boule de cristal de télépathie'], ['Crystal Ball of True Seeing', 'Boule de cristal de vision parfaite'], ['Cubic Gate', 'Cube des plans'],
  ['Efficient Quiver', 'Carquois pratique'], ['Eyes of Minute Seeing', 'Yeux de vision minutieuse'], ['Eyes of the Eagle', 'Yeux de l’aigle'], ['Feather Token, Anchor', 'Plume magique : ancre'], ['Feather Token, Bird', 'Plume magique : oiseau'], ['Feather Token, Fan', 'Plume magique : éventail'], ['Feather Token, Swan Boat', 'Plume magique : bateau-cygne'], ['Feather Token, Tree', 'Plume magique : arbre'],
  ['Figurine of Wondrous Power, Ebony Fly', 'Figurine : mouche d’ébène'], ['Figurine of Wondrous Power, Silver Raven', 'Figurine : corbeau d’argent'], ['Folding Boat', 'Bateau pliable'], ['Gloves of Swimming and Climbing', 'Gants de nage et d’escalade'], ['Gloves of Thievery', 'Gants de larcin'], ['Goggles of Night', 'Lunettes de nuit'], ['Handy Haversack', 'Havresac pratique'], ['Hat of Disguise', 'Chapeau de déguisement'], ['Helm of Comprehending Languages', 'Heaume de compréhension des langues'],
  ['Horseshoes of a Zephyr', 'Fers du zéphyr'], ['Horseshoes of Speed', 'Fers de vitesse'], ['Immovable Rod', 'Sceptre inamovible'], ['Ioun Stone, Regeneration', 'Pierre ioun de régénération'], ['Ioun Stone, Sustenance', 'Pierre ioun de subsistance'], ['Lantern of Revealing', 'Lanterne de révélation'],
  ['Manual of Clay Golems', 'Manuel des golems d’argile'], ['Manual of Flesh Golems', 'Manuel des golems de chair'], ['Manual of Iron Golems', 'Manuel des golems de fer'], ['Manual of Stone Golems', 'Manuel des golems de pierre'], ['Marvelous Pigments', 'Pigments merveilleux'], ['Medallion of Thoughts', 'Médaillon des pensées'], ['Pipes of the Sewers', 'Flûte des égouts'], ['Portable Hole', 'Puits portable'],
  ['Potion of Clairvoyance', 'Potion de clairvoyance'], ['Potion of Climbing', 'Potion d’escalade'], ['Potion of Longevity', 'Potion de longévité'], ['Potion of Mind Reading', 'Potion de lecture des pensées'], ['Potion of Water Breathing', 'Potion de respiration aquatique'],
  ['Ring of Feather Falling', 'Anneau de feuille morte'], ['Ring of Jumping', 'Anneau de saut'], ['Ring of Mind Shielding', 'Anneau de protection mentale'], ['Ring of Regeneration', 'Anneau de régénération'], ['Ring of Swimming', 'Anneau de nage'], ['Ring of Water Walking', 'Anneau de marche sur l’eau'], ['Ring of X-ray Vision', 'Anneau de vision aux rayons X'],
  ['Robe of Useful Items', 'Robe d’objets pratiques'], ['Rope of Climbing', 'Corde d’escalade'], ['Sending Stones', 'Pierres messagères'], ['Slippers of Spider Climbing', 'Chaussons d’araignée'], ['Sovereign Glue', 'Colle universelle'], ['Universal Solvent', 'Solvant universel'],
  ['Wand of Enemy Detection', 'Baguette de détection des ennemis'], ['Wand of Magic Detection', 'Baguette de détection de la magie'], ['Wand of Secrets', 'Baguette des secrets'], ['Well of Many Worlds', 'Puits des mondes'],
]) ajouter('sans', srd, nom)
for (const [srd, nom, c] of [['Manual of Bodily Health', 'Manuel de bonne santé', 'con'], ['Manual of Gainful Exercise', 'Manuel d’exercices physiques', 'for'], ['Manual of Quickness of Action', 'Manuel de vivacité', 'dex'], ['Tome of Clear Thought', 'Traité de lucidité', 'int'], ['Tome of Leadership and Influence', 'Traité d’autorité', 'cha'], ['Tome of Understanding', 'Traité de compréhension', 'sag']] as [string, string, Carac][]) ajouter('porte', srd, nom, { gain: { [c]: 1 } })

// ---------- Cartes ----------

/** Cartes données par les armes magiques. */
const CARTES_LAMES: Record<string, CarteObjet> = {
  dansante: { nom: 'Épée dansante', type: 'bonus', icone: 'winged-sword', cible: 'ennemi', portee: 'distance', repete: true, attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'arme', degats: 'arme' } },
  garde: { nom: 'Garde de la Défenseuse', type: 'libre', icone: 'sword-altar', cible: 'soi', unique: false, copies: 2, effets: [e('abri', 0)] },
  entrave: { nom: 'Flèche d’entrave', type: 'action', icone: 'barbed-arrow', cible: 'ennemi', portee: 'distance', carac: 'dex', dd: 15, attaque: { nombre: 1, des: d(1, 8), mod: true, genre: 'arme', degats: 'force', surTouche: [e('entrave', null, { sauvegarde: 'for', repete: 'for' })] } },
  tonnerres: { nom: 'Coup de tonnerre', copies: 2, ...ou('thor-hammer', 'con', 17, [e('etourdi', 1)], { zone: 'voisins' }, d(2, 6), 'contondant') as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  chance: { nom: 'Chance de la lame', type: 'libre', icone: 'clover', cible: 'soi', effets: [e('avantage', 0)] },
  serment: { nom: 'Ennemi juré', type: 'libre', icone: 'bullseye', cible: 'ennemi', portee: 'distance', impose: [e('marque', null, { valeur: d(3, 6), degats: 'arme' }), e('illumine')] },
  venin: { nom: 'Venin de la dague', ...enduire('dripping-blade', d(2, 10), 'poison', { carac: 'con', dd: 15, moitie: false }, [e('empoisonne')]) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  javeline: { nom: 'Trait de foudre', ...ou('bolt-saw', 'dex', 13, [], { zone: 'rang', cibles: 3 }, d(4, 6), 'foudre', true) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  terreur: { nom: 'Vague de terreur', copies: 2, ...ou('terror', 'sag', 15, [e('effraye', null, { repete: 'sag' })], { zone: 'tous', cibles: 4 }) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  deviation: { nom: 'Déviation du bâton', type: 'reaction', icone: 'bo', cible: 'aucune', unique: false, copies: 2, reaction: { pour: 'soi', ca: 5 }, texte: '+5 à la CA contre le coup reçu.' },
  vitesse: { nom: 'Attaque éclair', type: 'bonus', icone: 'saber-slash', cible: 'ennemi', portee: 'melee', carac: 'agile', unique: false, copies: 3, attaque: { nombre: 1, des: d(1, 6), mod: true, genre: 'arme', degats: 'arme' } },
  percussion: { nom: 'Charge de percussion', copies: 3, ...enduire('wizard-staff', d(3, 6), 'force', undefined, undefined, { type: 'libre' }) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  'orage-foudre': { nom: 'Coup de foudre', ...enduire('lightning-arc', d(2, 6), 'foudre', undefined, undefined, { type: 'libre' }) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  'orage-tonnerre': { nom: 'Coup étourdissant', ...enduire('sonic-boom', 0, 'tonnerre', { carac: 'con', dd: 17, moitie: false }, [e('etourdi', 1)], { type: 'libre' }) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  'orage-eclair': { nom: 'Éclair du bâton', ...ou('lightning-bow', 'dex', 17, [], { zone: 'rang', cibles: 3 }, d(9, 6), 'foudre', true) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  'orage-fracas': { nom: 'Fracas du bâton', ...ou('thunder-struck', 'con', 17, [], { zone: 'tous' }, d(2, 6), 'tonnerre', true) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  decrepitude: { nom: 'Dépérissement', copies: 2, ...enduire('skull-staff', d(2, 10), 'necrotique', undefined, undefined, { type: 'libre' }) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  claquement: { nom: 'Claquement de tonnerre', ...ou('sonic-shout', 'for', 15, [e('aTerre', 0)], { zone: 'rang' }) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  'seigneur-drain': { nom: 'Drain de vie', ...enduire('life-tap', d(4, 6), 'necrotique', { carac: 'con', dd: 17, moitie: false }, undefined, { type: 'libre' }) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  'seigneur-paralysie': { nom: 'Coup paralysant', ...enduire('mace-head', 0, 'force', { carac: 'for', dd: 17, moitie: false }, [e('paralyse', null, { repete: 'for' })], { type: 'libre' }) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  'seigneur-terreur': { nom: 'Terreur du sceptre', ...ou('terror', 'sag', 17, [e('effraye', null, { repete: 'sag' })], { zone: 'tous', cibles: 4 }) as Partial<Carte> & Pick<Carte, 'type' | 'icone'> },
  poissons: { nom: 'Domination de bête', sort: 'Dominate Beast', dd: 15, copies: 2 } as SortObjet,
}

/** DD et bonus d'attaque d'un parchemin, selon le niveau du sort. */
const PARCHEMINS: [number, number][] = [[13, 5], [13, 5], [13, 5], [15, 7], [15, 7], [17, 9], [17, 9], [18, 10], [18, 10], [19, 11]]

const COMMUN = { niveau: 1, emplacement: 0, unique: true, copies: 1, cible: 'ennemi', texte: '' } as const

function carteDe(c: CarteObjet, id: string, nom: string, lire: (srd: string) => Carte): Carte {
  if (!('sort' in c)) {
    const { portee, ...reste } = { ...COMMUN, ...c, id, nom: c.nom ?? nom }
    const carte = { ...reste, ...(portee && { portee }) } as Carte
    return { ...carte, texte: carte.texte || decrire(carte) }
  }
  const { srd, classe: _, surclasse, renfort: __, fin: ___, ...base } = structuredClone(lire(c.sort))
  const plus = (c.niveau ?? base.emplacement) - base.emplacement
  if (plus > 0 && surclasse) {
    for (const x of [base.attaque, base.sauvegarde, base.auto, base.soin]) if (x) x.des += (surclasse.des ?? 0) * plus
    if (base.cibles) base.cibles += (surclasse.cibles ?? 0) * plus
    if (base.attaque) base.attaque.nombre += Math.floor((surclasse.nombre ?? 0) * plus)
  }
  return { ...base, ...COMMUN_SORT, id, nom: `${base.nom}${plus > 0 ? ` (niveau ${c.niveau})` : ''}`, texte: base.texte.replace(/ Gratuit .*/, ''), inne: srd, copies: c.copies ?? 1, ...(c.dd && { dd: c.dd }), ...(c.toucher && { toucher: c.toucher }), ...c.change }
}
const COMMUN_SORT = { niveau: 1, emplacement: 0, unique: true, carac: 'mentale' } as const

const PREFIXE = 'parchemin-'
/** Cartes de chaque objet. Rempli par `cartesObjets`, que `cartes.ts` appelle une fois. */
const DONNEES: Record<string, Carte[]> = {}
/** Cartes d'un objet (lecture seule, pour l'affichage). */
export const cartesObjet = (id: string): Carte[] => DONNEES[id]

/** Toutes les cartes d'objets, d'armes magiques et de parchemins, à partir de celles des sorts. */
export function cartesObjets(lire: (srd: string) => Carte, sorts: Carte[]): Carte[] {
  for (const [id, o] of Object.entries(OBJETS)) {
    DONNEES[id] = (o.cartes ?? []).map((c, i) => ({ ...carteDe(c, `x-${id}${i ? `-${i + 1}` : ''}`, o.nom, lire), ...(o.consommable && { objet: id }) }))
  }
  for (const s of sorts) {
    const id = `${PREFIXE}${s.id}`
    const [dd, toucher] = PARCHEMINS[s.emplacement]
    OBJETS[id] = { nom: `Parchemin : ${s.nom}`, srd: [`Spell Scroll (${s.emplacement ? `Level ${s.emplacement}` : 'Cantrip'})`], genre: 'parchemin', consommable: true, sortSrd: s.srd }
    DONNEES[id] = [{ ...carteDe({ sort: s.srd!, dd, toucher }, `x-${id}`, '', lire), objet: id }]
  }
  const lames = Object.entries(CARTES_LAMES).map(([id, c]) => carteDe(c, `x-${id}`, id, lire))
  return [...Object.values(DONNEES).flat(), ...lames]
}

/** Nombre d'exemplaires d'un même consommable qui entrent dans le paquet. */
const EXEMPLAIRES = 3
/** Cartes des objets et de l'arme magique d'un personnage, avec leur nombre. */
export function cartesPortees(f: Pick<Fiche, 'objets' | 'lame'>, cartes: Record<string, Carte>): Carte[] {
  const nombre = new Map<string, number>()
  for (const id of f.objets ?? []) nombre.set(id, (nombre.get(id) ?? 0) + 1)
  return [
    ...[...nombre].flatMap(([id, n]) => DONNEES[id].map((c) => ({ ...c, copies: c.objet ? Math.min(n, EXEMPLAIRES) : c.copies }))),
    ...(f.lame ? LAMES[f.lame].cartes ?? [] : []).map((id) => cartes[id]),
  ]
}

// ---------- Effets permanents ----------

export const HARMONIES_MAX = 3
export const OBJETS_MAX = 40
export const harmonies = (f: Pick<Fiche, 'objets' | 'lame'>) => Number(!!f.lame && !!LAMES[f.lame].harmonie) + new Set((f.objets ?? []).filter((x) => OBJETS[x].harmonie)).size

/** On ne porte qu'une armure, un bouclier et une sorte de munitions à la fois. */
export const placeDe = (id: string): 'armure' | 'bouclier' | 'munitions' | undefined => {
  const { genre, srd: [nom], consommable } = OBJETS[id]
  return genre !== 'armure' || consommable ? undefined : /Shield/.test(nom) ? 'bouclier' : /Ammunition/.test(nom) ? 'munitions' : 'armure'
}

/** Objets gardés sur une fiche : connus, en un seul exemplaire sauf les consommables, et pas plus de trois objets harmonisés. */
export function objetsValides(l: unknown, lame?: string): string[] {
  const gardes: string[] = []
  for (const id of Array.isArray(l) ? l : []) {
    if (typeof id !== 'string' || !Object.hasOwn(OBJETS, id) || gardes.length >= OBJETS_MAX) continue
    const o = OBJETS[id]
    if (!o.consommable && gardes.includes(id)) continue
    if (placeDe(id) && gardes.some((x) => placeDe(x) === placeDe(id))) continue
    if (o.harmonie && harmonies({ objets: gardes, lame }) >= HARMONIES_MAX) continue
    gardes.push(id)
  }
  return gardes
}

const SAUVEGARDES_LAMES: Record<string, number> = { chance: 1 }
const RESISTANCES_LAMES: Record<string, TypeDegats[]> = { 'marque-givre': ['feu'] }
const CARACS_LAMES: Record<string, Partial<Mods>> = { 'massue-tonnante': { for: 5 } }

/** Somme des effets permanents de l'arme magique et des objets d'un personnage. */
export function equipementDe(f: Pick<Fiche, 'objets' | 'lame'>): Equipement {
  const portes = [...new Set(f.objets ?? [])].map((id) => OBJETS[id])
  const somme = (lire: (o: Objet) => number | undefined) => portes.reduce((s, o) => s + (lire(o) ?? 0), 0)
  const lame = f.lame ?? ''
  return {
    ...(f.lame && { lame: f.lame }),
    sauvegardes: somme((o) => o.sauvegardes) + (SAUVEGARDES_LAMES[lame] ?? 0), sort: somme((o) => o.sort), dd: somme((o) => o.dd),
    tirToucher: Math.max(0, ...portes.map((o) => o.tir?.toucher ?? 0)), tirDegats: somme((o) => o.tir?.degats),
    resistances: [...portes.flatMap((o) => o.resistances ?? []), ...(RESISTANCES_LAMES[lame] ?? [])],
    immunise: portes.flatMap((o) => o.immunise ?? []), insensible: portes.flatMap((o) => o.insensible ?? []),
  }
}

/** Modificateurs relevés par les objets qui fixent une caractéristique. */
export function modsPortes(mods: Mods, f: Pick<Fiche, 'objets' | 'lame'>): Mods {
  const r = { ...mods }
  for (const c of [...(f.objets ?? []).map((id) => OBJETS[id].caracs), CARACS_LAMES[f.lame ?? '']]) for (const [k, v] of Object.entries(c ?? {}) as [Carac, number][]) r[k] = Math.max(r[k], v)
  return r
}

// ---------- Textes ----------

const NOMS_DEGATS: Record<TypeDegats, string> = { arme: 'les coups', contondant: 'les coups contondants', feu: 'le feu', froid: 'le froid', force: 'la force', radiant: 'les dégâts radiants', acide: 'l’acide', poison: 'le poison', tonnerre: 'le tonnerre', foudre: 'la foudre', necrotique: 'les dégâts nécrotiques', psychique: 'les dégâts psychiques', elementaire: 'les éléments' }
const NOMS_CARACS: Record<Carac, string> = { for: 'Force', dex: 'Dextérité', con: 'Constitution', int: 'Intelligence', sag: 'Sagesse', cha: 'Charisme' }
const enListe = (l: string[]) => l.reduce((a, b, i) => a + (i === l.length - 1 ? ' et ' : ', ') + b)
const nombreDe = (c: Carte) => `${c.nom}${c.copies > 1 ? ` (${c.copies})` : ''}`

/** Ce que fait un objet dans le jeu, tiré de ses effets. */
export function decrireObjet(id: string): string {
  const o = OBJETS[id]
  if (o.genre === 'sans') return 'Sans effet en combat.'
  if (o.laisse) return `Sans effet dans le jeu. ${o.laisse}${o.laisse.endsWith('.') ? '' : '.'}`
  const cartes = DONNEES[id]
  const p: string[] = []
  if (o.ca) p.push(`+${o.ca} à la CA, à compter dans la fiche`)
  for (const [c, n] of Object.entries(o.gain ?? {})) p.push(`+${n} au modificateur ${NOMS_CARACS[c as Carac] === 'Intelligence' ? 'd’' : 'de '}${NOMS_CARACS[c as Carac]}, à compter dans la fiche`)
  for (const [c, n] of Object.entries(o.caracs ?? {})) p.push(`${NOMS_CARACS[c as Carac]} d’au moins +${n}`)
  if (o.sauvegardes) p.push(`+${o.sauvegardes} aux sauvegardes`)
  if (o.sort) p.push(`+${o.sort} aux attaques de sort${o.dd ? ' et au DD' : ''}`)
  if (o.tir) p.push(o.tir.toucher ? `+${o.tir.toucher} aux attaques et aux dégâts à distance` : `+${o.tir.degats} aux dégâts à distance`)
  if (o.resistances) p.push(`Moitié des dégâts contre ${enListe(o.resistances.map((x) => NOMS_DEGATS[x]))}`)
  if (o.immunise) p.push(`Aucun dégât contre ${enListe(o.immunise.map((x) => NOMS_DEGATS[x]))}`)
  if (o.insensible) p.push(o.insensible.includes('empoisonne') ? 'Jamais empoisonné' : 'Ni entravé ni paralysé')
  if (o.note) p.push(o.note.replace(/\.$/, ''))
  if (cartes.length === 1 && (cartes[0].nom === o.nom || o.genre === 'potion')) p.push(cartes[0].texte.replace(/\.$/, ''))
  else if (cartes.length) p.push(`Cartes : ${enListe(cartes.map(nombreDe))}`)
  return `${p.join('. ')}.`
}

const CONTRES: Record<string, string> = { dragon: 'les dragons', geant: 'les géants', fielon: 'les fiélons', 'mort-vivant': 'les morts-vivants', artificiel: 'les créatures artificielles' }
/** Ce que fait une arme magique, tiré de ses effets. */
export function decrireLame(id: string, cartes: Record<string, Carte>): string {
  const l = LAMES[id]
  const p: string[] = []
  if (l.toucher) p.push(`+${l.toucher} aux attaques et aux dégâts d’arme`)
  if (l.element) p.push(`Dégâts changés : ${NOMS_DEGATS[l.element].replace(/^(la |le |l’|les )/, '')}`)
  for (const x of l.plus ?? []) p.push(`+${Math.floor(x.valeur)} dégâts à chaque touche${x.contre ? ` contre ${enListe(x.contre.map((c) => CONTRES[c]))}` : ''}`)
  if (l.vingt) p.push(l.vingt.mort ? `Un 20 ${l.vingt.mort.dd ? `tue un ennemi sous ${l.vingt.mort.seuil} PV s’il rate une sauvegarde` : 'décapite l’ennemi, sauf un être légendaire'}` : `Un 20 ajoute ${Math.floor(l.vingt.valeur)} dégâts`)
  if (l.acheve) p.push(`Détruit ${enListe(l.acheve.contre.map((c) => CONTRES[c]))} à ${l.acheve.seuil} PV ou moins${l.acheve.dd ? ', sauf sauvegarde réussie' : ''}`)
  if (l.note) p.push(l.note.replace(/\.$/, ''))
  if (l.cartes) p.push(`Cartes : ${enListe(l.cartes.map((c) => nombreDe(cartes[c])))}`)
  if (l.armes) p.push(`Seulement : ${enListe(l.armes.map((a) => ARMES[a].nom.toLowerCase()))}`)
  return `${p.join('. ')}.`
}

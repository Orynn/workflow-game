import type { Attaque, Carte, TypeCoup, Effet, Fiche, TypeDegats, TypeMonstre } from './types'
import { CLASSES_BOTTES, INFOS } from './classes'

/** Armes, armures et armes magiques du SRD 5.2.1. */

/** Botte d'arme du SRD : ce que fait l'attaque de base en plus. */
export type Botte = 'enchaine' | 'erafle' | 'vive' | 'repousse' | 'sape' | 'ralentit' | 'renverse' | 'expose'
export interface Arme {
  nom: string
  srd: string
  icone: string
  /** Dégâts moyens, à une main puis à deux mains quand l'arme le permet. */
  des: number
  deuxMains?: number
  degats: TypeDegats
  /** Type de coup de la table des armes du SRD. */
  coup: TypeCoup
  /** `souple` : se lance aussi, donc sert depuis l'arrière. */
  portee: 'melee' | 'souple' | 'distance'
  botte: Botte
  legere?: boolean
  finesse?: boolean
  /** Le moine y applique ses arts martiaux. */
  moine?: boolean
}

const d = (n: number, faces: number) => (n * (faces + 1)) / 2

const TABLE: [string, string, string, string, number, 'c' | 'a', 'melee' | 'souple' | 'distance', Botte, string, number?][] = [
  // Armes courantes. « l » : légère, « f » : finesse, « m » : arme de moine.
  ['gourdin', 'Gourdin', 'Club', 'wood-club', d(1, 4), 'c', 'melee', 'ralentit', 'lm'],
  ['dague', 'Dague', 'Dagger', 'plain-dagger', d(1, 4), 'a', 'souple', 'vive', 'lfm'],
  ['massue', 'Massue', 'Greatclub', 'spiked-bat', d(1, 8), 'c', 'melee', 'repousse', 'm'],
  ['hachette', 'Hachette', 'Handaxe', 'tomahawk', d(1, 6), 'a', 'souple', 'expose', 'lm'],
  ['javeline', 'Javeline', 'Javelin', 'stiletto', d(1, 6), 'a', 'souple', 'ralentit', 'm'],
  ['marteau-leger', 'Marteau léger', 'Light Hammer', 'flat-hammer', d(1, 4), 'c', 'souple', 'vive', 'lm'],
  ['masse', 'Masse d’armes', 'Mace', 'flanged-mace', d(1, 6), 'c', 'melee', 'sape', 'm'],
  ['baton', 'Bâton', 'Quarterstaff', 'bo', d(1, 6), 'c', 'melee', 'renverse', 'm', d(1, 8)],
  ['serpe', 'Serpe', 'Sickle', 'sickle', d(1, 4), 'a', 'melee', 'vive', 'lm'],
  ['lance', 'Lance', 'Spear', 'stone-spear', d(1, 6), 'a', 'souple', 'sape', 'm', d(1, 8)],
  ['flechette', 'Fléchette', 'Dart', 'thrown-daggers', d(1, 4), 'a', 'distance', 'expose', 'f'],
  ['arbalete-legere', 'Arbalète légère', 'Light Crossbow', 'crossbow', d(1, 8), 'a', 'distance', 'ralentit', ''],
  ['arc-court', 'Arc court', 'Shortbow', 'high-shot', d(1, 6), 'a', 'distance', 'expose', ''],
  ['fronde', 'Fronde', 'Sling', 'sling', d(1, 4), 'c', 'distance', 'ralentit', ''],
  // Armes de guerre
  ['hache-bataille', 'Hache de bataille', 'Battleaxe', 'battle-axe', d(1, 8), 'a', 'melee', 'renverse', '', d(1, 10)],
  ['fleau', 'Fléau d’armes', 'Flail', 'flail', d(1, 8), 'c', 'melee', 'sape', ''],
  ['coutille', 'Coutille', 'Glaive', 'glaive', d(1, 10), 'a', 'melee', 'erafle', ''],
  ['grande-hache', 'Grande hache', 'Greataxe', 'battered-axe', d(1, 12), 'a', 'melee', 'enchaine', ''],
  ['espadon', 'Espadon', 'Greatsword', 'broadsword', d(2, 6), 'a', 'melee', 'erafle', ''],
  ['hallebarde', 'Hallebarde', 'Halberd', 'halberd', d(1, 10), 'a', 'melee', 'enchaine', ''],
  ['lance-cavalerie', 'Lance d’arçon', 'Lance', 'spears', d(1, 10), 'a', 'melee', 'renverse', ''],
  ['epee-longue', 'Épée longue', 'Longsword', 'pointy-sword', d(1, 8), 'a', 'melee', 'sape', '', d(1, 10)],
  ['maillet', 'Maillet d’armes', 'Maul', 'gavel', d(2, 6), 'c', 'melee', 'renverse', ''],
  ['morgenstern', 'Morgenstern', 'Morningstar', 'spiked-mace', d(1, 8), 'a', 'melee', 'sape', ''],
  ['pique', 'Pique', 'Pike', 'barbed-spear', d(1, 10), 'a', 'melee', 'repousse', ''],
  ['rapiere', 'Rapière', 'Rapier', 'piercing-sword', d(1, 8), 'a', 'melee', 'expose', 'f'],
  ['cimeterre', 'Cimeterre', 'Scimitar', 'saber-slash', d(1, 6), 'a', 'melee', 'vive', 'lfm'],
  ['epee-courte', 'Épée courte', 'Shortsword', 'gladius', d(1, 6), 'a', 'melee', 'expose', 'lfm'],
  ['trident', 'Trident', 'Trident', 'trident', d(1, 8), 'a', 'souple', 'renverse', '', d(1, 10)],
  ['marteau-guerre', 'Marteau de guerre', 'Warhammer', 'warhammer', d(1, 8), 'c', 'melee', 'repousse', '', d(1, 10)],
  ['pic-guerre', 'Pic de guerre', 'War Pick', 'war-pick', d(1, 8), 'a', 'melee', 'sape', '', d(1, 10)],
  ['fouet', 'Fouet', 'Whip', 'whip', d(1, 4), 'a', 'melee', 'ralentit', 'f'],
  ['sarbacane', 'Sarbacane', 'Blowgun', 'straight-pipe', 1, 'a', 'distance', 'expose', ''],
  ['arbalete-poing', 'Arbalète de poing', 'Hand Crossbow', 'pocket-bow', d(1, 6), 'a', 'distance', 'expose', 'l'],
  ['arbalete-lourde', 'Arbalète lourde', 'Heavy Crossbow', 'crossbow', d(1, 10), 'a', 'distance', 'repousse', ''],
  ['arc-long', 'Arc long', 'Longbow', 'bow-arrow', d(1, 8), 'a', 'distance', 'ralentit', ''],
  ['mousquet', 'Mousquet', 'Musket', 'musket', d(1, 12), 'a', 'distance', 'ralentit', ''],
  ['pistolet', 'Pistolet', 'Pistol', 'pistol-gun', d(1, 10), 'a', 'distance', 'expose', ''],
]

/** Type de coup de chaque arme (table des armes du SRD) : t tranchant, p perforant, c contondant. */
const COUPS: Record<string, 't' | 'p' | 'c'> = {
  gourdin: 'c', dague: 'p', massue: 'c', hachette: 't', javeline: 'p', 'marteau-leger': 'c', masse: 'c', baton: 'c', serpe: 't', lance: 'p', flechette: 'p',
  'arbalete-legere': 'p', 'arc-court': 'p', fronde: 'c', 'hache-bataille': 't', fleau: 'c', coutille: 't', 'grande-hache': 't', espadon: 't', hallebarde: 't',
  'lance-cavalerie': 'p', 'epee-longue': 't', maillet: 'c', morgenstern: 'p', pique: 'p', rapiere: 'p', cimeterre: 't', 'epee-courte': 'p', trident: 'p',
  'marteau-guerre': 'c', 'pic-guerre': 'p', fouet: 't', sarbacane: 'p', 'arbalete-poing': 'p', 'arbalete-lourde': 'p', 'arc-long': 'p', mousquet: 'p', pistolet: 'p',
}
const COUP: Record<'t' | 'p' | 'c', TypeCoup> = { t: 'tranchant', p: 'perforant', c: 'contondant' }

export const ARMES: Record<string, Arme> = Object.fromEntries(TABLE.map(([id, nom, srd, icone, des, type, portee, botte, notes, deuxMains]) => [id, {
  nom, srd, icone, des, degats: type === 'c' ? 'contondant' : 'arme', coup: COUP[COUPS[id]], portee, botte, ...(deuxMains && { deuxMains }),
  ...(notes.includes('l') && { legere: true }), ...(notes.includes('f') && { finesse: true }), ...(notes.includes('m') && { moine: true }),
}]))

/** Effet de chaque botte et sa description. */
export const BOTTES: Record<Botte, { texte: string; plus?: (a: Arme, des: number) => Partial<Attaque> }> = {
  enchaine: { texte: 'Si elle touche, blesse aussi un voisin.', plus: (_, des) => ({ enchaine: des }) },
  erafle: { texte: 'Une attaque ratée fait quand même la moitié des dégâts.', plus: () => ({ demi: true }) },
  vive: { texte: 'Donne aussi une attaque légère qui ne coûte rien.' },
  repousse: { texte: 'Si elle touche, la cible ne fait plus d’attaque d’opportunité cette manche.', plus: () => ({ surTouche: [{ etat: 'tenu', duree: 0 }] }) },
  ralentit: { texte: 'Si elle touche, la cible ne fait plus d’attaque d’opportunité cette manche.', plus: () => ({ surTouche: [{ etat: 'tenu', duree: 0 }] }) },
  sape: { texte: 'Si elle touche, la prochaine attaque de la cible a un désavantage.', plus: () => ({ surTouche: [{ etat: 'gene', duree: null }] }) },
  renverse: { texte: 'Si elle touche, sauvegarde de Constitution ou la cible est à terre.', plus: () => ({ surTouche: [{ etat: 'aTerre', duree: 0, sauvegarde: 'con' }] }) },
  expose: { texte: 'Si elle touche, la prochaine attaque contre la cible a l’avantage.', plus: () => ({ surTouche: [{ etat: 'vise', duree: null }] }) },
}

export const PORTEES = { melee: 'Attaque de mêlée.', souple: 'Mêlée à l’avant, lancer à l’arrière.', distance: 'Attaque à distance.' }
const caracDe = (a: Arme): Carte['carac'] => (a.finesse ? 'agile' : a.portee === 'distance' ? 'dex' : 'for')

type Equipe = Pick<Fiche, 'classe' | 'arme' | 'bouclier' | 'objets'>
/** Le bouclier occupe une main, sauf s'il flotte tout seul. */
export const tientBouclier = (f: Pick<Fiche, 'bouclier' | 'objets'> & { traits?: string[] }) => !!f.bouclier && !(f.traits ?? f.objets ?? []).includes('animated-shield')

/** Attaque de base d'une classe d'armes avec l'arme choisie. */
export function baseArmee(f: Equipe, base: Carte): Carte {
  if (!f.arme || !INFOS[f.classe].armes) return base
  const a = ARMES[f.arme]
  const moine = f.classe === 'moine' && !!a.moine
  const des = moine ? Math.max(d(1, 6), a.des) : tientBouclier(f) ? a.des : (a.deuxMains ?? a.des)
  const botte = CLASSES_BOTTES.includes(f.classe) ? BOTTES[a.botte] : undefined
  return {
    ...base, nom: a.nom, icone: a.icone, portee: a.portee, arts: moine, carac: moine ? undefined : caracDe(a), texte: [PORTEES[a.portee], botte?.texte].filter(Boolean).join(' '),
    attaque: { nombre: 1, des, mod: true, genre: 'arme', degats: a.degats, coup: a.coup, ...botte?.plus?.(a, des) },
  }
}

const commun = (a: Arme) => ({ niveau: 1, emplacement: 0, icone: a.icone, cible: 'ennemi', portee: a.portee, carac: caracDe(a) }) as const

/** Cartes que donnent les armes : une attaque pour les lanceurs de sorts, une attaque légère pour les armes légères. */
export const CARTES_ARMES: Carte[] = Object.entries(ARMES).flatMap(([id, a]): Carte[] => [
  { ...commun(a), id: `a-${id}`, nom: a.nom, type: 'action', copies: 1, texte: PORTEES[a.portee], attaque: { nombre: 1, des: a.deuxMains ?? a.des, mod: true, genre: 'arme', degats: a.degats, coup: a.coup } },
  ...(a.legere ? [{ ...commun(a), id: `l-${id}`, nom: 'Attaque légère', type: 'bonus', copies: 1, texte: 'Attaque de plus avec l’arme légère, sans bonus aux dégâts.', attaque: { nombre: 1, des: a.des, mod: false, genre: 'arme', degats: a.degats, coup: a.coup } } as Carte] : []),
  ...(a.legere && a.botte === 'vive' ? [{ ...commun(a), id: `v-${id}`, nom: 'Attaque vive', type: 'libre', copies: 1, texte: 'Attaque de plus avec l’arme légère, sans bonus aux dégâts. Ne coûte rien.', attaque: { nombre: 1, des: a.des, mod: false, genre: 'arme', degats: a.degats, coup: a.coup } } as Carte] : []),
])

/** Cartes de l'arme portée. */
export function cartesArme(f: Equipe): string[] {
  if (!f.arme) return []
  if (!INFOS[f.classe].armes) return [`a-${f.arme}`]
  const a = ARMES[f.arme]
  return !a.legere ? [] : [a.botte === 'vive' && CLASSES_BOTTES.includes(f.classe) ? `v-${f.arme}` : `l-${f.arme}`]
}

// ---------- Armures ----------

export interface Armure { nom: string; srd: string; ca: number; /** Plus haut bonus de Dextérité compté. */ dex: number }
export const ARMURES: Record<string, Armure> = Object.fromEntries(([
  ['matelassee', 'Matelassée', 'Padded Armor', 11, 9], ['cuir', 'Cuir', 'Leather Armor', 11, 9], ['cuir-cloute', 'Cuir clouté', 'Studded Leather Armor', 12, 9],
  ['peau', 'Peaux', 'Hide Armor', 12, 2], ['chemise-mailles', 'Chemise de mailles', 'Chain Shirt', 13, 2], ['ecailles', 'Écailles', 'Scale Mail', 14, 2], ['cuirasse', 'Cuirasse', 'Breastplate', 14, 2], ['demi-plate', 'Demi-plate', 'Half Plate Armor', 15, 2],
  ['broigne', 'Broigne', 'Ring Mail', 14, 0], ['cotte-mailles', 'Cotte de mailles', 'Chain Mail', 16, 0], ['clibanion', 'Clibanion', 'Splint Armor', 17, 0], ['harnois', 'Harnois', 'Plate Armor', 18, 0],
] as [string, string, string, number, number][]).map(([id, nom, srd, ca, dex]) => [id, { nom, srd, ca, dex }]))

// ---------- Armes magiques ----------

type Vingt = { valeur: number; degats?: TypeDegats; sauf?: TypeMonstre[]; /** PV temporaires égaux aux dégâts. */ vole?: boolean; suite?: Effet[]; /** L'ennemi meurt : sans sauvegarde, ou s'il rate celle-ci sous ce nombre de PV. */ mort?: { dd?: number; seuil?: number } }

export interface Lame {
  nom: string
  srd: string
  /** Seules armes qui portent cette magie. Absent : toutes. */
  armes?: string[]
  /** Bonus aux attaques et aux dégâts d'arme. */
  toucher?: number
  /** Dégâts ajoutés à chaque touche d'arme. */
  plus?: { valeur: number; degats?: TypeDegats; contre?: TypeMonstre[] }[]
  /** Toute l'arme fait ce type de dégâts. */
  element?: TypeDegats
  vingt?: Vingt
  /** Détruit ces créatures quand un coup les laisse sous ce nombre de PV. */
  acheve?: { contre: TypeMonstre[]; seuil: number; dd?: number }
  harmonie?: boolean
  simplifie?: boolean
  cartes?: string[]
  note?: string
}

const MAUDITS: TypeMonstre[] = ['fielon', 'mort-vivant']
const SANS_VIE: TypeMonstre[] = ['artificiel', 'mort-vivant']
const SANS_TETE: TypeMonstre[] = ['vase', 'plante', 'elementaire']
const EPEES = ['epee-longue', 'epee-courte', 'espadon', 'cimeterre', 'rapiere', 'coutille']

export const LAMES: Record<string, Lame> = {
  'arme-1': { nom: 'Arme +1', srd: '+1 Weapon', toucher: 1 },
  'arme-2': { nom: 'Arme +2', srd: '+2 Weapon', toucher: 2 },
  'arme-3': { nom: 'Arme +3', srd: '+3 Weapon', toucher: 3 },
  berserker: { nom: 'Hache du berserker', srd: 'Berserker Axe', armes: ['hachette', 'hache-bataille', 'grande-hache', 'hallebarde'], toucher: 1, harmonie: true, simplifie: true, note: '1 PV maximum de plus par niveau, à compter dans la fiche.' },
  dansante: { nom: 'Épée dansante', srd: 'Dancing Sword', armes: EPEES, harmonie: true, simplifie: true, cartes: ['x-dansante'] },
  defenseur: { nom: 'Défenseuse', srd: 'Defender', toucher: 3, harmonie: true, simplifie: true, cartes: ['x-garde'] },
  'tue-dragon': { nom: 'Tueuse de dragons', srd: 'Dragon Slayer', toucher: 1, plus: [{ valeur: d(3, 6), contre: ['dragon'] }] },
  'arc-energie': { nom: 'Arc d’énergie', srd: 'Energy Bow', armes: ['arc-court', 'arc-long'], toucher: 1, element: 'force', harmonie: true, cartes: ['x-entrave'], simplifie: true },
  'langue-feu': { nom: 'Langue de feu', srd: 'Flame Tongue', plus: [{ valeur: d(2, 6), degats: 'feu' }], harmonie: true },
  'marque-givre': { nom: 'Marque de givre', srd: 'Frost Brand', armes: EPEES, plus: [{ valeur: d(1, 6), degats: 'froid' }], harmonie: true, note: 'Moitié des dégâts de feu.' },
  'tue-geant': { nom: 'Tueuse de géants', srd: 'Giant Slayer', toucher: 1, plus: [{ valeur: d(2, 6), contre: ['geant'] }], simplifie: true },
  tonnerres: { nom: 'Marteau de tonnerre', srd: 'Hammer of Thunderbolts', armes: ['maillet', 'marteau-guerre'], toucher: 1, harmonie: true, cartes: ['x-tonnerres'], simplifie: true },
  vengeresse: { nom: 'Vengeresse sacrée', srd: 'Holy Avenger', toucher: 3, plus: [{ valeur: d(2, 10), degats: 'radiant', contre: MAUDITS }], harmonie: true, note: 'Avantage aux sauvegardes contre les sorts, pour son porteur.', simplifie: true },
  chance: { nom: 'Lame porte-bonheur', srd: 'Luck Blade', armes: EPEES, toucher: 1, harmonie: true, cartes: ['x-chance'], note: '+1 aux sauvegardes.', simplifie: true },
  'neuf-vies': { nom: 'Voleuse de neuf vies', srd: 'Nine Lives Stealer', toucher: 2, harmonie: true, vingt: { valeur: 0, sauf: SANS_VIE, mort: { dd: 15, seuil: 100 } } },
  serment: { nom: 'Arc du serment', srd: 'Oathbow', armes: ['arc-court', 'arc-long'], harmonie: true, cartes: ['x-serment'], simplifie: true },
  'vole-vie': { nom: 'Voleuse de vie', srd: 'Sword of Life Stealing', armes: EPEES, harmonie: true, vingt: { valeur: 15, degats: 'necrotique', sauf: SANS_VIE, vole: true } },
  acuite: { nom: 'Arme acérée', srd: 'Sword of Sharpness', armes: EPEES, harmonie: true, vingt: { valeur: 14, suite: [{ etat: 'maudit', duree: null }] }, simplifie: true },
  sanglante: { nom: 'Épée sanglante', srd: 'Sword of Wounding', armes: EPEES, harmonie: true, plus: [{ valeur: d(2, 6), degats: 'necrotique' }], simplifie: true },
  vicieuse: { nom: 'Arme vicieuse', srd: 'Vicious Weapon', plus: [{ valeur: d(2, 6) }] },
  vorpale: { nom: 'Épée vorpale', srd: 'Vorpal Sword', armes: EPEES, toucher: 3, harmonie: true, vingt: { valeur: d(6, 8), sauf: SANS_TETE, mort: {} } },
  'dague-venin': { nom: 'Dague venimeuse', srd: 'Dagger of Venom', armes: ['dague'], toucher: 1, cartes: ['x-venin'] },
  'marteau-nain': { nom: 'Marteau de lancer nain', srd: 'Dwarven Thrower', armes: ['marteau-guerre'], toucher: 3, plus: [{ valeur: d(1, 8), degats: 'force' }, { valeur: d(1, 8), degats: 'force', contre: ['geant'] }], harmonie: true, simplifie: true },
  'javeline-foudre': { nom: 'Javeline de foudre', srd: 'Javelin of Lightning', armes: ['javeline'], element: 'foudre', cartes: ['x-javeline'] },
  destruction: { nom: 'Masse destructrice', srd: 'Mace of Disruption', armes: ['masse'], plus: [{ valeur: d(2, 6), degats: 'radiant', contre: MAUDITS }], acheve: { contre: MAUDITS, seuil: 25, dd: 15 }, harmonie: true },
  chatiment: { nom: 'Masse de châtiment', srd: 'Mace of Smiting', armes: ['masse'], toucher: 1, vingt: { valeur: 7, degats: 'contondant' }, acheve: { contre: ['artificiel'], seuil: 25 }, simplifie: true },
  terreur: { nom: 'Masse de terreur', srd: 'Mace of Terror', armes: ['masse'], harmonie: true, cartes: ['x-terreur'] },
  acrobate: { nom: 'Bâton de l’acrobate', srd: 'Quarterstaff of the Acrobat', armes: ['baton'], toucher: 2, harmonie: true, cartes: ['x-deviation'] },
  vitesse: { nom: 'Cimeterre de vitesse', srd: 'Scimitar of Speed', armes: ['cimeterre'], toucher: 2, harmonie: true, cartes: ['x-vitesse'] },
  percussion: { nom: 'Bâton de percussion', srd: 'Staff of Striking', armes: ['baton'], toucher: 3, harmonie: true, cartes: ['x-percussion'] },
  orage: { nom: 'Bâton de tonnerre et de foudre', srd: 'Staff of Thunder and Lightning', armes: ['baton'], toucher: 2, harmonie: true, cartes: ['x-orage-foudre', 'x-orage-tonnerre', 'x-orage-eclair', 'x-orage-fracas'] },
  decrepitude: { nom: 'Bâton de dépérissement', srd: 'Staff of Withering', armes: ['baton'], harmonie: true, cartes: ['x-decrepitude'] },
  'lame-soleil': { nom: 'Lame du soleil', srd: 'Sun Blade', armes: ['epee-longue'], toucher: 2, element: 'radiant', plus: [{ valeur: d(1, 8), degats: 'radiant', contre: ['mort-vivant'] }], harmonie: true, simplifie: true },
  'massue-tonnante': { nom: 'Massue tonnante', srd: 'Thunderous Greatclub', armes: ['massue'], plus: [{ valeur: d(1, 8), degats: 'tonnerre' }], harmonie: true, cartes: ['x-claquement'], note: 'Force d’au moins +5.', simplifie: true },
  seigneur: { nom: 'Sceptre de seigneurie', srd: 'Rod of Lordly Might', armes: ['masse'], toucher: 3, harmonie: true, cartes: ['x-seigneur-drain', 'x-seigneur-paralysie', 'x-seigneur-terreur'], simplifie: true },
  'trident-poissons': { nom: 'Trident de commandement des poissons', srd: 'Trident of Fish Command', armes: ['trident'], harmonie: true, cartes: ['x-poissons'] },
}

/** La magie va sur cette arme. */
/** Armes qui prennent les deux mains, donc sans bouclier. */
export const DEUX_MAINS = ['massue', 'arbalete-legere', 'arc-court', 'coutille', 'grande-hache', 'espadon', 'hallebarde', 'lance-cavalerie', 'maillet', 'pique', 'arbalete-lourde', 'arc-long', 'mousquet']

export const lamePossible = (lame: string, arme?: string) => !LAMES[lame].armes || (!!arme && LAMES[lame].armes!.includes(arme))

/** Classe d'armure que donnent l'armure et le bouclier, sans les objets magiques. */
export const caArmure = (armure: string, dex: number, bouclier: boolean) => ARMURES[armure].ca + Math.min(ARMURES[armure].dex, dex) + (bouclier ? 2 : 0)

/** Ce que l'arme portée change pour ce personnage. */
export function decrireBase(f: Pick<Fiche, 'classe' | 'arme' | 'bouclier'>): string {
  const a = ARMES[f.arme!]
  if (!INFOS[f.classe].armes) return `${a.nom} : une carte d’attaque d’arme dans le paquet.`
  const botte = CLASSES_BOTTES.includes(f.classe) ? ` ${BOTTES[a.botte].texte}` : ''
  return `${a.nom} : c’est l’attaque de base. ${PORTEES[a.portee]} Coup ${a.coup}.${botte}${a.legere && !(botte && a.botte === 'vive') ? ' Donne aussi une attaque légère, en action bonus.' : ''}`
}

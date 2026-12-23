/**
 * Noms des données du jeu (classes, héros, monstres, armes, objets…) dans la langue choisie.
 * Le français est celui des données. L'anglais est le nom du SRD 5.2.1 (le champ `srd`), sauf pour les classes,
 * les caractéristiques, les types, les dégâts, les états et les héros d'exemple, qui ont leur table ici.
 */
import type { Carac, Classe, Etat, Fiche, Heros, Monstre, ProfilMonstre, TypeDegats, TypeMonstre } from '../moteur/types'
import { INFOS, NOMS } from '../moteur/fiches'
import { nomEtat, NOMS_ETATS } from '../moteur/combat'
import { NOMS_TYPES } from '../moteur/monstres'
import type { Langue } from './textes'

export const CLASSES_EN: Record<Classe, string> = {
  barbare: 'Barbarian', barde: 'Bard', clerc: 'Cleric', druide: 'Druid', ensorceleur: 'Sorcerer', guerrier: 'Fighter',
  magicien: 'Wizard', moine: 'Monk', occultiste: 'Warlock', paladin: 'Paladin', rodeur: 'Ranger', roublard: 'Rogue',
}

/** Nom des héros d'exemple : on ne traduit que ces noms-là, jamais un nom choisi par le joueur. */
export const EXEMPLES_EN: Record<Classe, string> = {
  barbare: 'Hrodgar', barde: 'Isolde', clerc: 'Anselm', druide: 'Hawthorn', ensorceleur: 'Seraphin', guerrier: 'Brunhild',
  magicien: 'Melusine', moine: 'Columban', occultiste: 'Morgan', paladin: 'Eleanor', rodeur: 'Gawain', roublard: 'Pipistrelle',
}

export const CARACS_EN: Record<Carac, string> = { for: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', sag: 'Wisdom', cha: 'Charisma' }

export const TYPES_EN: Record<TypeMonstre, string> = {
  aberration: 'Aberration', artificiel: 'Construct', bete: 'Beast', celeste: 'Celestial', dragon: 'Dragon', elementaire: 'Elemental', fee: 'Fey',
  fielon: 'Fiend', geant: 'Giant', humanoide: 'Humanoid', monstruosite: 'Monstrosity', 'mort-vivant': 'Undead', plante: 'Plant', vase: 'Ooze',
}

export const DEGATS_EN: Record<TypeDegats, string> = {
  arme: 'weapon', contondant: 'bludgeoning', feu: 'fire', froid: 'cold', force: 'force', radiant: 'radiant', acide: 'acid', poison: 'poison',
  tonnerre: 'thunder', foudre: 'lightning', necrotique: 'necrotic', psychique: 'psychic', elementaire: 'fitting element',
}

export const ETATS_EN: Record<Etat, string> = {
  gene: 'hindered', vise: 'exposed', aTerre: 'prone', empoisonne: 'poisoned', entrave: 'restrained', endormi: 'asleep', effraye: 'frightened',
  esquive: 'on guard', avantage: 'in position', bouclier: 'shield +5', beni: 'blessed', foi: 'faith +2',
  fascine: 'charmed', paralyse: 'paralyzed', aveugle: 'blinded', invisible: 'invisible', aura: 'holy aura', chance: 'lucky strike',
  interdit: 'loses their turn', etourdi: 'stunned', banni: 'banished', domine: 'dominated', confus: 'confused', souleve: 'held back', ralenti: 'slowed', maudit: 'cursed',
  affaibli: 'weakened', illumine: 'illuminated', marque: 'marked', ronge: 'gnawed', arme: 'empowered weapon', armeMagique: 'magic weapon', essaim: 'elementals', chatiment: 'smite ready',
  armure: 'magic armor', hate: 'haste', vol: 'flying', mirage: 'mirror images', sanctuaire: 'sanctuary', epines: 'fire shield', peau: 'resistance', resistance: 'stoneskin',
  isole: 'shielded from breath', rage: 'raging', temeraire: 'reckless', inspire: 'inspired', sacree: 'sacred weapon', abri: 'sheltered', innee: 'innate sorcery', intensifie: 'heightened spell', surcharge: 'overchannel', lien: 'warding bond', sursis: 'death ward', heroisme: 'heroism', auraVie: 'aura of life', espoir: 'hope', rempart: 'rampart', geant: 'giant’s might', enduit: 'coated weapon', antidote: 'antidote', tenu: 'held at bay', libre: 'free', silence: 'silenced', globe: 'globe', antimagie: 'antimagic', esprit: 'closed mind',
}

/** Monstres écrits à la main dont le nom du SRD (« Goblin Warrior ») n'est pas le nom courant. */
const MONSTRES_EN: Record<string, string> = { gobelin: 'Goblin', 'gobelin-archer': 'Goblin archer', 'chef-gobelin': 'Goblin boss' }

export const nomClasse = (c: Classe, l: Langue) => (l === 'fr' ? INFOS[c].nom : CLASSES_EN[c])
export const nomSousClasse = (c: Classe, l: Langue) => (l === 'fr' ? INFOS[c].sousClasse.nom : INFOS[c].sousClasse.srd)
export const nomCarac = (c: Carac, l: Langue) => (l === 'fr' ? NOMS[c] : CARACS_EN[c])
export const nomType = (t: TypeMonstre, l: Langue) => (l === 'fr' ? NOMS_TYPES[t] : TYPES_EN[t])
export const nomEtatEn = (e: Etat, l: Langue) => (l === 'fr' ? NOMS_ETATS[e] : ETATS_EN[e])
/** Nom d'un état pour son porteur : en français, « en fuite » (monstre) ou « effrayé » (héros) ; en anglais, « frightened » pour les deux. */
export const nomEtatDe = (c: Heros | Monstre, e: Etat, l: Langue) => (l === 'fr' ? nomEtat(c, e) : ETATS_EN[e])
export const nomMonstre =(m: Pick<ProfilMonstre, 'id' | 'nom' | 'srd'>, l: Langue) => (l === 'fr' ? m.nom : (MONSTRES_EN[m.id] ?? m.srd))

/** Un héros d'exemple prend son nom anglais ; un nom saisi par le joueur ne change jamais. */
export const nomHeros = (f: Pick<Fiche, 'classe' | 'nom'>, l: Langue) => (l === 'en' && f.nom === INFOS[f.classe].exemple ? EXEMPLES_EN[f.classe] : f.nom)

/** Armes, armures, historiques, dons, sorts… : le nom français, ou celui du SRD. */
export const nomSrd = (x: { nom: string; srd?: string | string[] }, l: Langue) => (l === 'fr' ? x.nom : ([x.srd].flat()[0] ?? x.nom))
/** Espèce : « Dragonborn (Black) » en anglais. */
export const nomEspece = (x: { nom: string; srd: string; lignee?: string }, l: Langue) => (l === 'fr' ? x.nom : x.lignee ? `${x.srd} (${x.lignee})` : x.srd)

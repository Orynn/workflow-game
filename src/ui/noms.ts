/**
 * Noms des données du jeu (classes, héros, monstres, armes, objets…) dans la langue choisie.
 * Le français est celui des données. L'anglais est le nom du SRD 5.2.1 (le champ `srd`), sauf pour les classes,
 * les caractéristiques, les types, les dégâts, les états et les héros d'exemple, qui ont leur table ici.
 */
import { ATTAQUES_EN, ATTAQUES_EN_DE } from '../donnees/attaques-en'
import { DESCRIPTIONS_EN } from '../donnees/descriptions-en'
import CARTES_EN from '../donnees/cartes-en.json'
import { ARMES } from '../moteur/armes'
import type { AttaqueMonstre, Carac, Carte, Classe, Combo, Etat, Fiche, Heros, Monstre, PhaseMonstre, ProfilMonstre, TypeDegats, TypeMonstre } from '../moteur/types'
import { INFOS, NOMS } from '../moteur/fiches'
import { nomEtat, NOMS_ETATS, profilDe } from '../moteur/combat'
import { allureDe, NOMS_TYPES } from '../moteur/monstres'
import { descriptionDeRepli } from '../moteur/monstres-maison'
import { esc, marquerFr } from './html'
import { t, type Cle, type Langue } from './textes'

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
  affaibli: 'weakened', illumine: 'illuminated', marque: 'marked', amorce: 'primed', ronge: 'gnawed', sansSoin: 'healing blocked', arme: 'empowered weapon', armeMagique: 'magic weapon', essaim: 'elementals', chatiment: 'smite ready',
  armure: 'magic armor', hate: 'haste', vol: 'flying', mirage: 'mirror images', sanctuaire: 'sanctuary', epines: 'fire shield', peau: 'resistance', resistance: 'stoneskin',
  armureRongee: 'armor eaten away', armeRongee: 'weapon corroded', possede: 'possessed', etreint: 'grappled', avale: 'swallowed', isole: 'shielded from breath', rage: 'raging', temeraire: 'reckless', inspire: 'inspired', sacree: 'sacred weapon', abri: 'sheltered', innee: 'innate sorcery', intensifie: 'heightened spell', surcharge: 'overchannel', lien: 'warding bond', sursis: 'death ward', heroisme: 'heroism', auraVie: 'aura of life', espoir: 'hope', rempart: 'rampart', geant: 'giant’s might', enduit: 'coated weapon', antidote: 'antidote', tenu: 'held at bay', libre: 'free', silence: 'silenced', globe: 'globe', antimagie: 'antimagic', esprit: 'closed mind',
}

/** Noms anglais des phases des boss, par identifiant de phase (`PhaseMonstre.id`). */
export const PHASES_EN: Record<string, string> = { furie: 'Fury', phylactere: 'Phylactery', brume: 'Mist Form', releve: 'The Dead Rise', sarcophages: 'Open Sarcophagi', blizzard: 'Blizzard', fureur: 'Blazing Rage', givre: 'Frost', danse: 'Dance of Blades', embrasement: 'Conflagration', forge: 'Forge Heart', chaudron: 'Pond Cauldron' }
/** Nom d'une phase dans la langue. */
export const nomPhase = (f: Pick<PhaseMonstre, 'id' | 'nom'>, l: Langue) => (l === 'fr' ? f.nom : PHASES_EN[f.id])

/** Monstres écrits à la main dont le nom du SRD (« Goblin Warrior ») n'est pas le nom courant. */
const MONSTRES_EN: Record<string, string> = { gobelin: 'Goblin', 'gobelin-archer': 'Goblin archer', 'chef-gobelin': 'Goblin boss' }

export const nomClasse = (c: Classe, l: Langue) => (l === 'fr' ? INFOS[c].nom : CLASSES_EN[c])
export const nomSousClasse = (c: Classe, l: Langue) => (l === 'fr' ? INFOS[c].sousClasse.nom : INFOS[c].sousClasse.srd)
export const nomCarac = (c: Carac, l: Langue) => (l === 'fr' ? NOMS[c] : CARACS_EN[c])
export const nomType = (t: TypeMonstre, l: Langue) => (l === 'fr' ? NOMS_TYPES[t] : TYPES_EN[t])
export const nomEtatEn = (e: Etat, l: Langue) => (l === 'fr' ? NOMS_ETATS[e] : ETATS_EN[e])
/** Nom d'un état pour son porteur : en français, « en fuite » (monstre) ou « effrayé » (héros) ; en anglais, « frightened » pour les deux. */
/** Nom anglais d'une amorce, selon son combo. */
export const COMBOS_EN: Record<Combo, string> = { faille: 'open breach', brasier: 'ablaze', sacre: 'holy mark', desequilibre: 'off balance', resonance: 'resonating', spores: 'spore-covered' }
export const nomEtatDe = (c: Heros | Monstre, e: Etat, l: Langue) => (l === 'fr' ? nomEtat(c, e) : e === 'amorce' && c.etats?.amorce?.combo ? COMBOS_EN[c.etats.amorce.combo] : ETATS_EN[e])
/** Un monstre maison garde le nom que le joueur a écrit, dans les deux langues. */
export const nomMonstre = (m: Pick<ProfilMonstre, 'id' | 'nom' | 'srd' | 'maison'>, l: Langue) => (l === 'fr' || m.maison ? m.nom : (MONSTRES_EN[m.id] ?? m.srd))

/** Un héros d'exemple prend son nom anglais ; un nom saisi par le joueur ne change jamais. */
export const nomHeros = (f: Pick<Fiche, 'classe' | 'nom'>, l: Langue) => (l === 'en' && f.nom === INFOS[f.classe].exemple ? EXEMPLES_EN[f.classe] : f.nom)

/**
 * Nom d'un combattant à l'écran. Le moteur garde le nom français dans la partie (« Gobelin 2 ») : on traduit à l'affichage, d'après le profil et le numéro.
 * Un héros d'exemple prend son nom anglais, un nom saisi ne change jamais.
 */
export function nomCombattant(c: Heros | Monstre, l: Langue): string {
  if (l === 'fr') return c.nom
  if (c.camp === 'heros') return nomHeros(c, l)
  const pr = profilDe(c)
  return c.nom.startsWith(pr.nom) ? `${nomMonstre(pr, l)}${c.nom.slice(pr.nom.length)}` : c.nom
}

/** Le nom affiché a-t-il été traduit ? Non pour un nom saisi par le joueur ou un monstre renommé : il reste tel quel, donc français. */
export const nomTraduit = (c: Heros | Monstre, l: Langue) => (c.camp === 'heros' ? nomHeros(c, l) !== c.nom : c.nom.startsWith(profilDe(c).nom) || !!profilDe(c).maison)

/** Le nom anglais d'une attaque (SRD 5.2.1), ou `undefined` s'il manque : le test des données l'interdit. */
export const attaqueEn = (a: Pick<AttaqueMonstre, 'nom'>, pr: Pick<ProfilMonstre, 'id' | 'maison'>): string | undefined =>
  pr.maison ? a.nom : Object.hasOwn(ATTAQUES_EN_DE[pr.id] ?? {}, a.nom) ? ATTAQUES_EN_DE[pr.id][a.nom] : Object.hasOwn(ATTAQUES_EN, a.nom) ? ATTAQUES_EN[a.nom] : undefined

/** Nom d'une attaque dans la langue. Sans correspondance, le nom français reste, marqué pour `balisesFr` (`lang="fr"` en anglais). */
export const nomAttaque = (a: Pick<AttaqueMonstre, 'nom'>, pr: Pick<ProfilMonstre, 'id' | 'maison'>, l: Langue) => (l === 'fr' ? a.nom : (attaqueEn(a, pr) ?? marquerFr(a.nom)))

/** Le texte d'un monstre maison est saisi par le joueur : avant de l'écrire dans du HTML, on l'échappe. Celui du SRD reste tel quel. */
export const protege = (pr: Pick<ProfilMonstre, 'maison'>, texte: string) => (pr.maison ? esc(texte) : texte)

/** Description d'un monstre : écrite à la main (table), ou recomposée en anglais d'après son type, sa puissance et sa façon de se battre. */
export function descriptionDe(pr: ProfilMonstre, l: Langue): string {
  if (l === 'fr') return pr.description
  // Un monstre maison garde le texte du joueur ; sans texte, la phrase de repli est recomposée en anglais comme celle d'un monstre converti.
  if (pr.maison && pr.description !== descriptionDeRepli(pr)) return pr.description
  if (Object.hasOwn(DESCRIPTIONS_EN, pr.id)) return DESCRIPTIONS_EN[pr.id]
  const { allure, n } = allureDe(pr)
  return t(l, 'monstre.description', { type: nomType(pr.type, l), fp: pr.fp, allure: t(l, `monstre.allure.${allure}` as Cle, { n }) })
}

/** Armes, armures, historiques, dons, sorts… : le nom français, ou celui du SRD. */
export const nomSrd = (x: { nom: string; srd?: string | string[] }, l: Langue) => (l === 'fr' ? x.nom : ([x.srd].flat()[0] ?? x.nom))
/** Espèce : « Dragonborn (Black) » en anglais. */
export const nomEspece = (x: { nom: string; srd: string; lignee?: string }, l: Langue) => (l === 'fr' ? x.nom : x.lignee ? `${x.srd} (${x.lignee})` : x.srd)

/** Table des noms anglais des cartes sans nom du SRD (classe, arme, objet, origine), par identifiant de carte. */
export const NOMS_CARTES_EN = CARTES_EN.noms as Record<string, string>

/**
 * Nom anglais d'une carte, ou `undefined` s'il n'y en a pas.
 * Un sort a son nom du SRD (`srd`), un sort inné ou d'objet aussi (`inne`, avec son niveau s'il est lancé plus haut) ;
 * l'attaque de base armée porte le nom de l'arme ; les autres cartes viennent de la table.
 */
export function nomCarteEn(c: Pick<Carte, 'id' | 'nom' | 'srd' | 'inne' | 'maison'>): string | undefined {
  // Une carte maison garde le nom du joueur dans les deux langues : il ne compte pas comme du français.
  if (c.maison) return c.nom
  if (c.srd) return c.srd
  if (c.inne) return `${c.inne}${/ \(niveau (\d+)\)$/.exec(c.nom)?.[0].replace('niveau', 'level') ?? ''}`
  if (c.id.startsWith('base-')) {
    const arme = Object.values(ARMES).find((a) => a.nom === c.nom)
    if (arme) return arme.srd
  }
  return NOMS_CARTES_EN[c.id]
}
/** La carte a un nom anglais : en anglais, son nom ne porte pas `lang="fr"`. */
export const carteTraduite = (c: Pick<Carte, 'id' | 'nom' | 'srd' | 'inne' | 'maison'>, l: Langue) => l === 'en' && nomCarteEn(c) !== undefined
/** Nom d'une carte dans la langue ; sans traduction, le nom français. */
export const nomCarte = (c: Pick<Carte, 'id' | 'nom' | 'srd' | 'inne' | 'maison'>, l: Langue) => (l === 'fr' ? c.nom : (nomCarteEn(c) ?? c.nom))
/** Comme `nomCarte`, mais un nom français au milieu d'une phrase anglaise est borné par `marquerFr`. */
export const nomCarteMarque = (c: Pick<Carte, 'id' | 'nom' | 'srd' | 'inne' | 'maison'>, l: Langue) => (carteTraduite(c, l) ? nomCarte(c, l) : l === 'fr' ? c.nom : marquerFr(c.nom))

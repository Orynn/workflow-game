/**
 * La lecture d'une feuille dans la langue choisie : motifs de feuille illisible et remarques de l'écran d'examen.
 * Le français est le texte écrit par `src/import/messages.ts` ; ici, la table anglaise des mêmes clés et la façon de nommer les données du jeu.
 */
import { ARMES, ARMURES, LAMES } from '../moteur/armes'
import { CARTES } from '../moteur/cartes'
import { DONS, ESPECES } from '../moteur/origines'
import { OBJETS } from '../moteur/objets'
import { formater } from '../moteur/messages'
import type { Message } from '../moteur/types'
import { SEP, texteFrancaisImport } from '../import/messages'
import { CARACS_EN, nomCarte, nomClasse, nomEspece, nomSousClasse, nomSrd } from './noms'
import type { Langue } from './textes'

export const IMPORT_EN: Record<string, string> = {
  'illisible.gros': 'the file is larger than 30 MB.',
  'illisible.pasPdf': 'this is not a PDF. A photo or a scan cannot be read.',
  'illisible.sansChamp': 'this PDF has no filled-in field. A scanned, printed or flattened sheet cannot be read.',
  'illisible.motDePasse': 'this PDF is password-protected.',
  'illisible.abime': 'this PDF is damaged or incomplete.',
  'illisible.inconnue': 'no known value was found. This may not be a character sheet, or its fields have names the game does not know.',
  'import.niveau.choisi': 'Level {ecrit} on the sheet: the character plays at level {niveau}, as you chose.',
  'import.classe.inconnue': 'Class “{classe}” unknown: pick the closest one.',
  'import.classe.choisie': '{lue} on the sheet: the character plays with the {classe} cards, as you chose.',
  'import.multiclasse': 'Multiclassing is not supported: {lue} is kept, at the total level. Class set aside: {autres}.',
  'import.sousclasse': 'Subclass: the game only has the SRD one, “{sous}” for {classe}.',
  'import.pv.zero': 'Current HP is 0 on the sheet: the character starts with full HP.',
  'import.niveau.max': 'Level {lu} brought down to {max}, the game’s maximum.',
  'import.niveau.max.pv': 'Level {lu} brought down to {max}, the game’s maximum: {pvmax} HP instead of {pvlus}.',
  'import.ca.ramenee': 'Armor Class: {lu} changed to {garde}.',
  'import.mod.ramene': 'Modifier ({carac}): {lu} changed to {garde}.',
  'import.pvmax.ramene': 'Maximum HP: {lu} changed to {garde}.',
  'import.pv.ramene': 'Current HP: {lu} changed to {garde}.',
  'import.nom.raccourci': 'Name shortened: “{nom}”.',
  'import.emplacements': 'Spell slots: all available. Lower them if the character has already spent some.',
  'import.paquet': 'Spells in the deck: {liste}. You can change them below.',
  'import.paquet.aucun': 'None of this sheet’s spells has a card at this level: the deck takes the spells the game recommends.',
  'import.paquet.limite': 'The deck is limited to {max} spells at level {niveau}: the highest ones were kept.',
  'import.paquet.ajouts': 'The sheet has only {n} prepared combat {n#spell|spells}: the game added {liste}, which are also in the deck.',
  'import.lignee': 'Lineage not specified for “{espece}”: the game picked “{pris}”. Change it below if needed.',
  'import.dons': 'Feats kept: {liste}.',
  'import.equipement': 'Equipment kept: {liste}. Armor Class stays the sheet’s.',
  'import.arme.unique': 'The game uses only one weapon per combat: you can change it below.',
  'import.sorts.reste': 'Playable spells not in the deck: {liste}.',
  'import.sorts.hauts': 'Spells too high for level {niveau}: {liste}.',
  'import.sorts.sans': 'Spells with no effect in a game combat, or outside the SRD: {liste}.',
  'import.sorts.classe': 'Spells: the {classe} cards do not use any.',
  'import.objets.trop': 'Items set aside (at most three attuned items, one armor, one shield and one kind of ammunition): {liste}.',
  'import.parchemins': 'Scrolls set aside (spell not given, no card, or not on the class list): {liste}.',
  'import.inconnus': 'Outside the SRD, so no effect in the game: {liste}.',
  'import.competences': 'Skills and items with no use in combat: the cards come from the class, level, spells, species, feats and equipment.',
  'import.maitrise': 'Proficiency bonus: +{bonus} on the sheet, +{attendu} at level {ecrit}. The game uses +{pris}.',
  'import.pv.douteux': 'Maximum HP: {lu}, whereas this class has between {min} and {max} at level {niveau} with this Constitution.',
  'import.sorts.hauts.perso': 'Spells too high for this character, who stops at level {plafond}: {liste}.',
  'import.sauvegardes': 'Saving throws: the {classe} class is also proficient in {liste}, which {n#is|are} missing from the sheet.',
}

/** Codes courts des caractéristiques en anglais. */
const CODES_EN: Record<string, string> = { for: 'Str', dex: 'Dex', con: 'Con', int: 'Int', sag: 'Wis', cha: 'Cha' }

function itemEn(item: string): string {
  const i = item.indexOf(':')
  const genre = item.slice(0, i)
  const reste = item.slice(i + 1)
  if (genre === 'k') return nomCarte(CARTES[reste], 'en')
  if (genre === 'c') return CARACS_EN[reste as keyof typeof CARACS_EN]
  if (genre === 'd') return nomSrd(DONS[reste], 'en')
  if (genre === 'arme') { const [a, lame] = reste.split('|'); return `${nomSrd(ARMES[a], 'en')}${lame ? ` (${nomSrd(LAMES[lame], 'en')})` : ''}` }
  if (genre === 'armure') return nomSrd(ARMURES[reste], 'en')
  if (genre === 'bouclier') return 'Shield'
  if (genre === 'objet') { const [id, n] = reste.split('|'); return `${nomSrd(OBJETS[id], 'en')}${Number(n) > 1 ? ` × ${n}` : ''}` }
  if (genre === 'hors') { const j = reste.indexOf('|'); return `${{ espece: 'species', historique: 'background', don: 'feat' }[reste.slice(0, j)]} ${reste.slice(j + 1)}` }
  return reste
}

function valeurEn(v: string | number): string | number {
  if (typeof v === 'number') return v
  const g = /^(tx|cl|sc|es|ca|cc|l):(.*)$/s.exec(v)
  if (!g) return v
  const [, genre, reste] = g
  if (genre === 'tx') return reste
  if (genre === 'cc') return CODES_EN[reste] ?? reste
  if (genre === 'cl') return nomClasse(reste as never, 'en').toLowerCase()
  if (genre === 'sc') return nomSousClasse(reste as never, 'en')
  if (genre === 'es') return nomEspece(ESPECES[reste], 'en')
  if (genre === 'ca') return CARACS_EN[reste as keyof typeof CARACS_EN] ?? reste
  const [max, et] = [Number(reste.split(':')[0]), reste.split(':')[1] === '1']
  const items = reste.split(':').slice(2).join(':')
  const noms = items ? items.split(SEP).map(itemEn) : []
  if (et) return noms.join(' and ')
  return noms.length > max ? `${noms.slice(0, max).join(', ')} and ${noms.length - max} others` : noms.join(', ')
}

/** Texte d'un message de la lecture d'une feuille dans la langue. */
export function texteImport(m: Message, langue: Langue): string {
  if (langue === 'fr') return texteFrancaisImport(m)
  return formater(IMPORT_EN[m.cle], Object.fromEntries(Object.entries(m.params ?? {}).map(([k, v]) => [k, valeurEn(v)])), 'en')
}

/** Intitulé d'un contrôle au SRD : `Controle.nom` est l'intitulé français. */
const INTITULES_EN: Record<string, string> = { Classe: 'Class', 'Sous-classe': 'Subclass', 'Espèce': 'Species', Historique: 'Background', Dons: 'Feats', Sorts: 'Spells', Objets: 'Items' }
export const intituleControle = (nom: string, langue: Langue) => (langue === 'en' ? (INTITULES_EN[nom] ?? nom) : nom)

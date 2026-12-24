/**
 * Messages de la lecture d'une feuille : remarques de l'écran d'examen et motifs de feuille illisible.
 * Comme le journal du moteur, chaque message a une clé, des paramètres et un gabarit français qui donne le texte de référence ;
 * l'interface le traduit à l'affichage (`src/ui/textes-import.ts`).
 *
 * Valeurs : un nombre, un texte de la feuille (laissé tel quel), ou une donnée du jeu écrite avec un préfixe pour être traduite :
 * `cl:` classe, `sc:` sous-classe de cette classe, `es:` espèce, `ca:` caractéristique, `ob:` item d'équipement, `l:` liste, `i:` morceau libre.
 */
import { ARMES, ARMURES, LAMES } from '../moteur/armes'
import { CARTES } from '../moteur/cartes'
import { INFOS } from '../moteur/classes'
import { NOMS } from '../moteur/fiches'
import { formater } from '../moteur/messages'
import { OBJETS } from '../moteur/objets'
import { DONS, ESPECES } from '../moteur/origines'
import type { Message } from '../moteur/types'

type Valeurs = Record<string, string | number>

/** Sépare les morceaux d'une liste (un caractère de contrôle, qui ne figure jamais dans un nom). */
export const SEP = '\u001f'

/** Texte lu sur la feuille : il ne change jamais. */
export const TX = (s: string) => `tx:${s}`
export const CL = (c: string) => `cl:${c}`
export const SC = (c: string) => `sc:${c}`
export const ES = (e: string) => `es:${e}`
export const CA = (c: string) => `ca:${c}`
/** Code court d'une caractéristique : « for », « dex »… en français. */
export const CC = (c: string) => `cc:${c}`
/** Items d'une liste : `k:` carte (par identifiant), `d:` don, `arme:`, `armure:`, `bouclier:`, `objet:id×n`, `texte:` (tel quel). */
export const ITEM = {
  carte: (id: string) => `k:${id}`,
  carac: (c: string) => `c:${c}`,
  don: (id: string) => `d:${id}`,
  arme: (arme: string, lame?: string) => `arme:${arme}${lame ? `|${lame}` : ''}`,
  armure: (id: string) => `armure:${id}`,
  bouclier: () => 'bouclier:',
  objet: (id: string, n: number) => `objet:${id}|${n}`,
  texte: (s: string) => `texte:${s}`,
  /** « espèce X », « historique X », « don X » : `genre` vaut `espece`, `historique` ou `don`. */
  hors: (genre: 'espece' | 'historique' | 'don', nom: string) => `hors:${genre}|${nom}`,
}
/** Liste de morceaux : séparés par des virgules (au plus `max`, puis « et N autres »), ou par « et » si `et`. */
export const liste = (items: string[], o: { max?: number; et?: boolean } = {}) => `l:${o.max ?? 12}:${o.et ? 1 : 0}:${items.join(SEP)}`

export const msg = (cle: string, params?: Valeurs): Message => (params ? { cle, params } : { cle })

/** Gabarits français. */
export const GABARITS_IMPORT: Record<string, string> = {
  // Motifs de feuille illisible
  'illisible.gros': 'le fichier dépasse 30 Mo.',
  'illisible.pasPdf': 'ce n’est pas un PDF. Une photo ou un scan ne peut pas être lu.',
  'illisible.sansChamp': 'ce PDF n’a pas de champ rempli. Une feuille scannée, imprimée ou aplatie ne peut pas être lue.',
  'illisible.motDePasse': 'ce PDF est protégé par un mot de passe.',
  'illisible.abime': 'ce PDF est abîmé ou incomplet.',
  'illisible.inconnue': 'aucune valeur connue n’a été trouvée. Ce n’est peut-être pas une feuille de personnage, ou ses champs ont des noms que le jeu ne connaît pas.',
  // Valeurs changées pour entrer dans le jeu
  'import.niveau.choisi': 'Niveau {ecrit} sur la feuille : le personnage joue au niveau {niveau}, comme vous l’avez choisi.',
  'import.classe.inconnue': 'Classe « {classe} » inconnue : choisissez la plus proche.',
  'import.classe.choisie': '{lue} sur la feuille : le personnage joue avec les cartes de {classe}, comme vous l’avez choisi.',
  'import.multiclasse': 'Multiclassage non géré : {lue} est gardé, au niveau total. Classe laissée de côté : {autres}.',
  'import.sousclasse': 'Sous-classe : le jeu n’a que celle du SRD, « {sous} » pour {classe}.',
  'import.pv.zero': 'PV actuels à 0 sur la feuille : le personnage commence avec tous ses PV.',
  'import.niveau.max': 'Niveau {lu} ramené à {max}, le maximum du jeu.',
  'import.niveau.max.pv': 'Niveau {lu} ramené à {max}, le maximum du jeu : {pvmax} PV au lieu de {pvlus}.',
  'import.ca.ramenee': 'Classe d’armure : {lu} ramené à {garde}.',
  'import.mod.ramene': 'Modificateur ({carac}) : {lu} ramené à {garde}.',
  'import.pvmax.ramene': 'PV maximum : {lu} ramené à {garde}.',
  'import.pv.ramene': 'PV actuels : {lu} ramené à {garde}.',
  'import.nom.raccourci': 'Nom raccourci : « {nom} ».',
  'import.emplacements': 'Emplacements de sorts : tous disponibles. Baissez-les si le personnage en a déjà dépensé.',
  'import.paquet': 'Sorts dans le paquet : {liste}. Vous pouvez en changer plus bas.',
  'import.paquet.aucun': 'Aucun sort de cette feuille n’a de carte à ce niveau : le paquet prend les sorts conseillés par le jeu.',
  'import.paquet.limite': 'Le paquet est limité à {max} sorts au niveau {niveau} : les plus hauts ont été gardés.',
  'import.paquet.ajouts': 'La feuille n’a que {n} sort{n#|s} de combat préparé{n#|s} : le jeu a ajouté {liste}, qui y figurent aussi.',
  'import.lignee': 'Lignée non précisée pour « {espece} » : le jeu a pris « {pris} ». Changez-la plus bas si besoin.',
  'import.dons': 'Dons repris : {liste}.',
  'import.equipement': 'Équipement repris : {liste}. La classe d’armure reste celle de la feuille.',
  'import.arme.unique': 'Le jeu n’utilise qu’une arme par combat : vous pouvez en changer plus bas.',
  // Informations lues que le jeu n'utilise pas
  'import.sorts.reste': 'Sorts jouables mais pas dans le paquet : {liste}.',
  'import.sorts.hauts': 'Sorts trop hauts pour le niveau {niveau} : {liste}.',
  'import.sorts.sans': 'Sorts sans effet dans un combat du jeu, ou hors du SRD : {liste}.',
  'import.sorts.classe': 'Sorts : les cartes de {classe} n’en utilisent pas.',
  'import.objets.trop': 'Objets laissés de côté (trois objets harmonisés, une armure, un bouclier et une sorte de munitions au plus) : {liste}.',
  'import.parchemins': 'Parchemins laissés de côté (sort non précisé, sans carte, ou hors de la liste de la classe) : {liste}.',
  'import.inconnus': 'Hors du SRD, donc sans effet dans le jeu : {liste}.',
  'import.competences': 'Compétences et objets sans usage en combat : les cartes viennent de la classe, du niveau, des sorts, de l’espèce, des dons et de l’équipement.',
  // Valeurs qui ne correspondent pas aux règles
  'import.maitrise': 'Bonus de maîtrise : +{bonus} sur la feuille, +{attendu} au niveau {ecrit}. Le jeu prend +{pris}.',
  'import.pv.douteux': 'PV maximum : {lu}, alors que cette classe en a entre {min} et {max} au niveau {niveau} avec cette Constitution.',
  'import.sorts.hauts.perso': 'Sorts trop hauts pour ce personnage, qui s’arrête au niveau {plafond} : {liste}.',
  'import.sauvegardes': 'Sauvegardes : la classe {classe} maîtrise aussi {liste}, absente{n#|s} de la feuille.',
}

/** Une valeur de message en français (les données du jeu portent leur nom français). */
function valeurFrancaise(v: string | number): string | number {
  if (typeof v === 'number') return v
  const g = /^(tx|cl|sc|es|ca|cc|l):(.*)$/s.exec(v)
  if (!g) return v
  const [, genre, reste] = g
  if (genre === 'cc' || genre === 'tx') return reste
  if (genre === 'cl') return INFOS[reste as keyof typeof INFOS].nom.toLowerCase()
  if (genre === 'sc') return INFOS[reste as keyof typeof INFOS].sousClasse.nom
  if (genre === 'es') return ESPECES[reste].nom
  if (genre === 'ca') return NOMS[reste as keyof typeof NOMS] ?? reste
  const [max, et, items] = [Number(reste.split(':')[0]), reste.split(':')[1] === '1', reste.split(':').slice(2).join(':')]
  const noms = items ? items.split(SEP).map(itemFrancais) : []
  if (et) return noms.join(' et ')
  return noms.length > max ? `${noms.slice(0, max).join(', ')} et ${noms.length - max} autres` : noms.join(', ')
}

function itemFrancais(item: string): string {
  const i = item.indexOf(':')
  const genre = item.slice(0, i)
  const reste = item.slice(i + 1)
  if (genre === 'k') return CARTES[reste].nom
  if (genre === 'c') return NOMS[reste as keyof typeof NOMS]
  if (genre === 'd') return DONS[reste].nom
  if (genre === 'arme') { const [a, lame] = reste.split('|'); return `${ARMES[a].nom}${lame ? ` (${LAMES[lame].nom})` : ''}` }
  if (genre === 'armure') return ARMURES[reste].nom
  if (genre === 'bouclier') return 'Bouclier'
  if (genre === 'objet') { const [id, n] = reste.split('|'); return `${OBJETS[id].nom}${Number(n) > 1 ? ` × ${n}` : ''}` }
  if (genre === 'hors') { const [g, nom] = [reste.slice(0, reste.indexOf('|')), reste.slice(reste.indexOf('|') + 1)]; return `${g === 'espece' ? 'espèce' : g === 'historique' ? 'historique' : 'don'} ${nom}` }
  return reste
}

/** Le texte français d'un message de la lecture d'une feuille. */
export const texteFrancaisImport = (m: Message): string =>
  formater(GABARITS_IMPORT[m.cle], Object.fromEntries(Object.entries(m.params ?? {}).map(([k, v]) => [k, valeurFrancaise(v)])), 'fr')

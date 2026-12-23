import { CARACS, maitrise, NIVEAU_MAX, NOMS, normaliser, nouvelleFiche, pvSelonConstitution } from '../moteur/fiches'
import { BASES, CARTES, sortsConseilles } from '../moteur/cartes'
import { INFOS, lanceur, sortMaximal, sortsMax } from '../moteur/classes'
import type { Carac, Carte, Classe, Fiche, Mods } from '../moteur/types'
import { DONS, ESPECES } from '../moteur/origines'
import { ARMES, ARMURES, LAMES } from '../moteur/armes'
import { OBJETS } from '../moteur/objets'
import { equipementLu, type ObjetLu } from './equipement'
import { classeSrd, cle, donConnu, donDuNom, especeConnue, especeDuNom, historiqueConnu, historiqueDuNom, niveauDuSort, nomDuSort, objetConnu, sortMax, sousClasseConnue, type ClasseSrd } from './srd'

/** Champs remplis d'une feuille : nom du champ dans le PDF, puis texte saisi. */
export type Champs = Record<string, string>

/** Éléments d'une même sorte, comparés aux noms du SRD. */
export interface Controle { nom: string; connus: string[]; absents: string[] }

/** Compte rendu montré au joueur avant d'ajouter le personnage. */
export interface Lecture {
  fichier: string
  /** Identifiants des champs de la fiche absents de la feuille. */
  manquants: string[]
  /** Valeurs changées pour entrer dans le jeu. */
  adaptations: string[]
  /** Classe, espèce, historique, dons, sorts et objets de la feuille, comparés au SRD. */
  controles: Controle[]
  /** Valeurs qui ne correspondent pas aux règles du SRD pour cette classe et ce niveau. */
  douteux: string[]
  /** Informations lues que le jeu n'utilise pas. */
  ignores: string[]
}

export class FeuilleIllisible extends Error {}

const ALIAS = {
  nom: ['charactername', 'charactername2', 'nomdupersonnage', 'nompersonnage', 'charname', 'character', 'personnage', 'name', 'nom'],
  joueur: ['playername', 'nomdujoueur', 'joueur'],
  classe: ['classlevel', 'classlevel2', 'classandlevel', 'classeetniveau', 'classeniveau', 'characterclass', 'class', 'classe'],
  niveau: ['characterlevel', 'level', 'niveau', 'lvl', 'niv'],
  ca: ['ac', 'armorclass', 'armourclass', 'classedarmure', 'ca'],
  pvMax: ['maxhp', 'hpmax', 'hitpointmaximum', 'hitpointsmaximum', 'maxhitpoints', 'maximumhitpoints', 'hitpointmax', 'hitpointsmax', 'hpmaximum', 'pvmax', 'pvmaximum', 'pointsdeviemaximum', 'pointsdeviemax', 'maximumdepointsdevie'],
  pv: ['currenthp', 'hpcurrent', 'currenthitpoints', 'hitpointscurrent', 'hitpointcurrent', 'pvactuels', 'pointsdevieactuels', 'hp', 'hitpoints', 'pv', 'pointsdevie'],
  espece: ['race', 'species', 'espece'],
  historique: ['background', 'historique'],
} as const

const NOMS_CARACS: Record<Carac, string[]> = {
  for: ['str', 'strength', 'for', 'force'],
  dex: ['dex', 'dexterity', 'dexterite'],
  con: ['con', 'constitution'],
  int: ['int', 'intelligence'],
  sag: ['wis', 'wisdom', 'sag', 'sagesse'],
  cha: ['cha', 'charisma', 'charisme'],
}

interface ClasseLue { nom: string; jouee: Classe; attaque?: Carac; srd: ClasseSrd }

/** Les douze classes, avec la classe du jeu la plus proche quand elle n'existe pas encore. */
const CLASSES_LUES: Record<string, ClasseLue> = {}
/** Le premier nom est celui du SRD. */
const declarer = (noms: string[], c: Omit<ClasseLue, 'srd'>) => { for (const n of noms) CLASSES_LUES[n] = { ...c, srd: classeSrd(noms[0])! } }
declarer(['fighter', 'guerrier', 'guerriere'], { nom: 'Guerrier', jouee: 'guerrier' })
declarer(['rogue', 'roublard', 'roublarde'], { nom: 'Roublard', jouee: 'roublard' })
declarer(['cleric', 'clerc', 'clercque'], { nom: 'Clerc', jouee: 'clerc' })
declarer(['wizard', 'magicien', 'magicienne'], { nom: 'Magicien', jouee: 'magicien' })
declarer(['barbarian', 'barbare'], { nom: 'Barbare', jouee: 'barbare' })
declarer(['paladin', 'paladine'], { nom: 'Paladin', jouee: 'paladin' })
declarer(['ranger', 'rodeur', 'rodeuse'], { nom: 'Rôdeur', jouee: 'rodeur' })
declarer(['monk', 'moine', 'moniale'], { nom: 'Moine', jouee: 'moine' })
declarer(['bard', 'barde'], { nom: 'Barde', jouee: 'barde' })
declarer(['druid', 'druide', 'druidesse'], { nom: 'Druide', jouee: 'druide' })
declarer(['sorcerer', 'ensorceleur', 'ensorceleuse'], { nom: 'Ensorceleur', jouee: 'ensorceleur' })
declarer(['warlock', 'occultiste'], { nom: 'Occultiste', jouee: 'occultiste' })

/** Noms français des sorts sur les feuilles, quand ils diffèrent de celui de la carte. */
const AUTRES_NOMS: Record<string, string> = {}
for (const [carte, ...noms] of [
  ['Soins', 'soindesblessures', 'soins'],
  ['Mot de guérison', 'motdeguerison'],
  ['Bénédiction', 'benediction'],
  ['Bouclier de la foi', 'bouclierdelafoi'],
  ['Rayon guide', 'eclairguidant', 'eclairtracant'],
  ['Arme spirituelle', 'armespirituelle'],
  ['Flamme sacrée', 'flammesacree'],
  ['Trait de feu', 'traitdefeu'],
  ['Rayon de givre', 'rayondegivre'],
  ['Projectile magique', 'projectilemagique'],
  ['Mains brûlantes', 'mainsbrulantes'],
  ['Sommeil', 'sommeil'],
  ['Bouclier', 'bouclier'],
  ['Rayon ardent', 'rayonardent'],
  ['Fracas', 'fracassement', 'fracas'],
  ['Toile d’araignée', 'toiledaraignee'],
  ['Esprits gardiens', 'espritsgardiens'],
  ['Mot de guérison de groupe', 'motdeguerisondegroupe'],
  ['Gardien de la foi', 'gardiendelafoi'],
  ['Colonne de flamme', 'colonnedeflamme'],
  ['Soins de groupe', 'soinsdegroupe', 'soindegroupe'],
  ['Guérison', 'guerison'],
  ['Contamination', 'contamination'],
  ['Tempête de feu', 'tempetedefeu'],
  ['Aura sacrée', 'aurasacree', 'aurasainte'],
  ['Guérison de groupe', 'guerisondegroupe'],
  ['Boule de feu', 'bouledefeu'],
  ['Motif hypnotique', 'motifhypnotique'],
  ['Flétrissement', 'fletrissement'],
  ['Invisibilité supérieure', 'invisibilitesuperieure', 'invisibilitesupreme'],
  ['Cône de froid', 'conedefroid'],
  ['Immobilisation de monstre', 'immobilisationdemonstre', 'immobiliserunmonstre'],
  ['Chaîne d’éclairs', 'chainedeclairs'],
  ['Désintégration', 'desintegration'],
  ['Doigt de mort', 'doigtdemort'],
  ['Éclat du soleil', 'eclatdusoleil', 'explosionsolaire'],
  ['Nuée de météores', 'nueedemeteores'],
  ['Mot de pouvoir mortel', 'motdepouvoirmortel'],
]) for (const n of noms) AUTRES_NOMS[n] = cle(carte)

const PAR_NOM = new Map(Object.values(CARTES).filter((c) => c.srd).flatMap((c) => [[cle(c.nom), c], [cle(c.srd!), c]] as const))
/** Carte d'un sort de la feuille, sous son nom français ou anglais. */
export function carteDuNom(nom: string): Carte | undefined {
  const n = cle(sansNote(nom))
  const srd = nomDuSort(nom)
  return PAR_NOM.get(AUTRES_NOMS[n] ?? n) ?? (srd ? PAR_NOM.get(cle(srd)) : undefined)
}

function nombre(texte: string | undefined): number | undefined {
  const m = texte?.replace(/[−–]/g, '-').match(/[+-]?\d+/)
  return m ? Number(m[0]) : undefined
}

/** « Augury [R] » : la marque de rituel ne fait pas partie du nom. */
const sansNote = (s: string) => s.replace(/[([].*$/, '')

const signe = (s: string) => /^\s*[+−–-]\s*\d/.test(s)

/** Modificateur d'une caractéristique, que la feuille donne le score, le modificateur ou les deux, dans un sens ou l'autre. */
function modificateur(lire: (noms: readonly string[]) => string | undefined, carac: Carac): number | undefined {
  const noms = NOMS_CARACS[carac]
  const depuis = (score: number) => Math.floor((score - 10) / 2)
  const seul = lire(noms)
  const mod = lire(noms.flatMap((n) => [`${n}mod`, `${n}modifier`, `mod${n}`, `modifier${n}`, `${n}modificateur`, `modificateur${n}`]))
  const score = lire(noms.flatMap((n) => [`${n}score`, `score${n}`, `${n}abilityscore`]))
  const a = nombre(score ?? seul)
  const b = nombre(mod)
  // Certaines feuilles échangent les deux cases : le score est celui qui explique l'autre.
  if (a !== undefined && b !== undefined && !signe(score ?? seul!)) {
    if (depuis(a) === b) return b
    if (depuis(b) === a) return a
  }
  if (b !== undefined) return signe(mod!) || b <= 5 ? b : depuis(b)
  if (a !== undefined) return signe(score ?? seul!) || (score === undefined && a <= 5) ? a : depuis(a)
  return undefined
}

function lireClasses(texte: string): { lue: ClasseLue | null; nom: string; niveau: number | undefined }[] {
  return texte.split(/[/,;+&|\n]|\bet\b|\band\b/i).map((x) => x.trim()).filter(Boolean).map((x) => {
    const mots = x.replace(/\d+/g, ' ').split(/[^\p{L}]+/u).filter(Boolean)
    const lue = mots.map((m) => CLASSES_LUES[cle(m)]).find(Boolean) ?? null
    return { lue, nom: lue?.nom ?? mots.join(' '), niveau: nombre(x) }
  }).filter((c) => c.nom)
}

/** Dons de l'export : titres « * Tough • PHB-2024 202 » de la partie « === FEATS === », qui continue parfois d'une case à l'autre. */
function lireDons(texte: string): string[] {
  const partie = texte.match(/===\s*(?:FEATS|DONS)\s*===([\s\S]*?)(?:\n\s*===|$)/i)?.[1] ?? ''
  return [...partie.matchAll(/^\s*\*\s+(.+?)(?:\s+•.*)?$/gm)].map((m) => m[1].trim())
    // L'historique range aussi ses hausses de caractéristiques parmi les dons.
    .filter((d) => !/ability score (improvement|increase)s?$/i.test(d))
}

const nombreDObjets = (texte: string | undefined) => Math.max(1, nombre(texte) ?? 1)

/** Objets d'une case libre : un par ligne, ou séparés par des virgules hors parenthèses, avec parfois leur nombre. */
function lireObjets(texte: string): ObjetLu[] {
  const lignes = texte.split(/\n/).map((x) => x.trim()).filter(Boolean)
  return (lignes.length === 1 ? lignes[0].split(/,(?![^(]*\))/) : lignes)
    .map((x) => x.replace(/^[\s•·*-]+/, '').replace(/\.$/, '').trim())
    .map((x) => ({ nom: x.replace(/^\d+\s*[x×]?\s+/i, '').replace(/\s*[x×]\s*\d+$/i, '').trim(), nombre: nombreDObjets(x.match(/^(\d+)\s*[x×]?\s/i)?.[1] ?? x.match(/[x×]\s*(\d+)$/i)?.[1]) }))
    // Ni les pièces ni les phrases.
    .filter(({ nom: x }) => x && x.length <= 50 && !/^(cp|sp|ep|gp|pp|pc|pa|pe|po)\b/i.test(x))
}

/** Début de la ligne du compte rendu qui liste les sorts retenus. */
export const DANS_PAQUET = 'Sorts dans le paquet : '
/** En dessous de ce nombre de sorts de combat préparés, le jeu complète le paquet. */
const SORTS_MIN = 6

const court = (l: string[], max = 12) => (l.length > max ? `${l.slice(0, max).join(', ')} et ${l.length - max} autres` : l.join(', '))

/**
 * Traduit les champs d'une feuille 5.5 en fiche du jeu, avec le détail de ce qui a été adapté ou laissé.
 * `choix` et `niveauChoisi` remplacent la classe et le niveau de la feuille par ceux que le joueur a choisis.
 */
export function interpreter(champs: Champs, fichier: string, choix?: Classe, niveauChoisi?: number): { fiche: Fiche; lecture: Lecture } {
  const parCle = new Map<string, string>()
  // « page1.CharacterName[0] » : le nom complet d'abord, puis sa dernière partie seule.
  const sansRang = (nom: string) => nom.replace(/\[\d+\]/g, '')
  for (const court of [sansRang, (nom: string) => sansRang(nom).split('.').pop()!]) {
    for (const [nom, valeur] of Object.entries(champs)) {
      const v = valeur.trim()
      const k = cle(court(nom))
      if (v && !/^[-–—]+$/.test(v) && !parCle.has(k)) parCle.set(k, v)
    }
  }
  const lire = (noms: readonly string[]) => noms.map((n) => parCle.get(n)).find((v) => v !== undefined)
  const manquants: string[] = []
  const adaptations: string[] = []
  const ignores: string[] = []

  const mods: Partial<Mods> = {}
  for (const c of CARACS) {
    const m = modificateur(lire, c)
    if (m === undefined) manquants.push(c)
    else mods[c] = m
  }
  // Un personnage jamais nommé s'appelle « X's Character » dans l'export : le nom du joueur est plus parlant.
  const joueur = lire(ALIAS.joueur)
  const nomLu = lire(ALIAS.nom)
  const nom = joueur && nomLu && cle(nomLu) === cle(`${joueur}'s Character`) ? joueur : nomLu
  const texteClasse = lire(ALIAS.classe)
  const ca = nombre(lire(ALIAS.ca))
  const pvEcrits = nombre(lire(ALIAS.pvMax))
  const pvLus = pvEcrits !== undefined && pvEcrits > 0 ? pvEcrits : undefined
  if (manquants.length === CARACS.length && !texteClasse && ca === undefined && pvLus === undefined) {
    throw new FeuilleIllisible('aucune valeur connue n’a été trouvée. Ce n’est peut-être pas une feuille de personnage, ou ses champs ont des noms que le jeu ne connaît pas.')
  }

  // Classe et niveau
  // La sous-classe suit parfois entre parenthèses : « Cleric 3 (Life Domain) ».
  const classes = texteClasse ? lireClasses(texteClasse.replace(/\([^)]*\)?/g, ' ')) : []
  const connues = classes.filter((c) => c.lue).sort((a, b) => (b.niveau ?? 0) - (a.niveau ?? 0))
  const principale = connues[0]
  const proche = principale?.lue?.jouee ?? 'guerrier'
  const classe = choix ?? proche
  const niveauEcrit = classes.some((c) => c.niveau) ? classes.reduce((s, c) => s + (c.niveau ?? 0), 0) : nombre(lire(ALIAS.niveau))
  const borner = (n: number) => Math.min(NIVEAU_MAX, Math.max(1, n))
  const corrige = niveauChoisi !== undefined && niveauChoisi !== borner(niveauEcrit ?? 3)
  const niveauLu = corrige ? niveauChoisi : niveauEcrit
  const niveau = borner(niveauLu ?? 3)
  if (corrige && niveauEcrit !== undefined) adaptations.push(`Niveau ${niveauEcrit} sur la feuille : le personnage joue au niveau ${niveau}, comme vous l’avez choisi.`)
  if (!principale) {
    manquants.push('classe')
    if (texteClasse) adaptations.push(`Classe « ${texteClasse.slice(0, 40)} » inconnue : choisissez la plus proche.`)
  } else if (classe !== proche) {
    adaptations.push(`${principale.nom} sur la feuille : le personnage joue avec les cartes de ${INFOS[classe].nom.toLowerCase()}, comme vous l’avez choisi.`)
  }
  if (principale && classes.length > 1) {
    const ecartees = classes.filter((c) => c !== principale).map((c) => c.nom)
    adaptations.push(`Multiclassage non géré : ${principale.nom} est gardé, au niveau total. Classe laissée de côté : ${ecartees.join(', ')}.`)
  }
  if (niveauLu === undefined) manquants.push('niveau')

  // Une classe d'armes légères se bat avec la meilleure de Force et Dextérité ; un lanceur garde sa caractéristique.
  const { armes, attaque: habituelle, sousClasse } = INFOS[classe]
  const autre: Carac = habituelle === 'for' ? 'dex' : 'for'
  const attaque = armes && (mods[autre] ?? -9) > (mods[habituelle] ?? 9) ? autre : habituelle

  if (niveau >= 3) adaptations.push(`Sous-classe : le jeu n’a que celle du SRD, « ${sousClasse.nom} » pour ${INFOS[classe].nom.toLowerCase()}.`)

  // Points de vie
  let pvMax = pvLus
  let pv = nombre(lire(ALIAS.pv))
  // Une case à 0 est presque toujours une case jamais remplie.
  if (pv !== undefined && pv <= 0) {
    adaptations.push('PV actuels à 0 sur la feuille : le personnage commence avec tous ses PV.')
    pv = undefined
  }
  if (niveauLu !== undefined && niveauLu > NIVEAU_MAX) {
    pvMax = pvSelonConstitution(classe, niveau, mods.con ?? INFOS[classe].mods.con)
    adaptations.push(`Niveau ${niveauLu} ramené à ${NIVEAU_MAX}, le maximum du jeu${pvLus === undefined ? '' : ` : ${pvMax} PV au lieu de ${pvLus}`}.`)
    // On garde la même proportion de blessures.
    if (pv !== undefined && pvLus) pv = Math.min(pvMax, Math.ceil((pv / pvLus) * pvMax))
  } else if (pvMax === undefined) {
    manquants.push('pvMax')
    pvMax = pv ?? pvSelonConstitution(classe, niveau, mods.con ?? INFOS[classe].mods.con)
  }
  if (nom === undefined) manquants.push('nom')
  if (ca === undefined) manquants.push('ca')

  const fiche = normaliser({ ...nouvelleFiche(classe, niveau), nom, pvMax, pv, ca, attaque, mods: mods as Mods, emplacements: undefined })
  for (const [libelle, lu, garde] of [['Classe d’armure', ca, fiche.ca], ...CARACS.map((c) => [`Modificateur (${c})`, mods[c], fiche.mods[c]])] as [string, number | undefined, number][]) {
    if (lu !== undefined && lu !== garde) adaptations.push(`${libelle} : ${lu} ramené à ${garde}.`)
  }
  if (pvMax !== fiche.pvMax) adaptations.push(`PV maximum : ${pvMax} ramené à ${fiche.pvMax}.`)
  if (pv !== undefined && pv !== fiche.pv) adaptations.push(`PV actuels : ${pv} ramené à ${fiche.pv}.`)
  if (nom && nom.trim() !== fiche.nom) adaptations.push(`Nom raccourci : « ${fiche.nom} ».`)
  if (lanceur(classe)) adaptations.push('Emplacements de sorts : tous disponibles. Baissez-les si le personnage en a déjà dépensé.')

  // Ce que le jeu ne reprend pas
  const valeurs = (motif: RegExp) => [...new Set([...parCle].filter(([k]) => motif.test(k)).map(([, v]) => v))]
  const sorts = valeurs(/^(spellname\d+|spells1\d{3,4}|sort\d+)$/).filter((s) => !/^=|^\d+$/.test(s))
  let choisis: string[] | undefined
  if (lanceur(classe) && sorts.length) {
    const prepares = new Set([...parCle].filter(([k, v]) => /^spellprepared\d+$/.test(k) && v.toUpperCase() === 'P').map(([k]) => parCle.get(k.replace('prepared', 'name'))))
    const lus = sorts.map((s) => ({ nom: sansNote(s).trim(), carte: carteDuNom(s), pret: !prepares.size || prepares.has(s) || niveauDuSort(s) === 0 }))
    const jouables = lus.filter((s) => s.carte && s.carte.srd !== BASES[classe].srd && s.carte.emplacement <= sortMaximal(classe, niveau))
    const prets = [...new Set(jouables.filter((s) => s.pret).map((s) => s.carte!.id))]
    // Avec trop peu de sorts préparés, on ajoute ceux que le jeu conseille parmi les autres sorts de la feuille.
    const autres = new Set(jouables.map((s) => s.carte!.id))
    const ajouts = prets.length < SORTS_MIN ? sortsConseilles(classe, niveau).filter((id) => autres.has(id) && !prets.includes(id)) : []
    // Au-delà de la limite, les sorts les plus hauts passent d'abord.
    const max = sortsMax(classe, niveau)
    choisis = (prets.length > max ? prets.sort((a, b) => CARTES[b].emplacement - CARTES[a].emplacement) : [...prets, ...ajouts]).slice(0, max)
    const noms = (l: string[]) => court(l.map((id) => CARTES[id].nom), 25)
    const base = lus.filter((s) => s.carte && s.carte.srd === BASES[classe].srd).map(() => BASES[classe].id)
    if (choisis.length) adaptations.push(`${DANS_PAQUET}${noms([...base, ...choisis])}. Vous pouvez en changer plus bas.`)
    else {
      choisis = undefined
      adaptations.push('Aucun sort de cette feuille n’a de carte à ce niveau : le paquet prend les sorts conseillés par le jeu.')
    }
    if (prets.length > max) adaptations.push(`Le paquet est limité à ${max} sorts au niveau ${niveau} : les plus hauts ont été gardés.`)
    if (ajouts.length) adaptations.push(`La feuille n’a que ${prets.length} sort${prets.length > 1 ? 's' : ''} de combat préparé${prets.length > 1 ? 's' : ''} : le jeu a ajouté ${noms(ajouts)}, qui y figurent aussi.`)
    const reste = [...autres].filter((id) => !choisis?.includes(id))
    if (reste.length) ignores.push(`Sorts jouables mais pas dans le paquet : ${noms(reste)}.`)
    const hauts = lus.filter((s) => s.carte && s.carte.emplacement > sortMaximal(classe, niveau))
    if (hauts.length) ignores.push(`Sorts trop hauts pour le niveau ${niveau} : ${court(hauts.map((s) => s.nom))}.`)
    const sans = lus.filter((s) => !s.carte)
    if (sans.length) ignores.push(`Sorts sans effet dans un combat du jeu, ou hors du SRD : ${court(sans.map((s) => s.nom))}.`)
  } else if (sorts.length) ignores.push(`Sorts : les cartes de ${INFOS[classe].nom.toLowerCase()} n’en utilisent pas.`)
  const lesArmes = valeurs(/^(wpnname\d*|weaponname\d*|weapon\d+name|arme\d+|nomarme\d*)$/)
    // L'export range aussi les sorts d'attaque et les mains nues parmi les armes.
    .filter((a) => !/unarmedstrike$/.test(cle(a)) && nomDuSort(a) === undefined && !sorts.some((s) => cle(sansNote(s)) === cle(a)))
  const espece = lire(ALIAS.espece)
  const historique = lire(ALIAS.historique)
  const cases = (motif: RegExp) => [...parCle].filter(([k]) => motif.test(k)).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })).map(([, v]) => v)
  const portes: ObjetLu[] = [
    ...[...parCle].filter(([k]) => /^eqname\d+$/.test(k)).map(([k, v]) => ({ nom: v, nombre: nombreDObjets(parCle.get(k.replace('name', 'qty'))) })),
    ...cases(/equipment|treasure|inventory|^equipement|^inventaire/).flatMap(lireObjets),
  ]
  const objets = [...new Set([...portes.map((o) => o.nom), ...lesArmes])]
  const sousClasses = [...(texteClasse ?? '').matchAll(/\(([^)\d]+)\)?/g)].map((m) => m[1].trim()).filter(Boolean)
  const srdLues = connues.map((c) => c.lue!.srd)
  const capacites = cases(/^feature?s(and)?traits\d*$/).join('\n')
  const lesDons = lireDons(capacites)
  const lue = espece ? especeDuNom(espece, capacites) : undefined
  fiche.espece = lue?.id
  if (lue && !lue.sure) adaptations.push(`Lignée non précisée pour « ${espece} » : le jeu a pris « ${ESPECES[lue.id].nom} ». Changez-la plus bas si besoin.`)
  fiche.historique = historique ? historiqueDuNom(historique) : undefined
  const joues = [...new Set(lesDons.map(donDuNom).filter((x) => x !== undefined))]
  if (joues.length) fiche.dons = joues
  if (joues.length) adaptations.push(`Dons repris : ${joues.map((x) => DONS[x].nom).join(', ')}.`)
  const { equipe, enTrop, parchemins } = equipementLu(lesArmes, portes, ca, fiche.mods.dex, classe)
  Object.assign(fiche, equipe)
  const quantites = new Map<string, number>()
  for (const id of equipe.objets ?? []) quantites.set(id, (quantites.get(id) ?? 0) + 1)
  const repris = [
    ...(equipe.arme ? [`${ARMES[equipe.arme].nom}${equipe.lame ? ` (${LAMES[equipe.lame].nom})` : ''}`] : []),
    ...(equipe.armure ? [ARMURES[equipe.armure].nom] : []), ...(equipe.bouclier ? ['Bouclier'] : []),
    ...[...quantites].map(([id, n]) => `${OBJETS[id].nom}${n > 1 ? ` × ${n}` : ''}`),
  ]
  if (repris.length) adaptations.push(`Équipement repris : ${court(repris, 25)}. La classe d’armure reste celle de la feuille.`)
  if (lesArmes.length > 1) adaptations.push('Le jeu n’utilise qu’une arme par combat : vous pouvez en changer plus bas.')
  if (enTrop.length) ignores.push(`Objets laissés de côté (trois objets harmonisés, une armure, un bouclier et une sorte de munitions au plus) : ${court(enTrop)}.`)
  if (parchemins.length) ignores.push(`Parchemins laissés de côté (sort non précisé, sans carte, ou hors de la liste de la classe) : ${court(parchemins)}.`)
  const controles = ([
    ['Classe', classes.map((c) => c.nom), (n) => connues.some((c) => c.nom === n)],
    ['Sous-classe', sousClasses, (n) => srdLues.some((c) => sousClasseConnue(c, n))],
    ['Espèce', espece ? [espece] : [], especeConnue],
    ['Historique', historique ? [historique] : [], historiqueConnu],
    ['Dons', lesDons, donConnu],
    ['Sorts', sorts.map((s) => sansNote(s).trim()), (n) => niveauDuSort(n) !== undefined || !!carteDuNom(n)],
    ['Objets', objets, objetConnu],
  ] as [string, string[], (nom: string) => boolean][]).filter(([, l]) => l.length)
    .map(([nom, l, connu]) => ({ nom, connus: l.filter(connu), absents: l.filter((x) => !connu(x)) }))

  // Valeurs de la feuille face aux règles, au niveau écrit et non à celui que le joueur a choisi.
  const douteux: string[] = []
  if (niveauEcrit !== undefined && niveauEcrit >= 1 && niveauEcrit <= NIVEAU_MAX) {
    const bonus = nombre(lire(['profbonus', 'proficiencybonus', 'bonusdemaitrise']))
    if (bonus !== undefined && bonus !== maitrise(niveauEcrit)) douteux.push(`Bonus de maîtrise : +${bonus} sur la feuille, +${maitrise(niveauEcrit)} au niveau ${niveauEcrit}. Le jeu prend +${maitrise(niveau)}.`)
    if (principale && connues.length === classes.length && (classes.length === 1 || classes.every((c) => c.niveau))) {
      const niveaux = connues.map((c) => ({ srd: c.lue!.srd, niveau: c.niveau ?? niveauEcrit }))
      if (pvLus !== undefined && mods.con !== undefined) {
        const con = mods.con
        const de = Math.max(...srdLues.map((c) => c.de))
        const min = Math.max(1, Math.min(...srdLues.map((c) => c.de)) + con) + (niveauEcrit - 1) * Math.max(1, 1 + con)
        // Jusqu'à 3 PV de plus par niveau avec une espèce, un don ou une sous-classe.
        const max = niveaux.reduce((s, c) => s + c.niveau * c.srd.de, 0) + niveauEcrit * (Math.max(1 - de, con) + 3)
        if (pvLus < min || pvLus > max) douteux.push(`PV maximum : ${pvLus}, alors que cette classe en a entre ${min} et ${max} au niveau ${niveauEcrit} avec cette Constitution.`)
      }
      const plafonds = niveaux.map((c) => sortMax(c.srd, c.niveau))
      // Une espèce ou un don apporte des sorts jusqu'au niveau 2 ; une sous-classe de guerrier ou de roublard, jusqu'au niveau 4.
      const plafond = Math.max(2, ...plafonds, ...niveaux.map((c) => (c.srd.sorts ? 0 : Math.ceil(c.niveau / 6))))
      const tropHauts = plafonds.some(Boolean) ? sorts.filter((s) => (niveauDuSort(s) ?? 0) > plafond) : []
      if (tropHauts.length) douteux.push(`Sorts trop hauts pour ce personnage, qui s’arrête au niveau ${plafond} : ${court(tropHauts)}.`)
    }
    const maitrisees = CARACS.filter((c) => lire(NOMS_CARACS[c].map((n) => `${n}prof`)))
    const oubliees = classes.length === 1 && principale && maitrisees.length ? principale.lue!.srd.sauvegardes.filter((c) => !maitrisees.includes(c)) : []
    if (oubliees.length) douteux.push(`Sauvegardes : la classe ${principale.nom} maîtrise aussi ${oubliees.map((c) => NOMS[c]).join(' et ')}, absente${oubliees.length > 1 ? 's' : ''} de la feuille.`)
  }
  const inconnus = [...(espece && !lue ? [`espèce ${espece}`] : []), ...(historique && !fiche.historique ? [`historique ${historique}`] : []), ...lesDons.filter((x) => !donDuNom(x)).map((x) => `don ${x}`)]
  if (inconnus.length) ignores.push(`Hors du SRD, donc sans effet dans le jeu : ${court(inconnus)}.`)
  ignores.push('Compétences et objets sans usage en combat : les cartes viennent de la classe, du niveau, des sorts, de l’espèce, des dons et de l’équipement.')
  if (choisis) fiche.sorts = choisis
  return { fiche, lecture: { fichier, manquants, adaptations, controles, douteux, ignores } }
}

import { CARACS, INFOS, NIVEAU_MAX, normaliser, nouvelleFiche, pvSelonConstitution } from '../moteur/fiches'
import { BASES, cartesDe } from '../moteur/cartes'
import type { Carac, Classe, Fiche, Mods } from '../moteur/types'

/** Champs remplis d'une feuille : nom du champ dans le PDF, puis texte saisi. */
export type Champs = Record<string, string>

/** Compte rendu montré au joueur avant d'ajouter le personnage. */
export interface Lecture {
  fichier: string
  /** Identifiants des champs de la fiche absents de la feuille. */
  manquants: string[]
  /** Valeurs changées pour entrer dans le jeu. */
  adaptations: string[]
  /** Informations lues que le jeu n'utilise pas. */
  ignores: string[]
}

export class FeuilleIllisible extends Error {}

/** « CLASS  LEVEL », « Classe et niveau » : seuls comptent les lettres et les chiffres. */
const cle = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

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

interface ClasseLue { nom: string; jouee: Classe; attaque?: Carac }

/** Les douze classes, avec la classe du jeu la plus proche quand elle n'existe pas encore. */
const CLASSES_LUES: Record<string, ClasseLue> = {}
const declarer = (noms: string[], c: ClasseLue) => { for (const n of noms) CLASSES_LUES[n] = c }
declarer(['fighter', 'guerrier', 'guerriere'], { nom: 'Guerrier', jouee: 'guerrier' })
declarer(['rogue', 'roublard', 'roublarde'], { nom: 'Roublard', jouee: 'roublard' })
declarer(['cleric', 'clerc', 'clercque'], { nom: 'Clerc', jouee: 'clerc' })
declarer(['wizard', 'magicien', 'magicienne'], { nom: 'Magicien', jouee: 'magicien' })
declarer(['barbarian', 'barbare'], { nom: 'Barbare', jouee: 'guerrier' })
declarer(['paladin', 'paladine'], { nom: 'Paladin', jouee: 'guerrier' })
declarer(['ranger', 'rodeur', 'rodeuse'], { nom: 'Rôdeur', jouee: 'roublard' })
declarer(['monk', 'moine', 'moniale'], { nom: 'Moine', jouee: 'roublard' })
declarer(['bard', 'barde'], { nom: 'Barde', jouee: 'clerc', attaque: 'cha' })
declarer(['druid', 'druide', 'druidesse'], { nom: 'Druide', jouee: 'clerc' })
declarer(['sorcerer', 'ensorceleur', 'ensorceleuse'], { nom: 'Ensorceleur', jouee: 'magicien', attaque: 'cha' })
declarer(['warlock', 'occultiste'], { nom: 'Occultiste', jouee: 'magicien', attaque: 'cha' })

/** Sorts des feuilles qui existent comme cartes ou attaques de base. */
const SORTS: Record<string, [Classe, string]> = {}
for (const [classe, carte, ...noms] of [
  ['clerc', 'Soins', 'curewounds', 'soindesblessures', 'soins'], ['clerc', 'Mot de guérison', 'healingword', 'motdeguerison'], ['clerc', 'Bénédiction', 'bless', 'benediction'],
  ['clerc', 'Bouclier de la foi', 'shieldoffaith', 'bouclierdelafoi'], ['clerc', 'Rayon guide', 'guidingbolt', 'eclairguidant', 'eclairtracant'], ['clerc', 'Arme spirituelle', 'spiritualweapon', 'armespirituelle'],
  ['clerc', 'Flamme sacrée', 'sacredflame', 'flammesacree'], ['magicien', 'Trait de feu', 'firebolt', 'traitdefeu'], ['magicien', 'Rayon de givre', 'rayoffrost', 'rayondegivre'],
  ['magicien', 'Projectile magique', 'magicmissile', 'projectilemagique'], ['magicien', 'Mains brûlantes', 'burninghands', 'mainsbrulantes'], ['magicien', 'Sommeil', 'sleep', 'sommeil'],
  ['magicien', 'Bouclier', 'shield', 'bouclier'], ['magicien', 'Rayon ardent', 'scorchingray', 'rayonardent'], ['magicien', 'Fracas', 'shatter', 'fracassement', 'fracas'], ['magicien', 'Toile d’araignée', 'web', 'toiledaraignee'],
  ['clerc', 'Esprits gardiens', 'spiritguardians', 'espritsgardiens'], ['clerc', 'Mot de guérison de groupe', 'masshealingword', 'motdeguerisondegroupe'], ['clerc', 'Gardien de la foi', 'guardianoffaith', 'gardiendelafoi'],
  ['clerc', 'Colonne de flamme', 'flamestrike', 'colonnedeflamme'], ['clerc', 'Soins de groupe', 'masscurewounds', 'soinsdegroupe', 'soindegroupe'], ['clerc', 'Guérison', 'heal', 'guerison'], ['clerc', 'Contamination', 'harm', 'contamination'],
  ['clerc', 'Tempête de feu', 'firestorm', 'tempetedefeu'], ['clerc', 'Aura sacrée', 'holyaura', 'aurasacree', 'aurasainte'], ['clerc', 'Guérison de groupe', 'massheal', 'guerisondegroupe'],
  ['magicien', 'Boule de feu', 'fireball', 'bouledefeu'], ['magicien', 'Motif hypnotique', 'hypnoticpattern', 'motifhypnotique'], ['magicien', 'Flétrissement', 'blight', 'fletrissement'],
  ['magicien', 'Invisibilité supérieure', 'greaterinvisibility', 'invisibilitesuperieure', 'invisibilitesupreme'], ['magicien', 'Cône de froid', 'coneofcold', 'conedefroid'], ['magicien', 'Immobilisation de monstre', 'holdmonster', 'immobilisationdemonstre', 'immobiliserunmonstre'],
  ['magicien', 'Chaîne d’éclairs', 'chainlightning', 'chainedeclairs'], ['magicien', 'Désintégration', 'disintegrate', 'desintegration'], ['magicien', 'Doigt de mort', 'fingerofdeath', 'doigtdemort'],
  ['magicien', 'Éclat du soleil', 'sunburst', 'eclatdusoleil', 'explosionsolaire'], ['magicien', 'Nuée de météores', 'meteorswarm', 'nueedemeteores'], ['magicien', 'Mot de pouvoir mortel', 'powerwordkill', 'motdepouvoirmortel'],
] as [Classe, string, ...string[]][]) for (const n of noms) SORTS[n] = [classe, carte]

function nombre(texte: string | undefined): number | undefined {
  const m = texte?.replace(/[−–]/g, '-').match(/[+-]?\d+/)
  return m ? Number(m[0]) : undefined
}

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
  } else if (principale.nom !== INFOS[classe].nom) {
    adaptations.push(`${principale.nom} n’existe pas encore dans le jeu : le personnage joue avec les cartes de ${INFOS[classe].nom.toLowerCase()}. Vous pouvez choisir une autre classe.`)
  }
  if (principale && classes.length > 1) {
    const ecartees = classes.filter((c) => c !== principale).map((c) => c.nom)
    adaptations.push(`Multiclassage non géré : ${principale.nom} est gardé, au niveau total. Classe laissée de côté : ${ecartees.join(', ')}.`)
  }
  if (niveauLu === undefined) manquants.push('niveau')

  // Une classe d'armes légères se bat avec la meilleure de Force et Dextérité ; un lanceur garde sa caractéristique.
  const armes = classe === 'guerrier' || classe === 'roublard'
  const habituelle = (INFOS[classe].lanceur && principale?.lue?.attaque) || INFOS[classe].attaque
  const autre: Carac = habituelle === 'for' ? 'dex' : 'for'
  const attaque = armes && (mods[autre] ?? -9) > (mods[habituelle] ?? 9) ? autre : habituelle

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
  if (INFOS[classe].lanceur) adaptations.push('Emplacements de sorts : tous disponibles. Baissez-les si le personnage en a déjà dépensé.')

  // Ce que le jeu ne reprend pas
  const valeurs = (motif: RegExp) => [...new Set([...parCle].filter(([k]) => motif.test(k)).map(([, v]) => v))]
  const sorts = valeurs(/^(spellname\d+|spells1\d{3,4}|sort\d+)$/).filter((s) => !/^=|^\d+$/.test(s))
  const cartes = new Set<string>()
  // Certaines cartes quittent le paquet quand de meilleures les remplacent, d'autres n'y sont pas encore.
  const paquet = new Set([BASES[classe], ...cartesDe(classe, niveau)].map((c) => c.nom))
  const perdus = sorts.filter((s) => {
    const c = SORTS[cle(s.replace(/[([].*$/, ''))]
    if (c?.[0] !== classe || !paquet.has(c[1])) return true
    cartes.add(c[1])
    return false
  })
  if (cartes.size) adaptations.push(`Sorts qui ont leur carte dans le jeu : ${court([...cartes])}.`)
  if (perdus.length) ignores.push(`Sorts sans carte pour cette classe à ce niveau : ${court(perdus)}.`)
  const lesArmes = valeurs(/^(wpnname\d*|weaponname\d*|weapon\d+name|arme\d+|nomarme\d*)$/)
    // L'export range aussi les sorts d'attaque et les mains nues parmi les armes.
    .filter((a) => !/^unarmedstrike$/.test(cle(a)) && !SORTS[cle(a)] && !sorts.some((s) => cle(s.replace(/[([].*$/, '')) === cle(a)))
  if (lesArmes.length) ignores.push(`Armes : ${court(lesArmes)}. Les dégâts viennent des cartes de la classe.`)
  const origine = [lire(ALIAS.espece), lire(ALIAS.historique)].filter((x) => x !== undefined)
  if (origine.length) ignores.push(`Espèce et historique : ${origine.join(', ')}.`)
  ignores.push('Sous-classe, dons, compétences, équipement et capacités spéciales : le paquet de cartes dépend seulement de la classe et du niveau.')
  return { fiche, lecture: { fichier, manquants, adaptations, ignores } }
}

// Mode campagne : le même groupe traverse huit étapes. Tout est pur : chaque fonction rend une nouvelle campagne, et le hasard
// hors combat vient de la graine de la campagne (jamais de `Math.random`).
import { reporter } from './combat'
import { emplacementsMax, INFOS } from './classes'
import { cartesProposees, CARTES } from './cartes'
import { CARTES_PLUS_MAX, NIVEAU_MAX, normaliser, peutPrendre, recevoirObjet, reposLong, suivreConseils } from './fiches'
import { EVENEMENTS, type GainEvenement } from './evenements'
import { alea, melanger } from './hasard'
import { BOSS_DE_RECIT_SEUL, composer, type Difficulte, difficulte, MONSTRES, MONSTRES_MAX, PROFILS, RENCONTRES, type Rencontre } from './monstres'
import { OBJETS } from './objets'
import { rareteDe, type Rarete } from './raretes'
import { estMaison, lireCampagnesMaison, validerCampagne, versRecit, type CampagneMaison } from './campagnes-maison'
import { groupeAdmis, recitDe, rencontreDeRecit, type CombatParcours, type IdCampagne, type Recit } from './recits'
import type { Terrain } from './terrain'
import type { Fiche, Partie } from './types'

/** Toutes les valeurs de la campagne, à régler ici. */
export const REGLES = {
  etapes: 8,
  /** Groupe de départ : de 1 à `groupeMax` héros. */
  groupeMax: 4,
  /** Repos pour toute la campagne. */
  courts: 2,
  longs: 1,
  /** Un repos long de plus est offert quand on quitte cette étape. */
  longOffertApres: 4,
  /** Part des PV max rendue par un repos court (arrondie à l'inférieur). */
  partCourt: 0.5,
  /** Le groupe gagne un niveau après chacune de ces étapes. */
  niveauApres: [2, 4, 6],
  /** Objets proposés après un combat « modérée » et « élevée ». */
  butinModeree: 3,
  butinElevee: 4,
  /** Parchemins au plus dans un butin : ils sont si nombreux dans le SRD qu'ils prendraient presque toute la place. */
  parcheminsMax: 1,
  /** Les deux chemins d'une étape, dans l'ordre. */
  difficultes: ['modérée', 'élevée'] as const,
  /** Boss d'une histoire : le groupe y arrive après sept étapes de repos, d'objets et de cartes gagnées. */
  difficulteBoss: 'extrême' as Difficulte,
  /** Or gagné après un combat : cette valeur × le niveau moyen du groupe (pas après le combat final). */
  or: { modérée: 15, élevée: 25 } as Record<'modérée' | 'élevée', number>,
  /** Prix d'un objet : cette valeur × le niveau moyen du groupe. */
  prix: { commun: 10, 'peu-commun': 25, rare: 60, 'tres-rare': 150, legendaire: 400, artefact: 400 } as Record<Rarete, number>,
  /** Objets en vente chez le marchand. */
  boutique: 4,
  /** Les choix de cartes ont lieu après ces étapes, une fois le niveau monté (`niveauApres`). */
  cartesApres: [2, 4, 6],
  /** Cartes proposées à chaque héros. */
  cartesProposees: 3,
  /** Les étapes où l'un des deux chemins est une étape sans combat. */
  sansCombat: [3, 5, 7],
  /** DD des choix d'un événement. */
  dd: { facile: 10, difficile: 14 },
  /** Événement réussi : or gagné (× le niveau moyen). Raté : or perdu (× le niveau moyen), part des PV max perdue (jamais sous 1 PV). */
  evenement: { orGain: 20, orPerte: 10, partPv: 0.25 },
  /** Sanctuaire : part des PV max d'un héros ramené à la vie. */
  partPriere: 0.5,
  /** Or au plus : pour rester dans des bornes sûres. */
  orMax: 99999,
}

/** Les genres d'une étape. Un combat, ou une étape sans combat. */
export type Genre = 'combat' | 'marchand' | 'sanctuaire' | 'evenement'
export const GENRES: Genre[] = ['combat', 'marchand', 'sanctuaire', 'evenement']
const SANS_COMBAT: Genre[] = ['marchand', 'sanctuaire', 'evenement']

export type Moment = 'ouverture' | 'chemin' | 'combat' | 'butin' | 'niveau' | 'cartes' | 'marchand' | 'sanctuaire' | 'evenement' | 'defaite' | 'fin'
const MOMENTS: Moment[] = ['ouverture', 'chemin', 'combat', 'butin', 'niveau', 'cartes', 'marchand', 'sanctuaire', 'evenement', 'defaite', 'fin']

export interface Chemin {
  /** Une étape sans combat n'a ni rencontre (vide) ni monstres. */
  genre: Genre
  rencontre: string
  /** « extrême » : seulement le boss d'une histoire. */
  difficulte: 'modérée' | 'élevée' | 'extrême'
  monstres: string[]
  boss?: true
}
/** `choisi` : l'objet que le joueur a pris et qui attend son héros. */
export interface Butin { objets: string[]; choisi: string | null }
/** Les objets du marchand qui restent en vente ; `choisi` : celui que le joueur veut acheter et qui attend son héros. */
export interface Boutique { objets: string[]; choisi: string | null }
/** Les cartes proposées à un héros : il en prend une, ou aucune. */
export interface ChoixCarte { heros: string; propositions: string[] }
/** Ce que gagne un héros à la montée de niveau. */
export interface Montee { id: string; de: number; a: number; pv: number; emplacements: number }
/** Ce que l'événement a donné ou coûté : `valeur` est l'or, les PV, ou 1 pour un objet ou une carte à prendre. */
export interface ResultatEvenement { reussi: boolean; effet: 'or' | 'objet' | 'carte' | 'pv'; valeur: number }
/** L'événement de l'étape : tant que le joueur n'a rien tenté, seul `id` est connu. Le jet est enregistré dès qu'il est tiré. */
export interface EvenementEnCours { id: string; choix: number | null; heros: string | null; jet: number | null; total: number | null; resultat: ResultatEvenement | null }
export interface Bilan {
  combats: number; manches: number; objets: string[]; niveaux: number
  orGagne: number; orDepense: number
  /** Cartes gagnées, par identifiant de carte. */
  cartes: string[]
  sansCombat: number
  /** Nombre de fois où chaque héros est tombé à 0 PV en combat, par identifiant. */
  chutes: Record<string, number>
}

export interface Campagne {
  /** L'histoire choisie, ou `libre`. */
  id: IdCampagne
  graine: number
  /** De 1 à `REGLES.etapes`. */
  etape: number
  moment: Moment
  /** Copies des fiches de l'accueil, qui suivent la campagne. */
  heros: Fiche[]
  /** Héros morts, hors combat jusqu'au prochain repos long. */
  morts: string[]
  /** État du groupe au début du combat en cours, pour la seconde chance. */
  avant: Fiche[] | null
  chemins: Chemin[]
  /** Chemin pris à cette étape. */
  choisi: number | null
  butin: Butin | null
  montees: Montee[]
  /** Pièces d'or du groupe. */
  or: number
  /** Le genre de chacune des huit étapes, tiré à la création : `combat` partout sauf aux étapes de `REGLES.sansCombat`. */
  genres: Genre[]
  /** Choix de cartes en attente, un par héros. */
  cartes: ChoixCarte[]
  boutique: Boutique | null
  evenement: EvenementEnCours | null
  /** Événements déjà vus dans la campagne : on ne les rejoue pas. */
  evenements: string[]
  repos: { courts: number; long: number }
  secondeChance: boolean
  /** Choisi au départ, pour toute la campagne : un meneur joue les monstres de chaque combat. Absent : l'ordinateur. */
  meneur?: true
  /** Campagne maison : la copie de sa définition, gardée pour toute la partie. La modifier ou la supprimer ensuite ne change pas la partie. */
  maison?: CampagneMaison
  bilan: Bilan
  issue?: 'victoire' | 'defaite'
}

const copie = <T>(x: T): T => structuredClone(x)
const niveauxDe = (heros: Fiche[]) => heros.map((f) => f.niveau)

/** Source de hasard dérivée de la graine de la campagne et de repères (étape, usage) : la même suite donne toujours la même source. */
function semer(graine: number, ...reperes: number[]): { graine: number } {
  const s = { graine: graine | 0 }
  for (const r of reperes) {
    s.graine = (s.graine ^ Math.imul(r + 1, 0x9e3779b1)) | 0
    alea(s)
  }
  return s
}

// ---------- Chemins ----------

/** Le monstre à phases le plus fort que le groupe peut affronter (au plus « élevée »), sinon rien. */
function bossAPhases(niveaux: number[]): string | undefined {
  return MONSTRES.filter((m) => m.phases?.length && !BOSS_DE_RECIT_SEUL.includes(m.id) && ['modérée', 'élevée'].includes(difficulte(niveaux, [m.id]))).sort((a, b) => b.xp - a.xp || a.id.localeCompare(b.id))[0]?.id
}

/** L'histoire que joue la campagne : celle du jeu, ou la copie maison ; `undefined` pour la campagne libre. */
export const recitDeCampagne = (c: Pick<Campagne, 'id' | 'maison'>): Recit | undefined => (c.maison ? versRecit(c.maison) : recitDe(c.id))

/** Combat final d'une histoire : son boss, complété par les renforts de sa rencontre. */
function bossDuRecit(recit: Recit, niveaux: number[]): Chemin {
  const { boss } = recit
  const rencontre = rencontreDeRecit(recit, boss.rencontre)!
  const palier = rencontre.paliers.find((p) => p.noyaux.some((n) => n.includes(boss.monstre)))!
  const monstres = composer({ ...rencontre, paliers: [{ ...palier, noyaux: [[boss.monstre]], renforts: boss.renforts ?? palier.renforts }] }, niveaux, REGLES.difficulteBoss)
  return { genre: 'combat', rencontre: boss.rencontre, difficulte: difficulte(niveaux, monstres) === 'extrême' ? 'extrême' : 'élevée', monstres, boss: true }
}

/** Combat final : le boss de l'histoire, ou dans une campagne libre un monstre à phases si le niveau du groupe en permet un, sinon la rencontre « dragon » (son noyau le plus fort, complété jusqu'à « élevée »). */
export function cheminBoss(niveaux: number[], recit?: Recit): Chemin {
  if (recit) return bossDuRecit(recit, niveaux)
  const phases = bossAPhases(niveaux)
  if (phases) return { genre: 'combat', rencontre: RENCONTRES.find((r) => r.paliers.some((p) => p.noyaux.some((n) => n.includes(phases))))?.id ?? 'dragon', difficulte: 'élevée', monstres: [phases], boss: true }
  const dragon = RENCONTRES.find((r) => r.id === 'dragon')!
  return { genre: 'combat', rencontre: 'dragon', difficulte: 'élevée', monstres: composer(dragon, niveaux, 'élevée'), boss: true }
}

/** Les deux combats au choix d'une étape de 1 à 7, ou le boss de l'étape 8. Jamais deux fois la même rencontre, ni une de celles proposées à l'étape d'avant. `prepares` : l'étape d'avant était sans combat, les ennemis ont eu le temps de s'organiser et les deux combats sont « élevée ». */
export function cheminsDe(graine: number, etape: number, niveaux: number[], precedents: string[] = [], genre: Genre = 'combat', prepares = false, recit?: Recit): Chemin[] {
  if (etape >= REGLES.etapes) return [cheminBoss(niveaux, recit)]
  if (recit?.parcours) return cheminsDuParcours(recit.parcours[etape - 1] ?? [], niveaux, genre, prepares)
  const pool: Rencontre[] = recit?.rencontres ?? RENCONTRES
  const libres = pool.filter((r) => !precedents.includes(r.id))
  const tirees = melanger(semer(graine, etape, 0), libres.length >= 2 ? libres : pool)
  // Une histoire dont les troupes ont une famille (marais, fées) propose une troupe de chaque famille.
  const deux = [tirees[0], tirees.slice(1).find((r) => !tirees[0].famille || r.famille !== tirees[0].famille) ?? tirees[1]]
  const combats = deux.map((r, i): Chemin => {
    const difficulte = prepares ? 'élevée' : REGLES.difficultes[i]
    return { genre: 'combat', rencontre: r.id, difficulte, monstres: composer(r, niveaux, difficulte) }
  })
  // Une étape sans combat : un combat « modérée » d'un côté, l'étape sans combat de l'autre.
  return genre === 'combat' ? combats : [combats[0], { genre, rencontre: '', difficulte: REGLES.difficultes[0], monstres: [] }]
}

/** Les chemins d'une étape de campagne maison : ses combats fixes. Une troupe du jeu est composée pour le niveau du groupe (« modérée » puis « élevée »), une rencontre maison garde ses monstres. */
function cheminsDuParcours(parcours: CombatParcours[], niveaux: number[], genre: Genre, prepares: boolean): Chemin[] {
  const combats = parcours.map(({ rencontre, fixe }, i): Chemin => {
    const difficulte = prepares ? 'élevée' : REGLES.difficultes[i]
    return { genre: 'combat', rencontre: rencontre.id, difficulte, monstres: fixe ? [...rencontre.paliers[0].noyaux[0]] : composer(rencontre, niveaux, difficulte) }
  })
  const sans: Chemin = { genre, rencontre: '', difficulte: REGLES.difficultes[0], monstres: [] }
  return genre === 'combat' ? [combats[0], combats[1] ?? combats[0]] : [combats[0], sans]
}

/** Le genre des huit étapes : trois étapes sans combat, de trois genres différents, dans un ordre tiré avec la graine. */
export function genresDe(graine: number): Genre[] {
  const tires = melanger(semer(graine, 99), SANS_COMBAT)
  return Array.from({ length: REGLES.etapes }, (_, i) => (REGLES.sansCombat.includes(i + 1) ? tires[REGLES.sansCombat.indexOf(i + 1)] ?? 'combat' : 'combat'))
}

// ---------- Départ ----------

/** Une campagne qui commence : des copies des fiches, après un repos long. Les fiches d'origine ne bougent pas. Une histoire commence par son ouverture et refuse un groupe hors de sa plage de niveaux. */
export function nouvelleCampagne(fiches: Fiche[], graine: number, id: IdCampagne = 'libre', meneur = false, maison?: CampagneMaison): Campagne {
  // Les cartes maison restent à l'accueil : les héros d'une campagne ne les emportent pas.
  const heros = fiches.filter((f) => f.pv > 0).slice(0, REGLES.groupeMax).map((f) => { const { cartesMaison: _maison, ...sans } = copie(f); return reposLong(sans) })
  if (!heros.length) throw new Error('Aucun héros en état de combattre.')
  // Une campagne maison garde une copie de sa définition : c'est elle qui se joue, pas la définition du joueur.
  const copieMaison = maison ? copie(maison) : undefined
  const recit = copieMaison ? versRecit(copieMaison) : recitDe(id)
  if (recit && !groupeAdmis(recit, heros)) throw new Error('Niveaux du groupe hors de la campagne.')
  const genres = genresDe(graine)
  // Une campagne maison sans ouverture écrite commence tout de suite par son premier lieu.
  const ouverture = recit && !(copieMaison && !copieMaison.ouverture.trim())
  return {
    id: (copieMaison?.id as IdCampagne | undefined) ?? id, graine: graine | 0, etape: 1, moment: ouverture ? 'ouverture' : 'chemin', heros, morts: [], avant: null, chemins: cheminsDe(graine, 1, niveauxDe(heros), [], genres[0], false, recit), choisi: null, butin: null, montees: [],
    or: 0, genres, cartes: [], boutique: null, evenement: null, evenements: [],
    repos: { courts: REGLES.courts, long: REGLES.longs }, secondeChance: true, bilan: { combats: 0, manches: 0, objets: [], niveaux: 0, orGagne: 0, orDepense: 0, cartes: [], sansCombat: 0, chutes: {} },
    ...(meneur && { meneur: true as const }),
    ...(copieMaison && { maison: copieMaison }),
  }
}

/** L'ouverture est lue : le premier chemin s'affiche. */
export const commencer = (c: Campagne): Campagne => (c.moment === 'ouverture' ? { ...c, moment: 'chemin' } : c)

export const vivants = (c: Campagne) => c.heros.filter((f) => !c.morts.includes(f.id) && f.pv > 0)

// ---------- Chemin et repos ----------

/** Le joueur prend un des chemins : le combat peut commencer. */
export function choisirChemin(c: Campagne, i: number): Campagne {
  const x = c.chemins[i]
  if (c.moment !== 'chemin' || !x || !vivants(c).length) return c
  const pris = { ...c, choisi: i }
  if (x.genre === 'combat') return { ...pris, moment: 'combat', avant: copie(c.heros) }
  if (x.genre === 'marchand') {
    const objets = objetsPourGroupe(c.heros, true, REGLES.boutique, c.graine, c.etape, 3)
    // Rien à vendre : l'étape passe.
    return objets.length ? { ...pris, moment: 'marchand', boutique: { objets, choisi: null } } : avancer(pris)
  }
  if (x.genre === 'sanctuaire') return { ...pris, moment: 'sanctuaire' }
  const id = melanger(semer(c.graine, c.etape, 5), EVENEMENTS.map((e) => e.id).filter((e) => !c.evenements.includes(e)))[0]
  return id ? { ...pris, moment: 'evenement', evenement: { id, choix: null, heros: null, jet: null, total: null, resultat: null }, evenements: [...c.evenements, id] } : avancer(pris)
}

/** Les PV rendus à chaque héros vivant par un repos court : la moitié des PV max (arrondie à l'inférieur), tous les emplacements de l'occultiste. */
const soigner = (c: Campagne): Fiche[] => c.heros.map((f) => {
  if (c.morts.includes(f.id)) return f
  const pv = Math.min(f.pvMax, f.pv + Math.floor(f.pvMax * REGLES.partCourt))
  return { ...f, pv, ...(f.classe === 'occultiste' && { emplacements: emplacementsMax(f.classe, f.niveau) }) }
})

/** Repos court : chaque héros vivant récupère la moitié de ses PV max (arrondi à l'inférieur), l'occultiste tous ses emplacements. Pas de dés de vie. */
export function reposCourt(c: Campagne): Campagne {
  if (c.moment !== 'chemin' || c.repos.courts <= 0) return c
  return { ...c, heros: soigner(c), repos: { ...c.repos, courts: c.repos.courts - 1 } }
}

/** Repos long : tout revient, les morts aussi. */
export function reposLongCampagne(c: Campagne): Campagne {
  if (c.moment !== 'chemin' || c.repos.long <= 0) return c
  return { ...c, heros: c.heros.map(reposLong), morts: [], repos: { ...c.repos, long: c.repos.long - 1 } }
}

// ---------- Combat ----------

/** Graine du combat en cours : elle change à la seconde chance, sinon le même combat se rejouerait de la même façon. */
export function graineCombat(c: Campagne): number {
  const s = semer(c.graine, c.etape, c.secondeChance ? 1 : 2)
  alea(s)
  return s.graine
}

/** Ce qu'il faut pour lancer le combat de l'étape : les fiches des héros vivants, les monstres et le terrain. */
export function combatDe(c: Campagne): { fiches: Fiche[]; monstres: string[]; terrain: Terrain; graine: number; meneur: boolean } {
  const chemin = c.chemins[c.choisi ?? 0]
  return { fiches: vivants(c), monstres: [...chemin.monstres], terrain: rencontreDeRecit(recitDeCampagne(c), chemin.rencontre)?.terrain ?? {}, graine: graineCombat(c), meneur: c.meneur === true }
}

/** Les deux raretés du niveau du groupe : commun et peu commun aux niveaux 1 à 4, puis peu commun et rare (5 à 10), rare et très rare (11 à 16), très rare et légendaire (17 et plus). */
const tranche = (niveau: number): [Rarete, Rarete] => (niveau <= 4 ? ['commun', 'peu-commun'] : niveau <= 10 ? ['peu-commun', 'rare'] : niveau <= 16 ? ['rare', 'tres-rare'] : ['tres-rare', 'legendaire'])
/** Rareté « au-dessus » de la gamme du niveau. Au niveau 17 et plus, la plus haute rareté qu'on propose reste la légendaire. */
const dessus = (niveau: number): Rarete => (niveau <= 4 ? 'rare' : niveau <= 10 ? 'tres-rare' : 'legendaire')

/** Raretés que le butin peut proposer à ce niveau de groupe, pour un combat « modérée » ou « élevée ». */
export const raretesDuButin = (niveau: number, elevee: boolean): Rarete[] => [...new Set([...tranche(niveau), ...(elevee ? [dessus(niveau)] : [])])]

/** Niveau moyen du groupe, comme pour choisir la version d'une rencontre. */
const moyen = (niveaux: number[]) => Math.round(niveaux.reduce((s, n) => s + n, 0) / Math.max(1, niveaux.length))

/**
 * Objets proposés après une victoire : trois (« modérée ») ou quatre, dont un d'une rareté au-dessus (« élevée »).
 * Ils servent en combat (ni `sans`, ni `laisse`), sont différents, jamais des artefacts, et au moins un héros peut les prendre.
 */
export const offrirButin = (graine: number, etape: number, heros: Fiche[], difficulteChemin: 'modérée' | 'élevée'): string[] =>
  objetsPourGroupe(heros, difficulteChemin === 'élevée', difficulteChemin === 'élevée' ? REGLES.butinElevee : REGLES.butinModeree, graine, etape, 1)

/**
 * `total` objets pour le groupe, dont un d'une rareté au-dessus si `elevee` : le choix du butin comme celui du marchand.
 * `usage` : le repère du hasard, pour que le butin et la boutique d'une même étape ne se confondent pas.
 */
export function objetsPourGroupe(heros: Fiche[], elevee: boolean, total: number, graine: number, etape: number, usage: number): string[] {
  const niveau = moyen(niveauxDe(heros))
  const [bas, haut] = tranche(niveau)
  const portables = Object.keys(OBJETS).filter((id) => OBJETS[id].genre !== 'sans' && !OBJETS[id].laisse && heros.some((f) => peutPrendre(f, id)))
  const de = (raretes: Rarete[]) => melanger(semer(graine, etape, usage, raretes.length), portables.filter((id) => raretes.includes(rareteDe(id)!)))
  const parchemin = (id: string) => OBJETS[id].genre === 'parchemin'
  const de2 = (r: Rarete[], sauf: string[]) => {
    let place = REGLES.parcheminsMax - sauf.filter(parchemin).length
    return de(r).filter((id) => !sauf.includes(id) && (!parchemin(id) || place-- > 0))
  }
  const choisis: string[] = []
  // L'objet d'une rareté au-dessus d'abord, puis la gamme du niveau, et si elle ne suffit pas, n'importe quelle rareté permise.
  if (elevee) choisis.push(...de2([dessus(niveau)], choisis).slice(0, 1))
  choisis.push(...de2([bas, haut], choisis).slice(0, total - choisis.length))
  if (choisis.length < total) choisis.push(...de2(raretesDuButin(niveau, elevee), choisis).slice(0, total - choisis.length))
  // Les objets de la gamme d'abord, celui d'au-dessus à la fin.
  return elevee && choisis.length && rareteDe(choisis[0]) === dessus(niveau) && dessus(niveau) !== haut ? [...choisis.slice(1), choisis[0]] : choisis
}

const defaite = (c: Campagne, manches: number): Campagne => {
  const bilan = { ...c.bilan, manches: c.bilan.manches + manches }
  return c.secondeChance ? { ...c, moment: 'defaite', bilan } : { ...c, moment: 'fin', issue: 'defaite', bilan, butin: null, avant: null }
}

/** Le bilan compte chaque chute à 0 PV d'un héros pendant le combat. */
function compterChutes(c: Campagne, partie: Partie): Campagne {
  const chutes = { ...c.bilan.chutes }
  for (const e of partie.journal) if (e.genre === 'chute' && e.cible && c.heros.some((f) => f.id === e.cible)) chutes[e.cible] = (chutes[e.cible] ?? 0) + 1
  return { ...c, bilan: { ...c.bilan, chutes } }
}

/** Le combat de la campagne est fini : on reporte PV, emplacements et consommables, ou on constate la défaite. */
export function finirCombat(avant: Campagne, partie: Partie): Campagne {
  if (avant.moment !== 'combat' || (partie.phase !== 'defaite' && partie.phase !== 'victoire')) return avant
  const c = compterChutes(avant, partie)
  if (partie.phase === 'defaite') return defaite(c, partie.manche)
  const morts = [...new Set([...c.morts, ...partie.heros.filter((h) => h.mort).map((h) => h.id)])]
  // Un héros à 0 PV à la fin d'un combat gagné se relève à 1 PV ; un mort reste à 0.
  const heros = reporter(partie, c.heros).map((f) => (morts.includes(f.id) ? { ...f, pv: 0 } : f.pv <= 0 ? { ...f, pv: 1 } : f))
  const bilan = { ...c.bilan, combats: c.bilan.combats + 1, manches: c.bilan.manches + partie.manche }
  const fait = { ...c, heros, morts, bilan, avant: null }
  if (c.etape >= REGLES.etapes) return { ...fait, moment: 'fin', issue: 'victoire', butin: null }
  const difficulteChemin = c.chemins[c.choisi ?? 0].difficulte === 'modérée' ? 'modérée' : 'élevée'
  // L'or du combat, au niveau du groupe avant la montée de niveau.
  const gagne = gagnerOr(fait, Math.round(REGLES.or[difficulteChemin] * moyen(niveauxDe(heros))))
  const objets = offrirButin(c.graine, c.etape, heros, difficulteChemin)
  return objets.length ? { ...gagne, moment: 'butin', butin: { objets, choisi: null } } : apresButin(gagne)
}

/** Le groupe gagne de l'or (jamais plus de `REGLES.orMax` en tout). */
export function gagnerOr(c: Campagne, n: number): Campagne {
  const or = Math.min(REGLES.orMax, c.or + Math.max(0, Math.round(n)))
  return or === c.or ? c : { ...c, or, bilan: { ...c.bilan, orGagne: c.bilan.orGagne + (or - c.or) } }
}

/** « Abandonner » le combat en cours compte comme une défaite. */
export const abandonnerCombat = (c: Campagne, manches = 0): Campagne => (c.moment === 'combat' ? defaite(c, manches) : c)

/** Après une défaite, renoncer à la seconde chance : la campagne est finie et le bilan s'affiche. */
export const renoncer = (c: Campagne): Campagne => (c.moment === 'defaite' ? { ...c, moment: 'fin', issue: 'defaite', butin: null, avant: null } : c)

/** Seconde chance : on recommence l'étape avec l'état d'avant le combat. */
export function rejouerEtape(c: Campagne): Campagne {
  if (c.moment !== 'defaite' || !c.secondeChance) return c
  return { ...c, moment: 'chemin', heros: copie(c.avant ?? c.heros), avant: null, choisi: null, secondeChance: false }
}

// ---------- Butin et niveaux ----------

/** Le joueur choisit un objet (ou le repose avec `null`) : il attend ensuite le héros qui le recevra. */
export function choisirObjet(c: Campagne, objet: string | null): Campagne {
  if (c.moment !== 'butin' || !c.butin || (objet !== null && !c.butin.objets.includes(objet))) return c
  return { ...c, butin: { ...c.butin, choisi: objet } }
}

/** Héros qui peuvent porter l'objet. */
export const porteursDe = (c: Campagne, objet: string): Fiche[] => c.heros.filter((f) => peutPrendre(f, objet))

/** L'objet va au héros, puis la campagne continue. Refusé (rien ne change) si le héros ne peut pas le porter. */
export function prendreButin(c: Campagne, objet: string, heros: string): Campagne {
  if (c.moment !== 'butin' || !c.butin?.objets.includes(objet)) return c
  const f = c.heros.find((x) => x.id === heros)
  const neuf = f && recevoirObjet(f, objet)
  if (!neuf) return c
  return apresButin({ ...c, heros: c.heros.map((x) => (x.id === heros ? neuf : x)), bilan: { ...c.bilan, objets: [...c.bilan.objets, objet] } })
}

/** Ne rien prendre au butin, ou continuer après la montée de niveau. */
export function passer(c: Campagne): Campagne {
  if (c.moment === 'butin') return apresButin(c)
  if (c.moment === 'niveau') return apresNiveau(c)
  return c
}

function apresButin(c: Campagne): Campagne {
  const sans = { ...c, butin: null }
  if (!REGLES.niveauApres.includes(c.etape)) return apresNiveau(sans)
  const monte = monterNiveau(sans)
  return monte.montees.length ? { ...monte, moment: 'niveau' } : apresNiveau(sans)
}

/** Après la montée de niveau : les choix de cartes aux étapes prévues, s'il y a quelque chose à proposer, sinon l'étape suivante. */
function apresNiveau(c: Campagne): Campagne {
  if (!REGLES.cartesApres.includes(c.etape)) return avancer(c)
  const cartes = vivants(c).flatMap((f, i): ChoixCarte[] => {
    const propositions = cartesProposees(f, semer(c.graine, c.etape, 6, i).graine, REGLES.cartesProposees).map((x) => x.id)
    return propositions.length ? [{ heros: f.id, propositions }] : []
  })
  return cartes.length ? { ...c, moment: 'cartes', cartes, montees: [] } : avancer(c)
}

// ---------- Cartes gagnées ----------

/** Le héros prend une des cartes proposées (ou aucune avec `null`) : elle rejoint son paquet jusqu'à la fin de la campagne. Quand tous ont choisi, la campagne continue. */
export function choisirCarte(c: Campagne, heros: string, carte: string | null): Campagne {
  const choix = c.cartes.find((x) => x.heros === heros)
  if (c.moment !== 'cartes' || !choix || (carte !== null && !choix.propositions.includes(carte))) return c
  const f = c.heros.find((x) => x.id === heros)
  if (!f) return c
  const prend = carte !== null && !f.cartesPlus?.includes(carte) && (f.cartesPlus?.length ?? 0) < CARTES_PLUS_MAX
  const reste = c.cartes.filter((x) => x !== choix)
  const fait: Campagne = {
    ...c, cartes: reste,
    heros: prend ? c.heros.map((x) => (x.id === heros ? { ...x, cartesPlus: [...(x.cartesPlus ?? []), carte] } : x)) : c.heros,
    bilan: prend ? { ...c.bilan, cartes: [...c.bilan.cartes, carte] } : c.bilan,
  }
  return reste.length ? fait : avancer(fait)
}

// ---------- Marchand ----------

/** Prix d'un objet : sa rareté × le niveau moyen du groupe. */
export const prixDe = (c: Campagne, objet: string): number => REGLES.prix[rareteDe(objet) ?? 'commun'] * moyen(niveauxDe(c.heros))

/** Le joueur choisit un objet de la boutique (ou le repose avec `null`) : il attend ensuite le héros qui le recevra. Refusé si le groupe ne peut pas le payer. */
export function choisirAchat(c: Campagne, objet: string | null): Campagne {
  if (c.moment !== 'marchand' || !c.boutique || (objet !== null && (!c.boutique.objets.includes(objet) || prixDe(c, objet) > c.or))) return c
  return { ...c, boutique: { ...c.boutique, choisi: objet } }
}

/** Le héros achète l'objet : l'or baisse du prix, l'objet sort de la liste. Refusé (rien ne change) sans assez d'or, ou si le héros ne peut pas le porter. */
export function acheter(c: Campagne, objet: string, heros: string): Campagne {
  if (c.moment !== 'marchand' || !c.boutique?.objets.includes(objet)) return c
  const prix = prixDe(c, objet)
  const f = c.heros.find((x) => x.id === heros)
  const neuf = f && recevoirObjet(f, objet)
  if (!neuf || prix > c.or) return c
  return {
    ...c, or: c.or - prix, heros: c.heros.map((x) => (x.id === heros ? neuf : x)), boutique: { objets: c.boutique.objets.filter((o) => o !== objet), choisi: null },
    bilan: { ...c.bilan, objets: [...c.bilan.objets, objet], orDepense: c.bilan.orDepense + prix },
  }
}

/** Fin d'une étape sans combat, comptée au bilan : la campagne continue. */
const etapeFaite = (c: Campagne): Campagne => avancer({ ...c, bilan: { ...c.bilan, sansCombat: c.bilan.sansCombat + 1 } })

export const quitterBoutique = (c: Campagne): Campagne => (c.moment === 'marchand' ? etapeFaite(c) : c)

// ---------- Sanctuaire ----------

/** Sanctuaire, gratuit : « se recueillir » (un repos court de plus, hors des repos de la campagne) ou prier pour un héros mort, qui revient avec la moitié de ses PV max. */
export function sanctuaire(c: Campagne, choix: 'repos' | string): Campagne {
  if (c.moment !== 'sanctuaire') return c
  if (choix === 'repos') return etapeFaite({ ...c, heros: soigner(c) })
  const f = c.heros.find((x) => x.id === choix)
  if (!f || !c.morts.includes(choix)) return c
  return etapeFaite({ ...c, morts: c.morts.filter((m) => m !== choix), heros: c.heros.map((x) => (x.id === choix ? { ...x, pv: Math.max(1, Math.floor(x.pvMax * REGLES.partPriere)) } : x)) })
}

// ---------- Événement ----------

/** Le jet du destin d'un choix : une carte de 1 à 20, tirée avec la graine de la campagne, l'étape et le choix. */
export const jetDuDestin = (c: Campagne, choix: number): number => 1 + Math.floor(alea(semer(c.graine, c.etape, 4, choix)) * 20)

/** Le héros vivant tente le choix : le jet est tiré et gardé, et son résultat (or, PV perdus, objet ou carte à prendre) est appliqué tout de suite. Une seule tentative. */
export function jouerEvenement(c: Campagne, choix: number, heros: string): Campagne {
  const e = c.evenement
  const def = EVENEMENTS.find((x) => x.id === e?.id)
  const f = vivants(c).find((x) => x.id === heros)
  if (c.moment !== 'evenement' || !e || e.jet !== null || !def?.choix[choix] || !f) return c
  const { carac, dd, gain, perte } = def.choix[choix]
  const jet = jetDuDestin(c, choix)
  const total = jet + f.mods[carac]
  const reussi = total >= REGLES.dd[dd]
  const niveau = moyen(niveauxDe(c.heros))
  let suite = c
  let resultat: ResultatEvenement
  if (reussi) {
    if (gain === 'or') {
      suite = gagnerOr(c, REGLES.evenement.orGain * niveau)
      resultat = { reussi, effet: 'or', valeur: suite.or - c.or }
    } else resultat = { reussi, effet: gain, valeur: 1 }
  } else if (perte === 'or') {
    const perdu = Math.min(c.or, REGLES.evenement.orPerte * niveau)
    suite = { ...c, or: c.or - perdu }
    resultat = { reussi, effet: 'or', valeur: perdu }
  } else {
    const perdu = Math.min(f.pv - 1, Math.max(1, Math.round(f.pvMax * REGLES.evenement.partPv)))
    suite = { ...c, heros: c.heros.map((x) => (x.id === heros ? { ...x, pv: x.pv - Math.max(0, perdu) } : x)) }
    resultat = { reussi, effet: 'pv', valeur: Math.max(0, perdu) }
  }
  return { ...suite, evenement: { ...e, choix, heros, jet, total, resultat } }
}

/** Le résultat de l'événement est lu : un objet à choisir, une carte à prendre, ou la suite de la campagne. */
export function continuerEvenement(c: Campagne): Campagne {
  const r = c.evenement?.resultat
  if (c.moment !== 'evenement' || !c.evenement || !r) return c
  const gain: GainEvenement | undefined = r.reussi && (r.effet === 'objet' || r.effet === 'carte') ? r.effet : undefined
  const fait = { ...c, evenement: null, bilan: { ...c.bilan, sansCombat: c.bilan.sansCombat + 1 } }
  if (gain === 'objet') {
    const objets = objetsPourGroupe(c.heros, false, REGLES.butinModeree, c.graine, c.etape, 7)
    return objets.length ? { ...fait, moment: 'butin', butin: { objets, choisi: null } } : avancer(fait)
  }
  if (gain === 'carte') {
    const f = c.heros.find((x) => x.id === c.evenement!.heros)
    const propositions = f ? cartesProposees(f, semer(c.graine, c.etape, 8).graine, REGLES.cartesProposees).map((x) => x.id) : []
    return propositions.length ? { ...fait, moment: 'cartes', cartes: [{ heros: f!.id, propositions }] } : avancer(fait)
  }
  return avancer(fait)
}

/** Le groupe gagne un niveau (20 au plus), ou monte au niveau prévu par l'histoire : un héros déjà à ce niveau ou plus haut ne bouge pas. PV max, caractéristiques et sorts conseillés suivent comme sur la fiche ; les PV et les emplacements gagnés s'ajoutent à ceux qui restent. */
export function monterNiveau(c: Campagne): Campagne {
  const montees: Montee[] = []
  const prevu = recitDeCampagne(c)?.niveaux[REGLES.niveauApres.indexOf(c.etape) + 1]
  const heros = c.heros.map((f) => {
    const vise = Math.min(NIVEAU_MAX, prevu ?? f.niveau + 1)
    if (f.niveau >= vise) return f
    const suivie = suivreConseils(f, { ...f, niveau: vise })
    const max = emplacementsMax(f.classe, vise)
    const avant = emplacementsMax(f.classe, f.niveau)
    const gagnes = max.map((m, i) => Math.max(0, m - (avant[i] ?? 0)))
    const gainPv = suivie.pvMax - f.pvMax
    const neuf = normaliser({ ...suivie, pv: c.morts.includes(f.id) ? 0 : Math.min(suivie.pvMax, f.pv + gainPv), emplacements: max.map((m, i) => Math.min(m, (f.emplacements[i] ?? 0) + gagnes[i])) })
    montees.push({ id: f.id, de: f.niveau, a: neuf.niveau, pv: neuf.pvMax - f.pvMax, emplacements: gagnes.reduce((s, n) => s + n, 0) })
    return neuf
  })
  return montees.length ? { ...c, heros, montees, bilan: { ...c.bilan, niveaux: c.bilan.niveaux + Math.max(...montees.map((m) => m.a - m.de)) } } : c
}

/** Étape suivante : de nouveaux chemins, et un repos long de plus quand on quitte l'étape 4. */
function avancer(c: Campagne): Campagne {
  const etape = c.etape + 1
  const long = c.repos.long + Number(c.etape === REGLES.longOffertApres)
  return {
    ...c, etape, moment: 'chemin', choisi: null, butin: null, montees: [], cartes: [], boutique: null, evenement: null, avant: null, repos: { ...c.repos, long },
    chemins: cheminsDe(c.graine, etape, niveauxDe(c.heros), c.chemins.map((x) => x.rencontre), c.genres[etape - 1], c.chemins[c.choisi ?? 0].genre !== 'combat', recitDeCampagne(c)),
  }
}

// ---------- Fin ----------

const idLibre = (base: string, pris: Set<string>) => {
  for (let n = 2; ; n++) {
    const id = `${base.slice(0, 36)}-${n}`
    if (!pris.has(id)) return id
  }
}

/** Campagne gagnée : les copies des héros rejoignent les fiches de l'accueil, après un repos long, dans la limite de `max`. Les anciennes fiches restent. */
export function garderHeros(c: Campagne, fiches: Fiche[], max: number): Fiche[] {
  if (c.moment !== 'fin' || c.issue !== 'victoire') return fiches
  const pris = new Set(fiches.map((f) => f.id))
  const neufs: Fiche[] = []
  for (const f of c.heros) {
    if (fiches.length + neufs.length >= max) break
    const id = idLibre(f.id, pris)
    pris.add(id)
    // Les cartes gagnées servent jusqu'à la fin de la campagne : elles ne vont pas sur la fiche de l'accueil.
    const { cartesPlus: _perdues, ...garde } = copie(f)
    neufs.push({ ...reposLong(garde), id })
  }
  return [...fiches, ...neufs]
}

// ---------- Sauvegarde ----------

const entier = (v: unknown, min: number, max: number, defaut: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : defaut)
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const texte = (v: unknown): v is string => typeof v === 'string'

function lireFiches(lu: unknown): Fiche[] {
  const vues = new Set<string>()
  return liste(lu).filter((f): f is Fiche => !!f && typeof f === 'object' && Object.hasOwn(INFOS, (f as Fiche).classe)).map((f) => normaliser(f)).filter((f) => !vues.has(f.id) && vues.add(f.id))
}

function lireChemin(lu: unknown, recit?: Recit): Chemin | null {
  const x = lu as Chemin | null
  if (!x || typeof x !== 'object') return null
  // Une sauvegarde d'avant les étapes sans combat n'a pas de genre : c'est un combat.
  const genre = x.genre === undefined ? 'combat' : x.genre
  if (!GENRES.includes(genre)) return null
  if (genre !== 'combat') return { genre, rencontre: '', difficulte: REGLES.difficultes[0], monstres: [] }
  if (!texte(x.rencontre) || !rencontreDeRecit(recit, x.rencontre) || !(REGLES.difficultes.includes(x.difficulte as 'élevée') || (x.boss === true && x.difficulte === 'extrême'))) return null
  const monstres = liste(x.monstres)
  if (!monstres.length || monstres.length > MONSTRES_MAX || !monstres.every((m) => texte(m) && Object.hasOwn(PROFILS, m))) return null
  return { genre: 'combat', rencontre: x.rencontre, difficulte: x.difficulte, monstres: monstres as string[], ...(x.boss === true && { boss: true as const }) }
}

/** Les genres des étapes : ceux de la sauvegarde si elle est complète, sinon des combats partout (campagne d'avant les étapes sans combat). Un genre sans combat n'est permis qu'aux étapes de `REGLES.sansCombat`. */
function lireGenres(lu: unknown): Genre[] {
  const l = liste(lu)
  return Array.from({ length: REGLES.etapes }, (_, i) => (REGLES.sansCombat.includes(i + 1) && SANS_COMBAT.includes(l[i] as Genre) ? l[i] as Genre : 'combat'))
}

/** L'événement en cours : un événement connu ; un jet, un héros ou un résultat abîmés remettent l'événement à zéro (le jet se tire de nouveau, au même résultat). */
function lireEvenement(lu: unknown, ids: Set<string>): EvenementEnCours | null {
  const e = lu as Partial<EvenementEnCours> | null
  const def = e && typeof e === 'object' ? EVENEMENTS.find((v) => v.id === e.id) : undefined
  if (!e || !def) return null
  const vierge: EvenementEnCours = { id: def.id, choix: null, heros: null, jet: null, total: null, resultat: null }
  const r = e.resultat
  const bon = e.choix !== null && e.choix !== undefined && Number.isInteger(e.choix) && !!def.choix[e.choix] && texte(e.heros) && ids.has(e.heros) && typeof e.jet === 'number' && e.jet >= 1 && e.jet <= 20 && typeof e.total === 'number' && Number.isFinite(e.total)
    && !!r && typeof r.reussi === 'boolean' && ['or', 'objet', 'carte', 'pv'].includes(r.effet) && typeof r.valeur === 'number'
  return bon ? { id: def.id, choix: e.choix!, heros: e.heros!, jet: e.jet!, total: Math.round(e.total!), resultat: { reussi: r.reussi, effet: r.effet, valeur: entier(r.valeur, 0, REGLES.orMax, 0) } } : vierge
}

/** Relit une campagne enregistrée. Une campagne abîmée, ou incohérente, donne `null` : elle est écartée, les fiches de l'accueil n'y perdent rien. */
export function lireCampagne(lu: unknown): Campagne | null {
  try {
    const x = lu as Partial<Campagne> | null
    if (!x || typeof x !== 'object' || typeof x.graine !== 'number' || !Number.isFinite(x.graine) || !MOMENTS.includes(x.moment!)) return null
    const etape = entier(x.etape, 0, REGLES.etapes, 0)
    const heros = lireFiches(x.heros).slice(0, REGLES.groupeMax)
    if (etape < 1 || !heros.length) return null
    // Une campagne maison : sa copie doit être entière, et son identifiant celui de la copie.
    let maison: CampagneMaison | undefined
    if (typeof x.id === 'string' && estMaison(x.id)) {
      maison = lireCampagnesMaison([x.maison], (m) => Object.hasOwn(PROFILS, m))[0]
      if (!maison || maison.id !== x.id || validerCampagne(maison, (m) => Object.hasOwn(PROFILS, m)).length) return null
    }
    const recit = maison ? versRecit(maison) : undefined
    const chemins = liste(x.chemins).map((y) => lireChemin(y, recit))
    if (chemins.length !== (etape >= REGLES.etapes ? 1 : 2) || chemins.includes(null)) return null
    const ids = new Set(heros.map((f) => f.id))
    const moment = x.moment!
    const choisi = x.choisi === null || x.choisi === undefined ? null : entier(x.choisi, 0, chemins.length - 1, -1)
    if (choisi === -1 || ((moment === 'combat' || moment === 'defaite') && choisi === null)) return null
    const objets = [...new Set(liste(x.butin?.objets).filter((o): o is string => texte(o) && Object.hasOwn(OBJETS, o)))].slice(0, REGLES.butinElevee)
    if (moment === 'butin' && !objets.length) return null
    const avant = x.avant ? lireFiches(x.avant) : null
    if (moment === 'combat' && (!avant?.length || avant.some((f) => !ids.has(f.id)))) return null
    if (moment === 'fin' && x.issue !== 'victoire' && x.issue !== 'defaite') return null
    // Des états que le jeu ne produit jamais : une sauvegarde modifiée à la main, ou abîmée.
    if (moment === 'fin' && x.issue === 'victoire' && etape < REGLES.etapes) return null
    if (moment === 'butin' && etape >= REGLES.etapes) return null
    if (moment === 'defaite' && x.secondeChance !== true) return null
    // Le moment doit être celui du genre du chemin pris : un combat pour `combat` et `defaite`, le genre lui-même pour les étapes sans combat.
    const genreChoisi = choisi === null ? undefined : chemins[choisi]!.genre
    if ((moment === 'combat' || moment === 'defaite') && genreChoisi !== 'combat') return null
    if ((moment === 'marchand' || moment === 'sanctuaire' || moment === 'evenement') && genreChoisi !== moment) return null
    const cartes = liste(x.cartes).flatMap((y): ChoixCarte[] => {
      const z = y as ChoixCarte | null
      const propositions = [...new Set(liste(z?.propositions).filter((id): id is string => texte(id) && Object.hasOwn(CARTES, id) && !CARTES[id].maison))].slice(0, REGLES.cartesProposees)
      return z && texte(z.heros) && ids.has(z.heros) && propositions.length ? [{ heros: z.heros, propositions }] : []
    }).filter((y, i, tout) => tout.findIndex((z) => z.heros === y.heros) === i)
    if (moment === 'cartes' && !cartes.length) return null
    const stock = [...new Set(liste(x.boutique?.objets).filter((o): o is string => texte(o) && Object.hasOwn(OBJETS, o)))].slice(0, REGLES.boutique)
    const evenement = lireEvenement(x.evenement, ids)
    if (moment === 'evenement' && !evenement) return null
    const genres = lireGenres(x.genres)
    // Une campagne d'avant les histoires n'a pas d'identifiant : elle continue sans histoire.
    const id: IdCampagne = maison ? (maison.id as IdCampagne) : recitDe(x.id!)?.id ?? 'libre'
    if (moment === 'ouverture' && (id === 'libre' || etape !== 1)) return null
    const b = x.bilan
    const chutes = Object.fromEntries(Object.entries(b?.chutes ?? {}).filter(([k, n]) => ids.has(k) && entier(n, 0, 99, 0) > 0).map(([k, n]) => [k, entier(n, 0, 99, 0)]))
    const repos = { courts: entier(x.repos?.courts, 0, REGLES.courts, 0), long: entier(x.repos?.long, 0, REGLES.longs + 1, 0) }
    // Au moment du chemin, sans héros vivant ni repos long pour les relever, la campagne serait bloquée.
    const morts = liste(x.morts).filter((m): m is string => texte(m) && ids.has(m))
    if (moment === 'chemin' && !repos.long && heros.every((f) => morts.includes(f.id) || f.pv <= 0)) return null
    return {
      id, graine: x.graine | 0, etape, moment, heros, morts, avant: moment === 'combat' || moment === 'defaite' ? avant : null,
      chemins: chemins as Chemin[], choisi, butin: moment === 'butin' ? { objets, choisi: texte(x.butin?.choisi) && objets.includes(x.butin.choisi) ? x.butin.choisi : null } : null,
      montees: moment === 'niveau' ? liste(x.montees).flatMap((m) => {
        const y = m as Montee
        return y && texte(y.id) && ids.has(y.id) ? [{ id: y.id, de: entier(y.de, 1, NIVEAU_MAX, 1), a: entier(y.a, 1, NIVEAU_MAX, 1), pv: entier(y.pv, 0, 999, 0), emplacements: entier(y.emplacements, 0, 99, 0) }] : []
      }) : [],
      or: entier(x.or, 0, REGLES.orMax, 0), genres, cartes: moment === 'cartes' ? cartes : [],
      boutique: moment === 'marchand' ? { objets: stock, choisi: texte(x.boutique?.choisi) && stock.includes(x.boutique.choisi) ? x.boutique.choisi : null } : null,
      evenement: moment === 'evenement' ? evenement : null,
      evenements: [...new Set(liste(x.evenements).filter((e): e is string => texte(e) && EVENEMENTS.some((v) => v.id === e)))],
      repos,
      secondeChance: x.secondeChance === true,
      ...(x.meneur === true && { meneur: true as const }),
      ...(maison && { maison }),
      bilan: {
        combats: entier(b?.combats, 0, 99, 0), manches: entier(b?.manches, 0, 9999, 0), niveaux: entier(b?.niveaux, 0, 99, 0), objets: liste(b?.objets).filter((o): o is string => texte(o) && Object.hasOwn(OBJETS, o)).slice(0, 99),
        orGagne: entier(b?.orGagne, 0, 999999, 0), orDepense: entier(b?.orDepense, 0, 999999, 0), sansCombat: entier(b?.sansCombat, 0, REGLES.sansCombat.length, 0),
        cartes: liste(b?.cartes).filter((o): o is string => texte(o) && Object.hasOwn(CARTES, o) && !CARTES[o].maison).slice(0, 99),
        chutes,
      },
      ...(moment === 'fin' && { issue: x.issue }),
    }
  } catch {
    return null
  }
}

// Mode campagne : le même groupe traverse huit étapes. Tout est pur : chaque fonction rend une nouvelle campagne, et le hasard
// hors combat vient de la graine de la campagne (jamais de `Math.random`).
import { reporter } from './combat'
import { emplacementsMax, INFOS } from './classes'
import { NIVEAU_MAX, normaliser, peutPrendre, recevoirObjet, reposLong, suivreConseils } from './fiches'
import { alea, melanger } from './hasard'
import { composer, difficulte, MONSTRES, MONSTRES_MAX, PROFILS, RENCONTRES } from './monstres'
import { OBJETS } from './objets'
import { rareteDe, type Rarete } from './raretes'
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
}

export type Moment = 'chemin' | 'combat' | 'butin' | 'niveau' | 'defaite' | 'fin'
const MOMENTS: Moment[] = ['chemin', 'combat', 'butin', 'niveau', 'defaite', 'fin']

export interface Chemin {
  rencontre: string
  difficulte: 'modérée' | 'élevée'
  monstres: string[]
  boss?: true
}
/** `choisi` : l'objet que le joueur a pris et qui attend son héros. */
export interface Butin { objets: string[]; choisi: string | null }
/** Ce que gagne un héros à la montée de niveau. */
export interface Montee { id: string; de: number; a: number; pv: number; emplacements: number }
export interface Bilan { combats: number; manches: number; objets: string[]; niveaux: number }

export interface Campagne {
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
  repos: { courts: number; long: number }
  secondeChance: boolean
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
  return MONSTRES.filter((m) => m.phases?.length && ['modérée', 'élevée'].includes(difficulte(niveaux, [m.id]))).sort((a, b) => b.xp - a.xp || a.id.localeCompare(b.id))[0]?.id
}

/** Combat final : un monstre à phases si le niveau du groupe en permet un, sinon la rencontre « dragon » (son noyau le plus fort, complété jusqu'à « élevée »). */
export function cheminBoss(niveaux: number[]): Chemin {
  const phases = bossAPhases(niveaux)
  if (phases) return { rencontre: RENCONTRES.find((r) => r.paliers.some((p) => p.noyaux.some((n) => n.includes(phases))))?.id ?? 'dragon', difficulte: 'élevée', monstres: [phases], boss: true }
  const dragon = RENCONTRES.find((r) => r.id === 'dragon')!
  return { rencontre: 'dragon', difficulte: 'élevée', monstres: composer(dragon, niveaux, 'élevée'), boss: true }
}

/** Les deux combats au choix d'une étape de 1 à 7, ou le boss de l'étape 8. Jamais deux fois la même rencontre, ni une de celles proposées à l'étape d'avant. */
export function cheminsDe(graine: number, etape: number, niveaux: number[], precedents: string[] = []): Chemin[] {
  if (etape >= REGLES.etapes) return [cheminBoss(niveaux)]
  const libres = RENCONTRES.map((r) => r.id).filter((id) => !precedents.includes(id))
  const deux = melanger(semer(graine, etape, 0), libres.length >= 2 ? libres : RENCONTRES.map((r) => r.id)).slice(0, 2)
  return deux.map((id, i) => ({ rencontre: id, difficulte: REGLES.difficultes[i], monstres: composer(RENCONTRES.find((r) => r.id === id)!, niveaux, REGLES.difficultes[i]) }))
}

// ---------- Départ ----------

/** Une campagne qui commence : des copies des fiches, après un repos long. Les fiches d'origine ne bougent pas. */
export function nouvelleCampagne(fiches: Fiche[], graine: number): Campagne {
  const heros = fiches.filter((f) => f.pv > 0).slice(0, REGLES.groupeMax).map((f) => reposLong(copie(f)))
  if (!heros.length) throw new Error('Aucun héros en état de combattre.')
  return {
    graine: graine | 0, etape: 1, moment: 'chemin', heros, morts: [], avant: null, chemins: cheminsDe(graine, 1, niveauxDe(heros)), choisi: null, butin: null, montees: [],
    repos: { courts: REGLES.courts, long: REGLES.longs }, secondeChance: true, bilan: { combats: 0, manches: 0, objets: [], niveaux: 0 },
  }
}

export const vivants = (c: Campagne) => c.heros.filter((f) => !c.morts.includes(f.id) && f.pv > 0)

// ---------- Chemin et repos ----------

/** Le joueur prend un des chemins : le combat peut commencer. */
export function choisirChemin(c: Campagne, i: number): Campagne {
  if (c.moment !== 'chemin' || !c.chemins[i] || !vivants(c).length) return c
  return { ...c, moment: 'combat', choisi: i, avant: copie(c.heros) }
}

/** Repos court : chaque héros vivant récupère la moitié de ses PV max (arrondi à l'inférieur), l'occultiste tous ses emplacements. Pas de dés de vie. */
export function reposCourt(c: Campagne): Campagne {
  if (c.moment !== 'chemin' || c.repos.courts <= 0) return c
  const heros = c.heros.map((f) => {
    if (c.morts.includes(f.id)) return f
    const pv = Math.min(f.pvMax, f.pv + Math.floor(f.pvMax * REGLES.partCourt))
    return { ...f, pv, ...(f.classe === 'occultiste' && { emplacements: emplacementsMax(f.classe, f.niveau) }) }
  })
  return { ...c, heros, repos: { ...c.repos, courts: c.repos.courts - 1 } }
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
export function combatDe(c: Campagne): { fiches: Fiche[]; monstres: string[]; terrain: Terrain; graine: number } {
  const chemin = c.chemins[c.choisi ?? 0]
  return { fiches: vivants(c), monstres: [...chemin.monstres], terrain: RENCONTRES.find((r) => r.id === chemin.rencontre)?.terrain ?? {}, graine: graineCombat(c) }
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
export function offrirButin(graine: number, etape: number, heros: Fiche[], difficulteChemin: 'modérée' | 'élevée'): string[] {
  const niveau = moyen(niveauxDe(heros))
  const [bas, haut] = tranche(niveau)
  const portables = Object.keys(OBJETS).filter((id) => OBJETS[id].genre !== 'sans' && !OBJETS[id].laisse && heros.some((f) => peutPrendre(f, id)))
  const de = (raretes: Rarete[]) => melanger(semer(graine, etape, 1, raretes.length), portables.filter((id) => raretes.includes(rareteDe(id)!)))
  const parchemin = (id: string) => OBJETS[id].genre === 'parchemin'
  const de2 = (r: Rarete[], sauf: string[]) => {
    let place = REGLES.parcheminsMax - sauf.filter(parchemin).length
    return de(r).filter((id) => !sauf.includes(id) && (!parchemin(id) || place-- > 0))
  }
  const elevee = difficulteChemin === 'élevée'
  const total = elevee ? REGLES.butinElevee : REGLES.butinModeree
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

/** Le combat de la campagne est fini : on reporte PV, emplacements et consommables, ou on constate la défaite. */
export function finirCombat(c: Campagne, partie: Partie): Campagne {
  if (c.moment !== 'combat') return c
  if (partie.phase === 'defaite') return defaite(c, partie.manche)
  if (partie.phase !== 'victoire') return c
  const morts = [...new Set([...c.morts, ...partie.heros.filter((h) => h.mort).map((h) => h.id)])]
  // Un héros à 0 PV à la fin d'un combat gagné se relève à 1 PV ; un mort reste à 0.
  const heros = reporter(partie, c.heros).map((f) => (morts.includes(f.id) ? { ...f, pv: 0 } : f.pv <= 0 ? { ...f, pv: 1 } : f))
  const bilan = { ...c.bilan, combats: c.bilan.combats + 1, manches: c.bilan.manches + partie.manche }
  const fait = { ...c, heros, morts, bilan, avant: null }
  if (c.etape >= REGLES.etapes) return { ...fait, moment: 'fin', issue: 'victoire', butin: null }
  const objets = offrirButin(c.graine, c.etape, heros, c.chemins[c.choisi ?? 0].difficulte)
  return objets.length ? { ...fait, moment: 'butin', butin: { objets, choisi: null } } : apresButin(fait)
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
  if (c.moment === 'niveau') return avancer(c)
  return c
}

function apresButin(c: Campagne): Campagne {
  const sans = { ...c, butin: null }
  if (!REGLES.niveauApres.includes(c.etape)) return avancer(sans)
  const monte = monterNiveau(sans)
  return monte.montees.length ? { ...monte, moment: 'niveau' } : avancer(sans)
}

/** Le groupe gagne un niveau (20 au plus). PV max, caractéristiques et sorts conseillés suivent comme sur la fiche ; les PV et les emplacements gagnés s'ajoutent à ceux qui restent. */
export function monterNiveau(c: Campagne): Campagne {
  const montees: Montee[] = []
  const heros = c.heros.map((f) => {
    if (f.niveau >= NIVEAU_MAX) return f
    const suivie = suivreConseils(f, { ...f, niveau: f.niveau + 1 })
    const max = emplacementsMax(f.classe, f.niveau + 1)
    const avant = emplacementsMax(f.classe, f.niveau)
    const gagnes = max.map((m, i) => Math.max(0, m - (avant[i] ?? 0)))
    const gainPv = suivie.pvMax - f.pvMax
    const neuf = normaliser({ ...suivie, pv: c.morts.includes(f.id) ? 0 : Math.min(suivie.pvMax, f.pv + gainPv), emplacements: max.map((m, i) => Math.min(m, (f.emplacements[i] ?? 0) + gagnes[i])) })
    montees.push({ id: f.id, de: f.niveau, a: neuf.niveau, pv: neuf.pvMax - f.pvMax, emplacements: gagnes.reduce((s, n) => s + n, 0) })
    return neuf
  })
  return montees.length ? { ...c, heros, montees, bilan: { ...c.bilan, niveaux: c.bilan.niveaux + 1 } } : c
}

/** Étape suivante : de nouveaux chemins, et un repos long de plus quand on quitte l'étape 4. */
function avancer(c: Campagne): Campagne {
  const etape = c.etape + 1
  const long = c.repos.long + Number(c.etape === REGLES.longOffertApres)
  return { ...c, etape, moment: 'chemin', choisi: null, butin: null, montees: [], avant: null, repos: { ...c.repos, long }, chemins: cheminsDe(c.graine, etape, niveauxDe(c.heros), c.chemins.map((x) => x.rencontre)) }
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
    neufs.push({ ...reposLong(copie(f)), id })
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

function lireChemin(lu: unknown): Chemin | null {
  const x = lu as Chemin | null
  if (!x || typeof x !== 'object' || !texte(x.rencontre) || !RENCONTRES.some((r) => r.id === x.rencontre) || !REGLES.difficultes.includes(x.difficulte)) return null
  const monstres = liste(x.monstres)
  if (!monstres.length || monstres.length > MONSTRES_MAX || !monstres.every((m) => texte(m) && Object.hasOwn(PROFILS, m))) return null
  return { rencontre: x.rencontre, difficulte: x.difficulte, monstres: monstres as string[], ...(x.boss === true && { boss: true as const }) }
}

/** Relit une campagne enregistrée. Une campagne abîmée, ou incohérente, donne `null` : elle est écartée, les fiches de l'accueil n'y perdent rien. */
export function lireCampagne(lu: unknown): Campagne | null {
  try {
    const x = lu as Partial<Campagne> | null
    if (!x || typeof x !== 'object' || typeof x.graine !== 'number' || !Number.isFinite(x.graine) || !MOMENTS.includes(x.moment!)) return null
    const etape = entier(x.etape, 0, REGLES.etapes, 0)
    const heros = lireFiches(x.heros).slice(0, REGLES.groupeMax)
    if (etape < 1 || !heros.length) return null
    const chemins = liste(x.chemins).map(lireChemin)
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
    const b = x.bilan
    const repos = { courts: entier(x.repos?.courts, 0, REGLES.courts, 0), long: entier(x.repos?.long, 0, REGLES.longs + 1, 0) }
    // Au moment du chemin, sans héros vivant ni repos long pour les relever, la campagne serait bloquée.
    const morts = liste(x.morts).filter((m): m is string => texte(m) && ids.has(m))
    if (moment === 'chemin' && !repos.long && heros.every((f) => morts.includes(f.id) || f.pv <= 0)) return null
    return {
      graine: x.graine | 0, etape, moment, heros, morts, avant: moment === 'combat' || moment === 'defaite' ? avant : null,
      chemins: chemins as Chemin[], choisi, butin: moment === 'butin' ? { objets, choisi: texte(x.butin?.choisi) && objets.includes(x.butin.choisi) ? x.butin.choisi : null } : null,
      montees: moment === 'niveau' ? liste(x.montees).flatMap((m) => {
        const y = m as Montee
        return y && texte(y.id) && ids.has(y.id) ? [{ id: y.id, de: entier(y.de, 1, NIVEAU_MAX, 1), a: entier(y.a, 1, NIVEAU_MAX, 1), pv: entier(y.pv, 0, 999, 0), emplacements: entier(y.emplacements, 0, 99, 0) }] : []
      }) : [],
      repos,
      secondeChance: x.secondeChance === true,
      bilan: { combats: entier(b?.combats, 0, 99, 0), manches: entier(b?.manches, 0, 9999, 0), niveaux: entier(b?.niveaux, 0, 99, 0), objets: liste(b?.objets).filter((o): o is string => texte(o) && Object.hasOwn(OBJETS, o)).slice(0, 99) },
      ...(moment === 'fin' && { issue: x.issue }),
    }
  } catch {
    return null
  }
}

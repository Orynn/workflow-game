// Les campagnes maison : une campagne de huit lieux écrite par le joueur, gardée dans son navigateur, jouée comme les histoires du jeu.
// Tout est pur. Une campagne en cours garde une copie de sa définition (`Campagne.maison`) : la modifier ou la supprimer ensuite ne change pas la partie.
import { MONSTRES_MAX, type Rencontre } from './monstres'
import { histoireDe, rencontreParId, type CombatParcours, type IdRecit, type Recit } from './recits'
import { lireTerrainLibre, type Terrain } from './terrain'

/** Un combat d'un lieu : une troupe du jeu (son identifiant ; vide : pas encore choisie), ou une rencontre maison copiée (ses monstres et son terrain, tels quels). */
export type Combat = { troupe: string } | { nom: string; monstres: string[]; terrain?: Terrain }

export interface CampagneMaison {
  /** `maison-<n>`. */
  id: string
  nom: string
  accroche: string
  ouverture: string
  victoire: string
  defaite: string
  /** Niveau du groupe au départ, puis niveau le plus haut visé (de 1 à 20, le premier au plus égal au second). */
  niveaux: [number, number]
  /** Les huit lieux, dans l'ordre. */
  lieux: { nom: string; scene: string }[]
  /** Les combats des lieux 1 à 7 : deux aux lieux 1, 2, 4 et 6 (les deux chemins), un aux lieux 3, 5 et 7. Le lieu 8 est le boss. */
  combats: Combat[][]
  /** Le boss : un monstre seul (SRD ou maison), et en option la troupe du jeu dont viennent ses renforts. */
  boss: { monstre: string; renforts?: string }
}

export const BORNES = {
  /** Nombre de campagnes gardées. */
  total: 10,
  lieux: 8,
  nomMax: 60, accrocheMax: 160, sceneMax: 260, ouvertureMax: 600, finMax: 600, lieuMax: 40,
  niveauMin: 1, niveauMax: 20,
}
/** Les combats de chaque lieu de 1 à 7. */
export const COMBATS_PAR_LIEU = [2, 2, 1, 2, 1, 2, 1] as const

/** Une campagne en cours reconnaît sa copie à cet identifiant. */
export const estMaison = (id: string): id is `maison-${string}` => /^maison-\d+$/.test(id)
const numeroDe = (id: string) => Number(/^maison-(\d+)$/.exec(id)?.[1] ?? NaN)

/** Premier numéro libre : `maison-<n>`. */
export function nouvelIdentifiant(defs: CampagneMaison[]): string {
  const pris = new Set(defs.map((d) => numeroDe(d.id)))
  let n = 1
  while (pris.has(n)) n++
  return `maison-${n}`
}

/** Un combat pas encore choisi. */
export const combatVide = (): Combat => ({ troupe: '' })
export const estTroupe = (c: Combat): c is { troupe: string } => 'troupe' in c

/** Une campagne vide : huit lieux sans texte, des combats à choisir, niveaux 1 à 5. */
export const campagneVide = (id: string): CampagneMaison => ({
  id, nom: '', accroche: '', ouverture: '', victoire: '', defaite: '', niveaux: [1, 5],
  lieux: Array.from({ length: BORNES.lieux }, () => ({ nom: '', scene: '' })),
  combats: COMBATS_PAR_LIEU.map((n) => Array.from({ length: n }, combatVide)),
  boss: { monstre: '' },
})

/** Niveaux du groupe : au départ B, après les étapes 2, 4 et 6 par paliers égaux (arrondis), jusqu'à H. Si B = H, le groupe ne monte pas. */
export function niveauxDe(def: Pick<CampagneMaison, 'niveaux'>): [number, number, number, number] {
  const [b, h] = def.niveaux
  return [b, b + Math.round((h - b) / 3), b + Math.round((2 * (h - b)) / 3), h]
}

/** Le nom d'un lieu : celui que le joueur a écrit, sinon `null` (l'appelant écrit « Lieu n » dans sa langue). */
export const nomDuLieu = (def: CampagneMaison, n: number): string | null => def.lieux[n - 1]?.nom.trim() || null

// ---------- Validation ----------

type Cle = 'campagneMaison.err.nom.vide' | 'campagneMaison.err.long' | 'campagneMaison.err.niveaux' | 'campagneMaison.err.boss.vide' | 'campagneMaison.err.boss.inconnu'
  | 'campagneMaison.err.combat.vide' | 'campagneMaison.err.combat.inconnu' | 'campagneMaison.err.plein'
/** Le champ faux (`nom`, `accroche`, `ouverture`, `victoire`, `defaite`, `niveaux`, `boss`, `lieu-<n>-nom`, `lieu-<n>-scene`, `combat-<n>-<i>`, `plein`), la clé du message, et la limite quand le message la cite. */
export interface ErreurCampagne { champ: string; cle: Cle; max?: number }

/** Les rencontres connues d'une troupe du jeu : celles des « Combat libre » (générales ou d'une histoire), jamais un boss. */
export const troupeConnue = (id: string) => histoireDe(id) !== undefined

/**
 * Vérifie une campagne avant l'enregistrement : toutes les erreurs, dans l'ordre de la page. Les textes sont facultatifs mais limités ;
 * il faut un nom, un boss connu, et tous les combats choisis. `connu` : un monstre existe (SRD ou maison). `autres` : les campagnes déjà gardées (la limite de 10).
 */
export function validerCampagne(def: CampagneMaison, connu: (id: string) => boolean, autres: CampagneMaison[] = []): ErreurCampagne[] {
  const e: ErreurCampagne[] = []
  const long = (champ: string, v: string, max: number) => { if (typeof v === 'string' && v.length > max) e.push({ champ, cle: 'campagneMaison.err.long', max }) }
  if (autres.length >= BORNES.total) e.push({ champ: 'plein', cle: 'campagneMaison.err.plein', max: BORNES.total })
  const nom = typeof def.nom === 'string' ? def.nom.trim() : ''
  if (!nom) e.push({ champ: 'nom', cle: 'campagneMaison.err.nom.vide' })
  long('nom', nom, BORNES.nomMax)
  long('accroche', def.accroche, BORNES.accrocheMax)
  long('ouverture', def.ouverture, BORNES.ouvertureMax)
  long('victoire', def.victoire, BORNES.finMax)
  long('defaite', def.defaite, BORNES.finMax)
  const [b, h] = def.niveaux
  const bon = (n: number) => Number.isInteger(n) && n >= BORNES.niveauMin && n <= BORNES.niveauMax
  if (!bon(b) || !bon(h) || b > h) e.push({ champ: 'niveaux', cle: 'campagneMaison.err.niveaux' })
  def.lieux.forEach((x, i) => { long(`lieu-${i + 1}-nom`, x.nom, BORNES.lieuMax); long(`lieu-${i + 1}-scene`, x.scene, BORNES.sceneMax) })
  COMBATS_PAR_LIEU.forEach((n, i) => {
    for (let j = 0; j < n; j++) {
      const c = def.combats[i]?.[j]
      const champ = `combat-${i + 1}-${j}`
      if (!c || (estTroupe(c) && !c.troupe)) e.push({ champ, cle: 'campagneMaison.err.combat.vide' })
      else if (estTroupe(c) ? !troupeConnue(c.troupe) : !c.monstres.length || c.monstres.length > MONSTRES_MAX || !c.monstres.every(connu)) e.push({ champ, cle: 'campagneMaison.err.combat.inconnu' })
    }
  })
  if (!def.boss.monstre) e.push({ champ: 'boss', cle: 'campagneMaison.err.boss.vide' })
  else if (!connu(def.boss.monstre)) e.push({ champ: 'boss', cle: 'campagneMaison.err.boss.inconnu' })
  return e
}

// ---------- Lecture ----------

const texte = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max).trim() : '')
const entier = (v: unknown, min: number, max: number, defaut: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : defaut)

function lireCombat(v: unknown, connu: (id: string) => boolean): Combat {
  const c = v as Record<string, unknown> | null
  if (!c || typeof c !== 'object') return combatVide()
  if (typeof c.troupe === 'string') return { troupe: troupeConnue(c.troupe) ? c.troupe : '' }
  const monstres = (Array.isArray(c.monstres) ? c.monstres : []).filter((id): id is string => typeof id === 'string' && connu(id)).slice(0, MONSTRES_MAX)
  if (!monstres.length) return combatVide()
  const terrain = c.terrain && typeof c.terrain === 'object' && !Array.isArray(c.terrain) ? lireTerrainLibre({ mode: 'choisi', terrain: c.terrain }).terrain : undefined
  return { nom: texte(c.nom, BORNES.lieuMax), monstres, ...(terrain ? { terrain } : {}) }
}

/**
 * Relit les campagnes d'une sauvegarde, avec prudence : une entrée abîmée est écartée, les textes sont rognés à leur limite, les niveaux ramenés
 * dans 1 à 20 (le haut jamais sous le bas), les huit lieux et les combats toujours présents. Un combat ou un boss qui nomme un monstre inconnu
 * (`connu` dit faux) ou une troupe inconnue redevient « à choisir » : la campagne reste, mais ne s'enregistre ni ne se joue avant d'être réparée. Au plus `BORNES.total` sont gardées.
 */
export function lireCampagnesMaison(brut: unknown, connu: (id: string) => boolean): CampagneMaison[] {
  const lues: CampagneMaison[] = []
  const ids = new Set<string>()
  for (const x of Array.isArray(brut) ? brut : []) {
    if (lues.length >= BORNES.total) break
    if (!x || typeof x !== 'object' || Array.isArray(x)) continue
    const m = x as Record<string, unknown>
    const id = typeof m.id === 'string' && estMaison(m.id) && numeroDe(m.id) > 0 && !ids.has(m.id) ? m.id : nouvelIdentifiant(lues)
    ids.add(id)
    const bas = entier((m.niveaux as unknown[] | undefined)?.[0], BORNES.niveauMin, BORNES.niveauMax, 1)
    const haut = Math.max(bas, entier((m.niveaux as unknown[] | undefined)?.[1], BORNES.niveauMin, BORNES.niveauMax, bas))
    const lieux = Array.isArray(m.lieux) ? m.lieux : []
    const combats = Array.isArray(m.combats) ? m.combats : []
    const b = (m.boss && typeof m.boss === 'object' ? m.boss : {}) as Record<string, unknown>
    const renforts = typeof b.renforts === 'string' && troupeConnue(b.renforts) ? b.renforts : undefined
    lues.push({
      id, nom: texte(m.nom, BORNES.nomMax), accroche: texte(m.accroche, BORNES.accrocheMax), ouverture: texte(m.ouverture, BORNES.ouvertureMax),
      victoire: texte(m.victoire, BORNES.finMax), defaite: texte(m.defaite, BORNES.finMax), niveaux: [bas, haut],
      lieux: Array.from({ length: BORNES.lieux }, (_, i) => { const l = (lieux[i] ?? {}) as Record<string, unknown>; return { nom: texte(l.nom, BORNES.lieuMax), scene: texte(l.scene, BORNES.sceneMax) } }),
      combats: COMBATS_PAR_LIEU.map((n, i) => Array.from({ length: n }, (_, j) => lireCombat((Array.isArray(combats[i]) ? combats[i] : [])[j], connu))),
      boss: { monstre: typeof b.monstre === 'string' && connu(b.monstre) ? b.monstre : '', ...(renforts ? { renforts } : {}) },
    })
  }
  return lues
}

/** Les monstres que la campagne nomme (combats maison et boss) : ni modifiés ni supprimés tant qu'une partie la joue. */
export const monstresDe = (def: CampagneMaison): string[] => [...new Set([...def.combats.flat().flatMap((c) => (estTroupe(c) ? [] : c.monstres)), ...(def.boss.monstre ? [def.boss.monstre] : [])])]

// ---------- De la définition à l'histoire jouée ----------

/** Identifiant de la rencontre d'un combat maison, et du boss : `maison:<lieu>:<chemin>`, `maison:boss`. */
export const idCombat = (lieu: number, chemin: number) => `maison:${lieu}:${chemin}`
export const ID_BOSS = 'maison:boss'

/** Le combat maison (ou le boss) qu'un identifiant de rencontre désigne dans la copie ; `undefined` : une troupe du jeu. */
export function combatDeRencontre(def: CampagneMaison, id: string): { nom: string } | 'boss' | undefined {
  if (id === ID_BOSS) return 'boss'
  const [, lieu, chemin] = /^maison:(\d+):(\d+)$/.exec(id) ?? []
  const c = lieu ? def.combats[Number(lieu) - 1]?.[Number(chemin)] : undefined
  return c && !estTroupe(c) ? { nom: c.nom } : undefined
}

/** Toutes les troupes de renfort d'une troupe du jeu : ceux de ses paliers, sans doublon. */
const renfortsDe = (troupe: string): string[] => [...new Set(rencontreParId(troupe)?.paliers.flatMap((p) => p.renforts) ?? [])]

/** La campagne maison sous la forme d'une histoire du jeu : mêmes niveaux, mêmes huit étapes, mêmes combats fixes et même boss. */
export function versRecit(def: CampagneMaison): Recit {
  const parcours: CombatParcours[][] = def.combats.map((choix, i) => choix.map((c, j): CombatParcours => {
    if (estTroupe(c)) return { rencontre: rencontreParId(c.troupe)! }
    const palier = { depuis: 1, nom: c.nom, texte: '', noyaux: [[...c.monstres]], renforts: [] }
    return { rencontre: { id: idCombat(i + 1, j), paliers: [palier], ...(c.terrain ? { terrain: structuredClone(c.terrain) } : {}) } satisfies Rencontre, fixe: true }
  }))
  const renforts = def.boss.renforts ? renfortsDe(def.boss.renforts) : []
  const rencontreBoss: Rencontre = { id: ID_BOSS, paliers: [{ depuis: 1, nom: '', texte: '', noyaux: [[def.boss.monstre]], renforts }] }
  // `id` : le dictionnaire des histoires n'est jamais lu pour une campagne maison (`maison`).
  return { id: def.id as IdRecit, niveaux: niveauxDe(def), rencontres: [], boss: { rencontre: ID_BOSS, monstre: def.boss.monstre, renforts }, rencontreBoss, parcours, maison: true }
}

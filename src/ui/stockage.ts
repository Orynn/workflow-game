import { lireCampagne, type Campagne } from '../moteur/campagne'
import { CARTES } from '../moteur/cartes'
import { CLASSES_DEPART } from '../moteur/classes'
import { GROUPE_MAX, INFOS, normaliser, nouvelleFiche } from '../moteur/fiches'
import { MONSTRES_MAX, PROFILS, RENCONTRES, type Difficulte } from '../moteur/monstres'
import { enregistrerCartesMaison, fichesConnues, lireCartesMaison, partieConnue, type DefCarte } from '../moteur/cartes-maison'
import { enregistrerMonstresMaison, lireMonstresMaison, type DefMonstre } from '../moteur/monstres-maison'
import { lireRencontresMaison, type RencontreMaison } from '../moteur/rencontres-maison'
import { equipementDe } from '../moteur/objets'
import { lireTouches, type TouchesChoisies } from './clavier'
import { LECONS } from '../moteur/tutoriel'
import { COUVERTS, ZONES, type Terrain } from '../moteur/terrain'
import type { Fiche, Partie } from '../moteur/types'

const CLE = 'lames-et-destin-1'

export interface Reglages {
  fiches: Fiche[]
  /** Identifiants des fiches qui partent au combat. */
  groupe: string[]
  rencontre: string
  difficulte: Difficulte
  libre: string[]
  /** Les monstres inventés par le joueur (30 au plus) : le jeu les met dans `PROFILS` à la lecture et à chaque changement. */
  monstresMaison: DefMonstre[]
  /** Les troupes de « Rencontre libre » gardées sous un nom (20 au plus). Absent d'une ancienne sauvegarde : liste vide. */
  rencontresMaison: RencontreMaison[]
  /** Les cartes inventées par le joueur (30 au plus) : le jeu les met dans `CARTES` à la lecture et à chaque changement. */
  cartesMaison: DefCarte[]
  rapide: boolean
  /** Prochain combat libre : un meneur joue les monstres. */
  meneur: boolean
  /** Prochaine campagne : un meneur joue les monstres de chaque combat. */
  meneurCampagne: boolean
  /** Raccourcis à une touche (WCAG 2.1.4) : cochés au départ. Tab, Entrée, Échap et les flèches marchent toujours. */
  raccourcis: boolean
  /** Touches changées par le joueur ; vide : celles d'origine. */
  touches: TouchesChoisies
  /** Sons du combat, fabriqués par le navigateur : cochés au départ. */
  sons: boolean
  /** Volume des sons : 1 bas, 2 moyen (au départ), 3 haut. */
  volume: 1 | 2 | 3
  /** Animations du combat : cochées au départ ; décochées, elles sont réduites comme avec `prefers-reduced-motion`. */
  animations: boolean
  /** Langue du texte du SRD. */
  langue: 'fr' | 'en'
  /** Héros dont les réactions se jouent toutes seules. */
  auto: string[]
  partie: Partie | null
  /** Fiches et monstres au début du combat en cours, pour le rejouer. */
  depart: { fiches: Fiche[]; monstres: string[]; /** Absent avant le terrain : aucun couvert. */ terrain?: Terrain; /** Absent : pas de meneur. */ meneur?: true } | null
  /** La campagne en cours, sur des copies des fiches. Absente d'une sauvegarde d'avant le mode campagne. */
  campagne: Campagne | null
  /** L'écran de la campagne est ouvert à la place de l'accueil. */
  ecranCampagne: boolean
  tutoriel: EtatTutoriel
}

/** Le tutoriel, à part du combat et du départ du joueur : jamais mêlé à `partie`, `depart` ni aux fiches. */
export interface EtatTutoriel {
  /** L'accueil propose « Apprendre à jouer » : ni refusé, ni commencé, ni déjà joué. */
  propose: boolean
  /** Leçon en cours ; `LECONS.length` : l'écran de fin ; `null` : pas de tutoriel ouvert. */
  etape: number | null
  /** Le combat du tutoriel (absent à l'écran de fin). */
  partie: Partie | null
}

const DIFFICULTES: Difficulte[] = ['faible', 'modérée', 'élevée', 'extrême']

export const FICHES_MAX = 24

function lireFiches(lues: unknown): Fiche[] {
  const vues = new Set<string>()
  const fiches = (Array.isArray(lues) ? lues : []).filter((f) => f && Object.hasOwn(INFOS, f.classe)).map(normaliser)
    .filter((f) => !vues.has(f.id) && vues.add(f.id)).slice(0, FICHES_MAX)
  return fiches.length ? fiches : CLASSES_DEPART.map((c) => nouvelleFiche(c))
}

/** Terrain relu : seuls les couverts connus sont gardés, un terrain absent ou abîmé n'a aucun couvert. */
export function lireTerrain(lu: unknown): Terrain {
  const t: Terrain = {}
  for (const camp of ['heros', 'monstres'] as const) for (const rang of ['avant', 'arriere'] as const) {
    const id = (lu as Terrain | null | undefined)?.[camp]?.[rang]
    if (typeof id === 'string' && Object.hasOwn(COUVERTS, id)) (t[camp] ??= {})[rang] = id
    const zone = (lu as Terrain | null | undefined)?.danger?.[camp]?.[rang]
    if (typeof zone === 'string' && Object.hasOwn(ZONES, zone)) ((t.danger ??= {})[camp] ??= {})[rang] = zone
  }
  if (t.danger && (lu as Terrain | null | undefined)?.dangerMobile === true) t.dangerMobile = true
  const piege = (lu as Terrain | null | undefined)?.piege
  if (piege === 'avant' || piege === 'arriere') t.piege = piege
  const piegeMonstres = (lu as Terrain | null | undefined)?.piegeMonstres
  if (piegeMonstres === 'avant' || piegeMonstres === 'arriere') t.piegeMonstres = piegeMonstres
  return t
}

/** Départ du combat relu ; `meneur` n'est gardé que s'il vaut `true`. */
function lireDepart(d: NonNullable<Reglages['depart']>): NonNullable<Reglages['depart']> {
  const { meneur, ...reste } = d
  return { ...reste, fiches: lireFiches(d.fiches), ...(d.terrain && { terrain: lireTerrain(d.terrain) }), ...(meneur === true && { meneur: true as const }) }
}

/** Relit la sauvegarde du navigateur ; tout champ absent ou abîmé reprend sa valeur par défaut. */
export function charger(): Reglages {
  let lu: Partial<Reglages> = {}
  try {
    lu = JSON.parse(localStorage.getItem(CLE) ?? '{}') ?? {}
  } catch { /* stockage indisponible ou illisible : on repart de zéro */ }
  // Les cartes maison avant toute fiche et tout combat : ils les nomment.
  const cartesMaison = lireCartesMaison(lu.cartesMaison)
  enregistrerCartesMaison(cartesMaison)
  const fiches = lireFiches(lu.fiches)
  const ids = (x: unknown) => (Array.isArray(x) ? fiches.map((f) => f.id).filter((id) => x.includes(id)) : [])
  const groupe = ids(lu.groupe).slice(0, GROUPE_MAX)
  // Les monstres maison d'abord : `libre`, `partie` et `depart` les nomment.
  const monstresMaison = lireMonstresMaison(lu.monstresMaison)
  enregistrerMonstresMaison(monstresMaison)
  const rencontresMaison = lireRencontresMaison(lu.rencontresMaison, (id) => Object.hasOwn(PROFILS, id))
  reparer(lu.partie)
  // Une campagne abîmée est écartée : les fiches de l'accueil sont lues à part.
  const campagne = lireCampagne(lu.campagne)
  const libre = Array.isArray(lu.libre) ? lu.libre.filter((m) => typeof m === 'string' && Object.hasOwn(PROFILS, m)).slice(0, MONSTRES_MAX) : []
  return {
    fiches,
    groupe: groupe.length ? groupe : fiches.filter((f) => f.id !== 'roublard').slice(0, GROUPE_MAX).map((f) => f.id),
    rencontre: lu.rencontre === 'libre' || RENCONTRES.some((r) => r.id === lu.rencontre) ? lu.rencontre! : 'embuscade',
    difficulte: DIFFICULTES.includes(lu.difficulte!) ? lu.difficulte! : 'modérée',
    libre: libre.length ? libre : ['gobelin', 'gobelin', 'loup'],
    monstresMaison,
    rencontresMaison,
    cartesMaison,
    rapide: lu.rapide === true,
    meneur: lu.meneur === true,
    meneurCampagne: lu.meneurCampagne === true,
    raccourcis: lu.raccourcis !== false,
    touches: lireTouches(lu.touches),
    sons: lu.sons !== false,
    volume: lu.volume === 1 || lu.volume === 3 ? lu.volume : 2,
    animations: lu.animations !== false,
    langue: lu.langue === 'en' ? 'en' : 'fr',
    auto: ids(lu.auto),
    // Un combat qui nomme un monstre devenu inconnu (un monstre maison supprimé) est écarté.
    partie: lu.partie && lu.partie.heros?.length > 0 && lu.partie.monstres?.length > 0 && lu.partie.monstres.every((m) => Object.hasOwn(PROFILS, m?.profil)) && partieConnue(lu.partie) ? lu.partie : null,
    depart: lu.depart && Array.isArray(lu.depart.fiches) && Array.isArray(lu.depart.monstres) && lu.depart.monstres.every((m) => typeof m === 'string' && Object.hasOwn(PROFILS, m)) && fichesConnues(lu.depart.fiches) ? lireDepart(lu.depart) : null,
    campagne,
    ecranCampagne: !!campagne && lu.ecranCampagne === true,
    tutoriel: lireTutoriel(lu, fiches),
  }
}

/** Remet à niveau un combat enregistré par une ancienne version (le combat en cours et celui du tutoriel). */
function reparer(partie: Partie | null | undefined) {
  const lu = { partie }
  // Les combats enregistrés avant l'import n'ont pas de caractéristique d'attaque.
  if (Array.isArray(lu.partie?.heros)) for (const h of lu.partie.heros) {
    h.attaque ??= INFOS[h.classe]?.attaque
    // Ni, avant les niveaux 5 et plus, de quoi suivre les sorts et les pouvoirs de haut niveau.
    h.concentrationNiveau ??= h.concentration ? (CARTES[h.concentration]?.emplacement ?? 0) : 0
    h.inflexible ??= 0
    // Ni, avant les sorts au choix, de sorts sans concentration ou de PV temporaires.
    h.presences ??= []
    h.temporaires ??= 0
    // Ni, avant les espèces et les dons, de traits.
    h.traits ??= []
    h.resistances ??= []
    // Ni, avant les armes et les objets, d'équipement.
    h.equipement ??= equipementDe({})
    h.consommes ??= []
  }
  // Ni, avant le terrain, de couvert : tout y est à découvert.
  if (lu.partie && typeof lu.partie === 'object') lu.partie.terrain = lireTerrain(lu.partie.terrain)
  if (Array.isArray(lu.partie?.monstres)) for (const m of lu.partie.monstres) {
    m.volontes ??= 0
    m.brule ??= false
    m.usages ??= {}
  }
  // Ni, avant les phases qui invoquent, de phase d'invocation pour la liche : sa phase 1 d'alors (le phylactère) est devenue la 2e.
  // Une liche déjà sous 35 % est donc aussi passée sous 65 % : on la compte, sans rien invoquer après coup.
  if (lu.partie && typeof lu.partie === 'object' && !lu.partie.invocations) {
    if (Array.isArray(lu.partie.monstres)) for (const m of lu.partie.monstres) if (m.profil === 'liche' && (m.phase ?? 0) >= 1) m.phase = m.phase! + 1
    lu.partie.invocations = true
  }
  // Le mode meneur : sans lui, ou avec une liste d'attente abîmée, le combat se joue comme avant.
  if (lu.partie && typeof lu.partie === 'object') {
    const q = lu.partie
    const lue: unknown = q.attenteMeneur
    delete q.attenteMeneur
    if (q.meneur !== true) delete q.meneur
    else if (lue !== undefined) {
      // Seuls attendent un monstre debout qui n'a pas encore choisi. Une liste illisible se refait avec tous ceux-là : sinon ils resteraient muets.
      const attendent = (Array.isArray(q.monstres) ? q.monstres : []).filter((m) => m.pv > 0 && !m.intention).map((m) => m.id)
      const attente = Array.isArray(lue) ? attendent.filter((id) => lue.includes(id)) : attendent
      if (attente.length) q.attenteMeneur = attente
    }
  }
}

/**
 * Le tutoriel relu. La proposition reste tant que le joueur n'a ni joué ni refusé : une sauvegarde qui a déjà un combat,
 * une campagne ou des fiches modifiées compte comme « a déjà joué ». Une leçon ou un combat illisible ferme le tutoriel, sans toucher au reste.
 */
function lireTutoriel(lu: Partial<Reglages>, fiches: Fiche[]): EtatTutoriel {
  const ecrit: Partial<EtatTutoriel> = lu.tutoriel && typeof lu.tutoriel === 'object' ? lu.tutoriel : {}
  const dejaJoue = !!lu.partie || !!lu.depart || !!lu.campagne || JSON.stringify(fiches.map(normaliser)) !== JSON.stringify(CLASSES_DEPART.map((c) => normaliser(nouvelleFiche(c))))
  const propose = ecrit.propose !== false && !dejaJoue
  const etape = ecrit.etape
  if (typeof etape !== 'number' || !Number.isInteger(etape) || etape < 0 || etape > LECONS.length) return { propose, etape: null, partie: null }
  if (etape === LECONS.length) return { propose, etape, partie: null }
  const partie = ecrit.partie
  try {
    reparer(partie)
    const lisible = !!partie && Array.isArray(partie.heros) && Array.isArray(partie.monstres) && partie.monstres.length > 0 && ['guerrier', 'magicien'].every((id) => partie.heros.some((h) => h?.id === id)) && partie.heros.every((h) => h && typeof h === 'object') && partie.monstres.every((m) => m && typeof m === 'object')
    if (lisible) return { propose, etape, partie }
  } catch { /* un combat trop abîmé pour être remis à niveau : le tutoriel se ferme */ }
  return { propose, etape: null, partie: null }
}

export function sauver(r: Reglages) {
  try {
    localStorage.setItem(CLE, JSON.stringify(r))
  } catch { /* navigation privée : la partie continue sans sauvegarde */ }
}

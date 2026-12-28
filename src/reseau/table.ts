// Relier les joueurs dans une page claude.ai. L'hôte de la page offre `room` : de petits messages à tous ceux qui ont la page ouverte,
// qui peuvent se perdre. Ce fichier en fait des canaux sûrs : découpés, numérotés, confirmés et renvoyés au besoin.
import { TAILLE_MAX } from '../moteur/partage'
import type { Canal } from './canal'
import { NOM_MAX } from './messages'

// ---------- Ce que la page reçoit de claude.ai (la partie dont le jeu se sert) ----------

export interface Present { peer: string; isMe: boolean; sameTab: boolean; kind: string; presence: Readonly<Record<string, unknown>> }
interface Recu extends Omit<Present, 'presence'> { data?: unknown }
type Erreur = (e: { code: string }) => void
export interface Groupe {
  emit(sujet: string, donnees?: unknown): Promise<void>
  on(sujet: string, f: (m: Recu) => void, erreur?: Erreur): () => void
  presence(champs: Record<string, unknown>): Promise<void>
  peers(): readonly Present[]
  onPeers(f: (c: { peers: readonly Present[] }) => void, erreur?: Erreur): () => void
}
export interface Piece extends Groupe { leave(): Promise<void> }
export interface Hall extends Groupe { join(nom: string): Promise<Piece> }

/** Le seul sujet des messages : à ouvrir aux contributeurs dans la déclaration de l'artefact, `{ room: { topics: { jeu: 'interact' } } }`. */
export const SUJET = 'jeu'

// ---------- Réglages ----------

/** Un message porte au plus 4 Kio de JSON : la place du texte, une fois ses guillemets échappés, et de l'enveloppe. */
const MORCEAU = 3400
/** Morceaux envoyés sans attendre leur confirmation. */
const FENETRE = 8
const RENVOI = 1500
/** Messages par seconde, et réserve : bien en dessous de ce que la page a le droit d'envoyer. */
const DEBIT = 20
const RESERVE = 40
/** Un joueur disparu si peu de temps n'est pas parti : la page se reconnecte d'elle-même. */
export const ABSENCE = 5000
const BATTEMENT = 10_000

/** `a` : le destinataire ; `s` : la connexion. Puis un morceau, une confirmation (« tout reçu avant `k` ») ou une fin. */
type Trame = { a: string; s: string } & ({ n: number; d: string; f?: 1 } | { k: number } | { x: 1 })

function lireTrame(x: unknown, moi: string): Trame | null {
  const m = x as Record<string, unknown> | null
  if (!m || typeof m !== 'object' || m.a !== moi || typeof m.s !== 'string' || m.s.length > 40) return null
  const base = { a: moi, s: m.s }
  const rang = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0
  if (m.x === 1) return { ...base, x: 1 }
  if (rang(m.k)) return { ...base, k: m.k }
  if (rang(m.n) && typeof m.d === 'string' && m.d.length <= 4096) return { ...base, n: m.n, d: m.d, ...(m.f === 1 && { f: 1 as const }) }
  return null
}

/** Tout en ASCII : un caractère compte alors toujours pour un octet, et aucun n'est coupé en deux. Les textes sont du JSON, qui se relit pareil. */
const ascii = (json: string) => json.replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)

/** Découpe un texte en morceaux qui tiennent chacun dans un message, guillemets échappés compris. */
export function decouper(texte: string): string[] {
  const morceaux: string[] = []
  for (let i = 0; i < texte.length;) {
    let n = MORCEAU
    while (JSON.stringify(texte.slice(i, i + n)).length > MORCEAU) n = Math.floor(n * 0.8)
    morceaux.push(texte.slice(i, i + n))
    i += n
  }
  return morceaux
}

/** Une connexion avec un autre joueur, par-dessus les messages de la pièce. */
class Tuyau implements Canal {
  surTexte: Canal['surTexte'] = null
  surFermeture: Canal['surFermeture'] = null
  private ouvert = true
  // Envoi
  private textes: string[] = []
  private file: { d: string; f?: 1 }[] = []
  /** Rang du premier morceau de `file`, pas encore confirmé. */
  private base = 0
  private partis = 0
  private paquet: ReturnType<typeof setTimeout> | undefined
  private renvoi: ReturnType<typeof setTimeout> | undefined
  // Réception
  private attendu = 0
  private avance = new Map<number, { d: string; f?: 1 }>()
  private recu = ''
  private accuse: ReturnType<typeof setTimeout> | undefined
  private battement: ReturnType<typeof setInterval> | undefined

  constructor(readonly pair: string, readonly session: string, private emettre: (t: Trame) => void, private occupe: () => boolean, private oublier: () => void, bat = false) {
    // Le téléphone a pu dormir : si l'autre côté a oublié cette connexion, sa réponse le dit et le joueur se reconnecte.
    if (bat) this.battement = setInterval(() => this.emettre({ a: pair, s: session, k: this.attendu }), BATTEMENT)
  }

  envoyer(texte: string) {
    if (!this.ouvert) return
    this.textes.push(ascii(texte))
    // Les messages d'un même instant partent ensemble.
    this.paquet ??= setTimeout(() => {
      this.paquet = undefined
      const morceaux = decouper(this.textes.splice(0).join('\n'))
      this.file.push(...morceaux.map((d, i) => ({ d, ...(i === morceaux.length - 1 && { f: 1 as const }) })))
      this.pousser()
    }, 20)
  }

  private pousser() {
    while (this.partis < Math.min(this.file.length, FENETRE)) {
      this.emettre({ a: this.pair, s: this.session, n: this.base + this.partis, ...this.file[this.partis] })
      this.partis++
    }
    if (this.file.length) this.renvoi ??= setTimeout(() => {
      this.renvoi = undefined
      // Des messages attendent encore de partir : les renvoyer ne ferait que grossir la file.
      if (!this.occupe()) this.partis = 0
      this.pousser()
    }, RENVOI)
  }

  lire(t: Trame) {
    if (!this.ouvert) return
    if ('x' in t) return this.finir()
    if ('k' in t) {
      const n = t.k - this.base
      if (n <= 0 || n > this.file.length) return
      this.file.splice(0, n)
      this.base = t.k
      this.partis = Math.max(0, this.partis - n)
      clearTimeout(this.renvoi)
      this.renvoi = undefined
      return this.pousser()
    }
    if (t.n >= this.attendu && t.n < this.attendu + 2 * FENETRE) this.avance.set(t.n, t)
    const complets: string[] = []
    for (let m = this.avance.get(this.attendu); m; m = this.avance.get(this.attendu)) {
      this.avance.delete(this.attendu++)
      this.recu += m.d
      // Personne n'envoie autant : la connexion est coupée plutôt que de remplir la mémoire.
      if (this.recu.length > TAILLE_MAX * 2) return this.fermer()
      if (m.f) {
        complets.push(...this.recu.split('\n'))
        this.recu = ''
      }
    }
    this.accuse ??= setTimeout(() => {
      this.accuse = undefined
      if (this.ouvert) this.emettre({ a: this.pair, s: this.session, k: this.attendu })
    }, 40)
    for (const texte of complets) this.surTexte?.(texte)
  }

  /** Envoie ce qui attend encore (souvent la raison du départ), puis ferme. Deux fois : après, plus personne ne renvoie un message perdu. */
  fermer() {
    if (!this.ouvert) return
    if (this.textes.length) {
      clearTimeout(this.paquet)
      this.file.push(...decouper(this.textes.splice(0).join('\n')).map((d, i, l) => ({ d, ...(i === l.length - 1 && { f: 1 as const }) })))
      this.pousser()
      this.partis = 0
      this.pousser()
    }
    for (let i = 0; i < 2; i++) this.emettre({ a: this.pair, s: this.session, x: 1 })
    this.finir()
  }

  finir() {
    if (!this.ouvert) return
    this.ouvert = false
    clearInterval(this.battement)
    for (const m of [this.paquet, this.renvoi, this.accuse]) clearTimeout(m)
    this.oublier()
    this.surFermeture?.()
  }
}

export type Panne = 'interdit' | 'coupure'

/** Les connexions de cet appareil dans une pièce. L'hôte accepte celles qui arrivent ; un joueur en ouvre une vers l'hôte. */
export class Table {
  private tuyaux = new Map<string, Tuyau>()
  private absents = new Map<string, ReturnType<typeof setTimeout>>()
  private arrets: (() => void)[] = []
  private jetons = RESERVE
  private attente: Trame[] = []
  private debit: ReturnType<typeof setTimeout> | undefined
  private dernier = Date.now()
  private finie = false

  constructor(readonly piece: Piece, private accueillir: ((c: Canal) => void) | null, private panne: (p: Panne) => void) {
    const perdue: Erreur = () => this.casser('coupure')
    this.arrets.push(
      piece.on(SUJET, (m) => this.recevoir(m), perdue),
      piece.onPeers(({ peers }) => this.surveiller(peers), perdue),
    )
  }

  private moi = () => this.piece.peers().find((p) => p.sameTab)?.peer

  /** Ouvre une connexion vers ce joueur. */
  ouvrir(pair: string): Canal {
    return this.creer(pair, Math.random().toString(36).slice(2, 12) + Date.now().toString(36))
  }

  private creer(pair: string, session: string): Tuyau {
    const cle = `${pair}|${session}`
    const t = new Tuyau(pair, session, (x) => this.emettre(x), () => this.attente.length > 0, () => this.tuyaux.delete(cle), !this.accueillir)
    this.tuyaux.set(cle, t)
    return t
  }

  private recevoir(m: Recu) {
    if (m.sameTab || m.kind !== 'viewer') return
    const moi = this.moi()
    const t = moi && lireTrame(m.data, moi)
    if (!t) return
    let tuyau = this.tuyaux.get(`${m.peer}|${t.s}`)
    if (!tuyau && !('x' in t)) {
      if (!this.accueillir || !('n' in t) || t.n > 0) {
        // Une connexion oubliée d'un côté : l'autre doit en ouvrir une neuve.
        return this.emettre({ a: m.peer, s: t.s, x: 1 })
      }
      // Une seule connexion par page : la nouvelle remplace l'ancienne.
      for (const x of [...this.tuyaux.values()]) if (x.pair === m.peer) x.finir()
      tuyau = this.creer(m.peer, t.s)
      this.accueillir(tuyau)
    }
    tuyau?.lire(t)
  }

  private surveiller(peers: readonly Present[]) {
    const la = new Set(peers.map((p) => p.peer))
    for (const [pair, minuteur] of this.absents) if (la.has(pair)) {
      clearTimeout(minuteur)
      this.absents.delete(pair)
    }
    for (const { pair } of this.tuyaux.values()) if (!la.has(pair) && !this.absents.has(pair)) this.absents.set(pair, setTimeout(() => {
      this.absents.delete(pair)
      for (const t of [...this.tuyaux.values()]) if (t.pair === pair) t.finir()
    }, ABSENCE))
  }

  private emettre(t: Trame) {
    if (this.finie) return
    this.attente.push(t)
    this.vider()
  }

  private vider() {
    const t = Date.now()
    this.jetons = Math.min(RESERVE, this.jetons + ((t - this.dernier) / 1000) * DEBIT)
    this.dernier = t
    while (this.attente.length && this.jetons >= 1) {
      this.jetons--
      this.piece.emit(SUJET, this.attente.shift()).catch((e: { code?: string }) => {
        // Un message perdu sera renvoyé ; un message interdit ne passera jamais.
        if (e?.code === 'not_permitted') this.casser('interdit')
      })
    }
    if (this.attente.length) this.debit ??= setTimeout(() => {
      this.debit = undefined
      this.vider()
    }, 1000 / DEBIT)
  }

  private casser(p: Panne) {
    if (this.finie) return
    this.panne(p)
    this.quitter()
  }

  /** Ferme tout et sort de la pièce. */
  quitter() {
    if (this.finie) return
    for (const t of [...this.tuyaux.values()]) t.fermer()
    // Les derniers messages (« la partie est fermée ») partent avant la sortie.
    this.jetons = RESERVE
    this.vider()
    this.finie = true
    clearTimeout(this.debit)
    for (const m of this.absents.values()) clearTimeout(m)
    for (const f of this.arrets) f()
    setTimeout(() => void this.piece.leave().catch(() => {}), 300)
  }
}

// ---------- Trouver une partie ----------

export interface PartieOuverte { code: string; nom: string; joueurs: number; /** Un combat est commencé : on ne peut pas entrer, sauf pour y revenir. */ enCours: boolean }

const CODE = /^[a-z0-9]{8}$/
export const nouveauCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('')
export const nomPiece = (code: string) => `partie-${code}`

/** Les parties annoncées par les pages ouvertes. */
export function partiesOuvertes(peers: readonly Present[]): PartieOuverte[] {
  const vues = new Set<string>()
  return peers.flatMap((p) => {
    const x = p.presence.partie as Record<string, unknown> | undefined
    if (p.sameTab || p.kind !== 'viewer' || !x || typeof x !== 'object' || typeof x.code !== 'string' || !CODE.test(x.code) || vues.has(x.code)) return []
    vues.add(x.code)
    return [{ code: x.code, nom: typeof x.nom === 'string' ? x.nom.slice(0, NOM_MAX) : '', joueurs: Number.isInteger(x.joueurs) ? Number(x.joueurs) : 1, enCours: x.enCours === true }]
  }).slice(0, 20)
}

/** L'hôte de cette pièce, s'il est là : la page la plus récente qui se dit telle. */
export const hoteDe = (peers: readonly Present[]): Present | undefined =>
  peers.filter((p) => p.kind === 'viewer' && !p.sameTab && p.presence.hote === true).at(-1)

/** Attend l'hôte dans la pièce ; `null` s'il n'y est pas à temps. */
export function attendreHote(piece: Piece, delai = 8000): Promise<Present | null> {
  return new Promise((fini) => {
    let arret = () => {}
    const rendre = (p: Present | null) => {
      clearTimeout(minuteur)
      queueMicrotask(() => arret())
      fini(p)
    }
    const minuteur = setTimeout(() => rendre(null), delai)
    arret = piece.onPeers(({ peers }) => {
      const h = hoteDe(peers)
      if (h) rendre(h)
    }, () => rendre(null))
  })
}

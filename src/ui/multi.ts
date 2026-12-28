// Le jeu à plusieurs, côté page : créer ou rejoindre une partie, garder la connexion, et tenir l'écran de combat au courant.
// Les règles de la partie sont dans `reseau/` ; ce fichier ne dessine rien (voir `salon.ts`) et passe par `Page` pour toucher à l'écran.
import { debout } from '../moteur/combat'
import { GROUPE_MAX } from '../moteur/fiches'
import type { Creations } from '../moteur/partage'
import type { Action, Fiche, Message, Partie } from '../moteur/types'
import { paire } from '../reseau/canal'
import type { Salon } from '../reseau/messages'
import { Poste } from '../reseau/poste'
import { Salle, type Rencontre } from '../reseau/salle'
import { attendreHote, nomPiece, nouveauCode, partiesOuvertes, Table, type Hall, type PartieOuverte } from '../reseau/table'
import type { VueCombat } from './combat'
import type { Cle } from './textes'

/** `ferme` : rien n'est demandé à claude.ai tant que le joueur n'ouvre pas l'écran. */
export type Statut = 'ferme' | 'ouverture' | 'indisponible' | 'accueil' | 'connexion' | 'salon' | 'retour'

/** Ce que l'écran « Jouer à plusieurs » montre. */
export interface EtatMulti {
  statut: Statut
  parties: PartieOuverte[]
  erreur: Cle | null
  salon: Salon | null
  hote: boolean
  /** Une partie dont ce joueur était l'hôte peut reprendre. */
  aReprendre: boolean
  /** La dernière partie rejointe : ce joueur peut y revenir en plein combat. */
  connue: string | null
}

/** Ce que l'écran de combat a besoin de savoir de la partie. */
export interface VueMulti {
  /** Héros que ce joueur joue en ce moment (l'hôte joue aussi ceux des absents). */
  miens: string[]
  /** Ce joueur choisit les coups des monstres. */
  mene: boolean
  meneur: string
  hote: boolean
  /** Ce joueur a fini sa manche. */
  pret: boolean
  /** Noms de ceux que la fin de manche attend. */
  attendus: string[]
  /** Par héros : le nom de celui qui le joue. */
  noms: Record<string, string>
  /** Ce joueur a laissé passer le coup en attente. */
  passe: boolean
  coupure: boolean
}

export interface Page {
  hall(): Promise<Hall | null>
  /** L'état a changé : redessiner. */
  afficher(): void
  ouvrir(p: Partie): void
  /** Une action jouée par n'importe qui, à animer. */
  suivre(avant: Partie, apres: Partie): void
  /** Beaucoup d'un coup, après une coupure : montrer l'état sans rejouer. */
  rattraper(p: Partie): void
  /** Retour de l'écran de combat à la préparation. */
  fermer(): void
  refus(m: Message): void
  /** Le combat est fini : cette partie n'a que les héros du joueur, avec l'identifiant de leurs fiches. */
  reporter(p: Partie): void
  /** Fiches dont les réactions sont automatiques. */
  auto(): string[]
}

interface Garde {
  hote?: { code: string; jeton: string; salle?: string }
  invite?: { code: string; jeton: string }
  /** Le dernier combat reporté sur les fiches : un rechargement ne le reporte pas deux fois. */
  reporte?: string
}

const CLE_GARDE = 'lames-et-destin-multi'
/** Cet onglet était dans une partie : un rechargement y revient tout seul. Un autre onglet, non. */
const CLE_ONGLET = 'lames-et-destin-multi-onglet'
const RETOUR_MAX = 180_000
const REPONSE_MAX = 15_000

const jetonNeuf = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => x.toString(36)).join('-')
const pause = (ms: number) => new Promise<void>((f) => setTimeout(f, ms))

export class Multi {
  private statut: Statut = 'ferme'
  private parties: PartieOuverte[] = []
  private erreur: Cle | null = null
  private hall: Hall | null = null
  private arretHall = () => {}
  private salle: Salle | null = null
  private table: Table | null = null
  private poste: Poste | null = null
  private code = ''
  private garde: Garde
  /** Change à chaque entrée ou sortie : une étape lente d'avant ne compte plus. */
  private tour = 0
  /** Numéro du combat montré à l'écran. */
  private montre = 0
  /** Numéro du dernier combat dont ce joueur a fermé l'écran de fin : il ne se rouvre pas. */
  private vu = 0
  /** Après une coupure : le combat montré se remet à jour d'un coup. */
  private raccord = false
  private autoRegle = 0
  private passe = false
  private envoye = ''
  private annonce = ''
  private ecriture: ReturnType<typeof setTimeout> | undefined

  constructor(private page: Page) {
    try {
      this.garde = JSON.parse(localStorage.getItem(CLE_GARDE) ?? '{}') ?? {}
    } catch {
      this.garde = {}
    }
  }

  etat(): EtatMulti {
    return { statut: this.statut, parties: this.parties, erreur: this.erreur, salon: this.poste?.salon ?? null, hote: !!this.salle, aReprendre: !!this.garde.hote, connue: this.garde.invite?.code ?? null }
  }

  /** Dans une partie, ou en train d'y entrer ou d'y revenir. */
  get dedans() { return ['connexion', 'salon', 'retour'].includes(this.statut) }
  get estHote() { return !!this.salle }

  /** Cet onglet était dans une partie avant son rechargement. */
  static aReprendre() {
    try { return !!sessionStorage.getItem(CLE_ONGLET) } catch { return false }
  }

  // ---------- Entrer et sortir ----------

  /** Demande à claude.ai les visiteurs de la page. Sans effet si c'est déjà fait. */
  async ouvrir() {
    if (this.statut !== 'ferme' && this.statut !== 'indisponible') return
    this.statut = 'ouverture'
    this.page.afficher()
    const hall = await this.page.hall().catch(() => null)
    if (!hall) {
      this.statut = 'indisponible'
      return this.page.afficher()
    }
    this.hall = hall
    this.statut = 'accueil'
    this.arretHall = hall.onPeers(({ peers }) => {
      const parties = partiesOuvertes(peers)
      if (JSON.stringify(parties) === JSON.stringify(this.parties)) return
      this.parties = parties
      if (this.statut === 'accueil') this.page.afficher()
    }, () => {
      this.arretHall()
      if (this.dedans) return
      this.statut = 'indisponible'
      this.page.afficher()
    })
    this.page.afficher()
    let onglet: string | null = null
    try { onglet = sessionStorage.getItem(CLE_ONGLET) } catch { /* pas de reprise automatique */ }
    if (onglet === 'hote' && this.garde.hote) void this.heberger(this.garde.hote)
    else if (onglet === 'invite' && this.garde.invite) void this.joindre(Date.now() + RETOUR_MAX)
  }

  creer(nom: string) {
    if (this.statut !== 'accueil') return
    this.nom = nom
    void this.heberger({ code: nouveauCode(), jeton: jetonNeuf() })
  }

  reprendre(nom: string) {
    const { hote } = this.garde
    if (this.statut !== 'accueil' || !hote) return
    this.nom = nom
    // Un autre onglet la tient déjà ouverte.
    if (this.parties.some((p) => p.code === hote.code)) {
      this.erreur = 'multi.err.ailleurs'
      return this.page.afficher()
    }
    void this.heberger(hote)
  }

  rejoindre(code: string, nom: string) {
    if (this.statut !== 'accueil') return
    this.nom = nom
    if (this.garde.invite?.code !== code) this.garder({ invite: { code, jeton: jetonNeuf() } })
    void this.joindre(0)
  }

  /** Le nom choisi, relu à chaque entrée. */
  nom = ''

  private async heberger(e: NonNullable<Garde['hote']>) {
    const tour = this.commencer(e.code)
    const piece = await this.hall!.join(nomPiece(e.code)).catch(() => null)
    if (tour !== this.tour) return void piece?.leave().catch(() => {})
    if (!piece) return this.terminer('multi.err.coupure')
    this.salle = (e.salle && Salle.reprendre(e.salle)) || new Salle()
    this.garder({ hote: e })
    this.onglet('hote')
    // L'hôte entre le premier, par un canal de sa propre page.
    const [a, b] = paire()
    this.salle.brancher(a)
    this.asseoir(new Poste(b, this.nom, e.jeton, this.ecoute(tour)))
    await pause(20)
    if (tour !== this.tour) return void piece.leave().catch(() => {})
    this.table = new Table(piece, (c) => this.salle?.brancher(c), (p) => {
      if (tour !== this.tour) return
      if (p === 'interdit') return this.terminer('multi.err.interdit')
      this.ecrire()
      this.lacher()
      this.statut = 'retour'
      this.page.afficher()
      void pause(3000).then(() => { if (this.statut === 'retour' && this.garde.hote) void this.heberger(this.garde.hote) })
    })
    await piece.presence({ hote: true }).catch(() => {})
  }

  /** Rejoint l'hôte de la partie gardée ; jusqu'à `limite`, une absence se réessaie. */
  private async joindre(limite: number) {
    const { code, jeton } = this.garde.invite!
    const tour = this.commencer(code, limite > 0)
    const piece = await this.hall!.join(nomPiece(code)).catch(() => null)
    const hote = piece && tour === this.tour ? await attendreHote(piece) : null
    if (tour !== this.tour) return void piece?.leave().catch(() => {})
    if (!piece || !hote) {
      void piece?.leave().catch(() => {})
      return this.reessayer(tour, limite)
    }
    this.table = new Table(piece, null, (p) => {
      if (tour !== this.tour) return
      if (p === 'interdit') this.terminer('multi.err.interdit')
      else this.reessayer(tour, Date.now() + RETOUR_MAX)
    })
    this.asseoir(new Poste(this.table.ouvrir(hote.peer), this.nom, jeton, this.ecoute(tour, limite)))
    void pause(REPONSE_MAX).then(() => { if (tour === this.tour && this.statut !== 'salon') this.reessayer(tour, limite) })
  }

  private reessayer(tour: number, limite: number) {
    if (tour !== this.tour) return
    if (Date.now() > limite) return this.terminer('multi.err.hote')
    this.lacher()
    this.statut = 'retour'
    this.page.afficher()
    const suivant = this.tour
    void pause(2000).then(() => { if (suivant === this.tour) void this.joindre(limite) })
  }

  private commencer(code: string, retour = false): number {
    this.lacher()
    if (code !== this.code) this.vu = 0
    this.code = code
    this.erreur = null
    this.statut = retour ? 'retour' : 'connexion'
    this.page.afficher()
    return this.tour
  }

  private asseoir(p: Poste) {
    this.poste = p
    this.raccord = this.montre > 0
    this.autoRegle = 0
    this.envoye = ''
  }

  /** Quitte la connexion en cours, sans toucher à ce qui est gardé ni à l'écran. */
  private lacher() {
    this.tour++
    this.poste?.quitter()
    this.table?.quitter()
    this.poste = this.table = this.salle = null
    this.annoncer()
  }

  private terminer(erreur: Cle | null) {
    this.lacher()
    if (erreur === 'multi.err.exclu' || erreur === 'multi.err.finie') this.garder({ invite: undefined })
    this.onglet(null)
    this.statut = 'accueil'
    this.erreur = erreur
    this.finDeCombat()
    this.page.afficher()
  }

  /** Le joueur s'en va : l'hôte ferme la partie pour tous, un invité garde sa place. */
  quitter() {
    if (!this.dedans) return
    if (this.salle) {
      this.salle.fermer()
      clearTimeout(this.ecriture)
      this.garder({ hote: undefined })
    }
    this.terminer(null)
  }

  private finDeCombat() {
    if (!this.montre) return
    this.montre = 0
    this.page.fermer()
  }

  // ---------- La partie parle ----------

  private ecoute(tour: number, limite = 0): ConstructorParameters<typeof Poste>[3] {
    const ici = (f: () => void) => { if (tour === this.tour) f() }
    return {
      salon: () => ici(() => {
        this.statut = 'salon'
        this.onglet(this.salle ? 'hote' : 'invite')
        this.noter()
        this.accorder()
        this.page.afficher()
      }),
      depart: () => ici(() => {
        this.passe = false
        this.accorder()
      }),
      action: (avant, apres) => ici(() => {
        this.passe = false
        this.noter()
        if (this.montre === this.poste!.salon?.combat && !this.raccord) {
          this.page.suivre(avant, apres)
          this.reporter()
        } else this.accorder()
      }),
      arret: () => ici(() => this.finDeCombat()),
      refus: (m) => ici(() => {
        this.passe = false
        this.page.refus(m)
      }),
      fin: (raison) => ici(() => {
        if (raison !== 'coupure') return this.terminer(`multi.err.${raison}`)
        // Entré, puis coupé : on revient pendant trois minutes. Jamais entré : l'hôte n'a pas répondu.
        this.reessayer(tour, this.statut === 'salon' ? Date.now() + RETOUR_MAX : limite)
      }),
    }
  }

  /** Ouvre l'écran du combat, ou le remet à jour, dès que ce poste a tout reçu. */
  private accorder() {
    const p = this.poste!
    const s = p.salon
    // Le combat a été arrêté pendant une coupure.
    if (s && !s.combat) return this.finDeCombat()
    if (!s?.combat || s.combat === this.vu || !p.partie || !p.aJour()) return
    if (this.autoRegle !== s.combat) {
      this.autoRegle = s.combat
      const auto = this.page.auto()
      const heros = s.heros.filter((h) => h.joueur === s.toi && auto.includes(h.fiche)).map((h) => h.id)
      if (heros.length) p.reglerAuto(heros)
    }
    if (this.montre !== s.combat) {
      this.montre = s.combat
      this.raccord = false
      this.page.ouvrir(p.partie)
    } else if (this.raccord) {
      this.raccord = false
      this.page.rattraper(p.partie)
    } else return
    this.reporter()
  }

  private reporter() {
    const { partie, salon } = this.poste!
    if (!partie || !salon || (partie.phase !== 'victoire' && partie.phase !== 'defaite')) return
    const marque = `${this.code}|${salon.combat}`
    if (this.garde.reporte === marque) return
    this.garder({ reporte: marque })
    const fiches = new Map(salon.heros.filter((h) => h.joueur === salon.toi).map((h) => [h.id, h.fiche]))
    this.page.reporter({ ...partie, heros: partie.heros.flatMap((h) => { const id = fiches.get(h.id); return id ? [{ ...h, id }] : [] }) })
  }

  /** L'hôte garde sa salle, pour un rechargement, et l'annonce aux visiteurs de la page. */
  private noter() {
    if (!this.salle) return
    this.annoncer()
    clearTimeout(this.ecriture)
    this.ecriture = setTimeout(() => this.ecrire(), 200)
  }

  /** Écrit tout de suite ce qui est en attente (la page se ferme). */
  ecrire() {
    clearTimeout(this.ecriture)
    if (this.salle && this.garde.hote) this.garder({ hote: { ...this.garde.hote, salle: this.salle.garder() } })
  }

  private annoncer() {
    const s = this.salle && this.poste?.salon
    const partie = s ? { code: this.code, nom: this.nom, joueurs: s.joueurs.filter((j) => j.present).length, enCours: this.salle!.enCours() } : null
    const texte = JSON.stringify(partie)
    if (texte === (this.annonce || 'null')) return
    this.annonce = texte
    void this.hall?.presence({ partie }).catch(() => {})
  }

  private garder(x: Partial<Garde>) {
    this.garde = { ...this.garde, ...x }
    try { localStorage.setItem(CLE_GARDE, JSON.stringify(this.garde)) } catch { /* navigation privée */ }
  }

  private onglet(x: 'hote' | 'invite' | null) {
    try {
      if (x) sessionStorage.setItem(CLE_ONGLET, x)
      else sessionStorage.removeItem(CLE_ONGLET)
    } catch { /* navigation privée */ }
  }

  // ---------- Avant le combat ----------

  /** Envoie les héros choisis s'ils ont changé ; hors combat seulement. */
  choisirHeros(ids: string[], camp: Creations) {
    const p = this.poste
    if (this.statut !== 'salon' || !p?.salon || this.montre || (p.salon.combat && !(p.partie && p.partie.phase !== 'heros' && p.partie.phase !== 'reaction'))) return
    const fiches = ids.flatMap((id) => camp.fiches.find((f) => f.id === id && f.pv > 0) ?? []).slice(0, GROUPE_MAX)
    const citees = new Set(fiches.flatMap((f) => f.cartesMaison ?? []))
    const texte = JSON.stringify([fiches, camp.cartesMaison.filter((c) => citees.has(c.id))])
    if (texte === this.envoye) return
    this.envoye = texte
    p.choisirHeros(fiches.map((f) => f.id), { ...camp, fiches })
  }

  choisirMeneur(id: string | null) { this.salle?.choisirMeneur(id) }
  exclure(id: string) { this.salle?.exclure(id) }
  niveaux(): number[] { return this.salle?.niveaux() ?? [] }

  lancer(r: Rencontre) {
    const refus = this.salle?.lancer(r)
    this.erreur = refus ? `multi.err.${refus}` : null
    if (refus) this.page.afficher()
  }

  // ---------- Pendant le combat ----------

  jouer(a: Action) {
    if (a.type === 'laisser') {
      this.passe = true
      this.page.afficher()
    }
    this.poste?.jouer(a)
  }

  /** « J'ai fini », ou l'inverse. */
  finir(pret: boolean, forcer = false) { this.poste?.finirManche(pret, forcer) }

  reglerAuto(heros: string[]) { this.poste?.reglerAuto(heros) }

  /** L'hôte arrête le combat pour tous ; un invité s'en va. */
  arreter() {
    if (this.salle) this.salle.arreter()
    else this.quitter()
  }

  /** L'écran de fin est vu : retour à la préparation. */
  fermerCombat() {
    this.vu = this.montre
    this.finDeCombat()
  }

  /** La fiche d'origine d'un héros de ce joueur. */
  ficheDe(heros: string): string | undefined {
    const s = this.poste?.salon
    return s?.heros.find((h) => h.id === heros && h.joueur === s.toi)?.fiche
  }

  /** Met la vue du combat d'accord avec la partie : qui joue quoi, qui on attend. */
  suivreVue(v: VueCombat) {
    const s = this.poste?.salon
    const coupure = this.statut !== 'salon' || this.raccord
    // Pendant une coupure, la dernière vue connue reste, sans rien pouvoir jouer.
    if (!s || (coupure && v.multi)) {
      if (v.multi) v.multi = { ...v.multi, coupure: true }
      return
    }
    const nom = (id: string | null) => s.joueurs.find((j) => j.id === id)?.nom ?? ''
    const present = (id: string | null) => !!s.joueurs.find((j) => j.id === id)?.present
    const meneur = present(s.meneur) ? s.meneur : s.hote
    const miens = s.heros.filter((h) => h.joue === s.toi).map((h) => h.id)
    v.multi = {
      miens, mene: meneur === s.toi, meneur: nom(meneur), hote: s.hote === s.toi, pret: s.prets.includes(s.toi),
      attendus: s.attendus.filter((id) => id !== s.toi).map(nom), noms: Object.fromEntries(s.heros.filter((h) => h.joue !== s.toi).map((h) => [h.id, nom(h.joue)])),
      passe: this.passe, coupure,
    }
    v.auto = v.auto.filter((id) => miens.includes(id))
    if (miens.length && !miens.includes(v.actif)) Object.assign(v, { actif: v.partie.heros.find((h) => miens.includes(h.id) && debout(h))?.id ?? miens[0], choisie: null, effort: [], emplacement: undefined })
  }
}

/** Des fiches qui n'ont que leur niveau : la rencontre se règle sur les héros de toute la partie, pas sur ceux de l'hôte. */
export const fichesDeNiveaux = (modele: Fiche, niveaux: number[]): Fiche[] => niveaux.map((niveau, i) => ({ ...modele, id: `n${i}`, niveau, pv: 1 }))

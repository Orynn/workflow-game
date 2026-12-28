// La salle, chez l'hôte : qui est là, qui joue quoi, et l'ordre des actions. Elle seule décide ; chaque appareil rejoue ensuite les mêmes actions.
// Sans affichage ni réseau : elle ne connaît que des canaux.
import { agir, debout, motifRefus } from '../moteur/combat'
import { GROUPE_MAX } from '../moteur/fiches'
import { fusionner, lirePartage, type Partage } from '../moteur/partage'
import { reactionAuto } from '../moteur/reflexes'
import type { DefMonstre } from '../moteur/monstres-maison'
import type { Terrain } from '../moteur/terrain'
import type { Action, Message, Partie } from '../moteur/types'
import type { Canal } from './canal'
import { empreinte, lireAction, lireDemande, LOT, ouvrirDepart, PROTOCOLE, type Annonce, type Demande, type Depart, type RaisonEntree, type RaisonReseau, type Salon } from './messages'

/** Quatre joueurs avec un héros chacun, et un meneur. */
export const JOUEURS_MAX = 5

interface Joueur {
  id: string
  nom: string
  jeton: string
  canal: Canal | null
  partage: Partage | null
  /** Numéro du dernier combat commencé avant son arrivée : il ne le concerne pas. */
  depuis: number
}

interface Combat {
  depart: Depart
  partie: Partie
  /** Empreinte avant toute action : une version différente du jeu se voit tout de suite. */
  empreinte: string
  actions: Action[]
  /** Par héros du combat : son joueur et sa fiche d'origine. */
  heros: Map<string, { joueur: string; fiche: string }>
  /** Joueurs prêts à finir la manche. */
  prets: Set<string>
  /** Héros dont le joueur ne réagit pas au coup en attente. */
  passes: Set<string>
}

export interface Rencontre { monstres: string[]; terrain: Terrain; graine: number; /** Les monstres maison de l'hôte. */ monstresMaison?: DefMonstre[] }

export class Salle {
  private joueurs: Joueur[] = []
  /** Joueurs exclus : leur jeton ne rouvre pas la porte. */
  private exclus = new Set<string>()
  private prochain = 1
  private hote = ''
  private meneur: string | null = null
  private numero = 0
  private combat: Combat | null = null
  private auto = new Map<string, Set<string>>()

  /** Le premier joueur branché est l'hôte : il doit l'être sur un canal de la même page (`paire`). */
  brancher(canal: Canal) {
    let joueur: Joueur | null = null
    canal.surTexte = (texte) => {
      const d = lireDemande(texte)
      if (!d) return
      if (!joueur) {
        if (d.t !== 'bonjour') return
        const entre = this.entrer(canal, d)
        if (typeof entre === 'string') {
          canal.envoyer(JSON.stringify({ t: 'ferme', raison: entre } satisfies Annonce))
          canal.fermer()
          return
        }
        joueur = entre
        this.diffuser()
        return
      }
      // Une ancienne connexion du même joueur ne compte plus.
      if (joueur.canal === canal) this.recevoir(joueur, d)
    }
    canal.surFermeture = () => {
      if (joueur?.canal !== canal) return
      joueur.canal = null
      this.apresPresence()
    }
  }

  private entrer(canal: Canal, d: Extract<Demande, { t: 'bonjour' }>): Joueur | RaisonEntree {
    if (d.protocole !== PROTOCOLE) return 'protocole'
    if (this.exclus.has(d.jeton)) return 'exclu'
    const connu = this.joueurs.find((j) => j.jeton === d.jeton)
    if (connu) {
      const ancien = connu.canal
      connu.canal = canal
      if (ancien) {
        ancien.envoyer(JSON.stringify({ t: 'ferme', raison: 'ailleurs' } satisfies Annonce))
        ancien.fermer()
      }
      return connu
    }
    if (this.enCours()) return 'commencee'
    // Une place laissée par un joueur parti avant le combat est rendue.
    if (this.joueurs.length >= JOUEURS_MAX) this.joueurs = this.joueurs.filter((j) => j.canal || j.id === this.hote)
    if (this.joueurs.length >= JOUEURS_MAX) return 'pleine'
    const id = `j${this.prochain++}`
    const joueur: Joueur = { id, nom: d.nom || `Joueur ${id.slice(1)}`, jeton: d.jeton, canal, partage: null, depuis: this.numero }
    this.joueurs.push(joueur)
    this.hote ||= id
    return joueur
  }

  /** Un combat est ouvert et n'est pas fini. */
  enCours() {
    const phase = this.combat?.partie.phase
    return phase === 'heros' || phase === 'reaction'
  }

  // ---------- Commandes de l'hôte ----------

  choisirMeneur(id: string | null) {
    if (this.enCours() || (id !== null && !this.joueurs.some((j) => j.id === id))) return
    this.meneur = id
    this.diffuser()
  }

  exclure(id: string) {
    const j = this.joueurs.find((x) => x.id === id)
    if (!j || id === this.hote) return
    this.exclus.add(j.jeton)
    if (j.canal) this.envoyer(j, { t: 'ferme', raison: 'exclu' })
    const canal = j.canal
    j.canal = null
    canal?.fermer()
    // En plein combat, sa place reste pour ses héros, que l'hôte joue.
    if (!this.enCours()) this.oublier(j)
    this.apresPresence()
  }

  private oublier(j: Joueur) {
    this.joueurs = this.joueurs.filter((x) => x !== j)
    if (this.meneur === j.id) this.meneur = null
  }

  /** Arrête le combat en cours : tout le monde revient au salon. */
  arreter() {
    if (!this.combat) return
    this.combat = null
    for (const j of this.joueurs) j.depuis = this.numero
    this.diffuser()
  }

  /** L'hôte s'en va : la partie est finie pour tous. */
  fermer() {
    for (const j of this.joueurs) {
      this.envoyer(j, { t: 'ferme', raison: 'finie' })
      const { canal } = j
      j.canal = null
      canal?.fermer()
    }
  }

  // ---------- Garder la salle pour un rechargement de la page ----------

  garder(): string {
    const c = this.combat
    return JSON.stringify({
      prochain: this.prochain, hote: this.hote, meneur: this.meneur, numero: this.numero, exclus: [...this.exclus],
      joueurs: this.joueurs.map(({ id, nom, jeton, partage, depuis }) => ({ id, nom, jeton, depuis, partage: partage && JSON.stringify(partage) })),
      auto: [...this.auto].map(([id, s]) => [id, [...s]]),
      combat: c && { depart: c.depart, actions: c.actions, heros: [...c.heros], prets: [...c.prets] },
    })
  }

  /** Refait la salle gardée, sans personne : chacun revient avec son jeton. `null` si elle est illisible. */
  static reprendre(garde: string): Salle | null {
    try {
      const g = JSON.parse(garde)
      const s = new Salle()
      Object.assign(s, { prochain: g.prochain, hote: g.hote, meneur: g.meneur, numero: g.numero, exclus: new Set(g.exclus), auto: new Map(g.auto.map(([id, l]: [string, string[]]) => [id, new Set(l)])) })
      s.joueurs = g.joueurs.map((j: { id: string; nom: string; jeton: string; depuis: number; partage: string | null }) => {
        const lu = j.partage ? lirePartage(j.partage) : null
        return { ...j, canal: null, partage: lu?.ok ? lu.partage : null }
      })
      if (g.combat) {
        const ouvert = ouvrirDepart(g.combat.depart)
        if (!ouvert) return null
        let { partie } = ouvert
        const actions = (g.combat.actions as unknown[]).map((a) => lireAction(a)!)
        for (const a of actions) partie = agir(partie, a)
        s.combat = { depart: ouvert.depart, partie, empreinte: empreinte(ouvert.partie), actions, heros: new Map(g.combat.heros), prets: new Set(g.combat.prets), passes: new Set() }
      }
      return s.hote ? s : null
    } catch {
      return null
    }
  }

  /** Niveaux des héros que les joueurs présents amènent : ils règlent la force de la rencontre. */
  niveaux(): number[] { return this.venus().filter((j) => j.canal).flatMap((j) => j.partage!.fiches).filter((f) => f.pv > 0).map((f) => f.niveau) }

  private venus() { return this.joueurs.filter((j) => j.partage && j.id !== this.meneur) }

  /** Lance le combat avec les héros des joueurs présents. Rend la raison d'un refus. */
  lancer(r: Rencontre): 'en-cours' | 'trop-de-heros' | 'impossible' | null {
    if (this.enCours()) return 'en-cours'
    for (const j of this.joueurs.filter((x) => !x.canal)) this.oublier(j)
    const venus = this.venus()
    if (venus.reduce((s, j) => s + j.partage!.fiches.length, 0) > GROUPE_MAX) return 'trop-de-heros'
    // Les cartes maison de chacun sont réunies, avec de nouveaux identifiants ; les héros aussi, pour que deux joueurs puissent avoir le même.
    let creations: Parameters<typeof fusionner>[0] = { fiches: [], cartesMaison: [], monstresMaison: (r.monstresMaison ?? []).filter((m) => r.monstres.includes(m.id)), rencontresMaison: [] }
    const heros: Combat['heros'] = new Map()
    for (const j of venus) {
      let n = 0
      const citees = new Set(j.partage!.fiches.flatMap((f) => f.cartesMaison ?? []))
      const partage: Partage = { ...j.partage!, monstresMaison: [], rencontresMaison: [], cartesMaison: j.partage!.cartesMaison.filter((c) => citees.has(c.id)) }
      creations = fusionner(creations, partage, () => {
        const fiche = j.partage!.fiches[n++]
        const id = `${j.id}-${n}`
        heros.set(id, { joueur: j.id, fiche: fiche.id })
        return id
      }, GROUPE_MAX).reglages
    }
    const brut = { ...creations, monstres: r.monstres, graine: r.graine, terrain: r.terrain, meneur: this.meneur !== null }
    // Le même chemin que chez les autres joueurs : texte, relecture, combat.
    const ouvert = ouvrirDepart(JSON.parse(JSON.stringify(brut)))
    if (!ouvert) return 'impossible'
    // Un héros à 0 PV ne vient pas au combat.
    for (const id of [...heros.keys()]) if (!ouvert.partie.heros.some((h) => h.id === id)) heros.delete(id)
    this.numero++
    this.combat = { depart: ouvert.depart, partie: ouvert.partie, empreinte: empreinte(ouvert.partie), actions: [], heros, prets: new Set(), passes: new Set() }
    this.auto.clear()
    for (const j of this.joueurs) this.envoyer(j, this.depart())
    this.diffuser()
    return null
  }

  // ---------- Demandes des joueurs ----------

  private recevoir(j: Joueur, d: Demande) {
    const c = this.combat
    if (d.t === 'bonjour') return
    if (d.t === 'heros') {
      if (this.enCours()) return
      const lu = lirePartage(d.partage)
      // Un partage vide : le joueur retire ses héros.
      if (lu.ok ? lu.partage.fiches.length > GROUPE_MAX : lu.raison !== 'vide') return this.refuser(j, 'reseau.heros')
      j.partage = lu.ok ? lu.partage : null
      return this.diffuser()
    }
    if (!c || j.depuis === this.numero) return
    if (d.t === 'auto') {
      this.auto.set(j.id, new Set(d.heros.filter((id) => c.heros.get(id)?.joueur === j.id)))
      this.enchainer()
      return this.diffuser()
    }
    if (d.combat !== this.numero) {
      // Un joueur qui n'a pas reçu le départ le redemande avec un autre numéro.
      if (d.t === 'reprendre') this.rattraper(j, 0, true)
      return
    }
    if (d.t === 'reprendre') return this.rattraper(j, d.n, d.n === 0)
    if (d.t === 'fin') return this.demanderFin(j, d)
    this.jouer(j, d.n, d.action)
  }

  private jouer(j: Joueur, vu: number, a: Action) {
    const c = this.combat!
    if (a.type === 'fin') return this.refuser(j, 'reseau.pas.a.toi')
    if (a.type === 'reagir' || a.type === 'laisser') {
      // Le coup auquel il répond est déjà passé : sa réponse ne vaut pas pour le suivant.
      if (vu !== c.actions.length) return this.refuser(j, 'reseau.trop.tard')
      // Le mode automatique se règle à part ; le joueur répond ici lui-même.
      if (a.type === 'reagir') a = { type: 'reagir', heros: a.heros, uid: a.uid }
    }
    const raison = motifRefus(c.partie, a)
    if (raison) return this.envoyer(j, { t: 'refus', raison })
    if (a.type === 'laisser') {
      const siens = c.partie.attente!.options.map((o) => o.heros).filter((id) => this.quiJoue(id) === j.id)
      if (!siens.length) return this.refuser(j, 'reseau.pas.a.toi')
      for (const id of siens) c.passes.add(id)
      this.enchainer()
      return this.diffuser()
    }
    const permis = a.type === 'meneur' ? this.quiMene() === j.id : this.quiJoue(a.heros) === j.id
    if (!permis) return this.refuser(j, 'reseau.pas.a.toi')
    // Qui joue encore n'a pas fini sa manche.
    if (a.type !== 'reagir' && a.type !== 'meneur') c.prets.delete(j.id)
    this.appliquer(a)
    this.enchainer()
    this.diffuser()
  }

  private demanderFin(j: Joueur, d: Extract<Demande, { t: 'fin' }>) {
    const c = this.combat!
    if (d.manche !== c.partie.manche) return
    const raison = motifRefus(c.partie, { type: 'fin' })
    if (raison) return this.envoyer(j, { t: 'refus', raison })
    if (d.forcer && j.id === this.hote) for (const id of this.attendus()) c.prets.add(id)
    else if (d.pret) c.prets.add(j.id)
    else c.prets.delete(j.id)
    this.enchainer()
    this.diffuser()
  }

  // ---------- Déroulé ----------

  /** Celui qui joue ce héros maintenant : son joueur, ou l'hôte s'il est absent. */
  private quiJoue(heros: string): string | undefined {
    const id = this.combat?.heros.get(heros)?.joueur
    return id && (this.present(id) ? id : this.hote)
  }

  private quiMene = () => (this.meneur && this.present(this.meneur) ? this.meneur : this.hote)
  private present = (id: string) => !!this.joueurs.find((j) => j.id === id)?.canal

  /** Joueurs qui ont un héros debout et n'ont pas demandé la fin de la manche. */
  private attendus(): string[] {
    const c = this.combat
    if (!c || c.partie.phase !== 'heros') return []
    const actifs = new Set(c.partie.heros.filter(debout).map((h) => this.quiJoue(h.id)!))
    return [...actifs].filter((id) => !c.prets.has(id))
  }

  /** Joue ce qui n'attend plus personne : réactions automatiques, coup que personne ne pare, fin de manche demandée par tous. */
  private enchainer() {
    const c = this.combat!
    for (;;) {
      if (c.partie.phase === 'reaction') {
        const auto = [...this.auto.values()].flatMap((s) => [...s])
        const a = reactionAuto(c.partie, auto)
        if (a) this.appliquer(a)
        else if (c.partie.attente!.options.every((o) => c.passes.has(o.heros) || auto.includes(o.heros))) this.appliquer({ type: 'laisser' })
        else return
      } else if (c.partie.phase === 'heros' && c.prets.size && !c.partie.attenteMeneur?.length && !this.attendus().length) {
        this.appliquer({ type: 'fin' })
      } else return
    }
  }

  private appliquer(a: Action) {
    const c = this.combat!
    const { manche } = c.partie
    c.partie = agir(c.partie, a)
    c.actions.push(a)
    c.passes.clear()
    if (a.type === 'fin' || c.partie.manche !== manche) c.prets.clear()
    const annonce: Annonce = { t: 'suite', combat: this.numero, n: c.actions.length - 1, actions: [a], empreinte: empreinte(c.partie) }
    for (const j of this.joueurs) this.envoyer(j, annonce)
  }

  /** Un joueur est parti ou revenu : le combat ne reste pas bloqué sur lui. */
  private apresPresence() {
    if (this.enCours() && this.present(this.hote)) this.enchainer()
    this.diffuser()
  }

  // ---------- Envois ----------

  private depart(): Annonce {
    const { depart, empreinte } = this.combat!
    return { t: 'depart', combat: this.numero, depart, empreinte }
  }

  private rattraper(j: Joueur, n: number, avecDepart: boolean) {
    const c = this.combat!
    if (avecDepart) this.envoyer(j, this.depart())
    const lots: Action[][] = []
    for (let i = n; i < c.actions.length; i += LOT) lots.push(c.actions.slice(i, i + LOT))
    // Seule la partie d'aujourd'hui a une empreinte connue : les lots d'avant n'en portent pas.
    lots.forEach((actions, i) => this.envoyer(j, { t: 'suite', combat: this.numero, n: n + i * LOT, actions, empreinte: i === lots.length - 1 ? empreinte(c.partie) : '-' }))
  }

  private refuser(j: Joueur, cle: RaisonReseau) {
    this.envoyer(j, { t: 'refus', raison: { cle } satisfies Message })
  }

  private envoyer(j: Joueur, a: Annonce) {
    j.canal?.envoyer(JSON.stringify(a))
  }

  private diffuser() {
    const c = this.combat
    const vu: Omit<Salon, 'toi'> = {
      t: 'salon', hote: this.hote, meneur: this.meneur, combat: this.numero, n: c?.actions.length ?? 0,
      joueurs: this.joueurs.map((j) => ({ id: j.id, nom: j.nom, present: !!j.canal, heros: (j.partage?.fiches ?? []).map((f) => ({ nom: f.nom, classe: f.classe, niveau: f.niveau })) })),
      heros: c ? [...c.heros].map(([id, h]) => ({ id, ...h, joue: this.quiJoue(id)! })) : [],
      prets: c ? [...c.prets] : [],
      attendus: this.attendus(),
    }
    for (const j of this.joueurs) this.envoyer(j, { ...vu, ...(j.depuis === this.numero && { combat: 0, n: 0, heros: [], prets: [], attendus: [] }), toi: j.id })
  }
}

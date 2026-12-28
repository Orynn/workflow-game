// Le poste d'un joueur, hôte compris : il rejoue chez lui les actions que la salle ordonne, et lui envoie ses demandes.
import { agir } from '../moteur/combat'
import { exporter, type Creations } from '../moteur/partage'
import type { Action, Message, Partie } from '../moteur/types'
import type { Canal } from './canal'
import { empreinte, lireAnnonce, ouvrirDepart, PROTOCOLE, type Demande, type RaisonEntree, type Salon } from './messages'

export interface Ecoute {
  /** La salle a changé : joueurs, prêts, absents. */
  salon?(s: Salon): void
  /** Un combat s'ouvre, ou se rouvre après une coupure. */
  depart?(p: Partie): void
  /** Une action a été jouée, par n'importe qui, ou plusieurs quand ce poste rattrape son retard : `apres.journal` continue celui d'`avant`. */
  action?(avant: Partie, apres: Partie, actions: Action[]): void
  /** L'hôte a arrêté le combat : retour au salon. */
  arret?(): void
  refus?(raison: Message): void
  /** `divergence` : cet appareil n'a pas la même version du jeu ; `coupure` : rappeler la salle avec le même jeton. */
  fin?(raison: RaisonEntree | 'divergence' | 'coupure'): void
}

export class Poste {
  salon: Salon | null = null
  partie: Partie | null = null
  private combat = 0
  private n = 0
  private fini = false

  constructor(private canal: Canal, nom: string, jeton: string, private ecoute: Ecoute = {}) {
    canal.surTexte = (texte) => this.recevoir(texte)
    canal.surFermeture = () => this.finir('coupure')
    this.envoyer({ t: 'bonjour', protocole: PROTOCOLE, nom, jeton })
  }

  // ---------- Demandes ----------

  /** Choisit ses héros : leurs cartes maison partent avec eux. */
  choisirHeros(ids: string[], camp: Creations) {
    const fiches = camp.fiches.filter((f) => ids.includes(f.id))
    const citees = new Set(fiches.flatMap((f) => f.cartesMaison ?? []))
    this.envoyer({ t: 'heros', partage: JSON.stringify(exporter({ fiches, cartesMaison: camp.cartesMaison.filter((c) => citees.has(c.id)), monstresMaison: [], rencontresMaison: [] })) })
  }

  /** Héros (du combat) dont les réactions se jouent seules. */
  reglerAuto(heros: string[]) { this.envoyer({ t: 'auto', heros }) }

  jouer(action: Action) { this.envoyer({ t: 'action', combat: this.combat, n: this.n, action }) }

  /** « J'ai fini ma manche », ou l'inverse. */
  finirManche(pret = true, forcer = false) {
    if (this.partie) this.envoyer({ t: 'fin', combat: this.combat, manche: this.partie.manche, pret, ...(forcer && { forcer }) })
  }

  quitter() {
    this.fini = true
    this.canal.fermer()
  }

  /** Ce poste a rejoué toutes les actions que la salle a annoncées. */
  aJour(): boolean { return !!this.salon && this.combat === this.salon.combat && this.n >= this.salon.n }

  /** Les héros du combat que ce joueur joue en ce moment. */
  mesHeros(): string[] { return this.salon?.heros.filter((h) => h.joue === this.salon!.toi).map((h) => h.id) ?? [] }

  // ---------- Annonces ----------

  private envoyer(d: Demande) { if (!this.fini) this.canal.envoyer(JSON.stringify(d)) }

  private finir(raison: Parameters<NonNullable<Ecoute['fin']>>[0]) {
    if (this.fini) return
    this.fini = true
    this.canal.fermer()
    this.ecoute.fin?.(raison)
  }

  private recevoir(texte: string) {
    if (this.fini) return
    const m = lireAnnonce(texte)
    if (!m) return
    switch (m.t) {
      case 'salon':
        this.salon = m
        if (!m.combat && this.combat) {
          this.combat = this.n = 0
          this.partie = null
          this.ecoute.arret?.()
        }
        this.ecoute.salon?.(m)
        // Un message s'est perdu, ou ce joueur revient : il redemande ce qui manque.
        if (m.combat !== this.combat) this.reprendre(m.combat, 0)
        else if (m.n > this.n) this.reprendre(m.combat, this.n)
        return
      case 'depart': {
        // Déjà ouvert : c'est la réponse à une demande en double.
        if (m.combat === this.combat) return
        const ouvert = ouvrirDepart(m.depart)
        if (!ouvert || empreinte(ouvert.partie) !== m.empreinte) return this.finir('divergence')
        this.combat = m.combat
        this.n = 0
        this.partie = ouvert.partie
        this.ecoute.depart?.(ouvert.partie)
        return
      }
      case 'suite': {
        if (m.combat !== this.combat || !this.partie) return
        if (m.n > this.n) return this.reprendre(m.combat, this.n)
        const neuves = m.actions.slice(this.n - m.n)
        if (!neuves.length) return
        const avant = this.partie
        try {
          this.partie = neuves.reduce(agir, avant)
        } catch {
          return this.finir('divergence')
        }
        this.n += neuves.length
        if (m.empreinte !== '-' && empreinte(this.partie) !== m.empreinte) return this.finir('divergence')
        this.ecoute.action?.(avant, this.partie, neuves)
        return
      }
      case 'refus':
        this.ecoute.refus?.(m.raison)
        return
      case 'ferme':
        this.finir(m.raison)
    }
  }

  private reprendre(combat: number, n: number) {
    if (combat) this.envoyer({ t: 'reprendre', combat, n })
  }
}

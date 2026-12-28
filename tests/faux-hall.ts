// Une imitation de `room` (claude.ai) pour les tests : messages à tous, copiés, limités à 4 Kio, et perdus au choix.
import type { Groupe, Hall, Piece, Present } from '../src/reseau/table'

type Membre = { peer: string; presence: Record<string, unknown>; sujets: Map<string, Set<(m: never) => void>>; gens: Set<(c: { peers: readonly Present[] }) => void> }

export class FauxServeur {
  private pieces = new Map<string, Set<Membre>>()
  private n = 0
  envoyes = 0
  perdus = 0
  plusGros = 0
  /** Vrai : ce message n'arrive à personne. */
  perdre: (donnees: unknown) => boolean = () => false
  interdits = new Set<string>()

  /** Une page ouverte ; `partir` la ferme. */
  page(): Hall & { peer: string; partir(): void } {
    const peer = `page${++this.n}`
    const la: [string, Membre][] = []
    const entrer = (nom: string): Piece => {
      const m: Membre = { peer, presence: {}, sujets: new Map(), gens: new Set() }
      const gens = this.pieces.get(nom) ?? new Set()
      this.pieces.set(nom, gens.add(m))
      la.push([nom, m])
      this.changer(nom)
      const groupe: Groupe = {
        emit: async (sujet, donnees) => {
          if (this.interdits.has(peer)) throw { code: 'not_permitted' }
          const texte = JSON.stringify(donnees)
          this.plusGros = Math.max(this.plusGros, new TextEncoder().encode(texte).length)
          this.envoyes++
          if (this.perdre(donnees)) { this.perdus++; return }
          for (const x of gens) setTimeout(() => {
            for (const f of x.sujets.get(sujet) ?? []) f({ peer, isMe: x === m, sameTab: x === m, kind: 'viewer', data: JSON.parse(texte) } as never)
          }, 5)
        },
        on: (sujet, f) => {
          m.sujets.set(sujet, (m.sujets.get(sujet) ?? new Set()).add(f as never))
          return () => m.sujets.get(sujet)!.delete(f as never)
        },
        presence: async (x) => { Object.assign(m.presence, x); this.changer(nom) },
        peers: () => this.vus(nom, m),
        onPeers: (f) => { m.gens.add(f); queueMicrotask(() => f({ peers: this.vus(nom, m) })); return () => m.gens.delete(f) },
      }
      return { ...groupe, leave: async () => { gens.delete(m); this.changer(nom) } }
    }
    return { ...entrer(''), peer, join: async (nom) => entrer(nom), partir: () => { for (const [nom, m] of la) { this.pieces.get(nom)!.delete(m); m.sujets.clear(); m.gens.clear(); this.changer(nom) } } }
  }

  private vus = (nom: string, moi: Membre): Present[] => [...(this.pieces.get(nom) ?? [])].map((x) => ({ peer: x.peer, isMe: x === moi, sameTab: x === moi, kind: 'viewer', presence: { ...x.presence } }))
  private changer(nom: string) { for (const x of this.pieces.get(nom) ?? []) for (const f of x.gens) queueMicrotask(() => f({ peers: this.vus(nom, x) })) }
}

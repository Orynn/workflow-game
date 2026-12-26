// Un canal transporte des textes entre deux joueurs. Le reste du multijoueur ne sait pas comment :
// connexion directe (`direct.ts`), relais, ou mémoire (tests, et l'hôte avec lui-même).

export interface Canal {
  envoyer(texte: string): void
  fermer(): void
  /** Posés par celui qui écoute. */
  surTexte: ((texte: string) => void) | null
  surFermeture: (() => void) | null
}

/** Deux bouts reliés dans la même page. Un texte arrive après coup, comme sur un vrai réseau. */
export function paire(): [Canal, Canal] {
  let ouvert = true
  const bout = (): Canal => ({ envoyer: () => {}, fermer: () => {}, surTexte: null, surFermeture: null })
  const a = bout()
  const b = bout()
  const relier = (de: Canal, vers: Canal) => {
    de.envoyer = (texte) => { if (ouvert) queueMicrotask(() => vers.surTexte?.(texte)) }
    de.fermer = () => {
      if (!ouvert) return
      ouvert = false
      queueMicrotask(() => { a.surFermeture?.(); b.surFermeture?.() })
    }
  }
  relier(a, b)
  relier(b, a)
  return [a, b]
}

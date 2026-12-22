/** Générateur mulberry32 : la graine vit dans l'état, donc une partie se rejoue à l'identique. */
export function alea(source: { graine: number }): number {
  source.graine = (source.graine + 0x6d2b79f5) | 0
  let t = Math.imul(source.graine ^ (source.graine >>> 15), 1 | source.graine)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function melanger<T>(source: { graine: number }, liste: T[]): T[] {
  const r = [...liste]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(alea(source) * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

export const VINGT = Array.from({ length: 20 }, (_, i) => i + 1)

/** -1 : désavantage, 0 : normal, 1 : avantage. */
export type Mode = -1 | 0 | 1

/** Probabilité de chaque valeur gardée, d'après les cartes encore dans la pioche. */
export function distribution(pioche: number[], mode: Mode): Map<number, number> {
  const r = new Map<number, number>()
  const ajoute = (v: number, p: number) => r.set(v, (r.get(v) ?? 0) + p)
  const premiere = pioche.length ? pioche : VINGT
  for (const a of premiere) {
    const pa = 1 / premiere.length
    if (mode === 0) {
      ajoute(a, pa)
      continue
    }
    // Une seule carte restante : la deuxième vient d'un paquet complet remélangé.
    const reste = premiere.length > 1 ? premiere.filter((x) => x !== a) : VINGT
    for (const b of reste) ajoute(mode > 0 ? Math.max(a, b) : Math.min(a, b), pa / reste.length)
  }
  return r
}

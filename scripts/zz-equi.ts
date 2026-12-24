// Temporaire : même mesure que equilibrage.ts, avec un échange (la dernière carte à venir contre la première carte de classe).
import { agir, nouvellePartie } from '../src/moteur/combat'
import { cartesPrenables, cartesRetirables } from '../src/moteur/cartes'
import { nouvelleFiche, normaliser } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { composer, RENCONTRES, type Difficulte } from '../src/moteur/monstres'
import type { Classe } from '../src/moteur/types'

const groupe: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']
const PARTIES = 40
const echange = process.argv[2] === 'echange'
let total = 0, n = 0
for (const voulue of ['modérée', 'élevée'] as Difficulte[]) for (const niveau of [3, 8, 14]) for (const r of RENCONTRES) {
  const monstres = composer(r, groupe.map(() => niveau), voulue)
  let victoires = 0
  for (let g = 0; g < PARTIES; g++) {
    const fiches = groupe.map((c) => {
      const f = nouvelleFiche(c, niveau)
      if (!echange) return f
      const ret = cartesRetirables(f)[0]
      const pris = cartesPrenables(f).at(-1)
      return ret && pris ? normaliser({ ...f, cartesRetirees: [ret.id], cartesPrises: [pris.id] }) : f
    })
    let p = nouvellePartie(fiches, monstres, g, r.terrain)
    let coups = 0
    while (p.phase === 'heros' || p.phase === 'reaction') { p = agir(p, choisir(p)); if (++coups > 1e6) throw new Error('sans fin') }
    if (p.phase === 'victoire') victoires++
  }
  total += victoires / PARTIES; n++
}
console.log(echange ? 'avec échange' : 'sans échange', `victoires moyennes ${(100 * total / n).toFixed(1)} %`)

// Fait jouer le joueur automatique et affiche le taux de victoire de chaque rencontre.
// Usage : npm run equilibrage [parties] [nombre de héros : 3 ou 4]
import { agir, nouvellePartie } from '../src/moteur/combat'
import { CLASSES, nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { composer, RENCONTRES } from '../src/moteur/monstres'
import type { Classe } from '../src/moteur/types'

const PARTIES = Number(process.argv[2] ?? 100)
const groupe: Classe[] = process.argv[3] === '4' ? CLASSES : ['guerrier', 'clerc', 'magicien']
for (const voulue of ['modérée', 'élevée', 'extrême'] as const) {
  for (const niveau of [1, 2, 3, 4]) {
    for (const r of RENCONTRES) {
      const monstres = composer(r, groupe.map(() => niveau), voulue)
      let victoires = 0, manches = 0, pv = 0, coups = 0
      for (let g = 0; g < PARTIES; g++) {
        let p = nouvellePartie(groupe.map((c) => nouvelleFiche(c, niveau)), monstres, g)
        while (p.phase === 'heros' || p.phase === 'reaction') { p = agir(p, choisir(p)); if (++coups > 1e6) throw new Error('partie sans fin') }
        if (p.phase === 'victoire') victoires++
        manches += p.manche
        pv += p.heros.reduce((s, h) => s + h.pv, 0) / p.heros.reduce((s, h) => s + h.pvMax, 0)
      }
      const pc = (x: number) => `${Math.round((x / PARTIES) * 100)} %`.padStart(5)
      console.log(`${groupe.length} héros niv. ${niveau} | ${voulue} | ${r.id.padEnd(9)} | victoires ${pc(victoires)} | manches ${(manches / PARTIES).toFixed(1)} | PV restants ${pc(pv)} | ${monstres.join(', ')}`)
    }
  }
}

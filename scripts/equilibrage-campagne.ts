// Campagnes entières jouées par le joueur automatique.
// Usage : npm run equilibrage campagne [parties] [niveaux de départ séparés par des virgules] [classes séparées par des virgules]
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleCampagne, REGLES } from '../src/moteur/campagne'
import { jouerCampagne } from '../src/moteur/campagne-auto'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Classe } from '../src/moteur/types'

const PARTIES = Number(process.argv[3] ?? 100)
const NIVEAUX = (process.argv[4] ?? '1,3,5,10').split(',').map(Number)
const GROUPE: Classe[] = process.argv[5] ? process.argv[5].split(',') as Classe[] : CLASSES_DEPART

console.log(`Campagnes jouées par le joueur automatique : ${PARTIES} par ligne, groupe ${GROUPE.join(', ')}. Repos dès qu'un héros passe sous la moitié de ses PV.`)
for (const niveau of NIVEAUX) {
  for (const [nom, chemin] of [['modérée', 0], ['élevée', 1]] as const) {
    let gagnees = 0, etapes = 0, secondes = 0, combats = 0
    for (let g = 0; g < PARTIES; g++) {
      const c = jouerCampagne(nouvelleCampagne(GROUPE.map((k) => nouvelleFiche(k, niveau)), g + 1), { chemin })
      if (c.issue === 'victoire') gagnees++
      if (!c.secondeChance) secondes++
      etapes += c.etape
      combats += c.bilan.combats
    }
    const pc = (x: number) => `${Math.round((x / PARTIES) * 100)} %`.padStart(5)
    console.log(`niv. ${String(niveau).padStart(2)} | chemin ${nom} | campagnes gagnées ${pc(gagnees)} | seconde chance utilisée ${pc(secondes)} | étape atteinte ${(etapes / PARTIES).toFixed(1)} sur ${REGLES.etapes} | combats gagnés ${(combats / PARTIES).toFixed(1)}`)
  }
}

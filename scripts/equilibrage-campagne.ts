// Campagnes entières jouées par le joueur automatique.
// Usage : npm run equilibrage campagne [parties] [niveaux de départ séparés par des virgules] [classes séparées par des virgules] [combats|sans] [options]
// `combats` refuse les étapes sans combat (le chemin « modérée » reste un combat partout) ; `sans` les prend quand elles sont proposées (par défaut).
// Options (séparées par des virgules) : `moderee` ne joue que le chemin « modérée » ; `sanscartes` retire les choix de cartes, pour mesurer leur effet.
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleCampagne, REGLES } from '../src/moteur/campagne'
import { jouerCampagne } from '../src/moteur/campagne-auto'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Classe } from '../src/moteur/types'

const PARTIES = Number(process.argv[3] ?? 100)
const NIVEAUX = (process.argv[4] ?? '1,3,5,10').split(',').map(Number)
const GROUPE: Classe[] = process.argv[5] ? process.argv[5].split(',') as Classe[] : CLASSES_DEPART
const SANS_COMBAT = process.argv[6] !== 'combats'
const OPTIONS = (process.argv[7] ?? '').split(',')
if (OPTIONS.includes('sanscartes')) REGLES.cartesApres = []
const CHEMINS = (OPTIONS.includes('moderee') ? [['modérée', 0]] : [['modérée', 0], ['élevée', 1]]) as ['modérée' | 'élevée', 0 | 1][]

console.log(`Campagnes jouées par le joueur automatique : ${PARTIES} par ligne, groupe ${GROUPE.join(', ')}. Repos dès qu'un héros passe sous la moitié de ses PV. Étapes sans combat : ${SANS_COMBAT ? 'prises' : 'refusées'}${REGLES.cartesApres.length ? '' : ', sans choix de cartes'}.`)
for (const niveau of NIVEAUX) {
  for (const [nom, chemin] of CHEMINS) {
    let gagnees = 0, etapes = 0, secondes = 0, combats = 0
    for (let g = 0; g < PARTIES; g++) {
      const c = jouerCampagne(nouvelleCampagne(GROUPE.map((k) => nouvelleFiche(k, niveau)), g + 1), { chemin, sansCombat: SANS_COMBAT })
      if (c.issue === 'victoire') gagnees++
      if (!c.secondeChance) secondes++
      etapes += c.etape
      combats += c.bilan.combats
    }
    const pc = (x: number) => `${Math.round((x / PARTIES) * 100)} %`.padStart(5)
    console.log(`niv. ${String(niveau).padStart(2)} | chemin ${nom} | campagnes gagnées ${pc(gagnees)} | seconde chance utilisée ${pc(secondes)} | étape atteinte ${(etapes / PARTIES).toFixed(1)} sur ${REGLES.etapes} | combats gagnés ${(combats / PARTIES).toFixed(1)}`)
  }
}

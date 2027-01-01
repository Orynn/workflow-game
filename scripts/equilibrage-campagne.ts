// Campagnes entières jouées par le joueur automatique.
// Usage : npm run equilibrage campagne [parties] [niveaux de départ séparés par des virgules] [classes séparées par des virgules] [combats|sans] [options]
// Une histoire (`mare`, `givre`, `nuit`, `gouffre`, `tombeau`, `forge`) à la place des niveaux la joue depuis son niveau de départ ; `recits` les joue toutes.
// `combats` refuse les étapes sans combat (le chemin « modérée » reste un combat partout) ; `sans` les prend quand elles sont proposées (par défaut).
// Options (séparées par des virgules) : `moderee` ne joue que le chemin « modérée » ; `sanscartes` retire les choix de cartes, pour mesurer leur effet.
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleCampagne, REGLES } from '../src/moteur/campagne'
import { jouerCampagne } from '../src/moteur/campagne-auto'
import { RECITS, type IdCampagne } from '../src/moteur/recits'
import { nouvelleFiche } from '../src/moteur/fiches'
import { annoncer, enParallele } from './en-parallele'
import type { Classe } from '../src/moteur/types'

const PARTIES = Number(process.argv[3] ?? 100)
const DEMANDES = (process.argv[4] === 'recits' ? RECITS.map((r) => r.id).join() : process.argv[4] ?? '1,3,5,10').split(',')
const DEPARTS = DEMANDES.map((x): { id: IdCampagne; niveau: number } => {
  const recit = RECITS.find((r) => r.id === x)
  return recit ? { id: recit.id, niveau: recit.niveaux[0] } : { id: 'libre', niveau: Number(x) }
})
const GROUPE: Classe[] = process.argv[5] ? process.argv[5].split(',') as Classe[] : CLASSES_DEPART
const SANS_COMBAT = process.argv[6] !== 'combats'
const OPTIONS = (process.argv[7] ?? '').split(',')
if (OPTIONS.includes('sanscartes')) REGLES.cartesApres = []
const CHEMINS = (OPTIONS.includes('moderee') ? [['modérée', 0]] : [['modérée', 0], ['élevée', 1]]) as ['modérée' | 'élevée', 0 | 1][]

annoncer(`Campagnes jouées par le joueur automatique : ${PARTIES} par ligne, groupe ${GROUPE.join(', ')}. Repos dès qu'un héros passe sous la moitié de ses PV. Étapes sans combat : ${SANS_COMBAT ? 'prises' : 'refusées'}${REGLES.cartesApres.length ? '' : ', sans choix de cartes'}.`)
const LIGNES = DEPARTS.flatMap((d) => CHEMINS.map(([nom, chemin]) => ({ ...d, nom, chemin })))
await enParallele(LIGNES.length, (i) => {
  const { id, niveau, nom, chemin } = LIGNES[i]
  let gagnees = 0, etapes = 0, secondes = 0, combats = 0
  for (let g = 0; g < PARTIES; g++) {
    const c = jouerCampagne(nouvelleCampagne(GROUPE.map((k) => nouvelleFiche(k, niveau)), g + 1, id), { chemin, sansCombat: SANS_COMBAT })
    if (c.issue === 'victoire') gagnees++
    if (!c.secondeChance) secondes++
    etapes += c.etape
    combats += c.bilan.combats
  }
  const pc = (x: number) => `${Math.round((x / PARTIES) * 100)} %`.padStart(5)
  return `${id.padEnd(7)} | niv. ${String(niveau).padStart(2)} | chemin ${nom} | campagnes gagnées ${pc(gagnees)} | seconde chance utilisée ${pc(secondes)} | étape atteinte ${(etapes / PARTIES).toFixed(1)} sur ${REGLES.etapes} | combats gagnés ${(combats / PARTIES).toFixed(1)}`
})

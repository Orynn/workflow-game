// Combien de cartes un héros peut-il gagner, par classe et par niveau ? Usage : npx vite-node scripts/compte-cartes.ts
import { CLASSES } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { cartesCandidates } from '../src/moteur/cartes'

const NIVEAUX = [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20]
console.log('classe'.padEnd(12), NIVEAUX.join('  '))
for (const c of CLASSES) console.log(c.padEnd(12), NIVEAUX.map((n) => `${cartesCandidates(nouvelleFiche(c, n)).length}`.padStart(String(n).length)).join('  '))

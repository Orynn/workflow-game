// Refait les copies de référence des tests de langue, à partir du rendu français actuel.
// Usage : npm run references. Relire ensuite `git diff tests` : seul ce que le ticket change doit bouger.
// `langue-bulles-aide.reference.json` n'est pas refaite : son rendu est dans son test.
import { readFileSync, writeFileSync } from 'node:fs'
import { tout as noms } from '../tests/langue-cartes-noms.rendu'
import * as cartes from '../tests/langue-cartes.rendu'
import { rendu as chances } from '../tests/langue-chances.rendu'
import { rendu as combattants } from '../tests/langue-combattants.rendu'
import * as etats from '../tests/langue-etats.rendu'
import { rendu as figure } from '../tests/langue-figure.rendu'
import * as heros from '../tests/langue-heros-bulle.rendu'
import { tout as journal } from '../tests/langue-journal.rendu'
import * as monstres from '../tests/langue-monstre-bulle.rendu'
import { rendu as scene } from '../tests/langue-scene.rendu'

const { journaux, refus } = journal()
const REFERENCES: Record<string, unknown> = {
  'cartes-noms': noms(),
  cartes: Object.fromEntries(Object.entries(cartes.rendu('fr')).map(([k, v]) => [k, cartes.empreinte(v)])),
  chances: chances('fr'),
  combattants: combattants('fr'),
  etats: Object.fromEntries(etats.ETATS.flatMap((e) => Object.keys(etats.VARIANTES).flatMap((v) => (['heros', 'monstres'] as const).map((camp) => [`${e}|${v}|${camp}`, etats.rendu(e, v, camp, 'fr')])))),
  figure: figure('fr'),
  'heros-bulle': Object.fromEntries(heros.CLASSES.flatMap((c) => [1, 9].flatMap((n) => Object.keys(heros.SITUATIONS).map((s) => [`${c}|${n}|${s}`, heros.rendu(c, n, s, 'figure', 'fr')])))),
  journal: { journaux, refus },
  'monstre-bulle': Object.fromEntries(Object.keys(monstres.SCENARIOS).map((n) => [n, monstres.rendu(n, 'fr')])),
  scene: scene('fr'),
}

for (const [nom, contenu] of Object.entries(REFERENCES)) {
  const url = new URL(`../tests/langue-${nom}.reference.json`, import.meta.url)
  const avant = readFileSync(url, 'utf8')
  // Même contenu : le fichier reste tel quel, à l'octet près.
  if (JSON.stringify(JSON.parse(avant)) === JSON.stringify(contenu)) continue
  const retrait = /^\{\n( +)/.exec(avant)?.[1].length ?? 1
  writeFileSync(url, JSON.stringify(contenu, null, retrait) + (avant.endsWith('\n') ? '\n' : ''))
  console.log(`refaite : tests/langue-${nom}.reference.json`)
}

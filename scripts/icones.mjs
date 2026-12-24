// Extrait de game-icons.net (CC BY 3.0) les seules icônes utilisées et écrit src/ui/icones.ts.
import { readFileSync, writeFileSync } from 'node:fs'

const { icons } = JSON.parse(readFileSync(new URL('../node_modules/@iconify-json/game-icons/icons.json', import.meta.url)))
const lire = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')
const source = ['moteur/cartes.ts', 'moteur/cartes-classes.ts', 'moteur/classes.ts', 'moteur/monstres.ts', 'moteur/fiches.ts', 'moteur/sorts.ts', 'moteur/origines.ts', 'moteur/armes.ts'].map(lire).join('\n')
const noms = new Set([...source.matchAll(/icone: '([a-z0-9-]+)'/g)].map((m) => m[1]))
for (const n of ['round-shield', 'death-skull', 'card-draw', 'run']) noms.add(n)
// Les genres d'étape de la campagne : combat, marchand, sanctuaire, événement.
for (const n of ['crossed-swords', 'two-coins', 'campfire', 'perspective-dice-six-faces-random']) noms.add(n)

// Dans la table des sorts, l'icône est la troisième valeur de chaque ligne.
for (const m of source.matchAll(/^ {2}\['(?:[^'\\]|\\.)*', '[^']*', '([a-z0-9-]+)'/gm)) noms.add(m[1])

// Dans la table des armes, elle est la quatrième ; les raccourcis des objets la prennent en premier.
for (const m of source.matchAll(/^ {2}\['[^']*', '[^']*', '[^']*', '([a-z0-9-]+)', (?:d\(|1,)/gm)) noms.add(m[1])
const objets = lire('moteur/objets.ts')
for (const m of objets.matchAll(/icone: '([a-z0-9-]+)'/g)) noms.add(m[1])
for (const m of objets.matchAll(/\b(?:soi|ou|enduire|allie|fiole)\('([a-z0-9-]+)'/g)) noms.add(m[1])

// Monstres convertis depuis le SRD.
for (const m of lire('donnees/monstres.json').matchAll(/"icone":"([a-z0-9-]+)"/g)) noms.add(m[1])

const manquantes = [...noms].filter((n) => !icons[n])
if (manquantes.length) throw new Error(`Icônes introuvables : ${manquantes.join(', ')}`)
const lignes = [...noms].sort().map((n) => `  '${n}': ${JSON.stringify(icons[n].body)},`)
writeFileSync(new URL('../src/ui/icones.ts', import.meta.url), `// Fichier généré par scripts/icones.mjs. Icônes de https://game-icons.net, licence CC BY 3.0.\nexport const ICONES: Record<string, string> = {\n${lignes.join('\n')}\n}\n`)
console.log(`${noms.size} icônes écrites`)

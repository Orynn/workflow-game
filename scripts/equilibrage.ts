// Fait jouer le joueur automatique et affiche le taux de victoire de chaque rencontre.
// Les lignes se calculent en même temps, une par cœur : inutile de lancer plusieurs mesures à la fois.
// Usage : npm run equilibrage [parties] [classes séparées par des virgules, ou 3 ou 4] [niveaux séparés par des virgules] [difficultés] [rencontres]
import { agir, nouvellePartie } from '../src/moteur/combat'
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { composer, MONSTRES, RENCONTRES, type Difficulte } from '../src/moteur/monstres'
import { RECITS } from '../src/moteur/recits'
import { enParallele } from './en-parallele'
import type { Classe } from '../src/moteur/types'

// Argument `sans-cache` (n'importe où) : les monstres ne tentent plus de se cacher (le jeu d'avant le ticket #209), pour comparer.
if (process.argv.includes('sans-cache')) for (const m of MONSTRES) delete m.cache
// Argument `sans-defense` (n'importe où) : les monstres ne contrent plus, ne bénissent plus, ne voilent plus leur rang et ne changent plus de rang (le jeu d'avant le ticket #215), pour comparer.
if (process.argv.includes('sans-defense')) for (const m of MONSTRES) { delete m.contresort; m.attaques = m.attaques.filter((a) => !(a.actionBonus || a.zone || a.rang || a.soutien)) }
// Argument `sans-auras` (n'importe où) : les monstres n'ont plus ni aura, ni regard, ni autorité, ni charme du vampire, ni aura de ténèbres (le jeu d'avant le ticket #221), pour comparer.
if (process.argv.includes('sans-auras')) {
  for (const m of MONSTRES) { delete m.auras; delete m.autorite; m.attaques = m.attaques.filter((a) => !(a.surTouche?.jusquaMort || a.nom === 'Aura de ténèbres')) }
  // Le drapeau n'est pas un argument de position (campagne, classes…) : on le retire.
  process.argv.splice(process.argv.indexOf('sans-auras'), 1)
}
// Argument `sans-reactions` (n'importe où) : ni redirection du chef gobelin, ni déviation du géant de pierre, ni carapace du tarrasque (le jeu d'avant le ticket #226), pour comparer.
if (process.argv.includes('sans-reactions')) {
  for (const m of MONSTRES) { delete m.redirige; delete m.detourne; delete m.carapace }
  process.argv.splice(process.argv.indexOf('sans-reactions'), 1)
}
// Argument `sans-invocations` (n'importe où) : ni membres du troll, ni spectres, ni arbres animés, ni vol de vie, ni disparition du feu follet (le jeu d'avant le ticket #229), pour comparer.
if (process.argv.includes('sans-invocations')) {
  for (const m of MONSTRES) { delete m.membre; delete m.leve; delete m.arbres; delete m.consomme; delete m.disparition }
  process.argv.splice(process.argv.indexOf('sans-invocations'), 1)
}
// Argument `sans-capacites` (n'importe où) : ni tourbillon de sable, ni poursuite, ni ingéniosité, ni discrétion de l'ombre, ni bouclier de la licorne, ni élan de l'allosaure et du sanglier-garou (le jeu d'avant le ticket #235), pour comparer.
if (process.argv.includes('sans-capacites')) {
  for (const m of MONSTRES) {
    delete m.tourbillon; delete m.poursuite; delete m.ingeniosite
    if (m.cache?.tenebres) delete m.cache
    if (m.legendaire?.actions) m.legendaire.actions = m.legendaire.actions.filter((x) => !x.bouclier)
    if (m.id === 'allosaurus') m.attaques = m.attaques.filter((a) => a.nom !== 'Griffes')
    if (m.id === 'wereboar') m.attaques = m.attaques.filter((a) => a.nom !== 'Javelot et défense')
  }
  process.argv.splice(process.argv.indexOf('sans-capacites'), 1)
}
// Argument `sans-dernieres` (n'importe où) : ni antennes du rouilleur, ni têtes de l'hydre (une seule morsure de 5 coups), ni Possession du fantôme (le jeu d'avant le ticket #240), pour comparer.
if (process.argv.includes('sans-dernieres')) {
  for (const m of MONSTRES) {
    delete m.antennesReflexes; delete m.tetes
    if (m.attaques.some((a) => a.antennes)) for (const a of m.attaques) { delete a.puis; delete a.suiteFois }
    m.attaques = m.attaques.filter((a) => !a.antennes && !a.possession)
  }
  process.argv.splice(process.argv.indexOf('sans-dernieres'), 1)
}
// `npm run equilibrage campagne [parties] [niveaux] [classes]` joue des campagnes entières : voir `equilibrage-campagne.ts`.
const CAMPAGNE = process.argv[2] === 'campagne'
if (CAMPAGNE) await import('./equilibrage-campagne')
// `npm run equilibrage cartes` compte les cartes qu'un héros peut gagner, par classe et par niveau : voir `compte-cartes.ts`.
if (process.argv[2] === 'cartes') await import('./compte-cartes')
// `npm run equilibrage echange [parties]` compare le groupe de départ avec et sans échange de cartes : voir `equilibrage-echange.ts`.
if (process.argv[2] === 'echange') await import('./equilibrage-echange')
// Dernier argument `sans-actions` : les monstres légendaires répètent leur attaque principale (le jeu d'avant le ticket #205), pour comparer.
if (process.argv.includes('sans-actions')) for (const m of MONSTRES) if (m.legendaire) delete m.legendaire.actions
const PARTIES = Number(process.argv[2] ?? 100)
const NIVEAUX = (process.argv[4] ?? '1,3,5,8,11,14,17,20').split(',').map(Number)
const DIFFICULTES = (process.argv[5] ?? 'modérée,élevée,extrême').split(',') as Difficulte[]
const CHOISIES = process.argv[6]?.startsWith('sans-') ? undefined : process.argv[6]?.split(',')
const groupe: Classe[] = process.argv[3] === '4' ? CLASSES_DEPART : /[a-z]/.test(process.argv[3] ?? '') ? process.argv[3].split(',') as Classe[] : ['guerrier', 'clerc', 'magicien']
// Sans liste de rencontres : les rencontres générales. Avec une liste : aussi celles des histoires (`givre-meute`, `mare-lutins`…).
const rencontres = [...RENCONTRES, ...(CHOISIES ? RECITS.flatMap((h) => [...h.rencontres, ...(h.rencontreBoss ? [h.rencontreBoss] : [])]) : [])].filter((x) => !CHOISIES || CHOISIES.includes(x.id))
const AUTRE_MESURE = CAMPAGNE || process.argv[2] === 'cartes' || process.argv[2] === 'echange'
const lignes = AUTRE_MESURE ? [] : DIFFICULTES.flatMap((voulue) => NIVEAUX.flatMap((niveau) => rencontres.map((r) => ({ voulue, niveau, r }))))
if (lignes.length) await enParallele(lignes.length, (i) => {
  const { voulue, niveau, r } = lignes[i]
  const monstres = composer(r, groupe.map(() => niveau), voulue)
  let victoires = 0, manches = 0, pv = 0, coups = 0
  for (let g = 0; g < PARTIES; g++) {
    let p = nouvellePartie(groupe.map((c) => nouvelleFiche(c, niveau)), monstres, g, r.terrain)
    while (p.phase === 'heros' || p.phase === 'reaction') { p = agir(p, choisir(p)); if (++coups > 1e6) throw new Error('partie sans fin') }
    if (p.phase === 'victoire') victoires++
    manches += p.manche
    pv += p.heros.reduce((s, h) => s + h.pv, 0) / p.heros.reduce((s, h) => s + h.pvMax, 0)
  }
  const pc = (x: number) => `${Math.round((x / PARTIES) * 100)} %`.padStart(5)
  return `${process.argv[3] ?? '3'} niv. ${String(niveau).padStart(2)} | ${voulue} | ${r.id.padEnd(9)} | victoires ${pc(victoires)} | manches ${(manches / PARTIES).toFixed(1)} | PV restants ${pc(pv)} | ${monstres.join(', ')}`
})

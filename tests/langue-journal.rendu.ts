// Ticket #71 : de vrais combats joués par l'IA des tests, pour copier le rendu français puis contrôler l'anglais.
import { agir, nouvellePartie, refus, refusCarte } from '../src/moteur/combat'
import { CARTES, baseDe } from '../src/moteur/cartes'
import { CLASSES } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { composer, RENCONTRES } from '../src/moteur/monstres'
import { terrainAuHasard, type Terrain } from '../src/moteur/terrain'
import type { Action, Classe, Partie } from '../src/moteur/types'

export const TERRAINS: Terrain[] = [
  {},
  { heros: { avant: 'muret' }, danger: { monstres: { avant: 'feu' } }, dangerMobile: true, piege: 'avant', piegeMonstres: 'avant' },
  { monstres: { arriere: 'rochers' }, danger: { heros: { arriere: 'ronces' } }, piege: 'arriere', piegeMonstres: 'arriere' },
  { danger: { heros: { avant: 'braises' } }, dangerMobile: true, piegeMonstres: 'avant' },
  { danger: { monstres: { arriere: 'ronces' } } },
]

const GROUPES: Classe[][] = [
  ['guerrier', 'roublard', 'clerc', 'magicien'],
  ['barbare', 'barde', 'druide', 'ensorceleur'],
  ['moine', 'occultiste', 'paladin', 'rodeur'],
]
const NIVEAUX = [3, 5, 8, 11, 17]
const FIXES = [['gobelin', 'gobelin', 'gobelin-archer'], ['ogre'], ['loup', 'loup', 'gobelin', 'chef-gobelin']]

export interface Scenario { nom: string; classes: Classe[]; niveau: number; monstres: string[]; graine: number; terrain: Terrain }

/** Une trentaine de combats : tous les groupes, plusieurs niveaux, les rencontres prêtes et des listes libres, avec ou sans terrain. */
export function scenarios(): Scenario[] {
  const liste: Scenario[] = []
  let i = 0
  for (const niveau of NIVEAUX) for (const classes of GROUPES) {
    const r = RENCONTRES[i % RENCONTRES.length]
    const monstres = i % 4 === 3 ? FIXES[i % FIXES.length] : composer(r, classes.map(() => niveau), i % 2 ? 'modérée' : 'faible')
    const terrain = i % 5 === 4 ? terrainAuHasard({ graine: i }) : (r.terrain ?? TERRAINS[i % TERRAINS.length])
    liste.push({ nom: `${i % 4 === 3 ? 'libre' : r.id} niveau ${niveau} ${classes[0]}`, classes, niveau, monstres, graine: i + 1, terrain })
    i++
  }
  return liste
}

/** Chaque action qu'on peut tenter à cet instant, y compris les mauvaises : elles servent à collecter les refus. */
export function essais(p: Partie): Action[] {
  const a: Action[] = [{ type: 'fin' }, { type: 'laisser' }, { type: 'reagir', heros: 'inconnu', uid: 'x' }, { type: 'esquive', heros: 'inconnu' }]
  for (const h of p.heros) {
    a.push({ type: 'esquive', heros: h.id }, { type: 'rang', heros: h.id }, { type: 'fouiller', heros: h.id, rang: 'avant' }, { type: 'fouiller', heros: h.id, rang: 'arriere' }, { type: 'fouiller', heros: h.id, rang: 'milieu' as never })
    a.push({ type: 'carte', heros: h.id, uid: 'absente' }, { type: 'reagir', heros: h.id, uid: 'absente' })
    for (const m of p.monstres) a.push({ type: 'base', heros: h.id, cible: m.id }, { type: 'base', heros: h.id, cible: m.id, effort: ['absente'] }, { type: 'base', heros: h.id, cible: m.id, effort: h.main.slice(0, 3).map((c) => c.uid) }, { type: 'base', heros: h.id, cible: m.id, effort: h.main.slice(0, 1).flatMap((c) => [c.uid, c.uid]) })
    a.push({ type: 'base', heros: h.id, cible: 'nulle' })
    for (const c of h.main) {
      const carte = CARTES[c.carte]
      a.push({ type: 'carte', heros: h.id, uid: c.uid }, { type: 'carte', heros: h.id, uid: c.uid, cible: 'nulle' }, { type: 'carte', heros: h.id, uid: c.uid, emplacement: 9 }, { type: 'carte', heros: h.id, uid: c.uid, effort: [h.main[0].uid] })
      for (const x of [...p.monstres, ...p.heros]) a.push({ type: 'carte', heros: h.id, uid: c.uid, cible: x.id })
      for (const m of p.monstres.slice(0, 2)) a.push({ type: 'carte', heros: h.id, uid: c.uid, cible: m.id, effort: h.main.filter((x) => x.uid !== c.uid).slice(0, 3).map((x) => x.uid) })
      void carte
    }
  }
  for (const x of p.attente?.options ?? []) a.push({ type: 'reagir', heros: x.heros, uid: x.uid })
  return a
}

/** Raisons de refus de ces actions, avec celles de `refusCarte` pour chaque carte de chaque main. */
export function raisons(p: Partie): string[] {
  const r = essais(p).flatMap((x) => refus(p, x) ?? [])
  for (const h of p.heros) for (const c of [...h.main.map((x) => CARTES[x.carte]), baseDe(h), ...Object.values(CARTES).filter((c) => c.type === 'reaction').slice(0, 3)]) { const x = refusCarte(p, h, c); if (x) r.push(x) }
  return r
}

/** Joue un combat entier : l'IA, avec de temps en temps une fouille ou un changement de rang pour couvrir le terrain. */
export function jouer(s: Scenario, voir: (p: Partie) => void = () => undefined): Partie {
  let p = nouvellePartie(s.classes.map((c) => nouvelleFiche(c, s.niveau)), s.monstres, s.graine, s.terrain)
  for (let i = 0; i < 400 && p.phase !== 'victoire' && p.phase !== 'defaite'; i++) {
    voir(p)
    let a = choisir(p)
    if (p.phase === 'heros' && i % 7 === 3) {
      const h = p.heros.find((x) => x.pv > 0)!
      const autre: Action = i % 14 === 3 ? { type: 'fouiller', heros: h.id, rang: i % 3 ? 'avant' : 'arriere' } : { type: 'rang', heros: h.id }
      if (!refus(p, autre)) a = autre
    }
    p = agir(p, a)
  }
  voir(p)
  return p
}

/** Tous les combats : journal de chacun, et l'ensemble des refus vus. */
export function tout(): { journaux: { nom: string; lignes: string[] }[]; refus: string[]; parties: Partie[] } {
  const vus = new Set<string>()
  const parties: Partie[] = []
  const journaux = scenarios().map((s) => {
    const p = jouer(s, (x) => { for (const r of raisons(x)) vus.add(r) })
    parties.push(p)
    return { nom: s.nom, lignes: p.journal.map((e) => e.texte + (e.destin ? ` | Destin ${e.destin.tirees.join(' et ')}, total ${e.destin.total} contre ${e.destin.contre}.` : '')) }
  })
  return { journaux, refus: [...vus].sort(), parties }
}

export const TOUTES_CLASSES = CLASSES

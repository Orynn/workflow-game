import type { Etat, Mods, ProfilMonstre } from './types'

const mods = (f: number, d: number, c: number, i: number, s: number, ch: number): Mods => ({ for: f, dex: d, con: c, int: i, sag: s, cha: ch })
/** Un mort-vivant ne dort pas et ne craint pas le poison. */
const mortVivant: Etat[] = ['empoisonne', 'endormi']

/** Caractéristiques reprises du SRD 5.2.1 (CC-BY-4.0) ; dégâts moyens. */
export const MONSTRES: ProfilMonstre[] = [
  {
    id: 'gobelin', nom: 'Gobelin', icone: 'goblin', ca: 15, pv: 10, xp: 50, rang: 'avant', type: 'fee', sauvegardes: mods(-1, 2, 0, 0, -1, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Fragile mais difficile à toucher. Frappe plus fort avec l’avantage.',
    attaques: [{ nom: 'Cimeterre', icone: 'crossed-swords', type: 'melee', nombre: 1, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 1 }],
  },
  {
    id: 'gobelin-archer', nom: 'Gobelin archer', icone: 'goblin-head', ca: 15, pv: 10, xp: 50, rang: 'arriere', type: 'fee', sauvegardes: mods(-1, 2, 0, 0, -1, -1),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Tire depuis l’arrière sur n’importe quel héros.',
    attaques: [{ nom: 'Arc court', icone: 'bow-arrow', type: 'distance', nombre: 1, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 1 }],
  },
  {
    id: 'chef-gobelin', nom: 'Chef gobelin', icone: 'troll', ca: 17, pv: 21, xp: 200, rang: 'avant', type: 'fee', sauvegardes: mods(0, 2, 0, 0, -1, 0),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Deux attaques par manche.',
    attaques: [
      { nom: 'Cimeterres', icone: 'crossed-swords', type: 'melee', nombre: 2, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 3 },
      { nom: 'Arc court', icone: 'bow-arrow', type: 'distance', nombre: 2, bonus: 4, des: 3.5, plus: 2, siAvantage: 2, poids: 1 },
    ],
  },
  {
    id: 'loup', nom: 'Loup', icone: 'wolf-head', ca: 12, pv: 11, xp: 50, rang: 'avant', type: 'bete', sauvegardes: mods(2, 2, 1, -4, 1, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], trait: 'meute', description: 'Avantage si un autre monstre est à l’avant. Sa morsure met à terre.',
    attaques: [{ nom: 'Morsure', icone: 'fangs', type: 'melee', nombre: 1, bonus: 4, des: 3.5, plus: 2, surTouche: { etat: 'aTerre', duree: null }, poids: 1 }],
  },
  {
    id: 'squelette', nom: 'Squelette', icone: 'skeleton', ca: 14, pv: 13, xp: 50, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(0, 3, 2, -2, -1, -3),
    immunites: ['poison'], vulnerabilites: ['contondant'], immunitesEtats: mortVivant, description: 'Précis à l’épée comme à l’arc.',
    attaques: [
      { nom: 'Épée courte', icone: 'crossed-swords', type: 'melee', nombre: 1, bonus: 5, des: 3.5, plus: 3, poids: 3 },
      { nom: 'Arc court', icone: 'bow-arrow', type: 'distance', nombre: 1, bonus: 5, des: 3.5, plus: 3, poids: 1 },
    ],
  },
  {
    id: 'zombie', nom: 'Zombie', icone: 'shambling-zombie', ca: 8, pv: 15, xp: 50, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(1, -2, 3, -4, 0, -3),
    immunites: ['poison'], vulnerabilites: [], immunitesEtats: mortVivant, trait: 'robuste', description: 'Facile à toucher, mais peut se relever avec 1 PV sauf critique ou dégâts radiants.',
    attaques: [{ nom: 'Coup', icone: 'fist', type: 'melee', nombre: 1, bonus: 3, des: 4.5, plus: 1, poids: 1 }],
  },
  {
    id: 'goule', nom: 'Goule', icone: 'bestial-fangs', ca: 12, pv: 22, xp: 200, rang: 'avant', type: 'mort-vivant', sauvegardes: mods(1, 2, 0, -2, 0, -2),
    immunites: ['poison'], vulnerabilites: [], immunitesEtats: mortVivant, description: 'Rapide et vorace : deux morsures par manche.',
    attaques: [{ nom: 'Morsures', icone: 'fangs', type: 'melee', nombre: 2, bonus: 4, des: 7, plus: 2, poids: 1 }],
  },
  {
    id: 'ogre', nom: 'Ogre', icone: 'ogre', ca: 11, pv: 68, xp: 450, rang: 'avant', type: 'geant', sauvegardes: mods(4, -1, 3, -3, -2, -2),
    immunites: [], vulnerabilites: [], immunitesEtats: [], description: 'Beaucoup de PV et des coups dévastateurs.',
    attaques: [
      { nom: 'Massue', icone: 'bone-mace', type: 'melee', nombre: 1, bonus: 6, des: 9, plus: 4, poids: 3 },
      { nom: 'Javelot', icone: 'thrown-spear', type: 'distance', nombre: 1, bonus: 6, des: 7, plus: 4, poids: 1 },
    ],
  },
  {
    id: 'dragon-blanc', nom: 'Dragonnet blanc', icone: 'dragon-head', ca: 16, pv: 32, xp: 450, rang: 'avant', type: 'dragon', sauvegardes: mods(2, 2, 2, -3, 2, 0),
    immunites: ['froid'], vulnerabilites: [], immunitesEtats: [], description: 'Son souffle glacial frappe tout un rang.',
    attaques: [
      { nom: 'Griffes', icone: 'claw-slashes', type: 'melee', nombre: 2, bonus: 4, des: 7, plus: 2, poids: 1 },
      { nom: 'Souffle glacial', icone: 'dragon-breath', type: 'souffle', nombre: 1, bonus: 0, des: 22.5, plus: 0, sauvegarde: { carac: 'con', dd: 12 }, recharge: 1 / 3, poids: 2 },
    ],
  },
]

export const PROFILS: Record<string, ProfilMonstre> = Object.fromEntries(MONSTRES.map((m) => [m.id, m]))

export type Difficulte = 'faible' | 'modérée' | 'élevée' | 'extrême'
export const MONSTRES_MAX = 8
/** Taille visée quand une rencontre s'adapte au groupe. */
const TAILLE_VISEE = 6

export interface Rencontre { id: string; nom: string; texte: string; noyau: string[]; renforts: string[] }

export const RENCONTRES: Rencontre[] = [
  { id: 'embuscade', nom: 'Embuscade sur la route', texte: 'Des gobelins et leurs loups sortent des fourrés.', noyau: ['gobelin', 'loup'], renforts: ['gobelin-archer', 'gobelin', 'loup', 'chef-gobelin', 'ogre'] },
  { id: 'crypte', nom: 'La crypte oubliée', texte: 'Les morts se relèvent, lents mais tenaces.', noyau: ['squelette', 'zombie'], renforts: ['squelette', 'zombie', 'goule'] },
  { id: 'pont', nom: 'Le péage de l’ogre', texte: 'Un ogre tient le pont, des archers le couvrent.', noyau: ['ogre'], renforts: ['gobelin-archer', 'chef-gobelin', 'ogre'] },
  { id: 'dragon', nom: 'La grotte de givre', texte: 'Un jeune dragon et les gobelins qui le nourrissent.', noyau: ['dragon-blanc'], renforts: ['gobelin', 'chef-gobelin', 'dragon-blanc'] },
]

/** Budget d'expérience par personnage (faible, modérée, élevée), niveaux 1 à 4. */
const BUDGETS = [[50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500]]
const budget = (niveaux: number[], i: number) => niveaux.reduce((s, n) => s + BUDGETS[n - 1][i], 0)
const experience = (monstres: string[]) => monstres.reduce((s, m) => s + PROFILS[m].xp, 0)

/** Nombre maximal d'un même monstre, pour varier les rencontres. */
const exemplaires = (id: string) => (PROFILS[id].xp >= 400 ? 2 : PROFILS[id].xp >= 200 ? 3 : 4)

export function difficulte(niveaux: number[], monstres: string[]): Difficulte {
  const xp = experience(monstres)
  return xp <= budget(niveaux, 0) ? 'faible' : xp <= budget(niveaux, 1) ? 'modérée' : xp <= budget(niveaux, 2) ? 'élevée' : 'extrême'
}

/** Complète le noyau d'une rencontre jusqu'au budget du groupe. Le noyau reste, même s'il le dépasse. */
export function composer(r: Rencontre, niveaux: number[], voulue: Difficulte): string[] {
  const liste = [...r.noyau]
  const total = voulue === 'extrême' ? budget(niveaux, 2) * 1.5 : budget(niveaux, ['faible', 'modérée', 'élevée'].indexOf(voulue))
  let reste = total - experience(liste)
  while (liste.length < MONSTRES_MAX) {
    const ideal = reste / Math.max(1, TAILLE_VISEE - liste.length)
    const nombre = (id: string) => liste.filter((x) => x === id).length
    const [choix] = r.renforts.filter((id) => PROFILS[id].xp <= reste && nombre(id) < exemplaires(id))
      .sort((a, b) => Math.abs(PROFILS[a].xp - ideal) - Math.abs(PROFILS[b].xp - ideal) || nombre(a) - nombre(b))
    if (!choix) break
    liste.push(choix)
    reste -= PROFILS[choix].xp
  }
  return liste
}

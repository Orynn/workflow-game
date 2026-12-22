import type { Carac, Classe, Fiche, Mods } from './types'

export const NIVEAU_MAX = 4
export const MAITRISE = 2 // identique du niveau 1 au niveau 4
export const CARACS: Carac[] = ['for', 'dex', 'con', 'int', 'sag', 'cha']
export const GROUPE_MAX = 4
export const CLASSES: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']

export const INFOS: Record<Classe, { nom: string; icone: string; attaque: Carac; sauvegardes: Carac[]; lanceur: boolean; rang: 'avant' | 'arriere'; ca: number; pv: [number, number]; mods: Mods; exemple: string }> = {
  guerrier: { nom: 'Guerrier', icone: 'visored-helm', attaque: 'for', sauvegardes: ['for', 'con'], lanceur: false, rang: 'avant', ca: 18, pv: [12, 8], mods: { for: 3, dex: 1, con: 2, int: 0, sag: 1, cha: 0 }, exemple: 'Brunehaut' },
  roublard: { nom: 'Roublard', icone: 'cowled', attaque: 'dex', sauvegardes: ['dex', 'int'], lanceur: false, rang: 'arriere', ca: 15, pv: [10, 7], mods: { for: 0, dex: 3, con: 2, int: 1, sag: 1, cha: 0 }, exemple: 'Pipistrelle' },
  clerc: { nom: 'Clerc', icone: 'pope-crown', attaque: 'sag', sauvegardes: ['sag', 'cha'], lanceur: true, rang: 'avant', ca: 18, pv: [10, 7], mods: { for: 2, dex: 0, con: 2, int: 0, sag: 3, cha: 1 }, exemple: 'Anselme' },
  magicien: { nom: 'Magicien', icone: 'wizard-face', attaque: 'int', sauvegardes: ['int', 'sag'], lanceur: true, rang: 'arriere', ca: 15, pv: [8, 6], mods: { for: -1, dex: 2, con: 2, int: 3, sag: 1, cha: 0 }, exemple: 'Mélusine' },
}

export function emplacementsMax(classe: Classe, niveau: number): [number, number] {
  if (!INFOS[classe].lanceur) return [0, 0]
  return ([[2, 0], [3, 0], [4, 2], [4, 3]] as [number, number][])[niveau - 1]
}

/** PV moyens de la classe au niveau donné, valeur proposée par défaut. */
export function pvConseilles(classe: Classe, niveau: number): number {
  const [premier, suivant] = INFOS[classe].pv
  return premier + suivant * (niveau - 1)
}

/** PV du premier niveau puis de chaque niveau suivant, hors Constitution. */
const DES_DE_VIE: Record<Classe, [number, number]> = { guerrier: [10, 6], roublard: [8, 5], clerc: [8, 5], magicien: [6, 4] }

/** PV maximum d'une classe pour une Constitution donnée, avec les valeurs moyennes. */
export function pvSelonConstitution(classe: Classe, niveau: number, con: number): number {
  const [premier, suivant] = DES_DE_VIE[classe]
  return Math.max(1, premier + con) + (niveau - 1) * Math.max(1, suivant + con)
}

export function nouvelleFiche(classe: Classe, niveau = 3): Fiche {
  const i = INFOS[classe]
  const pv = pvConseilles(classe, niveau)
  return { id: classe, classe, nom: i.exemple, niveau, pvMax: pv, pv, ca: i.ca, mods: { ...i.mods }, attaque: i.attaque, emplacements: emplacementsMax(classe, niveau) }
}

const borne = (v: unknown, min: number, max: number, defaut: number) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : defaut
}

/** Ramène une fiche saisie ou relue du stockage dans les bornes du jeu. */
export function normaliser(f: Partial<Fiche> & { classe: Classe }): Fiche {
  const niveau = borne(f.niveau, 1, NIVEAU_MAX, 3)
  const base = nouvelleFiche(f.classe, niveau)
  const pvMax = borne(f.pvMax, 1, 99, base.pvMax)
  const max = base.emplacements
  return {
    id: typeof f.id === 'string' && /^[a-z0-9-]{1,40}$/.test(f.id) ? f.id : f.classe,
    classe: f.classe,
    niveau,
    nom: (typeof f.nom === 'string' ? f.nom.trim().slice(0, 20) : '') || base.nom,
    pvMax,
    pv: borne(f.pv, 0, pvMax, pvMax),
    ca: borne(f.ca, 8, 22, base.ca),
    mods: Object.fromEntries(CARACS.map((c) => [c, borne(f.mods?.[c], -3, 5, base.mods[c])])) as Mods,
    attaque: CARACS.includes(f.attaque!) ? f.attaque! : base.attaque,
    emplacements: [borne(f.emplacements?.[0], 0, max[0], max[0]), borne(f.emplacements?.[1], 0, max[1], max[1])],
  }
}

export const reposLong = (f: Fiche): Fiche => ({ ...f, pv: f.pvMax, emplacements: emplacementsMax(f.classe, f.niveau) })

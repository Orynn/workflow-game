// Rendu des chances de toucher sous les cibles du combat, pour les tests de langue.
import { BASE } from '../src/ui/combat'
import { CARTES } from '../src/moteur/cartes'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Terrain } from '../src/moteur/terrain'
import type { Carte, Classe, Etat, Partie } from '../src/moteur/types'
import { vueCombat, type VueCombat } from '../src/ui/combat'

export type L = 'fr' | 'en' | undefined

export interface Scenario {
  classe: Classe
  niveau?: number
  /** Identifiant de carte, ou BASE pour l'attaque de base. */
  carte: string
  monstres?: string[]
  terrain?: Terrain
  /** États posés sur le héros. */
  heros?: Etat[]
  /** États posés sur le premier monstre. */
  cible?: Etat[]
  /** Autres réglages de la partie. */
  regler?: (p: Partie) => void
  effort?: number
}

const premier = (pred: (c: Carte) => boolean) => Object.values(CARTES).find(pred)!.id

export const CARTE_MULTI = 'rayon-ardent'
export const CARTE_AUTO = premier((c) => !!c.auto && c.cible === 'ennemi')
export const CARTE_SAUVEGARDE = premier((c) => !!c.sauvegarde && c.cible === 'ennemi' && !c.zone && !c.seuil)
export const CARTE_ZONE = 'colonne-flamme'
export const CARTE_RANG = 'gardien-foi'

export function partieDe(s: Scenario): Partie {
  const p = nouvellePartie([nouvelleFiche(s.classe, s.niveau)], s.monstres ?? ['gobelin', 'gobelin', 'ogre'], 1, s.terrain)
  p.manche = 2
  p.phase = 'heros'
  for (const e of s.heros ?? []) (p.heros[0].etats as Record<string, unknown>)[e] = { jusqua: null }
  for (const e of s.cible ?? []) (p.monstres[0].etats as Record<string, unknown>)[e] = { jusqua: null }
  s.regler?.(p)
  return p
}

export function vue(langue: L, s: Scenario): VueCombat {
  const p = partieDe(s)
  const h = p.heros[0]
  let choisie = BASE
  if (s.carte !== BASE) {
    h.main = [{ uid: 'x-1', carte: s.carte }]
    choisie = 'x-1'
  }
  return { partie: p, actif: h.id, choisie, effort: Array.from({ length: s.effort ?? 0 }, (_, i) => `e-${i}`), scene: null, message: '', examine: null, rapide: false, auto: [], langue } as VueCombat
}

/** Le bloc « chances » de chaque monstre ciblable, dans l'ordre d'affichage ; vide : cible sans chance. */
export function chances(langue: L, s: Scenario): string[] {
  const h = vueCombat(vue(langue, s))
  return [...h.matchAll(/<span class="chances">[\s\S]*?(?=<span class="etats">)/g)].map((m) => m[0])
}

const ETATS_POUR: Etat[] = ['avantage', 'vise', 'entrave', 'endormi', 'paralyse', 'aveugle', 'illumine', 'etourdi', 'invisible', 'aTerre']
const ETATS_CONTRE: Etat[] = ['gene', 'empoisonne', 'entrave', 'aveugle', 'invisible', 'aura', 'esquive', 'aTerre']

/** Les scénarios de la copie de référence : classes, cartes et états variés. */
export const SCENARIOS: Record<string, Scenario> = {
  'base-guerrier': { classe: 'guerrier', carte: BASE },
  'base-roublard': { classe: 'roublard', carte: BASE },
  'base-magicien': { classe: 'magicien', carte: BASE },
  'base-rodeur': { classe: 'rodeur', carte: BASE },
  'plusieurs-attaques': { classe: 'magicien', niveau: 5, carte: CARTE_MULTI },
  'automatique': { classe: 'magicien', carte: CARTE_AUTO },
  'sauvegarde': { classe: 'clerc', carte: CARTE_SAUVEGARDE },
  'zone-voisins': { classe: 'clerc', niveau: 9, carte: CARTE_ZONE },
  'zone-rang': { classe: 'clerc', niveau: 9, carte: CARTE_RANG },
  'couvert-sans-motif': { classe: 'magicien', carte: BASE, terrain: { monstres: { avant: 'muret', arriere: 'muret' } } },
  'tir-contact': { classe: 'magicien', carte: BASE, regler: (p) => { p.heros[0].rang = 'avant' } },
  'tir-contact-couvert': { classe: 'magicien', carte: BASE, terrain: { monstres: { avant: 'tonneaux', arriere: 'tonneaux' } }, regler: (p) => { p.heros[0].rang = 'avant' } },
  'effort': { classe: 'guerrier', carte: BASE, effort: 1 },
  ...Object.fromEntries(ETATS_POUR.map((e) => [`pour-${e}`, { classe: 'guerrier', carte: BASE, cible: [e] } as Scenario])),
  ...Object.fromEntries(['avantage', 'invisible'].map((e) => [`pour-heros-${e}`, { classe: 'guerrier', carte: BASE, heros: [e as Etat] } as Scenario])),
  ...Object.fromEntries(ETATS_CONTRE.map((e) => [`contre-${e}`, { classe: 'guerrier', carte: BASE, [e === 'gene' || e === 'empoisonne' ? 'heros' : 'cible']: [e] } as Scenario])),
  'contre-heros-effraye': { classe: 'guerrier', carte: BASE, heros: ['effraye'] },
  'pour-temeraire': { classe: 'barbare', carte: BASE, heros: ['temeraire'] },
  'plusieurs-motifs': { classe: 'guerrier', carte: BASE, cible: ['endormi', 'vise'], heros: ['gene'] },
  'pour-et-contre': { classe: 'guerrier', carte: BASE, cible: ['endormi', 'esquive'], heros: ['empoisonne'] },
  'a-terre-melee': { classe: 'guerrier', carte: BASE, cible: ['aTerre'] },
  'a-terre-distance': { classe: 'magicien', carte: BASE, cible: ['aTerre'] },
}

export function rendu(langue: L): Record<string, string[]> {
  return Object.fromEntries(Object.entries(SCENARIOS).map(([k, s]) => [k, chances(langue, s)]))
}

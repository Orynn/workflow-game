import { alea } from './hasard'
import type { Combattant, Partie, Rang } from './types'

/** Bonus de classe d'armure d'un rang à couvert, contre un tir ou un sort qui vise une seule cible. */
export const BONUS_COUVERT = 2

export interface Couvert { id: string; nom: string; /** Avec son article, pour les phrases : « des tonneaux ». */ de: string }

export const COUVERTS: Record<string, Couvert> = {
  muret: { id: 'muret', nom: 'Muret', de: 'un muret' },
  rochers: { id: 'rochers', nom: 'Rochers', de: 'des rochers' },
  arbres: { id: 'arbres', nom: 'Arbres', de: 'des arbres' },
  tonneaux: { id: 'tonneaux', nom: 'Tonneaux', de: 'des tonneaux' },
}

export type Camp = 'heros' | 'monstres'

/** Couvert de chaque rang de chaque camp, par son identifiant dans `COUVERTS`. Un rang absent est à découvert. */
export type Terrain = { [C in Camp]?: { [R in Rang]?: string } }

/** Terrain de la partie : les anciennes sauvegardes n'en ont pas, tout y est à découvert. */
export const terrainDe = (p: Pick<Partie, 'terrain'>): Terrain => p.terrain ?? {}

/** Couvert du rang où se trouve ce combattant, s'il y en a un. */
export function couvertDe(p: Pick<Partie, 'terrain'>, c: Pick<Combattant, 'rang'> & { camp: Camp }): Couvert | undefined {
  const id = terrainDe(p)[c.camp]?.[c.rang]
  return id ? COUVERTS[id] : undefined
}

/** CA gagnée contre une attaque : seulement un tir ou un sort à cible unique (`vise`), jamais la mêlée ni une zone. */
export const bonusCouvert = (p: Pick<Partie, 'terrain'>, cible: Pick<Combattant, 'rang'> & { camp: Camp }, vise: boolean) => (vise && couvertDe(p, cible) ? BONUS_COUVERT : 0)

/** Une chance sur trois de n'avoir aucun couvert, sinon un couvert au hasard sur l'un des quatre rangs. */
export function terrainAuHasard(source: { graine: number }): Terrain {
  if (alea(source) < 1 / 3) return {}
  const rangs: [Camp, Rang][] = [['heros', 'avant'], ['heros', 'arriere'], ['monstres', 'avant'], ['monstres', 'arriere']]
  const [camp, rang] = rangs[Math.floor(alea(source) * rangs.length)]
  const ids = Object.keys(COUVERTS)
  return { [camp]: { [rang]: ids[Math.floor(alea(source) * ids.length)] } }
}

/** Le terrain en une phrase, pour l'accueil. */
export function decrireTerrain(t: Terrain): string {
  const l = (['heros', 'monstres'] as Camp[]).flatMap((camp) => (['avant', 'arriere'] as Rang[]).flatMap((rang) => {
    const id = t[camp]?.[rang]
    return id ? [`${COUVERTS[id].de} ${rang === 'avant' ? 'à l’avant' : 'à l’arrière'} ${camp === 'heros' ? 'du groupe' : 'des monstres'}`] : []
  }))
  return l.length ? `Couvert : ${l.join(', ')}.` : ''
}

/** Ce que change un couvert, pour les infobulles et les règles. */
export const EFFET_COUVERT = `+${BONUS_COUVERT} à la classe d’armure contre les attaques à distance et les sorts d’attaque qui visent une seule cible. Aucun effet contre la mêlée, les souffles et les sorts de zone.`

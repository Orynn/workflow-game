import { CARTES } from './cartes'
import { agir, emplacementUtilise, herosDe, issueReaction } from './combat'
import type { Action, Partie } from './types'

/** PV à épargner pour jouer une carte gratuite, ou une carte qui dépense un sort. Le seuil monte avec les PV du héros visé. */
export const seuilCarte = (pvMax: number) => Math.max(3, Math.round(pvMax * 0.05))
export const seuilSort = (pvMax: number) => Math.max(5, Math.round(pvMax * 0.08))

/**
 * Réaction choisie pour les héros en mode automatique, ou null s'il faut demander au joueur.
 * Une carte est gardée quand le coup est trop faible, sauf si elle évite une chute à 0 PV.
 * Un emplacement de niveau supérieur à celui du sort n'est dépensé que pour éviter une chute.
 */
export function reactionAuto(p: Partie, auto: string[]): Action | null {
  const x = p.attente
  if (!x || !x.options.some((o) => auto.includes(o.heros))) return null
  const { pv, pvMax } = herosDe(p, x.cible)!
  const candidates = x.options.filter((o) => auto.includes(o.heros)).map((o) => {
    const h = herosDe(p, o.heros)!
    const carte = CARTES[h.main.find((c) => c.uid === o.uid)!.carte]
    const { degats } = issueReaction(p, x, h, carte)
    const sauve = x.degats >= pv && degats < pv
    const surcout = carte.emplacement > 0 && emplacementUtilise(h, carte) !== carte.emplacement - 1
    // Une riposte gratuite n'épargne rien mais ne coûte que la carte : jouée à défaut de mieux.
    const vaut = sauve || (!!carte.reaction?.riposte && !carte.emplacement) || (!surcout && x.degats - degats >= (carte.emplacement ? seuilSort(pvMax) : seuilCarte(pvMax)))
    return { o, degats, sauve, vaut, cout: carte.emplacement }
  }).filter((c) => c.vaut)
  // D'abord éviter la chute, puis ne pas dépenser de sort, puis réduire le plus les dégâts.
  candidates.sort((a, b) => Number(b.sauve) - Number(a.sauve) || a.cout - b.cout || a.degats - b.degats)
  if (candidates.length) return { type: 'reagir', heros: candidates[0].o.heros, uid: candidates[0].o.uid, auto: true }
  return x.options.every((o) => auto.includes(o.heros)) ? { type: 'laisser' } : null
}

/** Enchaîne les réactions automatiques jusqu'à ce que le joueur ait une décision à prendre. */
export function appliquerReflexes(p: Partie, auto: string[]): Partie {
  for (let a = reactionAuto(p, auto); a; a = reactionAuto(p, auto)) p = agir(p, a)
  return p
}

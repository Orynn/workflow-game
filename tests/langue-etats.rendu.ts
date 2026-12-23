// Fabrique les rendus des infobulles d'état, pour comparer le français à la copie de référence.
import { nouvellePartie, NOMS_ETATS } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Etat, EtatActif, Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import type { VueCombat } from '../src/ui/combat'
import type { Reglages } from '../src/ui/stockage'

export const reglages = (langue: 'fr' | 'en'): Reglages => ({ fiches: [], groupe: [], rencontre: 'pont', difficulte: 'modérée', libre: [], partie: null, depart: null, rapide: false, langue, auto: [] }) as unknown as Reglages
export const partie = (): Partie => nouvellePartie([nouvelleFiche('guerrier', 3), nouvelleFiche('clerc', 3)], ['ogre', 'mage'], 3)
export const vue = (p: Partie, langue?: 'fr' | 'en'): VueCombat => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue }) as unknown as VueCombat

export const ETATS = Object.keys(NOMS_ETATS) as Etat[]

/** Variantes d'un état : sans rien, puis avec valeur, type de dégâts, durée, source, sauvegarde et fragilité. */
export const VARIANTES: Record<string, (p: Partie) => EtatActif> = {
  nu: () => ({ jusqua: null }),
  complet: (p) => ({ jusqua: p.manche + 2, valeur: 3.7, degats: 'feu', fragile: true, source: p.heros[1].id, sauvegarde: { carac: 'sag', dd: 13, magie: true } }),
  manche: (p) => ({ jusqua: p.manche, valeur: 1 }),
  arme: (p) => ({ jusqua: p.manche + 1, valeur: 2, degats: 'arme', epreuve: { carac: 'con', dd: 12, moitie: false } }),
}

/** Infobulle `etat|` d'un héros ou d'un monstre, pour un état et une variante. */
export function rendu(etat: Etat, variante: string, camp: 'heros' | 'monstres', langue: 'fr' | 'en'): string {
  const p = partie()
  const c = camp === 'heros' ? p.heros[0] : p.monstres[0]
  c.etats = Object.fromEntries([[etat, VARIANTES[variante](p)]])
  return bulle(`etat|${c.id}|${etat}`, vue(p, langue), reglages(langue))!
}

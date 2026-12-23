// Rendu du cadre des cartes pour les tests de langue : toutes les cartes du jeu, dans plusieurs situations de héros.
import { createHash } from 'node:crypto'
import { CARTES } from '../src/moteur/cartes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { nouvellePartie } from '../src/moteur/combat'
import type { Classe } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { BASE, vueCombat, vuePupitre, type VueCombat } from '../src/ui/combat'
import type { Reglages } from '../src/ui/stockage'

export type L = 'fr' | 'en'
export type Situation = 'depart' | 'sans-emplacement' | 'concentre' | 'gratuit'

export const reglages = (langue: L): Reglages => ({ fiches: [], groupe: [], rencontre: 'pont', difficulte: 'modérée', libre: [], partie: null, depart: null, rapide: false, langue, auto: [] }) as unknown as Reglages

/** Un héros de la classe, avec toutes les cartes du jeu en main. */
export function vue(langue: L | undefined, classe: Classe, niveau: number, situation: Situation, choisie: string | null = null): VueCombat {
  const p = nouvellePartie([nouvelleFiche(classe, niveau), nouvelleFiche('guerrier', 1)], ['ogre'], 1)
  const h = p.heros[0]
  h.main = Object.keys(CARTES).map((id) => ({ uid: `x-${id}`, carte: id }))
  if (situation === 'sans-emplacement') h.emplacements = h.emplacements.map(() => 0)
  if (situation === 'concentre') h.concentration = Object.values(CARTES).find((c) => c.concentration && c.srd)?.id ?? null
  if (situation === 'gratuit') h.emplacements = h.emplacements.map(() => 9)
  return { partie: p, actif: h.id, choisie, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue } as VueCombat
}

export const SITUATIONS: Situation[] = ['depart', 'sans-emplacement', 'concentre', 'gratuit']

/** Quelques classes suffisent : les cartes sont les mêmes, seuls les chiffres (attaque, DD, emplacements) changent. */
export const CLASSES_VUES: Classe[] = ['guerrier', 'clerc', 'magicien', 'barde', 'paladin', 'roublard']

/** Empreinte courte d'un rendu : la référence garde ces empreintes, pas des centaines de mégaoctets de HTML. */
export const empreinte = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 12)

/** Tout ce que le cadre des cartes affiche, par héros : la main du pupitre, la scène, et chaque infobulle de carte. */
export function rendu(langue: L | undefined): Record<string, string> {
  const sortie: Record<string, string> = {}
  const srd = Object.keys(CARTES).find((id) => CARTES[id].srd) ?? ''
  for (const classe of CLASSES_VUES) for (const niveau of [1, 11]) for (const s of SITUATIONS) {
    const v = vue(langue, classe, niveau, s)
    const h = v.partie.heros[0]
    const cle = `${classe}-${niveau}-${s}`
    sortie[`${cle}|main`] = vuePupitre(v).split('<ul class="main">')[1]
    sortie[`${cle}|bulles`] = [BASE, ...h.main.map((c) => c.uid)].map((uid) => bulle(`carte|${h.id}|${uid}`, v, reglages(langue ?? 'fr'))!).join('\n')
    sortie[`${cle}|scene`] = vueCombat(vue(langue, classe, niveau, s, `x-${srd}`)).match(/<div class="scene repos">[\s\S]*?<\/div>/)![0]
  }
  return sortie
}

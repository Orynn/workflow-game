// Rendu de la scène du combat (repos et tirage) pour les tests de langue.
import { CARTES } from '../src/moteur/cartes'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Evenement } from '../src/moteur/types'
import { vueCombat, type VueCombat } from '../src/ui/combat'

export type L = 'fr' | 'en' | undefined
export const RESULTATS = ['critique', 'touche', 'effleure', 'rate', 'reussie', 'manquee'] as const

export const cartePar = (cible: string) => Object.values(CARTES).find((c) => c.cible === cible && !c.srd)!.id

export function vue(langue: L, o: { carte?: string | null; message?: string; scene?: Evenement | null } = {}): VueCombat {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['ogre'], 1)
  p.manche = 2
  const h = p.heros[0]
  let choisie: string | null = null
  if (o.carte) {
    h.main = [{ uid: 'x-1', carte: o.carte }]
    choisie = 'x-1'
  }
  return { partie: p, actif: h.id, choisie, effort: [], scene: o.scene ?? null, message: o.message ?? '', examine: null, rapide: false, auto: [], langue } as VueCombat
}

export const evenement = (resultat?: Evenement['resultat'], tirees = [17], bonus = 5, texte = 'Brunehaut touche l’ogre.'): Evenement =>
  ({ genre: 'attaque', texte, resultat, pvs: {}, destin: { tirees, gardee: tirees[0], bonus, total: tirees[0] + bonus, contre: 11, camp: 'heros' } }) as Evenement

/** La scène du milieu : repos, puis chaque verdict, bonus et tirage. */
export function rendu(langue: L): Record<string, string> {
  const s: Record<string, string> = {}
  const v = (o: Parameters<typeof vue>[1]) => vueCombat(vue(langue, o)).match(/<div class="scene[ "][\s\S]*?(?:<\/button>|<\/p>|<\/a>)<\/div>/)![0]
  s.repos = v({})
  s.ennemi = v({ carte: cartePar('ennemi') })
  s.allie = v({ carte: cartePar('allie') })
  s.sans = v({ carte: cartePar('aucune') })
  s.message = v({ message: 'Cette cible est hors d’atteinte.' })
  for (const r of RESULTATS) s[`verdict-${r}`] = v({ scene: evenement(r) })
  s.vide = v({ scene: evenement(undefined) })
  for (const b of [-2, 0, 5]) s[`bonus${b}`] = v({ scene: evenement('touche', [14], b) })
  s.deux = v({ scene: evenement('touche', [8, 17], 3) })
  s.echappe = v({ scene: evenement('rate', [9], 1, 'A<b>&Co') })
  s.sans_tirage = v({ scene: { genre: 'info', texte: 'Fin.', pvs: {} } as Evenement })
  return s
}

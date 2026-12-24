// Rendu des combattants (noms, attaques, descriptions, examen) pour les tests de langue : une empreinte par écran.
import { createHash } from 'node:crypto'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES } from '../src/moteur/monstres'
import type { Partie } from '../src/moteur/types'
import { vueCombat, vueFin, vueReaction, type VueCombat } from '../src/ui/combat'

export type L = 'fr' | 'en' | undefined

export const vue = (langue: L, p: Partie, examine: string | null = null): VueCombat =>
  ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine, rapide: false, auto: [], langue }) as VueCombat

export const empreinte = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 16)

/** Le bloc d'examen d'un monstre seul, volontés légendaires comprises. */
export function examen(langue: L, id: string, volontes?: number): string {
  const p = nouvellePartie([nouvelleFiche('guerrier')], [id], 1)
  p.phase = 'heros'
  if (volontes !== undefined) p.monstres[0].volontes = volontes
  return vueCombat(vue(langue, p, p.monstres[0].id)).match(/<div class="scene examen">[\s\S]*?<\/div>/)![0]
}

/** Un archer gobelin touche le guerrier ; guerrier et magicien ont une réaction en main. */
export function partieReaction(monstre = 'gobelin-archer', attaque = 0, sort = false): Partie {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('magicien')], [monstre], 1)
  const mains: Record<string, string[]> = { guerrier: ['parade'], magicien: ['bouclier'] }
  for (const h of p.heros) Object.assign(h, { pioche: [], defausse: [], main: mains[h.classe].map((carte, i) => ({ uid: `${h.id}${i}`, carte })) })
  p.monstres[0].intention = { attaque: 0, cible: 'guerrier' }
  p.destin.monstres = [15]
  const q = agir(p, { type: 'fin' })
  if (sort) { q.attente!.coup.attaque = attaque; q.attente!.sort = true }
  return q
}

export function groupe(): Partie {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin', 'gobelin', 'squelette', 'ogre'], 1)
  p.manche = 2
  p.phase = 'heros'
  return p
}

export function rendu(langue: L): Record<string, string> {
  const r: Record<string, string> = {}
  for (const m of MONSTRES) {
    r[`examen|${m.id}`] = empreinte(examen(langue, m.id))
    if (m.legendaire) r[`examen0|${m.id}`] = empreinte(examen(langue, m.id, 0))
  }
  r.groupe = empreinte(vueCombat(vue(langue, groupe())))
  const fin = (phase: 'victoire' | 'defaite') => { const p = groupe(); p.phase = phase; p.heros[1].mort = true; return vueFin(vue(langue, p)) }
  r.victoire = empreinte(fin('victoire'))
  r.defaite = empreinte(fin('defaite'))
  r.reaction = empreinte(vueReaction(vue(langue, partieReaction())))
  r.reactionSort = empreinte(vueReaction(vue(langue, partieReaction('liche', 2, true))))
  return r
}

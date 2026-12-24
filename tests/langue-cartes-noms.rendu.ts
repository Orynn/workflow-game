// Rendu de la fiche, du cadre « Dans le jeu » du SRD et de la fenêtre « Réagir ? » pour les tests de langue des cartes et des objets.
// Il parcourt les données (chaque arme, chaque arme magique, chaque objet, chaque espèce) : la référence française garde une empreinte par rendu.
import { createHash } from 'node:crypto'
import { ARMES, ARMURES, LAMES } from '../src/moteur/armes'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { OBJETS } from '../src/moteur/objets'
import { ESPECES } from '../src/moteur/origines'
import type { Classe, Fiche } from '../src/moteur/types'
import { vueReaction, type VueCombat } from '../src/ui/combat'
import { vueFiche } from '../src/ui/fiche'
import { ARTICLES, dansLeJeu } from '../src/ui/srd'

export type L = 'fr' | 'en'
export const empreinte = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 12)

const fiche = (classe: Classe, plus: Partial<Fiche> = {}): Fiche => ({ ...nouvelleFiche(classe, 11), ...plus })

/** Une fiche par arme (classe d'armes et classe de sorts), par arme magique, par espèce, et les objets par paquets de trente. */
export function fiches(l: L): Record<string, string> {
  const sortie: Record<string, string> = {}
  for (const id of Object.keys(ARMES)) {
    sortie[`arme-${id}-guerrier`] = vueFiche(fiche('guerrier', { arme: id, bouclier: true }), {}, l)
    sortie[`arme-${id}-magicien`] = vueFiche(fiche('magicien', { arme: id }), {}, l)
  }
  for (const id of Object.keys(LAMES)) sortie[`lame-${id}`] = vueFiche(fiche('guerrier', { arme: 'epee-longue', lame: id }), {}, l)
  for (const id of Object.keys(ESPECES)) sortie[`espece-${id}`] = vueFiche(fiche('clerc', { espece: id }), {}, l)
  for (const a of Object.keys(ARMURES)) sortie[`armure-${a}`] = vueFiche(fiche('paladin', { armure: a }), {}, l)
  const ids = Object.keys(OBJETS)
  for (let i = 0; i < ids.length; i += 30) sortie[`objets-${i}`] = vueFiche(fiche('magicien', { objets: ids.slice(i, i + 30) }), {}, l)
  for (const c of ['barbare', 'barde', 'clerc', 'druide', 'ensorceleur', 'guerrier', 'magicien', 'moine', 'occultiste', 'paladin', 'rodeur', 'roublard'] as Classe[]) sortie[`classe-${c}`] = vueFiche(fiche(c), {}, l)
  // Un sort venu d'une feuille importée, absent de la liste de la classe.
  sortie['sort-importe'] = vueFiche(fiche('guerrier', { sorts: ['boule-feu'] }), {}, l)
  return sortie
}

/** Le cadre « Dans le jeu » de chaque article de sort ou d'objet magique. */
export function cadresSrd(l: L): Record<string, string> {
  const sortie: Record<string, string> = {}
  for (const a of ARTICLES) if (a.partie === 'Sorts' || a.partie === 'Objets magiques') sortie[a.id] = dansLeJeu(a, l).join('\n')
  return sortie
}

/** La fenêtre « Réagir ? » : un archer touche le guerrier, qui tient Parade, et le magicien, qui tient Bouclier. */
export function reaction(l: L | undefined): string {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('magicien')], ['gobelin-archer'], 1)
  const mains: Record<string, string[]> = { guerrier: ['parade', 'interposition'], magicien: ['bouclier'] }
  for (const h of p.heros) Object.assign(h, { pioche: [], defausse: [], main: mains[h.classe].map((carte, i) => ({ uid: `${h.id}${i}`, carte })) })
  p.monstres[0].intention = { attaque: 0, cible: 'guerrier' }
  p.destin.monstres = [15]
  const q = agir(p, { type: 'fin' })
  const v = { partie: q, actif: q.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue: l } as VueCombat
  return vueReaction(v)
}

export const tout = (): Record<string, string> => ({
  ...Object.fromEntries(Object.entries(fiches('fr')).map(([k, v]) => [`fiche|${k}`, empreinte(v)])),
  ...Object.fromEntries(Object.entries(cadresSrd('fr')).map(([k, v]) => [`srd|${k}`, empreinte(v)])),
  reaction: empreinte(reaction('fr')),
})

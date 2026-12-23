// Fabrique les rendus des infobulles d'un monstre en combat, pour comparer le français à la copie de référence.
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { PROFILS } from '../src/moteur/monstres'
import type { Monstre, Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { reglages, vue } from './langue-heros-bulle.rendu'

export { reglages, vue }

// Deux profils de test : sans attaque, et avec une attaque de soutien.
PROFILS['test-sans-attaque'] = { ...PROFILS.gobelin, id: 'test-sans-attaque', nom: 'Statue', attaques: [] }
PROFILS['test-soutien'] = { ...PROFILS.gobelin, id: 'test-soutien', nom: 'Guérisseur', attaques: [{ nom: 'Soin', icone: 'heart-plus', type: 'soutien', nombre: 1, bonus: 0, des: 6, plus: 2, magie: true, fois: 2, poids: 1 }] }

export interface Scenario { profil: string; regle: (m: Monstre, p: Partie) => void }
const vise = (attaque: number) => (m: Monstre, p: Partie) => { m.intention = { attaque, cible: p.heros[0].id } }

export const SCENARIOS: Record<string, Scenario> = {
  'sans-attaque': { profil: 'test-sans-attaque', regle: () => {} },
  soutien: { profil: 'test-soutien', regle: vise(0) },
  'gobelin-aucune': { profil: 'gobelin', regle: () => {} },
  'gobelin-premiere': { profil: 'gobelin', regle: vise(0) },
  'gobelin-blesse': { profil: 'gobelin', regle: (m) => { m.pv = 3 } },
  'gobelin-zero': { profil: 'gobelin', regle: (m) => { m.pv = 0 } },
  'gobelin-etats': { profil: 'gobelin', regle: (m, p) => { m.etats.gene = { jusqua: null }; m.etats.maudit = { jusqua: p.manche + 1, fragile: true }; m.etats.entrave = { jusqua: null, sauvegarde: { carac: 'for', dd: 12, magie: false } } } },
  'archer-premiere': { profil: 'gobelin-archer', regle: vise(0) },
  'dragon-deuxieme': { profil: 'dragon-blanc', regle: vise(1) },
  'liche-pleines': { profil: 'liche', regle: vise(0) },
  'liche-entamees': { profil: 'liche', regle: (m) => { m.volontes = 1 } },
  'liche-epuisees': { profil: 'liche', regle: (m) => { m.volontes = 0 } },
  'liche-etats': { profil: 'liche', regle: (m) => { m.volontes = 2; m.etats.silence = { jusqua: null } } },
  'sans-volontes': { profil: 'vampirien', regle: () => {} },
  'seigneur-momie': { profil: 'seigneur-momie', regle: vise(0) },
  'ame-resistances': { profil: 'ame-en-peine', regle: () => {} },
  troll: { profil: 'troll', regle: vise(0) },
  ogre: { profil: 'ogre', regle: vise(0) },
  'dragon-rouge': { profil: 'dragon-rouge-ancien', regle: vise(0) },
  balor: { profil: 'balor', regle: vise(0) },
  'golem-fer': { profil: 'golem-fer', regle: vise(0) },
  squelette: { profil: 'squelette', regle: vise(0) },
  loup: { profil: 'loup', regle: vise(0) },
}

/** Partie d'un héros face à un monstre, dans un scénario. Retourne aussi l'identifiant du monstre. */
export function partieMonstre(nom: string): { p: Partie; id: string } {
  const s = SCENARIOS[nom]
  const p = nouvellePartie([nouvelleFiche('guerrier', 3)], [s.profil], 3)
  // La partie annonce déjà un coup : sans intention explicite, le scénario n'en a pas.
  p.monstres[0].intention = null
  s.regle(p.monstres[0], p)
  return { p, id: p.monstres[0].id }
}

/** Infobulle `figure|` du monstre d'un scénario. */
export function rendu(nom: string, langue: 'fr' | 'en', genre: 'figure' | 'onglet' = 'figure'): string {
  const { p, id } = partieMonstre(nom)
  return bulle(`${genre}|${id}`, vue(p), reglages(langue))!
}

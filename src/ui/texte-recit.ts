// Les textes d'une histoire en cours ou à choisir : ceux du dictionnaire pour les histoires du jeu, ceux que le joueur a écrits pour une campagne maison.
// Les textes du joueur restent dans sa langue, jamais traduits ; ils sont échappés (ou rendus bruts pour un attribut ou un texte déjà échappé plus loin).
import { combatDeRencontre, nomDuLieu, type CampagneMaison } from '../moteur/campagnes-maison'
import type { Chemin } from '../moteur/campagne'
import { PROFILS } from '../moteur/monstres'
import type { IdCampagne } from '../moteur/recits'
import { rencontreTraduite } from './accueil'
import { esc } from './html'
import { nomMonstre } from './noms'
import { t, type Cle, type Langue } from './textes'

export type RubriqueRecit = 'nom' | 'accroche' | 'ouverture' | 'fin.victoire' | 'fin.defaite' | `lieu.${number}` | `scene.${number}`
/** De quoi lire un texte : l'identifiant de l'histoire, et la copie maison s'il y en a une. */
export interface SourceRecit { id: IdCampagne; maison?: CampagneMaison }

/** Un texte de l'histoire. `brut` : tel quel, sans échapper (pour un attribut, ou un texte qu'on échappera plus loin). Une rubrique vide d'une campagne maison rend `''`, sauf le nom du lieu (« Lieu n »). */
export function texteRecit(c: SourceRecit, rubrique: RubriqueRecit, l: Langue, brut = false): string {
  if (!c.maison) return t(l, `recit.${c.id}.${rubrique}` as Cle)
  const m = c.maison
  const [genre, n] = rubrique.split('.')
  const texte = rubrique === 'nom' ? m.nom : rubrique === 'accroche' ? m.accroche : rubrique === 'ouverture' ? m.ouverture
    : rubrique === 'fin.victoire' ? m.victoire : rubrique === 'fin.defaite' ? m.defaite
      : genre === 'lieu' ? (nomDuLieu(m, Number(n)) ?? t(l, 'campagneMaison.lieu.defaut', { n: Number(n) }))
        : (m.lieux[Number(n) - 1]?.scene ?? '')
  const propre = texte.trim()
  return brut ? propre : esc(propre)
}

/** Nom et texte d'un combat de la campagne : une troupe du jeu se traduit ; un combat maison garde le nom que le joueur lui a donné (sans texte) ; le boss prend le nom de son monstre. Texte vide : rien à écrire. */
export function rencontreAffichee(c: SourceRecit, x: Chemin, niveaux: number[], l: Langue): { nom: string; texte: string } {
  const propre = c.maison ? combatDeRencontre(c.maison, x.rencontre) : undefined
  if (propre === 'boss') return { nom: nomMonstre(PROFILS[c.maison!.boss.monstre], l), texte: '' }
  if (propre) return { nom: propre.nom || t(l, 'campagneMaison.combat.defaut'), texte: '' }
  return rencontreTraduite(x.rencontre, niveaux, l)
}

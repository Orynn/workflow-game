// Le tutoriel : une partie de départ toujours identique, et la liste des leçons. Aucun affichage ici.
// Chaque leçon dit ce qu'elle montre (`data-cle`), ce qu'elle admet, comment elle réussit et ce que « Passer cette étape » joue.
import { CARTES } from './cartes'
import { ciblesPossibles, debout, motifRefusCarte, nouvellePartie } from './combat'
import { nouvelleFiche } from './fiches'
import { choisir } from './ia'
import type { Action, Fiche, Monstre, Partie } from './types'

/** Identifiant de la carte d'attaque de base dans la main (la même valeur que `BASE` de l'affichage). */
export const BASE_TUTORIEL = 'base'

export const MONSTRES_TUTORIEL = ['gobelin', 'gobelin']
/** Graine choisie par `tests/tutoriel.test.ts` : le parcours attendu gagne, et aucun héros ne tombe. */
export const GRAINE_TUTORIEL = 24
const GUERRIER = 'guerrier'
const MAGICIEN = 'magicien'

/** Les deux héros d'exemple : jamais ceux du joueur. */
export const fichesTutoriel = (): Fiche[] => [nouvelleFiche('guerrier'), nouvelleFiche('magicien')]

/** La partie du tutoriel, sans couvert ni zone : le même départ à chaque fois. */
export const partieTutoriel = (): Partie => nouvellePartie(fichesTutoriel(), MONSTRES_TUTORIEL, GRAINE_TUTORIEL, {})

/** Ce que l'on sait d'un bouton ou d'un raccourci : son `data-a`, et ses `data-id` et `data-uid`. */
export interface Commande { nom: string; id?: string; uid?: string }

/** Ce qui est affiché en ce moment, et que la partie seule ne dit pas. */
export interface EtatTuto { partie: Partie; actif: string; choisie: string | null; effort: string[] }

export interface Lecon {
  id: string
  /** Pas d'action à jouer : la leçon avance avec « Suivant ». */
  lire: boolean
  /** Dernière leçon : rien n'est montré sans demande d'indice. */
  libre?: boolean
  /** Les étapes que la leçon peut montrer (le suffixe de son texte) ; `''` : un seul texte. `heros` et `reaction` valent pour toutes. */
  etapes: string[]
  /** Où en est le joueur dans la leçon (suffixe du texte) et l'élément à entourer (`data-cle`). */
  montre(e: EtatTuto): { etape: string; cle: string }
  /** Cette commande est-elle permise ? */
  admet(c: Commande, e: EtatTuto): boolean
  /** L'action jouée réussit la leçon. */
  reussie(a: Action, avant: Partie, apres: Partie): boolean
  /** L'action que « Passer cette étape » joue à la place du joueur ; `null` pour une leçon à lire. */
  passer(e: EtatTuto): Action | null
}

const heros = (p: Partie, id: string) => p.heros.find((h) => h.id === id)!
/** Le monstre de devant : le premier debout à l'avant, sinon le premier debout. */
export const devant = (p: Partie): Monstre => p.monstres.find((m) => debout(m) && m.rang === 'avant') ?? p.monstres.find(debout)!

/** Commandes qui ne changent rien au combat : toujours permises. */
const LIBRES = new Set(['fermer', 'regles', 'srd', 'srd-lire', 'srd-nom', 'srd-retour', 'srd-langue', 'srd-tout', 'journal', 'raccourcis', 'raccourcis-actifs', 'touche-changer', 'touches-origine', 'vitesse', 'passer', 'quitter', 'abandonner', 'langue'])
export const estLibre = (c: Commande) => LIBRES.has(c.nom) || c.nom.startsWith('tuto-')

/** Le sort que la leçon 6 fait lancer : une carte d'attaque du magicien qui dépense un emplacement. */
export function sortDuTutoriel(p: Partie) {
  const h = heros(p, MAGICIEN)
  return h.main.find((c) => {
    const carte = CARTES[c.carte]
    return carte.emplacement > 0 && carte.type === 'action' && carte.cible === 'ennemi' && !motifRefusCarte(p, h, carte) && ciblesPossibles(p, h, carte).length > 0
  })
}

/** La carte à sacrifier à la leçon 9 : une carte qui n'est pas une réaction, sinon la première. */
export function cartePourEffort(p: Partie, id: string): string | undefined {
  const main = heros(p, id).main
  return (main.find((c) => CARTES[c.carte].type !== 'reaction') ?? main[0])?.uid
}

/** Une attaque qui vise un monstre : `base` (la carte de base) ou une carte du héros. */
const attaque = (a: Action, id: string): a is Extract<Action, { type: 'carte' | 'base' }> => (a.type === 'base' || a.type === 'carte') && a.heros === id && !!a.cible

const ongletDe = (id: string) => ({ etape: 'heros', cle: `onglet-${id}` })
const sinon = (e: EtatTuto, id: string, suite: () => { etape: string; cle: string }) => (e.actif !== id ? ongletDe(id) : suite())

function lire(id: string, cle: (e: EtatTuto) => string): Lecon {
  return { id, lire: true, etapes: [''], montre: (e) => ({ etape: '', cle: cle(e) }), admet: () => false, reussie: () => false, passer: () => null }
}

export const LECONS: Lecon[] = [
  lire('plateau', () => 'plateau'),
  lire('annonces', (e) => `fig-${devant(e.partie).id}`),
  {
    id: 'carte',
    lire: false,
    etapes: ['carte', 'cible'],
    montre: (e) => sinon(e, GUERRIER, () => (e.choisie === BASE_TUTORIEL ? { etape: 'cible', cle: `fig-${devant(e.partie).id}` } : { etape: 'carte', cle: `carte-${BASE_TUTORIEL}` })),
    admet: (c, e) => (c.nom === 'actif' && c.id === GUERRIER) || (c.nom === 'carte' && c.uid === BASE_TUTORIEL && e.actif === GUERRIER)
      || (c.nom === 'figure' && e.choisie === BASE_TUTORIEL && !!e.partie.monstres.find((m) => m.id === c.id && debout(m))),
    reussie: (a) => attaque(a, GUERRIER),
    passer: (e) => ({ type: 'base', heros: GUERRIER, cible: devant(e.partie).id }),
  },
  lire('destin', () => 'destin-heros'),
  lire('jetons', () => 'jetons'),
  {
    id: 'sort',
    lire: false,
    etapes: ['carte', 'cible'],
    montre: (e) => sinon(e, MAGICIEN, () => {
      const sort = sortDuTutoriel(e.partie)
      return sort && e.choisie === sort.uid ? { etape: 'cible', cle: `fig-${devant(e.partie).id}` } : { etape: 'carte', cle: `carte-${sort?.uid}` }
    }),
    admet: (c, e) => {
      const sort = sortDuTutoriel(e.partie)
      return (c.nom === 'actif' && c.id === MAGICIEN) || (c.nom === 'carte' && !!sort && c.uid === sort.uid && e.actif === MAGICIEN) || c.nom === 'niveau-sort'
        || (c.nom === 'figure' && !!sort && e.choisie === sort.uid && !!e.partie.monstres.find((m) => m.id === c.id && debout(m)))
    },
    reussie: (a, avant) => a.type === 'carte' && a.heros === MAGICIEN && CARTES[heros(avant, MAGICIEN).main.find((c) => c.uid === a.uid)?.carte ?? '']?.emplacement > 0,
    passer: (e) => {
      const sort = sortDuTutoriel(e.partie)
      return sort ? { type: 'carte', heros: MAGICIEN, uid: sort.uid, cible: devant(e.partie).id } : null
    },
  },
  {
    id: 'rang',
    lire: false,
    etapes: ['rang'],
    montre: (e) => sinon(e, MAGICIEN, () => ({ etape: 'rang', cle: 'rang' })),
    admet: (c) => (c.nom === 'actif' && c.id === MAGICIEN) || c.nom === 'rang',
    reussie: (a) => a.type === 'rang' && a.heros === MAGICIEN,
    passer: () => ({ type: 'rang', heros: MAGICIEN }),
  },
  {
    id: 'fin',
    lire: false,
    etapes: [''],
    montre: () => ({ etape: '', cle: 'fin' }),
    admet: (c) => c.nom === 'tour' || c.nom === 'fin' || c.nom === 'fin-confirmee',
    // La manche est finie quand les monstres ont agi et que la suivante a commencé ; un coup qui attend une réaction n'est pas fini.
    reussie: (_, avant, apres) => apres.manche > avant.manche && apres.phase === 'heros',
    passer: () => ({ type: 'fin' }),
  },
  {
    id: 'effort',
    lire: false,
    etapes: ['carte', 'effort', 'cible'],
    montre: (e) => sinon(e, GUERRIER, () => {
      if (e.choisie !== BASE_TUTORIEL) return { etape: 'carte', cle: `carte-${BASE_TUTORIEL}` }
      return e.effort.length ? { etape: 'cible', cle: `fig-${devant(e.partie).id}` } : { etape: 'effort', cle: `effort-${cartePourEffort(e.partie, GUERRIER)}` }
    }),
    admet: (c, e) => (c.nom === 'actif' && c.id === GUERRIER) || (c.nom === 'carte' && c.uid === BASE_TUTORIEL && e.actif === GUERRIER) || (c.nom === 'effort' && e.choisie === BASE_TUTORIEL)
      || (c.nom === 'figure' && e.choisie === BASE_TUTORIEL && e.effort.length > 0 && !!e.partie.monstres.find((m) => m.id === c.id && debout(m))),
    reussie: (a) => attaque(a, GUERRIER) && (a.effort?.length ?? 0) > 0,
    passer: (e) => ({ type: 'base', heros: GUERRIER, cible: devant(e.partie).id, effort: [cartePourEffort(e.partie, GUERRIER)!] }),
  },
  {
    id: 'finir',
    lire: false,
    libre: true,
    etapes: [''],
    montre: (e) => ({ etape: '', cle: e.partie.phase === 'heros' ? cleDeAction(choisir(e.partie), e) : '' }),
    // Tout est permis, sauf ce qui sortirait du tutoriel ou changerait les réglages du joueur (réactions automatiques).
    admet: (c) => c.nom !== 'rejouer' && c.nom !== 'auto',
    reussie: (_, __, apres) => apres.phase === 'victoire',
    passer: (e) => choisir(e.partie),
  },
]

/** L'élément à entourer pour jouer cette action : la carte, puis sa cible, ou « Jouer » si elle n'en a pas. */
export function cleDeAction(a: Action, e: EtatTuto): string {
  if (a.type === 'base' || a.type === 'carte') {
    const uid = a.type === 'base' ? BASE_TUTORIEL : a.uid
    if (e.actif !== a.heros) return `onglet-${a.heros}`
    if (e.choisie !== uid) return `carte-${uid}`
    return a.cible ? `fig-${a.cible}` : 'jouer'
  }
  if (a.type === 'reagir') return `reagir-${a.uid}`
  if (a.type === 'laisser') return 'laisser'
  if (a.type === 'rang') return 'rang'
  if (a.type === 'esquive') return 'esquive'
  return 'fin'
}

/** L'action de « Passer cette étape » : un coup en attente se laisse passer, quelle que soit la leçon. */
export function actionPourPasser(lecon: Lecon, e: EtatTuto): Action | null {
  if (e.partie.phase === 'reaction') return { type: 'laisser' }
  return lecon.passer(e)
}

/** Une commande est-elle permise pendant cette leçon ? Un coup en attente laisse toujours choisir la réaction. */
export function admise(lecon: Lecon, c: Commande, e: EtatTuto): boolean {
  if (estLibre(c)) return true
  if (e.partie.phase === 'reaction') return c.nom === 'reagir' || c.nom === 'laisser'
  return lecon.admet(c, e)
}

/** Ce que la leçon montre : un coup en attente passe avant, quelle que soit la leçon. */
export function montre(lecon: Lecon, e: EtatTuto): { etape: string; cle: string } {
  const x = e.partie.phase === 'reaction' ? e.partie.attente?.options[0] : null
  if (x) return { etape: 'reaction', cle: `reagir-${x.uid}` }
  return lecon.montre(e)
}

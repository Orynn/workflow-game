// Le menu d'accueil : le premier écran, les entrées rangées en trois groupes (jouer, créer, consulter et régler). Chaque entrée ouvre un écran (ou reprend la campagne, ou lance le tutoriel).
// La liste est calculée par `entrees`, une fonction pure ; le branchement sur la page est dans `main.ts`.
import { GROUPE_MAX, INFOS } from '../moteur/fiches'
import { REGLES } from '../moteur/campagne'
import { choixLangue, groupePret, pied, vueCombatLibre, vueHeros, vueLectures, vueOptions, type EtatFichier } from './accueil'
import { vueCampagnes } from './campagne-carte'
import { vueMonstres } from './monstres-maison'
import { vueCartes } from './cartes-maison'
import { nouveauCreateur, vueCreateur, type EtatCreateur } from './createur'
import { esc, icone, visage } from './html'
import { nomHeros } from './noms'
import type { Reglages } from './stockage'
import { t, type Cle } from './textes'

/** Les écrans hors combat, hors campagne en cours et tutoriel : un seul à la fois, en mémoire seulement. */
export type Ecran = 'menu' | 'campagnes' | 'libre' | 'heros' | 'monstres' | 'cartes' | 'lectures' | 'options' | 'createur'

export type IdEntree = 'continuer' | 'campagnes' | 'libre' | 'tutoriel' | 'heros' | 'monstres' | 'cartes' | 'lectures' | 'options'

export interface Entree {
  id: IdEntree
  titre: string
  /** La ligne d'explication sous le titre. */
  texte: string
  /** L'entrée mise en avant : la campagne en cours, ou le tutoriel pour un nouveau joueur. */
  vedette: boolean
  /** Valeur de `data-a` du bouton. */
  action: 'campagne-ouvrir' | 'tuto-lancer' | 'aller'
  /** L'écran ouvert, quand l'action est `aller`. */
  ecran?: Exclude<Ecran, 'menu' | 'createur'>
}

/** Les groupes du menu, dans l'ordre où on les voit. L'entrée mise en avant sort de son groupe et passe au-dessus. */
export const GROUPES_MENU = {
  jouer: ['continuer', 'campagnes', 'libre', 'tutoriel'],
  creer: ['heros', 'monstres', 'cartes'],
  regler: ['lectures', 'options'],
} as const satisfies Record<string, readonly IdEntree[]>

/** Les entrées du menu, dans l'ordre où on les voit. « Continuer » n'existe que pendant une campagne ; l'entrée mise en avant passe en premier. */
export function entrees(r: Reglages): Entree[] {
  const l = r.langue
  const c = r.campagne
  const neuf = r.tutoriel.propose && !c
  const liste: Entree[] = []
  if (c) {
    const nom = t(l, (c.id === 'libre' ? 'recit.libre.nom' : `recit.${c.id}.nom`) as Cle)
    liste.push({ id: 'continuer', titre: t(l, 'menu.continuer'), texte: t(l, 'menu.continuer.texte', { nom, n: c.etape, total: REGLES.etapes }), vedette: true, action: 'campagne-ouvrir' })
  }
  const aller = (id: Exclude<Ecran, 'menu' | 'createur'>, cle: Cle, texte: Cle): Entree => ({ id, titre: t(l, cle), texte: t(l, texte), vedette: false, action: 'aller', ecran: id })
  liste.push(aller('campagnes', 'menu.campagnes', 'menu.campagnes.texte'), aller('libre', 'menu.libre', 'menu.libre.texte'))
  liste.push({ id: 'tutoriel', titre: t(l, 'menu.tutoriel'), texte: t(l, neuf ? 'menu.tutoriel.neuf' : 'menu.tutoriel.texte'), vedette: neuf, action: 'tuto-lancer' })
  liste.push(aller('heros', 'menu.heros', 'menu.heros.texte'), aller('monstres', 'menu.monstres', 'menu.monstres.texte'), aller('cartes', 'menu.cartes', 'menu.cartes.texte'),aller('lectures', 'menu.lectures', 'menu.lectures.texte'), aller('options', 'menu.options', 'menu.options.texte'))
  // Un nouveau joueur trouve le tutoriel tout de suite.
  return neuf ? [liste.find((e) => e.id === 'tutoriel')!, ...liste.filter((e) => e.id !== 'tutoriel')] : liste
}

/** Où l'on arrive quand une partie se termine : un combat libre revient à « Combat libre » ; la campagne quittée, le tutoriel fini ou quitté reviennent au menu. */
export const RETOURS = { combatLibre: 'libre', campagne: 'menu', tutoriel: 'menu' } as const satisfies Record<string, Ecran>

/** Le `data-cle` du bouton d'une entrée : le focus y revient quand on rentre au menu. */
export const cleEntree = (id: IdEntree) => `menu-${id}`

/** L'entrée d'où l'on vient quand on est sur cet écran. */
export const entreeDe = (ecran: Ecran | 'campagne' | 'tutoriel'): IdEntree | null => (ecran === 'menu' ? null : ecran === 'campagne' ? 'continuer' : ecran === 'createur' ? 'heros' : ecran)

/** `data-cle` du premier élément utile d'un écran : c'est là que va le focus à l'ouverture. */
export function cleDepart(ecran: Ecran, r: Reglages): string {
  const prets = groupePret(r).length
  // Le groupe est en tête de « Combat libre » et de « Campagne » : sa première carte libre, ou le chemin vers « Mes héros ».
  const groupe = () => {
    if (!prets) return 'aller-heros'
    const f = r.fiches.find((x) => r.groupe.includes(x.id) || r.groupe.length < GROUPE_MAX)
    return f ? `groupe-${f.id}` : 'aller-heros'
  }
  switch (ecran) {
    case 'menu': return cleEntree(entrees(r)[0].id)
    case 'campagnes': return r.campagne ? 'campagne-ouvrir' : groupe()
    case 'libre': return groupe()
    case 'heros': return 'importer'
    case 'monstres': return 'monstre-creer'
    case 'cartes': return 'carte-creer'
    case 'lectures': return 'regles'
    case 'options': return `langue-${r.langue}`
    case 'createur': return 'cr-etape-0'
  }
}

/** La silhouette de chaque entrée, dans la fenêtre de sa carte. */
const ICONES_ENTREE: Record<IdEntree, string> = { continuer: 'dragon-head', campagnes: 'mountain-climbing', libre: 'crossed-swords', tutoriel: 'sword-brandish', heros: 'visored-helm', monstres: 'troll', cartes: 'card-draw', lectures: 'spell-book', options: 'musical-notes' }

/** « Autour de la table » : les héros du groupe, en cartes. Rien sans héros prêt. */
function autourDeLaTable(r: Reglages): string {
  const l = r.langue
  const groupe = r.campagne ? r.campagne.heros : groupePret(r)
  if (!groupe.length) return ''
  return `<section class="table" aria-labelledby="menu-table"><h2 id="menu-table">${t(l, 'menu.table')}</h2><ul>${groupe.map((f) => `<li class="convive"><span class="vignette">${visage('heros', f.id, INFOS[f.classe].icone)}</span><strong>${esc(nomHeros(f, l))}</strong><span>${t(l, 'groupe.chiffres', { pv: f.pv, pvMax: f.pvMax, ca: f.ca })}</span></li>`).join('')}</ul></section>`
}

/** Le menu : le titre du jeu, la langue, l'entrée mise en avant, puis les groupes. */
export function vueMenu(r: Reglages): string {
  const l = r.langue
  const ligne = (e: Entree) => `<li><button class="${e.vedette ? 'entree principal' : 'entree'}" data-a="${e.action}"${e.ecran ? ` data-id="${e.ecran}"` : ''} data-cle="${cleEntree(e.id)}"><span class="vignette" aria-hidden="true">${icone(ICONES_ENTREE[e.id])}</span><strong>${esc(e.titre)}</strong><span>${esc(e.texte)}</span></button></li>`
  const toutes = entrees(r)
  const vedette = toutes.filter((e) => e.vedette)
  const groupe = (id: keyof typeof GROUPES_MENU) => {
    const ids: readonly IdEntree[] = GROUPES_MENU[id]
    return `<section class="groupe-${id}" aria-labelledby="menu-groupe-${id}"><h2 id="menu-groupe-${id}">${t(l, `menu.groupe.${id}`)}</h2><ul>${toutes.filter((e) => !e.vedette && ids.includes(e.id)).map(ligne).join('')}</ul></section>`
  }
  return `<main class="accueil menu" lang="${l}">
  <header class="titre">
    ${choixLangue(l)}
    <h1>${t(l, 'accueil.titre')}</h1>
    <p>${t(l, 'accueil.consigne')}</p>
  </header>
  ${autourDeLaTable(r)}
  <nav class="entrees" aria-label="${t(l, 'menu.aria')}">${vedette.length ? `<ul class="vedette">${vedette.map(ligne).join('')}</ul>` : ''}${(Object.keys(GROUPES_MENU) as (keyof typeof GROUPES_MENU)[]).map(groupe).join('')}</nav>
  ${pied(l)}
  </main>`
}

/** L'écran hors combat à montrer. */
export function vueEcran(ecran: Ecran, r: Reglages, fichier?: EtatFichier, createur: EtatCreateur = nouveauCreateur()): string {
  switch (ecran) {
    case 'menu': return vueMenu(r)
    case 'campagnes': return vueCampagnes(r)
    case 'libre': return vueCombatLibre(r)
    case 'heros': return vueHeros(r)
    case 'monstres': return vueMonstres(r)
    case 'cartes': return vueCartes(r)
    case 'lectures': return vueLectures(r)
    case 'options': return vueOptions(r, fichier)
    case 'createur': return vueCreateur(createur, r.langue)
  }
}

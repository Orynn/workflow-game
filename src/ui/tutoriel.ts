// Le tutoriel à l'écran : la consigne de la bulle, la proposition de l'accueil et l'écran de fin.
// La partie, les leçons et leurs conditions sont dans `src/moteur/tutoriel.ts` ; le branchement sur la page est dans `main.ts`.
import { baseDe, CARTES } from '../moteur/cartes'
import { BASE_TUTORIEL as BASE, LECONS, montre, sortDuTutoriel, type EtatTuto } from '../moteur/tutoriel'
import { chiffreDe, toucheAffichee } from './clavier'
import { esc } from './html'

import { nomCarte, nomCombattant } from './noms'
import { t, type Cle, type Langue } from './textes'

/** Clé du texte d'une leçon à une étape ; `heros` et `reaction` sont communs à toutes les leçons. */
export const cleTexte = (id: string, etape: string) => (etape === 'heros' || etape === 'reaction' ? `tutoriel.${etape}` : etape ? `tutoriel.${id}.${etape}` : `tutoriel.${id}`) as Cle

/** Ce que la bulle dit, et l'élément à entourer. */
export interface Consigne {
  n: number
  total: number
  lire: boolean
  /** Dernière leçon : l'élément n'est entouré qu'à la demande d'un indice. */
  libre: boolean
  /** Texte en HTML (les noms sont échappés). */
  texte: string
  /** `data-cle` de l'élément à entourer, ou vide. */
  cle: string
  etape: string
}

/** La touche à nommer pour atteindre cet élément au clavier. */
export function toucheDe(cle: string, e: EtatTuto, l: Langue): string {
  const tab = t(l, 'tutoriel.touche.tab')
  if (cle.startsWith('fig-')) return t(l, 'tutoriel.touche.cible')
  if (cle.startsWith('onglet-')) return toucheAffichee('heros', l)
  if (cle.startsWith('carte-')) {
    const h = e.partie.heros.find((x) => x.id === e.actif)!
    const n = [BASE, ...h.main.map((c) => c.uid)].indexOf(cle.slice('carte-'.length)) + 1
    return chiffreDe(n) || tab
  }
  if (cle.startsWith('reagir-')) return chiffreDe((e.partie.attente?.options.findIndex((o) => `reagir-${o.uid}` === cle) ?? -1) + 1) || tab
  return ({ rang: toucheAffichee('mouvement', l), fin: toucheAffichee('fin', l), esquive: toucheAffichee('esquiver', l), laisser: toucheAffichee('laisser', l), jouer: t(l, 'tutoriel.touche.tab') } as Record<string, string>)[cle] ?? tab
}

/** La consigne de la leçon `etape` (numérotée depuis 0) pour l'état affiché. `clavier` : la dernière action vient du clavier. */
export function consigne(etape: number, e: EtatTuto, l: Langue, opts: { clavier?: boolean; indice?: boolean } = {}): Consigne {
  const lecon = LECONS[etape]
  // La dernière leçon ne montre rien sans demande d'indice : on évite de chercher le meilleur coup pour rien.
  const { etape: sous, cle } = lecon.libre && !opts.indice && e.partie.phase !== 'reaction' ? { etape: '', cle: '' } : montre(lecon, e)
  const guerrier = e.partie.heros.find((h) => h.id === 'guerrier')
  const sort = sortDuTutoriel(e.partie)
  const carte = lecon.id === 'sort' ? (sort ? CARTES[sort.carte] : undefined) : guerrier ? baseDe(guerrier) : undefined
  const heros = e.partie.heros.find((h) => `onglet-${h.id}` === cle)
  let texte = t(l, cleTexte(lecon.id, sous), { carte: carte ? esc(nomCarte(carte, l)) : '', nom: heros ? esc(nomCombattant(heros, l)) : '' })
  const libre = !!lecon.libre
  if (libre && opts.indice) texte += ` ${t(l, 'tutoriel.indice.texte')}`
  const visible = libre && !opts.indice ? '' : cle
  if (opts.clavier && !lecon.lire && visible) texte += t(l, 'tutoriel.touche', { touche: toucheDe(visible, e, l) })
  return { n: etape + 1, total: LECONS.length, lire: lecon.lire, libre, texte, cle: visible, etape: sous }
}

/** Les boutons de la bulle : « Suivant » pour une leçon à lire, « Passer cette étape » sinon, « Un indice » à la dernière, et toujours « Quitter ». */
export function boutonsBulle(c: Consigne, l: Langue): string {
  return `${c.lire ? `<button class="principal" data-a="tuto-suivant" data-cle="tuto-suivant">${t(l, 'tutoriel.suivant')}</button>` : `<button class="secondaire" data-a="tuto-passer" data-cle="tuto-passer">${t(l, 'tutoriel.passer')}</button>`}`
    + `${c.libre ? `<button class="secondaire" data-a="tuto-indice" data-cle="tuto-indice">${t(l, 'tutoriel.indice')}</button>` : ''}`
    + `<button class="lien" data-a="tuto-quitter" data-cle="tuto-quitter">${t(l, 'tutoriel.quitter')}</button>`
}

export const teteBulle = (c: Consigne, l: Langue) => `<strong>${t(l, 'tutoriel.nom')}</strong><span>${t(l, 'tutoriel.etape', { n: c.n, total: c.total })}</span>`

/** La proposition du haut de l'accueil, tant que le joueur n'a ni joué ni refusé. */
export const vuePropose = (l: Langue) => `<section class="tuto-propose" aria-labelledby="t-tuto">
    <div><h2 id="t-tuto">${t(l, 'tutoriel.propose.titre')}</h2><p>${t(l, 'tutoriel.propose.texte')}</p></div>
    <div class="actions"><button class="principal" data-a="tuto-lancer" data-cle="tuto-lancer">${t(l, 'tutoriel.propose.oui')}</button><button class="secondaire" data-a="tuto-refuser" data-cle="tuto-refuser">${t(l, 'tutoriel.propose.non')}</button></div>
  </section>`

/** Le bouton discret, une fois la proposition passée. */
export const boutonTutoriel = (l: Langue, classe = 'secondaire') => `<button class="${classe}" data-a="tuto-lancer" data-cle="tutoriel">${t(l, 'tutoriel.bouton')}</button>`

/** L'écran de fin : ce qu'il reste à découvrir, avec un bouton vers chaque sujet, puis le premier vrai combat. */
export function vueFinTutoriel(l: Langue): string {
  const ligne = (texte: Cle, ...boutons: [string, Cle, string][]) =>
    `<li><p>${t(l, texte)}</p><div class="actions">${boutons.map(([a, nom, id]) => `<button class="secondaire" data-a="${a}" data-id="${id}" data-cle="tuto-${id}">${t(l, nom)}</button>`).join('')}</div></li>`
  return `<main class="accueil tuto-fin" lang="${l}">
    <header class="titre"><h1 id="titre-tuto-fin" tabindex="-1">${t(l, 'tutoriel.fin.titre')}</h1><p>${t(l, 'tutoriel.fin.intro')}</p></header>
    <ul class="decouvrir">
      ${ligne('tutoriel.fin.combos', ['regles', 'tutoriel.fin.combos.bouton', 'combos'])}
      ${ligne('tutoriel.fin.campagne', ['tuto-vers', 'tutoriel.fin.campagne.bouton', 'campagne'])}
      ${ligne('tutoriel.fin.perso', ['tuto-vers', 'tutoriel.fin.perso.creer', 'creer'], ['tuto-vers', 'tutoriel.fin.perso.importer', 'importer'])}
      ${ligne('tutoriel.fin.meneur', ['tuto-vers', 'tutoriel.fin.meneur.bouton', 'meneur'])}
    </ul>
    <div class="actions"><button class="principal" data-a="tuto-lancer-combat" data-cle="tuto-lancer-combat">${t(l, 'tutoriel.fin.lancer')}</button><button class="secondaire" data-a="tuto-accueil" data-cle="tuto-accueil">${t(l, 'tutoriel.fin.accueil')}</button></div>
  </main>`
}

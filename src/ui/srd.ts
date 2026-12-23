// Consultation du SRD 5.2.1, en français et en anglais : recherche, liste et lecture, dans le dialogue pour rester ouverte à tout moment du combat.
import textes from '../donnees/srd-texte.json'
import textesAnglais from '../donnees/srd-texte-en.json'
import { CARTES } from '../moteur/cartes'
import { decrireLame, decrireObjet, OBJETS } from '../moteur/objets'
import { LAMES } from '../moteur/armes'
import { MONSTRES } from '../moteur/monstres'
import { carteDuSort, destinee } from '../moteur/sorts'
import { ATTRIBUTION, ATTRIBUTION_EN, esc } from './html'
import type { Langue } from './textes'

export interface Article {
  id: string
  /** Rayon du SRD : « Sorts », « Monstres », etc. */
  partie: string
  nom: string
  /** Précision dans la liste : niveau d'un sort, puissance d'un monstre, prix d'un objet. */
  sous?: string
  /** Chapitre ou famille d'où vient l'article. */
  groupe?: string
  /** Une ligne par paragraphe ; « ## » et « ### » pour les titres, « - » pour une puce, « | » pour une rangée de tableau, « ^colonne|largeur|titre » pour un titre au-dessus de plusieurs colonnes, « > » pour un encadré, ** et * pour le gras et l'italique. */
  texte: string
  /** Noms anglais, pour les sorts, monstres et objets magiques : ils font le lien avec le jeu. */
  srd?: string[]
}
export type { Langue }
export const ARTICLES = textes as Article[]
/** Les mêmes articles en anglais, sous les mêmes identifiants et dans les mêmes rayons. */
const anglais = new Map((textesAnglais as Omit<Article, 'partie' | 'srd'>[]).map((a) => [a.id, a]))
export const ARTICLES_EN: Article[] = ARTICLES.flatMap((a) => {
  const b = anglais.get(a.id)
  return b ? [{ ...b, partie: a.partie, srd: a.srd }] : []
})
const PAR_LANGUE: Record<Langue, Article[]> = { fr: ARTICLES, en: ARTICLES_EN }
const autre = (l: Langue): Langue => (l === 'fr' ? 'en' : 'fr')
const NOMS_LANGUES: Record<Langue, string> = { fr: 'français', en: 'anglais' }

/** `langue` : celle que le joueur a choisie. `pile` : les articles ouverts l'un depuis l'autre, le dernier est à l'écran. `lecture` : langue des articles ouverts, quand la recherche a trouvé dans l'autre langue. */
export const recherche = { texte: '', partie: '', tout: false, pile: [] as string[], langue: 'fr' as Langue, lecture: null as Langue | null }
export const langueLue = (): Langue => recherche.lecture ?? recherche.langue
const MONTRES = 60
const ORDRE = ['Glossaire', 'Règles', 'Sorts', 'Monstres', 'Objets magiques', 'Équipement', 'Classes', 'Origines', 'Dons']
const PARTIES_EN: Record<string, string> = { Glossaire: 'Glossary', Règles: 'Rules', Sorts: 'Spells', Monstres: 'Monsters', 'Objets magiques': 'Magic Items', Équipement: 'Equipment', Classes: 'Classes', Origines: 'Origins', Dons: 'Feats' }
const nomPartie = (partie: string, l: Langue) => (l === 'en' ? PARTIES_EN[partie] : partie)

const uni = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’‘]/g, '\'').replace(/\u00a0/g, ' ')

interface Index { a: Article; nom: string; noms: string; texte: string }
/** Préparé à la première ouverture : inutile de ralentir le démarrage du jeu. */
const index: Partial<Record<Langue, Index[]>> = {}
const lireIndex = (l: Langue) => (index[l] ??= [...PAR_LANGUE[l]].sort((x, y) => ORDRE.indexOf(x.partie) - ORDRE.indexOf(y.partie))
  .map((a) => ({ a, nom: uni(a.nom), noms: uni([a.nom, a.sous, a.groupe, ...(a.srd ?? [])].join(' ')), texte: uni(a.texte).replace(/^\^\d+\|\d+\||^> /gm, '').replace(/[*|]/g, '') })))

const PAR_ID = { fr: new Map(ARTICLES.map((a) => [a.id, a])), en: new Map(ARTICLES_EN.map((a) => [a.id, a])) }
const parAnglais = new Map(ARTICLES.flatMap((a) => (a.srd ?? []).map((n) => [n, a.id] as const)))
/** Article d'un sort, d'un monstre ou d'un objet, par son nom anglais. */
export const articleDe = (srd: string): string | undefined => parAnglais.get(srd)

/** Les mots cherchés sont dans le nom exact, puis au début du nom, dans le nom, et enfin dans le texte. */
export function chercher(texte: string, partie = '', langue: Langue = 'fr'): Article[] {
  const mots = uni(texte).split(/\s+/).filter(Boolean)
  const phrase = mots.join(' ')
  const rang = (x: Index) => {
    if (!mots.length) return 0
    if (x.nom === phrase) return 0
    if (x.nom.startsWith(phrase)) return 1
    if (mots.every((m) => x.noms.includes(m))) return 2
    if (x.texte.includes(phrase)) return 3
    return mots.every((m) => x.noms.includes(m) || x.texte.includes(m)) ? 4 : -1
  }
  return lireIndex(langue).filter((x) => !partie || x.a.partie === partie).map((x) => ({ a: x.a, r: rang(x) })).filter((x) => x.r >= 0).sort((x, y) => x.r - y.r).map((x) => x.a)
}

/** Cherche dans la langue choisie, puis dans l'autre si rien n'y correspond. */
export function trouver(): { articles: Article[]; langue: Langue } {
  const { texte, partie, langue } = recherche
  const articles = chercher(texte, partie, langue)
  if (articles.length) return { articles, langue }
  const secours = chercher(texte, partie, autre(langue))
  return secours.length ? { articles: secours, langue: autre(langue) } : { articles, langue }
}

/** Dans le SRD, l'italique cite un sort ou un objet magique et le gras un monstre : ces noms deviennent des liens. */
const cites = (l: Langue, parties: string[]) => new Map(PAR_LANGUE[l].filter((a) => parties.includes(a.partie)).map((a) => [uni(a.nom), a.id]))
const ITALIQUE = { fr: cites('fr', ['Objets magiques', 'Sorts']), en: cites('en', ['Objets magiques', 'Sorts']) }
const GRAS = { fr: cites('fr', ['Monstres']), en: cites('en', ['Monstres']) }
const lien = (noms: Map<string, string>, nom: string, ici?: string) => {
  const n = uni(nom)
  const id = noms.get(n) ?? noms.get(n.replace(/(\p{L})[sx](?= |$)/gu, '$1'))
  return id && id !== ici ? `<button type="button" class="renvoi" data-a="srd-lire" data-id="${id}">${esc(nom)}</button>` : esc(nom)
}

const enLigne = (s: string, ici: string | undefined, langue: Langue) => s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((x) =>
  x.startsWith('**') && x.length > 4 ? `<strong>${lien(GRAS[langue], x.slice(2, -2), ici)}</strong>` : /^\*[^*]+\*$/.test(x) ? `<em>${lien(ITALIQUE[langue], x.slice(1, -1), ici)}</em>` : esc(x)).join('')

/** Met en page le texte d'un article. `titre` nomme les tableaux sans titre à eux. */
export function mettreEnPage(texte: string, ici?: string, titre = 'Tableau', langue: Langue = 'fr'): string {
  const l = texte.split('\n')
  const html: string[] = []
  let coiffe: string[] = []
  /** Lignes qui se suivent et commencent par ce signe, à partir de la i-ème. */
  const suite = (i: number, signe: string) => {
    let f = i
    while (l[f]?.startsWith(signe)) f++
    return l.slice(i, f)
  }
  for (let i = 0; i < l.length; i++) {
    const x = l[i]
    if (!x) continue
    if (x.startsWith('> ')) {
      const p = suite(i, '> ')
      html.push(`<aside>${mettreEnPage(p.map((y) => y.slice(2)).join('\n'), ici, titre, langue)}</aside>`)
      i += p.length - 1
    } else if (x.startsWith('### ')) html.push(`<h4>${esc(titre = x.slice(4))}</h4>`)
    else if (x.startsWith('## ')) html.push(`<h3>${esc(titre = x.slice(3))}</h3>`)
    else if (x.startsWith('- ')) {
      const p = suite(i, '- ')
      html.push(`<ul class="puces">${p.map((y) => `<li>${enLigne(y.slice(2), ici, langue)}</li>`).join('')}</ul>`)
      i += p.length - 1
    } else if (x.startsWith('^')) coiffe = x.slice(1).split('|')
    else if (x.startsWith('|')) {
      const r = suite(i, '|').map((y) => y.slice(1, -1).split('|'))
      const [tete, ...corps] = r
      const [avant, large, groupe] = coiffe
      const dessus = groupe ? `<tr>${+avant ? `<td colspan="${avant}"></td>` : ''}<th scope="colgroup" colspan="${large}">${esc(groupe)}</th></tr>` : ''
      coiffe = []
      html.push(`<div class="tableau" role="region" aria-label="${esc(titre)}" tabindex="0"><table>${tete.some(Boolean) ? `<thead>${dessus}<tr>${tete.map((c) => `<th scope="col">${enLigne(c, ici, langue)}</th>`).join('')}</tr></thead>` : ''}<tbody>${corps.map((c) => `<tr>${c.map((y) => `<td>${enLigne(y, ici, langue)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)
      i += r.length - 1
    } else html.push(`<p>${enLigne(x, ici, langue)}</p>`)
  }
  return html.join('')
}

const SORTIES = { combat: 'Jouable, fidèle au SRD.', simplifie: 'Jouable, en version simplifiée.', long: 'Pas de carte : trop long à lancer pendant un combat.', utilitaire: 'Pas de carte : sans usage pendant un combat.' }

/** Ce que le jeu fait d'un sort, d'un monstre ou d'un objet : une ligne chacun. */
export function dansLeJeu(a: Article): string[] {
  const noms = a.srd ?? []
  if (a.partie === 'Sorts') return noms.map((n) => {
    const carte = CARTES[carteDuSort(n) ?? '']
    return `${SORTIES[destinee(n)]}${carte ? ` Carte « ${carte.nom} » : ${carte.texte}` : ''}`
  })
  if (a.partie === 'Monstres') return MONSTRES.filter((m) => noms.includes(m.srd)).map((m) => `« ${m.nom} », ${m.simplifie?.length ? 'en version simplifiée : certaines de ses capacités ne sont pas jouées' : 'fidèle au SRD'}.`)
  if (a.partie !== 'Objets magiques') return []
  return [
    ...Object.entries(LAMES).filter(([, l]) => noms.includes(l.srd)).map(([id, l]) => `« ${l.nom} »${l.simplifie ? ', en version simplifiée' : ''} : ${decrireLame(id, CARTES)}`),
    ...Object.entries(OBJETS).filter(([, o]) => o.genre !== 'parchemin' && o.srd.some((n) => noms.includes(n))).map(([id, o]) => `« ${o.nom} »${o.simplifie ? ', en version simplifiée' : ''} : ${decrireObjet(id)}`),
  ]
}

/** Nombre de résultats, dans un élément qui reste en place : les lecteurs d'écran annoncent son changement. */
export function vueCompte(): string {
  const { articles: { length: n }, langue } = trouver()
  if (!n) return 'Rien ne correspond, ni en français ni en anglais. Essayez un seul mot, ou toutes les parties.'
  const compte = `${n} article${n > 1 ? 's' : ''}`
  return langue === recherche.langue ? compte : `Rien en ${NOMS_LANGUES[recherche.langue]}. ${compte} en ${NOMS_LANGUES[langue]} :`
}

/** Résultats de la recherche en cours. */
export function vueResultats(): string {
  const { articles: l, langue } = trouver()
  const montres = recherche.tout ? l : l.slice(0, MONTRES)
  return `<ul class="articles" lang="${langue}">${montres.map((a) => `<li><button type="button" data-a="srd-lire" data-id="${a.id}" data-langue="${langue}"><strong>${esc(a.nom)}</strong><small>${esc([recherche.partie ? '' : nomPartie(a.partie, langue), a.groupe, a.sous].filter(Boolean).join(', '))}</small></button></li>`).join('')}</ul>
    ${montres.length < l.length ? `<button type="button" class="secondaire" data-a="srd-tout">Montrer les ${l.length - montres.length} autres</button>` : ''}`
}

const source = (l: Langue) => `<p class="source">Texte officiel ${NOMS_LANGUES[l]}, mis en page pour le jeu. ${l === 'en' ? `<span lang="en">${ATTRIBUTION_EN}</span>` : ATTRIBUTION}</p>`

const choixLangue = (l: Langue) => `<div class="langues" role="group" aria-label="Langue du SRD">${(['fr', 'en'] as const).map((x) => `<button type="button" class="secondaire" data-a="srd-langue" data-id="${x}" lang="${x}" aria-pressed="${x === l}">${x === 'fr' ? 'Français' : 'English'}</button>`).join('')}</div>`

/** Un article peut citer plusieurs fois le même sort : le rang distingue ces renvois, pour revenir au bon. */
const numeroter = (html: string) => {
  let n = 0
  return html.replace(/class="renvoi"/g, (x) => `${x} data-rang="${n++}"`)
}

function vueArticle(a: Article, l: Langue): string {
  const jeu = dansLeJeu(a)
  const avant = PAR_ID[l].get(recherche.pile.at(-2) ?? '')
  const traduit = PAR_ID[autre(l)].get(a.id)
  return `<div class="srd"><div class="tete"><button type="button" class="secondaire" data-a="srd-retour">${avant ? `Retour : <span lang="${l}">${esc(avant.nom)}</span>` : 'Retour à la recherche'}</button>${choixLangue(l)}<button type="button" class="secondaire" data-a="fermer">Fermer</button></div>
    <article><h2 id="titre-dialogue" tabindex="-1" lang="${l}">${esc(a.nom)}</h2><p class="fil"><span lang="${l}">${esc([nomPartie(a.partie, l), a.groupe].filter(Boolean).join(', '))}</span>${traduit ? `. En ${NOMS_LANGUES[autre(l)]} : <span lang="${autre(l)}">${esc(traduit.nom)}</span>` : ''}</p>
    ${jeu.length > 3 ? `<details class="jeu"><summary>Dans le jeu : ${jeu.length} versions</summary><ul>${jeu.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : jeu.length ? `<div class="jeu"><strong>Dans le jeu</strong>${jeu.map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
    <div lang="${l}">${numeroter(mettreEnPage(a.texte, a.id, a.nom, l))}</div></article>${source(l)}</div>`
}

/** Contenu du dialogue : l'article ouvert, ou la recherche. */
export function vueSrd(): string {
  const a = PAR_ID[langueLue()].get(recherche.pile.at(-1) ?? '')
  if (a) return vueArticle(a, langueLue())
  const l = recherche.langue
  return `<div class="srd"><div class="tete"><h2 id="titre-dialogue">Consulter le SRD</h2>${choixLangue(l)}<button type="button" class="secondaire" data-a="fermer">Fermer</button></div>
    <div class="filtres"><label>Chercher<input type="search" data-srd="texte" value="${esc(recherche.texte)}" placeholder="${l === 'en' ? 'fireball, prone…' : 'boule de feu, à terre…'}" autocomplete="off" autofocus></label>
      <label>Partie<select data-srd="partie"><option value="">Toutes</option>${ORDRE.map((x) => `<option value="${x}" ${recherche.partie === x ? 'selected' : ''}>${nomPartie(x, l)}</option>`).join('')}</select></label></div>
    <p id="srd-compte" class="compte" role="status">${vueCompte()}</p><div id="srd-resultats">${vueResultats()}</div>${source(l)}</div>`
}

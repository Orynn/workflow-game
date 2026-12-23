// Consultation du SRD 5.2.1 : recherche, liste et lecture, dans le dialogue pour rester ouverte à tout moment du combat.
import textes from '../donnees/srd-texte.json'
import { CARTES } from '../moteur/cartes'
import { decrireLame, decrireObjet, OBJETS } from '../moteur/objets'
import { LAMES } from '../moteur/armes'
import { MONSTRES } from '../moteur/monstres'
import { carteDuSort, destinee } from '../moteur/sorts'
import { ATTRIBUTION, esc } from './html'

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
export const ARTICLES = textes as Article[]

/** `pile` : les articles ouverts l'un depuis l'autre, le dernier est à l'écran. */
export const recherche = { texte: '', partie: '', tout: false, pile: [] as string[] }
const MONTRES = 60
const ORDRE = ['Glossaire', 'Règles', 'Sorts', 'Monstres', 'Objets magiques', 'Équipement', 'Classes', 'Origines', 'Dons']

const uni = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’‘]/g, '\'').replace(/\u00a0/g, ' ')

interface Index { a: Article; nom: string; noms: string; texte: string }
/** Préparé à la première ouverture : inutile de ralentir le démarrage du jeu. */
let index: Index[] | undefined
const lireIndex = () => (index ??= [...ARTICLES].sort((x, y) => ORDRE.indexOf(x.partie) - ORDRE.indexOf(y.partie))
  .map((a) => ({ a, nom: uni(a.nom), noms: uni([a.nom, a.sous, a.groupe, ...(a.srd ?? [])].join(' ')), texte: uni(a.texte).replace(/^\^\d+\|\d+\||^> /gm, '').replace(/[*|]/g, '') })))

const parId = new Map(ARTICLES.map((a) => [a.id, a]))
const parAnglais = new Map(ARTICLES.flatMap((a) => (a.srd ?? []).map((n) => [n, a.id] as const)))
/** Article d'un sort, d'un monstre ou d'un objet, par son nom anglais. */
export const articleDe = (srd: string): string | undefined => parAnglais.get(srd)

/** Les mots cherchés sont dans le nom exact, puis au début du nom, dans le nom, et enfin dans le texte. */
export function chercher(texte: string, partie = ''): Article[] {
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
  return lireIndex().filter((x) => !partie || x.a.partie === partie).map((x) => ({ a: x.a, r: rang(x) })).filter((x) => x.r >= 0).sort((x, y) => x.r - y.r).map((x) => x.a)
}

/** Dans le SRD, l'italique cite un sort ou un objet magique et le gras un monstre : ces noms deviennent des liens. */
const cites = (parties: string[]) => new Map(ARTICLES.filter((a) => parties.includes(a.partie)).map((a) => [uni(a.nom), a.id]))
const ITALIQUE = cites(['Objets magiques', 'Sorts'])
const GRAS = cites(['Monstres'])
const lien = (noms: Map<string, string>, nom: string, ici?: string) => {
  const n = uni(nom)
  const id = noms.get(n) ?? noms.get(n.replace(/(\p{L})[sx](?= |$)/gu, '$1'))
  return id && id !== ici ? `<button type="button" class="renvoi" data-a="srd-lire" data-id="${id}">${esc(nom)}</button>` : esc(nom)
}

const enLigne = (s: string, ici?: string) => s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((x) =>
  x.startsWith('**') && x.length > 4 ? `<strong>${lien(GRAS, x.slice(2, -2), ici)}</strong>` : /^\*[^*]+\*$/.test(x) ? `<em>${lien(ITALIQUE, x.slice(1, -1), ici)}</em>` : esc(x)).join('')

/** Met en page le texte d'un article. `titre` nomme les tableaux sans titre à eux. */
export function mettreEnPage(texte: string, ici?: string, titre = 'Tableau'): string {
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
      html.push(`<aside>${mettreEnPage(p.map((y) => y.slice(2)).join('\n'), ici, titre)}</aside>`)
      i += p.length - 1
    } else if (x.startsWith('### ')) html.push(`<h4>${esc(titre = x.slice(4))}</h4>`)
    else if (x.startsWith('## ')) html.push(`<h3>${esc(titre = x.slice(3))}</h3>`)
    else if (x.startsWith('- ')) {
      const p = suite(i, '- ')
      html.push(`<ul class="puces">${p.map((y) => `<li>${enLigne(y.slice(2), ici)}</li>`).join('')}</ul>`)
      i += p.length - 1
    } else if (x.startsWith('^')) coiffe = x.slice(1).split('|')
    else if (x.startsWith('|')) {
      const r = suite(i, '|').map((y) => y.slice(1, -1).split('|'))
      const [tete, ...corps] = r
      const [avant, large, groupe] = coiffe
      const dessus = groupe ? `<tr>${+avant ? `<td colspan="${avant}"></td>` : ''}<th scope="colgroup" colspan="${large}">${esc(groupe)}</th></tr>` : ''
      coiffe = []
      html.push(`<div class="tableau" role="region" aria-label="${esc(titre)}" tabindex="0"><table>${tete.some(Boolean) ? `<thead>${dessus}<tr>${tete.map((c) => `<th scope="col">${enLigne(c, ici)}</th>`).join('')}</tr></thead>` : ''}<tbody>${corps.map((c) => `<tr>${c.map((y) => `<td>${enLigne(y, ici)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)
      i += r.length - 1
    } else html.push(`<p>${enLigne(x, ici)}</p>`)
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
  const n = chercher(recherche.texte, recherche.partie).length
  return n ? `${n} article${n > 1 ? 's' : ''}` : 'Rien ne correspond. Essayez un seul mot, ou toutes les parties.'
}

/** Résultats de la recherche en cours. */
export function vueResultats(): string {
  const l = chercher(recherche.texte, recherche.partie)
  const montres = recherche.tout ? l : l.slice(0, MONTRES)
  return `<ul class="articles">${montres.map((a) => `<li><button type="button" data-a="srd-lire" data-id="${a.id}"><strong>${esc(a.nom)}</strong><small>${esc([recherche.partie ? '' : a.partie, a.groupe, a.sous].filter(Boolean).join(', '))}</small></button></li>`).join('')}</ul>
    ${montres.length < l.length ? `<button type="button" class="secondaire" data-a="srd-tout">Montrer les ${l.length - montres.length} autres</button>` : ''}`
}

const source = `<p class="source">Texte officiel français, mis en page pour le jeu. ${ATTRIBUTION}</p>`

/** Un article peut citer plusieurs fois le même sort : le rang distingue ces renvois, pour revenir au bon. */
const numeroter = (html: string) => {
  let n = 0
  return html.replace(/class="renvoi"/g, (x) => `${x} data-rang="${n++}"`)
}

function vueArticle(a: Article): string {
  const jeu = dansLeJeu(a)
  const avant = parId.get(recherche.pile.at(-2) ?? '')
  return `<div class="srd"><div class="tete"><button type="button" class="secondaire" data-a="srd-retour">${avant ? `Retour : ${esc(avant.nom)}` : 'Retour à la recherche'}</button><button type="button" class="secondaire" data-a="fermer">Fermer</button></div>
    <article><h2 id="titre-dialogue" tabindex="-1">${esc(a.nom)}</h2><p class="fil">${esc([a.partie, a.groupe].filter(Boolean).join(', '))}${a.srd?.length === 1 ? `. En anglais : <span lang="en">${esc(a.srd[0])}</span>` : ''}</p>
    ${jeu.length > 3 ? `<details class="jeu"><summary>Dans le jeu : ${jeu.length} versions</summary><ul>${jeu.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : jeu.length ? `<div class="jeu"><strong>Dans le jeu</strong>${jeu.map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
    ${numeroter(mettreEnPage(a.texte, a.id, a.nom))}</article>${source}</div>`
}

/** Contenu du dialogue : l'article ouvert, ou la recherche. */
export function vueSrd(): string {
  const a = parId.get(recherche.pile.at(-1) ?? '')
  if (a) return vueArticle(a)
  return `<div class="srd"><div class="tete"><h2 id="titre-dialogue">Consulter le SRD</h2><button type="button" class="secondaire" data-a="fermer">Fermer</button></div>
    <div class="filtres"><label>Chercher<input type="search" data-srd="texte" value="${esc(recherche.texte)}" placeholder="boule de feu, à terre…" autocomplete="off" autofocus></label>
      <label>Partie<select data-srd="partie"><option value="">Toutes</option>${ORDRE.map((x) => `<option ${recherche.partie === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <p id="srd-compte" class="compte" role="status">${vueCompte()}</p><div id="srd-resultats">${vueResultats()}</div>${source}</div>`
}

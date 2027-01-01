// Raccourcis clavier : une fonction pure qui dit quelle commande lancer, et la table qui sert de seule source
// à la liste affichée, aux `aria-keyshortcuts` et aux tests. Le branchement sur la page est dans `main.ts`.
import { esc } from './html'
import { t, type Cle, type Langue } from './textes'

/** Ce qu'on sait d'une touche pressée ; `event.code` pour les chiffres, `event.key` pour le reste. */
export interface Touche {
  key: string
  code: string
  ctrl?: boolean
  alt?: boolean
  meta?: boolean
  shift?: boolean
  repeat?: boolean
}

/** L'état de la page au moment de la touche. */
export interface Contexte {
  /** La case « Raccourcis à une touche » est cochée. */
  actives: boolean
  /** `menu` : le menu d'accueil ; `ecran` : un autre écran hors combat (Combat libre, Mes héros, Règles, Options, fin du tutoriel). */
  ecran: 'menu' | 'ecran' | 'campagne' | 'combat'
  /** Un dialogue est ouvert : il garde ses touches. */
  dialogue: boolean
  /** Le focus est dans un champ de saisie ou une liste. */
  champ: boolean
  /** Une animation du combat est en cours. */
  animation: boolean
  /** Le focus est sur « Passer », sur un autre bouton, ou ailleurs. */
  focus: 'passer' | 'bouton' | 'aucun'
  /** Le focus est dans un groupe de choix où les flèches vont d'un choix à l'autre. */
  groupe: boolean
  phase: 'heros' | 'reaction' | 'fin'
  /** Mode meneur : un monstre attend son choix (`attaque`), ou son attaque est prise et sa cible attendue (`cible`). */
  meneur: 'aucun' | 'attaque' | 'cible'
  /** Une carte est prise. */
  carte: boolean
  /** La carte prise a des cibles à désigner. */
  cibles: boolean
  /** La carte prise se lance à plusieurs niveaux. */
  niveaux: boolean
}

export type Commande =
  | { c: 'carte' | 'option' | 'meneur-attaque' | 'meneur-cible'; n: number }
  | { c: 'carte-fleche' | 'cible-fleche' | 'niveau' | 'groupe' | 'heros'; sens: 1 | -1 }
  | { c: 'rendre' | 'menu' | 'esquiver' | 'mouvement' | 'fouiller' | 'laisser' | 'auto' | 'tour' | 'fin' | 'passer' | 'vitesse' | 'journal' | 'regles' | 'srd' | 'bulle' | 'aide' }

export type IdCommande = Commande['c']

/** Les actions dont le joueur peut changer la touche, avec leur touche d'origine. Chiffres, flèches, Entrée, Échap et Tab ne changent pas. */
export const TOUCHES_ORIGINE = {
  heros: 'h', esquiver: 'e', mouvement: 'm', fouiller: 'f', laisser: 'l', auto: 'o', tour: 't', fin: 'n', passer: ' ',
  vitesse: 'v', journal: 'j', regles: 'r', srd: 's', bulle: 'i', aide: '?',
} satisfies Partial<Record<IdCommande, string>>
export type ActionTouche = keyof typeof TOUCHES_ORIGINE
export const ACTIONS_TOUCHES = Object.keys(TOUCHES_ORIGINE) as ActionTouche[]
/** Les touches changées par le joueur ; une action absente garde sa touche d'origine. */
export type TouchesChoisies = Partial<Record<ActionTouche, string>>

/** Les touches en vigueur. Elles valent pour toute la page : les vues, la liste et le tutoriel les lisent d'ici. */
let touches: Record<ActionTouche, string> = { ...TOUCHES_ORIGINE }
export const reglerTouches = (choisies: TouchesChoisies) => { touches = { ...TOUCHES_ORIGINE, ...choisies } }

const estLettre = (k: string) => k.toLowerCase() !== k.toUpperCase()

/** Cette touche (déjà en minuscule) convient-elle à cette action ? Espace appuie sur les boutons : elle ne sert qu'à « Passer ». Le héros précédent est sur Maj + la touche : il faut une lettre. */
export function convient(action: ActionTouche, k: string): boolean {
  if ([...k].length !== 1 || /[\d\p{C}]/u.test(k)) return false
  if (/\s/.test(k)) return k === ' ' && action === 'passer'
  return action !== 'heros' || estLettre(k)
}

/** Les touches relues d'une sauvegarde : une touche qui ne convient pas est écartée ; si deux actions ont alors la même, tout revient à l'origine. */
export function lireTouches(lu: unknown): TouchesChoisies {
  const x = lu && typeof lu === 'object' ? (lu as Record<string, unknown>) : {}
  const choisies: TouchesChoisies = {}
  for (const a of ACTIONS_TOUCHES) {
    const k = Object.hasOwn(x, a) ? x[a] : undefined
    if (typeof k === 'string' && k === k.toLowerCase() && k !== TOUCHES_ORIGINE[a] && convient(a, k)) choisies[a] = k
  }
  // « Finir le tour » et « Finir la manche » ont changé de touche d'origine : si un ancien choix l'occupe déjà, elles en prennent une libre et les choix du joueur restent.
  for (const a of ['tour', 'fin'] as const) {
    const prises = new Set(Object.values({ ...TOUCHES_ORIGINE, ...choisies, [a]: '' }))
    const choisie = (k: string) => Object.values(choisies).includes(k)
    if (!choisies[a] && choisie(TOUCHES_ORIGINE[a])) choisies[a] = [...'tngkbwxyz'].find((k) => !prises.has(k))
  }
  return new Set(Object.values({ ...TOUCHES_ORIGINE, ...choisies })).size === ACTIONS_TOUCHES.length ? choisies : {}
}

export type Changement =
  /** `echange` : l'action qui avait cette touche, et qui prend l'ancienne. */
  | { ok: true; choisies: TouchesChoisies; echange?: ActionTouche }
  | { ok: false; raison: 'touche' | 'lettre' | 'prise'; par?: ActionTouche }

/** Donne une touche à une action. Si une autre action l'avait, les deux échangent leurs touches : aucune n'en est privée. */
export function changerTouche(choisies: TouchesChoisies, action: ActionTouche, touche: Touche): Changement {
  const k = touche.key.toLowerCase()
  if (touche.ctrl || touche.alt || touche.meta || numeroDe(touche.code) !== null || !convient(action, k)) return { ok: false, raison: action === 'heros' && convient('fin', k) ? 'lettre' : 'touche' }
  const avant = { ...TOUCHES_ORIGINE, ...choisies }
  const autre = ACTIONS_TOUCHES.find((a) => a !== action && avant[a] === k)
  if (autre && !convient(autre, avant[action])) return { ok: false, raison: 'prise', par: autre }
  return { ok: true, choisies: lireTouches({ ...avant, [action]: k, ...(autre && { [autre]: avant[action] }) }), ...(autre && { echange: autre }) }
}

/** Une ligne de la liste des raccourcis. `cmds` vide : la touche marche d'elle-même (Entrée). */
export interface Raccourci {
  /** Touches fixes, telles qu'on les montre en français ; voir `nomTouches` pour l'anglais. Absent : la touche de `cmds[0]`, que le joueur peut changer. */
  touches?: string
  /** Valeurs de `data-a` des boutons qui portent ce raccourci. */
  boutons?: string[]
  cmds: IdCommande[]
  texte: Cle
}

export const RACCOURCIS: Raccourci[] = [
  { touches: '1 … 9, 0', cmds: ['carte', 'option', 'meneur-attaque', 'meneur-cible'], texte: 'clavier.numero' },
  { touches: '← →', cmds: ['carte-fleche', 'cible-fleche', 'groupe'], texte: 'clavier.fleches' },
  { touches: '↑ ↓', cmds: ['niveau'], texte: 'clavier.niveau' },
  { touches: 'Entrée', cmds: [], texte: 'clavier.entree' },
  { touches: 'Échap', cmds: ['rendre', 'menu'], texte: 'clavier.echap' },
  { cmds: ['heros'], texte: 'clavier.heros' },
  { boutons: ['esquive'], cmds: ['esquiver'], texte: 'clavier.esquiver' },
  { boutons: ['rang'], cmds: ['mouvement'], texte: 'clavier.mouvement' },
  { boutons: ['fouiller'], cmds: ['fouiller'], texte: 'clavier.fouiller' },
  { boutons: ['laisser'], cmds: ['laisser'], texte: 'clavier.laisser' },
  { boutons: ['meneur-auto'], cmds: ['auto'], texte: 'clavier.auto' },
  { boutons: ['tour'], cmds: ['tour'], texte: 'clavier.tour' },
  { boutons: ['fin'], cmds: ['fin'], texte: 'clavier.fin' },
  { boutons: ['passer'], cmds: ['passer'], texte: 'clavier.passer' },
  { boutons: ['vitesse'], cmds: ['vitesse'], texte: 'clavier.vitesse' },
  { boutons: ['journal'], cmds: ['journal'], texte: 'clavier.journal' },
  { boutons: ['regles'], cmds: ['regles'], texte: 'clavier.regles' },
  { boutons: ['srd'], cmds: ['srd'], texte: 'clavier.srd' },
  { cmds: ['bulle'], texte: 'clavier.bulle' },
  { boutons: ['raccourcis'], cmds: ['aide'], texte: 'clavier.aide' },
]

const TOUCHES_EN: Record<string, string> = { Entrée: 'Enter', Échap: 'Esc', Espace: 'Space', Maj: 'Shift' }

/** Le nom des touches, comme il est écrit sur un clavier de cette langue. */
export const nomTouches = (noms: string, langue: Langue): string => (langue === 'en' ? noms.replace(/Entrée|Échap|Espace|Maj/g, (x) => TOUCHES_EN[x]) : noms)

/** La touche en vigueur d'une action, telle qu'on la montre. Échappée : elle se place dans du HTML. */
export const toucheAffichee = (action: ActionTouche, langue: Langue): string => (touches[action] === ' ' ? nomTouches('Espace', langue) : esc(touches[action].toUpperCase()))

/** ` aria-keyshortcuts="…"` du bouton `data-a`, ou rien. */
export function ariaRaccourci(bouton: string): string {
  const x = RACCOURCIS.find((r) => r.boutons?.includes(bouton))
  return x ? ` aria-keyshortcuts="${toucheAffichee(x.cmds[0] as ActionTouche, 'en')}"` : ''
}

/** Chiffre à taper pour le n-ième choix (1 à 9, puis 0 pour le dixième) ; vide au-delà. */
export const chiffreDe = (n: number): string => (n >= 1 && n <= 9 ? String(n) : n === 10 ? '0' : '')

/** Petit numéro posé sur une carte ou une option, et `aria-keyshortcuts` du bouton. Vide au-delà du dixième. */
export const reperes = (n: number) => {
  const c = chiffreDe(n)
  return { numero: c ? `<span class="num" aria-hidden="true">${c}</span>` : '', aria: c ? ` aria-keyshortcuts="${c}"` : '' }
}

/** Le chiffre tapé : 1 à 9, 10 pour la touche 0 ; `event.code`, donc sans Maj sur un clavier français. Pavé numérique compris. */
export function numeroDe(code: string): number | null {
  const m = /^(?:Digit|Numpad)(\d)$/.exec(code)
  if (!m) return null
  return m[1] === '0' ? 10 : Number(m[1])
}

/**
 * La commande de cette touche dans ce contexte, ou `null` : la touche garde alors son effet habituel.
 * Tab, Entrée, Échap et les flèches marchent même quand les raccourcis à une touche sont coupés.
 */
export function commandeClavier(touche: Touche, x: Contexte): Commande | null {
  if (touche.ctrl || touche.alt || touche.meta) return null
  if (x.dialogue || x.champ) return null
  const { key } = touche
  const combat = x.ecran === 'combat'
  const fleche = ({ ArrowLeft: [-1, 'h'], ArrowRight: [1, 'h'], ArrowUp: [-1, 'v'], ArrowDown: [1, 'v'] } as Record<string, [1 | -1, 'h' | 'v']>)[key]
  if (fleche) {
    const [sens, axe] = fleche
    if (touche.shift) return null
    if (x.groupe) return { c: 'groupe', sens }
    if (!combat || x.animation || x.phase !== 'heros' || x.meneur !== 'aucun') return null
    if (axe === 'v') return x.niveaux ? { c: 'niveau', sens } : null
    return x.carte && x.cibles ? { c: 'cible-fleche', sens } : { c: 'carte-fleche', sens }
  }
  if (key === 'Escape') {
    // Hors combat, Échap ramène au menu (une fenêtre ouverte s'est déjà fermée : `x.dialogue` coupe plus haut).
    if (!combat) return x.ecran === 'menu' ? null : { c: 'menu' }
    if (x.animation) return null
    return x.meneur === 'cible' || (x.meneur === 'aucun' && x.phase === 'heros' && x.carte) ? { c: 'rendre' } : null
  }
  if (!x.actives || touche.repeat) return null
  const n = touche.shift ? null : numeroDe(touche.code)
  if (n !== null) {
    if (!combat || x.animation) return null
    if (x.phase === 'reaction') return { c: 'option', n }
    if (x.phase !== 'heros') return null
    if (x.meneur === 'cible') return { c: 'meneur-cible', n }
    if (x.meneur === 'attaque') return { c: 'meneur-attaque', n }
    return { c: 'carte', n }
  }
  const k = key.toLowerCase()
  const action = ACTIONS_TOUCHES.find((a) => touches[a] === k)
  if (!action) return null
  switch (action) {
    case 'aide': case 'bulle': case 'regles': case 'srd': return { c: action }
    case 'vitesse': case 'journal': return combat ? { c: action } : null
    // Espace appuie déjà sur le bouton qui a le focus.
    case 'passer': return combat && x.animation && (k !== ' ' || x.focus === 'aucun') ? { c: action } : null
  }
  if (!combat || x.animation) return null
  if (action === 'laisser') return x.phase === 'reaction' ? { c: action } : null
  if (action === 'auto') return x.phase === 'heros' && x.meneur !== 'aucun' ? { c: action } : null
  if (x.phase !== 'heros' || x.meneur !== 'aucun') return null
  return action === 'heros' ? { c: action, sens: touche.shift ? -1 : 1 } : { c: action }
}

/** Le nom d'une action dans la liste et dans les messages. */
export const nomAction = (action: ActionTouche, langue: Langue): string => t(langue, `clavier.nom.${action}`)

/** Les lignes de la liste : une touche que l'on peut changer est un bouton. */
export function listeRaccourcis(langue: Langue): string {
  return RACCOURCIS.map((x) => {
    const action = x.cmds[0] as ActionTouche
    const touche = x.touches ? nomTouches(x.touches, langue) : toucheAffichee(action, langue)
    const dt = x.touches ? `<kbd>${touche}</kbd>` : `<button class="touche" data-a="touche-changer" data-id="${action}" aria-label="${esc(t(langue, 'clavier.changer', { action: nomAction(action, langue) }))} ${touche}"><kbd>${touche}</kbd></button>`
    return `<dt>${dt}</dt><dd>${t(langue, x.texte, { touche })}</dd>`
  }).join('')
}

/** La fenêtre des raccourcis : la case qui les coupe (WCAG 2.1.4), la liste, et de quoi changer les touches. */
export function vueRaccourcis(langue: Langue, actives: boolean): string {
  return `<h2 id="titre-dialogue">${t(langue, 'clavier.titre')}</h2><div lang="${langue}">
<label class="case-raccourcis"><input type="checkbox" data-a="raccourcis-actifs" data-cle="raccourcis-actifs" ${actives ? 'checked' : ''}> ${t(langue, 'clavier.case')}</label>
<p>${t(langue, 'clavier.consigne')}</p>
<p class="etat-touches" role="status"></p>
<dl class="raccourcis">${listeRaccourcis(langue)}</dl></div>
<div class="actions"><button class="secondaire" data-a="touches-origine">${t(langue, 'clavier.origine')}</button><button class="principal" data-a="fermer">${t(langue, 'regles.fermer')}</button></div>`
}

// Raccourcis clavier : une fonction pure qui dit quelle commande lancer, et la table qui sert de seule source
// à la liste affichée, aux `aria-keyshortcuts` et aux tests. Le branchement sur la page est dans `main.ts`.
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
  ecran: 'accueil' | 'campagne' | 'combat'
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
  | { c: 'rendre' | 'esquiver' | 'mouvement' | 'fouiller' | 'laisser' | 'auto' | 'fin' | 'passer' | 'vitesse' | 'journal' | 'regles' | 'srd' | 'bulle' | 'aide' }

export type IdCommande = Commande['c']

/** Une ligne de la liste des raccourcis. `cmds` vide : la touche marche d'elle-même (Entrée). */
export interface Raccourci {
  /** Touches telles qu'on les montre en français ; voir `nomTouches` pour l'anglais. */
  touches: string
  /** Valeur de `aria-keyshortcuts` des boutons concernés. */
  aria?: string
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
  { touches: 'Échap', cmds: ['rendre'], texte: 'clavier.echap' },
  { touches: 'H, Maj+H', cmds: ['heros'], texte: 'clavier.heros' },
  { touches: 'E', aria: 'E', boutons: ['esquive'], cmds: ['esquiver'], texte: 'clavier.esquiver' },
  { touches: 'M', aria: 'M', boutons: ['rang'], cmds: ['mouvement'], texte: 'clavier.mouvement' },
  { touches: 'F', aria: 'F', boutons: ['fouiller'], cmds: ['fouiller'], texte: 'clavier.fouiller' },
  { touches: 'L', aria: 'L', boutons: ['laisser'], cmds: ['laisser'], texte: 'clavier.laisser' },
  { touches: 'O', aria: 'O', boutons: ['meneur-auto'], cmds: ['auto'], texte: 'clavier.auto' },
  { touches: 'T', aria: 'T', boutons: ['fin'], cmds: ['fin'], texte: 'clavier.fin' },
  { touches: 'Espace', aria: 'Space', boutons: ['passer'], cmds: ['passer'], texte: 'clavier.passer' },
  { touches: 'V', aria: 'V', boutons: ['vitesse'], cmds: ['vitesse'], texte: 'clavier.vitesse' },
  { touches: 'J', aria: 'J', boutons: ['journal'], cmds: ['journal'], texte: 'clavier.journal' },
  { touches: 'R', aria: 'R', boutons: ['regles'], cmds: ['regles'], texte: 'clavier.regles' },
  { touches: 'S', aria: 'S', boutons: ['srd'], cmds: ['srd'], texte: 'clavier.srd' },
  { touches: 'I', aria: 'I', cmds: ['bulle'], texte: 'clavier.bulle' },
  { touches: '?', aria: '?', boutons: ['raccourcis'], cmds: ['aide'], texte: 'clavier.aide' },
]

const TOUCHES_EN: Record<string, string> = { Entrée: 'Enter', Échap: 'Esc', Espace: 'Space', Maj: 'Shift' }

/** Le nom des touches, comme il est écrit sur un clavier de cette langue. */
export const nomTouches = (touches: string, langue: Langue): string => (langue === 'en' ? touches.replace(/Entrée|Échap|Espace|Maj/g, (x) => TOUCHES_EN[x]) : touches)

/** ` aria-keyshortcuts="…"` du bouton `data-a`, ou rien. */
export function ariaRaccourci(bouton: string): string {
  const x = RACCOURCIS.find((r) => r.boutons?.includes(bouton))
  return x?.aria ? ` aria-keyshortcuts="${x.aria}"` : ''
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
    if (!combat || x.animation) return null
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
  if (key === ' ') return combat && x.animation && x.focus === 'aucun' ? { c: 'passer' } : null
  if (key === '?') return { c: 'aide' }
  if (key.length !== 1) return null
  const l = key.toLowerCase()
  if (l === 'i') return { c: 'bulle' }
  if (l === 'r') return { c: 'regles' }
  if (l === 's') return { c: 'srd' }
  if (!combat) return null
  if (l === 'v') return { c: 'vitesse' }
  if (l === 'j') return { c: 'journal' }
  if (x.animation) return null
  const jeu = x.phase === 'heros' && x.meneur === 'aucun'
  if (l === 'l') return x.phase === 'reaction' ? { c: 'laisser' } : null
  if (l === 'o') return x.phase === 'heros' && x.meneur !== 'aucun' ? { c: 'auto' } : null
  if (!jeu) return null
  if (l === 'h') return { c: 'heros', sens: touche.shift ? -1 : 1 }
  const simples: Record<string, IdCommande> = { e: 'esquiver', m: 'mouvement', f: 'fouiller', t: 'fin' }
  const c = simples[l]
  return c ? ({ c } as Commande) : null
}

/** La fenêtre des raccourcis : la liste, et la case qui les coupe (WCAG 2.1.4). */
export function vueRaccourcis(langue: Langue, actives: boolean): string {
  return `<h2 id="titre-dialogue">${t(langue, 'clavier.titre')}</h2><div lang="${langue}">
<label class="case-raccourcis"><input type="checkbox" data-a="raccourcis-actifs" data-cle="raccourcis-actifs" ${actives ? 'checked' : ''}> ${t(langue, 'clavier.case')}</label>
<p>${t(langue, 'clavier.consigne')}</p>
<dl class="raccourcis">${RACCOURCIS.map((x) => `<dt><kbd>${nomTouches(x.touches, langue)}</kbd></dt><dd>${t(langue, x.texte)}</dd>`).join('')}</dl></div>
<div class="actions"><button class="principal" data-a="fermer">${t(langue, 'regles.fermer')}</button></div>`
}

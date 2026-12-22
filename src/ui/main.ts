import '@fontsource-variable/grenze-gotisch/index.css'
import '@fontsource/alegreya-sans/latin-400.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './style.css'
import { appliquerReflexes } from '../moteur/reflexes'
import { agir, ciblesDeZone, debout, nouvellePartie, refus, reporter } from '../moteur/combat'
import { normaliser, nouvelleFiche, reposLong } from '../moteur/fiches'
import type { Difficulte } from '../moteur/monstres'
import type { Action, Classe, Evenement, Partie } from '../moteur/types'
import { groupePret, monstresChoisis, vueAccueil, vueFiche } from './accueil'
import { BASE, carteChoisie, vueCombat, type VueCombat } from './combat'
import { esc } from './html'
import { vueRegles } from './regles'
import { charger, sauver } from './stockage'

const racine = document.getElementById('jeu')!
const dialogue = document.getElementById('dialogue') as HTMLDialogElement
const r = charger()

let vue: VueCombat | null = null
/** État final à afficher quand la scène en cours est finie. */
let suite: { partie: Partie; file: Evenement[] } | null = null
let minuteur = 0

function ouvrir(partie: Partie): VueCombat {
  return { partie, actif: (partie.heros.find(debout) ?? partie.heros[0]).id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: r.rapide, auto: r.auto }
}

function afficher() {
  const actif = document.activeElement
  const cle = racine.contains(actif) ? (actif as HTMLElement).dataset.cle : undefined
  const defilement = racine.querySelector('.main')?.scrollLeft ?? 0
  racine.innerHTML = vue ? vueCombat(vue) : vueAccueil(r)
  const main = racine.querySelector('.main')
  if (main) main.scrollLeft = defilement
  if (cle) {
    const cible = racine.querySelector<HTMLElement>(`[data-cle="${CSS.escape(cle)}"]:not(:disabled)`) ?? racine.querySelector<HTMLElement>('.scene button, [data-cle="fin"]')
    cible?.focus({ preventScroll: true })
  }
}

// ---------- Déroulé d'une action ----------

const DUREES: Partial<Record<Evenement['genre'], number>> = { attaque: 1300, sauvegarde: 1200, degats: 650, soin: 750, chute: 850, manche: 500, fin: 700 }

function avancer() {
  clearTimeout(minuteur)
  if (!vue || !suite) return
  const e = suite.file.shift()
  if (!e) {
    const { partie } = suite
    suite = null
    const memeHeros = partie.heros.find((h) => h.id === vue!.actif && debout(h))
    vue = { ...vue, partie, scene: null, actif: memeHeros ? vue.actif : (partie.heros.find(debout) ?? partie.heros[0]).id }
    afficher()
    return
  }
  vue.scene = e
  afficher()
  minuteur = window.setTimeout(avancer, (DUREES[e.genre] ?? 700) / (vue.rapide ? 2.5 : 1))
}

function faire(a: Action) {
  if (!vue || suite) return
  const raison = refus(vue.partie, a)
  if (raison) {
    vue.message = raison
    afficher()
    return
  }
  poursuivre(agir(vue.partie, a))
}

/** Joue les réactions automatiques, enregistre, puis montre ce qui s'est passé. */
function poursuivre(resolue: Partie) {
  if (!vue) return
  const partie = appliquerReflexes(resolue, r.auto)
  suite = { partie, file: partie.journal.slice(vue.partie.journal.length) }
  Object.assign(vue, { choisie: null, effort: [], message: '', examine: null })
  r.partie = partie
  if (partie.phase === 'victoire' || partie.phase === 'defaite') r.fiches = reporter(partie, r.fiches)
  sauver(r)
  avancer()
}

function demarrer(monstres: string[]) {
  const partie = nouvellePartie(groupePret(r), monstres, crypto.getRandomValues(new Int32Array(1))[0])
  r.depart = { fiches: r.fiches, monstres }
  r.partie = partie
  sauver(r)
  vue = ouvrir(partie)
  afficher()
  window.scrollTo(0, 0)
}

function quitter() {
  clearTimeout(minuteur)
  suite = null
  vue = null
  r.partie = null
  sauver(r)
  afficher()
  window.scrollTo(0, 0)
}

// ---------- Dialogues ----------

function montrer(html: string) {
  dialogue.innerHTML = html
  if (!dialogue.open) dialogue.showModal()
  dialogue.scrollTop = 0
}

function vueJournal(p: Partie) {
  return `<h2 id="titre-dialogue">Journal du combat</h2><ol class="journal">${p.journal.map((e) => (e.genre === 'manche' ? `<li class="manche">${esc(e.texte)}</li>` : `<li>${esc(e.texte)}${e.destin ? ` <small>Destin ${e.destin.tirees.join(' et ')}, total ${e.destin.total} contre ${e.destin.contre}.</small>` : ''}</li>`)).join('')}</ol><div class="actions"><button class="principal" data-a="fermer">Fermer</button></div>`
}

const confirmation = `<h2 id="titre-dialogue">Quitter le combat ?</h2><p>Ce combat sera perdu, et les fiches gardent leurs valeurs d’avant le combat.</p><div class="actions"><button class="secondaire" data-a="fermer">Continuer à jouer</button><button class="principal" data-a="quitter">Quitter</button></div>`

// ---------- Commandes ----------

function toucherFigure(id: string) {
  if (!vue) return
  const v = vue
  const carte = carteChoisie(v)
  const cible = racine.querySelector(`.figure[data-id="${id}"]`)?.getAttribute('data-cible') === 'true'
  if (carte && cible) {
    const h = v.actif
    faire(v.choisie === BASE ? { type: 'base', heros: h, cible: id, effort: v.effort } : { type: 'carte', heros: h, uid: v.choisie!, cible: id, effort: v.effort })
    return
  }
  if (v.partie.heros.some((h) => h.id === id)) Object.assign(v, { actif: id, choisie: null, effort: [], examine: null, message: '' })
  else if (carte) v.message = 'Cette cible est hors d’atteinte.'
  else v.examine = v.examine === id ? null : id
  afficher()
  racine.querySelector('.examen')?.scrollIntoView({ block: 'nearest' })
}

const commandes: Record<string, (d: DOMStringMap) => void> = {
  // Accueil
  groupe: ({ id }) => {
    const c = id as Classe
    r.groupe = r.groupe.includes(c) ? r.groupe.filter((x) => x !== c) : [...r.groupe, c]
  },
  repos: () => { r.fiches = r.fiches.map(reposLong) },
  rencontre: ({ id }) => { r.rencontre = id! },
  difficulte: ({ id }) => { r.difficulte = id as Difficulte },
  plus: ({ id }) => { r.libre = [...r.libre, id!] },
  moins: ({ id }) => {
    const i = r.libre.lastIndexOf(id!)
    r.libre = r.libre.filter((_, j) => j !== i)
  },
}

const directes: Record<string, (d: DOMStringMap) => void> = {
  lancer: () => demarrer(monstresChoisis(r)),
  rejouer: () => {
    // La fin du combat a mis les fiches à jour : on repart de leur état de départ.
    if (!r.depart) return quitter()
    r.fiches = r.depart.fiches
    demarrer(r.depart.monstres)
  },
  quitter: () => { dialogue.close(); quitter() },
  abandonner: () => {
    // Pendant l'animation du dernier coup, l'issue est déjà connue et les fiches à jour.
    const phase = (suite?.partie ?? vue!.partie).phase
    if (phase === 'victoire' || phase === 'defaite') quitter()
    else montrer(confirmation)
  },
  fermer: () => dialogue.close(),
  regles: () => montrer(vueRegles()),
  journal: () => vue && montrer(vueJournal(vue.partie)),
  fiche: ({ id }) => montrer(vueFiche(r.fiches.find((f) => f.classe === id)!)),
  'fiche-defaut': ({ id }) => montrer(vueFiche(nouvelleFiche(id as Classe))),
  passer: () => {
    if (suite) suite.file = []
    avancer()
  },
  vitesse: () => {
    r.rapide = !r.rapide
    vue!.rapide = r.rapide
    sauver(r)
    afficher()
  },
  auto: ({ id }) => {
    const c = id as Classe
    r.auto = r.auto.includes(c) ? r.auto.filter((x) => x !== c) : [...r.auto, c]
    vue!.auto = r.auto
    sauver(r)
    // Activé pendant un coup en attente : le réglage s'applique tout de suite.
    if (vue!.partie.phase === 'reaction') poursuivre(vue!.partie)
    else afficher()
  },
  figure: ({ id }) => { if (!suite) toucherFigure(id!) },
  actif: ({ id }) => toucherActif(id!),
  carte: ({ uid, refus: raison }) => {
    const v = vue!
    if (raison) Object.assign(v, { choisie: null, effort: [], message: raison })
    else Object.assign(v, { choisie: v.choisie === uid ? null : uid, effort: [], message: '', examine: null })
    afficher()
  },
  effort: ({ uid }) => {
    const v = vue!
    v.effort = v.effort.includes(uid!) ? v.effort.filter((x) => x !== uid) : [...v.effort, uid!]
    afficher()
  },
  jouer: () => faire({ type: 'carte', heros: vue!.actif, uid: vue!.choisie! }),
  esquive: () => faire({ type: 'esquive', heros: vue!.actif }),
  rang: () => faire({ type: 'rang', heros: vue!.actif }),
  fin: () => faire({ type: 'fin' }),
  reagir: ({ id, uid }) => faire({ type: 'reagir', heros: id!, uid: uid! }),
  laisser: () => faire({ type: 'laisser' }),
}

function toucherActif(id: string) {
  Object.assign(vue!, { actif: id, choisie: null, effort: [], message: '', examine: null })
  afficher()
}

document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-a]')
  if (!b) return
  const nom = b.dataset.a!
  if (commandes[nom]) {
    commandes[nom](b.dataset)
    sauver(r)
    afficher()
  } else directes[nom]?.(b.dataset)
})

document.addEventListener('submit', (e) => {
  e.preventDefault()
  const form = e.target as HTMLFormElement
  const d = Object.fromEntries(new FormData(form)) as Record<string, string>
  const classe = form.dataset.id as Classe
  const ancienne = r.fiches.find((f) => f.classe === classe)!
  const { nom, niveau, pvMax, pv, ca, e1, e2, ...mods } = d
  const n = Number(niveau)
  // Un changement de niveau donne tous les emplacements du nouveau niveau.
  const emplacements = n === ancienne.niveau ? ([e1 ?? 0, e2 ?? 0].map(Number) as [number, number]) : undefined
  const fiche = normaliser({ classe, nom, niveau: n, pvMax: Number(pvMax), pv: Number(pv), ca: Number(ca), mods: Object.fromEntries(Object.entries(mods).map(([k, v]) => [k, Number(v)])) as never, emplacements })
  r.fiches = r.fiches.map((f) => (f.classe === classe ? fiche : f))
  sauver(r)
  dialogue.close()
  afficher()
})

/** Montre les voisins qu'un sort de zone toucherait. */
function survol(e: Event) {
  racine.querySelectorAll('[data-zone]').forEach((x) => x.removeAttribute('data-zone'))
  if (!vue || suite) return
  const carte = carteChoisie(vue)
  const id = (e.target as Element).closest?.<HTMLElement>('.figure[data-cible="true"]')?.dataset.id
  const m = id && carte?.zone ? vue.partie.monstres.find((x) => x.id === id) : undefined
  if (m) for (const x of ciblesDeZone(vue.partie, m)) racine.querySelector(`.figure[data-id="${x.id}"]`)?.setAttribute('data-zone', '')
}
racine.addEventListener('pointerover', survol)
racine.addEventListener('focusin', survol)

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && vue && !dialogue.open && vue.choisie) {
    Object.assign(vue, { choisie: null, effort: [], message: '' })
    afficher()
  }
})

try {
  if (r.partie) vue = ouvrir(r.partie)
  afficher()
} catch {
  // Une sauvegarde abîmée ou d'une ancienne version peut ne plus être lisible.
  vue = null
  r.partie = null
  sauver(r)
  afficher()
}

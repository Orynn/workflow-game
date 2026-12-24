import type { Evenement, Partie } from '../moteur/types'

/** Les sons du combat, fabriqués par le navigateur (Web Audio) : aucun fichier audio. */
export type Son = 'touche' | 'critique' | 'effleure' | 'rate' | 'reussie' | 'manquee' | 'soin' | 'degats' | 'chute' | 'manche' | 'victoire' | 'defaite'

/** Le son d'un événement de la scène ; `null` : muet (état, information, événement inconnu). Fonction pure. */
export function sonDe(e: Evenement, partie: Pick<Partie, 'phase'>): Son | null {
  switch (e.genre) {
    case 'attaque': return e.resultat === 'critique' || e.resultat === 'touche' || e.resultat === 'effleure' || e.resultat === 'rate' ? e.resultat : null
    case 'sauvegarde': return e.resultat === 'reussie' || e.resultat === 'manquee' ? e.resultat : null
    case 'degats': return 'degats'
    case 'soin': return 'soin'
    case 'chute': return 'chute'
    case 'manche': return 'manche'
    case 'fin': return partie.phase === 'victoire' ? 'victoire' : partie.phase === 'defaite' ? 'defaite' : null
    default: return null
  }
}

/** Volume réglé dans « Options » : bas, moyen, haut. */
export type Volume = 1 | 2 | 3
export const GAIN: Record<Volume, number> = { 1: 0.05, 2: 0.12, 3: 0.25 }

/** Au plus trois voix à la fois : un événement de plus fait taire la plus ancienne. */
export const VOIX_MAX = 3

/** Une note : fréquence de départ et d'arrivée (Hz), forme d'onde, retard et durée (s), poids dans le volume. */
interface Note { f: number; vers?: number; onde?: OscillatorType; debut?: number; duree: number; poids?: number }
/** Un bruit filtré : fréquence du filtre (Hz), durée (s). */
interface Souffle { filtre: number; duree: number; poids?: number }
interface Recette { notes?: Note[]; souffle?: Souffle }

const RECETTES: Record<Son, Recette> = {
  touche: { notes: [{ f: 220, vers: 90, onde: 'square', duree: 0.09 }], souffle: { filtre: 2500, duree: 0.07, poids: 0.8 } },
  critique: { notes: [{ f: 140, vers: 50, onde: 'sawtooth', duree: 0.28 }, { f: 90, vers: 45, onde: 'square', duree: 0.3, poids: 0.7 }], souffle: { filtre: 1200, duree: 0.22 } },
  effleure: { notes: [{ f: 320, vers: 200, onde: 'triangle', duree: 0.06, poids: 0.7 }], souffle: { filtre: 4000, duree: 0.05, poids: 0.5 } },
  rate: { souffle: { filtre: 900, duree: 0.14, poids: 0.5 } },
  reussie: { notes: [{ f: 520, onde: 'triangle', duree: 0.09 }, { f: 780, onde: 'triangle', debut: 0.08, duree: 0.12 }] },
  manquee: { notes: [{ f: 330, vers: 200, onde: 'sawtooth', duree: 0.22, poids: 0.8 }] },
  soin: { notes: [{ f: 523, onde: 'sine', duree: 0.14 }, { f: 659, onde: 'sine', debut: 0.1, duree: 0.14 }, { f: 784, onde: 'sine', debut: 0.2, duree: 0.2 }] },
  degats: { notes: [{ f: 110, vers: 60, onde: 'triangle', duree: 0.12, poids: 0.9 }] },
  chute: { notes: [{ f: 260, vers: 55, onde: 'sawtooth', duree: 0.5 }], souffle: { filtre: 500, duree: 0.25, poids: 0.6 } },
  manche: { notes: [{ f: 392, onde: 'sine', duree: 0.1, poids: 0.7 }] },
  victoire: { notes: [{ f: 392, onde: 'square', duree: 0.16, poids: 0.6 }, { f: 523, onde: 'square', debut: 0.14, duree: 0.16, poids: 0.6 }, { f: 659, onde: 'square', debut: 0.28, duree: 0.34, poids: 0.6 }] },
  defaite: { notes: [{ f: 330, vers: 310, onde: 'triangle', duree: 0.24 }, { f: 262, vers: 240, onde: 'triangle', debut: 0.22, duree: 0.24 }, { f: 196, vers: 150, onde: 'triangle', debut: 0.44, duree: 0.5 }] },
}

interface Voix { arreter: () => void }

let contexte: AudioContext | null = null
let geste = false
let voix: Voix[] = []

/** Le joueur a agi (clic, touche, doigt) : le navigateur permet maintenant de créer le contexte audio. */
export function autoriser() {
  geste = true
}

/** Remet le module à zéro (tests). */
export function reinitialiser() {
  couper()
  contexte = null
  geste = false
}

function contexteAudio(): AudioContext | null {
  if (contexte) return contexte
  if (!geste) return null
  const Ctor: typeof AudioContext | undefined = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
    ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    contexte = new Ctor()
  } catch { return null }
  return contexte
}

/** Joue un son. Sans Web Audio, avant le premier geste ou avec un volume nul : rien, et aucune erreur. */
export function jouer(son: Son | null, volume: Volume, rapide: boolean) {
  if (!son) return
  try {
    const ctx = contexteAudio()
    if (!ctx) return
    if (ctx.state === 'suspended') void ctx.resume?.()?.catch?.(() => {})
    const gain = GAIN[volume] ?? GAIN[2]
    const recette = RECETTES[son]
    // En vitesse rapide, les sons sont plus courts, comme les scènes.
    const c = rapide ? 0.5 : 1
    const t0 = ctx.currentTime
    const maitre = ctx.createGain()
    maitre.connect(ctx.destination)
    const sources: { stop: (t?: number) => void }[] = []
    let fin = 0
    const enveloppe = (poids: number, debut: number, duree: number) => {
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t0 + debut)
      g.gain.linearRampToValueAtTime(gain * poids, t0 + debut + 0.005)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + debut + duree)
      fin = Math.max(fin, debut + duree)
      return g
    }
    maitre.gain.setValueAtTime(1, t0)
    for (const n of recette.notes ?? []) {
      const o = ctx.createOscillator()
      o.type = n.onde ?? 'sine'
      const debut = (n.debut ?? 0) * c
      const duree = n.duree * c
      o.frequency.setValueAtTime(n.f, t0 + debut)
      if (n.vers) o.frequency.exponentialRampToValueAtTime(n.vers, t0 + debut + duree)
      const g = enveloppe(n.poids ?? 1, debut, duree)
      o.connect(g).connect(maitre)
      o.start(t0 + debut)
      o.stop(t0 + debut + duree + 0.02)
      sources.push(o)
    }
    if (recette.souffle) {
      const s = recette.souffle
      const duree = s.duree * c
      const longueur = Math.max(1, Math.round(ctx.sampleRate * duree))
      const tampon = ctx.createBuffer(1, longueur, ctx.sampleRate)
      const donnees = tampon.getChannelData(0)
      for (let i = 0; i < longueur; i++) donnees[i] = Math.random() * 2 - 1
      const b = ctx.createBufferSource()
      b.buffer = tampon
      const filtre = ctx.createBiquadFilter()
      filtre.type = 'bandpass'
      filtre.frequency.value = s.filtre
      const g = enveloppe(s.poids ?? 1, 0, duree)
      b.connect(filtre).connect(g).connect(maitre)
      b.start(t0)
      sources.push(b)
    }
    const v: Voix = {
      arreter: () => {
        for (const s of sources) try { s.stop() } catch { /* déjà arrêtée */ }
        try { maitre.disconnect() } catch { /* déjà coupée */ }
      },
    }
    voix.push(v)
    while (voix.length > VOIX_MAX) voix.shift()!.arreter()
    // La voix se libère d'elle-même à la fin du son.
    setTimeout(() => { voix = voix.filter((x) => x !== v) }, (fin + 0.05) * 1000)
  } catch { /* un navigateur qui refuse le son : le jeu continue en silence */ }
}

/** Arrête les sons en cours (« Passer », sortie du combat). */
export function couper() {
  for (const v of voix) v.arreter()
  voix = []
}

/** Nombre de voix en cours (tests). */
export const voixEnCours = () => voix.length

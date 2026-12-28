import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import type { Evenement } from '../src/moteur/types'
import { vueOptions } from '../src/ui/accueil'
import { vueCombat, type VueCombat } from '../src/ui/combat'
import { autoriser, couper, jouer, reinitialiser, sonDe, VOIX_MAX, voixEnCours, type Son } from '../src/ui/sons'
import { charger, sauver, type Reglages } from '../src/ui/stockage'
import { vueAccueil } from './tous-ecrans'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
  reinitialiser()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  reinitialiser()
})

const ev = (genre: Evenement['genre'], resultat?: Evenement['resultat']): Evenement => ({ genre, texte: 't', pvs: {}, ...(resultat && { resultat }) })
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), ...plus })
const texte = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')

/** Un faux contexte audio : compte les oscillateurs, les bruits et les arrêts. */
function fauxContexte() {
  const bilan = { contextes: 0, oscillateurs: 0, bruits: 0, arrets: 0, fins: [] as number[] }
  const noeud = () => ({ connect: (x: unknown) => x, disconnect: () => {}, gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} } })
  class Faux {
    state = 'running'
    currentTime = 0
    sampleRate = 8000
    destination = {}
    constructor() { bilan.contextes++ }
    resume() { return Promise.resolve() }
    createGain() { return noeud() }
    createOscillator() {
      bilan.oscillateurs++
      return { type: '', frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: (x: unknown) => x, start: () => {}, stop: (t?: number) => { bilan.arrets++; if (t !== undefined) bilan.fins.push(t) } }
    }
    createBuffer(_c: number, n: number) { return { getChannelData: () => new Float32Array(n) } }
    createBufferSource() {
      bilan.bruits++
      return { buffer: null, connect: (x: unknown) => x, start: () => {}, stop: () => { bilan.arrets++ } }
    }
    createBiquadFilter() { return { type: '', frequency: { value: 0 }, connect: (x: unknown) => x } }
  }
  vi.stubGlobal('AudioContext', Faux)
  return bilan
}

describe('sonDe : le son de chaque événement', () => {
  const p = { phase: 'heros' as const }
  it('un coup distingue critique, touche, effleure, raté', () => {
    for (const r of ['critique', 'touche', 'effleure', 'rate'] as const) expect(sonDe(ev('attaque', r), p)).toBe(r)
  })
  it('une sauvegarde distingue réussie et manquée', () => {
    expect(sonDe(ev('sauvegarde', 'reussie'), p)).toBe('reussie')
    expect(sonDe(ev('sauvegarde', 'manquee'), p)).toBe('manquee')
  })
  it('dégâts, soin, chute et manche ont chacun leur son', () => {
    expect(sonDe(ev('degats'), p)).toBe('degats')
    expect(sonDe(ev('soin'), p)).toBe('soin')
    expect(sonDe(ev('chute'), p)).toBe('chute')
    expect(sonDe(ev('manche'), p)).toBe('manche')
  })
  it('la fin distingue victoire et défaite', () => {
    expect(sonDe(ev('fin'), { phase: 'victoire' })).toBe('victoire')
    expect(sonDe(ev('fin'), { phase: 'defaite' })).toBe('defaite')
    expect(sonDe(ev('fin'), { phase: 'heros' })).toBeNull()
  })
  it('un état, une information, un coup sans résultat : muets', () => {
    expect(sonDe(ev('info'), p)).toBeNull()
    expect(sonDe(ev('etat'), p)).toBeNull()
    expect(sonDe(ev('attaque'), p)).toBeNull()
    expect(sonDe(ev('sauvegarde'), p)).toBeNull()
  })
  it('un combat entier : un son par événement sonore, aucun pour les autres', () => {
    let partie = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc'), nouvelleFiche('magicien')], ['gobelin', 'loup'], 5)
    let coups = 0
    while (partie.phase === 'heros' || partie.phase === 'reaction') { partie = agir(partie, choisir(partie)); if (++coups > 5000) throw new Error('sans fin') }
    const sons = partie.journal.map((e) => sonDe(e, partie))
    expect(sons.some((s) => s === 'victoire' || s === 'defaite')).toBe(true)
    partie.journal.forEach((e, i) => {
      if (e.genre === 'info' || e.genre === 'etat') expect(sons[i]).toBeNull()
      else if (e.genre === 'degats') expect(sons[i]).toBe('degats')
    })
    expect(new Set(sons.filter(Boolean)).size).toBeGreaterThan(3)
  })
})

describe('jouer : Web Audio', () => {
  it('sans AudioContext : aucune erreur', () => {
    vi.stubGlobal('AudioContext', undefined)
    autoriser()
    expect(() => jouer('touche', 2, false)).not.toThrow()
    expect(voixEnCours()).toBe(0)
  })
  it('un contexte qui échoue ou une valeur nulle : aucune erreur', () => {
    vi.stubGlobal('AudioContext', class { constructor() { throw new Error('refusé') } })
    autoriser()
    expect(() => jouer('touche', 2, false)).not.toThrow()
    expect(() => jouer(null, 2, false)).not.toThrow()
  })
  it('le contexte n\'est créé qu\'après un geste du joueur', () => {
    const b = fauxContexte()
    jouer('touche', 2, false)
    expect(b.contextes).toBe(0)
    expect(voixEnCours()).toBe(0)
    autoriser()
    jouer('touche', 2, false)
    expect(b.contextes).toBe(1)
    jouer('soin', 2, false)
    expect(b.contextes).toBe(1)
  })
  it('chaque son a sa recette : soin et victoire plusieurs notes, raté un souffle seul', () => {
    const b = fauxContexte()
    autoriser()
    for (const s of ['touche', 'critique', 'effleure', 'rate', 'reussie', 'manquee', 'soin', 'degats', 'chute', 'manche', 'victoire', 'defaite'] as Son[]) {
      const avant = b.oscillateurs + b.bruits
      jouer(s, 2, false)
      expect(b.oscillateurs + b.bruits, s).toBeGreaterThan(avant)
    }
    const o = b.oscillateurs
    jouer('rate', 2, false)
    expect(b.oscillateurs).toBe(o)
  })
  it('au plus 3 voix à la fois, et couper les arrête', () => {
    const b = fauxContexte()
    autoriser()
    for (let i = 0; i < 6; i++) jouer('degats', 2, false)
    expect(voixEnCours()).toBe(VOIX_MAX)
    const arrets = b.arrets
    couper()
    expect(voixEnCours()).toBe(0)
    expect(b.arrets).toBeGreaterThan(arrets)
  })
  it('les voix se libèrent à la fin du son', () => {
    vi.useFakeTimers()
    fauxContexte()
    autoriser()
    jouer('chute', 2, false)
    expect(voixEnCours()).toBe(1)
    vi.advanceTimersByTime(2000)
    expect(voixEnCours()).toBe(0)
  })
  it('en vitesse rapide, le son est plus court', () => {
    const b = fauxContexte()
    autoriser()
    jouer('critique', 2, false)
    const normal = Math.max(...b.fins)
    b.fins.length = 0
    jouer('critique', 2, true)
    expect(Math.max(...b.fins)).toBeLessThan(normal)
  })
})

describe('réglages', () => {
  it('par défaut : sons actifs, volume moyen, animations pleines', () => {
    const r = charger()
    expect([r.sons, r.volume, r.animations]).toEqual([true, 2, true])
  })
  it('une ancienne sauvegarde a le son activé', () => {
    contenu = JSON.stringify({ rapide: true })
    const r = charger()
    expect([r.sons, r.volume, r.animations, r.rapide]).toEqual([true, 2, true, true])
  })
  it('une valeur inconnue ou abîmée reprend la valeur d\'origine', () => {
    for (const lu of [{ sons: 'non', volume: 9, animations: 0 }, { sons: null, volume: '3', animations: [] }, { volume: 0 }, { volume: 2.5 }]) {
      contenu = JSON.stringify(lu)
      const r = charger()
      expect([r.sons, r.volume, r.animations]).toEqual([true, 2, true])
    }
    contenu = '{pas du json'
    expect(charger().sons).toBe(true)
  })
  it('aller-retour : sons coupés, volume haut, animations réduites', () => {
    sauver(reglages({ sons: false, volume: 3, animations: false }))
    const r = charger()
    expect([r.sons, r.volume, r.animations]).toEqual([false, 3, false])
    sauver(reglages({ volume: 1 }))
    expect(charger().volume).toBe(1)
  })
})

describe('Options', () => {
  it('français : section, case Sons, trois volumes en aria-pressed, case Animations réduites', () => {
    const h = vueOptions(reglages({ volume: 3 }))
    expect(h).toContain('Son et animations')
    expect(h).toMatch(/data-a="sons"[^>]*checked/)
    expect(h).not.toMatch(/data-a="animations"[^>]*checked/)
    expect(h.match(/data-a="volume"/g)).toHaveLength(3)
    expect(h).toContain('data-id="3" data-cle="volume-3" aria-pressed="true"')
    expect(h).toContain('data-id="2" data-cle="volume-2" aria-pressed="false"')
    expect(h).toContain('Animations réduites')
  })
  it('les cases reflètent les réglages', () => {
    const h = vueOptions(reglages({ sons: false, animations: false }))
    expect(h).not.toMatch(/data-a="sons"[^>]*checked/)
    expect(h).toMatch(/data-a="animations"[^>]*checked/)
  })
  it('anglais : aucun mot français dans la section', () => {
    const h = texte(vueOptions(reglages({ langue: 'en' })))
    const section = h.slice(h.indexOf('Sound and animations'))
    expect(section).toContain('Reduced animations')
    expect(section).toContain('Low Medium High')
    for (const mot of ['Sons', 'Volume des', 'Bas', 'Moyen', 'Haut', 'réduites', 'Son et']) expect(section).not.toContain(mot)
  })
  it('tous les écrans d\'accueil montrent les nouveaux libellés', () => {
    expect(vueAccueil(reglages())).toContain('Animations réduites')
    expect(vueAccueil(reglages({ langue: 'en' }))).toContain('Reduced animations')
  })
})

describe('combat : animations', () => {
  const vue = (scene: Evenement | null, plus: Partial<VueCombat> = {}): VueCombat => {
    const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin'], 1)
    return { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene, message: '', examine: null, rapide: false, auto: [], ...plus }
  }
  it('la racine porte data-animation (réduites) et data-rapide ; par défaut, rien (le rendu français d\'avant est identique)', () => {
    const base = vueCombat(vue(null))
    expect(base).not.toContain('data-animation')
    expect(base).not.toContain('data-rapide')
    expect(vueCombat(vue(null, { animations: false, rapide: true }))).toContain('data-animation="reduite" data-rapide="true"')
    const reduit = vueCombat(vue(null, { animations: false }))
    expect(reduit).toContain('<main class="combat" data-phase="heros" data-animation="reduite">')
    expect(reduit.replace(' data-animation="reduite"', '')).toBe(base)
  })
  it('data-soigne marque la cible d\'un soin, data-touche celle d\'un coup, data-frappe l\'auteur', () => {
    const v = vue(null)
    const [a, b] = v.partie.heros
    const soin = vueCombat({ ...v, scene: { ...ev('soin'), cible: b.id, auteur: a.id, montant: 3 } })
    expect(soin.match(/data-soigne="true"/g)).toHaveLength(1)
    expect(soin).toMatch(new RegExp(`data-id="${b.id}"[^>]*data-soigne="true"`))
    expect(soin).toMatch(new RegExp(`data-id="${a.id}"[^>]*data-frappe="true"`))
    const coup = vueCombat({ ...v, scene: { ...ev('degats'), cible: b.id, montant: 3 } })
    expect(coup).not.toContain('data-soigne="true"')
    expect(coup).toMatch(new RegExp(`data-id="${b.id}"[^>]*data-touche="true"`))
  })
  it('un événement sans cible ni auteur n\'anime personne', () => {
    const h = vueCombat(vue(ev('manche')))
    for (const a of ['frappe', 'touche', 'soigne', 'chute']) expect(h).not.toContain(`data-${a}="true"`)
  })
  it('la chute marque le héros qui tombe', () => {
    const v = vue(null)
    expect(vueCombat({ ...v, scene: { ...ev('chute'), cible: v.partie.heros[1].id } })).toMatch(/data-chute="true"/)
  })
  it('le texte et les aria-label ne changent pas : le mouvement n\'ajoute aucune information', () => {
    const v = vue(null)
    const sans = vueCombat({ ...v, scene: ev('soin') })
    const avec = vueCombat({ ...v, animations: false, scene: ev('soin') })
    expect(texte(avec)).toBe(texte(sans))
    const labels = (h: string) => [...h.matchAll(/aria-label="[^"]*"/g)].map((m) => m[0])
    expect(labels(avec)).toEqual(labels(sans))
  })
})

describe('feuille de style', () => {
  const css = readFileSync('src/ui/style.css', 'utf8')
  // Durées de scène (DUREES dans main.ts) en millisecondes.
  const main = readFileSync('src/ui/main.ts', 'utf8')
  const DUREES = Object.fromEntries([...main.match(/const DUREES[^\n]*/)![0].matchAll(/(\w+): (\d+)/g)].map((m) => [m[1], Number(m[2])]))
  const duree = (animation: string) => Number(css.match(new RegExp(`animation: ${animation} calc\\(([\\d.]+)s \\* var\\(--vitesse\\)\\)`))![1]) * 1000
  it('chaque animation dure moins que la scène de son événement, en vitesse normale et rapide', () => {
    const cas: [string, number][] = [['bond', DUREES.attaque], ['tremble', DUREES.degats], ['eclat', DUREES.soin], ['chute', DUREES.chute], ['efface', DUREES.chute]]
    const vitesse = Number(css.match(/data-rapide=true\] \{ --vitesse: ([\d.]+) \}/)![1])
    for (const [nom, scene] of cas) {
      expect(duree(nom), nom).toBeLessThan(scene)
      expect(duree(nom) * vitesse, nom).toBeLessThan(scene / 2.5)
    }
  })
  it('la vitesse rapide suit le rapport des scènes (2,5)', () => {
    expect(css).toMatch(/data-rapide=true\] \{ --vitesse: \.4 \}/)
    expect(main).toContain('vue.rapide ? 2.5 : 1')
  })
  it('seules transform, opacity et box-shadow bougent ; aucune mise en page', () => {
    const bloc = css.slice(css.indexOf('Habillage du combat'))
    const frames = [...bloc.matchAll(/@keyframes \w+ \{(.*)\}/g)].map((m) => m[1]).join(' ')
    expect(frames).not.toMatch(/\b(width|height|margin|padding|top|left|right|bottom|display)\s*:/)
  })
  it('les animations réduites coupent comme prefers-reduced-motion', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toMatch(/\.combat\[data-animation=reduite\] \*[^{]*\{ animation: none !important; transition: none !important \}/)
  })
})

describe('câblage de main.ts', () => {
  const main = readFileSync('src/ui/main.ts', 'utf8')
  it('le son ne se joue que dans avancer (un par événement) et pour l\'essai du volume', () => {
    expect(main.match(/(?<!multi\.)\bjouer\(/g)).toHaveLength(2)
    expect(main).toMatch(/if \(r\.sons\) jouer\(sonDe\(e, suite\.partie\), r\.volume, vue\.rapide\)/)
  })
  it('« Passer » et toutes les sorties du combat coupent le son', () => {
    expect(main.match(/\bcouper\(\)/g)!.length).toBeGreaterThanOrEqual(6)
    expect(main).toMatch(/passer: \(\) => \{\n\s+couper\(\)/)
  })
})

import { describe, expect, it } from 'vitest'
import { BASES, CARTES } from '../src/moteur/cartes'
import { agir, apercu, mesures, NOMS_ETATS, nouvellePartie } from '../src/moteur/combat'
import { CLASSES, nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES } from '../src/moteur/monstres'
import type { Classe, Etat, Partie } from '../src/moteur/types'
import { vueAccueil } from './tous-ecrans'
import { bulle, expliquerEtat } from '../src/ui/bulles'
import { vueCombat, type VueCombat } from '../src/ui/combat'
import type { Reglages } from '../src/ui/stockage'

const reglages = (classes: Classe[], niveau = 9): Reglages => ({ fiches: classes.map((c) => nouvelleFiche(c, niveau)), groupe: classes, rencontre: 'pont', difficulte: 'modérée', libre: ['ogre', 'mage'], terrainLibre: { mode: 'hasard', terrain: {} }, partie: null, depart: null, rapide: false, langue: 'fr', auto: [], tutoriel: { propose: true, etape: null, partie: null } }) as unknown as Reglages
const partie = (classes: Classe[], monstres = ['ogre', 'mage'], niveau = 9) => nouvellePartie(classes.map((c) => nouvelleFiche(c, niveau)), monstres, 3)
const vue = (p: Partie, plus: Partial<VueCombat> = {}): VueCombat => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], ...plus })
const cles = (html: string) => [...html.matchAll(/data-bulle="([^"]+)"/g)].map((m) => m[1])
const verifier = (t: string | null, cle: string) => {
  expect(t, cle).toBeTruthy()
  expect(t, cle).not.toMatch(/undefined|NaN|null|\[object/)
}

describe('infobulles', () => {
  it('chaque élément marqué du combat a un contenu, pour toutes les classes', () => {
    for (const niveau of [1, 9, 20]) for (const c of CLASSES) {
      const p = partie([c, 'clerc'].filter((x, i, l) => l.indexOf(x as Classe) === i) as Classe[], ['ogre', 'mage'], niveau)
      p.monstres[0].etats.maudit = { jusqua: null }
      const h = p.heros[0]
      h.main = [...h.main, ...h.pioche]
      const v = vue(p, { choisie: 'base' })
      const l = cles(vueCombat(v))
      expect(l).toEqual(expect.arrayContaining(['aide|esquive', 'aide|fin', 'figure|m0', `etat|m0|maudit`, `carte|${h.id}|base`, `onglet|${h.id}`]))
      expect(new Set(l).size, 'clés uniques').toBe(l.length)
      for (const cle of l) verifier(bulle(cle, v, reglages(['guerrier'])), cle)
    }
  })
  it('chaque élément marqué de l’accueil a un contenu', () => {
    for (const rencontre of ['pont', 'libre']) {
      const r = { ...reglages(['guerrier', 'magicien']), rencontre }
      const l = cles(vueAccueil(r))
      expect(l.length).toBeGreaterThan(8)
      for (const cle of l) if (cle !== 'rencontre|libre') verifier(bulle(cle, null, r), cle)
    }
  })
  it('les 332 profils de monstres se décrivent', () => {
    for (const m of MONSTRES) verifier(bulle(`profil|${m.id}`, null, reglages([])), m.id)
  })
  it('tous les états ont une explication, pour un héros comme pour un monstre', () => {
    const p = partie(['guerrier'])
    for (const e of Object.keys(NOMS_ETATS) as Etat[]) for (const c of [p.heros[0], p.monstres[0]]) {
      c.etats = { [e]: { jusqua: 1, valeur: 4, degats: 'feu', source: 'guerrier' } }
      const t = expliquerEtat(p, c, e)
      verifier(t, e)
      expect(t).toContain('Jusqu’à la fin de la manche.')
    }
    p.heros[0].etats = { effraye: { jusqua: 2 } }
    expect(expliquerEtat(p, p.heros[0], 'effraye')).toBe('Désavantage à ses attaques. Encore 2 manches.')
  })
  it('les chiffres d’une carte sont ceux du jeu', () => {
    for (const c of CLASSES) {
      const p = partie([c], ['ogre'], 11)
      const h = p.heros[0]
      for (const uid of [...h.main, ...h.pioche]) {
        const carte = CARTES[uid.carte]
        const m = mesures(h, carte)
        if (carte.cible !== 'ennemi' || !m.sauvegarde?.degats) continue
        // L'ogre n'a ni résistance ni immunité.
        expect(apercu(p, h, carte, p.monstres[0]).degats, carte.id).toBe(m.sauvegarde.degats)
      }
    }
    const p = partie(['guerrier'], ['ogre'], 5)
    p.destin.heros = [10]
    const e = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' }).journal.find((x) => x.genre === 'attaque')!
    expect(mesures(p.heros[0], BASES.guerrier!).attaque!.toucher).toBe(e.destin!.bonus)
  })
  it('échappe le nom saisi par le joueur, et dit pourquoi une carte est bloquée', () => {
    const p = partie(['guerrier'])
    p.heros[0].nom = '<img src=x>'
    expect(bulle('figure|guerrier', vue(p), reglages([]))).not.toContain('<img')
    p.heros[0].action = false
    expect(bulle('aide|esquive', vue(p), reglages([]))).toMatch(/utilisée/)
    expect(bulle('carte|guerrier|base', vue(p), reglages([]))).toContain('Action déjà utilisée cette manche.')
  })
  it('ne dit rien d’une clé inconnue', () => {
    for (const cle of ['', 'figure|x', 'etat|m0|beni', 'carte|guerrier|z', 'aide|x', 'profil|x']) expect(bulle(cle, vue(partie(['guerrier'])), reglages([]))).toBeNull()
  })
})

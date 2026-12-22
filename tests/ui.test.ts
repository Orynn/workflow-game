import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { groupePret, monstresChoisis, vueAccueil, vueFiche } from '../src/ui/accueil'
import { vueCombat } from '../src/ui/combat'
import { charger, sauver } from '../src/ui/stockage'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

describe('sauvegarde', () => {
  it.each(['pas du json', 'null', '{"partie":{"heros":[],"monstres":[]}}', '{"fiches":3,"groupe":["x"],"libre":["toString","dragon"],"difficulte":"facile"}'])('revient aux valeurs par défaut : %s', (texte) => {
    contenu = texte
    const r = charger()
    expect(r).toMatchObject({ partie: null, groupe: ['guerrier', 'clerc', 'magicien'], difficulte: 'modérée', libre: ['gobelin', 'gobelin', 'loup'] })
    expect(vueAccueil(r)).toContain('Lancer le combat')
  })
  it('relit ce qui a été écrit', () => {
    const r = charger()
    r.partie = nouvellePartie(groupePret(r), monstresChoisis(r), 5)
    r.fiches[0].nom = 'Odile'
    sauver(r)
    expect(charger()).toEqual(r)
  })
  it('fonctionne quand le stockage est interdit', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('interdit') }, setItem: () => { throw new Error('interdit') } })
    expect(() => sauver(charger())).not.toThrow()
  })
})

describe('affichage', () => {
  it('échappe les noms saisis', () => {
    const fiche = { ...nouvelleFiche('clerc'), nom: '<img src=x>' }
    const partie = nouvellePartie([fiche], ['loup'], 1)
    const vue = vueCombat({ partie, actif: 'clerc', choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] })
    for (const html of [vue, vueFiche(fiche)]) expect(html).not.toContain('<img')
  })
  it('laisse le jeu ramener lui-même les saisies dans les bornes', () => {
    expect(vueFiche(nouvelleFiche('magicien'))).toContain('novalidate')
    expect(vueFiche(nouvelleFiche('magicien'))).toContain('name="e2"')
    expect(vueFiche(nouvelleFiche('guerrier'))).not.toContain('name="e1"')
  })
})

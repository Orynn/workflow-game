// Confort au doigt : ce qui peut se vérifier sans navigateur (le reste est essayé dans Chromium, en portrait et en paysage).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { nouvelleFiche } from '../src/moteur/fiches'
import { nouvellePartie } from '../src/moteur/combat'
import { vueCombat, type VueCombat } from '../src/ui/combat'
import { vueRegles } from '../src/ui/regles'

const css = readFileSync('src/ui/style.css', 'utf8')
const vue = (examine: string | null, langue: 'fr' | 'en' = 'fr'): VueCombat => {
  const partie = nouvellePartie([{ ...nouvelleFiche('guerrier'), id: 'h' }], ['gobelin'], 1, {})
  return { partie, actif: 'h', choisie: null, effort: [], emplacement: undefined, scene: null, message: '', examine: examine && partie.monstres[0].id, rapide: false, auto: [], langue }
}

describe('description d’un monstre', () => {
  it('a un bouton « Fermer », qui rappelle la même figure', () => {
    const v = vue('oui')
    expect(vueCombat(v)).toContain(`data-a="figure" data-id="${v.partie.monstres[0].id}" data-cle="fermer-examen">Fermer</button>`)
    expect(vueCombat(vue('oui', 'en'))).toMatch(/data-cle="fermer-examen" lang="en">Close<\/button>/)
  })
  it('n’en a pas quand rien n’est ouvert', () => {
    expect(vueCombat(vue(null))).not.toContain('fermer-examen')
  })
  it('le bouton est caché sur grand écran', () => {
    expect(css).toMatch(/^\.fermer-examen \{ display: none \}/m)
  })
})

describe('règles', () => {
  it('disent l’appui long et le bouton « retour », dans les deux langues', () => {
    expect(vueRegles('fr')).toContain('Un appui long')
    expect(vueRegles('fr')).toContain('« retour »')
    expect(vueRegles('en')).toContain('A long press')
  })
})

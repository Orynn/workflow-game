// « Garder cette rencontre » à l'écran de fin (ticket #152).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES_MAX, PROFILS } from '../src/moteur/monstres'
import { departEnRencontre, validerRencontre, type RencontreMaison } from '../src/moteur/rencontres-maison'
import { vueFormulaireRencontre } from '../src/ui/accueil'
import { vueFin, type VueCombat } from '../src/ui/combat'

const connuId = (id: string) => Object.hasOwn(PROFILS, id)
const rencontre = (n: number, nom: string, monstres: string[]): RencontreMaison => ({ id: `maison-rencontre-${n}`, nom, monstres })
const vueFinDe = (extra: Partial<VueCombat> = {}, langue: 'fr' | 'en' = 'fr'): VueCombat => {
  const p = nouvellePartie([nouvelleFiche('guerrier')], ['ogre'], 1)
  p.phase = 'victoire'
  return { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue, ...extra }
}

describe('departEnRencontre', () => {
  it('troupe, ordre et doublons gardés ; terrain absent reste absent', () => {
    const d = departEnRencontre({ monstres: ['ogre', 'gobelin', 'gobelin'] }, connuId)!
    expect(d.monstres).toEqual(['ogre', 'gobelin', 'gobelin'])
    expect(d).not.toHaveProperty('terrain')
  })
  it('huit monstres au plus, inconnu retiré, troupe vidée : null, départ intact', () => {
    const dix = { monstres: Array(10).fill('gobelin') as string[] }
    expect(departEnRencontre(dix, connuId)!.monstres).toHaveLength(MONSTRES_MAX)
    expect(dix.monstres).toHaveLength(10)
    expect(departEnRencontre({ monstres: ['gobelin', 'maison-disparu', 'ogre'] }, connuId)!.monstres).toEqual(['gobelin', 'ogre'])
    expect(departEnRencontre({ monstres: ['maison-disparu'] }, connuId)).toBeNull()
  })
  it('terrain : piège retiré (sans toucher au départ), `{}` gardé', () => {
    const jouee = { monstres: ['ogre'], terrain: { monstres: { avant: 'muret' }, piege: { camp: 'heros', rang: 'avant' }, piegeMonstres: 1 } as never }
    const garde = departEnRencontre(jouee, connuId)!.terrain as Record<string, unknown>
    expect(garde.monstres).toEqual({ avant: 'muret' })
    expect(garde).not.toHaveProperty('piege')
    expect(garde).not.toHaveProperty('piegeMonstres')
    expect(jouee.terrain).toHaveProperty('piege')
    expect(departEnRencontre({ monstres: ['ogre'], terrain: {} }, connuId)!.terrain).toEqual({})
  })
})

describe('l’écran de fin', () => {
  it('bouton entre « Retour » et « Rejouer », dans les deux langues', () => {
    const fr = vueFin(vueFinDe({ garder: 'oui' }))
    expect(fr).toMatch(/quitter-fin">Retour au groupe<\/button><button[^>]*data-a="rencontre-garder"[^>]*>Garder cette rencontre<\/button><button[^>]*data-a="rejouer"/)
    expect(fr).toContain('id="fin-gardee" role="status"')
    expect(vueFin(vueFinDe({ garder: 'oui' }, 'en'))).toContain('>Keep this encounter</button>')
  })
  it('absent sans indicateur, en campagne et au tutoriel ; grisé et lié à sa raison à 20 rencontres', () => {
    expect(vueFin(vueFinDe())).not.toContain('rencontre-garder')
    expect(vueFin(vueFinDe({ campagne: true }))).not.toContain('rencontre-garder')
    expect(vueFin(vueFinDe({ tutoriel: true }))).not.toContain('rencontre-garder')
    const plein = vueFin(vueFinDe({ garder: 'plein' }))
    expect(plein).toMatch(/data-a="rencontre-garder"[^>]*disabled aria-describedby="fin-plein"/)
    expect(plein).toContain('id="fin-plein">Camp plein')
  })
  it('après l’enregistrement : message d’état, plus de bouton, nom échappé', () => {
    const v = vueFin(vueFinDe({ garder: 'oui', gardee: '<b>"A"&' }))
    expect(v).not.toContain('rencontre-garder')
    expect(v).toContain('role="status">Rencontre gardée : &#60;b&#62;')
    expect(v).not.toContain('<b>')
    expect(vueFin(vueFinDe({ garder: 'oui', gardee: 'Pont' }, 'en'))).toContain('Encounter kept: Pont')
  })
})

describe('la boîte et la commande', () => {
  it('la boîte montre la troupe jouée ; un nom pris est refusé', () => {
    const boite = vueFormulaireRencontre('', ['ogre', 'gobelin', 'gobelin'], { monstres: { avant: 'muret' } }, undefined, 'fr')
    expect(boite).toContain('id="r-nom"')
    expect(boite).toContain('2 × ')
    expect(validerRencontre('Muret', ['ogre'], [rencontre(1, 'muret', ['ogre'])])?.cle).toBe('rencontreMaison.err.nom.pris')
  })
  it('le code : ni « Combat libre » ni le départ ne bougent, et un second clic est sans effet', () => {
    const main = readFileSync('src/ui/main.ts', 'utf8')
    const bloc = main.slice(main.indexOf("'rencontre-garder': () =>"), main.indexOf("'rencontre-charger'"))
    expect(bloc).toContain('rencontreAGarder()')
    expect(bloc).toContain('vue.gardee !== undefined')
    expect(bloc).not.toContain('r.libre')
    expect(bloc).not.toContain('r.terrainLibre')
    expect(bloc).not.toContain('r.depart =')
    expect(bloc).not.toContain('afficher()')
  })
})

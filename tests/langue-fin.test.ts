import { describe, expect, it } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { vueFin, vueCombat, type VueCombat } from '../src/ui/combat'
import { nomCombattant } from '../src/ui/noms'
import { CLES, dictionnaire } from '../src/ui/textes'

type L = 'fr' | 'en' | undefined
const fin = (langue: L, phase: 'victoire' | 'defaite' | 'choix' = 'victoire', manche = 3, morts: number[] = [], nom?: string): VueCombat => {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc'), nouvelleFiche('magicien')], ['ogre'], 1)
  p.phase = phase as never
  p.manche = manche
  morts.forEach((i) => { p.heros[i].mort = true })
  if (nom) p.heros[0].nom = nom
  return { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue }
}
const actions = (html: string) => [...html.matchAll(/data-a="([\w-]+)"/g)].map((m) => m[1])
const cles = (html: string) => [...html.matchAll(/data-cle="([\w-]+)"/g)].map((m) => m[1])
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
const noms = (v: VueCombat, i: number[], langue: L = 'fr') => i.map((x) => nomCombattant(v.partie.heros[x], langue ?? 'fr')).join(', ')
const boutons = (a: string, b: string) => `<button class="principal" data-a="quitter" data-cle="quitter-fin">${a}</button><button class="secondaire" data-a="rejouer" data-cle="rejouer">${b}</button></div>`

describe('écran de fin du combat', () => {
  it('1. victoire en anglais, 1 round et N rounds', () => {
    expect(vueFin(fin('en', 'victoire', 3))).toBe(`<div class="scene fin" lang="en"><h2>Victory</h2><p>The fight lasted 3 rounds. HP and spell slots left are saved on the sheets.</p>\n      ${boutons('Back to the party', 'Replay this fight')}`)
    expect(vueFin(fin('en', 'victoire', 1))).toContain('The fight lasted 1 round. HP')
  })
  it('2. défaite en anglais', () => {
    const h = vueFin(fin('en', 'defaite'))
    expect(h).toContain('<h2>Defeat</h2><p>No hero is left standing. HP and spell slots left are saved on the sheets.</p>')
    expect(h).toContain('Back to the party')
    expect(h).toContain('Replay this fight')
    expect(h).not.toContain('lasted')
  })
  it('3. morts : zéro, un, deux', () => {
    expect(vueFin(fin('en'))).not.toContain('died')
    const un = fin('en', 'victoire', 3, [1])
    expect(vueFin(un)).toContain(`sheets. ${noms(un, [1], 'en')}: died in the fight, the game master decides what happens next.</p>`)
    const deux = fin('en', 'defaite', 2, [0, 2])
    expect(vueFin(deux)).toContain(`${noms(deux, [0, 2], 'en')}: died in the fight`)
  })
  it('1. aucun mot français en anglais', () => {
    for (const phase of ['victoire', 'defaite'] as const) {
      const h = vueFin(fin('en', phase, 3, [1]))
      for (const x of ['Victoire', 'Défaite', 'manche', 'Retour', 'Rejouer', 'héros', 'fiches']) expect(h).not.toContain(x)
    }
  })
  it('4. en français, rendu identique à la copie de référence', () => {
    const v1 = fin('fr', 'victoire', 1)
    expect(vueFin(v1)).toBe(`<div class="scene fin"><h2>Victoire</h2><p>Le combat a duré 1 manche. PV et sorts restants sont reportés sur les fiches.</p>\n      ${boutons('Retour au groupe', 'Rejouer ce combat')}`)
    expect(vueFin(fin('fr', 'victoire', 3))).toContain('<p>Le combat a duré 3 manches. PV et')
    const d = fin('fr', 'defaite', 2, [0, 1])
    expect(vueFin(d)).toBe(`<div class="scene fin"><h2>Défaite</h2><p>Plus aucun héros n’est debout. PV et sorts restants sont reportés sur les fiches. ${noms(d, [0, 1])} : mort au combat, au meneur de décider de la suite.</p>\n      ${boutons('Retour au groupe', 'Rejouer ce combat')}`)
  })
  it('5. sans langue, c’est le français', () => {
    expect(vueFin(fin(undefined, 'victoire', 2, [1]))).toBe(vueFin(fin('fr', 'victoire', 2, [1])))
  })
  it('6. lang="en" seulement en anglais', () => {
    expect(vueFin(fin('en')).match(/lang="en"/g)).toHaveLength(1)
    expect(vueFin(fin('fr'))).not.toContain('lang=')
  })
  it('7. mêmes data-a et data-cle dans les deux langues', () => {
    const fr = vueFin(fin('fr'))
    const en = vueFin(fin('en'))
    expect(actions(en)).toEqual(['quitter', 'rejouer'])
    expect(actions(en)).toEqual(actions(fr))
    expect(cles(en)).toEqual(['quitter-fin', 'rejouer'])
    expect(cles(en)).toEqual(cles(fr))
  })
  it('l’écran apparaît par vueCombat et seulement à la fin du combat', () => {
    expect(vueCombat(fin('en'))).toContain('class="scene fin" lang="en"')
    expect(vueCombat(fin('en', 'choix'))).not.toContain('scene fin')
  })
  it('nom de héros échappé', () => {
    const v = fin('en', 'victoire', 2, [0], 'A<b>&Co')
    expect(vueFin(v)).toContain('A&#60;b&#62;&#38;Co: died')
    expect(vueFin(v)).not.toContain('<b>')
  })
  it('8. clés combat.fin.* dans les deux langues, mêmes marques', () => {
    const c = CLES.filter((x) => x.startsWith('combat.fin.'))
    for (const k of ['victoire', 'defaite', 'duree.un', 'duree.plusieurs', 'perdu', 'reportes', 'morts', 'retour', 'rejouer']) expect(c).toContain(`combat.fin.${k}`)
    for (const k of c) {
      expect(dictionnaire('en')[k], k).toBeTruthy()
      expect(marques(dictionnaire('en')[k]), k).toEqual(marques(dictionnaire('fr')[k]))
    }
  })
})

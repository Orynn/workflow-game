// Le confort sur ordinateur : l'action suivante reste visible et à sa place (docs/combat-cartes.md, « Jouer sur ordinateur »).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { attaquesDe, nouvellePartie, texteAttaque } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { menaceSur, vueCombat, type VueCombat } from '../src/ui/combat'
import { vueFiche } from '../src/ui/fiche'

const css = readFileSync('src/ui/style.css', 'utf8')

function vue(): VueCombat {
  const partie = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin'], 1)
  return { partie, actif: partie.heros[0].id, choisie: null, effort: [], emplacement: undefined, scene: null, message: '', examine: null, rapide: false, auto: [] } as unknown as VueCombat
}
const boutonFin = (v: VueCombat) => vueCombat(v).match(/<button class="([^"]*\bfin)" data-a="fin"/)?.[1]

describe('« Finir la manche »', () => {
  it('est discret tant qu’un héros a son action, puis mis en avant', () => {
    const v = vue()
    expect(boutonFin(v)).toBe('secondaire fin')
    v.partie.heros[0].action = false
    expect(boutonFin(v)).toBe('secondaire fin')
    v.partie.heros[1].action = false
    expect(boutonFin(v)).toBe('principal fin')
  })
  it('un héros à terre ne compte pas', () => {
    const v = vue()
    v.partie.heros[0].action = false
    v.partie.heros[1].pv = 0
    expect(boutonFin(v)).toBe('principal fin')
  })
  it('ne donne pas sa largeur à l’écran de fin, qui a la même classe', () => expect(css).not.toMatch(/^\s*\.fin\s*\{/m))
  it('garde une place fixe', () => {
    expect(css).toMatch(/\.commandes \.fin \{ position: absolute/)
    // Dès 900 px : sa propre colonne, à droite de la main.
    expect(css).toMatch(/\.commandes \.fin \{ position: static; grid-area: 1 \/ 4/)
  })
})

describe('la menace sur chaque héros', () => {
  const partie = () => nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin', 'gobelin'], 1)
  it('est la somme des coups annoncés contre lui', () => {
    const p = partie()
    const [g, c] = p.heros
    for (const m of p.monstres) m.intention = { attaque: 0, cible: g.id }
    const coup = Number(texteAttaque(attaquesDe(p.monstres[0])[0]))
    expect(menaceSur(p, g)).toBe(2 * coup)
    expect(menaceSur(p, c)).toBe(0)
    const html = vueCombat({ ...vue(), partie: p, actif: g.id })
    expect(html).toContain(`Menace : ${2 * coup} dégâts`)
    expect(html).toContain('Aucune menace')
  })
  it('ne compte pas un monstre qui n’agira pas, ni un monstre vaincu', () => {
    const p = partie()
    for (const m of p.monstres) m.intention = { attaque: 0, cible: p.heros[0].id }
    const une = menaceSur(p, p.heros[0]) / 2
    p.monstres[0].etats.endormi = 1 as never
    expect(menaceSur(p, p.heros[0])).toBe(une)
    p.monstres[1].pv = 0
    expect(menaceSur(p, p.heros[0])).toBe(0)
  })
})

describe('un nouveau personnage', () => {
  const nom = (html: string) => html.match(/<input id="f-nom"[^>]*>/)![0]
  it('s’ouvre sans nom, l’exemple de la classe en gris', () => {
    const f = nouvelleFiche('guerrier')
    expect(nom(vueFiche(f, { nouvelle: true }))).toContain(`value="" placeholder="${f.nom}"`)
  })
  it('garde un nom saisi, et une fiche existante garde le sien', () => {
    const f = nouvelleFiche('guerrier')
    expect(nom(vueFiche({ ...f, nom: 'Aldo' }, { nouvelle: true }))).toContain('value="Aldo"')
    expect(nom(vueFiche(f))).toContain(`value="${f.nom}"`)
    expect(nom(vueFiche(f))).not.toContain('placeholder')
  })
})

describe('l’action suivante reste à l’écran', () => {
  it('« Lancer le combat » et la troupe suivent en bas', () => expect(css).toMatch(/\.depart \{ position: sticky; bottom: 0/))
  it('les boutons d’un formulaire aussi, sur tous les écrans', () => expect(css).toMatch(/\ndialog form > \.actions, dialog > \.actions \{ position: sticky/))
})

describe('sur tablette', () => {
  const tablette = css.slice(css.indexOf('---------- Tablette'))
  it('la même table que sur ordinateur : les monstres au-dessus, les héros dessous, le tirage à droite', () => {
    expect(css).toMatch(/\.rang\.monstres\.arriere \{ grid-area: 1 \/ 1/)
    expect(css).toMatch(/\.rang\.monstres\.avant \{ grid-area: 2 \/ 1/)
    expect(css).toMatch(/\.rang\.heros\.avant \{ grid-area: 3 \/ 1/)
    expect(css).toMatch(/\.scene \{ grid-area: 1 \/ 3/)
  })
  it('debout, la scène passe entre les deux camps', () => {
    expect(tablette).toMatch(/\.scene \{ grid-area: 3 \/ 1/)
    expect(tablette).toMatch(/\.rang\.heros\.avant \{ grid-area: 4 \/ 1/)
  })
  it('les petits liens ont la taille du doigt', () => expect(tablette).toMatch(/pointer: coarse\) \{\s*\.compteurs \.lien \{ min-height: 44px/))
})

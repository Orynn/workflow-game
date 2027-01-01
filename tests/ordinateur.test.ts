// Le confort sur ordinateur : l'action suivante reste visible et à sa place (docs/combat-cartes.md, « Jouer sur ordinateur »).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { attaquesDe, nouvellePartie, texteAttaque } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { herosSuivant, menaceSur, vueCombat, type VueCombat } from '../src/ui/combat'
import { vueFiche } from '../src/ui/fiche'

const css = readFileSync('src/ui/style.css', 'utf8')

function vue(): VueCombat {
  const partie = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin'], 1)
  return { partie, actif: partie.heros[0].id, choisie: null, effort: [], emplacement: undefined, scene: null, message: '', examine: null, rapide: false, auto: [] } as unknown as VueCombat
}
const classeDe = (v: VueCombat, action: string) => vueCombat(v).match(new RegExp(`<button class="([^"]*)" data-a="${action}"`))?.[1]

describe('« Finir le tour » et « Finir la manche »', () => {
  it('« Finir la manche » est juste avant « Finir le tour », toujours discret', () => {
    const v = vue()
    for (const h of v.partie.heros) h.action = false
    expect(classeDe(v, 'fin')).toBe('secondaire fin')
    expect(vueCombat(v)).toMatch(/Finir la manche<\/button>\s*<button class="principal tour"/)
  })
  it('« Finir le tour » est mis en avant quand le héros actif a joué son action', () => {
    const v = vue()
    expect(classeDe(v, 'tour')).toBe('secondaire tour')
    v.partie.heros[1].action = false
    expect(classeDe(v, 'tour')).toBe('secondaire tour')
    v.partie.heros[0].action = false
    expect(classeDe(v, 'tour')).toBe('principal tour')
  })
  it('passe au héros debout suivant dont le tour n’est pas fini, puis à la fin de la manche', () => {
    const v = vue()
    const [a, b] = v.partie.heros.map((h) => h.id)
    expect(herosSuivant(v)).toBe(b)
    v.finis = { manche: v.partie.manche, ids: [a] }
    v.actif = b
    expect(herosSuivant(v)).toBeNull()
    expect(vueCombat(v)).toContain('<small>tour fini</small>')
    // Revenir au premier, qui a fini : le second n'a toujours pas joué.
    v.actif = a
    expect(herosSuivant(v)).toBe(b)
    v.partie.heros[1].pv = 0
    expect(herosSuivant(v)).toBeNull()
  })
  it('une nouvelle manche remet tous les tours à zéro', () => {
    const v = vue()
    v.finis = { manche: v.partie.manche, ids: v.partie.heros.map((h) => h.id) }
    v.partie.manche++
    expect(vueCombat(v)).not.toContain('tour fini')
    expect(herosSuivant(v)).toBe(v.partie.heros[1].id)
  })
  it('ne donne pas sa largeur à l’écran de fin, qui a la même classe', () => expect(css).not.toMatch(/^\s*\.fin\s*\{/m))
  it('garde une place fixe', () => {
    expect(css).toMatch(/\.commandes :is\(\.fin, \.tour\) \{ position: absolute/)
    // Dès 900 px : sa propre colonne, à droite de la main.
    expect(css).toMatch(/\.commandes \.tour \{ grid-area: 2 \/ 4/)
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

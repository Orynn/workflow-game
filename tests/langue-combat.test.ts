import { describe, expect, it } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { vueCombat, vueFinManche, type VueCombat } from '../src/ui/combat'
import { confirmation, vueJournal } from '../src/ui/dialogues'
import { nomCombattant } from '../src/ui/noms'
import { CLES, dictionnaire } from '../src/ui/textes'

const partie = () => nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc'), nouvelleFiche('magicien')], ['ogre'], 1)
const vue = (langue?: 'fr' | 'en', rapide = false): VueCombat => {
  const p = partie()
  return { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide, auto: [], langue }
}
const entete = (html: string) => html.slice(html.indexOf('<header'), html.indexOf('</header>'))
const actions = (html: string) => [...html.matchAll(/data-a="([\w-]+)"/g)].map((m) => m[1])
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()

describe('barre du haut du combat', () => {
  it('1. en anglais, aucun mot français', () => {
    const h = entete(vueCombat(vue('en')))
    for (const x of ['Party’s fate: 20 cards, 10 above 10', 'Monsters’ fate: 20 cards, 10 above 10', 'Normal speed', 'Log', 'Rules', 'SRD', 'Quit']) expect(h).toContain(x)
    for (const x of ['Destin', 'Vitesse normale', 'Journal', 'Règles', 'Quitter', 'cartes']) expect(h).not.toContain(x)
    expect(entete(vueCombat(vue('en', true)))).toContain('Fast speed')
  })
  it('1. le compte du destin suit la pioche', () => {
    const v = vue('en')
    v.partie.destin.heros = [3, 12, 15]
    expect(entete(vueCombat(v))).toContain('Party’s fate: 3 cards, 2 above 10')
  })
  it('4. en français, rendu identique à l’ancien', () => {
    const h = entete(vueCombat(vue('fr')))
    for (const x of ['<span>Destin du groupe : 20 cartes, dont 10 au-dessus de 10</span>', '<span>Destin des monstres : 20 cartes, dont 10 au-dessus de 10</span>', 'aria-pressed="false" aria-keyshortcuts="V">Vitesse normale</button>', 'data-cle="journal" aria-keyshortcuts="J">Journal</button>', 'data-cle="regles" aria-keyshortcuts="R">Règles</button>', 'data-cle="srd" aria-keyshortcuts="S">SRD</button>', 'data-cle="raccourcis" aria-keyshortcuts="?">Raccourcis</button>', 'data-cle="abandonner">Quitter</button>']) expect(h).toContain(x)
    expect(h).not.toContain('lang=')
    expect(entete(vueCombat(vue('fr', true)))).toContain('>Vitesse rapide</button>')
  })
  it('5. sans langue, c’est le français', () => {
    expect(vueCombat(vue())).toBe(vueCombat(vue('fr')))
    expect(entete(vueCombat(vue()))).toContain('Destin du groupe')
  })
  it('6. lang="en" seulement en anglais', () => {
    const h = entete(vueCombat(vue('en')))
    expect(h.match(/lang="en"/g)).toHaveLength(8)
    expect(vueCombat(vue('fr'))).not.toContain('lang="en"')
  })
  it('7. les data-a, data-cle et data-bulle ne changent pas', () => {
    const fr = vueCombat(vue('fr'))
    const en = vueCombat(vue('en'))
    expect(actions(en)).toEqual(actions(fr))
    for (const attr of ['data-cle', 'data-bulle']) expect(en.match(new RegExp(`${attr}="[^"]*"`, 'g'))).toEqual(fr.match(new RegExp(`${attr}="[^"]*"`, 'g')))
    expect(entete(en)).toContain('data-a="abandonner"')
  })
  it('hors de la barre, du pupitre et des rangs, le combat reste français', () => {
    const corps = vueCombat(vue('en')).replace(entete(vueCombat(vue('en'))), '')
    const plateau = corps.slice(0, corps.indexOf('<section class="pupitre')).replace(/<div class="scene repos">[\s\S]*?<\/p><\/div>/, '')
    // Le nom d'un héros d'exemple est traduit (tests/langue-combattants.test.ts), comme le texte sous les figures : on les retire.
    expect(plateau).toContain('<strong lang="en">Melusine</strong>')
    const sansFigures = plateau.replace(/<span class="menace".*?<\/span>/g, '').replace(/<span class="vise".*?<\/svg><\/span>/g, '').replace(/<strong lang="en">[^<]*<\/strong>/g, '').replace(/<span class="annonce"( lang="en")?>(<svg.*?<\/svg><span lang="en">.*?<\/span><\/span>|[^<]*)<\/span>/g, '')
    expect(sansFigures.replace(/<span class="nom-rang"[^>]*lang="en">[^<]*<\/span>/g, '')).not.toContain('lang="en"')
    expect(corps).toContain('End the round')
    expect(corps).not.toContain('Finir la manche')
  })
})

describe('fenêtres du combat', () => {
  it('2. « Finir la manche ? » en français, un héros ou plusieurs', () => {
    const p = partie()
    expect(vueFinManche(p)).toContain('Brunehaut, Anselme et Mélusine n’ont pas utilisé leur action. Elle sera perdue.')
    expect(vueFinManche(p, 'fr')).toBe(vueFinManche(p))
    expect(vueFinManche(p)).not.toContain('lang=')
    p.heros[0].action = p.heros[1].action = false
    expect(vueFinManche(p)).toBe('<h2 id="titre-dialogue">Finir la manche ?</h2><p>Mélusine n’a pas utilisé son action. Elle sera perdue.</p><div class="actions"><button class="secondaire" data-a="fermer">Continuer à jouer</button><button class="principal" data-a="fin-confirmee">Finir la manche</button></div>')
  })
  it('2. « Finir la manche ? » en anglais, un, deux, trois héros', () => {
    const p = partie()
    const noms = p.heros.map((h) => nomCombattant(h, 'en'))
    expect(noms).toEqual(['Brunhild', 'Anselm', 'Melusine'])
    expect(vueFinManche(p, 'en')).toContain(`${noms[0]}, ${noms[1]} and ${noms[2]} have not used their action. It will be lost.`)
    p.heros[0].action = false
    expect(vueFinManche(p, 'en')).toContain(`${noms[1]} and ${noms[2]} have not used their action.`)
    p.heros[1].action = false
    const html = vueFinManche(p, 'en')!
    expect(html).toContain(`${noms[2]} has not used their action. It will be lost.`)
    for (const x of ['End the round?', 'Keep playing', 'End the round</button>']) expect(html).toContain(x)
    expect(html).not.toMatch(/Finir|Continuer|manche/)
    expect(html.match(/lang="en"/g)).toHaveLength(4)
    expect(actions(html)).toEqual(['fermer', 'fin-confirmee'])
  })
  it('2. sans héros ayant son action : null dans les deux langues', () => {
    const p = partie()
    for (const h of p.heros) h.action = false
    expect(vueFinManche(p, 'fr')).toBeNull()
    expect(vueFinManche(p, 'en')).toBeNull()
  })
  it('2. les noms de héros sont échappés', () => {
    const p = partie()
    p.heros[0].nom = '<b>x</b>'
    expect(vueFinManche(p, 'en')).not.toContain('<b>x')
  })
  it('2. « Quitter le combat ? »', () => {
    expect(confirmation()).toBe('<h2 id="titre-dialogue">Quitter le combat ?</h2><p>Ce combat sera perdu, et les fiches gardent leurs valeurs d’avant le combat.</p><div class="actions"><button class="secondaire" data-a="fermer">Continuer à jouer</button><button class="principal" data-a="quitter">Quitter</button></div>')
    const en = confirmation('en')
    for (const x of ['Quit the combat?', 'This combat will be lost', 'Keep playing', '>Quit</button>']) expect(en).toContain(x)
    expect(en).not.toMatch(/Quitter|Continuer|le combat|Ce combat/)
    expect(actions(en)).toEqual(['fermer', 'quitter'])
    expect(en.match(/lang="en"/g)).toHaveLength(4)
  })
  it('3. cadre du journal traduit ; une ligne sans clé (combat enregistré avant le ticket #71) reste française, sous lang="fr"', () => {
    const p = partie()
    p.journal.push({ genre: 'manche', texte: 'Manche 1' } as never, { genre: 'coup', texte: 'Brunehaut touche l’ogre.', destin: { tirees: [4, 17], gardee: 17, bonus: 5, total: 22, contre: 11 } } as never)
    const fr = vueJournal(p)
    expect(fr).toContain('<h2 id="titre-dialogue">Journal du combat</h2>')
    expect(fr).toContain('data-a="fermer">Fermer</button>')
    expect(fr).toContain('<li class="manche">Manche 1</li>')
    expect(fr).toContain('<li>Brunehaut touche l’ogre. <small>Destin 4 et 17, total 22 contre 11.</small></li>')
    const en = vueJournal(p, 'en')
    expect(en).toContain('>Combat log</h2>')
    expect(en).toContain('>Close</button>')
    expect(en).toContain('<li class="manche"><span lang="fr">Manche 1</span></li>')
    expect(en).toContain('<li><span lang="fr">Brunehaut touche l’ogre.</span> <small lang="en">Fate 4 and 17, total 22 against 11.</small></li>')
    expect(fr).not.toContain('lang=')
  })
})

describe('dictionnaires du combat', () => {
  it('8. chaque clé combat.* existe dans les deux langues, avec les mêmes marques', () => {
    const clesCombat = CLES.filter((c) => c.startsWith('combat.'))
    expect(clesCombat.length).toBeGreaterThanOrEqual(19)
    for (const c of clesCombat) {
      expect(dictionnaire('en')[c], c).toBeTruthy()
      expect(marques(dictionnaire('en')[c]), c).toEqual(marques(dictionnaire('fr')[c]))
    }
  })
})

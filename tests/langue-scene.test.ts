import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CARTES } from '../src/moteur/cartes'
import { vueCombat } from '../src/ui/combat'
import { CLES, dictionnaire } from '../src/ui/textes'
import { cartePar, evenement, rendu, RESULTATS, vue, type L } from './langue-scene.rendu'

const REFERENCE: Record<string, string> = JSON.parse(readFileSync(new URL('./langue-scene.reference.json', import.meta.url), 'utf8'))
const scene = (langue: L, o: Parameters<typeof vue>[1] = {}) => vueCombat(vue(langue, o)).match(/<div class="scene[ "][\s\S]*?(?:<\/button>|<\/p>|<\/a>)<\/div>/)![0]
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
const attr = (h: string, a: string) => h.match(new RegExp(`${a}="[^"]*"`, 'g'))
const VERDICTS = { critique: 'Critical', touche: 'Hit', effleure: 'Grazed', rate: 'Miss', reussie: 'Resists', manquee: 'Fails' }

describe('scène du combat : langue', () => {
  it('1. « Round n » au repos', () => {
    expect(scene('en')).toContain('<p class="manche" lang="en">Round 2</p>')
    expect(scene('fr')).toContain('<p class="manche">Manche 2</p>')
  })
  it('2. les quatre invites', () => {
    expect(scene('en', { carte: cartePar('ennemi') })).toContain('<p role="status" lang="en">Pick a highlighted enemy.</p>')
    expect(scene('en', { carte: cartePar('allie') })).toContain('Pick a highlighted hero.')
    expect(scene('en', { carte: cartePar('aucune') })).toContain('Confirm on the card.')
    expect(scene('en')).toContain('<p role="status" lang="en">The monsters have announced their attacks. Play your heroes in any order you like.</p>')
  })
  it('3. les six verdicts', () => {
    for (const r of RESULTATS) {
      expect(scene('en', { scene: evenement(r) })).toContain(`<p class="verdict" lang="en">${VERDICTS[r]}</p>`)
      expect(scene('fr', { scene: evenement(r) })).toContain(`<p class="verdict">${{ critique: 'Critique', touche: 'Touché', effleure: 'Effleuré', rate: 'Raté', reussie: 'Résiste', manquee: 'Échec' }[r]}</p>`)
    }
  })
  it('4. le calcul : bonus négatif, nul, positif, deux cartes', () => {
    expect(scene('en', { scene: evenement('touche', [14], -2) })).toContain('<p class="calcul" lang="en">14 − 2 = 12 against 11</p>')
    expect(scene('en', { scene: evenement('touche', [14], 0) })).toContain('14 + 0 = 14 against 11')
    expect(scene('en', { scene: evenement('touche', [17], 5) })).toContain('17 + 5 = 22 against 11')
    const deux = scene('en', { scene: evenement('touche', [8, 17], 3) })
    expect(deux).toContain('8 + 3 = 11 against 11')
    expect(deux).toContain('data-perdue="true">17')
  })
  it('5. bouton « Skip »', () => {
    expect(scene('en', { scene: evenement('touche') })).toContain('<button class="secondaire" data-a="passer" data-cle="passer" aria-keyshortcuts="Space" lang="en">Skip</button>')
  })
  it('6. en français, rendu identique à la copie de référence', () => {
    const r = rendu('fr')
    expect(Object.keys(r)).toEqual(Object.keys(REFERENCE))
    for (const k of Object.keys(REFERENCE)) expect(r[k], k).toBe(REFERENCE[k])
    expect(JSON.stringify(rendu(undefined))).toBe(JSON.stringify(r))
  })
  it('anglais sans mot français, hors texte de l’événement et message', () => {
    for (const [k, h] of Object.entries(rendu('en'))) {
      if (k === 'message') continue
      const sans = h.replace(/<span lang="fr">.*?<\/span>/g, '')
      for (const x of ['Manche', 'Passer', 'contre', 'Touché', 'Choisissez', 'Raté', 'Critique', 'Confirmez', 'Effleuré', 'Échec', 'Résiste']) expect(sans, `${k} ${x}`).not.toContain(x)
    }
  })
  it('7. lang="en" sur les éléments traduits, lang="fr" sur le texte du moteur', () => {
    const h = scene('en', { scene: evenement('touche') })
    expect(h).toContain('<p><span lang="fr">Brunehaut touche l’ogre.</span></p>')
    expect(h.match(/lang="en"/g)).toHaveLength(3)
    expect(scene('fr', { scene: evenement('touche') })).not.toContain('lang=')
    const m = scene('en', { message: 'Cette cible est hors d’atteinte.' })
    expect(m).toContain('<p role="status" lang="en"><span lang="fr">Cette cible est hors d’atteinte.</span></p>')
    expect(scene('fr', { message: 'Cette cible est hors d’atteinte.' })).toBe(REFERENCE.message)
  })
  it('texte d’événement échappé', () => {
    expect(scene('en', { scene: evenement('rate', [9], 1, 'A<b>&Co') })).toContain('<span lang="fr">A&#60;b&#62;&#38;Co</span>')
    expect(scene('en', { message: '<i>x</i>' })).not.toContain('<i>')
  })
  it('8. data-res, data-a et data-cle identiques dans les deux langues', () => {
    for (const k of Object.keys(REFERENCE)) {
      const fr = rendu('fr')[k]
      const en = rendu('en')[k]
      for (const a of ['data-res', 'data-a', 'data-cle', 'role', 'class', 'data-perdue']) expect(attr(en, a), `${k} ${a}`).toEqual(attr(fr, a))
    }
  })
  it('scène sans tirage ou sans résultat', () => {
    const sans = scene('en', { scene: { genre: 'info', texte: 'Fin.', pvs: {} } as never })
    expect(sans).not.toContain('verdict')
    expect(sans).toContain('Skip')
    expect(scene('en', { scene: evenement(undefined) })).toContain('<p class="verdict" lang="en"></p>')
  })
  it('carte avec lien SRD : le lien n’est pas doublé', () => {
    const id = Object.values(CARTES).find((c) => c.srd && c.cible === 'ennemi')!.id
    const h = scene('en', { carte: id })
    expect(h).toContain('Pick a highlighted enemy.</p><button class="lien" data-a="srd-nom"')
    expect(h.match(/data-a="srd-nom"/g)).toHaveLength(1)
    expect(h.match(/lang="en"/g)).toHaveLength(3)
  })
  it('9. clés combat.scene.* dans les deux langues, mêmes marques', () => {
    const c = CLES.filter((x) => x.startsWith('combat.scene.'))
    expect(c).toHaveLength(14)
    for (const k of c) expect(marques(dictionnaire('en')[k]), k).toEqual(marques(dictionnaire('fr')[k]))
    expect(marques(dictionnaire('en')['combat.scene.calcul'])).toEqual(['{carte}', '{bonus}', '{contre}', '{signe}', '{total}'].sort())
  })
})

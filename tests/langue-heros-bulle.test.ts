import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { bulle } from '../src/ui/bulles'
import { CLES, dictionnaire } from '../src/ui/textes'
import { CLASSES, partieDe, reglages, rendu, SITUATIONS, vue } from './langue-heros-bulle.rendu'

const REFERENCE: Record<string, string> = JSON.parse(readFileSync(new URL('./langue-heros-bulle.reference.json', import.meta.url), 'utf8'))
const texte = (h: string) => h.replace(/<[^>]+>/g, ' ')
/** Le texte sans le titre (nom du héros, français) ni les morceaux marqués `lang="fr"`. */
const anglais = (h: string) => texte(h.replace(/<strong[^>]*>.*?<\/strong>/, '').replace(/<span lang="fr">.*?<\/span>/g, ''))
const FRANCAIS = /\b(niveau|Modificateurs|Encore|Mort|Inconscient|emplacements?|disponible|déplacement|réaction|rien|aucun|succès|échecs?|Attaque|dégâts|Moitié)\b/

const en = (c: Parameters<typeof rendu>[0], n: number, s: string, g: 'figure' | 'onglet' = 'figure') => rendu(c, n, s, g, 'en')

describe('infobulle d’un héros : langue', () => {
  it('1. sous-titre, lignes Attaque, Modificateurs, Emplacements, Concentration, Moitié des dégâts, Encore disponible', () => {
    const h = en('guerrier', 3, 'blesse')
    expect(h).toContain('Fighter, level 3. ')
    expect(h).toMatch(/\d+\/\d+ HP, AC \d+/)
    expect(h).toMatch(/<b>Attack:<\/b> \+\d+\. Power DC: \d+/)
    expect(h).toContain('<b>Modifiers:</b> Str. +')
    expect(h).toContain('<b>Still available:</b> action, bonus action, move, reaction')
    expect(en('clerc', 3, 'concentre')).toContain('<b>Concentration:</b>')
    expect(en('guerrier', 3, 'resistant')).toContain('<b>Half damage from:</b> fire, cold')
    expect(en('clerc', 3, 'debout')).toMatch(/<b>Spell slots:<\/b> lvl 1 ×\d+/)
    expect(en('guerrier', 3, 'temporaires')).toMatch(/\d+\/\d+ HP and 5 temporary, AC \d+/)
    expect(en('guerrier', 3, 'debout')).not.toContain('temporary')
    expect(rendu('guerrier', 3, 'temporaires', 'figure', 'fr')).toContain(' PV et 5 temporaires, CA ')
  })

  it('2. alerte : mort, inconscient avec 0, 1 et 2 échecs, rien si debout', () => {
    expect(en('guerrier', 3, 'mort')).toContain('>Dead.<')
    expect(en('guerrier', 3, 'zero0')).toContain('Unconscious: 0 successes, 0 failures. At three successes they are stable, at three failures they die. Healing brings them back up.')
    expect(en('guerrier', 3, 'zero1')).toContain('Unconscious: 1 success, 1 failure.')
    expect(en('guerrier', 3, 'zero2')).toContain('Unconscious: 2 successes, 2 failures.')
    expect(en('guerrier', 3, 'debout')).not.toContain('alerte-bulle')
    expect(rendu('guerrier', 3, 'zero1', 'figure', 'fr')).toContain('Inconscient : 1 succès, 1 échec. À trois')
    expect(rendu('guerrier', 3, 'zero2', 'figure', 'fr')).toContain('Inconscient : 2 succès, 2 échecs. À trois')
    expect(rendu('guerrier', 3, 'mort', 'figure', 'fr')).toContain('>Mort.<')
  })

  it('3. les lignes d’états suivent la langue', () => {
    const h = en('moine', 1, 'etats')
    expect(h).toContain('<b>Hindered:</b> Disadvantage on their next attack.')
    expect(h).toContain('<b>Frightened:</b> Disadvantage on their attacks.')
    expect(en('guerrier', 3, 'beni')).toContain('<b>Blessed:</b>')
    expect(rendu('moine', 1, 'etats', 'figure', 'fr')).toContain('<b>Gêné :</b> Désavantage à sa prochaine attaque.')
  })

  it('4. caractéristiques, classe, dégâts, « DC », « lvl », « none », « nothing »', () => {
    expect(en('clerc', 3, 'debout')).toContain('Cleric, level 3')
    expect(en('clerc', 3, 'debout')).toContain('Str. +')
    expect(en('clerc', 3, 'debout')).toContain('Wis. +')
    expect(en('guerrier', 3, 'debout')).not.toContain('Spell slots')
    const p = partieDe('clerc', 3)
    p.heros[0].emplacements = [0, 0, 0, 0, 0]
    expect(bulle(`figure|${p.heros[0].id}`, vue(p), reglages('en'))).toContain('<b>Spell slots:</b> none')
    expect(bulle(`figure|${p.heros[0].id}`, vue(p), reglages('fr'))).toContain('<b>Emplacements :</b> aucun')
    expect(en('guerrier', 3, 'rien')).toContain('<b>Still available:</b> nothing')
    expect(rendu('guerrier', 3, 'rien', 'figure', 'fr')).toContain('<b>Encore disponible :</b> rien')
    expect(en('clerc', 9, 'debout')).toMatch(/lvl 1 ×4, lvl 2 ×3/)
    expect(en('guerrier', 3, 'beni')).toContain('Power DC')
    expect(rendu('guerrier', 3, 'beni', 'figure', 'fr')).toContain('DD de ses pouvoirs')
  })

  it('5. en français, le rendu est identique à la copie de référence (figure et onglet)', () => {
    let n = 0
    for (const c of CLASSES) for (const niveau of [1, 9]) for (const s of Object.keys(SITUATIONS)) {
      const cle = `${c}|${niveau}|${s}`
      expect(rendu(c, niveau, s, 'figure', 'fr'), cle).toBe(REFERENCE[cle])
      expect(rendu(c, niveau, s, 'onglet', 'fr'), cle).toBe(REFERENCE[cle])
      n++
    }
    expect(n).toBe(Object.keys(REFERENCE).length)
  })

  it('5. en anglais, aucun mot français courant, pour les 12 classes et toutes les situations', () => {
    for (const c of CLASSES) for (const niveau of [1, 9]) for (const s of Object.keys(SITUATIONS)) {
      const h = anglais(en(c, niveau, s))
      expect(h, `${c} ${niveau} ${s}`).not.toMatch(FRANCAIS)
      expect(h, `${c} ${niveau} ${s}`).not.toMatch(/[éèêàçùôî«»]/)
    }
  })

  it('6. `lang="en"` sur sous-titre, alerte et lignes ; nom de carte du SRD, héros d’exemple en anglais', () => {
    const h = en('clerc', 3, 'concentre')
    expect(h).toContain('<span class="sous" lang="en">')
    expect(h).toContain('<span class="ligne" lang="en">')
    expect(h).toContain('<strong class="titre-bulle" lang="en">Anselm</strong>')
    expect(h).toContain('<b>Concentration:</b> Bless')
    expect(h).not.toContain('<span lang="fr">Bénédiction</span>')
    expect(en('clerc', 3, 'zero1')).toContain('<span class="alerte-bulle" lang="en">')
    expect(en('clerc', 3, 'debout', 'onglet')).toContain('<span class="sous" lang="en">')
    expect(rendu('clerc', 3, 'concentre', 'figure', 'fr')).not.toContain('lang=')
  })

  it('7. figure| d’un monstre suit la langue (depuis le #59) ; échappement du nom inchangé', () => {
    const p = nouvellePartie([nouvelleFiche('guerrier', 3)], ['ogre'], 3)
    const h0 = bulle(`figure|${p.monstres[0].id}`, vue(p), reglages('en'))!
    expect(h0).toContain(' HP, AC ')
    expect(bulle(`figure|${p.monstres[0].id}`, vue(p), reglages('fr'))).toContain(' PV, CA ')
    p.heros[0].nom = 'A<b>&"'
    const h = bulle(`figure|${p.heros[0].id}`, vue(p), reglages('en'))!
    expect(h).toContain('>A&#60;b&#62;&#38;&#34;</strong>')
    expect(h).not.toContain('<b>&')
    expect(bulle('figure|inconnu', vue(p), reglages('en'))).toBeNull()
    expect(bulle('onglet|inconnu', vue(p), reglages('en'))).toBeNull()
  })

  it('8. mêmes clés et mêmes {marques} en français et en anglais', () => {
    const fr = dictionnaire('fr')
    const ang = dictionnaire('en')
    const marques = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
    const cles = CLES.filter((c) => c.startsWith('bulle.heros.'))
    expect(cles.length).toBeGreaterThan(15)
    for (const cle of cles) {
      expect(ang[cle], cle).toBeTruthy()
      expect(marques(ang[cle]), cle).toBe(marques(fr[cle]))
    }
  })
})

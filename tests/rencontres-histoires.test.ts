import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composer, RENCONTRES } from '../src/moteur/monstres'
import { histoireDe, plageDe, RECITS, troupesDe } from '../src/moteur/recits'
import { monstresChoisis, terrainChoisi, vueCombatLibre } from '../src/ui/accueil'
import { charger, type Reglages } from '../src/ui/stockage'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), ...plus })
const aNiveau = (niveau: number, plus: Partial<Reglages> = {}): Reglages => {
  const base = charger()
  return { ...base, fiches: base.fiches.map((f) => ({ ...f, niveau })), ...plus }
}
const relire = (rencontre: unknown): string => {
  contenu = JSON.stringify({ rencontre })
  return charger().rencontre
}

describe('troupesDe et histoireDe', () => {
  it('cinq rencontres générales ; pour une histoire, exactement ses troupes sans boss', () => {
    expect(troupesDe('generales')).toEqual(RENCONTRES)
    expect(RENCONTRES).toHaveLength(5)
    for (const h of RECITS) {
      expect(troupesDe(h.id)).toEqual(h.rencontres)
      if (h.rencontreBoss) expect(troupesDe(h.id).map((x) => x.id)).not.toContain(h.rencontreBoss.id)
    }
  })
  it('retrouve l\'histoire de chaque troupe, rien pour un boss ou un inconnu', () => {
    for (const h of RECITS) for (const x of h.rencontres) expect(histoireDe(x.id)).toBe(h.id)
    expect(histoireDe('embuscade')).toBe('generales')
    for (const h of RECITS) if (h.rencontreBoss) expect(histoireDe(h.rencontreBoss.id)).toBeUndefined()
    expect(histoireDe('disparue')).toBeUndefined()
    expect(histoireDe('libre')).toBeUndefined()
  })
})

describe('troupe d\'histoire en combat libre', () => {
  it('monstres et terrain suivent composer, à trois niveaux, terrain vide', () => {
    const troupe = RECITS[0]!.rencontres[0]!
    for (const n of [1, 5, 14]) {
      const r = aNiveau(n, { rencontre: troupe.id, difficulte: 'élevée' })
      expect(monstresChoisis(r)).toEqual(composer(troupe, [n, n, n, n].slice(0, r.groupe.length), 'élevée'))
      expect(terrainChoisi(r)).toEqual({})
    }
  })
  it('niveau 1 devant une troupe de niveau 11 et groupe mélangé : pas d\'erreur', () => {
    const forge = RECITS.find((h) => h.id === 'forge')!.rencontres[0]!
    const bas = aNiveau(1, { rencontre: forge.id })
    expect(monstresChoisis(bas).length).toBeGreaterThan(0)
    expect(() => vueCombatLibre(bas)).not.toThrow()
    expect(vueCombatLibre(bas)).toContain('extrême')
    const base = charger()
    const melange = { ...base, rencontre: forge.id, fiches: base.fiches.map((f, i) => ({ ...f, niveau: i % 2 ? 1 : 15 })) }
    expect(() => vueCombatLibre(melange)).not.toThrow()
  })
})

describe('écran « Combat libre »', () => {
  for (const langue of ['fr', 'en'] as const) {
    it(`menu à sept choix et liste qui suit l'histoire (${langue})`, () => {
      const generales = vueCombatLibre(reglages({ langue, rencontre: 'embuscade' }))
      const menu = generales.match(/<select id="histoire-libre"[\s\S]*?<\/select>/)![0]
      expect(menu.match(/<option /g)).toHaveLength(7)
      expect(menu).toContain(langue === 'fr' ? 'niveaux 5 à 11' : 'levels 5 to 11')
      expect(generales).toContain('data-cle="r-libre"')
      for (const h of RECITS) {
        const vue = vueCombatLibre(reglages({ langue, rencontre: h.rencontres[0]!.id }))
        expect(vue).toContain(`<option value="${h.id}" selected>`)
        expect(vue).not.toContain('data-cle="r-libre"')
        expect(vue).not.toContain('data-cle="r-embuscade"')
        for (const x of h.rencontres) expect(vue).toContain(`data-cle="r-${x.id}"`)
        expect(vue.match(/data-a="rencontre"[^>]*aria-pressed="true"/g)).toHaveLength(1)
        if (h.rencontreBoss) expect(vue).not.toContain(`data-cle="r-${h.rencontreBoss.id}"`)
        expect(plageDe(h)[0]).toBeLessThan(plageDe(h)[1])
      }
    })
  }
  it('les boutons portent l\'infobulle rencontre| de leur troupe', () => {
    const id = RECITS[0]!.rencontres[0]!.id
    expect(vueCombatLibre(reglages({ rencontre: id }))).toContain(`data-bulle="rencontre|${id}"`)
  })
})

describe('relecture de la sauvegarde', () => {
  it('garde une troupe d\'histoire, écarte inconnu et boss, accepte l\'ancienne sauvegarde', () => {
    expect(relire('mare-lutins')).toBe('mare-lutins')
    expect(relire('libre')).toBe('libre')
    expect(relire('histoire-supprimee')).toBe('embuscade')
    for (const h of RECITS) if (h.rencontreBoss) expect(relire(h.rencontreBoss.id)).toBe('embuscade')
    expect(relire('pont')).toBe('pont')
    contenu = null
    expect(charger().rencontre).toBe('embuscade')
  })
})

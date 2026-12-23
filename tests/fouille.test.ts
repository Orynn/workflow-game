import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, nouvellePartie, refus } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Terrain } from '../src/moteur/terrain'
import type { Classe, Partie, Rang } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { vueCombat } from '../src/ui/combat'
import { vueRegles } from '../src/ui/regles'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

/** `carte` est la prochaine carte du destin du groupe. */
function partie(classes: Classe[], terrain: Terrain = {}, carte?: number): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 3)), ['ogre'], 1, terrain)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [] })
  for (const m of p.monstres) m.intention = null
  if (carte !== undefined) p.destin.heros = [...p.destin.heros.filter((c) => c !== carte), carte]
  return p
}
const fouille = (p: Partie, heros: string, rang: Rang) => agir(p, { type: 'fouiller', heros, rang })
const dernier = (p: Partie) => p.journal[p.journal.length - 1].texte

describe('fouille : la règle', () => {
  it('exemple 1 : la magicienne tire 9 avec +3 de Sagesse, trouve le piège de l’arrière et le désamorce', () => {
    const p = partie(['magicien', 'guerrier'], { piege: 'arriere' }, 9)
    const m = p.heros[0]
    expect(m.mods.sag).toBe(1)
    m.mods.sag = 3
    const q = fouille(p, m.id, 'arriere')
    expect(q.terrain?.piege).toBeUndefined()
    expect(dernier(q)).toContain('désamorcée')
    expect(q.heros[0].action).toBe(false)
    // le guerrier recule sans risque
    const r = agir(q, { type: 'rang', heros: q.heros[1].id })
    expect(r.heros[1].rang).toBe('arriere')
    expect(r.journal.some((e) => e.texte.startsWith('Piège'))).toBe(false)
  })

  it('le seuil est 12 : 11 échoue, 12 réussit', () => {
    const rate = fouille(partie(['magicien'], { piege: 'arriere' }, 8), 'magicien', 'arriere') // 8 + 1 = 9
    expect(rate.terrain?.piege).toBe('arriere')
    const p11 = partie(['magicien'], { piege: 'arriere' }, 10)
    p11.heros[0].mods.sag = 1
    expect(fouille(p11, 'magicien', 'arriere').terrain?.piege).toBe('arriere')
    const p12 = partie(['magicien'], { piege: 'arriere' }, 11)
    p12.heros[0].mods.sag = 1
    expect(fouille(p12, 'magicien', 'arriere').terrain?.piege).toBeUndefined()
  })

  it('exemple 2 : le piège est à l’avant, fouiller l’arrière ne dit que « rien trouvé »', () => {
    const p = partie(['clerc'], { piege: 'avant' }, 20)
    const q = fouille(p, 'clerc', 'arriere')
    expect(q.terrain?.piege).toBe('avant')
    expect(dernier(q)).toContain('rien trouvé')
  })

  it('le message est le même qu’on rate le jet, qu’on se trompe de rang ou qu’il n’y ait pas de piège', () => {
    const rate = dernier(fouille(partie(['clerc'], { piege: 'arriere' }, 1), 'clerc', 'arriere'))
    const ailleurs = dernier(fouille(partie(['clerc'], { piege: 'avant' }, 20), 'clerc', 'arriere'))
    const aucun = dernier(fouille(partie(['clerc'], {}, 20), 'clerc', 'arriere'))
    expect(ailleurs).toBe(rate)
    expect(aucun).toBe(rate)
  })

  it('l’événement d’échec ne porte ni carte tirée, ni cible, ni résultat qui trahirait le jet', () => {
    for (const [terrain, carte] of [[{ piege: 'arriere' as Rang }, 1], [{ piege: 'avant' as Rang }, 20], [{}, 20]] as const) {
      const e = fouille(partie(['clerc'], terrain, carte), 'clerc', 'arriere').journal.at(-1)!
      expect(e.destin).toBeUndefined()
      expect(e.resultat).toBeUndefined()
      expect(e.cible).toBeUndefined()
      expect(e.genre).toBe('info')
    }
  })

  it('la pioche du destin avance de la même façon avec ou sans piège', () => {
    const avec = fouille(partie(['clerc'], { piege: 'arriere' }, 20), 'clerc', 'arriere')
    const sans = fouille(partie(['clerc'], {}, 20), 'clerc', 'arriere')
    expect(avec.destin.heros).toEqual(sans.destin.heros)
  })

  it('un jet réussi sur le mauvais rang ne trouve rien et garde le piège', () => {
    const q = fouille(partie(['clerc'], { piege: 'avant' }, 20), 'clerc', 'arriere')
    expect(q.terrain?.piege).toBe('avant')
  })

  it('dépense l’action, pas le déplacement ni l’action bonus', () => {
    const q = fouille(partie(['guerrier'], {}), 'guerrier', 'avant')
    expect(q.heros[0].action).toBe(false)
    expect(q.heros[0].mouvement).toBe(true)
    expect(q.heros[0].bonus).toBe(true)
  })

  it('refusée sans action, sans modifier la partie', () => {
    const q = fouille(partie(['guerrier'], {}), 'guerrier', 'avant')
    expect(refus(q, { type: 'fouiller', heros: 'guerrier', rang: 'arriere' })).toMatch(/Action déjà utilisée/)
    expect(() => fouille(q, 'guerrier', 'arriere')).toThrow()
    expect(q.journal.filter((e) => e.texte.includes('fouille'))).toHaveLength(1)
  })

  it('refusée pour un héros à terre et pour un rang inconnu', () => {
    const p = partie(['guerrier'], {})
    expect(refus(p, { type: 'fouiller', heros: 'guerrier', rang: 'milieu' as Rang })).toBe('Rang inconnu.')
    p.heros[0].pv = 0
    expect(refus(p, { type: 'fouiller', heros: 'guerrier', rang: 'avant' })).toMatch(/inconscient/)
  })

  it('fonctionne sans terrain (partie enregistrée avant le terrain)', () => {
    const p = partie(['guerrier'], {})
    delete p.terrain
    expect(dernier(fouille(p, 'guerrier', 'arriere'))).toContain('rien trouvé')
  })

  it('un piège désamorcé ne se déclenche plus, même sans fouille réussie ensuite', () => {
    const p = partie(['guerrier', 'magicien'], { piege: 'arriere' }, 20)
    p.heros[1].mods.sag = 3
    const q = fouille(p, p.heros[1].id, 'arriere')
    const r = agir(q, { type: 'rang', heros: q.heros[0].id })
    expect(r.heros[0].rang).toBe('arriere')
    expect(r.journal.some((e) => e.texte.startsWith('Piège'))).toBe(false)
  })

  it('rejoue à l’identique avec la même graine', () => {
    const f = () => fouille(partie(['clerc'], { piege: 'arriere' }), 'clerc', 'arriere').journal.map((e) => e.texte)
    expect(f()).toEqual(f())
  })
})

describe('fouille : interface', () => {
  const vue = (p: Partie) => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] }) as never

  it('deux boutons au clavier, identiques avec ou sans piège', () => {
    const a = vueCombat(vue(partie(['guerrier'], { piege: 'arriere' })))
    const b = vueCombat(vue(partie(['guerrier'], {})))
    expect(a).toBe(b)
    expect(a).toContain('data-a="fouiller" data-id="avant"')
    expect(a).toContain('data-a="fouiller" data-id="arriere"')
    expect(a.toLowerCase()).not.toContain('piège')
  })

  it('les boutons sont grisés sans action', () => {
    const p = partie(['guerrier'], {})
    p.heros[0].action = false
    expect(vueCombat(vue(p))).toMatch(/data-a="fouiller"[^>]*aria-disabled="true"/)
  })

  it('infobulle et règles en bref l’expliquent', () => {
    const p = partie(['guerrier'], {})
    expect(bulle('aide|fouiller-arriere', vue(p), { auto: [], langue: 'fr' } as never)).toMatch(/12/)
    expect(vueRegles()).toContain('fouiller')
  })
})

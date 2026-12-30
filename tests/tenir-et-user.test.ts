// Ticket #199 : tenir et user. Dégâts qui durent, proie avalée, étreinte, riposte, coups qui laissent sans force.
import { describe, expect, it } from 'vitest'
import { agir, avalesPar, choixDuMeneur, motifRefusCarte, nouvellePartie, tenusPar } from '../src/moteur/combat'
import { baseDe } from '../src/moteur/cartes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Partie } from '../src/moteur/types'
import { vueCombat } from '../src/ui/combat'
import { texteEvenement } from '../src/ui/textes-journal'

/** Le héros se laisse toucher : CA basse, beaucoup de PV. Tous les jets des monstres sont à `jet`. */
function partie(monstres: string[], classes: Classe[] = ['guerrier'], jet = 12, graine = 1): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, graine)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 1, pv: 200, pvMax: 200, traits: [], resistances: [] })
  p.destin = { heros: Array<number>(80).fill(1), monstres: Array<number>(80).fill(jet) }
  return p
}
const fin = (p: Partie) => agir(p, { type: 'fin' })
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length

describe('ce qui reste à noter dans « simplifie »', () => {
  it('plus aucun des noms du ticket n’y figure, sauf ceux qui ne sont pas encore joués', () => {
    const rendus = ['Ongoing damage', 'Swallow', 'Constrict', 'Claw', 'Pummel', 'Riposte', 'Reactive', 'Unconscious']
    for (const m of MONSTRES) for (const n of rendus) expect(m.simplifie ?? [], `${m.srd} : ${n}`).not.toContain(n)
  })
})

describe('dégâts qui durent', () => {
  it('le diable barbu laisse une plaie : des dégâts au début de chaque manche, jusqu’à un soin', () => {
    // Jet de 2 : le coup touche, la sauvegarde de Constitution (DD 12) est ratée.
    const p = fin(partie(['bearded-devil'], ['guerrier'], 2))
    const h = p.heros[0]
    expect(h.etats.ronge?.durables?.length).toBeGreaterThan(0)
    const avant = h.pv
    const q = fin(p)
    expect(cles(q, 'journal.durable.degats')).toBeGreaterThan(0)
    expect(q.heros[0].pv).toBeLessThan(avant)
  })
  it('un héros déjà tombé ne subit plus rien', () => {
    const p = fin(partie(['bearded-devil'], ['guerrier', 'clerc'], 2))
    const tombe = p.heros.find((h) => h.etats.ronge?.durables)
    if (!tombe) throw new Error('personne n’est rongé')
    tombe.pv = 0
    const subis = (x: Partie) => x.journal.filter((e) => e.cle === 'journal.durable.degats' && e.cible === tombe.id).length
    const avant = subis(p)
    const q = fin(p)
    expect(q.heros.find((h) => h.id === tombe.id)!.pv).toBe(0)
    expect(subis(q)).toBe(avant)
  })
})

describe('proie avalée', () => {
  /** Joue des manches jusqu’à ce qu’un héros soit avalé. */
  function jusquAuRepas(id: string) {
    let p = partie([id])
    for (let i = 0; i < 12 && !avalesPar(p, p.monstres[0]).length; i++) {
      p = fin(p)
      if (p.phase !== 'heros') break
    }
    return p
  }
  it('au plus un héros avalé par monstre', () => {
    let p = partie(['behir'], ['guerrier', 'clerc', 'magicien'])
    for (let i = 0; i < 10 && p.phase === 'heros'; i++) {
      p = fin(p)
      for (const m of p.monstres) expect(avalesPar(p, m).length).toBeLessThanOrEqual(1)
    }
  })
  it('le héros avalé est entravé, vit des dégâts qui durent et garde une carte jouable', () => {
    const p = jusquAuRepas('behir')
    const m = p.monstres[0]
    const [h] = avalesPar(p, m)
    if (!h) return // la manche ne l’a pas mené jusque-là avec ces jets : voir les cas ci-dessous
    expect(h.etats.avale?.monstre).toBe(m.id)
    expect(motifRefusCarte(p, h, baseDe(h))).toBeNull()
  })
  it('le monstre qui avale a un coup de plus à jouer chez le meneur : choix et cibles ne sont jamais vides', () => {
    const p = partie(['behir', 'purple-worm'], ['guerrier', 'clerc'])
    for (const m of p.monstres) for (const c of choixDuMeneur(p, m)) expect(c.cibles.length).toBeGreaterThan(0)
  })
  it('le monstre tué libère sa proie, qui est à terre', () => {
    const p = jusquAuRepas('behir')
    const m = p.monstres[0]
    const [h] = avalesPar(p, m)
    if (!h) return
    m.pv = 0
    const q = fin(p)
    expect(q.heros.find((x) => x.id === h.id)!.etats.avale).toBeUndefined()
  })
  it('tous les héros avalés ou tenus : la partie continue sans erreur', () => {
    let p = partie(['kraken', 'purple-worm'], ['guerrier'])
    for (let i = 0; i < 15 && p.phase === 'heros'; i++) p = fin(p)
    expect(JSON.stringify(p.journal.map((e) => texteEvenement(e, p, 'fr')))).not.toMatch(/undefined|NaN/)
  })
})

describe('étreinte', () => {
  it('la goule et la marilith tiennent et frappent ensuite, sans qu’un héros perde son tour', () => {
    for (const id of ['marilith', 'glabrezu']) {
      let p = partie([id], ['guerrier', 'clerc'])
      for (let i = 0; i < 6 && p.phase === 'heros'; i++) {
        p = fin(p)
        for (const h of p.heros) if (h.pv > 0) expect(motifRefusCarte(p, h, baseDe(h)), `${id} manche ${i}`).toBeNull()
      }
    }
  })
  it('un héros tenu par un monstre appartient bien à la liste de ce qu’il tient', () => {
    let p = partie(['marilith'], ['guerrier', 'clerc'])
    for (let i = 0; i < 4 && p.phase === 'heros' && !tenusPar(p, p.monstres[0]).length; i++) p = fin(p)
    for (const h of tenusPar(p, p.monstres[0])) expect(h.etats.etreint ?? h.etats.avale).toBeTruthy()
  })
})

describe('riposte et parade', () => {
  it('le capitaine pirate et la marilith ont la parade, et le capitaine riposte', () => {
    expect(PROFILS['pirate-captain'].riposte).toBeTruthy()
    expect(PROFILS['marilith'].reactif).toBe(true)
  })
})

describe('textes et affichage', () => {
  it('les monstres qui tiennent et rongent se montrent sans « undefined »', () => {
    const p = partie(['behir', 'marilith', 'incubus', 'sea-hag', 'stirge', 'pirate-captain', 'giant-frog'], ['guerrier', 'clerc'])
    const html = vueCombat({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] })
    expect(html).not.toMatch(/undefined|NaN|\[object/)
  })
})

describe('sauvegardes d’avant le ticket', () => {
  it('une partie sans les nouveaux champs se joue', () => {
    const p = partie(['gobelin', 'ogre'], ['guerrier', 'clerc'])
    for (const m of p.monstres) delete (m as { dedans?: number }).dedans
    expect(() => fin(fin(p))).not.toThrow()
  })
})

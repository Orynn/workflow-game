import { describe, expect, it } from 'vitest'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { CLASSES_DEPART as CLASSES } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { appliquerReflexes, reactionAuto, seuilCarte, seuilSort } from '../src/moteur/reflexes'
import type { Classe, Partie } from '../src/moteur/types'

/** Un archer (ou un ogre) touche la cible ; chaque héros a les cartes données. */
function coup(mains: Partial<Record<Classe, string[]>>, cible: Classe, o: { tirage?: number; monstre?: string; pv?: number; emplacements?: [number, number] } = {}): Partie {
  const p = nouvellePartie((Object.keys(mains) as Classe[]).map((c) => nouvelleFiche(c)), [o.monstre ?? 'gobelin-archer'], 1)
  for (const h of p.heros) {
    Object.assign(h, { pioche: [], defausse: [], main: mains[h.classe]!.map((carte, i) => ({ uid: `${h.id}${i}`, carte })) })
    if (h.classe === cible && o.pv) h.pv = o.pv
    if (o.emplacements && h.classe === 'magicien') h.emplacements = o.emplacements
  }
  p.monstres[0].intention = { attaque: o.monstre === 'ogre' ? 1 : 0, cible }
  p.destin.monstres = [o.tirage ?? 15]
  const q = agir(p, { type: 'fin' })
  expect(q.phase).toBe('reaction')
  return q
}
/** La carte a servi (elle peut avoir été repiochée depuis). */
const aJoue = (p: Partie, nom: string) => p.journal.some((e) => e.texte.startsWith('Réaction automatique') && e.texte.includes(nom))
const h = (p: Partie, c: Classe) => p.heros.find((x) => x.classe === c)!

describe('réactions automatiques', () => {
  it('ne décide rien pour un héros en manuel', () => {
    const p = coup({ guerrier: ['parade'] }, 'guerrier')
    expect(reactionAuto(p, [])).toBeNull()
    expect(appliquerReflexes(p, ['magicien'])).toBe(p)
  })
  it('joue la carte et poursuit la manche sans s’arrêter', () => {
    const p = appliquerReflexes(coup({ guerrier: ['parade'] }, 'guerrier'), ['guerrier'])
    expect(p).toMatchObject({ phase: 'heros', manche: 2 })
    expect(h(p, 'guerrier')).toMatchObject({ pv: 28 })
    expect(aJoue(p, 'Parade')).toBe(true)
  })
  it('garde la carte contre un coup faible, sauf s’il ferait tomber le héros', () => {
    const faible = { tirage: 10 } // 14 contre 18 : effleure, 2 dégâts
    const p = appliquerReflexes(coup({ guerrier: ['parade'] }, 'guerrier', faible), ['guerrier'])
    expect(h(p, 'guerrier')).toMatchObject({ pv: 26 })
    expect(aJoue(p, 'Parade')).toBe(false)
    const q = appliquerReflexes(coup({ guerrier: ['parade'] }, 'guerrier', { ...faible, pv: 2 }), ['guerrier'])
    expect(h(q, 'guerrier')).toMatchObject({ pv: 2 })
    expect(aJoue(q, 'Parade')).toBe(true)
  })
  it('n’use un sort que pour 5 PV ou une chute évitée', () => {
    const economise = appliquerReflexes(coup({ magicien: ['bouclier'] }, 'magicien'), ['magicien']) // 5 dégâts ramenés à 2
    expect(h(economise, 'magicien')).toMatchObject({ pv: 15, emplacements: [4, 2] })
    const gros = appliquerReflexes(coup({ magicien: ['bouclier'] }, 'magicien', { monstre: 'ogre', tirage: 12 }), ['magicien']) // 11 ramenés à 5
    expect(h(gros, 'magicien')).toMatchObject({ pv: 15, emplacements: [3, 2] })
    const sauve = appliquerReflexes(coup({ magicien: ['bouclier'] }, 'magicien', { pv: 4 }), ['magicien'])
    expect(h(sauve, 'magicien')).toMatchObject({ pv: 2, emplacements: [3, 2] })
  })
  it('n’use un emplacement supérieur que pour éviter une chute', () => {
    const o = { monstre: 'ogre', tirage: 12, emplacements: [0, 1] as [number, number] }
    expect(h(appliquerReflexes(coup({ magicien: ['bouclier'] }, 'magicien', o), ['magicien']), 'magicien')).toMatchObject({ pv: 9, emplacements: [0, 1] })
    expect(h(appliquerReflexes(coup({ magicien: ['bouclier'] }, 'magicien', { ...o, pv: 8 }), ['magicien']), 'magicien')).toMatchObject({ pv: 3, emplacements: [0, 0] })
  })
  it('préfère une carte gratuite à un sort', () => {
    const p = appliquerReflexes(coup({ guerrier: ['interposition'], magicien: ['bouclier'] }, 'magicien', { monstre: 'ogre', tirage: 12 }), ['guerrier', 'magicien'])
    expect(h(p, 'magicien')).toMatchObject({ pv: 16, emplacements: [4, 2] })
    expect(aJoue(p, 'Interposition')).toBe(true)
  })
  it('demande au joueur si seul un héros en manuel peut encore réagir', () => {
    const p = coup({ guerrier: ['interposition'], magicien: ['bouclier'] }, 'magicien')
    expect(reactionAuto(p, ['magicien'])).toBeNull()
    expect(reactionAuto(p, ['guerrier'])).toMatchObject({ type: 'reagir', heros: 'guerrier' })
  })
  it('demande une plus grande économie aux héros qui ont beaucoup de PV', () => {
    expect([28, 100, 200].map(seuilCarte)).toEqual([3, 5, 10])
    expect([28, 100, 200].map(seuilSort)).toEqual([5, 8, 16])
  })
  it('une partie entière en automatique ne demande jamais de réaction', () => {
    for (let g = 0; g < 20; g++) {
      let p = nouvellePartie(CLASSES.map((c) => nouvelleFiche(c)), ['ogre', 'chef-gobelin', 'gobelin-archer', 'loup'], g)
      while (p.phase === 'heros') p = appliquerReflexes(agir(p, choisir(p)), CLASSES)
      expect(['victoire', 'defaite']).toContain(p.phase)
    }
  })
})

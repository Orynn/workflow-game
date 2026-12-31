// Ticket #212 : le type de coup des armes (tranchant, perforant, contondant), la division des gelées (Split)
// et les monstres qui ne craignent que le tranchant ou que le perforant.
import { describe, expect, it } from 'vitest'
import { ARMES, decrireBase } from '../src/moteur/armes'
import { CARTES } from '../src/moteur/cartes'
import { agir, nouvellePartie, refus } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, MONSTRES_MAX, PROFILS } from '../src/moteur/monstres'
import { defDepuisProfil } from '../src/moteur/monstres-maison'
import { carteDuSort } from '../src/moteur/sorts'
import type { Classe, Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { particularites, vueCombat, type VueCombat } from '../src/ui/combat'
import { texteEvenement } from '../src/ui/textes-journal'

/** Un héros solide qui tient la carte voulue ; les cartes du destin sont fixes. */
function partie(monstres: string[], carte: string, classe: Classe = 'guerrier', niveau = 1): Partie {
  // Niveau 1 : un seul coup par carte d'arme, donc une seule division à compter.
  const p = nouvellePartie([nouvelleFiche(classe, niveau)], monstres, 1)
  Object.assign(p.heros[0], { main: [{ uid: 'c1', carte }], pioche: [], defausse: [], ca: 30, pv: 900, pvMax: 900, traits: [], resistances: [] })
  p.destin = { heros: Array<number>(40).fill(10), monstres: Array<number>(40).fill(2) }
  return p
}
const jouer = (p: Partie, cible = 'm0', emplacement?: number) => {
  const a = { type: 'carte' as const, heros: p.heros[0].id, uid: 'c1', cible, emplacement }
  const motif = refus(p, a)
  if (motif) throw new Error(`refusé : ${motif}`)
  return agir(p, a)
}
const debout = (p: Partie) => p.monstres.filter((m) => m.pv > 0)
const total = (p: Partie) => p.monstres.reduce((s, m) => s + m.pv, 0)

describe('type de coup des armes', () => {
  it('chaque arme en a un, lu dans la table des armes du SRD', () => {
    const attendu: Record<string, string> = {
      gourdin: 'contondant', dague: 'perforant', massue: 'contondant', hachette: 'tranchant', javeline: 'perforant', 'marteau-leger': 'contondant', masse: 'contondant', baton: 'contondant',
      serpe: 'tranchant', lance: 'perforant', flechette: 'perforant', 'arbalete-legere': 'perforant', 'arc-court': 'perforant', fronde: 'contondant', 'hache-bataille': 'tranchant',
      fleau: 'contondant', coutille: 'tranchant', 'grande-hache': 'tranchant', espadon: 'tranchant', hallebarde: 'tranchant', 'lance-cavalerie': 'perforant', 'epee-longue': 'tranchant',
      maillet: 'contondant', morgenstern: 'perforant', pique: 'perforant', rapiere: 'perforant', cimeterre: 'tranchant', 'epee-courte': 'perforant', trident: 'perforant',
      'marteau-guerre': 'contondant', 'pic-guerre': 'perforant', fouet: 'tranchant', sarbacane: 'perforant', 'arbalete-poing': 'perforant', 'arbalete-lourde': 'perforant',
      'arc-long': 'perforant', mousquet: 'perforant', pistolet: 'perforant',
    }
    expect(Object.fromEntries(Object.entries(ARMES).map(([id, a]) => [id, a.coup]))).toEqual(attendu)
  })
  it('le type de dégâts ne change pas : le coup s’y ajoute', () => {
    expect(ARMES['epee-longue'].degats).toBe('arme')
    expect(ARMES.gourdin.degats).toBe('contondant')
    expect(CARTES['a-epee-longue'].attaque).toMatchObject({ degats: 'arme', coup: 'tranchant' })
    expect(CARTES['a-lance'].attaque).toMatchObject({ degats: 'arme', coup: 'perforant' })
    expect(CARTES['a-gourdin'].attaque).toMatchObject({ degats: 'contondant', coup: 'contondant' })
  })
  it('la fiche de l’arme le dit', () => {
    expect(decrireBase({ classe: 'guerrier', arme: 'epee-longue' })).toContain('Coup tranchant.')
    expect(decrireBase({ classe: 'guerrier', arme: 'lance' })).toContain('Coup perforant.')
    expect(decrireBase({ classe: 'guerrier', arme: 'gourdin' })).toContain('Coup contondant.')
  })
  it('les monstres du SRD ont le type de coup de leurs attaques', () => {
    const l = (srd: string) => MONSTRES.find((m) => m.srd === srd)!.attaques.map((a) => a.coup)
    expect(l('Ettin')).toContain('tranchant')
    expect(new Set(l('Guard'))).toEqual(new Set(['perforant']))
    expect(l('Stone Giant')).toContain('contondant')
  })
  it('l’infobulle d’une carte d’arme le dit, en français et en anglais', () => {
    const p = partie(['gobelin'], 'a-epee-longue')
    const v: VueCombat = { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] }
    const reglages = (langue: 'fr' | 'en') => ({ fiches: [], groupe: [], rencontre: 'pont', difficulte: 'modérée', libre: [], partie: null, depart: null, rapide: false, langue, auto: [] }) as never
    const cle = `carte|${p.heros[0].id}|c1`
    expect(JSON.stringify(bulle(cle, v, reglages('fr')))).toMatch(/coup tranchant/)
    expect(JSON.stringify(bulle(cle, v, reglages('en')))).toMatch(/slashing blow/)
  })
})

describe('division des gelées', () => {
  it('le SRD donne la division au pouding noir et à la gelée ocre, avec son seuil', () => {
    expect(PROFILS['ochre-jelly'].divise).toEqual({ seuil: 10, types: ['tranchant', 'foudre'], fois: 2 })
    expect(PROFILS['black-pudding'].divise).toEqual({ seuil: 10, types: ['tranchant', 'foudre'], fois: 2 })
    expect(MONSTRES.filter((m) => m.divise).map((m) => m.id).sort()).toEqual(['black-pudding', 'ochre-jelly'])
    for (const id of ['ochre-jelly', 'black-pudding']) expect(PROFILS[id].simplifie ?? []).not.toContain('Split')
  })
  it('un coup tranchant la divise : un double au même rang, avec la moitié des PV, sans PV de plus', () => {
    const p = partie(['ochre-jelly'], 'a-epee-longue')
    const avant = total(p)
    const q = jouer(p)
    expect(debout(q)).toHaveLength(2)
    expect(q.monstres.map((m) => m.pv)).toEqual([26, 26])
    expect(total(q)).toBe(avant)
    expect(q.monstres[1].rang).toBe(q.monstres[0].rang)
    expect(q.monstres[1].profil).toBe('ochre-jelly')
  })
  it('les PV impairs : les deux moitiés sont arrondies vers le bas', () => {
    const p = partie(['ochre-jelly'], 'a-epee-longue')
    p.monstres[0].pv = 31
    const q = jouer(p)
    expect(q.monstres.map((m) => m.pv)).toEqual([15, 15])
  })
  it('un coup d’un autre type divise au moment où le monstre passe à la moitié de ses PV, une seule fois', () => {
    const p = partie(['ochre-jelly'], 'a-maillet')
    p.monstres[0].pv = 27
    const q = jouer(p)
    expect(debout(q)).toHaveLength(2)
    expect(q.monstres[0].pv).toBe(q.monstres[1].pv)
    const r = partie(['ochre-jelly'], 'a-maillet')
    r.monstres[0].pv = 26
    expect(jouer(r).monstres).toHaveLength(1)
  })
  it('deux divisions de suite au plus : chaque moitié est d’une taille de moins', () => {
    const p = partie(['ochre-jelly'], 'a-epee-longue')
    p.monstres[0].divisions = 1
    const q = jouer(p)
    expect(q.monstres.map((m) => m.divisions)).toEqual([2, 2])
    q.heros[0].main = [{ uid: 'c1', carte: 'a-epee-longue' }]
    q.heros[0].action = true
    q.monstres[0].pv = 40
    expect(jouer(q).monstres).toHaveLength(2)
  })
  it('le double n’agit qu’à la manche suivante, comme un renfort', () => {
    const q = jouer(partie(['ochre-jelly'], 'a-epee-longue'))
    expect(q.monstres[1].arrivee).toBe(q.manche)
    expect(q.monstres[0].arrivee).toBeUndefined()
  })
  it('un coup contondant ou perforant ne divise pas', () => {
    for (const carte of ['a-maillet', 'a-lance']) {
      const q = jouer(partie(['ochre-jelly'], carte))
      expect(q.monstres, carte).toHaveLength(1)
      expect(q.monstres[0].pv, carte).toBeLessThan(52)
    }
  })
  it('la foudre la divise aussi', () => {
    const carte = carteDuSort('Lightning Bolt')!
    const q = jouer(partie(['ochre-jelly'], carte, 'magicien', 5), 'm0', 3)
    expect(debout(q)).toHaveLength(2)
    expect(total(q)).toBe(52)
  })
  it('une zone de foudre divise chaque monstre touché, une fois', () => {
    const carte = carteDuSort('Lightning Bolt')!
    const q = jouer(partie(['ochre-jelly', 'ochre-jelly'], carte, 'magicien', 5), 'm0', 3)
    expect(debout(q)).toHaveLength(4)
    expect(q.journal.filter((e) => e.cle === 'journal.divise')).toHaveLength(2)
  })
  it('un coup tranchant et du feu : la part tranchante divise, la part de feu blesse', () => {
    const p = partie(['ochre-jelly'], 'a-epee-longue')
    p.heros[0].equipement.lame = 'langue-feu'
    const q = jouer(p)
    expect(debout(q)).toHaveLength(2)
    expect(total(q)).toBeLessThan(52)
    expect(q.monstres[0].pv + q.monstres[1].pv).toBe(total(q))
  })
  it('un monstre que le coup achève ne se divise pas', () => {
    const p = partie(['ochre-jelly'], 'a-epee-longue')
    p.heros[0].equipement.lame = 'langue-feu'
    p.monstres[0].pv = 1
    const q = jouer(p)
    expect(q.monstres).toHaveLength(1)
    expect(q.monstres[0].pv).toBe(0)
    expect(q.journal.some((e) => e.cle === 'journal.divise')).toBe(false)
  })
  it('pas de division sous le seuil de 10 PV', () => {
    const p = partie(['ochre-jelly'], 'a-epee-longue')
    p.monstres[0].pv = 9
    const q = jouer(p)
    expect(q.monstres).toHaveLength(1)
    const r = partie(['ochre-jelly'], 'a-epee-longue')
    r.monstres[0].pv = 10
    expect(jouer(r).monstres.map((m) => m.pv)).toEqual([5, 5])
  })
  it('un coup raté ne divise pas', () => {
    const p = partie(['ochre-jelly'], 'a-epee-longue')
    p.destin.heros = Array<number>(40).fill(1)
    expect(jouer(p).monstres).toHaveLength(1)
  })
  it('à 8 monstres debout, pas de division, et le journal le dit', () => {
    const p = partie(Array<string>(MONSTRES_MAX).fill('ochre-jelly'), 'a-epee-longue')
    const q = jouer(p)
    expect(q.monstres).toHaveLength(MONSTRES_MAX)
    expect(q.journal.some((e) => e.cle === 'journal.divise.plein')).toBe(true)
    expect(q.journal.some((e) => e.cle === 'journal.divise')).toBe(false)
  })
  it('à 7 monstres debout, la division a lieu et en fait 8', () => {
    const q = jouer(partie(Array<string>(MONSTRES_MAX - 1).fill('ochre-jelly'), 'a-epee-longue'))
    expect(debout(q)).toHaveLength(MONSTRES_MAX)
  })
  it('le journal nomme le monstre et les PV de chaque moitié, en français et en anglais', () => {
    const q = jouer(partie(['ochre-jelly'], 'a-epee-longue'))
    const e = q.journal.find((x) => x.cle === 'journal.divise')!
    expect(e.texte).toBe('Gelée ocre 1 se divise : 26 PV pour Gelée ocre 1, 26 PV pour Gelée ocre 2, qui agira à la manche suivante.')
    expect(texteEvenement(e, q, 'en')).toBe('Ochre Jelly 1 splits: 26 HP for Ochre Jelly 1, 26 HP for Ochre Jelly 2, which will act next round.')
  })
  it('la fiche et l’infobulle du monstre disent « se divise », en français et en anglais', () => {
    expect(particularites(PROFILS['ochre-jelly'], undefined, 'fr').join(' | ')).toMatch(/Se divise : un coup tranchant ou foudre, ou le passage à la moitié de ses PV/)
    expect(particularites(PROFILS['ochre-jelly'], undefined, 'en').join(' | ')).toMatch(/Splits: a slashing or lightning blow/)
    const p = partie(['ochre-jelly'], 'a-epee-longue')
    const v: VueCombat = { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] }
    const reglages = (langue: 'fr' | 'en') => ({ fiches: [], groupe: [], rencontre: 'pont', difficulte: 'modérée', libre: [], partie: null, depart: null, rapide: false, langue, auto: [] }) as never
    expect(JSON.stringify(bulle('figure|m0', v, reglages('fr')))).toMatch(/Se divise/)
    expect(JSON.stringify(bulle('figure|m0', v, reglages('en')))).toMatch(/Splits/)
    // Les deux moitiés sont marquées « Divisé », jamais « Invoqué ».
    const q = jouer(p)
    for (const [langue, mot] of [['fr', 'Divisé'], ['en', 'Split']] as const) expect(vueCombat({ ...v, partie: q, langue }).split(`>${mot}<`)).toHaveLength(3)
  })
  it('la division n’a rien à choisir : elle se fait toute seule, aussi en mode meneur', () => {
    const p = partie(['ochre-jelly'], 'a-epee-longue')
    p.meneur = true
    expect(debout(jouer(p))).toHaveLength(2)
  })
})

describe('monstres qui ne craignent que certains coups', () => {
  it('seuls cinq monstres du SRD ont un coup nommé, et plus aucun ne note « Slashing or Piercing only »', () => {
    expect(MONSTRES.filter((m) => m.coups).map((m) => m.id).sort()).toEqual(['awakened-shrub', 'awakened-tree', 'black-pudding', 'ochre-jelly', 'treant'])
    expect(MONSTRES.filter((m) => m.simplifie?.includes('Slashing or Piercing only'))).toEqual([])
  })
  it('le pouding noir est immunisé contre le tranchant seulement', () => {
    const perdus = (carte: string) => 68 - jouer(partie(['black-pudding'], carte)).monstres.reduce((s, m) => s + m.pv, 0)
    expect(perdus('a-coutille')).toBe(0)
    expect(perdus('a-pique')).toBeGreaterThan(0)
  })
  it('la faveur « attaque irrésistible » ignore les résistances, pas l’immunité de coup', () => {
    const perdus = (carte: string, monstre: string, pvMax: number) => {
      const p = partie([monstre], carte)
      p.heros[0].traits = ['irresistible']
      return pvMax - jouer(p).monstres.reduce((s, m) => s + m.pv, 0)
    }
    expect(perdus('a-coutille', 'black-pudding', 68)).toBe(0)
    expect(perdus('a-pique', 'treant', 138)).toBe(perdus('a-coutille', 'treant', 138))
  })
  it('le tréant résiste au perforant, pas au tranchant', () => {
    const pv = (carte: string) => jouer(partie(['treant'], carte)).monstres[0].pv
    const tranchant = 138 - pv('a-coutille')
    const perforant = 138 - pv('a-pique')
    expect(perforant).toBe(Math.floor(tranchant / 2))
  })
  it('une attaque d’arme sans type de coup prend celui de l’arme tenue (une carte d’avant le ticket)', () => {
    const p = partie(['black-pudding'], 'a-coutille')
    const { coup, ...ancienne } = CARTES['a-coutille'].attaque!
    expect(coup).toBe('tranchant')
    CARTES['a-coutille'].attaque = ancienne
    try {
      p.heros[0].arme = 'gourdin'
      expect(jouer(p).monstres.reduce((s, m) => s + m.pv, 0)).toBeLessThan(68)
    } finally {
      CARTES['a-coutille'].attaque = { ...ancienne, coup }
    }
  })
})

describe('anciens combats et monstres maison', () => {
  it('un monstre maison copié d’une gelée s’ouvre sans erreur et ne se divise pas', () => {
    const r = defDepuisProfil(PROFILS['ochre-jelly'], [], { nom: 'Gelée ocre', description: '', attaques: PROFILS['ochre-jelly'].attaques.map((a) => a.nom), suffixe: '(copie)' })!
    expect(r.laisse).toContain('trait')
    expect(r.def).not.toHaveProperty('divise')
  })
  it('plusieurs coups dans la même carte : une division par coup', () => {
    const q = jouer(partie(['ochre-jelly'], 'a-epee-longue', 'guerrier', 11))
    expect(q.journal.filter((e) => e.cle === 'journal.divise')).toHaveLength(debout(q).length - 1)
    expect(debout(q).length).toBeGreaterThan(2)
    expect(debout(q).length).toBeLessThanOrEqual(MONSTRES_MAX)
  })
  it('un combat enregistré sans les champs nouveaux se joue comme avant', () => {
    const p = partie(['gobelin'], 'a-epee-longue')
    const copie: Partie = JSON.parse(JSON.stringify(p))
    for (const m of copie.monstres) delete (m as { arrivee?: number }).arrivee
    expect(jouer(copie).monstres[0].pv).toBeLessThan(PROFILS.gobelin.pv)
  })
})

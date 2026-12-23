import { describe, expect, it } from 'vitest'
import { BASES, CARTES, cartesDe } from '../src/moteur/cartes'
import { agir, apercu, caActuelle, carteDe, ciblesDeZone, ciblesPossibles, niveauxPossibles, nouvellePartie, refus, reporter, resultatPour } from '../src/moteur/combat'
import { CLASSES_DEPART } from '../src/moteur/classes'
import { CLASSES, emplacementsMax, nouvelleFiche, normaliser, reposLong, suivreConseils } from '../src/moteur/fiches'
import type { Classe, Heros, Partie } from '../src/moteur/types'

/** Partie de test : mains vides, pioches du destin choisies (la première valeur sort en premier). */
function partie(classes: Classe[], monstres: string[], destin: { heros?: number[]; monstres?: number[] } = {}, niveau = 3): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, niveau)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [] })
  p.destin = { heros: [...(destin.heros ?? [])].reverse(), monstres: [...(destin.monstres ?? [])].reverse() }
  return p
}
const h = (p: Partie, c: Classe) => p.heros.find((x) => x.classe === c) as Heros
function donner(p: Partie, c: Classe, ...cartes: string[]) {
  return cartes.map((carte, i) => {
    const uid = `t${h(p, c).main.length + i}-${carte}`
    return uid
  }).map((uid, i) => { h(p, c).main.push({ uid, carte: cartes[i] }); return uid })
}
const viser = (p: Partie, i: number, attaque: number, cible: string) => { p.monstres[i].intention = { attaque, cible } }

describe('résolution', () => {
  it.each([
    [20, 20, 30, 'critique'], [1, 40, 10, 'rate'], [10, 15, 15, 'touche'], [9, 14, 15, 'effleure'], [5, 10, 15, 'effleure'], [4, 9, 15, 'rate'],
  ] as const)('naturel %i, total %i contre CA %i : %s', (n, t, ca, r) => expect(resultatPour(n, t, ca)).toBe(r))

  it('applique dégâts pleins, moitié, doublés ou nuls', () => {
    const perdu = (v: number) => {
      const p = partie(['guerrier'], ['ogre'], { heros: [v] })
      return 68 - agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' }).monstres[0].pv
    }
    expect(perdu(10)).toBe(7) // 4,5 + 3
    expect(perdu(2)).toBe(3) // effleure
    expect(perdu(19)).toBe(12) // critique du guerrier niveau 3 : 9 + 3
    expect(perdu(1)).toBe(0)
  })

  it('le 19 n’est critique pour le guerrier qu’à partir du niveau 3', () => {
    const p = partie(['guerrier'], ['ogre'], { heros: [19] }, 2)
    expect(agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' }).monstres[0].pv).toBe(61)
  })

  it('l’avantage garde la meilleure carte et le désavantage la pire', () => {
    const p = partie(['guerrier'], ['ogre'], { heros: [3, 12] })
    p.monstres[0].etats.vise = { jusqua: null }
    const q = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })
    expect(q.journal.at(-2)!.destin).toMatchObject({ tirees: [3, 12], gardee: 12 })
    expect(q.monstres[0].etats.vise).toBeUndefined()
    p.monstres[0].etats = {}
    h(p, 'guerrier').etats.gene = { jusqua: null }
    expect(agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' }).journal.at(-2)!.destin!.gardee).toBe(3)
  })

  it('avantage et désavantage s’annulent', () => {
    const p = partie(['guerrier'], ['ogre'], { heros: [12, 3] })
    p.monstres[0].etats.vise = { jusqua: null }
    h(p, 'guerrier').etats.gene = { jusqua: null }
    expect(agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' }).journal.at(-2)!.destin!.tirees).toEqual([12])
  })
})

describe('paquet du destin', () => {
  it('sort chaque valeur une fois avant de se remélanger, même au milieu d’un avantage', () => {
    let p = partie(['guerrier'], ['ogre'], { heros: [7] })
    p.monstres[0].etats.vise = { jusqua: null }
    p = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })
    expect(p.destin.heros).toHaveLength(19)
    const seconde = p.journal.findLast((e) => e.destin?.camp === 'heros')!.destin!.tirees[1]
    expect([...p.destin.heros, seconde].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
  })
})

describe('économie d’actions', () => {
  it('refuse une deuxième action sans modifier la partie', () => {
    const p = agir(partie(['guerrier'], ['ogre'], { heros: [10] }), { type: 'base', heros: 'guerrier', cible: 'm0' })
    const copie = structuredClone(p)
    expect(refus(p, { type: 'esquive', heros: 'guerrier' })).toMatch(/Action déjà utilisée/)
    expect(() => agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })).toThrow(/Action déjà utilisée/)
    expect(p).toEqual(copie)
  })

  it('Fougue rend l’action une seule fois et quitte le combat', () => {
    let p = partie(['guerrier'], ['ogre'], { heros: [10, 10] })
    const [uid] = donner(p, 'guerrier', 'fougue')
    expect(refus(p, { type: 'carte', heros: 'guerrier', uid })).toMatch(/encore disponible/)
    p = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })
    p = agir(p, { type: 'carte', heros: 'guerrier', uid })
    expect(h(p, 'guerrier')).toMatchObject({ action: true, main: [], defausse: [] })
  })

  it('un seul déplacement, qui expose à une seule attaque d’opportunité par monstre', () => {
    let p = partie(['guerrier', 'clerc'], ['gobelin'], { monstres: [15, 15] })
    p = agir(p, { type: 'rang', heros: 'guerrier' })
    expect(h(p, 'guerrier')).toMatchObject({ rang: 'arriere', mouvement: false, pv: 23 })
    expect(p.phase).toBe('heros')
    expect(refus(p, { type: 'rang', heros: 'guerrier' })).toMatch(/Déplacement/)
    p = agir(p, { type: 'rang', heros: 'clerc' })
    expect(h(p, 'clerc').pv).toBe(24)
    expect(p.manche).toBe(1)
  })
})

describe('effort', () => {
  it('ajoute 3 par carte sacrifiée', () => {
    const p = partie(['guerrier'], ['ogre'], { heros: [2] })
    const effort = donner(p, 'guerrier', 'parade', 'defi')
    const q = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0', effort })
    expect(q.journal.find((e) => e.genre === 'attaque')!.destin!.total).toBe(13)
    expect(h(q, 'guerrier')).toMatchObject({ main: [] })
    expect(h(q, 'guerrier').defausse).toHaveLength(2)
  })
  it('relève le DD d’un sort à sauvegarde', () => {
    const p = partie(['clerc'], ['ogre'], { monstres: [15] })
    const effort = donner(p, 'clerc', 'renvoi')
    expect(agir(p, { type: 'base', heros: 'clerc', cible: 'm0' }).monstres[0].pv).toBe(68)
    expect(agir(p, { type: 'base', heros: 'clerc', cible: 'm0', effort }).monstres[0].pv).toBe(64)
  })
  it('refuse plus de 2 cartes, un doublon, la carte jouée elle-même et une carte sans jet', () => {
    const p = partie(['guerrier', 'magicien'], ['ogre'])
    const [a, b, c] = donner(p, 'guerrier', 'parade', 'defi', 'sape')
    const base = { type: 'base', heros: 'guerrier', cible: 'm0' } as const
    expect(refus(p, { ...base, effort: [a, b, c] })).toMatch(/Pas plus/)
    expect(refus(p, { ...base, effort: [a, a] })).toMatch(/double/)
    expect(refus(p, { type: 'carte', heros: 'guerrier', uid: c, cible: 'm0', effort: [c] })).toMatch(/invalide/)
    const [m, x] = donner(p, 'magicien', 'projectile', 'bouclier')
    expect(refus(p, { type: 'carte', heros: 'magicien', uid: m, cible: 'm0', effort: [x] })).toMatch(/pas d’effort/)
  })
})

describe('rangs', () => {
  it('la mêlée vise l’avant, puis l’arrière si l’avant est vide', () => {
    const p = partie(['guerrier'], ['gobelin', 'gobelin-archer'])
    expect(ciblesPossibles(p, h(p, 'guerrier'), BASES.guerrier)).toEqual(['m0'])
    p.monstres[0].pv = 0
    expect(ciblesPossibles(p, h(p, 'guerrier'), BASES.guerrier)).toEqual(['m1'])
    h(p, 'guerrier').rang = 'arriere'
    expect(refus(p, { type: 'base', heros: 'guerrier', cible: 'm1' })).toMatch(/à l’avant/)
  })
  it('tirer au contact donne un désavantage', () => {
    const p = partie(['magicien'], ['gobelin'])
    const m = h(p, 'magicien')
    expect(apercu(p, m, BASES.magicien, p.monstres[0]).contre).toEqual([])
    m.rang = 'avant'
    expect(apercu(p, m, BASES.magicien, p.monstres[0]).contre).toEqual(['tir au contact'])
  })
  it('un monstre dont la cible a reculé frappe un autre héros', () => {
    let p = partie(['guerrier', 'clerc'], ['gobelin'], { monstres: [15] })
    p.monstres[0].opportunite = false
    viser(p, 0, 0, 'guerrier')
    p = agir(agir(p, { type: 'rang', heros: 'guerrier' }), { type: 'fin' })
    expect(h(p, 'guerrier').pv).toBe(28)
    expect(h(p, 'clerc').pv).toBe(19)
  })
})

describe('probabilités affichées', () => {
  const somme = (p: Partie, c: Classe) => apercu(p, h(p, c), BASES[c], p.monstres[0])
  it('sur un paquet complet et sur un paquet entamé', () => {
    expect(somme(partie(['guerrier'], ['gobelin']), 'guerrier').touche).toBeCloseTo(11 / 20)
    expect(somme(partie(['guerrier'], ['gobelin'], { heros: [2, 3, 10, 20] }), 'guerrier').touche).toBeCloseTo(0.5)
  })
  it('correspond à la fréquence réelle, avec avantage et dernière carte du paquet', () => {
    for (const pile of [[2, 5, 9, 14], [6]]) {
      const p = partie(['guerrier'], ['gobelin'], { heros: pile })
      p.monstres[0].etats.vise = { jusqua: null }
      let n = 0
      const essais = 4000
      for (let g = 0; g < essais; g++) {
        const q = structuredClone(p)
        q.graine = g * 7919
        const o = Math.floor(((g * 0.6180339887) % 1) * 24) // parcourt les ordres du paquet
        const reste = [...pile]
        q.destin.heros = []
        for (let k = pile.length, r = o; k > 0; k--) { q.destin.heros.push(...reste.splice(r % k, 1)); r = Math.floor(r / k) }
        const e = agir(q, { type: 'base', heros: 'guerrier', cible: 'm0' }).journal.find((x) => x.genre === 'attaque')!
        if (e.resultat === 'touche' || e.resultat === 'critique') n++
      }
      expect(Math.abs(n / essais - somme(p, 'guerrier').touche)).toBeLessThan(0.03)
    }
  })
  it('compte la chance que la sauvegarde soit ratée', () => {
    const p = partie(['clerc'], ['ogre']) // DD 13, Dextérité −1 : rate de 1 à 13
    expect(somme(p, 'clerc').touche).toBeCloseTo(13 / 20)
  })
})

describe('aperçu et résultat réel', () => {
  const carte = (id: string) => CARTES[id]
  it('annonce 0 % sur une cible insensible', () => {
    const p = partie(['magicien'], ['squelette', 'gobelin'])
    expect(apercu(p, h(p, 'magicien'), carte('sommeil'), p.monstres[0])).toMatchObject({ touche: 0, contre: ['cible insensible'] })
    expect(apercu(p, h(p, 'magicien'), carte('sommeil'), p.monstres[1]).touche).toBeGreaterThan(0)
  })
  it('donne les dégâts d’un seul trait de Rayon ardent et le nombre de traits', () => {
    const p = partie(['magicien'], ['ogre'])
    expect(apercu(p, h(p, 'magicien'), carte('rayon-ardent'), p.monstres[0])).toMatchObject({ degats: 7, moitie: 3, nombre: 3 })
  })
  it('la sournoise compte si le coup touche, pas s’il effleure', () => {
    const p = partie(['roublard', 'guerrier'], ['ogre'], { heros: [10] })
    const a = apercu(p, h(p, 'roublard'), BASES.roublard, p.monstres[0])
    const pv = (v: number) => { p.destin.heros = [v]; return 68 - agir(p, { type: 'base', heros: 'roublard', cible: 'm0' }).monstres[0].pv }
    expect(pv(10)).toBe(a.degats)
    expect(pv(3)).toBe(a.moitie)
  })
  it('un ennemi endormi subit un critique en mêlée', () => {
    const p = partie(['guerrier'], ['ogre'], { heros: [8, 9] })
    p.monstres[0].etats.endormi = { jusqua: null }
    const a = apercu(p, h(p, 'guerrier'), BASES.guerrier, p.monstres[0])
    expect(68 - agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' }).monstres[0].pv).toBe(a.degats)
    expect(a.degats).toBe(12)
  })
})

describe('réactions', () => {
  function assaut(cartes: string[], tirage = 15, classe: Classe = 'guerrier') {
    const p = partie(['guerrier', 'magicien'], ['gobelin-archer'], { monstres: [tirage] })
    viser(p, 0, 0, classe)
    donner(p, classe, ...cartes)
    return agir(p, { type: 'fin' })
  }
  it('sans carte jouable, le combat ne s’interrompt pas', () => {
    expect(assaut([]).phase).toBe('heros')
    expect(assaut(['parade'], 2).phase).toBe('heros') // raté
  })
  it('Parade absorbe le coup', () => {
    let p = assaut(['parade'])
    expect(p.phase).toBe('reaction')
    expect(refus(p, { type: 'fin' })).toMatch(/réaction/)
    p = agir(p, { type: 'reagir', heros: 'guerrier', uid: p.attente!.options[0].uid })
    expect(h(p, 'guerrier').pv).toBe(28)
    expect(p.manche).toBe(2)
  })
  it('laisser passer applique les dégâts', () => {
    expect(h(agir(assaut(['parade']), { type: 'laisser' }), 'guerrier').pv).toBe(23)
  })
  it('Bouclier n’est proposé que s’il change l’issue, dépense un sort et dure', () => {
    expect(assaut(['bouclier'], 20, 'magicien').phase).toBe('heros')
    const p = assaut(['bouclier'], 15, 'magicien')
    expect(p.phase).toBe('reaction')
    const q = agir(p, { type: 'reagir', heros: 'magicien', uid: p.attente!.options[0].uid })
    expect(h(q, 'magicien')).toMatchObject({ pv: 18, emplacements: [3, 2] }) // 19 contre 20 : effleure
    expect(caActuelle(h(q, 'magicien'))).toBe(15) // terminé à la manche suivante
    expect(q.journal.some((e) => e.texte.includes('bouclier +5'))).toBe(true)
  })
  it('Interposition protège un allié, pas le guerrier', () => {
    const p = partie(['guerrier', 'magicien'], ['gobelin-archer'], { monstres: [15] })
    donner(p, 'guerrier', 'interposition')
    viser(p, 0, 0, 'guerrier')
    expect(agir(p, { type: 'fin' }).phase).toBe('heros')
    viser(p, 0, 0, 'magicien')
    const q = agir(p, { type: 'fin' })
    expect(h(agir(q, { type: 'reagir', heros: 'guerrier', uid: q.attente!.options[0].uid }), 'magicien').pv).toBe(20)
  })
  it('fonctionne aussi sur une attaque d’opportunité, sans finir la manche', () => {
    const p = partie(['guerrier'], ['gobelin'], { monstres: [15] })
    donner(p, 'guerrier', 'parade')
    const q = agir(p, { type: 'rang', heros: 'guerrier' })
    expect(q.phase).toBe('reaction')
    const r = agir(q, { type: 'laisser' })
    expect(r).toMatchObject({ phase: 'heros', manche: 1 })
  })
})

describe('sorts', () => {
  it('dépense un emplacement supérieur à défaut, puis refuse', () => {
    let p = partie(['magicien'], ['ogre'])
    const [a, b] = donner(p, 'magicien', 'projectile', 'projectile')
    h(p, 'magicien').emplacements = [0, 1]
    p = agir(p, { type: 'carte', heros: 'magicien', uid: a, cible: 'm0' })
    expect(p.monstres[0].pv).toBe(54) // un trait de plus au niveau 2
    expect(h(p, 'magicien').emplacements).toEqual([0, 0])
    h(p, 'magicien').action = true
    expect(refus(p, { type: 'carte', heros: 'magicien', uid: b, cible: 'm0' })).toMatch(/emplacement/)
  })
  it('une zone touche la cible et deux voisins du même rang', () => {
    const p = partie(['magicien'], ['gobelin', 'gobelin', 'gobelin', 'gobelin', 'gobelin-archer'], { monstres: [2, 2, 2] })
    const [uid] = donner(p, 'magicien', 'mains-brulantes')
    const q = agir(p, { type: 'carte', heros: 'magicien', uid, cible: 'm1' })
    expect(q.monstres.map((m) => m.pv)).toEqual([0, 0, 0, 10, 10])
  })
  it('Rayon ardent change de cible quand la première tombe', () => {
    const p = partie(['magicien'], ['gobelin', 'gobelin', 'gobelin'], { heros: [15, 15, 15] })
    p.monstres[0].pv = 5
    const [uid] = donner(p, 'magicien', 'rayon-ardent')
    const q = agir(p, { type: 'carte', heros: 'magicien', uid, cible: 'm0' })
    expect(q.monstres.map((m) => m.pv).sort((a, b) => a - b)).toEqual([0, 0, 10].map((x) => x)) // 5, puis 7 + 7 sur le même
  })
  it('la chute du lanceur rompt la concentration et ses effets', () => {
    let p = partie(['magicien', 'guerrier'], ['gobelin', 'gobelin-archer'], { monstres: [2, 2, 15] })
    const [uid] = donner(p, 'magicien', 'toile')
    p = agir(p, { type: 'carte', heros: 'magicien', uid, cible: 'm0' })
    expect(p.monstres[0].etats.entrave).toBeDefined()
    h(p, 'magicien').pv = 1
    p.monstres[0].intention = null
    viser(p, 1, 0, 'magicien')
    p.destin.monstres = [15]
    p = agir(p, { type: 'fin' })
    expect(h(p, 'magicien')).toMatchObject({ pv: 0, concentration: null })
    expect(p.monstres[0].etats.entrave).toBeUndefined()
  })
  it('un nouveau sort de concentration remplace le précédent', () => {
    let p = partie(['clerc', 'guerrier'], ['ogre'])
    const [b, f] = donner(p, 'clerc', 'benediction', 'bouclier-foi')
    p = agir(p, { type: 'carte', heros: 'clerc', uid: b })
    expect(h(p, 'guerrier').etats.beni).toBeDefined()
    p = agir(p, { type: 'carte', heros: 'clerc', uid: f, cible: 'guerrier' })
    expect(h(p, 'guerrier').etats.beni).toBeUndefined()
    expect(caActuelle(h(p, 'guerrier'))).toBe(20)
  })
  it('les morts-vivants ne dorment pas et fuient le renvoi, jusqu’à être blessés', () => {
    let p = partie(['magicien', 'clerc', 'guerrier'], ['squelette', 'gobelin'], { heros: [10], monstres: [2, 2, 2] })
    const [s] = donner(p, 'magicien', 'sommeil')
    p = agir(p, { type: 'carte', heros: 'magicien', uid: s, cible: 'm0' })
    expect(p.monstres[0].etats.endormi).toBeUndefined()
    expect(p.monstres[1].etats.endormi).toBeDefined()
    const [r] = donner(p, 'clerc', 'renvoi')
    p = agir(p, { type: 'carte', heros: 'clerc', uid: r })
    expect(p.monstres[0].etats.effraye).toBeDefined()
    expect(p.monstres[1].etats.effraye).toBeUndefined()
    p = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })
    expect(p.monstres[0].etats.effraye).toBeUndefined()
  })
})

describe('monstres', () => {
  it('le squelette craint les coups contondants', () => {
    const p = partie(['guerrier'], ['squelette', 'ogre'], { heros: [12] })
    p.monstres[0].pv = p.monstres[0].pvMax = 40
    const [uid] = donner(p, 'guerrier', 'renversement')
    expect(agir(p, { type: 'carte', heros: 'guerrier', uid, cible: 'm0' }).monstres[0].pv).toBe(24)
  })
  it('le zombie peut se relever à 1 PV, sauf sur un critique', () => {
    const p = partie(['guerrier'], ['zombie'], { heros: [10], monstres: [20] })
    p.monstres[0].pv = 5
    expect(agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' }).monstres[0].pv).toBe(1)
    p.destin.heros = [20]
    expect(agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' }).phase).toBe('victoire')
  })
  it('le loup met à terre : le héros se relève en perdant son déplacement', () => {
    let p = partie(['guerrier'], ['loup'], { monstres: [16] })
    viser(p, 0, 0, 'guerrier')
    p = agir(p, { type: 'fin' })
    expect(h(p, 'guerrier')).toMatchObject({ mouvement: false, action: true })
    expect(h(p, 'guerrier').etats.aTerre).toBeUndefined()
  })
  it('le souffle du dragon frappe tout le rang', () => {
    const p = partie(['guerrier', 'clerc', 'magicien'], ['dragon-blanc'], { monstres: [], heros: [2, 15] })
    viser(p, 0, 1, 'guerrier')
    const q = agir(p, { type: 'fin' })
    expect(q.heros.map((x) => x.pv)).toEqual([6, 13, 20])
  })
})

describe('chute, soin et fin', () => {
  it('un soin relève un héros inconscient, pas un mort', () => {
    const p = partie(['clerc', 'guerrier'], ['ogre'])
    const [uid] = donner(p, 'clerc', 'mot-guerison')
    h(p, 'guerrier').pv = 0
    expect(h(agir(p, { type: 'carte', heros: 'clerc', uid, cible: 'guerrier' }), 'guerrier').pv).toBe(8 + 3)
    h(p, 'guerrier').mort = true
    expect(refus(p, { type: 'carte', heros: 'clerc', uid, cible: 'guerrier' })).toBeTruthy()
  })
  it.each([[5, { echecs: 1 }], [1, { echecs: 2 }], [12, { succes: 1 }], [20, { pv: 1, succes: 0 }]])('à 0 PV, tirer %i', (v, attendu) => {
    const p = partie(['clerc', 'guerrier'], ['ogre'], { heros: [v] })
    p.monstres[0].intention = null
    h(p, 'guerrier').pv = 0
    expect(h(agir(p, { type: 'fin' }), 'guerrier')).toMatchObject(attendu)
  })
  it('trois échecs : mort ; trois succès : stable', () => {
    const p = partie(['clerc', 'guerrier'], ['ogre'], { heros: [5] })
    p.monstres[0].intention = null
    Object.assign(h(p, 'guerrier'), { pv: 0, echecs: 2 })
    expect(h(agir(p, { type: 'fin' }), 'guerrier').mort).toBe(true)
    Object.assign(h(p, 'guerrier'), { echecs: 0, succes: 3 })
    expect(agir(p, { type: 'fin' }).destin.heros).toEqual([5])
  })
  it('défaite quand plus personne n’est debout, et plus aucune action ensuite', () => {
    const p = partie(['magicien'], ['ogre'], { monstres: [20] })
    viser(p, 0, 0, 'magicien')
    const q = agir(p, { type: 'fin' })
    expect(q.phase).toBe('defaite')
    expect(refus(q, { type: 'fin' })).toMatch(/terminé/)
  })
  it('reporte PV et emplacements sur les fiches', () => {
    const p = partie(['magicien'], ['ogre'])
    Object.assign(h(p, 'magicien'), { pv: 7, emplacements: [1, 0] })
    const fiches = reporter(p, CLASSES_DEPART.map((c) => nouvelleFiche(c)))
    expect(fiches.find((f) => f.classe === 'magicien')).toMatchObject({ pv: 7, emplacements: [1, 0] })
    expect(fiches.find((f) => f.classe === 'clerc')!.pv).toBe(24)
    expect(reposLong(fiches[3])).toMatchObject({ pv: 20, emplacements: emplacementsMax('magicien', 3) })
  })
})

describe('cas limites relevés en relecture', () => {
  it('un héros relevé pendant la manche peut agir', () => {
    let p = partie(['clerc', 'guerrier'], ['ogre'], { heros: [12, 10] })
    p.monstres[0].intention = null
    h(p, 'guerrier').pv = 0
    p = agir(p, { type: 'fin' })
    const [uid] = donner(p, 'clerc', 'mot-guerison')
    p = agir(p, { type: 'carte', heros: 'clerc', uid, cible: 'guerrier' })
    expect(refus(p, { type: 'base', heros: 'guerrier', cible: 'm0' })).toBeNull()
  })
  it('Récupération arcanique ne dépasse pas le maximum du niveau', () => {
    const p = partie(['magicien'], ['ogre'], {}, 1)
    const [uid] = donner(p, 'magicien', 'recuperation')
    expect(refus(p, { type: 'carte', heros: 'magicien', uid })).toMatch(/pleins/)
    h(p, 'magicien').emplacements = [1, 0]
    expect(h(agir(p, { type: 'carte', heros: 'magicien', uid }), 'magicien').emplacements).toEqual([2, 0])
  })
  it('le renvoi tient cette manche et la suivante', () => {
    let p = partie(['clerc'], ['zombie'], { monstres: [2, 2] })
    const [uid] = donner(p, 'clerc', 'renvoi')
    p = agir(p, { type: 'carte', heros: 'clerc', uid })
    p = agir(p, { type: 'fin' })
    expect(p.monstres[0].etats.effraye).toBeDefined()
    p = agir(p, { type: 'fin' })
    expect(p.monstres[0].etats.effraye).toBeUndefined()
    expect(h(p, 'clerc').pv).toBe(24)
  })
  it('le dernier héros peut tomber sur une attaque d’opportunité', () => {
    const p = partie(['guerrier'], ['ogre'], { monstres: [15] })
    h(p, 'guerrier').pv = 5
    expect(agir(p, { type: 'rang', heros: 'guerrier' }).phase).toBe('defaite')
  })
})

describe('fiches', () => {
  it('ramène les saisies dans les bornes', () => {
    const f = normaliser({ classe: 'clerc', nom: '  ', niveau: 12, pvMax: -5, pv: 80, ca: NaN, mods: { for: 9, dex: -9 } as never, emplacements: [50, -1] })
    expect(f).toMatchObject({ nom: 'Anselme', niveau: 12, pvMax: 1, pv: 1, ca: 19, emplacements: [4, 0, 3, 3, 2, 1] })
    expect(f.mods).toMatchObject({ for: 9, dex: -5, con: 3 })
    expect(normaliser({ classe: 'clerc', niveau: 30 }).niveau).toBe(20)
  })
  it('chaque carte a un texte, une icône et un effet', () => {
    for (const c of Object.values(CARTES)) {
      expect(c.texte && c.icone, c.id).toBeTruthy()
      expect(c.attaque || c.sauvegarde || c.auto || c.soin || c.effets || c.impose || c.purge || c.reaction || c.special || c.resiste || c.force, c.id).toBeTruthy()
    }
  })
})

describe('niveaux 5 à 20', () => {
  const lancer = (p: Partie, c: Classe, carte: string, plus: object = {}) => {
    const [uid] = donner(p, c, carte)
    return agir(p, { type: 'carte', heros: c, uid, ...plus })
  }
  const calme = (p: Partie) => { for (const m of p.monstres) m.intention = null; return p }

  it.each([[4, 1], [5, 2], [11, 3], [20, 4]])('le guerrier de niveau %i attaque %i fois par action', (niveau, nombre) => {
    const p = partie(['guerrier'], ['golem-fer'], { heros: [10, 10, 10, 10] }, niveau)
    const q = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })
    expect(q.journal.filter((e) => e.genre === 'attaque')).toHaveLength(nombre)
    expect(apercu(p, h(p, 'guerrier'), BASES.guerrier, p.monstres[0]).nombre).toBe(nombre)
  })
  it('le 18 est critique pour le guerrier au niveau 15', () => {
    const p = (n: number) => agir(partie(['guerrier'], ['golem-fer'], { heros: [18, 10, 10] }, n), { type: 'base', heros: 'guerrier', cible: 'm0' }).journal.find((e) => e.genre === 'attaque')!.resultat
    expect([p(14), p(15)]).toEqual(['touche', 'critique'])
  })
  it('les sorts mineurs gagnent des dés aux niveaux 5, 11 et 17', () => {
    const des = (n: number) => carteDe(h(partie(['magicien'], ['ogre'], {}, n), 'magicien'), BASES.magicien).attaque!.des
    expect([des(4), des(5), des(17)]).toEqual([5.5, 11, 22 + 5])
  })
  it('un sort lancé plus haut dépense cet emplacement et frappe plus fort', () => {
    const p = partie(['magicien'], ['troll'], {}, 5)
    const q = lancer(p, 'magicien', 'projectile', { cible: 'm0', emplacement: 3 })
    expect(p.monstres[0].pv - q.monstres[0].pv).toBe(17)
    expect(h(q, 'magicien').emplacements).toEqual([4, 3, 1])
  })
  it('refuse un emplacement épuisé, trop bas ou inutile', () => {
    const p = partie(['magicien'], ['troll'], {}, 7)
    const [boule, motif] = donner(p, 'magicien', 'boule-feu', 'motif-hypnotique')
    const essai = (uid: string, emplacement: number) => refus(p, { type: 'carte', heros: 'magicien', uid, cible: 'm0', emplacement })
    expect(essai(boule, 4)).toBeNull()
    expect(essai(boule, 2)).toMatch(/pas disponible/)
    expect(essai(motif, 4)).toMatch(/pas disponible/)
    h(p, 'magicien').emplacements[3] = 0
    expect(essai(boule, 4)).toMatch(/pas disponible/)
  })
  it('Projectile magique devient gratuit au niveau 18, sans interdire de payer', () => {
    const p = partie(['magicien'], ['troll'], {}, 18)
    expect(niveauxPossibles(h(p, 'magicien'), CARTES.projectile)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(h(lancer(p, 'magicien', 'projectile', { cible: 'm0' }), 'magicien').emplacements).toEqual(emplacementsMax('magicien', 18))
  })
  it('Boule de feu touche quatre ennemis du même rang, Tempête de feu tout le monde', () => {
    const p = partie(['magicien', 'clerc'], ['gobelin', 'gobelin', 'gobelin', 'gobelin', 'gobelin', 'gobelin-archer'], { monstres: Array(6).fill(2) }, 13)
    expect(ciblesDeZone(p, CARTES['boule-feu'], p.monstres[0])).toHaveLength(4)
    expect(lancer(p, 'clerc', 'tempete-feu').monstres.every((m) => m.pv === 0)).toBe(true)
  })
  it('Esprits gardiens recommence à chaque manche', () => {
    let p = calme(partie(['clerc'], ['golem-pierre'], { monstres: [2, 2] }, 5))
    const debut = p.monstres[0].pv
    p = lancer(p, 'clerc', 'esprits-gardiens')
    const premier = debut - p.monstres[0].pv
    p.destin.monstres = [2, 2]
    p = agir(p, { type: 'fin' })
    expect(premier).toBeGreaterThan(0)
    expect(debut - p.monstres[0].pv).toBe(2 * premier)
  })
  it('les soins de groupe relèvent tout le monde', () => {
    const p = partie(['clerc', 'guerrier'], ['ogre'], {}, 9)
    h(p, 'guerrier').pv = 0
    h(p, 'clerc').pv = 10
    const q = lancer(p, 'clerc', 'soins-groupe')
    expect([h(q, 'clerc').pv, h(q, 'guerrier').pv]).toEqual([37 + 7 + 7, 27 + 7])
  })
  it('Mot de pouvoir mortel tue à 100 PV ou moins', () => {
    const p = partie(['magicien'], ['balor', 'ogre'], {}, 17)
    p.monstres[0].pv = 100
    expect(lancer(p, 'magicien', 'mot-mortel', { cible: 'm0' }).monstres[0].pv).toBe(0)
    p.monstres[0].pv = 101
    expect(lancer(p, 'magicien', 'mot-mortel', { cible: 'm0' }).monstres[0].pv).toBe(101 - 78 - 5)
  })
  it('une volonté légendaire annule l’effet, pas les dégâts', () => {
    const p = partie(['magicien'], ['dragon-blanc-adulte'], { monstres: [2, 2] }, 11)
    const q = lancer(p, 'magicien', 'immobilisation', { cible: 'm0' })
    expect(q.monstres[0].etats.paralyse).toBeUndefined()
    expect(q.monstres[0].volontes).toBe(p.monstres[0].volontes - 1)
    const r = lancer(p, 'magicien', 'fletrissement', { cible: 'm0' })
    expect(r.monstres[0].volontes).toBe(p.monstres[0].volontes)
    expect(r.monstres[0].pv).toBeLessThan(p.monstres[0].pv)
  })
  it('un dragon adulte frappe encore après son tour', () => {
    const p = partie(['guerrier'], ['dragon-blanc-adulte'], { monstres: Array(12).fill(2), heros: [] }, 11)
    viser(p, 0, 0, 'guerrier')
    const q = agir(p, { type: 'fin' })
    expect(q.journal.filter((e) => e.texte.includes('action légendaire')).length).toBeGreaterThan(0)
  })
  it('le troll se régénère, sauf après du feu', () => {
    const p = calme(partie(['magicien'], ['troll'], { heros: [15] }, 5))
    p.monstres[0].pv = 40
    expect(agir(p, { type: 'fin' }).monstres[0].pv).toBe(55)
    const q = calme(agir(p, { type: 'base', heros: 'magicien', cible: 'm0' }))
    expect(agir(q, { type: 'fin' }).monstres[0].pv).toBe(q.monstres[0].pv)
  })
  it('le golem de fer ignore le feu', () => {
    const p = partie(['magicien'], ['golem-fer'], { heros: [19] }, 11)
    expect(agir(p, { type: 'base', heros: 'magicien', cible: 'm0' }).monstres[0].pv).toBe(p.monstres[0].pv)
  })
  it('Esquive instinctive réduit le coup de moitié', () => {
    const p = partie(['roublard'], ['ogre'], { monstres: [17] }, 5)
    viser(p, 0, 0, 'roublard')
    donner(p, 'roublard', 'esquive-instinctive')
    const q = agir(p, { type: 'fin' })
    const { degats } = q.attente!
    const r = agir(q, { type: 'reagir', heros: 'roublard', uid: q.attente!.options[0].uid })
    expect(h(r, 'roublard').pv).toBe(h(p, 'roublard').pvMax - Math.floor(degats / 2))
  })
  it('le paquet remplace les cartes de bas niveau et garde une taille jouable', () => {
    const ids = (c: Classe, n: number) => cartesDe(c, n).map((x) => x.id)
    expect(ids('magicien', 4)).toContain('mains-brulantes')
    expect(ids('magicien', 5)).not.toContain('mains-brulantes')
    for (const c of CLASSES) for (let n = 1; n <= 20; n++) {
      const taille = cartesDe(c, n).reduce((s, x) => s + x.copies, 0)
      expect(taille, `${c} ${n}`).toBeGreaterThanOrEqual(8)
      expect(taille, `${c} ${n}`).toBeLessThanOrEqual(30)
      for (const x of cartesDe(c, n)) expect(x.emplacement, x.id).toBeLessThanOrEqual(emplacementsMax(c, n).length)
    }
  })
  it('annonce à part la chance des attaques qui suivent un avantage à usage unique', () => {
    const p = partie(['guerrier'], ['golem-fer'], {}, 11)
    const seul = apercu(p, h(p, 'guerrier'), BASES.guerrier, p.monstres[0])
    expect(seul.suite).toBeCloseTo(seul.touche)
    p.monstres[0].etats.vise = { jusqua: null }
    const a = apercu(p, h(p, 'guerrier'), BASES.guerrier, p.monstres[0])
    expect(a.touche).toBeGreaterThan(seul.touche)
    expect(a.suite).toBeCloseTo(seul.touche)
  })
  it('l’aperçu d’un sort de concentration ne compte plus la Bénédiction qu’il remplace', () => {
    let p = partie(['clerc'], ['ogre'], {}, 5)
    const avant = apercu(p, h(p, 'clerc'), CARTES['arme-spirituelle'], p.monstres[0]).touche
    p = lancer(p, 'clerc', 'benediction')
    expect(apercu(p, h(p, 'clerc'), CARTES['arme-spirituelle'], p.monstres[0]).touche).toBeCloseTo(avant)
  })
  it('un nouveau coup de Lame empoisonnée prolonge le poison', () => {
    const p = partie(['roublard'], ['ogre'], { heros: [15], monstres: [2] })
    p.monstres[0].etats.empoisonne = { jusqua: 1 }
    expect(lancer(p, 'roublard', 'lame-empoisonnee', { cible: 'm0' }).monstres[0].etats.empoisonne!.jusqua).toBe(2)
  })
  it('un monstre légendaire paralysé ne frappe pas de la manche, même s’il se libère', () => {
    const p = partie(['guerrier'], ['vampire'], { monstres: [20, 15, 15, 15] }, 11)
    viser(p, 0, 0, 'guerrier')
    p.monstres[0].etats.paralyse = { jusqua: null, sauvegarde: { carac: 'sag', dd: 10, magie: true } }
    const q = agir(p, { type: 'fin' })
    expect(q.monstres[0].etats.paralyse).toBeUndefined()
    expect(q.journal.some((e) => e.texte.includes('action légendaire'))).toBe(false)
  })
  it('changer le niveau d’une fiche suit les valeurs conseillées, sans toucher aux saisies', () => {
    const f = nouvelleFiche('clerc', 3)
    expect(suivreConseils(f, { ...f, niveau: 20, emplacements: emplacementsMax('clerc', 20) })).toEqual(nouvelleFiche('clerc', 20))
    const saisie = { ...f, niveau: 8, pvMax: 83, pv: 40, ca: 10 }
    expect(suivreConseils({ ...f, ca: 10 }, saisie)).toEqual(saisie)
  })
})

import { describe, expect, it } from 'vitest'
import { BASES, CARTES, cartesDe, sortsConseilles, sortsDeClasse } from '../src/moteur/cartes'
import { BASES_SORTS, CARTES_CLASSES } from '../src/moteur/cartes-classes'
import { emplacementsMax, INFOS, sortsMax } from '../src/moteur/classes'
import { agir, apercu, bonusAttaque, caActuelle, carteDe, ddSorts, issueReaction, niveauxPossibles, nouvellePartie, refus } from '../src/moteur/combat'
import { CLASSES, normaliser, nouvelleFiche } from '../src/moteur/fiches'
import { reactionAuto } from '../src/moteur/reflexes'
import { carteDuSort, SORTS_SRD } from '../src/moteur/sorts'
import type { Classe, Partie } from '../src/moteur/types'

const FINI = ['victoire', 'defaite']
/** Un héros de la classe voulue, un guerrier derrière lui, et la main choisie. */
function partie(classe: Classe, niveau: number, main: string[], monstres = ['ogre', 'ogre'], graine = 1): Partie {
  const p = nouvellePartie([nouvelleFiche(classe, niveau), { ...nouvelleFiche('guerrier', niveau), id: 'ami' }], monstres, graine)
  p.heros[0].main = main.map((carte, i) => ({ uid: `t${i}`, carte }))
  p.heros[0].rang = 'avant'
  p.heros.forEach((h) => { h.pv = h.pvMax = 400 })
  p.monstres.forEach((m) => { m.pv = m.pvMax = 900; m.intention = null })
  return p
}
const jouer = (p: Partie, uid: string, cible?: string, emplacement?: number): Partie => agir(p, { type: 'carte', heros: p.heros[0].id, uid, cible, emplacement })
const forcer = (p: Partie, heros: number[], monstres: number[] = Array(20).fill(1)) => { p.destin = { heros: [...heros].reverse(), monstres: [...monstres].reverse() }; return p }
const finir = (p: Partie): Partie => { p = agir(p, { type: 'fin' }); while (p.phase === 'reaction') p = agir(p, { type: 'laisser' }); return p }
const viser = (p: Partie, cible: string) => { p.monstres[0].intention = { attaque: 0, cible }; return p }
const pret = (p: Partie) => { Object.assign(p.heros[0], { action: true, bonus: true, mouvement: true }); return p }
const perdu = (p: Partie, i = 0) => p.monstres[i].pvMax - p.monstres[i].pv

describe('les douze classes', () => {
  it('chaque sort conseillé est accessible à la classe, dans sa limite', () => {
    for (const c of CLASSES) for (let n = 1; n <= 20; n++) {
      const choix = new Set(sortsDeClasse(c, n).map((x) => x.id))
      const conseils = sortsConseilles(c, n)
      expect(conseils.filter((id) => !choix.has(id)), `${c} ${n}`).toEqual([])
      expect(new Set(conseils).size).toBe(conseils.length)
      expect(conseils.length, `${c} ${n}`).toBeLessThanOrEqual(sortsMax(c, n))
    }
  })
  it('les sorts de sous-classe existent dans le SRD, et leur carte est au choix dès le niveau 3', () => {
    for (const c of CLASSES) for (const s of INFOS[c].sousClasse.sorts) {
      expect(SORTS_SRD[s], s).toBeDefined()
      if (carteDuSort(s) && BASES_SORTS[c] !== s) expect(sortsDeClasse(c, 20).map((x) => x.srd), `${c} ${s}`).toContain(s)
    }
  })
  it('emplacements : demi-lanceur et pacte', () => {
    expect([1, 2, 3, 5, 9, 13, 17, 20].map((n) => emplacementsMax('paladin', n))).toEqual([[2, 0], [2, 0], [3, 0], [4, 2], [4, 3, 2], [4, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2]])
    expect([1, 2, 3, 9, 11, 17].map((n) => emplacementsMax('occultiste', n))).toEqual([[1, 0], [2, 0], [0, 2], [0, 0, 0, 0, 2], [0, 0, 0, 0, 3, 1], [0, 0, 0, 0, 4, 1, 1, 1, 1]])
  })
  it('un arcane mystique ne lance pas un petit sort', () => {
    const p = partie('occultiste', 11, [])
    expect(niveauxPossibles(p.heros[0], CARTES['boule-feu'])).toEqual([5])
    expect(niveauxPossibles(p.heros[0], CARTES[carteDuSort('Circle of Death')!])).toEqual([6])
  })
  it('garde les sorts d’un paladin et d’un rôdeur, retire ceux d’un barbare', () => {
    expect(normaliser({ ...nouvelleFiche('paladin', 5), sorts: ['benediction', 'boule-feu'] }).sorts).toEqual(['benediction'])
    expect(normaliser({ ...nouvelleFiche('barbare', 5), sorts: ['benediction'] }).sorts).toBeUndefined()
  })
  it('paladin : la Force à l’épée, le Charisme aux sorts', () => {
    const { heros: [h] } = partie('paladin', 1, [])
    expect([bonusAttaque(h), ddSorts(h)]).toEqual([5, 12])
  })
  it.each(CARTES_CLASSES.map((c) => [`${c.classe} : ${c.nom}`, c.id]))('%s se joue sans erreur', (_, id) => {
    const c = CARTES[id]
    let p = partie(c.classe!, Math.max(c.niveau, 3), [id])
    const h = p.heros[0]
    h.pv = 30
    p.heros[1].main = []
    h.emplacements[h.emplacements.findLastIndex((n, i) => n > 0 && i < (c.plafond ?? 5))]--
    if (c.special === 'fougue') h.action = false
    if (c.reaction) {
      const [but, attaquant] = [c.reaction.pour === 'allie' ? 'ami' : h.id, p.monstres[0]]
      for (let g = 0; g < 16 && p.phase !== 'reaction'; g++) p = agir(viser(forcer(structuredClone(p), [10, 10, 10, 10], [4 + g, 4 + g, 4 + g]), but), { type: 'fin' })
      expect(p.phase, attaquant.nom).toBe('reaction')
      p = agir(p, { type: 'reagir', heros: h.id, uid: 't0' })
    } else {
      p = jouer(p, 't0', c.cible === 'ennemi' ? 'm0' : c.cible === 'allie' ? h.id : undefined)
      p = finir(viser(p, h.id))
    }
    for (const x of [...p.heros, ...p.monstres]) expect(Number.isInteger(x.pv) && x.pv >= 0 && x.pv <= x.pvMax, `${x.nom} ${x.pv}`).toBe(true)
    expect(p.journal.filter((e) => /undefined|NaN|null/.test(e.texte))).toEqual([])
  })
})

describe('barbare', () => {
  it('Rage : dégâts en plus, et moitié des coups reçus', () => {
    const p = partie('barbare', 1, ['rage'])
    const q = jouer(p, 't0')
    const degats = (x: Partie) => apercu(x, x.heros[0], BASES.barbare, x.monstres[0]).degats
    expect(degats(q)).toBe(degats(p) + 2)
    const subis = (x: Partie) => { const r = finir(viser(forcer(structuredClone(x), [10], [19]), 'barbare')); return 400 - r.heros[0].pv }
    expect(subis(q)).toBe(Math.floor(subis(p) / 2))
  })
  it('Attaque téméraire : avantage des deux côtés, frénésie sous rage une fois par manche', () => {
    let p = jouer(jouer(partie('barbare', 3, ['temeraire', 'rage']), 't0'), 't1')
    const a = apercu(p, p.heros[0], BASES.barbare, p.monstres[0])
    expect(a.pour).toContain('téméraire')
    p = agir(forcer(p, [15, 3]), { type: 'base', heros: 'barbare', cible: 'm0' })
    expect(perdu(p)).toBe(a.degats)
    expect(apercu(p, p.heros[0], BASES.barbare, p.monstres[0]).degats).toBe(a.degats - 7)
  })
  it('Rage implacable : reste debout si la sauvegarde réussit', () => {
    const tomber = (n: number) => { const p = jouer(partie('barbare', 11, ['rage']), 't0'); p.heros[0].pv = 1; return finir(viser(forcer(p, [n, 10, 10], [19]), 'barbare')).heros[0].pv }
    expect(tomber(15)).toBe(22)
    expect(tomber(2)).toBe(0)
  })
  it('Représailles : seulement au contact', () => {
    let p = partie('barbare', 10, ['riposte-barbare'])
    p = agir(viser(forcer(p, [15], [15]), 'barbare'), { type: 'fin' })
    expect(p.phase).toBe('reaction')
    p = agir(p, { type: 'reagir', heros: 'barbare', uid: 't0' })
    expect(perdu(p)).toBe(6 + 5)
  })
})

describe('barde', () => {
  it('Inspiration : l’aperçu en tient compte, puis elle est dépensée', () => {
    const p = partie('barde', 1, ['inspiration'])
    p.heros[1].rang = 'avant'
    const q = jouer(p, 't0', 'ami')
    const chance = (x: Partie) => apercu(x, x.heros[1], BASES.guerrier, x.monstres[0]).touche
    expect(chance(q)).toBeGreaterThan(chance(p))
    expect(agir(q, { type: 'base', heros: 'ami', cible: 'm0' }).heros[1].etats.inspire).toBeUndefined()
  })
  it('Mots cinglants : protège n’importe quel héros quand le dé change l’issue', () => {
    let p = partie('barde', 5, ['mots-cinglants'])
    const ca = p.heros[1].ca
    p = agir(viser(forcer(p, [10], [ca - 6]), 'ami'), { type: 'fin' })
    expect(p.phase).toBe('reaction')
    expect(issueReaction(p, p.attente!, p.heros[0], CARTES['mots-cinglants']).resultat).toBe('effleure')
  })
})

describe('moine', () => {
  it('le dé d’arts martiaux grandit', () => {
    const des = [1, 5, 11, 17].map((n) => carteDe(partie('moine', n, []).heros[0], BASES.moine).attaque!.des)
    expect(des).toEqual([3.5, 4.5, 5.5, 6.5])
  })
  it('Frappe étourdissante : la cible perd son tour', () => {
    const p = jouer(forcer(partie('moine', 5, ['frappe-etourdissante']), [15, 2]), 't0', 'm0')
    expect(p.monstres[0].etats.etourdi).toBeDefined()
    expect(finir(viser(p, 'moine')).heros[0].pv).toBe(400)
  })
})

describe('paladin', () => {
  it('Aura de protection : le Charisme aux sauvegardes de tous', () => {
    const jet = (niveau: number) => {
      const p = partie('paladin', niveau, [], ['jeune-dragon-blanc'])
      const i = 1
      p.monstres[0].intention = { attaque: i, cible: 'ami' }
      return finir(forcer(p, [10, 10, 10, 10], [10])).journal.find((e) => e.genre === 'sauvegarde' && e.cible === 'ami')?.destin?.bonus
    }
    expect(jet(6)! - jet(5)!).toBe(2)
  })
  it('Imposition des mains : la moitié de la réserve par carte', () => {
    const p = partie('paladin', 4, ['imposition'])
    p.heros[1].pv = 1
    expect(jouer(p, 't0', 'ami').heros[1].pv).toBe(11)
  })
  it('Châtiment protecteur : +2 à la CA de tous au niveau 15', () => {
    const p = partie('paladin', 15, ['chatiment-paladin'])
    expect(caActuelle(jouer(p, 't0').heros[1])).toBe(caActuelle(p.heros[1]) + 2)
  })
  it('Nimbe sacré : tous les ennemis, à chaque manche', () => {
    const p = jouer(partie('paladin', 20, ['nimbe']), 't0')
    const un = perdu(p, 1)
    expect(un).toBe(6 + 4)
    expect(perdu(finir(p), 1)).toBe(2 * un)
  })
})

describe('rôdeur', () => {
  it('Tueur de colosses : seulement une cible déjà blessée, une fois par manche', () => {
    const p = partie('rodeur', 3, [])
    const degats = () => apercu(p, p.heros[0], BASES.rodeur, p.monstres[0]).degats
    const plein = degats()
    p.monstres[0].pv--
    expect(degats()).toBe(plein + 5)
    p.heros[0].sournoise = true
    expect(degats()).toBe(plein)
  })
  it('une blessure ne rompt pas sa marque au niveau 13', () => {
    const marque = (n: number) => { const p = jouer(partie('rodeur', n, ['ennemi-jure']), 't0', 'm1'); return finir(viser(forcer(p, [1, 1, 10], [19]), 'rodeur')).heros[0].concentration }
    expect(marque(12)).toBeNull()
    expect(marque(13)).toBe('ennemi-jure')
  })
})

describe('lanceurs', () => {
  it('Sorcellerie innée et Sort intensifié : avantage, et DD plus haut pour un seul sort', () => {
    let p = partie('ensorceleur', 5, ['sorcellerie-innee', 'sort-intense', 'boule-feu'])
    const dd = ddSorts(p.heros[0])
    p = jouer(jouer(p, 't0'), 't1')
    expect(ddSorts(p.heros[0])).toBe(dd + 5)
    expect(ddSorts(jouer(p, 't2', 'm0').heros[0])).toBe(dd + 1)
    expect(apercu(p, p.heros[0], BASES.ensorceleur, p.monstres[0]).pour).toContain('sorcellerie innée')
  })
  it('Compagnon draconique : attaque à chaque manche sans concentration ni emplacement', () => {
    const p = jouer(partie('ensorceleur', 18, ['compagnon-dragon']), 't0', 'm0')
    expect(p.heros[0]).toMatchObject({ concentration: null, emplacements: emplacementsMax('ensorceleur', 18) })
    const q = finir(p)
    expect(q.journal.filter((e) => e.genre === 'attaque' && e.auteur === 'ensorceleur').length).toBe(4)
  })
  it('Décharge occulte : un rayon de plus aux niveaux 5, 11 et 17, avec le Charisme', () => {
    const c = [1, 5, 11, 17].map((n) => carteDe(partie('occultiste', n, []).heros[0], BASES.occultiste).attaque!)
    expect(c.map((a) => [a.nombre, a.mod])).toEqual([[1, false], [2, true], [3, true], [4, true]])
  })
  it('Bénédiction du Ténébreux : PV temporaires quand un ennemi tombe', () => {
    const p = partie('occultiste', 5, [])
    p.monstres[0].pv = 1
    expect(agir(forcer(p, [15, 15]), { type: 'base', heros: 'occultiste', cible: 'm0' }).heros[0].temporaires).toBe(4 + 5)
  })
  it('Domaine de la vie : les soins à emplacement soignent plus, et le clerc aussi', () => {
    const soin = (n: number) => { const p = partie('clerc', n, ['soins']); p.heros.forEach((h) => { h.pv = 100 }); const q = jouer(p, 't0', 'ami', 1); return [q.heros[1].pv - 100, q.heros[0].pv - 100] }
    expect(soin(2)).toEqual([12, 0])
    expect(soin(3)).toEqual([15, 0])
    expect(soin(6)).toEqual([16, 3])
  })
  it('Préservation de la vie : jamais au-dessus de la moitié', () => {
    const p = partie('clerc', 3, ['preservation'])
    expect(refus(p, { type: 'carte', heros: 'clerc', uid: 't0' })).toContain('moitié')
    p.heros[0].pv = 195
    p.heros[1].pv = 2
    const q = jouer(p, 't0')
    expect(q.heros.map((h) => h.pv)).toEqual([195, 17])
  })
  it('Évocateur : un sort mineur raté ou évité fait la moitié', () => {
    const p = partie('magicien', 3, [])
    const a = apercu(p, p.heros[0], BASES.magicien, p.monstres[0])
    expect(a.touche + a.effleure).toBeCloseTo(1)
    expect(perdu(agir(forcer(p, [1, 1]), { type: 'base', heros: 'magicien', cible: 'm0' }))).toBe(a.moitie)
  })
  it('Surcharge : un seul sort, et l’aperçu dit vrai', () => {
    let p = jouer(partie('magicien', 14, ['surcharge', 'boule-feu', 'boule-feu']), 't0')
    const degats = (x: Partie) => apercu(x, x.heros[0], CARTES['boule-feu'], x.monstres[0], 0, 3).degats
    const fort = degats(p)
    p = pret(jouer(forcer(p, [10], Array(20).fill(1)), 't1', 'm0', 3))
    expect(perdu(p)).toBe(fort)
    expect(degats(p)).toBeLessThan(fort)
  })
  it('Druide : Aide de la terre blesse et soigne', () => {
    const p = partie('druide', 10, ['aide-terre'], ['ogre', 'ogre'], 2)
    p.heros[1].pv = 100
    const q = jouer(p, 't0', 'm0')
    expect(perdu(q)).toBe(10)
    expect(q.heros[1].pv).toBe(110)
  })
})

it('chaque classe seule va au bout d’un combat à tous les niveaux', async () => {
  const { choisir } = await import('../src/moteur/ia')
  for (const c of CLASSES) for (let n = 1; n <= 20; n++) {
    expect(cartesDe(c, n).length).toBeGreaterThan(2)
    let p = nouvellePartie([nouvelleFiche(c, n)], n < 5 ? ['loup'] : ['ogre', 'troll'], n)
    for (let i = 0; !FINI.includes(p.phase); i++) {
      if (i > 2000) throw new Error(`${c} ${n} : partie sans fin`)
      p = agir(p, choisir(p))
    }
  }
})

describe('défauts trouvés à la relecture', () => {
  it('un sort qui se répète ne profite ni de Surcharge ni de Sort intensifié, qui restent pour le prochain sort', () => {
    const fleau = carteDuSort('Insect Plague')!
    for (const [classe, carte, etat] of [['ensorceleur', 'sort-intense', 'intensifie'], ['magicien', 'surcharge', 'surcharge']] as const) {
      const p = jouer(pret(jouer(partie(classe, 14, [carte, fleau]), 't1', 'm0')), 't0')
      const temoin = structuredClone(p)
      delete temoin.heros[0].etats[etat]
      const [a, b] = [p, temoin].map((x) => finir(forcer(x, Array(20).fill(10), Array(20).fill(8))))
      expect(a.monstres.map((m) => m.pv)).toEqual(b.monstres.map((m) => m.pv))
      expect(a.heros[0].etats[etat]).toBeDefined()
    }
  })
  it('les protections permanentes survivent à une chute', () => {
    const p = partie('druide', 10, [])
    p.heros[0].pv = 1
    const q = finir(viser(forcer(p, [10, 10], [19]), 'druide'))
    expect(q.heros[0].pv).toBe(0)
    expect(q.heros[0].etats.isole).toBeDefined()
  })
  it('la Bénédiction du Ténébreux compte aussi les ennemis tombés sous les coups d’un allié', () => {
    const p = partie('occultiste', 5, [])
    p.monstres[0].pv = 1
    p.heros[1].rang = 'avant'
    expect(agir(forcer(p, [15, 15]), { type: 'base', heros: 'ami', cible: 'm0' }).heros[0].temporaires).toBe(4 + 5)
  })
  it('en réactions automatiques, le barbare joue Représailles', () => {
    let p = partie('barbare', 10, ['riposte-barbare'])
    p.heros[1].main = []
    p = agir(viser(forcer(p, [15], [15]), 'barbare'), { type: 'fin' })
    expect(reactionAuto(p, ['barbare'])).toMatchObject({ type: 'reagir', uid: 't0' })
  })
  it('Résurgence sauvage ne rend qu’un emplacement de niveau 1', () => {
    const p = partie('druide', 20, ['resurgence'])
    p.heros[0].emplacements[4]--
    expect(refus(p, { type: 'carte', heros: 'druide', uid: 't0' })).toContain('récupérer')
    p.heros[0].emplacements[0]--
    expect(jouer(p, 't0').heros[0].emplacements[0]).toBe(4)
  })
  it('refuse un soin inutile et une deuxième Rage', () => {
    expect(refus(partie('moine', 2, ['metabolisme']), { type: 'carte', heros: 'moine', uid: 't0' })).toContain('tous ses PV')
    const p = pret(jouer(partie('barbare', 1, ['rage', 'rage']), 't0'))
    expect(refus(p, { type: 'carte', heros: 'barbare', uid: 't1' })).toContain('déjà')
  })
  it('Traversée des enfers ne vise pas un fiélon', () => {
    const p = partie('occultiste', 14, ['traversee-enfers'], ['balor', 'ogre'])
    expect(refus(p, { type: 'carte', heros: 'occultiste', uid: 't0', cible: 'm0' })).toBeTruthy()
    expect(refus(p, { type: 'carte', heros: 'occultiste', uid: 't0', cible: 'm1' })).toBeNull()
  })
  it('Proie supérieure se déclenche aussi quand la cible marquée tombe', () => {
    const p = jouer(partie('rodeur', 11, ['ennemi-jure']), 't0', 'm0')
    p.monstres[0].pv = 1
    p.heros[0].action = true
    const q = agir(forcer(p, [15, 2, 2]), { type: 'base', heros: 'rodeur', cible: 'm0' })
    expect(perdu(q, 1)).toBeGreaterThan(0)
  })
  it('Gourdin magique est une attaque avec la Sagesse', () => {
    const id = carteDuSort('Shillelagh')!
    const des = [1, 5, 11, 17].map((n) => carteDe(partie('druide', n, []).heros[0], CARTES[id]).attaque!)
    expect(des.map((a) => [a.des, a.mod])).toEqual([[4.5, true], [5.5, true], [6.5, true], [7, true]])
  })
  it('sorts préparés : magicien et ensorceleur ont leur propre table', () => {
    expect([1, 2, 3].map((n) => sortsMax('ensorceleur', n) - 4)).toEqual([2, 4, 6])
    expect([13, 14, 20].map((n) => sortsMax('magicien', n) - 4)).toEqual([17, 18, 25])
  })
})

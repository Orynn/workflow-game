import { describe, expect, it } from 'vitest'
import { CARTES, cartesDe, sortsConseilles, sortsDeClasse } from '../src/moteur/cartes'
import { sortsMax } from '../src/moteur/classes'
import { agir, apercu, caActuelle, carteDe, ciblesPossibles, enMelee, niveauxPossibles, nouvellePartie, refusCarte } from '../src/moteur/combat'
import { normaliser, nouvelleFiche } from '../src/moteur/fiches'
import { alea } from '../src/moteur/hasard'
import { choisir } from '../src/moteur/ia'
import { CARTES_SORTS, destinee, SORTS_SRD } from '../src/moteur/sorts'
import type { Action, Heros, Partie } from '../src/moteur/types'

const FINI = ['victoire', 'defaite']
/** Un clerc de niveau 20 qui tient les sorts voulus, un guerrier à l'avant. */
function partie(sorts: string[], monstres = ['ogre', 'ogre', 'loup'], graine = 1): Partie {
  const p = nouvellePartie([nouvelleFiche('clerc', 20), nouvelleFiche('guerrier', 20)], monstres, graine)
  p.heros[0].main = sorts.map((carte, i) => ({ uid: `t${i}`, carte }))
  return p
}
const jouer = (p: Partie, uid: string, cible?: string, emplacement?: number): Partie => agir(p, { type: 'carte', heros: 'clerc', uid, cible, emplacement })
const forcer = (p: Partie, heros: number[], monstres: number[] = Array(20).fill(1)) => { p.destin = { heros: [...heros].reverse(), monstres: [...monstres].reverse() }; return p }
const id = (srd: string) => Object.values(CARTES).find((c) => c.srd === srd)!.id
const finir = (p: Partie): Partie => { p = agir(p, { type: 'fin' }); while (p.phase === 'reaction') p = agir(p, { type: 'laisser' }); return p }
/** Donne à un monstre une seule intention contre un héros. */
const viser = (p: Partie, m: number, cible: string) => { p.monstres[m].intention = { attaque: 0, cible }; return p }

describe('liste des sorts', () => {
  it('range chacun des 339 sorts du SRD', () => {
    const compte: Record<string, number> = {}
    for (const s in SORTS_SRD) compte[destinee(s)] = (compte[destinee(s)] ?? 0) + 1
    expect(compte).toEqual({ combat: 134, simplifie: 67, long: 55, utilitaire: 83 })
  })
  it('tire niveau, temps et concentration du SRD, et donne un texte à chaque carte', () => {
    for (const c of CARTES_SORTS) {
      expect(c.emplacement).toBe(SORTS_SRD[c.srd!].niveau)
      expect(!!c.concentration).toBe(!!SORTS_SRD[c.srd!].concentration)
      expect(c.texte).not.toMatch(/undefined|NaN|^\.$/)
    }
    expect(new Set(CARTES_SORTS.map((c) => c.nom)).size).toBe(CARTES_SORTS.length)
  })
  it('propose à chaque classe ses sorts, dans la limite de son niveau', () => {
    const noms = (c: 'clerc' | 'magicien', n: number) => sortsDeClasse(c, n).map((x) => x.srd)
    expect(noms('clerc', 5)).toContain('Spirit Guardians')
    expect(noms('clerc', 4)).not.toContain('Spirit Guardians')
    expect(noms('clerc', 20)).not.toContain('Fireball')
    expect(noms('magicien', 20)).toContain('Wish')
  })
})

describe('paquet choisi', () => {
  it('remplace les sorts conseillés et garde les cartes de classe', () => {
    const paquet = cartesDe('clerc', 8, [id('Heat Metal'), id('Wall of Fire')])
    expect(paquet.map((c) => c.id)).toEqual(expect.arrayContaining(['renvoi', 'etincelle', id('Heat Metal'), id('Wall of Fire')]))
    expect(paquet.some((c) => c.id === 'soins')).toBe(false)
  })
  it('nettoie une fiche : inconnus, doublons, sorts trop hauts, excès', () => {
    const f = normaliser({ ...nouvelleFiche('clerc', 3), sorts: ['soins', 'soins', 'inconnu', 'frappe-lourde', id('Fireball'), 'base-clerc', 'constructor'] })
    expect(f.sorts).toEqual(['soins'])
    expect(normaliser({ ...nouvelleFiche('magicien', 1), sorts: CARTES_SORTS.map((c) => c.id) }).sorts).toHaveLength(sortsMax('magicien', 1))
    expect(normaliser({ ...nouvelleFiche('guerrier', 3), sorts: ['soins'] }).sorts).toBeUndefined()
  })
  it('laisse le paquet conseillé tel quel', () => {
    expect(cartesDe('clerc', 8).filter((c) => c.srd).map((c) => c.id)).toEqual(sortsConseilles('clerc', 8))
  })
})

describe('effets des sorts', () => {
  it('Bannissement : ni cible ni acteur, mais jamais le dernier ennemi', () => {
    const seul = partie([id('Banishment')], ['ogre'])
    expect(refusCarte(seul, seul.heros[0], CARTES[id('Banishment')])).toContain('dernier ennemi')
    let p = jouer(forcer(partie([id('Banishment')], ['ogre', 'loup']), [10]), 't0', 'm0')
    expect(enMelee(p.monstres).map((m) => m.id)).toEqual(['m1'])
    p.monstres[1].pv = 1
    p.heros[0].main = [{ uid: 'x', carte: 'projectile' }]
    p.heros[0].action = true
    p = jouer(p, 'x', 'm1')
    expect(p.phase).toBe('heros')
    expect(p.monstres[0].etats.banni).toBeUndefined()
  })
  it('Volonté légendaire : évite aussi un labyrinthe', () => {
    const p = jouer(partie([id('Maze')], ['vampire', 'ogre']), 't0', 'm0')
    expect(p.monstres[0].etats.banni).toBeUndefined()
    expect(p.monstres[0].volontes).toBe(2)
  })
  it('un effet court ne remplace pas un effet long', () => {
    let p = jouer(forcer(partie([id('Hideous Laughter'), id('Command')]), [10], [1, 2]), 't0', 'm0')
    p.heros[0].action = true
    p = jouer(p, 't1', 'm0')
    expect(p.monstres[0].etats.interdit!.jusqua).toBeNull()
  })
  it('une seule marque par cible, entre deux héros', () => {
    const p = jouer(partie([id("Hunter's Mark")]), 't0', 'm0')
    expect(ciblesPossibles(p, p.heros[1], CARTES[id('Hex')])).toEqual(['m1', 'm2'])
    expect(ciblesPossibles(p, p.heros[0], CARTES[id('Hex')])).toContain('m0')
  })
  it('une zone durable reste sur son rang', () => {
    let p = partie([id('Cloudkill')], ['ogre', 'ogre', 'gobelin-archer', 'gobelin-archer'])
    p.monstres.slice(0, 2).forEach((m) => { m.pv = m.pvMax = 900 })
    p.heros.forEach((h) => { h.pv = h.pvMax = 900 })
    expect(p.monstres[2].rang).toBe('arriere')
    p = finir(jouer(p, 't0', 'm0'))
    expect(p.monstres[2].pv).toBe(p.monstres[2].pvMax)
  })
  it('Domination : sans effet sur un monstre qu’on ne peut pas charmer', () => {
    const p = jouer(partie([id('Dominate Monster')], ['momie', 'ogre']), 't0', 'm0')
    expect(p.monstres[0].etats.domine).toBeUndefined()
  })
  it('surclasser : Arme magique au choix, Convocation de dragon à 2, 3, 3 puis 4 attaques', () => {
    const p = partie([])
    expect(niveauxPossibles(p.heros[0], CARTES[id('Magic Weapon')])).toEqual([2, 3, 4, 5, 6, 7, 8, 9])
    expect([5, 6, 7, 8].map((n) => carteDe(p.heros[0], CARTES[id('Summon Dragon')], n).attaque!.nombre)).toEqual([2, 3, 3, 4])
  })
  it('Parole divine : refusée quand aucun ennemi n’est assez faible', () => {
    const p = partie([id('Divine Word')], ['ogre'])
    expect(refusCarte(p, p.heros[0], CARTES[id('Divine Word')])).toContain('50 PV')
  })
  it('Domination : le monstre frappe les siens', () => {
    let p = partie([id('Dominate Monster')], ['ogre', 'ogre'])
    p = finir(jouer(forcer(p, [10]), 't0', 'm0'))
    expect(p.monstres[1].pv).toBeLessThan(p.monstres[1].pvMax)
  })
  it('Images miroir : trois coups absorbés', () => {
    let p = partie([id('Mirror Image')], ['ogre'])
    p = jouer(p, 't0')
    p.heros[1].pv = 0
    p = finir(viser(forcer(p, [10], [20]), 0, 'clerc'))
    expect(p.heros[0].pv).toBe(p.heros[0].pvMax)
    expect(p.heros[0].etats.mirage!.valeur).toBe(2)
  })
  it('Châtiment divin : ajouté à la prochaine touche d’arme, puis perdu', () => {
    let p = partie([id('Divine Smite'), 'frappe-lourde'])
    const avant = apercu(p, p.heros[0], CARTES['frappe-lourde'], p.monstres[0]).degats
    p = jouer(p, 't0')
    expect(apercu(p, p.heros[0], CARTES['frappe-lourde'], p.monstres[0]).degats).toBe(avant + 9)
    p.heros[0].rang = 'avant'
    p = jouer(forcer(p, [15]), 't1', 'm0')
    expect(p.monstres[0].pvMax - p.monstres[0].pv).toBe(avant + 9)
    expect(p.heros[0].etats.chatiment).toBeUndefined()
  })
  it('Marque du chasseur : profite à son auteur seulement, et part avec la concentration', () => {
    const p = jouer(partie([id("Hunter's Mark"), id('Invisibility')]), 't0', 'm0')
    const degats = (h: number, q = p) => apercu(q, q.heros[h], CARTES['frappe-lourde'], q.monstres[0]).degats
    const sans = partie([])
    expect(degats(0)).toBe(degats(0, sans) + 3)
    expect(degats(1)).toBe(degats(1, sans))
    p.heros[0].bonus = p.heros[0].action = true
    expect(jouer(p, 't1', 'guerrier').monstres[0].etats.marque).toBeUndefined()
  })
  it('Appel de la foudre : reste en main et se rejoue sans emplacement, au même niveau', () => {
    let p = partie([id('Call Lightning')], ['ogre', 'ogre'])
    p.monstres.forEach((m) => { m.pv = m.pvMax = 900 })
    p = jouer(forcer(p, [10]), 't0', 'm0', 5)
    const reste = [...p.heros[0].emplacements]
    const premier = 900 - p.monstres[0].pv
    p.heros[0].action = true
    p = jouer(forcer(p, [10]), 't0', 'm0')
    expect(p.heros[0].emplacements).toEqual(reste)
    expect(900 - p.monstres[0].pv).toBe(premier * 2)
    expect(premier).toBe(Math.floor(carteDe(p.heros[0], CARTES[id('Call Lightning')]).sauvegarde!.des))
  })
  it('Rayon de lune : recommence à chaque manche', () => {
    let p = partie([id('Moonbeam')], ['ogre', 'ogre'])
    p.monstres.forEach((m) => { m.pv = m.pvMax = 900 })
    p = jouer(forcer(p, [10]), 't0', 'm0')
    const un = p.monstres[0].pv
    p.heros.forEach((h) => { h.pv = h.pvMax = 900 })
    p.monstres.forEach((m) => { m.intention = null })
    p = finir(forcer(p, [10, 20, 20]))
    expect(p.monstres[0].pv).toBeLessThan(un)
  })
  it('protections : temporaires, peau de pierre, sursis, lien', () => {
    let p = partie([id('False Life'), id('Stoneskin'), id('Death Ward'), id('Warding Bond')], ['ogre'])
    p = jouer(p, 't0')
    const temporaires = p.heros[0].temporaires
    expect(temporaires).toBe(9)
    p.heros[0].action = true
    p = jouer(p, 't2', 'clerc')
    Object.assign(p.heros[0], { pv: 5, temporaires: 0 })
    p = finir(viser(forcer(p, [10], [19]), 0, 'clerc'))
    expect(p.heros[0].pv).toBe(1)
    p = partie([id('Warding Bond')], ['ogre'])
    p = finir(viser(forcer(jouer(p, 't0', 'guerrier'), [10], [19]), 0, 'guerrier'))
    expect(p.heros[0].pvMax - p.heros[0].pv).toBeGreaterThan(0)
    expect(p.heros[0].pvMax - p.heros[0].pv).toBeLessThanOrEqual(p.heros[1].pvMax - p.heros[1].pv + 1)
  })
  it('Armure du mage et Peau d’écorce ne baissent jamais la CA', () => {
    const p = jouer(partie([id('Mage Armor')]), 't0', 'guerrier')
    expect(caActuelle(p.heros[1])).toBe(p.heros[1].ca)
    p.heros[1].ca = 10
    expect(caActuelle(p.heros[1])).toBe(13 + p.heros[1].mods.dex)
  })
  it('Invisibilité : perdue en attaquant', () => {
    let p = jouer(partie([id('Invisibility'), id('Guiding Bolt')]), 't0', 'clerc')
    p.heros[0].action = true
    p = jouer(p, 't1', 'm0')
    expect(p.heros[0].etats.invisible).toBeUndefined()
    expect(p.heros[0].concentration).toBeNull()
  })
  it('Sanctuaire : les monstres se tournent vers un autre', () => {
    // Le guerrier est seul à l’avant : la mêlée passe derrière lui.
    const p = jouer(partie([id('Sanctuary')], ['ogre']), 't0', 'guerrier')
    expect(finir(viser(p, 0, 'guerrier')).heros[1].pv).toBe(p.heros[1].pvMax)
  })
  it('Représailles infernales : brûle l’attaquant après le coup', () => {
    let p = viser(forcer(partie([id('Hellish Rebuke')], ['ogre']), [10], [19, 1]), 0, 'clerc')
    p.heros[1].pv = 0
    p = agir(p, { type: 'fin' })
    expect(p.phase).toBe('reaction')
    p = agir(p, { type: 'reagir', heros: 'clerc', uid: 't0' })
    expect(p.monstres[0].pvMax - p.monstres[0].pv).toBe(11)
    expect(p.heros[0].pv).toBeLessThan(p.heros[0].pvMax)
  })
  it('Retour à la vie : un héros mort revient et peut agir', () => {
    const p = partie([id('Revivify')])
    expect(refusCarte(p, p.heros[0], CARTES[id('Revivify')])).toBe('Aucun héros n’est mort.')
    Object.assign(p.heros[1], { pv: 0, mort: true, echecs: 3 })
    expect(jouer(p, 't0', 'guerrier').heros[1]).toMatchObject({ pv: 1, mort: false, echecs: 0 })
  })
  it('Lenteur : une seule attaque ; Lévitation : pas de mêlée', () => {
    for (const s of ['Slow', 'Levitate']) {
      let p = partie([id(s)], ['goule'])
      p.monstres[0].pv = p.monstres[0].pvMax = 500
      p = finir(viser(jouer(forcer(p, [10], [1]), 't0', 'm0'), 0, 'guerrier'))
      expect(p.journal.filter((e) => e.genre === 'attaque' && e.auteur === 'm0')).toHaveLength(s === 'Slow' ? 1 : 0)
    }
  })
  it('sorts réservés : un géant n’est pas un humanoïde', () => {
    const p = partie([id('Hold Person')])
    expect(ciblesPossibles(p, p.heros[0], CARTES[id('Hold Person')])).toEqual([])
  })
  it('Aide : maximum relevé le temps du combat, une seule fois', () => {
    let p = partie([id('Aid'), id('Aid')])
    const avant = p.heros[1].pvMax
    p = jouer(p, 't0')
    p.heros[0].action = true
    expect(jouer(p, 't1').heros[1].pvMax).toBe(avant + 5)
    expect(jouer(p, 't1', undefined, 4).heros[1].pvMax).toBe(avant + 15)
  })
})

describe('chaque sort, en jeu', () => {
  const invariants = (p: Partie) => {
    for (const c of [...p.heros, ...p.monstres]) {
      if (!Number.isInteger(c.pv) || c.pv < 0 || c.pv > c.pvMax || !Number.isInteger(caActuelle(c))) throw new Error(`${c.nom} : ${c.pv}/${c.pvMax}`)
    }
    for (const h of p.heros) if (h.emplacements.some((n) => n < 0) || !Number.isInteger(h.temporaires)) throw new Error('emplacement ou PV temporaires')
    if (p.journal.some((e) => /undefined|NaN/.test(e.texte) || (e.montant !== undefined && !Number.isInteger(e.montant)))) throw new Error('journal')
    if (!FINI.includes(p.phase) && !p.monstres.some((m) => m.pv > 0)) throw new Error('fin manquée')
  }
  it.each(CARTES_SORTS.map((c) => [c.nom, c.id]))('%s', (_, sort) => {
    for (let g = 0; g < 6; g++) {
      let p = partie([sort, sort], ['ogre', CARTES[sort].effets?.some((e) => e.etat === 'esprit') ? 'harpy' : 'loup', 'momie', 'mage'], g)
      p.monstres.forEach((m) => { m.pv = m.pvMax = 150 })
      p.heros[1].pv = 40
      if (CARTES[sort].special === 'ranimer') Object.assign(p.heros[1], { pv: 0, mort: true })
      if (CARTES[sort].special === 'stabiliser') p.heros[1].pv = 0
      if (CARTES[sort].purge) p.heros[1].etats[CARTES[sort].purge[0]] = { jusqua: null }
      if (CARTES[sort].seuil) p.monstres.forEach((m) => { m.pv = 45 })
      const h = (): Heros => p.heros[0]
      let joue = false
      for (let tour = 0; tour < 8 && !FINI.includes(p.phase); tour++) {
        for (const c of [...h().main]) {
          const carte = CARTES[c.carte]
          if (carte.srd && !refusCarte(p, h(), carte)) {
            const cibles = ciblesPossibles(p, h(), carte)
            if (carte.cible === 'ennemi') for (const m of p.monstres.filter((x) => cibles.includes(x.id))) {
              const a = apercu(p, h(), carte, m)
              if (![a.touche, a.degats, a.moitie, a.effleure].every(Number.isFinite)) throw new Error('aperçu')
            }
            if (carte.portee === 'melee' && !cibles.length) continue
            p = agir(p, { type: 'carte', heros: 'clerc', uid: c.uid, ...(cibles.length && { cible: cibles[Math.floor(alea(p) * cibles.length)] }) })
            joue ||= c.carte === sort
            invariants(p)
            if (FINI.includes(p.phase)) break
          }
        }
        if (h().rang === 'arriere' && h().mouvement && h().pv && !FINI.includes(p.phase)) p = agir(p, { type: 'rang', heros: 'clerc' })
        if (FINI.includes(p.phase)) break
        p = agir(p, { type: 'fin' })
        while (p.phase === 'reaction') {
          const o = p.attente!.options.find((x) => x.heros === 'clerc')
          joue ||= !!o && !!CARTES[sort].reaction
          p = agir(p, o ? { type: 'reagir', ...o } : { type: 'laisser' })
        }
        invariants(p)
      }
      if (g === 5 && !joue && CARTES[sort].type !== 'reaction') throw new Error('jamais joué')
    }
  })
  it('des parties entières avec des sorts au hasard se terminent', () => {
    for (let g = 0; g < 40; g++) {
      const niveau = 1 + (g % 20)
      const fiches = (['clerc', 'magicien', 'guerrier'] as const).map((c, i) => {
        const l = CARTES_SORTS.map((x) => x.id)
        return normaliser({ ...nouvelleFiche(c, niveau), sorts: l.filter((_, k) => (k * 7 + g * 13 + i) % 9 === 0) })
      })
      let p = nouvellePartie(fiches, ['ogre', 'loup', 'squelette'], g)
      let coups = 0
      while (!FINI.includes(p.phase)) {
        const a: Action = choisir(p)
        p = agir(p, a)
        invariants(p)
        if (++coups > 3000) throw new Error('partie sans fin')
      }
    }
  })
})

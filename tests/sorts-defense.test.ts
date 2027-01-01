// Ticket #215 : la défense des monstres, seconde moitié. Bénédiction, Pas brumeux, Contresort, Ténèbres et nuage.
import { describe, expect, it } from 'vitest'
import { baseDe } from '../src/moteur/cartes'
import { agir, apercu, attaquesDe, choixDuMeneur, modeContre, nouvellePartie, refus, voileSur } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Partie } from '../src/moteur/types'
import type { Terrain } from '../src/moteur/terrain'
import { bulle } from '../src/ui/bulles'
import { detailAttaque, particularites, vueCombat, type VueCombat } from '../src/ui/combat'
import { texteEvenement } from '../src/ui/textes-journal'
import type { Reglages } from '../src/ui/stockage'

/** Le héros se laisse toucher : CA basse, beaucoup de PV, ni main ni pioche. Les jets des monstres sont à `jet`, ceux des héros à `jetHeros`. */
function partie(monstres: string[], classes: Classe[] = ['guerrier'], jet = 12, terrain: Terrain = {}, jetHeros = 10): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 11)), monstres, 1, terrain)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 1, pv: 900, pvMax: 900, traits: [], resistances: [] })
  p.destin = { heros: Array<number>(60).fill(jetHeros), monstres: Array<number>(60).fill(jet) }
  return p
}
const fin = (p: Partie) => {
  let q = agir(p, { type: 'fin' })
  while (q.phase === 'reaction') q = agir(q, { type: 'laisser' })
  return q
}
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
const numero = (id: string, test: (a: ReturnType<typeof attaquesDe>[number]) => boolean) => PROFILS[id].attaques.findIndex(test)
const beni = (p: Partie) => p.monstres.filter((m) => m.etats.beni)

/** Un magicien qui tient deux fois la boule de feu (niveau 3) contre les monstres donnés. */
function lanceur(monstres: string[], jetHeros = 10) {
  const p = partie(monstres, ['magicien'], 12, {}, jetHeros)
  p.heros[0].main = [{ uid: 'c1', carte: 'boule-feu' }, { uid: 'c2', carte: 'boule-feu' }]
  return p
}
const lancer = (p: Partie, uid = 'c1') => {
  const a = { type: 'carte' as const, heros: p.heros[0].id, uid, cible: 'm0' }
  const motif = refus(p, a)
  if (motif) throw new Error(`refusé : ${motif}`)
  return agir(p, a)
}

describe('les cinq noms quittent simplifie', () => {
  it('Counterspell, Bless, Misty Step, Darkness et Fog Cloud ne sont plus notés', () => {
    for (const m of MONSTRES) for (const x of ['Counterspell', 'Bless', 'Misty Step', 'Darkness', 'Fog Cloud']) expect(m.simplifie ?? [], `${m.srd} ${x}`).not.toContain(x)
  })
  it('les monstres du SRD qui lancent ces sorts les ont', () => {
    for (const id of ['mage', 'archmage', 'liche']) expect(PROFILS[id].contresort, id).toBeTruthy()
    expect(PROFILS.liche.contresort).toEqual({ dd: 20 })
    expect(PROFILS.mage.contresort).toEqual({ dd: 14, fois: 3 })
    for (const [id, nom, fois] of [['priest', 'Bénédiction', 3], ['priest-acolyte', 'Bénédiction', 1], ['couatl', 'Bénédiction', 2], ['mage', 'Pas brumeux', 3], ['archmage', 'Pas brumeux', 3], ['cloud-giant', 'Pas brumeux', undefined], ['cloud-giant', 'Nappe de brouillard', undefined], ['ice-mephit', 'Nappe de brouillard', 1], ['oni', 'Ténèbres', 1], ['drider', 'Ténèbres', undefined], ['glabrezu', 'Ténèbres', undefined]] as const) {
      const a = PROFILS[id].attaques.find((x) => x.nom === nom)
      expect(a, `${id} ${nom}`).toBeTruthy()
      expect(a!.fois, `${id} ${nom}`).toBe(fois)
    }
    expect(PROFILS.drider.attaques.find((a) => a.nom === 'Ténèbres')).toMatchObject({ actionBonus: true, recharge: expect.any(Number) })
  })
})

describe('numéros d’attaque d’un combat enregistré', () => {
  it('les sorts d’effet viennent après toutes les autres attaques : les numéros d’avant ne bougent pas', () => {
    for (const m of MONSTRES) {
      const effet = m.attaques.map((a) => !!(a.soutien || a.rang || a.zone || a.protege || a.leve || a.dissipe))
      expect(effet.lastIndexOf(false), m.srd).toBeLessThan(effet.indexOf(true) < 0 ? Infinity : effet.indexOf(true))
    }
  })
  it('un prêtre qui avait annoncé son soin le joue toujours', () => {
    const i = numero('priest', (a) => a.type === 'soutien' && a.des > 0)
    const p = partie(['priest', 'ogre'])
    p.monstres[1].pv = 10
    p.monstres[0].intention = { attaque: i, cible: p.heros[0].id }
    const q = fin(p)
    expect(q.monstres[1].pv).toBeGreaterThan(10)
    expect(q.monstres[0].usages[i]).toBe(1)
  })
})

describe('une seule zone à la fois, même annoncée avant', () => {
  it('deux lanceurs annoncent la zone : la seconde remplace la première, sans laisser de concentration orpheline', () => {
    const p = partie(['glabrezu', 'oni', 'ogre'])
    for (const [m, id] of [[p.monstres[0], 'glabrezu'], [p.monstres[1], 'oni']] as const) m.intention = { attaque: numero(id, (a) => a.zone === 'voile'), cible: p.heros[0].id }
    const q = fin(p)
    expect(q.voile?.source).toBe('m1')
    expect(q.monstres[0].concentre).toBeUndefined()
    expect(q.monstres[1].concentre).toBe('voile')
  })
  it('un monstre qui se concentre sur la zone ne bénit pas, et le drider laisse la sienne à la zone en cours', () => {
    const p = partie(['glabrezu', 'priest', 'drider'])
    p.monstres[0].intention = { attaque: numero('glabrezu', (a) => a.zone === 'voile'), cible: p.heros[0].id }
    const q = fin(p)
    expect(q.voile?.source).toBe('m0')
    expect(q.monstres[2].concentre).toBeUndefined()
    // Le prêtre bénit quand même : sa concentration est libre.
    expect(q.monstres[1].concentre).toBe('beni')
  })
  it('Bénédiction n’est pas lancée par un monstre qui se concentre déjà sur une zone', () => {
    const p = partie(['oni', 'priest'])
    p.monstres[1].concentre = 'voile'
    p.voile = { rang: 'avant', jusqua: p.manche + 1, source: 'm1', nom: 'Ténèbres' }
    expect(cles(fin(p), 'journal.beni')).toBe(0)
  })
})

describe('Bénédiction', () => {
  it('le prêtre la lance en action bonus : trois alliés debout au plus, lui compris, et il attaque quand même', () => {
    const p = fin(partie(['priest', 'ogre', 'ogre', 'ogre']))
    expect(beni(p).length).toBe(3)
    expect(p.monstres[0].etats.beni).toMatchObject({ jusqua: null, source: 'm0' })
    expect(p.monstres[0].usages[numero('priest', (a) => a.soutien === 'beni')]).toBe(1)
    expect(p.monstres[0].concentre).toBe('beni')
    expect(cles(p, 'journal.beni')).toBe(1)
    expect(p.journal.some((e) => e.auteur === 'm0' && /^journal\.(monstre|vise)/.test(e.cle ?? ''))).toBe(true)
  })
  it('+2 aux attaques, et aux sauvegardes', () => {
    const p = fin(partie(['priest', 'ogre']))
    const coups = p.journal.filter((e) => e.cle === 'journal.monstre' && e.auteur === 'm1')
    expect(coups.length).toBeGreaterThan(0)
    const ogre = PROFILS.ogre.attaques[0]
    expect(coups[0].destin!.bonus).toBe(ogre.bonus + 2)
  })
  it('elle ne se cumule pas : deux prêtres, une seule Bénédiction', () => {
    const p = fin(partie(['priest', 'priest', 'ogre']))
    expect(cles(p, 'journal.beni')).toBe(1)
    expect(p.monstres[1].concentre).toBeUndefined()
  })
  it('un acolyte n’a qu’une utilisation par combat', () => {
    let p = partie(['priest-acolyte', 'ogre'])
    p = fin(p)
    expect(cles(p, 'journal.beni')).toBe(1)
    // L'effet tombe (concentration rompue), l'acolyte n'a plus d'usage.
    for (const m of p.monstres) delete m.etats.beni
    delete p.monstres[0].concentre
    p = fin(p)
    expect(cles(p, 'journal.beni')).toBe(1)
  })
  it('un coup qui rate la sauvegarde de concentration l’interrompt', () => {
    let p = fin(partie(['priest', 'ogre'], ['magicien'], 1))
    expect(beni(p).length).toBe(2)
    p.heros[0].main = [{ uid: 'c1', carte: 'projectile' }]
    p.destin.monstres = Array<number>(60).fill(1)
    p = agir(p, { type: 'carte', heros: p.heros[0].id, uid: 'c1', cible: 'm0' })
    expect(beni(p).length).toBe(0)
    expect(p.monstres[0].concentre).toBeUndefined()
    expect(cles(p, 'journal.concentration.monstre')).toBe(1)
  })
  it('un prêtre vaincu ne bénit plus personne', () => {
    let p = fin(partie(['priest', 'ogre'], ['magicien']))
    p.monstres[0].pv = 1
    p.heros[0].main = [{ uid: 'c1', carte: 'projectile' }]
    p = agir(p, { type: 'carte', heros: p.heros[0].id, uid: 'c1', cible: 'm0' })
    expect(p.monstres[0].pv).toBe(0)
    expect(beni(p).length).toBe(0)
  })
  it('un prêtre endormi perd sa concentration au début de la manche suivante', () => {
    let p = fin(partie(['priest', 'ogre'], ['guerrier'], 12))
    p = structuredClone(p)
    p.monstres[0].etats.endormi = { jusqua: null }
    p = fin(p)
    expect(beni(p).length).toBe(0)
  })
})

describe('Pas brumeux', () => {
  const feu: Terrain = { danger: { monstres: { avant: 'feu' } } }
  it('un monstre sur un rang en feu passe à l’autre rang, en action bonus, sans perdre son attaque', () => {
    const p0 = partie(['mage'], ['guerrier'], 12, feu)
    p0.monstres[0].rang = 'avant'
    const p = fin(p0)
    expect(p.monstres[0].rang).toBe('arriere')
    expect(cles(p, 'journal.sort.bonus')).toBe(1)
    expect(cles(p, 'journal.passe.arriere')).toBe(1)
    expect(p.monstres[0].usages[numero('mage', (a) => a.rang === 'change')]).toBe(1)
    expect(p.journal.some((e) => e.auteur === 'm0' && /^journal\.(monstre|vise)/.test(e.cle ?? ''))).toBe(true)
  })
  it('sans danger, il ne bouge pas', () => {
    const p = fin(partie(['mage']))
    expect(p.monstres[0].rang).toBe('arriere')
    expect(cles(p, 'journal.sort.bonus')).toBe(0)
  })
  it('un monstre entravé ou à terre ne bouge pas', () => {
    for (const etat of ['entrave', 'aTerre'] as const) {
      const p0 = partie(['mage'], ['guerrier'], 12, feu)
      p0.monstres[0].rang = 'avant'
      p0.monstres[0].etats[etat] = { jusqua: null }
      expect(fin(p0).monstres[0].rang, etat).toBe('avant')
    }
  })
  it('sans utilisation de reste, il ne le lance pas', () => {
    const p0 = partie(['mage'], ['guerrier'], 12, feu)
    p0.monstres[0].rang = 'avant'
    p0.monstres[0].usages[numero('mage', (a) => a.rang === 'change')] = 3
    expect(fin(p0).monstres[0].rang).toBe('avant')
  })
  it('il ne saute pas sur une fosse connue ni sur un rang aussi dangereux', () => {
    const p0 = partie(['mage'], ['guerrier'], 12, { danger: { monstres: { avant: 'feu', arriere: 'ronces' } } })
    p0.monstres[0].rang = 'avant'
    expect(fin(p0).monstres[0].rang).toBe('avant')
    const p1 = partie(['mage'], ['guerrier'], 12, { ...feu, piegeMonstres: 'arriere' })
    p1.monstres[0].rang = 'avant'
    const q = fin(p1)
    expect(q.monstres[0].rang).toBe('avant')
    expect(q.terrain!.piegeMonstres).toBe('arriere')
  })
  it('un tireur à l’avant que d’autres monstres couvrent se met à l’abri', () => {
    const p0 = partie(['ogre', 'archmage'])
    p0.monstres[1].rang = 'avant'
    p0.monstres[1].pv = 60
    expect(fin(p0).monstres[1].rang).toBe('arriere')
  })
})

describe('Contresort', () => {
  it('sauvegarde ratée : le sort n’a aucun effet, l’action est perdue, mais l’emplacement est gardé', () => {
    const p = lanceur(['mage', 'ogre'])
    const avant = [...p.heros[0].emplacements]
    const q = lancer(p)
    expect(q.heros[0].emplacements).toEqual(avant)
    expect(q.heros[0].action).toBe(false)
    expect(q.monstres.map((m) => m.pv)).toEqual(p.monstres.map((m) => m.pv))
    expect(q.heros[0].main.map((c) => c.uid)).toEqual(['c2'])
    expect(q.monstres[0].contres).toBe(1)
    expect(cles(q, 'journal.contresort')).toBe(1)
    expect(cles(q, 'journal.contresort.echec')).toBe(1)
  })
  it('sauvegarde réussie : le sort part et l’emplacement est dépensé, l’usage du monstre aussi', () => {
    const p = lanceur(['mage', 'ogre'], 20)
    const avant = p.heros[0].emplacements.reduce((s, n) => s + n, 0)
    const q = lancer(p)
    expect(q.heros[0].emplacements.reduce((s, n) => s + n, 0)).toBe(avant - 1)
    expect(q.monstres.some((m, i) => m.pv < p.monstres[i].pv)).toBe(true)
    expect(q.monstres[0].contres).toBe(1)
    expect(cles(q, 'journal.contresort')).toBe(1)
    expect(cles(q, 'journal.contresort.echec')).toBe(0)
  })
  it('une fois par manche', () => {
    const p = lanceur(['mage', 'ogre'])
    const q = lancer(p)
    q.heros[0].action = true
    const r = lancer(q, 'c2')
    expect(r.monstres[0].contres).toBe(1)
    expect(cles(r, 'journal.contresort')).toBe(1)
    expect(r.monstres.some((m, i) => m.pv < p.monstres[i].pv)).toBe(true)
  })
  it('la règle est la même quel que soit le niveau du sort', () => {
    const p = lanceur(['liche'])
    p.heros[0].main = [{ uid: 'c1', carte: 'projectile' }]
    const q = lancer(p)
    expect(cles(q, 'journal.contresort.echec')).toBe(1)
    expect(q.monstres[0].pv).toBe(p.monstres[0].pv)
  })
  it('les usages du mage sont comptés (3 par combat) ; la liche contre à volonté', () => {
    const p = lanceur(['mage', 'ogre'])
    p.monstres[0].contres = 3
    expect(cles(lancer(p), 'journal.contresort')).toBe(0)
    const l = lanceur(['liche'])
    l.monstres[0].contres = 50
    expect(cles(lancer(l), 'journal.contresort')).toBe(1)
  })
  it('deux monstres qui savent Contresort : un seul essaie', () => {
    const q = lancer(lanceur(['mage', 'mage']))
    expect(q.monstres[0].contres).toBe(1)
    expect(q.monstres[1].contres).toBeUndefined()
  })
  it('un monstre endormi, réduit au silence ou sans usage de reste ne contre pas', () => {
    for (const etat of ['endormi', 'silence'] as const) {
      const p = lanceur(['mage'])
      p.monstres[0].etats[etat] = { jusqua: null }
      expect(cles(lancer(p), 'journal.contresort'), etat).toBe(0)
    }
  })
  it('une carte sans emplacement n’est pas contrée', () => {
    const p = partie(['mage'], ['magicien'])
    const q = agir(p, { type: 'base', heros: p.heros[0].id, cible: 'm0' })
    expect(cles(q, 'journal.contresort')).toBe(0)
  })
  it('un sort de zone contré ne touche personne', () => {
    const p = lanceur(['mage', 'mage', 'ogre'])
    const q = lancer(p)
    expect(q.monstres.map((m) => m.pv)).toEqual(p.monstres.map((m) => m.pv))
  })
  it('l’intelligence artificielle des héros continue de jouer : la partie va au bout', () => {
    const p = partie(['liche'], ['magicien'], 12)
    expect(p.monstres[0].contres).toBeUndefined()
    expect(refus(p, { type: 'fin' })).toBeNull()
  })
})

describe('Ténèbres et nuage', () => {
  const lanceVoile = (id: string, nom: string, jet = 12) => {
    const p = partie([id, 'ogre'], ['guerrier'], jet)
    const i = numero(id, (a) => a.nom === nom)
    p.monstres[0].intention = { attaque: i, cible: p.heros[0].id }
    return { p, i }
  }
  it('le glabrezu lance Ténèbres : son rang est voilé, les héros l’attaquent avec un désavantage', () => {
    const { p, i } = lanceVoile('glabrezu', 'Ténèbres')
    const avant = apercu(p, p.heros[0], baseDe(p.heros[0]), p.monstres[0]).touche
    const q = fin(p)
    expect(q.voile).toMatchObject({ rang: 'avant', source: 'm0', nom: 'Ténèbres', voitTout: true, jusqua: p.manche + 1 })
    expect(q.monstres[0].usages[i]).toBeUndefined()
    expect(q.monstres[0].concentre).toBe('voile')
    expect(cles(q, 'journal.voile')).toBe(1)
    const apres = apercu(q, q.heros[0], baseDe(q.heros[0]), q.monstres[0]).touche
    expect(apres).toBeLessThan(avant)
    expect(voileSur(q, 'avant')).toBeTruthy()
    expect(voileSur(q, 'arriere')).toBeUndefined()
  })
  it('un monstre dans la zone attaque lui aussi avec un désavantage, sauf celui qui voit à travers', () => {
    const { p } = lanceVoile('glabrezu', 'Ténèbres')
    const q = fin(p)
    expect(modeContre(q, q.monstres[1], 0, q.heros[0].id)).toBe(-1)
    expect(modeContre(q, q.monstres[0], 0, q.heros[0].id)).toBe(0)
  })
  it('l’oni le lance une fois : il n’a plus d’usage ensuite', () => {
    const { p, i } = lanceVoile('oni', 'Ténèbres')
    const q = fin(p)
    expect(q.voile?.nom).toBe('Ténèbres')
    expect(q.monstres[0].usages[i]).toBe(1)
    // L'oni est invisible (avantage) : son désavantage annule celui du voile. L'ogre du même rang n'a que le désavantage.
    expect(modeContre(q, q.monstres[1], 0, q.heros[0].id)).toBe(-1)
  })
  it('le nuage du méphite de glace voile son rang', () => {
    const { p } = lanceVoile('ice-mephit', 'Nappe de brouillard')
    expect(fin(p).voile?.nom).toBe('Nappe de brouillard')
  })
  it('la zone dure deux manches, puis s’efface et le monstre ne se concentre plus', () => {
    const { p } = lanceVoile('glabrezu', 'Ténèbres')
    let q = fin(p)
    const m1 = q.manche
    expect(voileSur(q, 'avant')).toBeTruthy()
    q = fin(q)
    expect(q.manche).toBe(m1 + 1)
    q = fin(q)
    expect(q.manche).toBe(m1 + 2)
    expect(q.voile).toBeUndefined()
    expect(q.monstres[0].concentre).toBeUndefined()
  })
  it('une seule zone à la fois : le deuxième lanceur ne peut pas en poser une', () => {
    const { p } = lanceVoile('glabrezu', 'Ténèbres')
    const q = fin(p)
    const g = q.monstres[1]
    expect(choixDuMeneur(q, g).length).toBeGreaterThan(0)
    const i = numero('glabrezu', (a) => a.zone === 'voile')
    expect(choixDuMeneur({ ...q, monstres: [{ ...q.monstres[0], profil: 'glabrezu' }] }, q.monstres[0]).some((o) => o.attaque === i)).toBe(false)
  })
  it('un coup qui rate la concentration défait la zone', () => {
    const p = partie(['oni', 'ogre'], ['magicien'], 1)
    p.monstres[0].intention = { attaque: numero('oni', (a) => a.zone === 'voile'), cible: p.heros[0].id }
    let q = fin(p)
    expect(q.voile).toBeTruthy()
    q.heros[0].main = [{ uid: 'c1', carte: 'projectile' }]
    q.destin.monstres = Array<number>(60).fill(1)
    q = agir(q, { type: 'carte', heros: q.heros[0].id, uid: 'c1', cible: 'm0' })
    expect(q.voile).toBeUndefined()
    expect(cles(q, 'journal.concentration.monstre')).toBe(1)
  })
  it('le monstre vaincu emporte sa zone', () => {
    const p = partie(['oni', 'ogre'], ['magicien'])
    p.monstres[0].intention = { attaque: numero('oni', (a) => a.zone === 'voile'), cible: p.heros[0].id }
    let q = fin(p)
    q.monstres[0].pv = 1
    q.heros[0].main = [{ uid: 'c1', carte: 'projectile' }]
    q = agir(q, { type: 'carte', heros: q.heros[0].id, uid: 'c1', cible: 'm0' })
    expect(q.voile).toBeUndefined()
  })
  it('un héros qui ne vise que l’autre rang n’a aucun désavantage', () => {
    const p = partie(['archmage', 'ogre'])
    p.monstres[0].intention = null
    p.voile = { rang: 'arriere', jusqua: p.manche + 1, source: 'm0', nom: 'Ténèbres' }
    p.monstres[0].concentre = 'voile'
    const ogre = apercu(p, p.heros[0], baseDe(p.heros[0]), p.monstres[1]).touche
    p.voile = undefined
    expect(apercu(p, p.heros[0], baseDe(p.heros[0]), p.monstres[1]).touche).toBe(ogre)
  })
})

describe('mode meneur', () => {
  it('Ténèbres se choisit comme un autre sort ; Bénédiction se joue toute seule', () => {
    let p = nouvellePartie([nouvelleFiche('guerrier')], ['glabrezu', 'priest'], 1, {}, true)
    p.heros[0].pv = p.heros[0].pvMax = 900
    const i = numero('glabrezu', (a) => a.zone === 'voile')
    expect(choixDuMeneur(p, p.monstres[0]).some((o) => o.attaque === i && o.cibles.length === 0)).toBe(true)
    // Le sort de bonus n'est jamais proposé comme attaque principale.
    expect(choixDuMeneur(p, p.monstres[1]).every((o) => !attaquesDe(p.monstres[1])[o.attaque].actionBonus)).toBe(true)
    p = agir(p, { type: 'meneur', monstre: 'm0', attaque: i })
    p = agir(p, { type: 'meneur', monstre: 'm1', auto: true })
    p = fin(p)
    expect(p.voile?.nom).toBe('Ténèbres')
    expect(beni(p).length).toBe(2)
  })
})

describe('journal, fiche et infobulle, en français et en anglais', () => {
  it('le journal nomme le monstre et le sort', () => {
    const p = fin(partie(['priest', 'ogre']))
    const e = p.journal.find((x) => x.cle === 'journal.beni')!
    expect(e.texte).toMatch(/^Prêtre lance Bénédiction : Prêtre, Ogre reçoivent \+2/)
    expect(texteEvenement(e, p, 'en')).toMatch(/^Priest casts Bless: Priest, Ogre gain \+2/)
    const c = lancer(lanceur(['mage']))
    const k = c.journal.find((x) => x.cle === 'journal.contresort')!
    expect(k.texte).toMatch(/^Mage lance Contresort contre Boule de feu de /)
    expect(texteEvenement(k, c, 'en')).toMatch(/^Mage casts Counterspell against Fireball from /)
    const { p: v } = { p: (() => { const q = partie(['glabrezu', 'ogre']); q.monstres[0].intention = { attaque: numero('glabrezu', (a) => a.zone === 'voile'), cible: q.heros[0].id }; return fin(q) })() }
    const z = v.journal.find((x) => x.cle === 'journal.voile')!
    expect(z.texte).toMatch(/^Glabrezu lance Ténèbres : le rang avant des monstres/)
    expect(texteEvenement(z, v, 'en')).toMatch(/^Glabrezu casts Darkness: the monsters’ front rank/)
  })
  it('la fiche liste les sorts et le Contresort', () => {
    const l = (id: string, langue: 'fr' | 'en') => PROFILS[id].attaques.map((a) => detailAttaque(a, PROFILS[id], langue)).join(' | ')
    expect(l('priest', 'fr')).toMatch(/Bénédiction \(sort, action bonus\) : jusqu’à trois alliés/)
    expect(l('priest', 'en')).toMatch(/Bless \(spell, bonus action\): up to three standing allies/)
    expect(l('mage', 'fr')).toMatch(/Pas brumeux \(sort, action bonus\) : change de rang, 3 fois par combat/)
    expect(l('mage', 'en')).toMatch(/Misty Step \(spell, bonus action\): changes rank/)
    expect(l('glabrezu', 'fr')).toMatch(/Ténèbres \(sort\) : voile son rang/)
    expect(l('glabrezu', 'en')).toMatch(/Darkness \(spell\): obscures its rank/)
    expect(l('cloud-giant', 'en')).toMatch(/Fog Cloud \(spell\)/)
    expect(particularites(PROFILS.liche, undefined, 'fr').join(' | ')).toMatch(/Contresort \(réaction, une fois par manche\).*DD 20/)
    expect(particularites(PROFILS.mage, undefined, 'en').join(' | ')).toMatch(/Counterspell \(reaction, once per round, 3 per combat\).*DC 14/)
  })
  it('l’infobulle de la figure les reprend', () => {
    const p = partie(['liche', 'priest'])
    const v: VueCombat = { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] }
    const reglages = (langue: 'fr' | 'en') => ({ fiches: [], groupe: [], rencontre: 'pont', difficulte: 'modérée', libre: [], partie: null, depart: null, rapide: false, langue, auto: [], tutoriel: { propose: true, etape: null, partie: null } }) as unknown as Reglages
    expect(bulle('figure|m0', v, reglages('fr'))).toMatch(/Contresort/)
    expect(bulle('figure|m0', v, reglages('en'))).toMatch(/Counterspell/)
    expect(bulle('figure|m1', v, reglages('fr'))).toMatch(/Bénédiction/)
    expect(bulle('figure|m1', v, reglages('en'))).toMatch(/Bless/)
  })
  it('le rang voilé porte une étiquette et son infobulle, en français et en anglais', () => {
    const p = partie(['glabrezu', 'liche'])
    const v: VueCombat = { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] }
    expect(vueCombat(v)).not.toContain('voile|monstres')
    p.voile = { rang: p.monstres[0].rang, jusqua: p.manche + 1, source: 'm0', nom: 'Ténèbres', voitTout: true }
    expect(vueCombat(v)).toContain('Ténèbres : désavantage')
    expect(vueCombat({ ...v, langue: 'en' })).toContain('Darkness: disadvantage')
    const reglages = { langue: 'en' } as unknown as Reglages
    expect(bulle(`voile|monstres|${p.voile.rang}`, v, reglages)).toMatch(/obscured|disadvantage/)
    p.monstres[0].pv = 0
    expect(vueCombat(v)).not.toContain('voile|monstres')
  })
})

describe('anciens combats et monstres maison', () => {
  it('un combat enregistré avant le ticket (sans voile, sans compteurs) se joue sans erreur', () => {
    const p = partie(['mage', 'priest', 'glabrezu'], ['magicien'])
    const ancien = JSON.parse(JSON.stringify(p)) as Partie
    delete ancien.voile
    for (const m of ancien.monstres) { delete m.contres; delete m.contreManche; delete m.concentre }
    ancien.heros[0].main = [{ uid: 'c1', carte: 'boule-feu' }]
    const q = fin(lancer(ancien))
    expect(q.phase === 'heros' || q.phase === 'victoire' || q.phase === 'defaite').toBe(true)
  })
  it('un monstre maison sans ces champs n’a ni contresort, ni zone, ni bonus', () => {
    const maison = { ...PROFILS.ogre, id: 'ogre-maison', maison: true as const }
    expect(maison.contresort).toBeUndefined()
    expect(maison.attaques.some((a) => a.actionBonus || a.zone || a.rang || a.soutien)).toBe(false)
  })
})

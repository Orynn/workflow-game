// Ticket #196 : les coups que le jeu jouait en les simplifiant. Élan, attaque suivie d'un pouvoir, monstre ou héros blessé,
// déchaînement et berserk, avec les valeurs du SRD.
import { describe, expect, it } from 'vitest'
import { aElan, agir, attaquesDe, blesse, choixDuMeneur, conditionsDuCoup, nouvellePartie, suiteDe } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Partie } from '../src/moteur/types'
import { detailAttaque, particularites } from '../src/ui/combat'
import { texteEvenement } from '../src/ui/textes-journal'

/** Le héros se laisse toucher : CA basse, beaucoup de PV, ni main ni pioche. Les jets des monstres sont à 12. */
function partie(monstres: string[], classes: Classe[] = ['guerrier'], graine = 1): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, graine)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 1, pv: 80, pvMax: 80, traits: [], resistances: [] })
  p.destin = { heros: [], monstres: Array<number>(40).fill(12) }
  return p
}
const fin = (p: Partie) => agir(p, { type: 'fin' })
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
const perdu = (p: Partie) => p.heros[0].pvMax - p.heros[0].pv

describe('élan', () => {
  it('le premier coup de mêlée ajoute des dégâts et jette le héros à terre', () => {
    const avec = fin(partie(['boar']))
    const sans = partie(['boar'])
    sans.monstres[0].elanPris = true
    const apres = fin(sans)
    expect(cles(avec, 'journal.elan')).toBe(1)
    expect(cles(apres, 'journal.elan')).toBe(0)
    expect(perdu(avec)).toBeGreaterThan(perdu(apres))
    // Le héros jeté à terre se relève au début de la manche suivante, en perdant son déplacement.
    expect(cles(avec, 'journal.releve')).toBe(1)
    expect(cles(apres, 'journal.releve')).toBe(0)
  })
  it('une seule fois par combat : la manche suivante, plus d’élan', () => {
    const p = fin(fin(partie(['boar'])))
    expect(cles(p, 'journal.elan')).toBe(1)
    expect(p.monstres[0].elanPris).toBe(true)
  })
  it('un héros qui ne perd jamais son tour : il agit à la manche suivante', () => {
    const p = fin(partie(['boar']))
    expect(p.phase).toBe('heros')
    expect(p.heros[0]).toMatchObject({ action: true, bonus: true, reaction: true })
  })
  it('contre un héros à l’arrière (quand personne n’est à l’avant), le premier coup a aussi son élan', () => {
    const p = fin(partie(['boar'], ['magicien']))
    expect(p.heros[0].rang).toBe('arriere')
    expect(cles(p, 'journal.elan')).toBe(1)
  })
  it('un coup au passage (le héros quitte l’avant) n’a pas d’élan et n’en dépense pas', () => {
    let p = partie(['boar'])
    p = agir(p, { type: 'rang', heros: p.heros[0].id })
    expect(cles(p, 'journal.elan')).toBe(0)
    expect(p.monstres[0].elanPris).toBeUndefined()
  })
  it('un changement de rang rend l’élan', () => {
    const p = partie(['giant-boar'], ['guerrier'], 1)
    Object.assign(p, { terrain: { piegeMonstres: 'arriere' } })
    p.monstres[0].pv = Math.floor(p.monstres[0].pvMax / 2)
    const q = fin(p)
    expect(q.monstres[0].rang).toBe('arriere')
    expect(q.monstres[0].elanPris).toBeUndefined()
  })
  it('un monstre neuf, invoqué en cours de combat, a son élan', () => {
    const p = partie(['seigneur-momie'])
    p.heros[0].pv = p.heros[0].pvMax = 9999
    // Un peu au-dessus du seuil de la phase, et rongé : la phase invoque à la fin de la manche.
    p.monstres[0].pv = Math.floor(PROFILS['seigneur-momie'].pv * 0.5) + 1
    p.monstres[0].etats.ronge = { jusqua: null, valeur: 5, degats: 'force' }
    const q = fin(p)
    const renforts = q.monstres.filter((m) => m.arrivee !== undefined)
    expect(renforts.length).toBeGreaterThan(0)
    expect(renforts.every((m) => m.elanPris === undefined)).toBe(true)
  })
  it('l’élan est un coup de mêlée : un tireur ne le dépense pas', () => {
    const m = PROFILS['triceratops']
    expect(aElan({ ...partie(['triceratops']).monstres[0] }, m.attaques[0])).toBe(true)
    expect(aElan({ ...partie(['triceratops']).monstres[0], elanPris: true }, m.attaques[0])).toBe(false)
    expect(aElan(partie(['triceratops']).monstres[0], { ...m.attaques[0], type: 'distance' })).toBe(false)
  })
  it('les valeurs viennent du SRD : le sanglier ajoute 1d6, le tricératops 2d8, le sanglier géant 2d6', () => {
    const dans = (id: string) => PROFILS[id].attaques[0].si!.find((s) => s.quand === 'elan')
    expect(dans('boar')).toEqual({ quand: 'elan', des: 3.5, chute: true })
    expect(dans('triceratops')).toEqual({ quand: 'elan', des: 9, chute: true })
    expect(dans('giant-boar')).toEqual({ quand: 'elan', des: 7, chute: true })
    expect(dans('rhinoceros')).toEqual({ quand: 'elan', des: 9, chute: true })
  })
})

describe('attaque et pouvoir dans la même manche', () => {
  it('la momie enchaîne son regard après ses poings, dans la même manche', () => {
    const p = fin(partie(['momie']))
    expect(cles(p, 'journal.enchaine')).toBe(1)
    expect(p.journal.some((e) => e.cle === 'journal.vise.heros' && e.texte.includes('Regard terrifiant'))).toBe(true)
    expect(p.monstres[0].usages).toBeDefined()
    expect(p.heros[0].action).toBe(true)
  })
  it('pouvoir déjà utilisé (recharge) : seule l’attaque reste', () => {
    const p = partie(['momie'])
    p.monstres[0].epuisees = [1]
    expect(suiteDe(p, p.monstres[0], attaquesDe(p.monstres[0])[0])).toBeUndefined()
    const q = fin(p)
    expect(cles(q, 'journal.enchaine')).toBe(0)
    expect(cles(q, 'journal.monstre')).toBeGreaterThan(0)
  })
  it('le pouvoir ne part jamais seul : il n’est pas dans les choix du meneur', () => {
    const p = nouvellePartie([nouvelleFiche('guerrier', 9)], ['momie', 'seigneur-momie'], 1, {}, true)
    for (const m of p.monstres) {
      const choix = choixDuMeneur(p, m).map((c) => c.attaque)
      const seuls = attaquesDe(m).flatMap((a, i) => (a.ensuite ? [i] : []))
      expect(seuls.length).toBeGreaterThan(0)
      expect(choix.some((i) => seuls.includes(i))).toBe(false)
    }
  })
  it('le seigneur momie suit le SRD : un poing ou une énergie négative, puis le regard (DD 17, 25 psychiques, entrave)', () => {
    const pr = PROFILS['seigneur-momie']
    expect(pr.attaques[0]).toMatchObject({ nom: 'Poing putréfiant', nombre: 1, puis: [4] })
    expect(pr.attaques[1]).toMatchObject({ nom: 'Énergie négative', nombre: 1, puis: [4] })
    expect(pr.attaques[4]).toMatchObject({ nom: 'Regard terrifiant', des: 25, sauvegarde: { carac: 'sag', dd: 17 }, ensuite: true, surTouche: { etat: 'entrave', duree: 1 } })
    expect(pr.simplifie ?? []).not.toContain('Multiattack')
  })
  it('les monstres convertis : tous les pouvoirs enchaînés existent et ne partent que derrière une attaque', () => {
    const avec = MONSTRES.filter((m) => m.attaques.some((a) => a.puis))
    expect(avec.map((m) => m.id)).toEqual(expect.arrayContaining(['aboleth', 'chuul', 'doppelganger', 'erinyes', 'sphinx-of-valor', 'succubus', 'chain-devil', 'kraken', 'behir', 'giant-constrictor-snake', 'momie', 'seigneur-momie']))
    for (const m of avec) for (const a of m.attaques.filter((x) => x.puis)) {
      expect(a.type === 'souffle', m.id).toBe(false)
      for (const i of a.puis!) expect(m.attaques[i], `${m.id} ${i}`).toMatchObject({ type: 'souffle', ensuite: true })
    }
  })
  it('un monstre qui ne peut pas agir ne dit « ne peut agir » qu’une fois, même avec un pouvoir enchaîné', () => {
    const p = partie(['momie'])
    p.monstres[0].etats.endormi = { jusqua: 99 }
    const q = fin(p)
    expect(cles(q, 'journal.ne.peut.agir')).toBe(1)
    expect(cles(q, 'journal.enchaine')).toBe(0)
    expect(q.heros[0].pv).toBe(q.heros[0].pvMax)
  })
  it('le silence n’empêche pas le regard, qui n’est pas un sort', () => {
    const p = partie(['momie'])
    p.monstres[0].etats.silence = { jusqua: 99 }
    expect(cles(fin(p), 'journal.enchaine')).toBe(1)
  })
  it('un pouvoir qui pointe une attaque de phase pas encore commencée est ignoré', () => {
    const p = partie(['momie'])
    const m = p.monstres[0]
    expect(suiteDe(p, m, { ...attaquesDe(m)[0], puis: [9] })).toBeUndefined()
  })
  it('un pouvoir à plusieurs choix : le premier qui est disponible part', () => {
    const p = partie(['aboleth'])
    const m = p.monstres[0]
    const a = attaquesDe(m).find((x) => x.puis)!
    expect(a.puis!.length).toBeGreaterThan(1)
    expect(suiteDe(p, m, a)).toBe(a.puis![0])
    m.epuisees = [a.puis![0]]
    expect(suiteDe(p, m, a)).toBe(a.puis![1])
  })
})

describe('blessé', () => {
  it('un essaim blessé mord moins fort, comme dans le SRD', () => {
    const p = partie(['swarm-of-rats'])
    const m = p.monstres[0]
    const plein = attaquesDe(m)[0].des
    expect(blesse(m)).toBe(false)
    m.pv = Math.floor(m.pvMax / 2)
    expect(blesse(m)).toBe(true)
    // 2d4 → 1d4 : −2,5.
    expect(plein - attaquesDe(m)[0].des).toBeCloseTo(2.5)
    // Le profil lui-même ne bouge pas : un soin ramène les dégâts, autant de fois que nécessaire.
    m.pv = m.pvMax
    expect(attaquesDe(m)[0].des).toBe(plein)
    m.pv = 2
    m.pv = m.pvMax
    m.pv = 3
    expect(attaquesDe(m)[0].des).toBe(plein - 2.5)
  })
  it('le faucon sanguinaire mord plus fort un héros blessé', () => {
    const p = partie(['blood-hawk'])
    const h = p.heros[0]
    const a = attaquesDe(p.monstres[0])[0]
    expect(conditionsDuCoup(h, a, false).des).toBe(0)
    h.pv = 40
    expect(conditionsDuCoup(h, a, false).des).toBe(2)
  })
  it('le mimétisme frappe plus fort un héros entravé', () => {
    const p = partie(['mimic'])
    const h = p.heros[0]
    const a = attaquesDe(p.monstres[0])[0]
    expect(conditionsDuCoup(h, a, false).des).toBe(0)
    h.etats.entrave = { jusqua: null }
    expect(conditionsDuCoup(h, a, false).des).toBe(4.5)
  })
  it('l’avantage du SRD de la chimère : 2d6 de plus, moyenné sur ses trois coups', () => {
    expect(PROFILS.chimera.attaques[0].siAvantage).toBeCloseTo(7 / 3, 1)
  })
})

describe('déchaînement', () => {
  it('un coup de plus sur un héros déjà blessé, une seule fois', () => {
    const p = partie(['giant-hyena'])
    p.heros[0].pv = 30
    const q = fin(p)
    expect(cles(q, 'journal.dechaine')).toBe(1)
    expect(cles(q, 'journal.monstre')).toBe(2)
    expect(q.monstres[0].dechaine).toBe(true)
    const r = fin(q)
    expect(cles(r, 'journal.dechaine')).toBe(1)
  })
  it('pas de coup de plus pour un coup au passage', () => {
    let p = partie(['giant-hyena'])
    p.heros[0].pv = 30
    p = agir(p, { type: 'rang', heros: p.heros[0].id })
    expect(cles(p, 'journal.dechaine')).toBe(0)
    expect(p.monstres[0].dechaine).toBeUndefined()
  })
  it('un élan suivi d’un déchaînement : chacun joue son rôle', () => {
    // La chèvre géante a un élan, la hyène un déchaînement : deux monstres, deux règles, un seul tour.
    const p = partie(['giant-goat', 'giant-hyena'])
    p.heros[0].pv = 30
    const q = fin(p)
    expect(cles(q, 'journal.elan')).toBe(1)
    expect(cles(q, 'journal.dechaine')).toBe(1)
  })
  it('sur un héros en pleine forme : rien de plus', () => {
    const q = fin(partie(['giant-hyena']))
    expect(cles(q, 'journal.dechaine')).toBe(0)
    expect(cles(q, 'journal.monstre')).toBe(1)
  })
})

describe('berserk', () => {
  const golem = (graine: number, pv: number) => {
    const p = partie(['clay-golem', 'gobelin'], ['guerrier'], graine)
    p.monstres[0].pv = pv
    return p
  }
  it('se déchaîne parfois sous la moitié de ses PV, jamais au-dessus', () => {
    let furieux = 0
    for (let g = 1; g <= 60; g++) {
      const p = golem(g, Math.floor(PROFILS['clay-golem'].pv / 2))
      if (fin(p).monstres[0].furieux) furieux++
      expect(fin(golem(g, PROFILS['clay-golem'].pv)).monstres[0].furieux).toBeUndefined()
    }
    expect(furieux).toBeGreaterThan(0)
    expect(furieux).toBeLessThan(40)
  })
  it('déchaîné, il frappe parfois les siens ; remonté au-dessus de la moitié, il se calme', () => {
    let siens = 0
    for (let g = 1; g <= 40; g++) {
      const p = golem(g, Math.floor(PROFILS['clay-golem'].pv / 2))
      p.monstres[0].furieux = true
      siens += cles(fin(p), 'journal.coup.part')
    }
    expect(siens).toBeGreaterThan(0)
    const calme = golem(1, PROFILS['clay-golem'].pv)
    calme.monstres[0].furieux = true
    expect(fin(calme).monstres[0].furieux).toBeUndefined()
  })
  it('les deux golems sont convertis, sans Berserk dans leurs capacités simplifiées', () => {
    for (const id of ['clay-golem', 'flesh-golem']) {
      expect(PROFILS[id]).toMatchObject({ berserk: true })
      expect(PROFILS[id].simplifie ?? []).not.toContain('Berserk')
    }
  })
})

describe('compte et reprise', () => {
  it('chaque capacité jouée a quitté simplifie ; le reste est expliqué (l’élan de l’allosaure et du sanglier-garou est joué depuis le ticket #235)', () => {
    const reste = (nom: string) => MONSTRES.filter((m) => m.simplifie?.includes(nom)).map((m) => m.id).sort()
    expect(reste('Charge')).toEqual([])
    expect(reste('Multiattack')).toEqual(['rust-monster'])
    for (const nom of ['Bloodied', 'Advantage', 'Rampage', 'Berserk']) expect(reste(nom), nom).toEqual([])
  })
  it('un combat enregistré avant le ticket (sans les nouveaux champs) se rejoue sans erreur', () => {
    const p = JSON.parse(JSON.stringify(partie(['boar', 'momie', 'swarm-of-rats', 'giant-hyena']))) as Partie
    for (const m of p.monstres) for (const k of ['elanPris', 'dechaine', 'furieux'] as const) expect(m[k]).toBeUndefined()
    expect(() => fin(fin(p))).not.toThrow()
  })
  it('tout monstre du SRD se bat quatre manches sans erreur, avec ses nouvelles capacités', () => {
    const ids = MONSTRES.filter((m) => m.attaques.some((a) => a.si || a.puis || a.dechainement) || m.berserk).map((m) => m.id)
    expect(ids.length).toBeGreaterThan(30)
    for (const id of ids) {
      let p = partie([id])
      for (let i = 0; i < 4 && p.phase === 'heros'; i++) p = fin(p)
      expect(['heros', 'victoire', 'defaite'], id).toContain(p.phase)
    }
  })
})

describe('le joueur voit venir ces coups, en français et en anglais', () => {
  const pr = PROFILS.triceratops
  it('l’infobulle et la fiche disent l’élan', () => {
    expect(detailAttaque(pr.attaques[0], pr, 'fr')).toContain('élan (premier coup de mêlée) : +9 dégâts, à terre')
    expect(detailAttaque(pr.attaques[0], pr, 'en')).toContain('charge (first melee blow): +9 damage, knocked prone')
  })
  it('l’élan pris est noté sur le monstre en combat', () => {
    const m = { ...partie(['triceratops']).monstres[0], elanPris: true as const }
    expect(detailAttaque(pr.attaques[0], pr, 'fr', m)).toContain('(déjà pris)')
    expect(detailAttaque(pr.attaques[0], pr, 'en', m)).toContain('(already used)')
  })
  it('la fiche d’une attaque suivie d’un pouvoir le dit', () => {
    const lord = PROFILS['seigneur-momie']
    expect(detailAttaque(lord.attaques[0], lord, 'fr')).toContain('puis Regard terrifiant dans la même manche')
    expect(detailAttaque(lord.attaques[0], lord, 'en')).toContain('then Dreadful Glare in the same round')
    expect(detailAttaque(lord.attaques[4], lord, 'fr')).toContain('seulement après une autre attaque')
    expect(detailAttaque(lord.attaques[4], lord, 'en')).toContain('only after another attack')
  })
  it('blessé, héros blessé, déchaînement et berserk sont dits', () => {
    expect(detailAttaque(PROFILS['swarm-of-rats'].attaques[0], PROFILS['swarm-of-rats'], 'en')).toContain('bloodied: −2 damage')
    expect(detailAttaque(PROFILS['blood-hawk'].attaques[0], PROFILS['blood-hawk'], 'fr')).toContain('+2 dégâts contre un héros blessé')
    expect(detailAttaque(PROFILS['giant-hyena'].attaques[0], PROFILS['giant-hyena'], 'en')).toContain('rampage')
    expect(particularites(PROFILS['clay-golem'], 0, 'fr').join(' ')).toContain('Berserk')
    expect(particularites(PROFILS['clay-golem'], 0, 'en').join(' ')).toContain('go berserk')
  })
  it('le journal dit ce qui s’est passé, dans les deux langues', () => {
    const p = fin(partie(['boar']))
    const e = p.journal.find((x) => x.cle === 'journal.elan')!
    expect(texteEvenement(e, p, 'fr')).toMatch(/fonce sur/)
    expect(texteEvenement(e, p, 'en')).toMatch(/charges/)
  })
})

// Ticket #226 : les réactions et les défenses propres à un monstre. Redirect Attack (chef gobelin), Deflect Missile (géant de pierre),
// Reflective Carapace (tarrasque) ; retraits avec leur raison : Shapechange, Major Image, Mucus Cloud, Ink Cloud, Deathless Agility.
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
// @ts-ignore le script de conversion est du JavaScript
import { RAISONS_SANS_USAGE as RAISONS } from '../scripts/monstres-noms.mjs'
import { agir, choixDuMeneur, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { GABARITS } from '../src/moteur/messages'
import { defDepuisProfil } from '../src/moteur/monstres-maison'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Partie } from '../src/moteur/types'
import { particularites } from '../src/ui/combat'
import { texteEvenement } from '../src/ui/textes-journal'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

/** Les héros se laissent toucher (999 PV) ; les jets des monstres sont à 12, ceux des héros à `jetHeros`. */
function partie(monstres: string[], classes: Classe[], jetHeros = 15): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 14, pv: 999, pvMax: 999, traits: [], resistances: [], inflexible: 0, etats: {}, reaction: true, action: true, bonus: true, mouvement: true })
  for (const m of p.monstres) { m.intention = null; m.pv = m.pvMax = 5000 }
  p.journal = []
  p.destin = { heros: Array<number>(200).fill(jetHeros), monstres: Array<number>(200).fill(12) }
  return p
}
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
const note = (id: string) => PROFILS[id].simplifie ?? []
const tirer = (p: Partie, classe: Classe, cible: string) => agir(p, { type: 'base', heros: classe, cible })
const jouerCarte = (p: Partie, classe: Classe, carte: string, cible: string) => {
  p.heros.find((h) => h.classe === classe)!.main.push({ uid: 'test-1', carte })
  return agir(p, { type: 'carte', heros: classe, uid: 'test-1', cible })
}

describe('retraits avec leur raison (critère 7)', () => {
  const NOMS = ['Shapechange', 'Major Image', 'Mucus Cloud', 'Ink Cloud', 'Deathless Agility']
  const doc = readFileSync(new URL('../docs/combat-cartes.md', import.meta.url), 'utf8')
  it.each(NOMS)('%s : une raison écrite, dans le script et dans la doc, et plus dans simplifie', (nom) => {
    expect((RAISONS as Record<string, string>)[nom]?.length, nom).toBeGreaterThan(40)
    expect(MONSTRES.filter((m) => m.simplifie?.includes(nom)).map((m) => m.id), nom).toEqual([])
    expect(doc, nom).toMatch(new RegExp(`- \\*\\*${nom}\\*\\*`))
  })
  it('chaque nom retiré a sa raison, et les noms joués ne sont plus notés', () => {
    for (const nom of Object.keys(RAISONS)) expect(doc, nom).toContain(`**${nom}**`)
    for (const [id, nom] of [['chef-gobelin', 'Redirect Attack'], ['geant-pierre', 'Deflect Missile'], ['tarrasque', 'Reflective Carapace']]) expect(note(id), id).not.toContain(nom)
    expect(MONSTRES.filter((m) => m.simplifie?.some((x) => ['Redirect Attack', 'Deflect Missile', 'Reflective Carapace'].includes(x)))).toEqual([])
  })
  it('les capacités pas encore jouées restent notées, rien n’est perdu en silence', () => {
    expect(note('hydra')).toEqual(expect.arrayContaining(['Multiple Heads']))
    // Pursuit est joué depuis le ticket #235.
    expect(MONSTRES.some((m) => m.simplifie?.includes('Pursuit'))).toBe(false)
  })
})

describe('les valeurs viennent du texte du SRD', () => {
  const srd = readFileSync(new URL('../scripts/srd-monstres.json', import.meta.url), 'utf8')
  it('chef gobelin : échange de place avec un allié Petit ou Moyen à 5 pieds', () => {
    expect(srd).toContain('The goblin chooses a Small or Medium ally within 5 feet of itself. The goblin and that ally swap places, and the ally becomes the target of the attack instead.')
    expect(PROFILS['chef-gobelin'].redirige).toBe(true)
  })
  it('géant de pierre : 1d10 + 6 (11), Dextérité DD 17, 60 pieds, recharge 5-6', () => {
    expect(srd).toContain('Deflect Missile {@recharge 5}')
    expect(srd).toContain('by 11 ({@dice 1d10 + 6})')
    expect(srd).toContain('{@actSave dex} {@dc 17}, one creature the giant can see within 60 feet. {@actSaveFail} 11 ({@damage 1d10 + 6}) Force damage.')
    expect(PROFILS['geant-pierre'].detourne).toEqual({ reduit: 11, dd: 17, force: 11, recharge: 1 / 3 })
  })
  it('tarrasque : 1d6, 1-5 sans effet, 6 le sort se retourne', () => {
    expect(srd).toContain('On a 1-5, the tarrasque is unaffected. On a 6, the tarrasque is unaffected and reflects the spell, turning the caster into the target.')
    expect(PROFILS.tarrasque.carapace).toBe(true)
  })
  it('les capacités ne sont portées que par ces monstres', () => {
    expect(MONSTRES.filter((m) => m.redirige).map((m) => m.id)).toEqual(['chef-gobelin'])
    expect(MONSTRES.filter((m) => m.detourne).map((m) => m.id)).toEqual(['geant-pierre'])
    expect(MONSTRES.filter((m) => m.carapace).map((m) => m.id)).toEqual(['tarrasque'])
  })
  it('la taille : un ogre est grand, un gobelin ne l’est pas', () => {
    expect(PROFILS.ogre.grand).toBe(true)
    expect(PROFILS.gobelin.grand).toBeUndefined()
    expect(PROFILS['geant-pierre'].grand).toBe(true)
    expect(PROFILS.wolf?.grand ?? PROFILS.loup.grand).toBeUndefined()
  })
})

describe('Redirect Attack : le chef gobelin', () => {
  it('une attaque contre le chef : il échange son rang avec un allié, qui reçoit le coup ; le journal le dit', () => {
    const p = partie(['chef-gobelin', 'gobelin'], ['guerrier'])
    p.monstres[0].rang = 'avant'
    p.monstres[1].rang = 'arriere'
    const q = tirer(p, 'guerrier', 'm0')
    expect(cles(q, 'journal.redirige')).toBe(1)
    const e = q.journal.find((x) => x.cle === 'journal.redirige')!
    expect(e.params).toMatchObject({ c: 'c:m0', c2: 'c:m1', c3: 'c:guerrier', a: 'w:redirection' })
    expect(texteEvenement(e, q, 'fr')).toBe(`${q.monstres[0].nom} échange sa place avec ${q.monstres[1].nom} (Redirection) : ${q.monstres[1].nom} reçoit le coup de ${q.heros[0].nom}.`)
    expect(texteEvenement(e, q, 'en')).toMatch(/swaps places with .* \(Redirect Attack\): .* takes the blow from /)
    // Les rangs sont échangés ; c'est l'allié qui est visé.
    expect([q.monstres[0].rang, q.monstres[1].rang]).toEqual(['arriere', 'avant'])
    const attaque = q.journal.find((x) => x.genre === 'attaque')!
    expect(attaque.cible).toBe('m1')
    expect(q.monstres[0].pv).toBe(5000)
    expect(q.monstres[1].pv).toBeLessThan(5000)
  })
  it('pas d’allié : le chef reçoit le coup', () => {
    const q = tirer(partie(['chef-gobelin'], ['guerrier']), 'guerrier', 'm0')
    expect(cles(q, 'journal.redirige')).toBe(0)
    expect(q.monstres[0].pv).toBeLessThan(5000)
  })
  it('allié déjà mort, ou trop grand (Grand, Très grand…) : pas d’échange', () => {
    const mort = partie(['chef-gobelin', 'gobelin'], ['guerrier'])
    mort.monstres[1].pv = 0
    expect(cles(tirer(mort, 'guerrier', 'm0'), 'journal.redirige')).toBe(0)
    const ogre = partie(['chef-gobelin', 'ogre'], ['guerrier'])
    expect(cles(tirer(ogre, 'guerrier', 'm0'), 'journal.redirige')).toBe(0)
  })
  it.each(['etourdi', 'paralyse', 'aveugle'] as const)('chef %s : pas de réaction, les rangs ne bougent pas', (etat) => {
    const p = partie(['chef-gobelin', 'gobelin'], ['guerrier'])
    p.monstres[0].rang = 'avant'
    p.monstres[1].rang = 'arriere'
    p.monstres[0].etats[etat] = { jusqua: 9 }
    const q = tirer(p, 'guerrier', 'm0')
    expect(cles(q, 'journal.redirige')).toBe(0)
    expect(q.journal.filter((x) => x.genre === 'attaque').every((x) => x.cible === 'm0')).toBe(true)
    expect([q.monstres[0].rang, q.monstres[1].rang]).toEqual(['avant', 'arriere'])
  })
  it('chef endormi : le premier coup le vise ; un coup qui le blesse le réveille, il peut alors réagir', () => {
    const p = partie(['chef-gobelin', 'gobelin'], ['guerrier'])
    p.monstres[0].etats.endormi = { jusqua: 9 }
    const q = tirer(p, 'guerrier', 'm0')
    expect(q.journal.find((x) => x.genre === 'attaque')!.cible).toBe('m0')
  })
  it('chef à 0 PV : il ne réagit plus, l’allié est attaqué normalement', () => {
    const p = partie(['chef-gobelin', 'gobelin'], ['guerrier'])
    p.monstres[0].pv = 0
    const q = tirer(p, 'guerrier', 'm1')
    expect(cles(q, 'journal.redirige')).toBe(0)
    expect(q.journal.find((x) => x.genre === 'attaque')!.cible).toBe('m1')
  })
  it('une seule réaction par manche : la seconde attaque touche le chef', () => {
    const p = partie(['chef-gobelin', 'gobelin', 'gobelin'], ['guerrier', 'barbare'])
    const q = tirer(p, 'guerrier', 'm0')
    expect(cles(q, 'journal.redirige')).toBe(1)
    const r = tirer(q, 'barbare', 'm0')
    expect(cles(r, 'journal.redirige')).toBe(1)
    expect(r.journal.filter((x) => x.genre === 'attaque').at(-1)!.cible).toBe('m0')
  })
  it('un sort de zone n’est pas une cible : pas de redirection', () => {
    const p = partie(['chef-gobelin', 'gobelin'], ['magicien'])
    const q = jouerCarte(p, 'magicien', 'mains-brulantes', 'm0')
    expect(cles(q, 'journal.redirige')).toBe(0)
  })
  it('le chef agit aussi contre un sort à jet d’attaque', () => {
    const q = tirer(partie(['chef-gobelin', 'gobelin'], ['magicien']), 'magicien', 'm0')
    expect(cles(q, 'journal.redirige')).toBe(1)
  })
})

describe('Deflect Missile : le géant de pierre', () => {
  it('un tir qui touche perd 11 ; si tout est arrêté, le tireur qui rate sa sauvegarde subit 11 de force', () => {
    const p = partie(['geant-pierre'], ['barbare'])
    // Tous les dés du héros sont à 15 : le tir touche ; sa Dextérité est si basse que la sauvegarde (DD 17) est ratée.
    p.heros[0].mods.dex = -5
    const q = jouerCarte(p, 'barbare', 'hachette', 'm0')
    const tir = q.journal.find((x) => x.cle === 'journal.devie.tir')!
    expect(tir.params).toMatchObject({ a: 'w:deviation' })
    expect(Number(tir.params!.n)).toBeGreaterThan(0)
    expect(Number(tir.params!.n)).toBeLessThanOrEqual(11)
    // Le premier tir est arrêté ; le second de la carte (une seule réaction par manche) blesse : quelques PV seulement.
    expect(cles(q, 'journal.devie.tir')).toBe(1)
    expect(q.monstres[0].pv).toBeLessThan(5000)
    expect(q.monstres[0].pv).toBeGreaterThan(4970)
    expect(cles(q, 'journal.devie.force')).toBe(1)
    expect(q.heros[0].pv).toBe(999 - 11)
    expect(texteEvenement(q.journal.find((x) => x.cle === 'journal.devie.force')!, q, 'fr')).toBe(`${q.monstres[0].nom} renvoie la force du tir sur ${q.heros[0].nom} (Déviation de projectile) : 11 dégâts.`)
    expect(texteEvenement(tir, q, 'en')).toMatch(/deflects the missile from .* \(Deflect Missile\): \d+ less damage\./)
    expect(q.monstres[0].detourneEpuisee).toBe(true)
    expect(q.monstres[0].reagiManche).toBe(q.manche)
  })
  it('sauvegarde de Dextérité réussie : aucun dégât de force', () => {
    const p = partie(['geant-pierre'], ['barbare'])
    p.heros[0].mods.dex = 10
    const q = jouerCarte(p, 'barbare', 'hachette', 'm0')
    expect(cles(q, 'journal.devie.evite')).toBe(1)
    expect(q.heros[0].pv).toBe(999)
  })
  it('un tir plus fort que 11 : réduit de 11, pas de force renvoyée', () => {
    const p = partie(['geant-pierre'], ['barbare'])
    // Une Force démesurée : le tir fait bien plus de 11 dégâts.
    p.heros[0].mods.for = 30
    const q = jouerCarte(p, 'barbare', 'hachette', 'm0')
    const tir = q.journal.find((x) => x.cle === 'journal.devie.tir')!
    expect(Number(tir.params!.n)).toBe(11)
    expect(cles(q, 'journal.devie.force') + cles(q, 'journal.devie.evite')).toBe(0)
    expect(q.monstres[0].pv).toBeLessThan(5000)
  })
  it('un tireur invisible n’est pas vu : la force n’est pas renvoyée sur lui', () => {
    const p = partie(['geant-pierre'], ['barbare'])
    p.heros[0].mods.dex = -5
    p.heros[0].etats.invisible = { jusqua: 9 }
    const q = jouerCarte(p, 'barbare', 'hachette', 'm0')
    expect(cles(q, 'journal.devie.tir')).toBe(1)
    expect(cles(q, 'journal.devie.force') + cles(q, 'journal.devie.evite')).toBe(0)
    expect(q.heros[0].pv).toBe(999)
  })
  it('à distance seulement : un coup de mêlée n’est pas dévié', () => {
    const q = tirer(partie(['geant-pierre'], ['guerrier']), 'guerrier', 'm0')
    expect(cles(q, 'journal.devie.tir')).toBe(0)
    expect(q.monstres[0].pv).toBeLessThan(5000)
  })
  it('un coup qui rate, ou des dégâts de feu, ne déclenchent rien', () => {
    const rate = partie(['geant-pierre'], ['barbare'], 1)
    expect(cles(jouerCarte(rate, 'barbare', 'hachette', 'm0'), 'journal.devie.tir')).toBe(0)
    const feu = partie(['geant-pierre'], ['magicien'])
    expect(cles(tirer(feu, 'magicien', 'm0'), 'journal.devie.tir')).toBe(0)
  })
  it('une réaction par manche et une recharge 5-6 : épuisée, elle ne joue plus', () => {
    const p = partie(['geant-pierre'], ['barbare'])
    p.monstres[0].detourneEpuisee = true
    p.destin.heros = Array<number>(200).fill(15)
    expect(cles(jouerCarte(p, 'barbare', 'hachette', 'm0'), 'journal.devie.tir')).toBe(0)
  })
  it('elle revient sur un 5 ou un 6 au début d’une manche (1 chance sur 3)', () => {
    let revenue = 0
    for (let g = 1; g <= 90; g++) {
      let p = partie(['geant-pierre'], ['barbare'])
      p.graine = g
      p.monstres[0].detourneEpuisee = true
      p.monstres[0].intention = null
      p = agir(p, { type: 'fin' })
      if (!p.monstres[0].detourneEpuisee) revenue++
    }
    expect(revenue).toBeGreaterThan(15)
    expect(revenue).toBeLessThan(45)
  })
  it('un géant étourdi ne réagit pas', () => {
    const p = partie(['geant-pierre'], ['barbare'])
    p.monstres[0].etats.etourdi = { jusqua: 9 }
    expect(cles(jouerCarte(p, 'barbare', 'hachette', 'm0'), 'journal.devie.tir')).toBe(0)
  })
})

describe('Reflective Carapace : le tarrasque', () => {
  /** Joue Projectile magique sur les graines 1 à 60 : le premier résultat de chaque sorte. */
  const essais = (jouer: (p: Partie) => Partie) => {
    const vus: Record<string, Partie> = {}
    for (let g = 1; g <= 60; g++) {
      const p = partie(['tarrasque'], ['magicien'])
      p.graine = g
      const q = jouer(p)
      for (const cle of ['journal.carapace', 'journal.carapace.renvoi']) if (cles(q, cle) && !vus[cle]) vus[cle] = q
    }
    return vus
  }
  it('Projectile magique : 1 à 5 sans effet, 6 sans effet et renvoyé contre le lanceur', () => {
    const vus = essais((p) => jouerCarte(p, 'magicien', 'projectile', 'm0'))
    const simple = vus['journal.carapace']
    const renvoi = vus['journal.carapace.renvoi']
    expect(simple).toBeDefined()
    expect(renvoi).toBeDefined()
    expect(simple.monstres[0].pv).toBe(5000)
    expect(simple.heros[0].pv).toBe(999)
    expect(renvoi.monstres[0].pv).toBe(5000)
    expect(renvoi.heros[0].pv).toBeLessThan(999)
    const e = renvoi.journal.find((x) => x.cle === 'journal.carapace.renvoi')!
    expect(e.params).toMatchObject({ a: 'w:carapace' })
    expect(texteEvenement(e, renvoi, 'fr')).toMatch(/^Tarrasque renvoie Projectile magique de .* par sa Carapace réfléchissante : .* subit \d+ dégâts\.$/)
    expect(texteEvenement(e, renvoi, 'en')).toMatch(/reflects Magic Missile from .* with its Reflective Carapace: .* takes \d+ damage\./)
  })
  it('un sort à jet d’attaque à distance (Trait de feu) est arrêté de même', () => {
    const vus = essais((p) => tirer(p, 'magicien', 'm0'))
    expect(vus['journal.carapace']).toBeDefined()
    expect(vus['journal.carapace'].monstres[0].pv).toBe(5000)
    expect(vus['journal.carapace.renvoi']).toBeDefined()
  })
  it('environ un sort sur six revient contre le lanceur', () => {
    let renvois = 0
    for (let g = 1; g <= 120; g++) {
      const p = partie(['tarrasque'], ['magicien'])
      p.graine = g
      renvois += cles(jouerCarte(p, 'magicien', 'projectile', 'm0'), 'journal.carapace.renvoi')
    }
    expect(renvois).toBeGreaterThan(8)
    expect(renvois).toBeLessThan(35)
  })
  it('un sort de zone qui touche le tarrasque n’est pas arrêté : ce n’est pas une cible à jet d’attaque', () => {
    const q = jouerCarte(partie(['tarrasque', 'gobelin'], ['magicien']), 'magicien', 'mains-brulantes', 'm0')
    expect(cles(q, 'journal.carapace') + cles(q, 'journal.carapace.renvoi')).toBe(0)
  })
  it('une attaque d’arme, à distance ou de mêlée, n’est pas un sort', () => {
    const q = jouerCarte(partie(['tarrasque'], ['barbare']), 'barbare', 'hachette', 'm0')
    expect(cles(q, 'journal.carapace') + cles(q, 'journal.carapace.renvoi')).toBe(0)
    expect(cles(tirer(partie(['tarrasque'], ['guerrier']), 'guerrier', 'm0'), 'journal.carapace')).toBe(0)
  })
})

describe('mode meneur et compatibilité', () => {
  it('les réactions se jouent toutes seules : le meneur ne les choisit pas, et ne voit aucun choix en plus', () => {
    const p = partie(['chef-gobelin', 'gobelin'], ['guerrier'])
    p.meneur = true
    const choix = choixDuMeneur(p, p.monstres[0])
    expect(choix.length).toBe(PROFILS['chef-gobelin'].attaques.length)
    const q = tirer(p, 'guerrier', 'm0')
    expect(cles(q, 'journal.redirige')).toBe(1)
  })
  it('un combat enregistré sans ces champs, ou un monstre maison, s’ouvre et se joue', () => {
    const p = partie(['chef-gobelin', 'gobelin'], ['guerrier'])
    const ancien = JSON.parse(JSON.stringify(p)) as Partie
    for (const m of ancien.monstres) { delete m.reagiManche; delete m.detourneEpuisee }
    expect(cles(tirer(ancien, 'guerrier', 'm0'), 'journal.redirige')).toBe(1)
    const maison = { ...PROFILS.gobelin, id: 'gobelin-maison', maison: true as const }
    PROFILS['gobelin-maison'] = maison
    try {
      const q = tirer(partie(['gobelin-maison'], ['guerrier']), 'guerrier', 'm0')
      expect(cles(q, 'journal.redirige') + cles(q, 'journal.devie.tir') + cles(q, 'journal.carapace')).toBe(0)
    } finally { delete PROFILS['gobelin-maison'] }
  })
  it('copier un de ces monstres dans l’éditeur garde ses attaques et signale la capacité laissée de côté', () => {
    for (const id of ['chef-gobelin', 'geant-pierre', 'tarrasque']) {
      const r = defDepuisProfil(PROFILS[id], [], { nom: 'x', description: '', attaques: [], suffixe: '' })
      expect(r?.laisse, id).toContain('trait')
      expect(r?.def.attaques.length, id).toBeGreaterThan(0)
    }
  })
})

describe('ce que le joueur voit', () => {
  it('la fiche et l’infobulle listent chaque capacité, en français et en anglais, sans distance en pieds', () => {
    const attendu: Record<string, [RegExp, RegExp]> = {
      'chef-gobelin': [/Redirection \(réaction\)/, /Redirect Attack \(reaction\)/],
      'geant-pierre': [/Déviation de projectile \(réaction, recharge 5-6\).*DD 17.*11 dégâts de force/, /Deflect Missile \(reaction, recharge 5-6\).*DC 17.*11 force damage/],
      tarrasque: [/Carapace réfléchissante/, /Reflective Carapace/],
    }
    for (const [id, [fr, en]] of Object.entries(attendu)) {
      expect(particularites(PROFILS[id], undefined, 'fr').join(' | '), id).toMatch(fr)
      const anglais = particularites(PROFILS[id], undefined, 'en').join(' | ')
      expect(anglais, id).toMatch(en)
      for (const ligne of [...particularites(PROFILS[id], undefined, 'fr'), ...particularites(PROFILS[id], undefined, 'en')]) expect(ligne, id).not.toMatch(/\b(pieds?|feet|ft)\b/)
    }
  })
  it('les clés du journal existent dans les deux langues', () => {
    for (const cle of ['journal.redirige', 'journal.devie.tir', 'journal.devie.force', 'journal.devie.evite', 'journal.carapace', 'journal.carapace.renvoi']) expect(GABARITS, cle).toHaveProperty(cle)
  })
})

describe('un combat automatique par monstre touché', () => {
  const jouerAuto = (monstres: string[], classes: Classe[], cle: string) => {
    let vu = 0
    for (let g = 1; g <= 12 && !vu; g++) {
      let p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, g)
      let tours = 0
      while ((p.phase === 'heros' || p.phase === 'reaction') && tours++ < 600) p = agir(p, choisir(p))
      vu += p.journal.filter((e) => e.cle === cle).length
    }
    return vu
  }
  it('chef gobelin : il échange sa place', () => {
    expect(jouerAuto(['chef-gobelin', 'gobelin', 'gobelin'], ['guerrier', 'roublard'], 'journal.redirige')).toBeGreaterThan(0)
  })
  it('géant de pierre : il dévie un tir', () => {
    expect(jouerAuto(['geant-pierre'], ['rodeur', 'roublard', 'barbare'], 'journal.devie.tir')).toBeGreaterThan(0)
  })
  it('tarrasque : la carapace arrête un sort', () => {
    expect(jouerAuto(['tarrasque'], ['magicien', 'clerc'], 'journal.carapace')).toBeGreaterThan(0)
  })
})

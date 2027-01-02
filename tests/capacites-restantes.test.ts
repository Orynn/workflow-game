// Ticket #235 : Charge (allosaure, sanglier-garou), Whirlwind of Sand (seigneur momie), Pursuit (nalfeshnee), Burst of Ingenuity (sphinx des merveilles),
// Shadow Stealth (ombre), Shimmering Shield (licorne) ; retraits avec leur raison : Hit Point maximum, Drain, Fire Form.
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
// @ts-ignore le script de conversion est du JavaScript
import { RAISONS_SANS_USAGE as RAISONS } from '../scripts/monstres-noms.mjs'
import { agir, choixDuMeneur, ddSorts, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { GABARITS } from '../src/moteur/messages'
import { defDepuisProfil } from '../src/moteur/monstres-maison'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Partie } from '../src/moteur/types'
import { detailAttaque, particularites } from '../src/ui/combat'
import { texteEvenement } from '../src/ui/textes-journal'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

/** Les héros se laissent toucher (999 PV, CA 1) ; les jets des monstres sont à 12, ceux des héros à `jetHeros`. */
function partie(monstres: string[], classes: Classe[] = ['guerrier'], jetHeros = 15, graine = 1): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, graine)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 1, pv: 999, pvMax: 999, traits: [], resistances: [], inflexible: 0, etats: {}, reaction: true, action: true, bonus: true, mouvement: true })
  for (const m of p.monstres) { m.intention = null; m.pv = m.pvMax = 5000 }
  p.journal = []
  p.destin = { heros: Array<number>(200).fill(jetHeros), monstres: Array<number>(200).fill(12) }
  return p
}
/** Fin du tour des héros ; un monstre sans intention annoncée frappe avec sa première attaque. */
const fin = (p: Partie) => {
  for (const m of p.monstres) m.intention ??= { attaque: 0, cible: p.heros[0].id }
  return agir(p, { type: 'fin' })
}
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
const note = (id: string) => PROFILS[id].simplifie ?? []
const tirer = (p: Partie, classe: Classe, cible: string) => agir(p, { type: 'base', heros: classe, cible })
const jouerCarte = (p: Partie, classe: Classe, carte: string, cible: string) => {
  p.heros.find((h) => h.classe === classe)!.main.push({ uid: 'test-1', carte })
  return agir(p, { type: 'carte', heros: classe, uid: 'test-1', cible })
}
/** Le monstre joue l'attaque numéro `i` contre le premier héros, à la manche qui vient. */
const vise = (p: Partie, i: number, m = 0) => { p.monstres[m].intention = { attaque: i, cible: p.heros[0].id }; return p }
const perdu = (p: Partie) => p.heros[0].pvMax - p.heros[0].pv
/** Bonus d'attaque du guerrier de ces parties, lu dans un premier coup (jet 10) : de quoi régler un jet à un total précis. */
const bonusGuerrier = () => tirer(partie(['ogre']), 'guerrier', 'm0').journal.find((e) => e.genre === 'attaque')!.destin!.bonus

describe('retraits avec leur raison (critère 6)', () => {
  const NOMS = ['Hit Point maximum', 'Drain', 'Fire Form']
  const doc = readFileSync(new URL('../docs/combat-cartes.md', import.meta.url), 'utf8')
  it.each(NOMS)('%s : une raison écrite, dans le script et dans la doc, et plus dans simplifie', (nom) => {
    expect((RAISONS as Record<string, string>)[nom]?.length, nom).toBeGreaterThan(40)
    expect(MONSTRES.filter((m) => m.simplifie?.includes(nom)).map((m) => m.id), nom).toEqual([])
    expect(doc, nom).toMatch(new RegExp(`- \\*\\*${nom}\\*\\*`))
  })
  it('chaque nom retiré a sa raison dans la doc', () => {
    for (const nom of Object.keys(RAISONS)) expect(doc, nom).toContain(`**${nom}**`)
  })
  it('les noms joués quittent simplifie ; depuis le ticket #240, plus aucun monstre ne garde une capacité simplifiée', () => {
    for (const nom of ['Pursuit', 'Burst of Ingenuity', 'Shadow Stealth', 'Charge', 'Whirlwind of Sand', 'Legendary Actions', 'Antennae', 'Reflexive Antennae', 'Multiattack', 'Multiple Heads', 'Reactive Heads', 'Possession']) expect(MONSTRES.filter((m) => m.simplifie?.includes(nom)).map((m) => m.id), nom).toEqual([])
    expect(MONSTRES.filter((m) => m.simplifie?.length).map((m) => m.id).sort()).toEqual([])
    expect(note('momie')).toEqual([])
    expect(note('seigneur-momie')).toEqual([])
  })
  it('les molosse et otyugh gardent leur poison, la momie ses soins bloqués', () => {
    expect(PROFILS['death-dog'].attaques[0].surTouche?.etat).toBe('empoisonne')
    expect(PROFILS.otyugh.attaques[0].surTouche?.etat).toBe('empoisonne')
    expect(PROFILS.momie.attaques[0]).toMatchObject({ sansSoin: true, surTouche: { etat: 'maudit' } })
  })
})

describe('les valeurs viennent du texte du SRD', () => {
  const srd = readFileSync(new URL('../scripts/srd-monstres.json', import.meta.url), 'utf8')
  it('textes et valeurs', () => {
    expect(srd).toContain('The mummy adds 2 to its AC against the attack, possibly causing the attack to miss, and the mummy teleports up to 60 feet to an unoccupied space it can see. Each creature of its choice that it can see within 5 feet of its destination space has the {@condition Blinded} condition until the end of the mummy\'s next turn.')
    expect(PROFILS['seigneur-momie'].tourbillon).toEqual({ ca: 2 })
    expect(srd).toContain('The nalfeshnee uses Teleport, but its destination space must be within 10 feet of the triggering creature.')
    expect(PROFILS.nalfeshnee.poursuite).toBe(true)
    expect(srd).toContain('The sphinx or another creature within 30 feet makes an ability check or a saving throw.')
    expect(srd).toContain('The sphinx adds 2 to the roll.')
    expect(PROFILS['sphinx-of-wonder'].ingeniosite).toEqual({ bonus: 2, fois: 2 })
    expect(srd).toContain('While in {@variantrule Dim Light} or {@variantrule Darkness}, the shadow takes the {@action Hide} action.')
    expect(PROFILS.shadow.cache).toEqual({ dd: 15, bonus: 6, tenebres: true })
    expect(srd).toContain('The target gains 10 ({@dice 3d6}) {@variantrule Temporary Hit Points}, and its AC increases by 2 until the end of the unicorn\'s next turn.')
    expect(PROFILS.unicorn.legendaire?.actions?.find((x) => x.srd === 'Shimmering Shield')).toMatchObject({ bouclier: { pv: 10, ca: 2 }, unParTour: true })
    expect(srd).toContain('the target takes an extra 7 ({@damage 2d6}) Piercing damage and has the {@condition Prone} condition')
    expect(srd).toContain('the target has the {@condition Prone} condition, and the allosaurus can make one Bite attack against it.')
  })
  it('les capacités ne sont portées que par ces monstres', () => {
    expect(MONSTRES.filter((m) => m.tourbillon).map((m) => m.id)).toEqual(['seigneur-momie'])
    expect(MONSTRES.filter((m) => m.poursuite).map((m) => m.id)).toEqual(['nalfeshnee'])
    expect(MONSTRES.filter((m) => m.ingeniosite).map((m) => m.id)).toEqual(['sphinx-of-wonder'])
    expect(MONSTRES.filter((m) => m.cache?.tenebres).map((m) => m.id)).toEqual(['shadow'])
    expect(MONSTRES.filter((m) => m.legendaire?.actions?.some((x) => x.bouclier)).map((m) => m.id)).toEqual(['unicorn'])
  })
})

describe('Charge : l’allosaure et le sanglier-garou', () => {
  const griffes = PROFILS.allosaurus.attaques.findIndex((a) => a.nom === 'Griffes')
  const defense = PROFILS.wereboar.attaques.findIndex((a) => a.si)
  it('allosaure : la griffe jette le héros à terre, puis il mord le même héros', () => {
    const q = fin(vise(partie(['allosaurus']), griffes))
    expect(cles(q, 'journal.elan')).toBe(1)
    expect(cles(q, 'journal.enchaine')).toBe(1)
    expect(q.journal.filter((e) => e.genre === 'attaque' && e.auteur === 'm0').length).toBe(2)
    // Jeté à terre, le héros se relève au début de la manche suivante.
    expect(cles(q, 'journal.releve')).toBe(1)
    expect(q.monstres[0].elanPris).toBe(true)
  })
  it('allosaure : l’élan est dépensé, la griffe n’enchaîne plus', () => {
    const p = vise(partie(['allosaurus']), griffes)
    p.monstres[0].elanPris = true
    const q = fin(p)
    expect(cles(q, 'journal.elan') + cles(q, 'journal.enchaine')).toBe(0)
    expect(q.journal.filter((e) => e.genre === 'attaque' && e.auteur === 'm0').length).toBe(1)
  })
  it('allosaure : l’ordinateur charge tant que l’élan est là, puis mord', () => {
    for (let graine = 1; graine <= 12; graine++) {
      const p = nouvellePartie([nouvelleFiche('guerrier', 5)], ['allosaurus'], graine, {}, true)
      const choix = (q: Partie) => agir({ ...q, attenteMeneur: ['m0'] }, { type: 'meneur', monstre: 'm0', auto: true } as never).monstres[0].intention?.attaque
      expect(choix(p)).toBe(griffes)
      p.monstres[0].elanPris = true
      expect(choix(p)).toBe(0)
    }
  })
  it('allosaure : une seule fois par combat', () => {
    let p = vise(partie(['allosaurus']), griffes)
    p = fin(p)
    vise(p, griffes)
    p = fin(p)
    expect(cles(p, 'journal.elan')).toBe(1)
    expect(cles(p, 'journal.enchaine')).toBe(1)
  })
  it('allosaure : un héros déjà à terre est mordu aussi, sans erreur', () => {
    const p = vise(partie(['allosaurus']), griffes)
    p.heros[0].etats.aTerre = { jusqua: null }
    const q = fin(p)
    expect(cles(q, 'journal.enchaine')).toBe(1)
  })
  it('allosaure : une griffe qui rate n’enchaîne pas, et l’élan est dépensé', () => {
    const p = vise(partie(['allosaurus']), griffes)
    p.heros[0].ca = 40
    const q = fin(p)
    expect(cles(q, 'journal.enchaine')).toBe(0)
    expect(q.monstres[0].elanPris).toBe(true)
  })
  it('sanglier-garou : la défense ajoute 7 dégâts perforants et jette à terre', () => {
    const mettre = (pris: boolean) => {
      const p = vise(partie(['wereboar']), defense)
      p.monstres[0].rang = 'avant'
      if (pris) p.monstres[0].elanPris = true
      return fin(p)
    }
    const avec = mettre(false)
    const sans = mettre(true)
    expect(cles(avec, 'journal.elan')).toBe(1)
    expect(cles(sans, 'journal.elan')).toBe(0)
    expect(perdu(avec) - perdu(sans)).toBeGreaterThanOrEqual(6)
    expect(cles(avec, 'journal.releve')).toBe(1)
  })
  it('la fiche dit l’élan et la morsure qui suit, en français et en anglais', () => {
    const a = PROFILS.allosaurus.attaques[griffes]
    expect(detailAttaque(a, PROFILS.allosaurus, 'fr')).toMatch(/à terre, puis une morsure contre lui/)
    expect(detailAttaque(a, PROFILS.allosaurus, 'en')).toMatch(/knocked prone, then a Bite attack against it/)
  })
})

describe('Whirlwind of Sand : le seigneur momie', () => {
  it('la CA de +2 fait rater un coup qui aurait touché ; il change de rang et aveugle les héros', () => {
    // Un total égal à la CA du seigneur (17) touche sans la réaction, rate avec.
    const p = partie(['seigneur-momie'], ['guerrier'], 17 - bonusGuerrier())
    const q = tirer(p, 'guerrier', 'm0')
    expect(cles(q, 'journal.tourbillon')).toBe(1)
    // Le coup ne touche plus : il rate, ou effleure (la moitié des dégâts, comme pour tout coup qui manque de peu).
    const resultat = q.journal.find((e) => e.genre === 'attaque')!.resultat
    expect(['rate', 'effleure']).toContain(resultat)
    // Sans la réaction, le même jet touche et blesse plus.
    const sans = partie(['seigneur-momie'], ['guerrier'], 17 - bonusGuerrier())
    sans.monstres[0].reagiManche = sans.manche
    const touche = tirer(sans, 'guerrier', 'm0')
    expect(touche.journal.find((e) => e.genre === 'attaque')!.resultat).toBe('touche')
    expect(q.monstres[0].pv).toBeGreaterThan(touche.monstres[0].pv)
    expect(q.monstres[0].rang).toBe('arriere')
    expect(q.heros[0].etats.aveugle).toBeDefined()
    expect(cles(q, 'journal.tourbillon.aveugle')).toBe(1)
    // Jusqu'à la fin de son prochain tour : celui de cette manche.
    expect(q.heros[0].etats.aveugle!.jusqua).toBe(q.manche)
  })
  it('un coup qui touche malgré +2 : il est blessé, et il a quand même changé de rang', () => {
    const q = tirer(partie(['seigneur-momie'], ['guerrier'], 20), 'guerrier', 'm0')
    expect(cles(q, 'journal.tourbillon')).toBe(1)
    expect(q.monstres[0].pv).toBeLessThan(5000)
    expect(q.monstres[0].rang).toBe('arriere')
  })
  it('un coup qui rate sans la réaction ne la déclenche pas', () => {
    const q = tirer(partie(['seigneur-momie'], ['guerrier'], 1), 'guerrier', 'm0')
    expect(cles(q, 'journal.tourbillon')).toBe(0)
    expect(q.monstres[0].rang).toBe('avant')
  })
  it('une seule réaction par manche ; elle revient à la manche suivante', () => {
    const p = partie(['seigneur-momie'], ['guerrier'], 20)
    let q = tirer(p, 'guerrier', 'm0')
    q.heros[0].action = true
    q = tirer(q, 'guerrier', 'm0')
    expect(cles(q, 'journal.tourbillon')).toBe(1)
    expect(q.monstres[0].rang).toBe('arriere')
    const r = partie(['seigneur-momie'], ['guerrier'], 20)
    r.monstres[0].reagiManche = r.manche
    expect(cles(tirer(r, 'guerrier', 'm0'), 'journal.tourbillon')).toBe(0)
    r.monstres[0].reagiManche = r.manche - 1
    expect(cles(tirer(partie(['seigneur-momie'], ['guerrier'], 20), 'guerrier', 'm0'), 'journal.tourbillon')).toBe(1)
  })
  it.each(['etourdi', 'paralyse'] as const)('seigneur %s : pas de réaction, il ne bouge pas', (etat) => {
    const p = partie(['seigneur-momie'], ['guerrier'], 20)
    p.monstres[0].etats[etat] = { jusqua: 9 }
    const q = tirer(p, 'guerrier', 'm0')
    expect(cles(q, 'journal.tourbillon')).toBe(0)
    expect(q.monstres[0].rang).toBe('avant')
  })
  it('sans place où aller (une fosse l’attend à l’arrière) : pas de réaction', () => {
    const p = partie(['seigneur-momie'], ['guerrier'], 20)
    Object.assign(p, { terrain: { piegeMonstres: 'arriere' } })
    const q = tirer(p, 'guerrier', 'm0')
    expect(cles(q, 'journal.tourbillon')).toBe(0)
    expect(q.monstres[0].rang).toBe('avant')
  })
  it('le seigneur aveuglé ne voit pas où aller : pas de réaction', () => {
    const p = partie(['seigneur-momie'], ['guerrier'], 20)
    p.monstres[0].etats.aveugle = { jusqua: 9 }
    const q = tirer(p, 'guerrier', 'm0')
    expect(cles(q, 'journal.tourbillon')).toBe(0)
    expect(q.monstres[0].rang).toBe('avant')
  })
  it('un héros invisible n’est pas aveuglé ; le seigneur garde l’autre rang pour l’élan', () => {
    const p = partie(['seigneur-momie'], ['guerrier', 'magicien'], 20)
    p.heros[1].etats.invisible = { jusqua: null }
    p.monstres[0].elanPris = true
    const q = tirer(p, 'guerrier', 'm0')
    expect(q.heros[0].etats.aveugle).toBeDefined()
    expect(q.heros[1].etats.aveugle).toBeUndefined()
    expect(q.monstres[0].elanPris).toBeUndefined()
  })
  it('le journal nomme le monstre, le héros et la capacité, en français et en anglais', () => {
    const q = tirer(partie(['seigneur-momie'], ['guerrier'], 20), 'guerrier', 'm0')
    const e = q.journal.find((x) => x.cle === 'journal.tourbillon')!
    expect(texteEvenement(e, q, 'fr')).toBe(`${q.monstres[0].nom} réagit (Tourbillon de sable) au coup de ${q.heros[0].nom} : sa CA monte de 2 contre ce coup, puis il change de rang.`)
    expect(texteEvenement(e, q, 'en')).toMatch(/reacts \(Whirlwind of Sand\) to the blow from .*: its AC rises by 2/)
    const b = q.journal.find((x) => x.cle === 'journal.tourbillon.aveugle')!
    expect(texteEvenement(b, q, 'fr')).toContain('Tourbillon de sable')
    expect(texteEvenement(b, q, 'en')).toMatch(/blinds .* \(Whirlwind of Sand\) until the end of its next turn/)
  })
})

describe('Pursuit : le nalfeshnee', () => {
  const avance = (p: Partie) => agir(p, { type: 'rang', heros: 'magicien' })
  it('un héros finit un changement de rang : le nalfeshnee, à l’arrière, se téléporte à l’avant', () => {
    const p = partie(['nalfeshnee'], ['magicien'])
    p.monstres[0].rang = 'arriere'
    const q = avance(p)
    expect(q.heros[0].rang).toBe('avant')
    expect(cles(q, 'journal.poursuite')).toBe(1)
    expect(q.monstres[0].rang).toBe('avant')
    expect(q.monstres[0].reagiManche).toBe(q.manche)
  })
  it('déjà à l’avant : rien ne se passe et la réaction n’est pas dépensée', () => {
    const q = avance(partie(['nalfeshnee'], ['magicien']))
    expect(cles(q, 'journal.poursuite')).toBe(0)
    expect(q.monstres[0].reagiManche).toBeUndefined()
  })
  it('réaction déjà dépensée, monstre étourdi ou héros invisible : pas de poursuite', () => {
    const fait = (regle: (p: Partie) => void) => { const p = partie(['nalfeshnee'], ['magicien']); p.monstres[0].rang = 'arriere'; regle(p); return avance(p) }
    expect(cles(fait((p) => { p.monstres[0].reagiManche = p.manche }), 'journal.poursuite')).toBe(0)
    expect(cles(fait((p) => { p.monstres[0].etats.etourdi = { jusqua: 9 } }), 'journal.poursuite')).toBe(0)
    expect(cles(fait((p) => { p.heros[0].etats.invisible = { jusqua: null } }), 'journal.poursuite')).toBe(0)
    expect(cles(fait((p) => { Object.assign(p, { terrain: { piegeMonstres: 'avant' } }) }), 'journal.poursuite')).toBe(0)
  })
  it('le journal nomme le monstre, le héros et la capacité, en français et en anglais', () => {
    const p = partie(['nalfeshnee'], ['magicien'])
    p.monstres[0].rang = 'arriere'
    const q = avance(p)
    const e = q.journal.find((x) => x.cle === 'journal.poursuite')!
    expect(texteEvenement(e, q, 'fr')).toBe(`${q.monstres[0].nom} se téléporte à l’avant pour se rapprocher de ${q.heros[0].nom} (Poursuite).`)
    expect(texteEvenement(e, q, 'en')).toMatch(/teleports to the front to get closer to .* \(Pursuit\)\./)
  })
  it('le coup au passage vient du monstre qui menaçait le héros, pas du nalfeshnee qui vient d’arriver', () => {
    const p = partie(['gobelin', 'nalfeshnee'], ['guerrier'])
    p.monstres[1].rang = 'arriere'
    p.heros[0].rang = 'arriere'
    const q = agir(p, { type: 'rang', heros: 'guerrier' })
    expect(q.heros[0].rang).toBe('avant')
    expect(q.monstres[1].rang).toBe('avant')
    expect(q.journal.filter((e) => e.genre === 'attaque').every((e) => e.auteur === 'm0')).toBe(true)
  })
  it('un héros qui recule à l’arrière : le nalfeshnee se rapproche aussi, à l’avant', () => {
    const p = partie(['nalfeshnee'], ['magicien'])
    p.monstres[0].rang = 'arriere'
    p.heros[0].rang = 'avant'
    const q = agir(p, { type: 'rang', heros: 'magicien' })
    expect(q.heros[0].rang).toBe('arriere')
    expect(q.monstres[0].rang).toBe('avant')
    expect(cles(q, 'journal.poursuite')).toBe(1)
  })
})

describe('Burst of Ingenuity : le sphinx des merveilles', () => {
  /** Une boule de feu (sauvegarde de Dextérité) contre `monstres` : chacun fait un jet qui rate de `manque` points (le sphinx peut donner +2). */
  const boule = (monstres: string[], manque: number, regle: (p: Partie) => void = () => {}) => {
    const p = partie(monstres, ['magicien'], 15)
    const dd = ddSorts(p.heros[0])
    // Tous les jets valent la même chose : celui du premier monstre rate de `manque`. Le sphinx (avantage contre la magie, Dextérité +3) fait un point de plus que le gobelin (+2).
    p.destin.monstres = Array<number>(200).fill(dd - manque - PROFILS[p.monstres[0].profil].sauvegardes.dex)
    regle(p)
    return jouerCarte(p, 'magicien', 'boule-feu', 'm0')
  }
  it('+2 change l’échec en réussite : le sphinx le donne à un allié', () => {
    const q = boule(['gobelin', 'sphinx-of-wonder'], 1)
    expect(cles(q, 'journal.ingeniosite')).toBeGreaterThanOrEqual(1)
    expect(q.monstres[1].ingenieux).toBe(1)
    expect(q.monstres[1].reagiManche).toBe(q.manche)
  })
  it('+2 ne suffit pas : il ne le dépense pas', () => {
    const q = boule(['gobelin', 'sphinx-of-wonder'], 4)
    expect(cles(q, 'journal.ingeniosite')).toBe(0)
    expect(q.monstres[1].ingenieux).toBeUndefined()
    expect(q.monstres[1].reagiManche).toBeUndefined()
  })
  it('il s’aide lui-même', () => {
    const q = boule(['sphinx-of-wonder'], 1)
    expect(cles(q, 'journal.ingeniosite')).toBe(1)
  })
  it('une réaction par manche : trois monstres ratent de peu, un seul est aidé', () => {
    const q = boule(['gobelin', 'gobelin', 'sphinx-of-wonder'], 1)
    expect(cles(q, 'journal.ingeniosite')).toBe(1)
  })
  it('deux fois au plus par combat, même à des manches différentes', () => {
    const q = boule(['gobelin', 'sphinx-of-wonder'], 1, (p) => { p.monstres[1].ingenieux = 2 })
    expect(cles(q, 'journal.ingeniosite')).toBe(0)
    const r = boule(['gobelin', 'sphinx-of-wonder'], 1, (p) => { p.monstres[1].ingenieux = 1 })
    expect(cles(r, 'journal.ingeniosite')).toBeGreaterThanOrEqual(1)
    expect(r.monstres[1].ingenieux).toBe(2)
  })
  it('sphinx étourdi ou mort, ou réaction déjà prise : pas d’aide', () => {
    expect(cles(boule(['gobelin', 'sphinx-of-wonder'], 1, (p) => { p.monstres[1].etats.etourdi = { jusqua: 9 } }), 'journal.ingeniosite')).toBe(0)
    expect(cles(boule(['gobelin', 'sphinx-of-wonder'], 1, (p) => { p.monstres[1].reagiManche = p.manche }), 'journal.ingeniosite')).toBe(0)
  })
  it('le journal nomme le sphinx, l’allié et la capacité, en français et en anglais', () => {
    const q = boule(['gobelin', 'sphinx-of-wonder'], 1)
    const e = q.journal.find((x) => x.cle === 'journal.ingeniosite')!
    expect(texteEvenement(e, q, 'fr')).toMatch(/ajoute \+2 à la sauvegarde de .* \(Éclair d’ingéniosité\)\./)
    expect(texteEvenement(e, q, 'en')).toMatch(/adds \+2 to the saving throw of .* \(Burst of Ingenuity\)\./)
  })
})

describe('Shadow Stealth : l’ombre', () => {
  const voile = (p: Partie) => { p.voile = { rang: 'avant', jusqua: p.manche + 3, source: 'm1', nom: 'Ténèbres' } }
  // Le second monstre (un ogre) ne sait pas se cacher : seul l'ombre produit des lignes « se cache ».
  it('dans les ténèbres, elle se cache après son attaque', () => {
    const p = partie(['shadow', 'ogre'])
    voile(p)
    const q = fin(p)
    expect(cles(q, 'journal.cache')).toBe(1)
    expect(q.monstres[0].etats.invisible).toBeDefined()
  })
  it('hors des ténèbres, elle ne tente rien', () => {
    const q = fin(partie(['shadow', 'ogre']))
    expect(cles(q, 'journal.cache') + cles(q, 'journal.cache.rate')).toBe(0)
    expect(q.monstres[0].etats.invisible).toBeUndefined()
  })
  it('des ténèbres sur l’autre rang ne comptent pas', () => {
    const p = partie(['shadow', 'ogre'])
    voile(p)
    p.voile!.rang = 'arriere'
    const q = fin(p)
    expect(cles(q, 'journal.cache') + cles(q, 'journal.cache.rate')).toBe(0)
  })
  it('sa source tombée, les ténèbres ne la couvrent plus', () => {
    const p = partie(['shadow', 'ogre'])
    voile(p)
    p.monstres[1].pv = 0
    const q = fin(p)
    expect(cles(q, 'journal.cache') + cles(q, 'journal.cache.rate')).toBe(0)
  })
  it('un jet raté : elle reste visible', () => {
    const p = partie(['shadow', 'ogre'])
    voile(p)
    p.destin.monstres = Array<number>(40).fill(2)
    const q = fin(p)
    expect(cles(q, 'journal.cache.rate')).toBe(1)
    expect(q.monstres[0].etats.invisible).toBeUndefined()
  })
})

describe('Shimmering Shield : la licorne', () => {
  /** La première graine où l'action légendaire est tirée ; les coups légendaires choisissent au hasard. */
  const essai = (monstres: string[], regle: (p: Partie) => void = () => {}) => {
    for (let g = 1; g <= 60; g++) {
      const p = partie(monstres, ['guerrier'], 15, g)
      regle(p)
      const q = fin(p)
      if (cles(q, 'journal.bouclier')) return q
    }
    return undefined
  }
  it('un allié gagne 10 PV temporaires et +2 à la CA jusqu’à la fin du prochain tour de la licorne', () => {
    const q = essai(['unicorn', 'gobelin'], (p) => { p.monstres[1].pv = 1 })!
    expect(q).toBeDefined()
    const cible = q.monstres.find((m) => m.temporaires)!
    expect(cible.temporaires).toBeGreaterThan(0)
    expect(cible.etats.abri).toBeDefined()
    expect(q.journal.filter((e) => e.cle === 'journal.bouclier').length).toBe(1)
  })
  it('la licorne seule se protège elle-même', () => {
    const q = essai(['unicorn'])!
    expect(q.monstres[0].temporaires).toBe(10)
    expect(q.monstres[0].etats.abri).toBeDefined()
  })
  it('une seule fois par tour, et pas sur qui a déjà la CA en plus', () => {
    const q = essai(['unicorn'])!
    expect(q.journal.filter((e) => e.cle === 'journal.bouclier').length).toBe(1)
    const p = partie(['unicorn'])
    p.monstres[0].etats.abri = { jusqua: 9 }
    expect(cles(fin(p), 'journal.bouclier')).toBe(0)
  })
  it('les PV temporaires ne s’additionnent pas : le plus fort reste', () => {
    const q = essai(['unicorn'], (p) => { p.monstres[0].temporaires = 25 })!
    expect(q.monstres[0].temporaires).toBeLessThanOrEqual(25)
    expect(q.monstres[0].temporaires).toBeGreaterThanOrEqual(10)
  })
  it('le journal nomme la licorne, le protégé et l’action, en français et en anglais', () => {
    const q = essai(['unicorn'])!
    const e = q.journal.find((x) => x.cle === 'journal.bouclier')!
    expect(texteEvenement(e, q, 'fr')).toMatch(/protège .* \(Bouclier scintillant\) : 10 PV temporaires et \+2 à la CA/)
    expect(texteEvenement(e, q, 'en')).toMatch(/shields .* \(Shimmering Shield\): 10 temporary HP and \+2 AC/)
  })
  it('la licorne n’a plus de capacité notée', () => {
    expect(note('unicorn')).toEqual([])
  })
})

describe('mode meneur et compatibilité', () => {
  it('ces capacités se jouent toutes seules : le meneur ne voit aucun choix en plus', () => {
    for (const id of ['seigneur-momie', 'nalfeshnee', 'sphinx-of-wonder', 'shadow', 'unicorn', 'allosaurus', 'wereboar']) {
      const p = partie([id], ['guerrier'])
      p.meneur = true
      expect(choixDuMeneur(p, p.monstres[0]).length, id).toBeLessThanOrEqual(PROFILS[id].attaques.length)
    }
  })
  it('un combat enregistré sans ces champs s’ouvre et se joue jusqu’au bout', () => {
    for (const id of ['allosaurus', 'wereboar', 'nalfeshnee', 'seigneur-momie', 'sphinx-of-wonder', 'shadow', 'unicorn']) {
      let p = JSON.parse(JSON.stringify(partie([id, 'gobelin'], ['guerrier', 'magicien']))) as Partie
      for (const m of p.monstres) { delete m.reagiManche; delete m.ingenieux; delete m.elanPris; delete m.temporaires }
      for (let i = 0; i < 4 && p.phase === 'heros'; i++) p = fin(p)
      expect(p.heros.length, id).toBe(2)
    }
  })
  it('un monstre maison, sans ces champs, n’en a aucun effet', () => {
    const maison = { ...PROFILS.gobelin, id: 'gobelin-maison', maison: true as const }
    PROFILS['gobelin-maison'] = maison
    try {
      const q = tirer(partie(['gobelin-maison'], ['guerrier']), 'guerrier', 'm0')
      expect(cles(q, 'journal.tourbillon') + cles(q, 'journal.poursuite') + cles(q, 'journal.ingeniosite') + cles(q, 'journal.bouclier')).toBe(0)
    } finally { delete PROFILS['gobelin-maison'] }
  })
  it('copier un de ces monstres dans l’éditeur garde ses attaques et signale la capacité laissée de côté', () => {
    for (const id of ['seigneur-momie', 'nalfeshnee', 'sphinx-of-wonder']) {
      const r = defDepuisProfil(PROFILS[id], [], { nom: 'x', description: '', attaques: [], suffixe: '' })
      expect(r?.laisse, id).toContain('trait')
      expect(r?.def.attaques.length, id).toBeGreaterThan(0)
    }
  })
})

describe('ce que le joueur voit', () => {
  it('la fiche et l’infobulle listent chaque capacité, en français et en anglais, sans distance en pieds', () => {
    const attendu: Record<string, [RegExp, RegExp]> = {
      'seigneur-momie': [/Tourbillon de sable \(réaction\).*CA monte de 2.*aveuglés/, /Whirlwind of Sand \(reaction\).*AC rises by 2.*blinded/],
      nalfeshnee: [/Poursuite \(réaction\).*se téléporte à l’avant/, /Pursuit \(reaction\).*teleports to the front/],
      'sphinx-of-wonder': [/Éclair d’ingéniosité \(réaction, 2 fois par combat\) : \+2/, /Burst of Ingenuity \(reaction, 2 times per combat\): \+2/],
      unicorn: [/Bouclier scintillant \(action légendaire\).*10 PV temporaires et \+2 à la CA/, /Shimmering Shield \(legendary action\).*10 temporary HP and \+2 AC/],
    }
    for (const [id, [fr, en]] of Object.entries(attendu)) {
      expect(particularites(PROFILS[id], undefined, 'fr').join(' | '), id).toMatch(fr)
      expect(particularites(PROFILS[id], undefined, 'en').join(' | '), id).toMatch(en)
      for (const ligne of [...particularites(PROFILS[id], undefined, 'fr'), ...particularites(PROFILS[id], undefined, 'en')]) expect(ligne, id).not.toMatch(/\b(pieds?|feet|ft)\b/)
    }
  })
  it('les clés du journal existent', () => {
    for (const cle of ['journal.tourbillon', 'journal.tourbillon.aveugle', 'journal.poursuite', 'journal.ingeniosite', 'journal.bouclier']) expect(GABARITS, cle).toHaveProperty(cle)
  })
})

describe('un combat automatique par monstre touché', () => {
  const jouerAuto = (monstres: string[], classes: Classe[], cle: string, graines = 12) => {
    let vu = 0
    for (let g = 1; g <= graines && !vu; g++) {
      let p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, g)
      let tours = 0
      while ((p.phase === 'heros' || p.phase === 'reaction') && tours++ < 600) p = agir(p, choisir(p))
      vu += p.journal.filter((e) => e.cle === cle).length
    }
    return vu
  }
  it('seigneur momie : le tourbillon', () => {
    expect(jouerAuto(['seigneur-momie'], ['guerrier', 'barbare'], 'journal.tourbillon')).toBeGreaterThan(0)
  })
  it('allosaure : l’élan', () => {
    expect(jouerAuto(['allosaurus', 'allosaurus'], ['guerrier', 'clerc'], 'journal.elan', 30)).toBeGreaterThan(0)
  })
  it('sphinx des merveilles, nalfeshnee, ombre, licorne : le combat va à son terme sans erreur', () => {
    for (const monstres of [['sphinx-of-wonder', 'gobelin'], ['nalfeshnee'], ['shadow', 'shadow'], ['unicorn', 'gobelin'], ['wereboar', 'gobelin']]) {
      expect(() => jouerAuto(monstres, ['guerrier', 'magicien', 'clerc'], 'journal.rien', 4), monstres.join()).not.toThrow()
    }
  })
})

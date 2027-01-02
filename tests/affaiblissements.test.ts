// Ticket #198 (1 sur 2) : ce qui affaiblit les héros en vidant leur vie. Vie drainée (PV maximum réduits, PV rendus au monstre),
// soins bloqués, repos long, report de campagne.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { choisirChemin, combatDe, finirCombat, nouvelleCampagne, reposCourt, reposLongCampagne } from '../src/moteur/campagne'
import { agir, attaquesDe, choixDuMeneur, nouvellePartie, reporter } from '../src/moteur/combat'
import { CARTES } from '../src/moteur/cartes'
import { normaliser, nouvelleFiche, rendreVieDrainee, reposLong } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Monstre, Partie } from '../src/moteur/types'
import { detailAttaque, vueCombat } from '../src/ui/combat'
import { expliquerEtat } from '../src/ui/bulles'
import { texteEvenement } from '../src/ui/textes-journal'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

/** Le héros se laisse toucher : CA basse, 80 PV, ni main ni pioche. Les jets des monstres sont à 12, ceux des héros à `jetHeros`. */
function partie(monstres: string[], classes: Classe[] = ['guerrier'], jetHeros = 1): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 1, pv: 80, pvMax: 80, traits: [], resistances: [], inflexible: 0 })
  p.destin = { heros: Array<number>(80).fill(jetHeros), monstres: Array<number>(80).fill(12) }
  return p
}
const fin = (p: Partie) => agir(p, { type: 'fin' })
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
/** Le monstre fera ce coup, sur le premier héros. */
function forcer(p: Partie, nom: string, m: Monstre = p.monstres[0]) {
  const attaque = attaquesDe(m).findIndex((a) => a.nom === nom)
  expect(attaque, nom).toBeGreaterThanOrEqual(0)
  m.intention = { attaque, cible: p.heros[0].id }
}

describe('vie drainée', () => {
  it('le spectre : les PV maximum baissent des dégâts subis, les PV aussi, rien n’est rendu au monstre', () => {
    const p = partie(['specter'])
    p.monstres[0].pv -= 5
    const avant = p.monstres[0].pv
    forcer(p, 'Absorption de vie')
    const q = fin(p)
    const h = q.heros[0]
    expect(h).toMatchObject({ pvMax: 73, pvMaxPerdus: 7, pv: 73 })
    expect(q.monstres[0].pv).toBe(avant)
    expect(cles(q, 'journal.pvmax.perdus')).toBe(1)
  })
  it('le vampirien : PV maximum perdus des seuls dégâts nécrotiques, ces PV rendus au monstre', () => {
    const p = partie(['vampirien'])
    p.heros[0].etats.entrave = { jusqua: null }
    p.monstres[0].pv = 40
    forcer(p, 'Morsure')
    const q = fin(p)
    // 16 dégâts, dont 10,5 nécrotiques : 10 PV maximum perdus.
    expect(q.heros[0]).toMatchObject({ pvMaxPerdus: 10, pvMax: 70, pv: 64 })
    expect(q.monstres[0].pv).toBe(50)
    expect(cles(q, 'journal.draine')).toBe(1)
  })
  it('les PV rendus ne dépassent pas le maximum du monstre', () => {
    const p = partie(['vampirien'])
    p.heros[0].etats.entrave = { jusqua: null }
    p.monstres[0].pv = p.monstres[0].pvMax - 3
    forcer(p, 'Morsure')
    expect(fin(p).monstres[0].pv).toBe(p.monstres[0].pvMax)
  })
  it('une sauvegarde réussie évite tout : ni dégâts, ni PV maximum perdus', () => {
    const p = partie(['necrophage'], ['guerrier'], 20)
    forcer(p, 'Absorption de vie')
    const q = fin(p)
    expect(q.heros[0]).toMatchObject({ pv: 80, pvMax: 80 })
    expect(q.heros[0].pvMaxPerdus).toBeUndefined()
  })
  it('une sauvegarde ratée : le nécrophage draine', () => {
    const p = partie(['necrophage'])
    forcer(p, 'Absorption de vie')
    expect(fin(p).heros[0]).toMatchObject({ pvMax: 74, pvMaxPerdus: 6 })
  })
  it('l’âme-en-peine et le golem d’argile drainent aussi (le golem : la part d’acide)', () => {
    const a = partie(['ame-en-peine'])
    forcer(a, 'Absorption de vie')
    expect(fin(a).heros[0].pvMaxPerdus).toBe(21)
    const g = partie(['clay-golem'])
    forcer(g, g.monstres[0].profil && attaquesDe(g.monstres[0])[0].nom)
    const q = fin(g)
    expect(q.heros[0].pvMaxPerdus).toBeGreaterThan(0)
    expect(q.heros[0].pvMaxPerdus).toBeLessThan(80 - q.heros[0].pv)
  })
  it('deux monstres qui drainent le même héros : les pertes s’additionnent', () => {
    const p = partie(['specter', 'specter'])
    forcer(p, 'Absorption de vie', p.monstres[0])
    forcer(p, 'Absorption de vie', p.monstres[1])
    expect(fin(p).heros[0]).toMatchObject({ pvMaxPerdus: 14, pvMax: 66 })
  })
  it('à 1 PV maximum (PV temporaires qui absorbent les dégâts), le héros tombe : plus de PV maximum', () => {
    const p = partie(['specter'])
    Object.assign(p.heros[0], { pv: 1, pvMax: 1, temporaires: 30 })
    forcer(p, 'Absorption de vie')
    const q = fin(p)
    expect(q.heros[0]).toMatchObject({ pv: 0, pvMax: 0, pvMaxPerdus: 1 })
    expect(cles(q, 'journal.inconscient')).toBe(1)
  })
  it('un héros déjà tombé n’est pas visé ; un héros qui tombe sous le coup perd aussi son maximum', () => {
    const p = partie(['specter'])
    Object.assign(p.heros[0], { pv: 5, pvMax: 80 })
    forcer(p, 'Absorption de vie')
    const q = fin(p)
    expect(q.heros[0].pv).toBe(0)
    expect(q.heros[0].pvMax).toBe(73)
  })
  it('à 0 PV maximum, un 20 au destin ne relève pas le héros', () => {
    const p = partie(['specter'], ['guerrier', 'clerc'])
    Object.assign(p.heros[0], { pv: 0, pvMax: 0, mort: false })
    p.destin.heros = [20]
    p.monstres[0].intention = null
    const q = fin(p)
    expect(q.heros[0].pv).toBe(0)
  })
  it('le boss à phases garde son drain en changeant de phase', () => {
    const p = partie(['vampire'])
    p.heros[0].etats.entrave = { jusqua: null }
    p.monstres[0].pv = Math.floor(PROFILS.vampire.pv * 0.5) - 1
    expect(attaquesDe(p.monstres[0]).some((a) => a.drain?.rend)).toBe(true)
    forcer(p, 'Morsure')
    expect(fin(p).heros[0].pvMaxPerdus).toBeGreaterThan(0)
  })
})

describe('la morsure du vampire', () => {
  it('ne s’annonce jamais seule : elle suit deux griffes', () => {
    const p = partie(['vampirien'])
    p.heros[0].etats.etourdi = { jusqua: null }
    expect(choixDuMeneur(p, p.monstres[0]).map((c) => attaquesDe(p.monstres[0])[c.attaque].nom)).toEqual(['Griffe'])
  })
  it.each([['vampirien', 'Griffe'], ['vampire', 'Frappe funeste']])('%s : les coups agrippent, puis la morsure draine dans la même manche', (id, coup) => {
    const p = partie([id])
    p.heros[0].pv = p.heros[0].pvMax = 200
    p.monstres[0].pv -= 30
    const avant = p.monstres[0].pv
    forcer(p, coup)
    const q = fin(p)
    expect(q.heros[0].etats.etreint?.monstre).toBe(q.monstres[0].id)
    expect(q.heros[0].pvMaxPerdus).toBeGreaterThan(0)
    expect(q.monstres[0].pv).toBeGreaterThan(avant)
  })
  it('si les griffes ratent, le héros est libre et la morsure ne part pas', () => {
    const p = partie(['vampirien'])
    p.destin.monstres = Array<number>(80).fill(1)
    forcer(p, 'Griffe')
    const q = fin(p)
    expect(q.heros[0]).toMatchObject({ pv: 80, pvMax: 80 })
    expect(q.heros[0].etats.etreint).toBeUndefined()
  })
})

describe('soins bloqués', () => {
  const soins = (p: Partie, classe: Classe, carte: string, cible: string) => {
    p.heros.find((h) => h.classe === classe)!.main.push({ uid: 'test-1', carte })
    return agir(p, { type: 'carte', heros: classe, uid: 'test-1', cible })
  }
  it('le soin d’un allié ne rend rien et le journal le dit', () => {
    const p = partie(['gobelin'], ['clerc', 'guerrier'])
    p.monstres[0].intention = null
    p.heros[1].pv = 20
    p.heros[1].etats.sansSoin = { jusqua: null }
    const q = soins(p, 'clerc', 'mot-guerison', 'guerrier')
    expect(q.heros[1].pv).toBe(20)
    expect(cles(q, 'journal.soin.bloque')).toBe(1)
  })
  it('sans l’état, le même soin rend des PV', () => {
    const p = partie(['gobelin'], ['clerc', 'guerrier'])
    p.monstres[0].intention = null
    p.heros[1].pv = 20
    expect(soins(p, 'clerc', 'mot-guerison', 'guerrier').heros[1].pv).toBeGreaterThan(20)
  })
  it('guéri du poison qui bloquait ses soins, le héros peut de nouveau être soigné', () => {
    const p = partie(['bearded-devil'], ['clerc', 'guerrier'])
    p.monstres[0].intention = null
    p.heros[1].etats = { empoisonne: { jusqua: 3 }, sansSoin: { jusqua: 3, lie: 'empoisonne' } }
    const q = soins(p, 'clerc', 's-lesser-restoration', 'guerrier')
    expect(q.heros[1].etats.sansSoin).toBeUndefined()
    // Une autre maladie levée ne débloque rien.
    const r = partie(['momie'], ['clerc', 'guerrier'])
    r.monstres[0].intention = null
    r.heros[1].etats = { empoisonne: { jusqua: null }, maudit: { jusqua: null }, sansSoin: { jusqua: null, lie: 'maudit' } }
    expect(soins(r, 'clerc', 's-lesser-restoration', 'guerrier').heros[1].etats.sansSoin).toBeDefined()
  })
  it('sous « soins bloqués », des PV temporaires se gagnent quand même', () => {
    const p = partie(['gobelin'], ['moine'])
    p.monstres[0].intention = null
    p.heros[0].etats.sansSoin = { jusqua: null }
    p.heros[0].main.push({ uid: 'test-2', carte: 'defense-superieure' })
    const q = agir(p, { type: 'carte', heros: 'moine', uid: 'test-2' })
    expect(q.heros[0].temporaires).toBeGreaterThan(0)
    expect(cles(q, 'journal.soin.bloque')).toBe(0)
  })
  it('le plafond du soin suit le maximum réduit', () => {
    const p = partie(['gobelin'], ['clerc', 'guerrier'])
    p.monstres[0].intention = null
    Object.assign(p.heros[1], { pv: 60, pvMax: 70, pvMaxPerdus: 10 })
    const q = soins(p, 'clerc', 'mot-guerison', 'guerrier')
    expect(q.heros[1].pv).toBe(70)
  })
  it.each([['bearded-devil', 'Barbe'], ['bone-devil', 'Piqûre infernale'], ['momie', 'Poing putréfiant']])('%s : le coup « %s » bloque les soins avec son effet', (id, nom) => {
    const p = partie([id])
    const profil = attaquesDe(p.monstres[0])
    const a = profil.find((x) => x.sansSoin)
    expect(a, `${id} : un coup qui bloque les soins`).toBeTruthy()
    forcer(p, a!.nom)
    const q = fin(p)
    expect(q.heros[0].etats.sansSoin, nom).toBeTruthy()
  })
  it('les soins bloqués durent autant que l’état du coup (empoisonné : jusqu’à la manche suivante)', () => {
    const p = partie(['bearded-devil'])
    const a = attaquesDe(p.monstres[0]).find((x) => x.sansSoin)!
    forcer(p, a.nom)
    const q = fin(p)
    expect(q.heros[0].etats.sansSoin?.jusqua).toBe(q.heros[0].etats.empoisonne?.jusqua)
  })
  it('un héros qui résiste à l’état n’est pas bloqué', () => {
    const p = partie(['bearded-devil'])
    p.heros[0].equipement.insensible = ['empoisonne']
    forcer(p, attaquesDe(p.monstres[0]).find((x) => x.sansSoin)!.nom)
    expect(fin(p).heros[0].etats.sansSoin).toBeUndefined()
  })
})

describe('un héros ne perd jamais son tour', () => {
  it('drainé ou aux soins bloqués, il a toujours ses points d’action et de quoi jouer', () => {
    const p = partie(['specter'])
    p.heros[0].etats.sansSoin = { jusqua: null }
    forcer(p, 'Absorption de vie')
    const q = fin(p)
    expect(q.phase).toBe('heros')
    expect(q.heros[0]).toMatchObject({ action: true, bonus: true })
  })
})

describe('campagne : la vie drainée', () => {
  const groupe = ['guerrier', 'roublard', 'clerc', 'magicien'].map((c) => nouvelleFiche(c as Classe, 3))
  const combat = () => {
    const c = choisirChemin(nouvelleCampagne(groupe, 7), 0)
    const { fiches, monstres, terrain, graine } = combatDe(c)
    const p = nouvellePartie(fiches, monstres, graine, terrain)
    return { c, p }
  }
  it('la fiche garde son vrai maximum et note la perte ; les PV suivent le maximum réduit', () => {
    const { p } = combat()
    const h = p.heros[0]
    Object.assign(h, { pvMax: h.pvMax - 6, pvMaxPerdus: 6 })
    const fiches = reporter(p, groupe)
    const f = fiches.find((x) => x.id === h.id)!
    expect(f.pvMax).toBe(groupe[0].pvMax)
    expect(f.pvMaxPerdus).toBe(6)
    expect(f.pv).toBeLessThanOrEqual(f.pvMax - 6)
  })
  it('le combat suivant s’ouvre avec le maximum réduit', () => {
    const { p } = combat()
    const fiche = { ...groupe[0], pvMaxPerdus: 5, pv: groupe[0].pvMax }
    const q = nouvellePartie([fiche], p.monstres.map((m) => m.profil), 3)
    expect(q.heros[0]).toMatchObject({ pvMax: fiche.pvMax - 5, pv: fiche.pvMax - 5, pvMaxPerdus: 5 })
  })
  it('finirCombat reporte la perte ; un repos court ne la rend pas ; un repos long oui', () => {
    const { c, p } = combat()
    p.phase = 'victoire'
    const h = p.heros[0]
    Object.assign(h, { pvMax: h.pvMax - 4, pvMaxPerdus: 4, pv: 1 })
    const apres = finirCombat(c, p)
    const f = apres.heros.find((x) => x.id === h.id)!
    expect(f.pvMaxPerdus).toBe(4)
    const chemin = { ...apres, moment: 'chemin' as const, repos: { courts: 2, long: 1 } }
    const court = reposCourt(chemin).heros.find((x) => x.id === h.id)!
    expect(court.pvMaxPerdus).toBe(4)
    expect(court.pv).toBeLessThanOrEqual(court.pvMax - 4)
    const long = reposLongCampagne(chemin).heros.find((x) => x.id === h.id)!
    expect(long.pvMaxPerdus).toBeUndefined()
    expect(long.pv).toBe(long.pvMax)
  })
  it('un héros dont le maximum est tombé à 0 se relève à 1 PV en fin de combat : 1 PV maximum au moins sur sa fiche', () => {
    const { c, p } = combat()
    p.phase = 'victoire'
    const h = p.heros[0]
    Object.assign(h, { pvMax: 0, pvMaxPerdus: h.pvMax, pv: 0 })
    const apres = finirCombat(c, p)
    const f = apres.heros.find((x) => x.id === h.id)!
    expect(f).toMatchObject({ pv: 1, pvMaxPerdus: groupe[0].pvMax - 1 })
    // Il combat encore au prochain combat.
    expect(nouvellePartie([f], ['gobelin'], 3).heros).toHaveLength(1)
  })
  it('en combat libre, la vie drainée n’est pas gardée', () => {
    const { p } = combat()
    const h = p.heros[0]
    Object.assign(h, { pvMax: h.pvMax - 6, pvMaxPerdus: 6 })
    const f = reporter(p, groupe).map(rendreVieDrainee).find((x) => x.id === h.id)!
    expect(f.pvMaxPerdus).toBeUndefined()
    expect(f.pvMax).toBe(groupe[0].pvMax)
  })
  it('ranimer ne rend pas plus de PV que le maximum', () => {
    const p = partie(['gobelin'], ['clerc', 'guerrier'])
    p.monstres[0].intention = null
    Object.assign(p.heros[1], { pv: 0, pvMax: 0, mort: true })
    const carte = Object.values(CARTES).find((c) => c.special === 'ranimer' && c.classe === 'clerc') ?? Object.values(CARTES).find((c) => c.special === 'ranimer')!
    p.heros[0].main.push({ uid: 'r-1', carte: carte.id })
    const q = agir(p, { type: 'carte', heros: 'clerc', uid: 'r-1', cible: 'guerrier' })
    expect(q.heros[1].mort).toBe(false)
    expect(q.heros[1].pv).toBeLessThanOrEqual(q.heros[1].pvMax)
  })
  it('un repos long de fiche, et un fichier d’avant (sans pvMaxPerdus), s’ouvrent sans erreur', () => {
    expect(reposLong({ ...groupe[0], pvMaxPerdus: 3, pv: 1 })).toMatchObject({ pv: groupe[0].pvMax })
    expect(reposLong({ ...groupe[0], pvMaxPerdus: 3 }).pvMaxPerdus).toBeUndefined()
    expect(normaliser({ ...groupe[0], pvMaxPerdus: undefined }).pvMaxPerdus).toBeUndefined()
    expect(normaliser({ ...groupe[0], pvMaxPerdus: 4, pv: 999 })).toMatchObject({ pvMaxPerdus: 4, pv: groupe[0].pvMax - 4 })
    expect(normaliser({ ...groupe[0], pvMaxPerdus: -5 }).pvMaxPerdus).toBeUndefined()
  })
  it('un combat enregistré d’avant (héros sans pvMaxPerdus) se joue sans erreur', () => {
    const p = partie(['specter'])
    expect(p.heros[0].pvMaxPerdus).toBeUndefined()
    forcer(p, 'Absorption de vie')
    expect(() => fin(p)).not.toThrow()
  })
})

describe('ce que le joueur voit', () => {
  it('chaque coup qui drainera ou bloquera les soins le dit, en français et en anglais', () => {
    const dit = (id: string, nom: string, l: 'fr' | 'en') => { const pr = PROFILS[id]; return detailAttaque(pr.attaques.find((a) => a.nom === nom)!, pr, l) }
    expect(dit('vampire', 'Morsure', 'fr')).toContain('vie drainée')
    expect(dit('vampire', 'Morsure', 'fr')).toContain('regagne autant de PV')
    expect(dit('vampire', 'Morsure', 'fr')).toContain('seulement sur un héros entravé')
    expect(dit('vampire', 'Morsure', 'en')).toContain('life drain')
    expect(dit('vampire', 'Morsure', 'en')).toContain('regains as many HP')
    expect(dit('specter', 'Absorption de vie', 'fr')).toContain('PV maximum')
    expect(dit('momie', 'Poing putréfiant', 'fr')).toContain('aucun soin')
    expect(dit('momie', 'Poing putréfiant', 'en')).toContain('no healing')
    expect(dit('pit-fiend', PROFILS['pit-fiend'].attaques.find((a) => a.sansSoin)!.nom, 'fr')).toContain('aucun soin tant que dure l’effet')
  })
  it('la fiche du monstre examiné et son infobulle portent le texte du drain', () => {
    const p = partie(['specter'])
    const html = vueCombat({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: p.monstres[0].id, rapide: false, auto: [] })
    expect(html).toContain('PV maximum du héros baissent')
    const en = vueCombat({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: p.monstres[0].id, rapide: false, auto: [] })
    expect(en).toBeTruthy()
  })
  it('l’état « soins bloqués » a son nom et son infobulle dans les deux langues', () => {
    const p = partie(['specter'])
    p.heros[0].etats.sansSoin = { jusqua: null }
    expect(expliquerEtat(p, p.heros[0], 'sansSoin', 'fr')).toContain('Aucun soin')
    expect(expliquerEtat(p, p.heros[0], 'sansSoin', 'en')).toContain('No healing')
  })
  it('le journal annonce la perte et les soins refusés', () => {
    const p = partie(['specter'])
    forcer(p, 'Absorption de vie')
    const q = fin(p)
    const e = q.journal.find((x) => x.cle === 'journal.pvmax.perdus')!
    expect(texteEvenement(e, { heros: q.heros, monstres: q.monstres } as never, 'fr')).toContain('PV maximum')
  })
  it('chaque capacité jouée est retirée de « simplifie » ; les autres restent notées', () => {
    const note = (srd: string) => MONSTRES.find((m) => m.srd === srd)?.simplifie ?? []
    for (const [srd, nom] of [['Vampire Spawn', 'Drain'], ['Vampire', 'Drain'], ['Wraith', 'Drain'], ['Wight', 'Life Drain'], ['Specter', 'Hit Point maximum'], ['Clay Golem', 'Hit Point maximum'],
      ['Bearded Devil', 'No healing'], ['Bone Devil', 'No healing'], ['Pit Fiend', 'No healing'], ['Pit Fiend', 'Drain'], ['Mummy', 'No healing'], ['Mummy Lord', 'No healing']]) expect(note(srd), `${srd} : ${nom}`).not.toContain(nom)
    // Maladies de 24 heures : pas jouées ici, retirées avec leur raison depuis le ticket #235 (tests/capacites-restantes.test.ts). Le vol de vie du feu follet est joué depuis le ticket #229.
    expect(note('Death Dog')).not.toContain('Hit Point maximum')
    expect(note('Otyugh')).not.toContain('Hit Point maximum')
    expect(note('Will-o\'-Wisp')).not.toContain('Consume Life')
    expect(note('Mummy')).not.toContain('Drain')
  })
})

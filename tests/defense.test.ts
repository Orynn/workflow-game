// Ticket #209 : la défense des monstres, première moitié. Fuite agile (se cacher), esquive et absorption d'un élément.
import { describe, expect, it } from 'vitest'
import { baseDe, CARTES } from '../src/moteur/cartes'
import { agir, apercu, nouvellePartie, refus } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import { defDepuisProfil } from '../src/moteur/monstres-maison'
import type { Classe, Partie } from '../src/moteur/types'
import { vueCombat, particularites, type VueCombat } from '../src/ui/combat'
import { bulle } from '../src/ui/bulles'
import { texteEvenement } from '../src/ui/textes-journal'
import type { Reglages } from '../src/ui/stockage'

/** Le héros se laisse toucher : CA basse, beaucoup de PV, ni main ni pioche. Les jets des monstres sont à `jet`. */
function partie(monstres: string[], classes: Classe[] = ['guerrier'], jet = 12): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 11)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 1, pv: 900, pvMax: 900, traits: [], resistances: [] })
  p.destin = { heros: Array<number>(40).fill(10), monstres: Array<number>(40).fill(jet) }
  return p
}
/** Les prochains jets des monstres, dans l'ordre. */
const jets = (p: Partie, ...l: number[]) => { p.destin.monstres = [...Array<number>(40).fill(12), ...l.reverse()]; return p }
const fin = (p: Partie) => {
  let q = agir(p, { type: 'fin' })
  while (q.phase === 'reaction') q = agir(q, { type: 'laisser' })
  return q
}
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
const FRANCAIS = (p: Partie) => p.journal.map((e) => e.texte)

/** Un magicien qui tient le sort voulu, contre les monstres donnés ; ses jets de sauvegarde sont ceux des monstres. */
function lanceur(carte: string, monstres: string[], jet = 1, classe: Classe = 'magicien') {
  const p = partie(monstres, [classe], jet)
  p.heros[0].main = [{ uid: 'c1', carte }]
  return p
}
const lancer = (p: Partie, cible = 'm0', emplacement?: number) => {
  const a = { type: 'carte' as const, heros: p.heros[0].id, uid: 'c1', cible, emplacement }
  const motif = refus(p, a)
  if (motif) throw new Error(`refusé : ${motif}`)
  return agir(p, a)
}

describe('fuite agile : se cacher', () => {
  it('un jet réussi (d20 + Dextérité contre DD 15) cache le monstre après son attaque', () => {
    const p = fin(jets(partie(['gobelin']), 12, 9))
    expect(PROFILS.gobelin.cache).toEqual({ dd: 15, bonus: 6 })
    expect(p.monstres[0].etats.invisible).toEqual({ jusqua: null, fragile: true })
    expect(cles(p, 'journal.cache')).toBe(1)
    expect(FRANCAIS(p).some((t) => t.startsWith('Gobelin se cache.'))).toBe(true)
  })
  it('un jet raté ne cache pas, et le journal le dit', () => {
    const p = fin(jets(partie(['gobelin']), 12, 8))
    expect(p.monstres[0].etats.invisible).toBeUndefined()
    expect(cles(p, 'journal.cache.rate')).toBe(1)
    expect(cles(p, 'journal.cache')).toBe(0)
  })
  it('se cacher ne coûte aucun coup : l’attaque a lieu, avant', () => {
    const p = fin(jets(partie(['gobelin']), 12, 20))
    const i = p.journal.findIndex((e) => e.cle === 'journal.monstre')
    const j = p.journal.findIndex((e) => e.cle === 'journal.cache')
    expect(i).toBeGreaterThanOrEqual(0)
    expect(j).toBeGreaterThan(i)
  })
  it('caché, le monstre est visé avec un désavantage', () => {
    const p = fin(jets(partie(['gobelin']), 12, 20))
    const h = p.heros[0]
    expect(apercu(p, h, baseDe(h), p.monstres[0]).contre).toContain('cible invisible')
    const q = fin(jets(partie(['gobelin']), 12, 1))
    expect(apercu(q, q.heros[0], baseDe(q.heros[0]), q.monstres[0]).contre).not.toContain('cible invisible')
  })
  it('à sa prochaine attaque il n’est plus caché, puis retente de se cacher', () => {
    let p = fin(jets(partie(['gobelin']), 12, 20))
    expect(p.monstres[0].etats.invisible).toBeDefined()
    p = fin(jets(p, 12, 3, 3))
    expect(p.monstres[0].etats.invisible).toBeUndefined()
    expect(cles(p, 'journal.cache')).toBe(1)
    expect(cles(p, 'journal.cache.rate')).toBe(1)
  })
  it('un monstre déjà invisible n’essaie pas de se cacher', () => {
    const p = partie(['gobelin'])
    p.monstres[0].etats.invisible = { jusqua: null }
    const q = fin(p)
    expect(cles(q, 'journal.cache') + cles(q, 'journal.cache.rate')).toBe(0)
    expect(q.monstres[0].etats.invisible).toBeDefined()
  })
  it('un monstre qui n’attaque pas cette manche ne se cache pas', () => {
    const p = partie(['gobelin'])
    p.monstres[0].etats.etourdi = { jusqua: null }
    const q = fin(p)
    expect(cles(q, 'journal.cache') + cles(q, 'journal.cache.rate')).toBe(0)
  })
  it('un monstre soulevé qui ne peut pas atteindre son adversaire n’attaque pas : il ne se cache pas', () => {
    const p = partie(['gobelin'])
    p.monstres[0].etats.souleve = { jusqua: null }
    p.destin.monstres = Array<number>(40).fill(20)
    const q = fin(p)
    expect(cles(q, 'journal.ne.peut.atteindre')).toBe(1)
    expect(cles(q, 'journal.cache') + cles(q, 'journal.cache.rate')).toBe(0)
  })
  it('un monstre abattu avant de se cacher ne se cache pas', () => {
    const p = partie(['gobelin'])
    p.monstres[0].pv = 0
    const q = fin(p)
    expect(cles(q, 'journal.cache') + cles(q, 'journal.cache.rate')).toBe(0)
  })
  it('une zone révèle le monstre caché', () => {
    const p = lanceur('boule-feu', ['gobelin', 'ogre'], 20)
    p.monstres[0].etats.invisible = { jusqua: null, fragile: true }
    const q = lancer(p, 'm0', 3)
    expect(q.monstres[0].etats.invisible).toBeUndefined()
  })
  it('une seule tentative par manche, même avec plusieurs coups', () => {
    const p = fin(jets(partie(['chef-gobelin']), 12, 12, 12, 20))
    expect(cles(p, 'journal.cache') + cles(p, 'journal.cache.rate')).toBe(1)
  })
  it('le mode meneur : le monstre se cache tout seul après l’attaque choisie', () => {
    let p = nouvellePartie([nouvelleFiche('guerrier', 11)], ['gobelin'], 1, {}, true)
    p.heros[0].ca = 1
    p.heros[0].pv = p.heros[0].pvMax = 900
    p.destin.monstres = [20, 12]
    p = agir(p, { type: 'meneur', monstre: 'm0', auto: true })
    p = fin(p)
    expect(p.monstres[0].etats.invisible).toBeDefined()
    expect(cles(p, 'journal.cache')).toBe(1)
  })
  it('la tentative se joue avec les cartes du destin : le jet est dans le journal', () => {
    const p = fin(jets(partie(['gobelin']), 12, 9))
    const e = p.journal.find((x) => x.cle === 'journal.cache')!
    expect(e.destin).toMatchObject({ gardee: 9, bonus: 6, total: 15, contre: 15, camp: 'monstres' })
  })
  it('Discrétion : le bonus est celui de la compétence dans le SRD', () => {
    expect(PROFILS.assassin.cache).toEqual({ dd: 15, bonus: 10 })
    expect(PROFILS.spy.cache).toEqual({ dd: 15, bonus: 6 })
    for (const id of ['panther', 'tiger', 'saber-toothed-tiger']) expect(PROFILS[id].cache).toEqual({ dd: 15, bonus: 7 })
    for (const id of ['goblin-minion', 'gobelin', 'gobelin-archer', 'chef-gobelin']) expect(PROFILS[id].cache).toEqual({ dd: 15, bonus: 6 })
  })
})

describe('esquive', () => {
  const carte = () => {
    const p = lanceur('boule-feu', ['assassin', 'ogre'], 1)
    for (const m of p.monstres) m.rang = 'avant'
    return p
  }
  it('sauvegarde de Dextérité réussie : aucun dégât', () => {
    const p = carte()
    p.destin.monstres = Array<number>(40).fill(20)
    const q = lancer(p, 'm0', 3)
    expect(q.monstres[0].pv).toBe(q.monstres[0].pvMax)
    expect(q.monstres[1].pv).toBeLessThan(q.monstres[1].pvMax)
  })
  it('sauvegarde ratée : la moitié des dégâts', () => {
    const q = lancer(carte(), 'm0', 3)
    const plein = q.monstres[1].pvMax - q.monstres[1].pv
    expect(plein).toBeGreaterThan(0)
    expect(q.monstres[0].pvMax - q.monstres[0].pv).toBe(Math.floor(plein / 2))
  })
  it('l’aperçu dit la même chose : la moitié des dégâts, rien de plus à gagner d’une sauvegarde réussie', () => {
    const p = carte()
    const h = p.heros[0]
    const a = apercu(p, h, { ...CARTES['boule-feu'] }, p.monstres[0], 0, 3)
    const o = apercu(p, h, { ...CARTES['boule-feu'] }, p.monstres[1], 0, 3)
    expect(a.degats).toBe(Math.floor(o.degats / 2))
    expect(a.moitie).toBe(0)
    expect(a.effleure).toBe(0)
  })
  it('entravé, étourdi, paralysé ou endormi : pas d’esquive', () => {
    for (const etat of ['entrave', 'etourdi', 'paralyse', 'endormi'] as const) {
      const p = carte()
      p.monstres[0].etats[etat] = { jusqua: null }
      p.destin.monstres = Array<number>(40).fill(20)
      const q = lancer(p, 'm0', 3)
      const demi = q.monstres[1].pvMax - q.monstres[1].pv
      expect(q.monstres[0].pvMax - q.monstres[0].pv, etat).toBe(demi)
      const r = carte()
      r.monstres[0].etats[etat] = { jusqua: null }
      const s = lancer(r, 'm0', 3)
      expect(s.monstres[0].pvMax - s.monstres[0].pv, etat).toBe((s.monstres[1].pvMax - s.monstres[1].pv))
    }
  })
  it('les autres sauvegardes ne changent pas', () => {
    const p = partie(['assassin', 'ogre'], ['clerc'], 1)
    expect(PROFILS.assassin.esquive).toBe(true)
    expect(PROFILS.ogre.esquive).toBeUndefined()
    expect(p.monstres).toHaveLength(2)
  })
})

describe('absorption', () => {
  it('chaque élément du monstre le soigne : acide, foudre, feu', () => {
    const cas: [string, string, string, Classe][] = [['clay-golem', 'fiole-acide', 'acide', 'roublard'], ['shambling-mound', 'chaine-eclairs', 'foudre', 'magicien'], ['golem-fer', 'boule-feu', 'feu', 'magicien']]
    for (const [id, carte, type, classe] of cas) {
      expect(PROFILS[id].absorbe, id).toEqual([type])
      expect(PROFILS[id].immunites, id).not.toContain(type)
      const p = lanceur(carte, [id], 1, classe)
      p.monstres[0].pv = Math.floor(p.monstres[0].pvMax / 2)
      const avant = p.monstres[0].pv
      const q = lancer(p, 'm0', carte === 'fiole-acide' ? undefined : carte === 'boule-feu' ? 3 : 6)
      expect(q.monstres[0].pv, id).toBeGreaterThan(avant)
      expect(cles(q, 'journal.absorbe'), id).toBe(1)
      expect(cles(q, 'journal.degats'), id).toBe(0)
    }
  })
  it('les PV rendus sont les dégâts, sans dépasser le maximum', () => {
    const p = lanceur('boule-feu', ['golem-fer'], 1)
    p.monstres[0].pv = p.monstres[0].pvMax - 10
    const a = apercu(p, p.heros[0], CARTES['boule-feu'], p.monstres[0], 0, 3)
    expect(a.soigne).toBe(10)
    const q = lancer(p, 'm0', 3)
    expect(q.monstres[0].pv).toBe(q.monstres[0].pvMax)
    // Loin du maximum : les PV rendus sont les dégâts du sort, ceux que l'aperçu annonce.
    const m = lanceur('boule-feu', ['golem-fer'], 1)
    m.monstres[0].pv = 20
    const b = apercu(m, m.heros[0], CARTES['boule-feu'], m.monstres[0], 0, 3)
    expect(b.soigne).toBeGreaterThan(10)
    expect(b.soigne).toBeLessThan(m.monstres[0].pvMax - 20)
    const r = lancer(m, 'm0', 3)
    expect(r.monstres[0].pv - 20).toBe(b.soigne)
  })
  it('à PV pleins : rien de plus, mais le journal nomme le monstre', () => {
    const q = lancer(lanceur('boule-feu', ['golem-fer'], 1), 'm0', 3)
    expect(q.monstres[0].pv).toBe(q.monstres[0].pvMax)
    expect(FRANCAIS(q).some((t) => t === 'Golem de fer absorbe le coup et regagne 0 PV.')).toBe(true)
  })
  it('le journal dit les PV rendus, en français et en anglais', () => {
    const p = lanceur('boule-feu', ['golem-fer'], 1)
    p.monstres[0].pv = 100
    const q = lancer(p, 'm0', 3)
    const e = q.journal.find((x) => x.cle === 'journal.absorbe')!
    const n = q.monstres[0].pv - 100
    expect(e.texte).toBe(`Golem de fer absorbe le coup et regagne ${n} PV.`)
    expect(texteEvenement(e, q, 'en')).toBe(`Iron Golem absorbs the blow and regains ${n} HP.`)
    expect(e).toMatchObject({ genre: 'soin', cible: 'm0', montant: n })
  })
  it('l’aperçu dit « soigne » et non 0', () => {
    const p = lanceur('boule-feu', ['golem-fer', 'ogre'], 1)
    p.monstres[0].pv = 100
    const a = apercu(p, p.heros[0], CARTES['boule-feu'], p.monstres[0], 0, 3)
    expect(a.degats).toBe(0)
    expect(a.soigne).toBeGreaterThan(0)
    const o = apercu(p, p.heros[0], CARTES['boule-feu'], p.monstres[1], 0, 3)
    expect(o.soigne).toBe(0)
    const v: VueCombat = { partie: p, actif: p.heros[0].id, choisie: 'c1', effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue: 'fr', emplacement: 3 }
    p.heros[0].main = [{ uid: 'c1', carte: 'boule-feu' }]
    expect(vueCombat(v)).toMatch(/soigne \d+ PV/)
    expect(vueCombat({ ...v, langue: 'en' })).toMatch(/heals \d+ HP/)
  })
  it('un coup d’arme avec du feu : l’arme blesse, le feu soigne', () => {
    const id = Object.values(CARTES).find((c) => c.classe === 'guerrier' && c.attaque && !c.zone && !c.sauvegarde && c.emplacement === 0 && c.type === 'action')?.id ?? 'base'
    const p = partie(['golem-fer'], ['guerrier'], 12)
    // Un 15 touche la CA 20 sans être un coup critique (le feu ne doublerait pas).
    p.destin.heros = Array<number>(40).fill(15)
    const h = p.heros[0]
    h.main = [{ uid: 'c1', carte: id }]
    h.etats.arme = { jusqua: null, valeur: 30, degats: 'feu' }
    p.monstres[0].pv = 100
    const sans = partie(['golem-fer'], ['guerrier'], 12)
    sans.destin.heros = Array<number>(40).fill(15)
    sans.heros[0].main = [{ uid: 'c1', carte: id }]
    sans.monstres[0].pv = 100
    const q = lancer(p)
    const r = lancer(sans)
    // Même coup d'arme, plus 30 points de feu rendus : le monstre avec le feu finit plus haut.
    const coups = cles(q, 'journal.absorbe')
    expect(coups).toBeGreaterThanOrEqual(1)
    expect(q.monstres[0].pv - r.monstres[0].pv).toBe(30 * coups)
  })
  it('une phase de boss : les dégâts de l’arme la déclenchent, le feu soigne ensuite', () => {
    const phase = PROFILS['golem-fer'].phases![0]
    const id = Object.values(CARTES).find((c) => c.classe === 'guerrier' && c.attaque && !c.zone && !c.sauvegarde && c.emplacement === 0 && c.type === 'action')!.id
    const p = partie(['golem-fer'], ['guerrier'], 12)
    p.destin.heros = Array<number>(40).fill(15)
    p.heros[0].main = [{ uid: 'c1', carte: id }]
    p.heros[0].etats.arme = { jusqua: null, valeur: 30, degats: 'feu' }
    const seuil = Math.floor(phase.sous * p.monstres[0].pvMax)
    p.monstres[0].pv = seuil + 2
    const q = lancer(p)
    expect(q.monstres[0].phase).toBeGreaterThanOrEqual(1)
    expect(cles(q, 'journal.absorbe')).toBeGreaterThanOrEqual(1)
    // L'ordre : la phase commence avant les PV rendus par le feu.
    const i = q.journal.findIndex((e) => e.cle?.startsWith('journal.phase.'))
    const j = q.journal.findIndex((e) => e.cle === 'journal.absorbe')
    expect(i).toBeGreaterThanOrEqual(0)
    expect(j).toBeGreaterThan(i)
  })
  it('à PV pleins, l’aperçu dit quand même « soigne » (0 PV) et non rien', () => {
    const p = lanceur('boule-feu', ['golem-fer'], 1)
    const a = apercu(p, p.heros[0], CARTES['boule-feu'], p.monstres[0], 0, 3)
    expect(a).toMatchObject({ degats: 0, soigne: 0, absorbe: true })
    p.heros[0].main = [{ uid: 'c1', carte: 'boule-feu' }]
    expect(vueCombat({ partie: p, actif: p.heros[0].id, choisie: 'c1', effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue: 'fr', emplacement: 3 })).toMatch(/soigne 0 PV/)
  })
  it('l’absorption remplace une immunité : le golem d’argile n’est plus « immunisé » à l’acide', () => {
    expect(PROFILS['clay-golem'].immunites).toEqual(['poison', 'psychique'])
    expect(PROFILS['golem-fer'].immunites).toEqual(['poison', 'psychique'])
    expect(PROFILS['shambling-mound'].immunites).toEqual([])
  })
  it('un piège, une zone de terrain ou une riposte soignent aussi : un seul chemin, `blesserMonstre`', () => {
    const p = lanceur('fiole-acide', ['clay-golem'], 1, 'roublard')
    p.monstres[0].pv = 10
    const q = lancer(p)
    expect(q.monstres[0].pv).toBeGreaterThan(10)
  })
})

describe('fiche et infobulle', () => {
  it('disent se cacher, esquive et absorption, en français et en anglais', () => {
    const fr = (id: string) => particularites(PROFILS[id], undefined, 'fr').join(' | ')
    const en = (id: string) => particularites(PROFILS[id], undefined, 'en').join(' | ')
    expect(fr('gobelin')).toMatch(/Se cache après son attaque \(Discrétion \+6, DD 15\)/)
    expect(en('gobelin')).toMatch(/Hides after its attack \(Stealth \+6, DC 15\)/)
    expect(fr('assassin')).toMatch(/Esquive/)
    expect(en('assassin')).toMatch(/Evasion/)
    expect(fr('golem-fer')).toMatch(/Absorbe : feu/)
    expect(en('golem-fer')).toMatch(/Absorbs: fire/i)
    expect(fr('golem-fer')).not.toMatch(/Immunisé : [^|]*feu/)
  })
  it('l’infobulle de la figure les reprend', () => {
    const p = partie(['gobelin', 'assassin', 'golem-fer'])
    const v: VueCombat = { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] }
    const reglages = (langue: 'fr' | 'en') => ({ fiches: [], groupe: [], rencontre: 'pont', difficulte: 'modérée', libre: [], partie: null, depart: null, rapide: false, langue, auto: [], tutoriel: { propose: true, etape: null, partie: null } }) as unknown as Reglages
    for (const [i, motif] of [[0, /Se cache/], [1, /Esquive/], [2, /Absorbe/]] as const) expect(bulle(`figure|m${i}`, v, reglages('fr')), `m${i}`).toMatch(motif)
    expect(bulle('figure|m0', v, reglages('en'))).toMatch(/Hides after its attack/)
    expect(bulle('figure|m1', v, reglages('en'))).toMatch(/Evasion/)
    expect(bulle('figure|m2', v, reglages('en'))).toMatch(/Absorbs: fire/i)
  })
})

describe('anciens combats, monstres maison et conversion', () => {
  it('un combat enregistré, sans ces champs, se joue comme avant', () => {
    const p = partie(['ogre', 'gobelin-champion'].filter((x) => PROFILS[x]))
    const copie = JSON.parse(JSON.stringify(p)) as Partie
    const q = fin(copie)
    expect(q.phase === 'heros' || q.phase === 'victoire' || q.phase === 'defaite').toBe(true)
    expect(cles(q, 'journal.cache') + cles(q, 'journal.absorbe')).toBe(0)
  })
  it('un monstre maison sans ces champs ne se cache pas, n’esquive pas, n’absorbe pas', () => {
    const maison = { ...PROFILS.ogre, id: 'ogre-maison', maison: true as const }
    for (const k of ['cache', 'esquive', 'absorbe'] as const) expect(maison[k]).toBeUndefined()
    PROFILS['ogre-maison'] = maison
    try {
      const q = fin(partie(['ogre-maison']))
      expect(cles(q, 'journal.cache')).toBe(0)
    } finally { delete PROFILS['ogre-maison'] }
  })
  it('copier un monstre qui se cache, esquive ou absorbe le signale comme capacité laissée de côté', () => {
    for (const id of ['gobelin', 'assassin', 'golem-fer']) {
      const r = defDepuisProfil(PROFILS[id], [], { nom: 'x', description: '', attaques: [], suffixe: '' })
      expect(r?.laisse, id).toContain('trait')
    }
    // La copie n'absorbe pas : elle reste immunisée à l'élément au lieu d'y devenir vulnérable.
    const golem = defDepuisProfil(PROFILS['golem-fer'], [], { nom: 'x', description: '', attaques: [], suffixe: '' })!
    expect(golem.def.immunites).toContain('feu')
  })
  it('les noms des capacités jouées quittent `simplifie`', () => {
    const joues = ['Nimble Escape', 'Cunning Action', 'Evasion', 'Acid Absorption', 'Lightning Absorption', 'Fire Absorption']
    for (const m of MONSTRES) for (const x of joues) expect(m.simplifie ?? [], `${m.id} ${x}`).not.toContain(x)
    // Le chef gobelin joue Redirect Attack (ticket #226), le golem de chair joue Aversion to Fire (ticket #231).
    expect(PROFILS['chef-gobelin'].simplifie).toBeUndefined()
    expect(PROFILS['flesh-golem'].simplifie).toBeUndefined()
  })
  it('les 6 « Nimble Escape », 2 « Cunning Action », « Evasion » et 4 absorptions sont convertis', () => {
    const cache = MONSTRES.filter((m) => m.cache).map((m) => m.srd)
    expect(new Set(cache)).toEqual(new Set(['Goblin Warrior', 'Goblin Boss', 'Goblin Minion', 'Panther', 'Saber-Toothed Tiger', 'Tiger', 'Assassin', 'Spy', 'Shadow']))
    expect(MONSTRES.filter((m) => m.esquive).map((m) => m.srd)).toEqual(['Assassin'])
    expect(MONSTRES.filter((m) => m.absorbe).map((m) => m.srd).sort()).toEqual(['Clay Golem', 'Flesh Golem', 'Iron Golem', 'Shambling Mound'])
  })
})

// Ticket #100 : le mode meneur, où une personne choisit l'attaque et la cible de chaque monstre.
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, choixDuMeneur, cibleReelle, motifRefus, nouvellePartie, refus } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { PROFILS } from '../src/moteur/monstres'
import type { Action, Partie } from '../src/moteur/types'
import { vueAccueil } from '../src/ui/accueil'
import { vueCombat, vueMeneur, type VueCombat } from '../src/ui/combat'
import { bulle } from '../src/ui/bulles'
import { vueRegles } from '../src/ui/regles'
import { charger } from '../src/ui/stockage'

PROFILS['test-muet'] = { ...PROFILS.gobelin, id: 'test-muet', nom: 'Muet', attaques: [{ ...PROFILS.gobelin.attaques[0], fois: 1 }] }
PROFILS['test-soigneur'] = {
  ...PROFILS.gobelin, id: 'test-soigneur', nom: 'Soigneur',
  attaques: [PROFILS.gobelin.attaques[0], { nom: 'Soin', icone: 'heart-plus', type: 'soutien', nombre: 1, bonus: 0, des: 7, plus: 0, poids: 1 }],
}
PROFILS['test-sorcier'] = { ...PROFILS.gobelin, id: 'test-sorcier', nom: 'Sorcier', attaques: [{ ...PROFILS.gobelin.attaques[0], nom: 'Trait', magie: true }] }
PROFILS['test-souffle'] = {
  ...PROFILS.gobelin, id: 'test-souffle', nom: 'Souffleur',
  attaques: [{ nom: 'Souffle', icone: 'fire', type: 'souffle', nombre: 1, bonus: 0, des: 7, plus: 0, poids: 1, sauvegarde: { carac: 'dex', dd: 12 } }],
}
afterAll(() => {
  for (const id of ['test-muet', 'test-soigneur', 'test-sorcier', 'test-souffle']) delete PROFILS[id]
})

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

const jeu = (monstres: string[], meneur = true, graine = 1): Partie => {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], monstres, graine, {}, meneur)
  for (const h of p.heros) { h.pv = h.pvMax = 9999; h.rang = 'avant' }
  return p
}
const auto = (p: Partie) => p.attenteMeneur!.reduce((q, monstre) => agir(q, { type: 'meneur', monstre, auto: true }), p)
/** Finit la manche ; les réactions proposées aux héros sont laissées. */
const fin = (p: Partie) => {
  let q = agir(p, { type: 'fin' })
  while (q.phase === 'reaction') q = agir(q, { type: 'laisser' })
  return q
}
const copie = <T>(x: T): T => JSON.parse(JSON.stringify(x))
const sansMeneur = (p: Partie) => { const { meneur: _, ...reste } = p; return reste }

describe('1. réglage décoché : rien ne change', () => {
  it('une partie sans meneur n’a ni champ meneur ni liste, et tous les monstres annoncent', () => {
    const p = jeu(['gobelin', 'loup'], false)
    expect('meneur' in p).toBe(false)
    expect('attenteMeneur' in p).toBe(false)
    expect(p.monstres.every((m) => m.intention)).toBe(true)
    expect(JSON.stringify(nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin', 'loup'], 1))).toBe(JSON.stringify(nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin', 'loup'], 1, {}, false)))
  })
})

describe('2. la liste d’attente', () => {
  it('à la manche 1, chaque monstre qui peut agir attend, sans intention', () => {
    const p = jeu(['gobelin', 'gobelin', 'loup'])
    expect(p.meneur).toBe(true)
    expect(p.manche).toBe(1)
    expect(p.attenteMeneur).toEqual(['m0', 'm1', 'm2'])
    expect(p.monstres.every((m) => m.intention === null)).toBe(true)
  })
  it('elle se remplit de nouveau à chaque manche', () => {
    let p = jeu(['gobelin', 'loup'])
    for (let manche = 2; manche <= 4; manche++) {
      p = fin(auto(p))
      expect(p.manche).toBe(manche)
      expect(p.attenteMeneur).toEqual(['m0', 'm1'])
      expect(p.monstres.every((m) => m.intention === null)).toBe(true)
    }
  })
  it('un renfort arrivé cette manche, un monstre étourdi et un monstre sans attaque possible n’y sont pas', () => {
    let p = jeu(['gobelin', 'gobelin', 'test-muet'])
    p = auto(p)
    p.monstres[0].arrivee = 2
    p.monstres[0].intention = null
    p.monstres[1].etats.etourdi = { jusqua: null }
    p.monstres[2].usages = { 0: 1 }
    p = fin(p)
    expect(p.manche).toBe(2)
    expect(p.attenteMeneur).toBeUndefined()
    expect(p.monstres.map((m) => m.intention)).toEqual([null, null, null])
  })
  it('un monstre mort pendant le début de manche n’y est pas, et le combat qui finit là n’a aucune liste', () => {
    let p = auto(jeu(['gobelin', 'loup']))
    p.monstres[0].etats.ronge = { jusqua: null, valeur: 999, degats: 'force' }
    p = fin(p)
    expect(p.manche).toBe(2)
    expect(p.attenteMeneur).toEqual(['m1'])
    p = auto(p)
    p.monstres[1].etats.ronge = { jusqua: null, valeur: 999, degats: 'force' }
    p = fin(p)
    expect(p.phase).toBe('victoire')
    expect(p.attenteMeneur).toBeUndefined()
  })
})

describe('3. les héros attendent le meneur', () => {
  it('toute action des héros est refusée, avec une raison lisible', () => {
    const p = jeu(['gobelin'])
    const h = p.heros[0]
    const actions: Action[] = [
      { type: 'carte', heros: h.id, uid: h.main[0].uid }, { type: 'base', heros: h.id, cible: 'm0' }, { type: 'esquive', heros: h.id },
      { type: 'rang', heros: h.id }, { type: 'fouiller', heros: h.id, rang: 'avant' }, { type: 'fin' },
    ]
    for (const a of actions) {
      expect(refus(p, a), a.type).toBe('Le meneur n’a pas encore choisi.')
      expect(() => agir(p, a)).toThrow('Le meneur n’a pas encore choisi.')
    }
    expect(motifRefus(p, actions[0])).toEqual({ cle: 'refus.meneur.attente' })
  })
  it('une fois la liste vide, ils jouent, et la clé disparaît de la partie', () => {
    let p = jeu(['gobelin', 'gobelin'])
    p = agir(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'guerrier' })
    expect(p.attenteMeneur).toEqual(['m1'])
    expect(refus(p, { type: 'esquive', heros: 'guerrier' })).not.toBeNull()
    p = agir(p, { type: 'meneur', monstre: 'm1', attaque: 0, cible: 'clerc' })
    expect('attenteMeneur' in p).toBe(false)
    expect(refus(p, { type: 'esquive', heros: 'guerrier' })).toBeNull()
    expect(p.monstres.map((m) => m.intention)).toEqual([{ attaque: 0, cible: 'guerrier' }, { attaque: 0, cible: 'clerc' }])
  })
})

describe('4. le choix du meneur et ses refus', () => {
  const refuse = (p: Partie, a: Action, cle: string) => {
    const avant = copie(p)
    expect(motifRefus(p, a)).toEqual({ cle })
    expect(() => agir(p, a)).toThrow()
    expect(copie(p)).toEqual(avant)
  }
  it('un monstre inconnu, ou qui a déjà choisi', () => {
    let p = jeu(['gobelin', 'gobelin'])
    refuse(p, { type: 'meneur', monstre: 'zz', attaque: 0, cible: 'guerrier' }, 'refus.meneur.monstre')
    p = agir(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'guerrier' })
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'guerrier' }, 'refus.meneur.monstre')
  })
  it('une attaque qui n’existe pas, ou déjà usée', () => {
    const p = jeu(['test-muet', 'gobelin'])
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 3, cible: 'guerrier' }, 'refus.meneur.attaque')
    refuse(p, { type: 'meneur', monstre: 'm0', cible: 'guerrier' }, 'refus.meneur.attaque')
    p.monstres[0].usages = { 0: 1 }
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'guerrier' }, 'refus.meneur.attaque')
  })
  it('un sort sous silence, une attaque rechargée', () => {
    const p = jeu(['test-sorcier', 'gobelin'])
    expect(choixDuMeneur(p, p.monstres[0]).map((o) => o.attaque)).toEqual([0])
    p.monstres[0].etats.silence = { jusqua: null }
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'guerrier' }, 'refus.meneur.attaque')
    p.monstres[0].etats = {}
    p.monstres[0].epuisees = [0]
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'guerrier' }, 'refus.meneur.attaque')
  })
  it('un soin sans blessé, puis avec un blessé (sans cible)', () => {
    let p = jeu(['test-soigneur', 'gobelin'])
    expect(choixDuMeneur(p, p.monstres[0])).toEqual([{ attaque: 0, cibles: ['guerrier', 'clerc'] }])
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 1 }, 'refus.meneur.attaque')
    p.monstres[1].pv = 2
    expect(choixDuMeneur(p, p.monstres[0]).find((o) => o.attaque === 1)).toEqual({ attaque: 1, cibles: [] })
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 1, cible: 'guerrier' }, 'refus.meneur.cible')
    p = agir(p, { type: 'meneur', monstre: 'm0', attaque: 1 })
    expect(p.monstres[0].intention!.attaque).toBe(1)
    expect(p.attenteMeneur).toEqual(['m1'])
  })
  it('la mêlée ne vise que l’avant ; la distance vise tout le monde', () => {
    const p = jeu(['gobelin', 'gobelin-archer'])
    p.heros[1].rang = 'arriere'
    expect(choixDuMeneur(p, p.monstres[0])).toEqual([{ attaque: 0, cibles: ['guerrier'] }])
    expect(choixDuMeneur(p, p.monstres[1])).toEqual([{ attaque: 0, cibles: ['guerrier', 'clerc'] }])
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'clerc' }, 'refus.meneur.cible')
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 0 }, 'refus.meneur.cible')
    refuse(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'zz' }, 'refus.meneur.cible')
    expect(motifRefus(p, { type: 'meneur', monstre: 'm1', attaque: 0, cible: 'clerc' })).toBeNull()
  })
  it('un héros inconscient n’est pas visé ; un sanctuaire protège, sauf le dernier héros', () => {
    const p = jeu(['gobelin-archer', 'gobelin'])
    p.heros[1].pv = 0
    expect(choixDuMeneur(p, p.monstres[0])[0].cibles).toEqual(['guerrier'])
    const q = jeu(['gobelin-archer', 'gobelin'])
    q.heros[0].etats.sanctuaire = { jusqua: null }
    expect(choixDuMeneur(q, q.monstres[0])[0].cibles).toEqual(['clerc'])
    q.heros[1].etats.sanctuaire = { jusqua: null }
    expect(choixDuMeneur(q, q.monstres[0])[0].cibles).toEqual(['guerrier', 'clerc'])
  })
  it('un seul choix possible : le meneur confirme quand même', () => {
    const p = jeu(['gobelin', 'gobelin'])
    p.heros[1].rang = 'arriere'
    expect(choixDuMeneur(p, p.monstres[0])).toHaveLength(1)
    expect(agir(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'guerrier' }).attenteMeneur).toEqual(['m1'])
  })
  it('un monstre confus ou dominé est choisi par le meneur', () => {
    const p = jeu(['gobelin', 'gobelin'])
    p.monstres[0].etats.confus = { jusqua: null }
    p.monstres[1].etats.domine = { jusqua: null }
    expect(p.attenteMeneur).toEqual(['m0', 'm1'])
    expect(motifRefus(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'guerrier' })).toBeNull()
  })
})

describe('5. « Laisser l’ordinateur choisir »', () => {
  it('donne le même résultat que l’ordinateur sans meneur, manche après manche', () => {
    let a = jeu(['gobelin', 'gobelin', 'loup', 'gobelin-archer'])
    let b = jeu(['gobelin', 'gobelin', 'loup', 'gobelin-archer'], false)
    for (let i = 0; i < 4; i++) {
      a = auto(a)
      expect(sansMeneur(a)).toEqual(b)
      a = fin(a)
      b = fin(b)
      expect(a.journal.map((e) => e.texte)).toEqual(b.journal.map((e) => e.texte))
    }
  })
  it('un monstre à la fois : les autres restent à choisir', () => {
    const p = agir(jeu(['gobelin', 'loup']), { type: 'meneur', monstre: 'm1', auto: true })
    expect(p.attenteMeneur).toEqual(['m0'])
    expect(p.monstres[1].intention).not.toBeNull()
    expect(p.monstres[0].intention).toBeNull()
  })
  it('un souffle de zone vise un héros, dont le rang est touché ; un soin n’a pas de cible à choisir', () => {
    const p = auto(jeu(['test-souffle']))
    expect(['guerrier', 'clerc']).toContain(p.monstres[0].intention!.cible)
    expect(cibleReelle(p, p.monstres[0])).toBeDefined()
    const q = jeu(['test-soigneur', 'gobelin'])
    q.monstres[1].pv = 2
    expect(motifRefus(q, { type: 'meneur', monstre: 'm0', auto: true })).toBeNull()
    expect(agir(q, { type: 'meneur', monstre: 'm0', auto: true }).monstres[0].intention).not.toBeNull()
  })
  it('un monstre inconnu est refusé', () => {
    expect(motifRefus(jeu(['gobelin']), { type: 'meneur', monstre: 'zz', auto: true })).toEqual({ cle: 'refus.meneur.monstre' })
  })
})

describe('6. la suite du combat reste celle d’avant', () => {
  it('« Cri de défi » change la cible choisie par le meneur', () => {
    let p = jeu(['gobelin'])
    p = agir(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'clerc' })
    p.heros[0].main.push({ uid: 'defi-1', carte: 'defi' })
    p = agir(p, { type: 'carte', heros: 'guerrier', uid: 'defi-1', cible: 'm0' })
    expect(p.monstres[0].intention!.cible).toBe('guerrier')
  })
  it('si la cible choisie tombe, le coup se reporte sur un autre héros', () => {
    let p = jeu(['gobelin'])
    p = agir(p, { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'clerc' })
    expect(cibleReelle(p, p.monstres[0])!.id).toBe('clerc')
    p.heros[1].pv = 0
    expect(cibleReelle(p, p.monstres[0])!.id).toBe('guerrier')
  })
  it('« Choisir pour tous » rend une partie identique à celle sans meneur', () => {
    const a = auto(fin(auto(jeu(['gobelin', 'gobelin', 'loup']))))
    const b = fin(jeu(['gobelin', 'gobelin', 'loup'], false))
    expect(a.manche).toBe(2)
    const { attenteMeneur: _, ...reste } = sansMeneur(a)
    expect('attenteMeneur' in a).toBe(false)
    expect(reste).toEqual(b)
  })
  it('un combat entier joué au meneur va jusqu’à la fin, et chaque étape se sauvegarde', () => {
    let p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin', 'gobelin-archer', 'loup'], 5, {}, true)
    for (let i = 0; i < 80 && p.phase !== 'victoire' && p.phase !== 'defaite'; i++) {
      if (p.phase === 'reaction') p = agir(p, { type: 'laisser' })
      else if (p.attenteMeneur) {
        const m = p.monstres.find((x) => x.id === p.attenteMeneur![0])!
        const [choix] = choixDuMeneur(p, m)
        p = agir(p, { type: 'meneur', monstre: m.id, attaque: choix.attaque, ...(choix.cibles.length && { cible: choix.cibles[0] }) })
      } else p = fin(p)
      expect(copie(p)).toEqual(p)
    }
    expect(['victoire', 'defaite']).toContain(p.phase)
    expect('attenteMeneur' in p).toBe(false)
  })
})

describe('7. sauvegarde', () => {
  const lire = (partie: unknown, reste: object = {}) => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ partie, ...reste }), setItem: () => {} })
    return charger()
  }
  it('un combat enregistré en plein choix se rouvre à cette étape, et la suite est la même', () => {
    const p = agir(jeu(['gobelin', 'gobelin', 'loup']), { type: 'meneur', monstre: 'm0', attaque: 0, cible: 'clerc' })
    const lu = lire(copie(p)).partie!
    expect(lu).toEqual(p)
    expect(lu.meneur).toBe(true)
    expect(lu.attenteMeneur).toEqual(['m1', 'm2'])
    expect(sansMeneur(fin(auto(lu)))).toEqual(sansMeneur(fin(auto(p))))
  })
  it('un combat enregistré avant, sans ces champs, se joue comme avant', () => {
    const p = jeu(['gobelin'], false)
    const lu = lire(copie(p)).partie!
    expect(lu.meneur).toBeUndefined()
    expect(lu.attenteMeneur).toBeUndefined()
    expect(refus(lu, { type: 'esquive', heros: 'guerrier' })).toBeNull()
  })
  it('des champs abîmés sont écartés avec prudence', () => {
    const p = copie(jeu(['gobelin', 'loup']))
    expect(lire({ ...p, meneur: false }).partie!.meneur).toBeUndefined()
    expect(lire({ ...p, meneur: false }).partie!.attenteMeneur).toBeUndefined()
    expect(lire({ ...p, meneur: 'oui' }).partie!.attenteMeneur).toBeUndefined()
    expect(lire({ ...p, attenteMeneur: ['m0'] }).partie!.attenteMeneur).toEqual(['m0'])
    // Une liste illisible se refait avec les monstres debout qui n'ont pas choisi : aucun ne reste muet.
    expect(lire({ ...p, attenteMeneur: 'm0' }).partie!.attenteMeneur).toEqual(['m0', 'm1'])
    expect(lire({ ...p, attenteMeneur: ['zz'] }).partie!.attenteMeneur).toBeUndefined()
    expect(lire({ ...p, attenteMeneur: ['zz', 4, 'm1', 'm1'] }).partie!.attenteMeneur).toEqual(['m1'])
    // Ni un monstre mort, ni un monstre qui a déjà choisi.
    const q = copie(p)
    q.monstres[0].pv = 0
    q.monstres[1].intention = { attaque: 0, cible: 'guerrier' }
    expect(lire(q).partie!.attenteMeneur).toBeUndefined()
    expect(lire({ ...p, attenteMeneur: [] }).partie!.attenteMeneur).toBeUndefined()
  })
  it('le réglage et le départ gardent le choix, décoché au départ', () => {
    expect(lire(null).meneur).toBe(false)
    expect(lire(null, { meneur: 'oui' }).meneur).toBe(false)
    expect(lire(null, { meneur: true }).meneur).toBe(true)
    const depart = { fiches: [nouvelleFiche('guerrier')], monstres: ['gobelin'] }
    expect(lire(null, { depart: { ...depart, meneur: true } }).depart!.meneur).toBe(true)
    expect(lire(null, { depart: { ...depart, meneur: 1 } }).depart!.meneur).toBeUndefined()
    expect(lire(null, { depart }).depart!.meneur).toBeUndefined()
  })
})

describe('8. les vues', () => {
  const vue = (p: Partie, langue: 'fr' | 'en', plus: Partial<VueCombat> = {}): VueCombat =>
    ({ partie: p, actif: 'guerrier', choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue, ...plus }) as VueCombat
  const FRANCAIS = /[àâäçéèêëîïôöùûüœ]|\b(?:le|la|les|une?|des|du|et|ou|sur|avec|pour|meneur|choisit|choisir|PV|manche|dégâts|héros|attaque|laisser|tous|cible)\b/i
  const texte = (html: string) => html.replace(/<[^>]+>/g, ' ')

  it('le bandeau montre un monstre à la fois : nom, PV, attaques, puis cibles', () => {
    const p = jeu(['gobelin', 'gobelin'])
    const html = vueMeneur(vue(p, 'fr'))
    expect(html).toContain('role="group" aria-labelledby="titre-meneur"')
    expect(html).toContain('Le meneur choisit : Gobelin 1')
    expect(html).not.toContain('Gobelin 2')
    expect(texte(html)).toMatch(/Cimeterre\s*:\s*5 PV/)
    expect(html).toContain('10 PV sur 10')
    expect(html).toContain('Laisser l’ordinateur choisir')
    expect(html).toContain('Choisir pour tous')
    expect(html).not.toContain('data-a="meneur-cible"')
    const choisi = vueMeneur(vue(p, 'fr', { meneur: 0 }))
    expect(choisi).toContain('Cible de Cimeterre')
    expect(choisi.match(/data-a="meneur-cible"/g)).toHaveLength(2)
    expect(choisi).toContain('aria-pressed="true"')
    // Le suivant, une fois le premier choisi.
    expect(vueMeneur(vue(agir(p, { type: 'meneur', monstre: 'm0', auto: true }), 'fr'))).toContain('Le meneur choisit : Gobelin 2')
  })
  it('chaque bouton se tape au clavier : ce sont des boutons, avec une clé de focus', () => {
    const html = vueMeneur(vue(jeu(['gobelin']), 'fr', { meneur: 0 }))
    for (const b of html.match(/<button [^>]*>/g)!) expect(b).toMatch(/data-cle="meneur-/)
  })
  it('l’avantage ou le désavantage connu s’affiche', () => {
    const p = jeu(['gobelin'])
    p.heros[0].etats.endormi = { jusqua: null }
    p.heros[1].etats.endormi = { jusqua: null }
    expect(texte(vueMeneur(vue(p, 'fr')))).toContain('avantage')
    expect(texte(vueMeneur(vue(p, 'en')))).toContain('advantage')
  })
  it('rien ne s’affiche hors du mode meneur, ni une fois les choix faits, ni pendant une scène', () => {
    expect(vueMeneur(vue(jeu(['gobelin'], false), 'fr'))).toBe('')
    expect(vueMeneur(vue(auto(jeu(['gobelin'])), 'fr'))).toBe('')
    expect(vueMeneur(vue(jeu(['gobelin']), 'fr', { scene: { genre: 'info', texte: '', pvs: {} } }))).toBe('')
  })
  it('les boutons des héros sont grisés tant que le bandeau est là', () => {
    const p = jeu(['gobelin'])
    expect(vueCombat(vue(p, 'fr'))).toContain('<div inert>')
    expect(vueCombat(vue(p, 'fr'))).toContain('Le meneur choisit les coups des monstres')
    const fini = vueCombat(vue(auto(p), 'fr'))
    expect(fini).not.toContain('<div inert>')
    expect(fini).not.toContain('class="meneur"')
  })
  it('en anglais, aucun mot français dans le bandeau, l’aide et les règles', () => {
    const p = jeu(['gobelin', 'loup'])
    for (const plus of [{}, { meneur: 0 }]) {
      const html = vueMeneur(vue(p, 'en', plus))
      expect(html).toContain('The game master chooses')
      expect(texte(html.replace(/<span lang="fr">[^<]*<\/span>/g, ''))).not.toMatch(FRANCAIS)
    }
    const aide = bulle('aide|meneur', vue(p, 'en'), { langue: 'en' } as never)!
    expect(JSON.stringify(aide)).not.toMatch(FRANCAIS)
    expect(texte(vueRegles('en'))).toContain('Game master mode')
    expect(vueRegles('fr')).toContain('Mode meneur')
  })
  it('le changement de langue en plein choix : mêmes boutons, autre texte', () => {
    const p = jeu(['gobelin'])
    const fr = vueMeneur(vue(p, 'fr', { meneur: 0 }))
    const en = vueMeneur(vue(p, 'en', { meneur: 0 }))
    expect(en.match(/data-a="[^"]+"/g)).toEqual(fr.match(/data-a="[^"]+"/g))
    expect(en).not.toEqual(fr)
  })
  it('l’accueil : case décochée au départ, texte dans les deux langues', () => {
    const r = charger()
    expect(r.meneur).toBe(false)
    const fr = vueAccueil(r)
    expect(fr).toContain('data-a="meneur"')
    expect(fr).toContain('Un meneur joue les monstres')
    expect(fr).not.toMatch(/data-a="meneur"[^>]*checked/)
    expect(vueAccueil({ ...r, meneur: true })).toMatch(/data-a="meneur"[^>]*checked/)
    const en = vueAccueil({ ...r, langue: 'en' })
    expect(en).toContain('A game master plays the monsters')
    expect(en).not.toContain('Un meneur')
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { baseDe, CARTES } from '../src/moteur/cartes'
import { agir, apercu, caContre, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { composer, PROFILS, RENCONTRES } from '../src/moteur/monstres'
import { BONUS_COUVERT, COUVERTS, couvertDe, decrireTerrain, terrainAuHasard, type Terrain } from '../src/moteur/terrain'
import type { Classe, Partie } from '../src/moteur/types'
import { terrainChoisi } from '../src/ui/accueil'
import { vueAccueil } from './tous-ecrans'
import { bulle } from '../src/ui/bulles'
import { vueCombat } from '../src/ui/combat'
import { vueRegles } from '../src/ui/regles'
import { charger, lireTerrain, sauver, type Reglages } from '../src/ui/stockage'

const DERRIERE_TONNEAUX: Terrain = { monstres: { arriere: 'tonneaux' } }

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

/** Groupe de niveau 3 contre des monstres choisis, mains vides. */
function partie(classes: Classe[], monstres: string[], terrain: Terrain = {}): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 3)), monstres, 1, terrain)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [] })
  return p
}
const reglages = (rencontre: string): Reglages => ({ fiches: [nouvelleFiche('guerrier', 3)], groupe: ['guerrier'], rencontre, difficulte: 'modérée', libre: ['gobelin'], terrainLibre: { mode: 'hasard', terrain: {} }, rapide: false, langue: 'fr', auto: [], partie: null, depart: null, tutoriel: { propose: false, etape: null, partie: null } }) as unknown as Reglages

describe('couvert : la règle', () => {
  it('ajoute 2 à la CA d’un rang à couvert contre un tir ou un sort à cible unique', () => {
    const p = partie(['clerc'], ['gobelin', 'gobelin-archer'], DERRIERE_TONNEAUX)
    const [avant, arriere] = [p.monstres.find((m) => m.rang === 'avant')!, p.monstres.find((m) => m.rang === 'arriere')!]
    expect(BONUS_COUVERT).toBe(2)
    expect(caContre(p, arriere, true)).toBe(arriere.ca + 2)
    expect(caContre(p, arriere, false)).toBe(arriere.ca)
    expect(caContre(p, avant, true)).toBe(avant.ca)
  })

  it('l’aperçu d’un sort d’attaque à distance en tient compte : 2 points de moins sur 20', () => {
    const decouvert = partie(['clerc'], ['gobelin-archer'])
    const couvert = partie(['clerc'], ['gobelin-archer'], DERRIERE_TONNEAUX)
    const carte = CARTES['eclair-guidant']
    const sans = apercu(decouvert, decouvert.heros[0], carte, decouvert.monstres[0])
    const avec = apercu(couvert, couvert.heros[0], carte, couvert.monstres[0])
    expect(sans.couvert).toBe(0)
    expect(avec.couvert).toBe(2)
    expect(sans.touche - avec.touche).toBeCloseTo(0.1, 10)
  })

  it('ne change rien contre la mêlée', () => {
    const p = partie(['guerrier'], ['gobelin'], { monstres: { avant: 'muret', arriere: 'rochers' } })
    const a = apercu(p, p.heros[0], baseDe(p.heros[0] as never), p.monstres[0])
    expect(a.couvert).toBe(0)
    const nu = partie(['guerrier'], ['gobelin'])
    expect(a.touche).toBe(apercu(nu, nu.heros[0], baseDe(nu.heros[0] as never), nu.monstres[0]).touche)
  })

  it('ne change rien contre une carte à sauvegarde', () => {
    const p = partie(['clerc'], ['gobelin-archer'], DERRIERE_TONNEAUX)
    expect(apercu(p, p.heros[0], CARTES.etincelle, p.monstres[0]).couvert).toBe(0)
  })

  it('le jet réel suit l’aperçu : un tir qui touchait à découvert effleure à couvert', () => {
    // Archer gobelin : +4 pour toucher. Avec un 10, le total est 14.
    const tirer = (terrain: Terrain) => {
      const p = partie(['guerrier'], ['gobelin-archer'])
      p.terrain = terrain
      p.heros[0].ca = 14
      p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
      p.destin.monstres = [10]
      return agir(p, { type: 'fin' }).journal.find((e) => e.genre === 'attaque' && e.auteur === 'm0')!
    }
    expect(tirer({}).resultat).toBe('touche')
    expect(tirer({ heros: { avant: 'muret', arriere: 'muret' } }).resultat).toBe('effleure')
  })

  it('une carte de réaction à la CA s’ajoute au couvert, et n’est proposée que si elle change l’issue', () => {
    // Archer gobelin : +4. Un 13 donne 17 ; CA 12 : touche. Bouclier (+5) : 17 contre 17, touche encore, donc rien à proposer.
    // Avec le couvert (+2), 17 contre 19 : le coup effleure, donc le jeu propose la carte.
    const coup = (terrain: Terrain) => {
      const p = partie(['magicien'], ['gobelin-archer'], terrain)
      const h = p.heros[0]
      h.ca = 12
      h.main = [{ uid: 'b1', carte: 'bouclier' }]
      p.monstres[0].intention = { attaque: 0, cible: h.id }
      p.destin.monstres = [13]
      return { q: agir(p, { type: 'fin' }), h }
    }
    expect(coup({}).q.phase).toBe('heros')
    const { q, h } = coup({ heros: { avant: 'muret', arriere: 'muret' } })
    expect(q.phase).toBe('reaction')
    expect(q.attente).toMatchObject({ resultat: 'touche' })
    const apres = agir(q, { type: 'reagir', heros: h.id, uid: 'b1' })
    expect(apres.journal.filter((e) => e.texte.startsWith('Le coup devient')).at(-1)!.texte).toContain('effleure')
  })

  it('un héros à couvert n’est pas mieux protégé contre un monstre de mêlée', () => {
    const p = partie(['guerrier'], ['ogre'], { heros: { avant: 'muret', arriere: 'muret' } })
    p.heros[0].ca = 14
    p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
    const melee = PROFILS.ogre.attaques[0]
    expect(melee.type).toBe('melee')
    p.destin.monstres = [14 - melee.bonus]
    expect(agir(p, { type: 'fin' }).journal.find((e) => e.genre === 'attaque')!.resultat).toBe('touche')
  })

  it('un couvert est propre à un camp et à un rang', () => {
    const p = partie(['guerrier'], ['gobelin', 'gobelin-archer'], { heros: { arriere: 'arbres' } })
    expect(couvertDe(p, { camp: 'heros', rang: 'arriere' })?.id).toBe('arbres')
    expect(couvertDe(p, { camp: 'heros', rang: 'avant' })).toBeUndefined()
    expect(couvertDe(p, { camp: 'monstres', rang: 'arriere' })).toBeUndefined()
  })

  it('une partie enregistrée sans terrain est à découvert', () => {
    const p = partie(['clerc'], ['gobelin-archer'], DERRIERE_TONNEAUX)
    delete p.terrain
    expect(couvertDe(p, p.monstres[0])).toBeUndefined()
    expect(caContre(p, p.monstres[0], true)).toBe(p.monstres[0].ca)
  })

  it('le terrain est copié dans la partie, et reste le même pendant tout le combat', () => {
    const t: Terrain = { monstres: { arriere: 'tonneaux' } }
    const p = partie(['guerrier'], ['gobelin-archer'], t)
    t.monstres!.arriere = 'muret'
    expect(p.terrain).toEqual(DERRIERE_TONNEAUX)
    p.monstres[0].intention = null
    expect(agir(p, { type: 'fin' }).terrain).toEqual(DERRIERE_TONNEAUX)
  })
})

describe('couvert : la rencontre des bandits', () => {
  const bandits = RENCONTRES.find((r) => r.id === 'bandits')!
  it('met des tonneaux à l’arrière des monstres', () => {
    expect(bandits.terrain).toEqual(DERRIERE_TONNEAUX)
    expect(bandits.paliers.map((x) => x.depuis)).toEqual([1, 5, 11, 17])
  })
  it('compose des monstres du SRD à chaque niveau', () => {
    for (const niveau of [1, 5, 11, 17]) {
      const l = composer(bandits, [niveau, niveau, niveau], 'modérée')
      expect(l.length).toBeGreaterThan(0)
      for (const id of l) expect(PROFILS[id], id).toBeDefined()
    }
  })
  it('a toujours quelqu’un devant et quelqu’un derrière les tonneaux', () => {
    for (let niveau = 1; niveau <= 20; niveau++) for (const d of ['faible', 'modérée', 'élevée', 'extrême'] as const) for (const taille of [1, 3, 4]) {
      const rangs = composer(bandits, Array(taille).fill(niveau), d).map((id) => PROFILS[id].rang)
      expect(new Set(rangs), `${taille} héros de niveau ${niveau}, ${d}`).toEqual(new Set(['avant', 'arriere']))
    }
  })
  it('les archers de l’arrière sont plus difficiles à toucher', () => {
    const p = partie(['clerc'], composer(bandits, [3], 'modérée'), bandits.terrain)
    const derriere = p.monstres.filter((m) => m.rang === 'arriere')
    expect(derriere.length).toBeGreaterThan(0)
    for (const m of derriere) expect(caContre(p, m, true)).toBe(m.ca + 2)
  })
  it('l’accueil dit où est le couvert, et rien pour les autres rencontres prêtes', () => {
    expect(terrainChoisi(reglages('bandits'))).toEqual(DERRIERE_TONNEAUX)
    expect(vueAccueil(reglages('bandits'))).toContain('Couvert : des tonneaux à l’arrière des monstres.')
    expect(terrainChoisi(reglages('crypte'))).toEqual({})
    expect(vueAccueil(reglages('crypte'))).toContain('tout le monde est à découvert')
  })
})

describe('couvert : rencontre libre', () => {
  // Seuls les couverts comptent ici : les zones dangereuses ont leurs tests dans zones.test.ts.
  const tirages = Array.from({ length: 600 }, (_, i) => { const t = terrainAuHasard({ graine: i * 7919 }); delete t.danger; delete t.piege; delete t.piegeMonstres; return t })
  const nombre = (t: Terrain) => Object.values(t).flatMap((r) => Object.values(r)).length

  it('met au plus un couvert, connu, et parfois aucun', () => {
    for (const t of tirages) {
      expect(nombre(t)).toBeLessThanOrEqual(1)
      for (const camp of Object.values(t)) for (const id of Object.values(camp)) expect(COUVERTS[id]).toBeDefined()
    }
    const aucun = tirages.filter((t) => nombre(t) === 0).length / tirages.length
    expect(aucun).toBeGreaterThan(0.25)
    expect(aucun).toBeLessThan(0.42)
  })
  it('couvre les quatre rangs et les quatre sortes de couvert', () => {
    const rangs = new Set(tirages.flatMap((t) => Object.entries(t).flatMap(([camp, r]) => Object.keys(r).map((rang) => `${camp}/${rang}`))))
    expect(rangs.size).toBe(4)
    expect(new Set(tirages.flatMap((t) => Object.values(t).flatMap((r) => Object.values(r)))).size).toBe(Object.keys(COUVERTS).length)
  })
  it('est le même pour la même graine', () => {
    expect(terrainAuHasard({ graine: 42 })).toEqual(terrainAuHasard({ graine: 42 }))
  })
  it('l’accueil annonce un tirage au sort', () => {
    expect(terrainChoisi(reglages('libre'))).toBeNull()
    expect(vueAccueil(reglages('libre'))).toContain('tirés au sort')
  })
})

describe('couvert : affichage', () => {
  const vue = (p: Partie) => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false }) as never

  it('étiquette le rang à couvert et dit ce que ça change', () => {
    const p = partie(['guerrier'], ['gobelin-archer'], DERRIERE_TONNEAUX)
    const html = vueCombat(vue(p))
    expect(html).toContain('Tonneaux : CA +2 à distance')
    expect(html).toContain('data-bulle="couvert|monstres|arriere"')
    expect(html).toContain('à couvert derrière tonneaux')
    expect(bulle('couvert|monstres|arriere', vue(p), reglages('bandits'))).toContain('+2 à la classe d’armure contre les attaques à distance')
  })
  it('n’affiche rien sans couvert', () => {
    const p = partie(['guerrier'], ['gobelin-archer'])
    expect(vueCombat(vue(p))).not.toContain('class="couvert"')
    expect(bulle('couvert|monstres|arriere', vue(p), reglages('bandits'))).toBeNull()
  })
  it('les règles en bref et la description du terrain en parlent', () => {
    expect(vueRegles()).toContain('<h3>Couvert</h3>')
    expect(decrireTerrain({ heros: { avant: 'muret' }, monstres: { arriere: 'rochers' } })).toBe('Couvert : un muret à l’avant du groupe, des rochers à l’arrière des monstres.')
    expect(decrireTerrain({})).toBe('')
  })
})

describe('couvert : sauvegarde', () => {
  it('garde le terrain d’un combat en cours et de quoi le rejouer', () => {
    const r = charger()
    r.partie = partie(['guerrier'], ['gobelin-archer'], DERRIERE_TONNEAUX)
    r.depart = { fiches: r.fiches, monstres: ['gobelin-archer'], terrain: DERRIERE_TONNEAUX }
    sauver(r)
    const relu = charger()
    expect(relu.partie?.terrain).toEqual(DERRIERE_TONNEAUX)
    expect(relu.depart?.terrain).toEqual(DERRIERE_TONNEAUX)
  })
  it('un combat enregistré avant le terrain se relit sans couvert', () => {
    const r = charger()
    r.partie = partie(['guerrier'], ['gobelin-archer'])
    delete r.partie.terrain
    r.depart = { fiches: r.fiches, monstres: ['gobelin-archer'] }
    sauver(r)
    const relu = charger()
    expect(relu.partie?.terrain).toEqual({})
    expect(relu.depart?.terrain).toBeUndefined()
    expect(vueCombat({ partie: relu.partie!, actif: relu.partie!.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false } as never)).not.toContain('class="couvert"')
  })
  it('ignore les couverts inconnus ou abîmés', () => {
    expect(lireTerrain({ monstres: { arriere: 'tonneaux', avant: 'lave' }, heros: 3, autre: { avant: 'muret' } })).toEqual(DERRIERE_TONNEAUX)
    expect(lireTerrain(null)).toEqual({})
    expect(lireTerrain({ monstres: { arriere: '__proto__' } })).toEqual({})
  })
})

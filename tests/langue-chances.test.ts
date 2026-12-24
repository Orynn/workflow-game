import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MOTIFS, motifDe, vueCombat } from '../src/ui/combat'
import { pourcentDe } from '../src/ui/html'
import { CLES, dictionnaire } from '../src/ui/textes'
import { BASE } from '../src/ui/combat'
import { CARTE_AUTO, CARTE_MULTI, CARTE_SAUVEGARDE, CARTE_ZONE, chances, rendu, SCENARIOS, vue, type Scenario } from './langue-chances.rendu'

const REFERENCE: Record<string, string[]> = JSON.parse(readFileSync(new URL('./langue-chances.reference.json', import.meta.url), 'utf8'))
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
const base = (o: Partial<Scenario> = {}): Scenario => ({ classe: 'guerrier', carte: BASE, ...o })
const premier = (l: 'fr' | 'en', s: Scenario) => chances(l, s)[0]

describe('chances de toucher : langue', () => {
  it('1. en français, rendu identique à la copie de référence ; sans langue, français', () => {
    const r = rendu('fr')
    expect(Object.keys(r)).toEqual(Object.keys(REFERENCE))
    for (const k of Object.keys(REFERENCE)) expect(r[k], k).toEqual(REFERENCE[k])
    expect(JSON.stringify(rendu(undefined))).toBe(JSON.stringify(r))
    expect(premier('fr', base())).toContain('<b>55 %</b> : 7 PV')
    expect(premier('fr', base())).not.toContain('lang=')
  })

  it('2. en anglais : « 55%: 7 HP » et l’effleurement « 25%: 3 HP »', () => {
    const h = premier('en', base())
    expect(h).toContain('<span lang="en"><b>55%</b>: 7 HP</span>')
    expect(h).toContain('<small lang="en">25%: 3 HP</small>')
  })

  it('2. plusieurs attaques, avec et sans « après la première »', () => {
    const multi = base({ classe: 'magicien', niveau: 5, carte: CARTE_MULTI })
    const h = premier('en', multi)
    expect(h).toContain('<small lang="en">3 attacks</small>')
    expect(premier('fr', multi)).toContain('<small>3 attaques</small>')
    // La suite diffère de la première : avantage sur la première seulement (« en position », une fois).
    const suite = base({ classe: 'magicien', niveau: 5, carte: CARTE_MULTI, regler: (p) => { p.heros[0].etats.avantage = { jusqua: null } as never } })
    const r = chances('en', suite)[0]
    const fr = chances('fr', suite)[0]
    if (fr.includes('après la première')) {
      expect(r).toMatch(/<small lang="en">3 attacks, \d+% after the first<\/small>/)
      expect(fr).toMatch(/3 attaques, \d+ % après la première/)
    } else expect(r).toContain('<small lang="en">3 attacks</small>')
  })

  it('2. « 1 attack » n’apparaît jamais : une seule attaque, pas de ligne', () => {
    expect(premier('en', base())).not.toMatch(/attacks?</)
    expect(dictionnaire('en')['combat.chances.attaques.un']).toBe('{n} attack')
  })

  it('2. couvert : « cover: AC +2 », sans motif', () => {
    const s = base({ classe: 'magicien', terrain: { monstres: { avant: 'muret', arriere: 'muret' } } })
    expect(premier('en', s)).toContain('<small lang="en">cover: AC +2</small>')
    expect(premier('en', s)).not.toContain('advantage')
    expect(premier('fr', s)).toContain('<small>couvert : CA +2</small>')
  })

  it('3. motifs : un seul, plusieurs, séparés par une virgule', () => {
    expect(premier('en', base({ cible: ['endormi'] }))).toContain('<small lang="en">advantage: target asleep</small>')
    expect(premier('fr', base({ cible: ['endormi'] }))).toContain('<small>avantage : cible endormie</small>')
    expect(premier('en', base({ cible: ['endormi', 'vise'] }))).toContain('<small lang="en">advantage: target exposed, advantage: target asleep</small>')
    expect(premier('en', base({ cible: ['endormi', 'esquive'], heros: ['empoisonne'] }))).toContain('advantage: target asleep, disadvantage: poisoned, disadvantage: target on guard')
  })

  it('3. tir au contact avec couvert', () => {
    const h = premier('en', base({ classe: 'magicien', terrain: { monstres: { avant: 'tonneaux', arriere: 'tonneaux' } }, regler: (p) => { p.heros[0].rang = 'avant' } }))
    expect(h).toContain('disadvantage: shooting at point-blank range')
    expect(h).toContain('cover: AC +2')
  })

  it('3. « cible à terre » : pour en mêlée, contre à distance', () => {
    expect(premier('en', base({ cible: ['aTerre'] }))).toContain('advantage: target prone')
    expect(premier('en', base({ classe: 'magicien', cible: ['aTerre'] }))).toContain('disadvantage: target prone')
  })

  it('cartes sans ligne d’attaques : sauvegarde, automatique, zones', () => {
    for (const c of [base({ classe: 'clerc', carte: CARTE_SAUVEGARDE }), base({ classe: 'magicien', carte: CARTE_AUTO }), base({ classe: 'clerc', niveau: 9, carte: CARTE_ZONE })]) {
      const h = chances('en', c)
      expect(h.length).toBeGreaterThanOrEqual(3)
      for (const x of h) expect(x).not.toMatch(/attacks?</)
    }
  })

  it('carte automatique : 100 %, sans ligne d’effleurement', () => {
    const h = premier('en', base({ classe: 'magicien', carte: CARTE_AUTO }))
    expect(h).toBe('<span class="chances"><span lang="en"><b>100%</b>: 10 HP</span></span>')
  })

  it('zone : chaque cible de la zone a sa ligne', () => {
    expect(chances('en', base({ classe: 'clerc', niveau: 9, carte: CARTE_ZONE }))).toHaveLength(3)
  })

  it('0 dégât : pas de « : n HP » ; 0 % et 100 % ; arrondis', () => {
    expect(pourcentDe('en', 0)).toBe('0%')
    expect(pourcentDe('en', 1)).toBe('100%')
    expect(pourcentDe('fr', 1)).toBe('100 %')
    expect(pourcentDe('en', 0.555)).toBe('56%')
    expect(pourcentDe('en', 0.2849)).toBe('28%')
    const sans = base({ classe: 'clerc', carte: CARTE_SAUVEGARDE, regler: (p) => { for (const m of p.monstres) m.volontes = 1 } })
    for (const l of ['fr', 'en'] as const) for (const x of chances(l, sans)) expect(x).not.toMatch(/: \d+ (HP|PV)<\/span>$/)
  })

  it('cible sans chance : aucun texte', () => {
    expect(chances('en', base({ classe: 'clerc', carte: 'renvoi' as string }))).toEqual([])
  })

  it('anglais sans mot français hors motifs inconnus', () => {
    for (const [k, h] of Object.entries(rendu('en'))) {
      const sans = h.join('\n').replace(/<span lang="fr">.*?<\/span>/g, '')
      for (const x of ['avantage', 'attaques', ' PV', 'couvert', 'après', 'cible ', 'sorcellerie', 'tir au']) expect(sans, `${k} ${x}`).not.toContain(x)
    }
  })

  it('5. lang="en" sur la première ligne et chaque <small> ; chiffres, classes et ordre inchangés', () => {
    for (const [k, h] of Object.entries(rendu('en'))) {
      const fr = rendu('fr')[k]
      expect(h.length, k).toBe(fr.length)
      h.forEach((x, i) => {
        expect(x, `${k} : <small> sans lang`).not.toMatch(/<small(?![^>]*lang="en")/)
        if (x.includes('<b>')) expect(x, k).toContain('<span lang="en"><b>')
        expect(x.match(/\d+/g), k).toEqual(fr[i].match(/\d+/g))
        expect(x.replace(/ lang="en"/g, '').match(/<(span|small|b)[^>]*>/g), k).toEqual(fr[i].match(/<(span|small|b)[^>]*>/g))
      })
    }
  })

  it('8. les chiffres suivent l’état : motifs communs aux deux langues', () => {
    expect(premier('en', base({ cible: ['endormi'] })).match(/\d+/g)).toEqual(premier('fr', base({ cible: ['endormi'] })).match(/\d+/g))
  })

  it('4. un motif inconnu reste en français sous lang="fr", échappé', () => {
    expect(motifDe('nouveau motif', 'en')).toBe('<span lang="fr">nouveau motif</span>')
    expect(motifDe('a<b>', 'en')).toBe('<span lang="fr">a&#60;b&#62;</span>')
    expect(motifDe('nouveau motif', 'fr')).toBe('nouveau motif')
    expect(motifDe('constructor', 'en')).toBe('<span lang="fr">constructor</span>')
    const s = base({ cible: ['endormi'] })
    const p = vue('en', s)
    const m = p.partie.monstres[0]
    expect(vueCombat(p)).toContain(`data-id="${m.id}"`)
  })

  it('6. chaque motif du moteur est traduit', () => {
    const src = readFileSync(new URL('../src/moteur/combat.ts', import.meta.url), 'utf8')
    const motifs = new Set<string>()
    for (const m of src.matchAll(/\b(?:pour|contre)\.push\('([^']+)'\)/g)) motifs.add(m[1])
    for (const m of src.matchAll(/\((?:melee \? pour : contre)\)\.push\('([^']+)'\)/g)) motifs.add(m[1])
    for (const m of src.matchAll(/contre: \['([^']+)'\]/g)) motifs.add(m[1])
    for (const m of src.matchAll(/\? \['([^']+)'\] : \[\]/g)) motifs.add(m[1])
    // Motifs du héros contre une cible (côté monstre : `contexteMonstre`, non traduits ici).
    const monstre = src.slice(src.indexOf('function contexteMonstre'))
    const cote = new Set<string>()
    for (const m of monstre.slice(0, monstre.indexOf('\n}\n')).matchAll(/\b(?:pour|contre)\.push\('([^']+)'\)/g)) cote.add(m[1])
    const heros = [...motifs].filter((x) => !cote.has(x) || x in MOTIFS)
    expect(heros.length).toBeGreaterThanOrEqual(26)
    for (const x of heros) expect(MOTIFS, x).toHaveProperty([x])
    for (const [fr, cle] of Object.entries(MOTIFS)) {
      expect(dictionnaire('fr')[cle], fr).toBe(fr)
      expect(motifDe(fr, 'en'), fr).not.toContain('lang="fr"')
      expect(motifDe(fr, 'en'), fr).toBe(dictionnaire('en')[cle])
    }
  })

  it('7. clés combat.chances.* et combat.motif.* dans les deux dictionnaires, mêmes marques', () => {
    const c = CLES.filter((x) => x.startsWith('combat.chances.') || x.startsWith('combat.motif.'))
    expect(c.length).toBeGreaterThan(30)
    for (const k of c) {
      expect(dictionnaire('en')[k], k).toBeTruthy()
      expect(marques(dictionnaire('en')[k]), k).toEqual(marques(dictionnaire('fr')[k]))
    }
    expect(Object.keys(dictionnaire('en')).sort()).toEqual([...CLES].sort())
    expect(new Set(Object.values(MOTIFS)).size).toBe(Object.keys(MOTIFS).length)
  })
})

describe('scénarios de référence', () => {
  it('chaque scénario donne au moins une cible, sauf les cartes sans chance', () => {
    for (const k of Object.keys(SCENARIOS)) expect(chances('fr', SCENARIOS[k]).length, k).toBeGreaterThan(0)
  })
})

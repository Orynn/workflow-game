// Ticket #120 : retirer et échanger des cartes de classe d'un héros — le moteur, la fiche, le combat, la campagne, les deux langues.
import { describe, expect, it } from 'vitest'
import { AVANCE_MAX, cartesCandidates, cartesPrenables, cartesRetirables, comboDe, PAQUET_PLANCHER, paquetDe, paquetsDuGroupe, PERSO_MAX, tailleDuPaquet } from '../src/moteur/cartes'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { choisir } from '../src/moteur/ia'
import { garderHeros, nouvelleCampagne } from '../src/moteur/campagne'
import { CLASSES } from '../src/moteur/classes'
import { normaliser, nouvelleFiche } from '../src/moteur/fiches'
import type { Fiche } from '../src/moteur/types'
import { etatPaquet, vueFiche } from '../src/ui/fiche'
import { DEBUT_FR } from '../src/ui/html'
import { CLES, dictionnaire } from '../src/ui/textes'

const ids = (f: Partial<Fiche> & Pick<Fiche, 'classe' | 'niveau'>) => paquetDe(f).map((c) => c.id)
const copies = (f: Fiche, id: string) => paquetDe(f).find((c) => c.id === id)?.copies ?? 0
/** Le morceau « Paquet du héros » de la fiche : assez petit pour lire un échec. */
const zone = (html: string) => html.split('id="paquet-perso"')[1].split('</details>').slice(0, 2).join('</details>')
const barbare = (niveau = 3, plus: Partial<Fiche> = {}) => normaliser({ ...nouvelleFiche('barbare', niveau), ...plus })

describe('paquetDe', () => {
  it('sans choix, rien ne change (tous les héros, niveaux 1, 5, 11, 20)', () => {
    for (const classe of CLASSES) {
      for (const niveau of [1, 5, 11, 20]) {
        const f = nouvelleFiche(classe, niveau)
        expect(paquetDe({ ...f, cartesRetirees: [], cartesPrises: [] })).toEqual(paquetDe(f))
        expect(normaliser(f).cartesRetirees).toBeUndefined()
        expect(normaliser(f).cartesPrises).toBeUndefined()
      }
    }
  })

  it('une carte mise de côté sort avec toutes ses copies (Rage a deux copies)', () => {
    const f = nouvelleFiche('barbare', 3)
    expect(copies(f, 'rage')).toBe(2)
    expect(ids({ ...f, cartesRetirees: ['rage'] })).not.toContain('rage')
    expect(tailleDuPaquet({ ...f, cartesRetirees: ['rage'] })).toBe(tailleDuPaquet(f) - 2)
  })

  it('une carte prise entre en une copie, après les cartes de classe, avant les cartes gagnées et maison', () => {
    const f = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['bond'], cartesPlus: ['brutal-force'] })
    const liste = ids(f)
    expect(copies(f, 'bond')).toBe(1)
    expect(liste.indexOf('bond')).toBe(liste.length - 2)
    expect(liste.at(-1)).toBe('brutal-force')
    expect(liste.indexOf('bond')).toBeGreaterThan(liste.indexOf('temeraire'))
  })

  it('une carte prise qui devient une carte normale du paquet n\'est pas en double', () => {
    const f = { ...nouvelleFiche('barbare', 7), cartesRetirees: ['hachette'], cartesPrises: ['bond'] }
    expect(ids(f).filter((id) => id === 'bond')).toHaveLength(1)
    expect(copies(f, 'bond')).toBe(copies(nouvelleFiche('barbare', 7), 'bond'))
  })
})

describe('cartes retirables et prenables', () => {
  it('ne retirent ni sort, ni carte combinée, ni attaque de base, ni carte d\'une autre classe', () => {
    for (const classe of CLASSES) {
      const f = nouvelleFiche(classe, 11)
      for (const c of cartesRetirables(f)) {
        expect(c.srd).toBeUndefined()
        expect(comboDe(c)).toBeUndefined()
        expect(c.classe).toBe(classe)
        expect(c.id.startsWith('base-')).toBe(false)
      }
    }
  })

  it('ne prennent que des cartes de la classe à venir dans 1 à AVANCE_MAX niveaux, sans sort ni combo, pas déjà au paquet', () => {
    for (const classe of CLASSES) {
      const f = nouvelleFiche(classe, 5)
      const deja = new Set(ids(f))
      for (const c of cartesPrenables(f)) {
        expect(c.classe).toBe(classe)
        expect(c.niveau).toBeGreaterThan(5)
        expect(c.niveau).toBeLessThanOrEqual(5 + AVANCE_MAX)
        expect(c.srd).toBeUndefined()
        expect(comboDe(c)).toBeUndefined()
        expect(deja.has(c.id)).toBe(false)
      }
    }
    expect(cartesPrenables(nouvelleFiche('barbare', 3)).map((c) => c.id)).toContain('bond')
  })

  it('niveau 20 : rien à prendre', () => {
    for (const classe of CLASSES) expect(cartesPrenables(nouvelleFiche(classe, 20))).toEqual([])
  })

  it('un lanceur de sorts a peu de cartes de classe à changer (la liste peut être vide)', () => {
    expect(cartesRetirables(nouvelleFiche('magicien', 3)).every((c) => !c.srd)).toBe(true)
  })
})

describe('normaliser', () => {
  it('garde un échange valable', () => {
    const f = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['bond'] })
    expect(f.cartesRetirees).toEqual(['hachette'])
    expect(f.cartesPrises).toEqual(['bond'])
  })

  it('écarte id inconnu, doublon, carte d\'une autre classe, base, sort, valeur qui n\'est pas une liste', () => {
    const f = barbare(3, { cartesRetirees: ['inconnue', 'hachette', 'hachette', 'frappe-lourde', 'base-barbare', 42 as never], cartesPrises: ['bond', 'bond', 'boule-feu', 'frappe-ajustee', 'rage'] })
    expect(f.cartesRetirees).toEqual(['hachette'])
    expect(f.cartesPrises).toEqual(['bond'])
    expect(barbare(3, { cartesRetirees: 'rage' as never, cartesPrises: { a: 1 } as never }).cartesRetirees).toBeUndefined()
  })

  it('3 cartes mises de côté au plus', () => {
    const f = normaliser({ ...nouvelleFiche('guerrier', 3), cartesRetirees: ['saper', 'defi', 'second-souffle', 'fougue'] })
    expect(f.cartesRetirees?.length ?? 0).toBeLessThanOrEqual(PERSO_MAX)
  })

  it('jamais plus de prises que de cartes mises de côté', () => {
    const f = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['bond', 'brutal-force', 'brutal-jarret'] })
    expect(f.cartesPrises).toEqual(['bond'])
    expect(barbare(3, { cartesPrises: ['bond'] }).cartesPrises).toBeUndefined()
  })

  it('un paquet ne tombe jamais sous 10 cartes', () => {
    // Le barbare niveau 3 a 12 cartes : un seul retrait de deux copies tient, le suivant est écarté.
    const f = barbare(3, { cartesRetirees: ['hachette', 'rage', 'fauchage'] })
    expect(tailleDuPaquet(f)).toBeGreaterThanOrEqual(PAQUET_PLANCHER)
    expect(f.cartesRetirees).toEqual(['hachette'])
    for (const classe of CLASSES) for (const niveau of [1, 3, 8, 20]) {
      const base = nouvelleFiche(classe, niveau)
      const tout = normaliser({ ...base, cartesRetirees: cartesRetirables(base).map((c) => c.id) })
      // Un paquet déjà sous le plancher n'a rien à retirer ; les autres restent à 10 cartes ou plus.
      expect(tailleDuPaquet(tout)).toBeGreaterThanOrEqual(Math.min(PAQUET_PLANCHER, tailleDuPaquet(base)))
    }
  })

  it('le plancher ne compte ni les cartes gagnées en campagne ni les cartes maison', () => {
    // 12 cartes : sans la carte gagnée, retirer la hachette (2 copies) tient juste ; avec, on ne gagne rien de plus.
    const f = barbare(3, { cartesPlus: ['bond', 'brutal-force'], cartesRetirees: ['hachette', 'rage'] })
    expect(f.cartesRetirees).toEqual(['hachette'])
    expect(tailleDuPaquet({ ...f, cartesPlus: [] })).toBeGreaterThanOrEqual(PAQUET_PLANCHER)
  })

  it('une carte à renfort (Fougue du guerrier : 1 copie, puis 2) se retire avec toutes ses copies', () => {
    for (const niveau of [3, 17]) {
      const f = normaliser({ ...nouvelleFiche('guerrier', niveau), cartesRetirees: ['fougue'] })
      expect(f.cartesRetirees).toEqual(['fougue'])
      expect(copies(f, 'fougue')).toBe(0)
      expect(tailleDuPaquet(f)).toBe(tailleDuPaquet(nouvelleFiche('guerrier', niveau)) - copies(nouvelleFiche('guerrier', niveau), 'fougue'))
    }
  })

  it('un lanceur de sorts met de côté une carte sans sort, ses sorts ne bougent pas', () => {
    const base = nouvelleFiche('magicien', 3)
    const f = normaliser({ ...base, cartesRetirees: ['recuperation'] })
    expect(f.cartesRetirees).toEqual(['recuperation'])
    const sorts = (x: Fiche) => paquetDe(x).filter((c) => c.srd).map((c) => `${c.id}x${c.copies}`)
    expect(sorts(f)).toEqual(sorts(base))
  })

  it('un changement de classe vide le choix', () => {
    const f = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['bond'] })
    const guerrier = normaliser({ ...f, classe: 'guerrier' })
    expect(guerrier.cartesRetirees).toBeUndefined()
    expect(guerrier.cartesPrises).toBeUndefined()
  })

  it('un niveau baissé écarte la carte prise qui n\'est plus à venir, une carte retirée qui n\'existe plus', () => {
    // Brutal-choc arrive au niveau 13 : au niveau 3 (10 niveaux de marge) il est encore à prendre, au niveau 2 non.
    const f = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['brutal-choc'] })
    expect(f.cartesPrises).toEqual(['brutal-choc'])
    const bas = normaliser({ ...f, niveau: 2 })
    expect(bas.cartesPrises).toBeUndefined()
    // La hachette n'est plus dans la liste de la classe au niveau 2 : le choix est écarté sans erreur.
    expect(bas.cartesRetirees).toBeUndefined()
    expect(normaliser({ ...f, niveau: 20 }).cartesPrises).toBeUndefined()
  })

  it('une carte prise devenue normale à un niveau suivant est écartée', () => {
    const f = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['bond'] })
    const monte = normaliser({ ...f, niveau: 7 })
    expect(monte.cartesPrises).toBeUndefined()
    expect(monte.cartesRetirees).toEqual(['hachette'])
  })

  it('aller-retour de la sauvegarde', () => {
    const f = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['bond'] })
    expect(normaliser(JSON.parse(JSON.stringify(f)))).toEqual(f)
    expect(paquetDe(normaliser(JSON.parse(JSON.stringify(f))))).toEqual(paquetDe(f))
  })
})

describe('combat', () => {
  const fiche = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['bond'] })

  it('la carte retirée n\'est jamais piochée, la carte prise est dans le paquet en une copie (pas offerte en main comme une carte gagnée)', () => {
    const p = nouvellePartie([fiche], ['gobelin', 'gobelin'], 4)
    const h = p.heros[0]
    const tout = [...h.main, ...h.pioche, ...h.defausse].map((c) => c.carte)
    expect(tout).not.toContain('hachette')
    expect(tout.filter((c) => c === 'bond')).toHaveLength(1)
    // La pioche est mélangée : la carte prise peut être dans la première main, comme n'importe quelle carte du paquet.
    expect(tout).toHaveLength(paquetsDuGroupe([fiche])[0].reduce((s, c) => s + c.copies, 0))
  })

  it('un combat entier se joue avec le paquet changé, et reste le même sans choix', () => {
    let p = nouvellePartie([fiche, nouvelleFiche('clerc', 3)], ['gobelin', 'loup'], 6)
    let tours = 0
    while ((p.phase === 'heros' || p.phase === 'reaction') && tours++ < 5000) {
      p = agir(p, choisir(p))
      for (const h of p.heros) expect([...h.main, ...h.pioche, ...h.defausse].some((c) => c.carte === 'hachette')).toBe(false)
    }
    expect(['victoire', 'defaite']).toContain(p.phase)
    const a = nouvellePartie([nouvelleFiche('guerrier', 3)], ['loup'], 5)
    const b = nouvellePartie([{ ...nouvelleFiche('guerrier', 3), cartesRetirees: [], cartesPrises: [] }], ['loup'], 5)
    expect(b).toEqual(a)
  })

  it('les cartes combinées du paquet du groupe suivent paquetsDuGroupe comme avant', () => {
    const groupe = [nouvelleFiche('guerrier', 5), nouvelleFiche('roublard', 5), { ...nouvelleFiche('clerc', 5), cartesRetirees: ['renvoi'] }]
    const sans = paquetsDuGroupe(groupe.map((f) => ({ ...f, cartesRetirees: undefined })))
    expect(paquetsDuGroupe(groupe).map((x) => x.length)).toEqual(sans.map((x, i) => (i === 2 ? x.length - tailleCopies(groupe[2]) : x.length)))
  })
})

const tailleCopies = (f: Fiche) => paquetDe({ ...f, cartesRetirees: undefined }).length - paquetDe(f).length

describe('campagne', () => {
  const f = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['bond'] })

  it('les héros reprennent les choix de la fiche et les gardent jusqu\'à la fin', () => {
    const c = nouvelleCampagne([f], 3)
    expect(c.heros[0].cartesRetirees).toEqual(['hachette'])
    expect(c.heros[0].cartesPrises).toEqual(['bond'])
    const fin = { ...c, moment: 'fin' as const, issue: 'victoire' as const }
    const gardes = garderHeros(fin, [], 4)
    expect(gardes[0].cartesRetirees).toEqual(['hachette'])
    expect(gardes[0].cartesPrises).toEqual(['bond'])
  })

  it('un butin ne propose pas une carte déjà prise, ni une carte mise de côté', () => {
    const candidates = cartesCandidates(f).map((c) => c.id)
    expect(candidates).not.toContain('bond')
    expect(candidates).not.toContain('hachette')
    expect(cartesCandidates(nouvelleFiche('barbare', 3)).map((c) => c.id)).toContain('bond')
  })
})

describe('fiche (vue)', () => {
  const f = barbare(3, { cartesRetirees: ['hachette'], cartesPrises: ['bond'] })

  it('a la section « Paquet du héros » avec deux listes, case décochée pour la carte mise de côté', () => {
    const html = vueFiche(f)
    expect(html).toContain('Paquet du héros')
    expect(html).toContain('Cartes de classe')
    expect(html).toContain('Autres cartes de la classe')
    expect(html).toMatch(/name="retiree" value="hachette"[^>]*data-copies="2"\s+>/)
    expect(html).toMatch(/name="retiree" value="rage"[^>]*checked/)
    expect(html).toMatch(/name="prise" value="bond"[^>]*checked/)
    expect(html).toContain('id="compte-paquet"')
    expect(html).toContain('aria-live="polite"')
  })

  it('grise ce que la limite interdit, avec une phrase', () => {
    // Paquet de 12 cartes, une carte de deux copies retirée : il en reste 10, plus aucun retrait n'est possible.
    const html = vueFiche(barbare(3, { cartesRetirees: ['hachette'] }))
    expect(html).toMatch(/name="retiree" value="rage"[^>]*checked\s+disabled/)
    expect(html).toContain('au moins 10 cartes')
    // Rien n'a été retiré avec un paquet plein : l'échange n'est pas possible, la case à prendre est grisée.
    const aucune = vueFiche(nouvelleFiche('barbare', 3))
    expect(aucune).toMatch(/name="prise" value="bond"[^>]*disabled/)
    expect(vueFiche(barbare(3, { cartesRetirees: ['hachette'] }))).toMatch(/name="prise" value="bond"[^>]*>/)
  })

  it('le compteur dit combien de cartes sont mises de côté et prises, et la taille du paquet', () => {
    const e = etatPaquet(12, { hachette: 2, rage: 2 }, ['hachette'], ['bond'])
    expect(e.taille).toBe(11)
    expect(vueFiche(f)).toContain('1 sur 3 cartes mises de côté, 1 en échange : 11 cartes au paquet.')
    expect(vueFiche(f)).toContain('Paquet de 11 cartes')
  })

  it('trois cartes mises de côté : les autres cases sont grisées', () => {
    const e = etatPaquet(30, { a: 1, b: 1, c: 1, d: 1 }, ['a', 'b', 'c'], [])
    expect(e.retraitBloque('d')).toBe(true)
    expect(e.raisons).toContain('fiche.paquet.max')
  })

  it('un lanceur de sorts sans carte de classe : « Aucune carte à changer »', () => {
    const vide = CLASSES.flatMap((classe) => [1, 3, 5, 11, 20].map((niveau) => nouvelleFiche(classe, niveau))).find((x) => !cartesRetirables(x).length)
    if (vide) expect(zone(vueFiche(vide))).toContain('Aucune carte à changer.')
    expect(zone(vueFiche(nouvelleFiche('barbare', 20)))).toContain('Aucune carte à prendre.')
    expect(zone(vueFiche(nouvelleFiche('barbare', 20), {}, 'en'))).toContain('No card to take.')
  })

  it('en anglais, aucun mot français et tous les textes existent', () => {
    for (const classe of CLASSES) {
      const html = vueFiche({ ...nouvelleFiche(classe, 3) }, {}, 'en')
      expect(zone(html)).not.toContain(DEBUT_FR)
      expect(html).toContain('deck')
    }
    const cles = CLES.filter((c) => c.startsWith('fiche.paquet.'))
    expect(cles.length).toBeGreaterThan(10)
    for (const langue of ['fr', 'en'] as const) for (const c of cles) expect(dictionnaire(langue)[c]).toBeTruthy()
  })

  it('une fiche importée n\'a aucun choix', () => {
    const lue = normaliser({ classe: 'barbare', niveau: 3 })
    expect(lue.cartesRetirees).toBeUndefined()
    expect(lue.cartesPrises).toBeUndefined()
  })
})

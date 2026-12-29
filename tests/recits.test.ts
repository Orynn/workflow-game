import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type Campagne, choisirCarte, choisirChemin, cheminBoss, combatDe, commencer, finirCombat, lireCampagne, monterNiveau, nouvelleCampagne, passer, REGLES, rejouerEtape, renoncer } from '../src/moteur/campagne'
import { jouerCampagne } from '../src/moteur/campagne-auto'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { PROFILS, RENCONTRES } from '../src/moteur/monstres'
import { groupeAdmis, type IdCampagne, plageDe, RECITS, rencontreParId } from '../src/moteur/recits'
import type { Classe, Partie } from '../src/moteur/types'
import { vueCampagne } from '../src/ui/campagne'
import { carteCampagne } from '../src/ui/campagne-carte'
import { charger, sauver } from '../src/ui/stockage'
import { CLES, dictionnaire } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const DEPART: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']
const groupe = (niveau: number) => DEPART.map((c) => nouvelleFiche(c, niveau))
const depart = (id: IdCampagne, niveau = RECITS.find((r) => r.id === id)?.niveaux[0] ?? 3, graine = 7) => nouvelleCampagne(groupe(niveau), graine, id)
/** Finit le combat du premier chemin sans le jouer. */
function finir(c: Campagne, issue: 'victoire' | 'defaite' = 'victoire', modifier?: (p: Partie) => void): Campagne {
  const x = choisirChemin(c, 0)
  const { fiches, monstres, terrain, graine } = combatDe(x)
  const p = nouvellePartie(fiches, monstres, graine, terrain)
  p.phase = issue
  modifier?.(p)
  return finirCombat(x, p)
}
const chute = (id: string) => (p: Partie) => { p.journal.push({ ...p.journal[0], genre: 'chute', cible: id }) }
function suivre(c: Campagne): Campagne {
  while (c.moment === 'butin' || c.moment === 'niveau') c = passer(c)
  while (c.moment === 'cartes') c = choisirCarte(c, c.cartes[0].heros, null)
  return c
}
function jusqua(c: Campagne, etape: number): Campagne {
  c = commencer(c)
  while (c.etape < etape) c = suivre(finir(c))
  return c
}
const relire = (c: Campagne) => lireCampagne(JSON.parse(JSON.stringify(c)))
const reglages = (c: Campagne | null, langue: 'fr' | 'en' = 'fr') => ({ ...charger(), langue, campagne: c })
const FRANCAIS = /[éèàùêçœ]|\b(le|la|les|des|une|vous|votre|du|niveau|étape|tombé|héros)\b/i
const texte = (html: string) => html.replace(/<[^>]+>/g, ' ').replace('Français', '')

describe('définitions', () => {
  it('six histoires : niveaux croissants qui s’enchaînent, boss présent dans sa rencontre', () => {
    expect(RECITS.map((r) => r.id)).toEqual(['mare', 'givre', 'nuit', 'tombeau', 'gouffre', 'forge'])
    expect(RECITS.map((r) => plageDe(r))).toEqual([[1, 5], [1, 5], [5, 11], [5, 11], [11, 20], [11, 20]])
    expect(RECITS.filter((r) => r.id === 'tombeau' || r.id === 'forge').map((r) => [r.niveaux, r.boss.monstre, r.boss.rencontre])).toEqual([[[5, 7, 9, 11], 'seigneur-momie', 'tombeau-seigneur'], [[11, 14, 17, 20], 'balor', 'forge-balor']])
    for (const r of RECITS) {
      expect([...r.niveaux].sort((a, b) => a - b)).toEqual(r.niveaux)
      expect(REGLES.niveauApres).toHaveLength(r.niveaux.length - 1)
      expect(rencontreParId(r.boss.rencontre)!.paliers.some((p) => p.noyaux.some((n) => n.includes(r.boss.monstre)))).toBe(true)
      for (const m of r.boss.renforts ?? []) expect(PROFILS).toHaveProperty(m)
    }
  })
  it('chaque texte existe dans les deux langues, avec huit lieux et huit scènes', () => {
    for (const r of RECITS) {
      for (const k of ['nom', 'accroche', 'ouverture', 'fin.victoire', 'fin.defaite', ...Array.from({ length: REGLES.etapes }, (_, i) => `lieu.${i + 1}`), ...Array.from({ length: REGLES.etapes }, (_, i) => `scene.${i + 1}`)]) {
        const cle = CLES.find((c) => c === `recit.${r.id}.${k}`)!
        expect(cle, k).toBeTruthy()
        expect(dictionnaire('en')[cle]).not.toBe(dictionnaire('fr')[cle])
      }
    }
  })
  it('la plage de niveaux se vérifie héros par héros', () => {
    const admis = (...n: number[]) => RECITS.map((r) => groupeAdmis(r, n.map((niveau) => ({ niveau }))))
    expect(admis(1)).toEqual([true, true, false, false, false, false])
    expect(admis(5)).toEqual([true, true, true, true, false, false])
    expect(admis(6)).toEqual([false, false, true, true, false, false])
    expect(admis(11)).toEqual([false, false, true, true, true, true])
    expect(admis(12)).toEqual([false, false, false, false, true, true])
    expect(admis(20)).toEqual([false, false, false, false, true, true])
    expect(admis(3, 5)).toEqual([true, true, false, false, false, false])
    expect(admis(4, 6)).toEqual([false, false, false, false, false, false])
    expect(admis(5, 6)).toEqual([false, false, true, true, false, false])
    expect(admis(11, 12)).toEqual([false, false, false, false, true, true])
    expect(admis()).toEqual([false, false, false, false, false, false])
    expect(() => depart('gouffre', 5)).toThrow()
  })
})

describe('déroulement', () => {
  it('l’ouverture s’affiche une fois, revient après un rechargement, et bloque le chemin', () => {
    const c = depart('givre')
    expect(c.moment).toBe('ouverture')
    expect(relire(c)).toEqual(c)
    expect(choisirChemin(c, 0)).toBe(c)
    const d = commencer(c)
    expect(d.moment).toBe('chemin')
    expect(commencer(d)).toBe(d)
    expect(depart('libre').moment).toBe('chemin')
  })
  it.each(RECITS)('$id : les héros montent aux niveaux prévus, puis affrontent son boss', (r) => {
    let c = depart(r.id)
    for (const [i, etape] of REGLES.niveauApres.entries()) {
      c = jusqua(c, etape + 1)
      expect(c.heros.map((f) => f.niveau)).toEqual(Array(4).fill(r.niveaux[i + 1]))
      expect(c.heros.every((f) => f.pv <= f.pvMax && f.pv > 0)).toBe(true)
    }
    c = jusqua(c, 8)
    expect(c.bilan.niveaux).toBe(r.niveaux[3] - r.niveaux[0])
    expect(c.chemins).toHaveLength(1)
    expect(c.chemins[0].monstres[0]).toBe(r.boss.monstre)
    expect(c.chemins[0].boss).toBe(true)
    expect(relire(c)).toEqual(c)
    for (const n of [1, 2, 3, 4]) expect(cheminBoss(Array(n).fill(r.niveaux[3]), r).monstres[0]).toBe(r.boss.monstre)
  })
  it('un héros déjà plus haut ne bouge pas, les autres le rattrapent', () => {
    const c = { ...commencer(nouvelleCampagne([nouvelleFiche('guerrier', 1), nouvelleFiche('clerc', 5)], 3, 'givre')), etape: 4 }
    const d = monterNiveau(c)
    expect(d.heros.map((f) => f.niveau)).toEqual([4, 5])
    expect(d.montees.map((m) => [m.id, m.de, m.a])).toEqual([['guerrier', 1, 4]])
    const haut = commencer(depart('gouffre', 20))
    expect(monterNiveau({ ...haut, etape: 2 })).toEqual({ ...haut, etape: 2 })
  })
  it('le genre des étapes ne dépend pas de l’histoire ; la campagne libre garde les rencontres générales', () => {
    const [a, b] = [depart('givre', 3), depart('libre', 3)]
    expect(a.genres).toEqual(b.genres)
    for (const x of b.chemins.filter((y) => y.genre === 'combat')) expect(RENCONTRES.map((r) => r.id)).toContain(x.rencontre)
    for (const x of a.chemins.filter((y) => y.genre === 'combat')) expect(RECITS[1].rencontres.map((r) => r.id)).toContain(x.rencontre)
  })
  it.each(RECITS)('$id : le joueur automatique la finit, même graine même suite', (r) => {
    const c = jouerCampagne(depart(r.id), { chemin: 0 })
    expect(c.moment).toBe('fin')
    expect(jouerCampagne(depart(r.id), { chemin: 0 })).toEqual(c)
  }, 60000)
})

describe('bilan', () => {
  it('compte chaque chute à 0 PV, aussi dans un combat perdu', () => {
    let c = finir(commencer(depart('givre')), 'victoire', chute('clerc'))
    expect(c.bilan.chutes).toEqual({ clerc: 1 })
    c = finir(suivre(c), 'defaite', (p) => { chute('clerc')(p); chute('guerrier')(p) })
    expect(c.bilan.chutes).toEqual({ clerc: 2, guerrier: 1 })
    expect(relire(c)).toEqual(c)
    expect(rejouerEtape(c).bilan.chutes).toEqual({ clerc: 2, guerrier: 1 })
  })
  it('raconte la fin gagnée ou perdue, avec les héros', () => {
    const gagnee = finir(jusqua(finir(commencer(depart('nuit')), 'victoire', chute('clerc')), 8))
    const html = vueCampagne(reglages(gagnee))
    expect(html).toContain('c’est l’aube')
    expect(html).toContain('tombé 1 fois')
    expect(html).toContain('jamais tombé')
    expect(html).toContain('data-a="campagne-garder"')
    const perdue = vueCampagne(reglages(renoncer(finir(commencer(depart('nuit')), 'defaite'))))
    expect(perdue).toContain('La musique reprend')
    expect(perdue).toContain('Le groupe s’est arrêté ici : Le village aux volets clos.')
    expect(perdue).not.toContain('data-a="campagne-garder"')
  })
})

describe('sauvegarde', () => {
  it('une campagne sans histoire, ou d’une histoire inconnue, continue comme campagne libre', () => {
    for (const id of [undefined, 'zzz', 3, null]) {
      const x = JSON.parse(JSON.stringify(jusqua(depart('libre'), 2)))
      if (id === undefined) { delete x.id; delete x.bilan.chutes } else x.id = id
      const c = lireCampagne(x)!
      expect(c.id).toBe('libre')
      expect(c.bilan.chutes).toEqual({})
      expect(jusqua(c, 3).heros[0].niveau).toBe(4)
    }
  })
  it('une ouverture impossible est écartée, des chutes abîmées sont ignorées', () => {
    const c = depart('givre')
    expect(relire({ ...c, id: 'libre' })).toBeNull()
    expect(relire({ ...jusqua(c, 2), moment: 'ouverture' })).toBeNull()
    expect(relire({ ...c, bilan: { ...c.bilan, chutes: { clerc: -3, inconnu: 4, guerrier: 'x' as unknown as number } } })!.bilan.chutes).toEqual({})
  })
  it('chaque écran revient à l’identique', () => {
    for (const c of [depart('givre'), jusqua(depart('givre'), 3), jusqua(depart('gouffre'), 8)]) {
      const r = { ...reglages(c), ecranCampagne: true }
      sauver(r)
      expect(vueCampagne(charger())).toBe(vueCampagne(r))
    }
  })
})

describe('écrans', () => {
  it('l’accueil montre les six histoires et la campagne libre, et dit pourquoi l’une est grisée', () => {
    const html = carteCampagne(reglages(null), groupe(3))
    expect([...html.matchAll(/data-a="campagne-partir" data-id="([a-z]+)"[^>]*?(disabled)?>/g)].map((m) => [m[1], !!m[2]])).toEqual([['mare', false], ['givre', false], ['nuit', true], ['tombeau', true], ['gouffre', true], ['forge', true], ['libre', false]])
    expect(html).toContain('Il faut des héros de niveau 11 à 20.')
    expect(html).not.toContain('Il faut des héros de niveau 1 à 5.')
    const encours = carteCampagne(reglages(jusqua(depart('givre'), 3)), groupe(3))
    expect(encours).toContain('En cours : Le dernier col. Le pont de givre.')
    expect(encours).not.toContain('campagne-partir')
  })
  it('chaque étape dit son lieu', () => {
    const html = vueCampagne(reglages(jusqua(depart('givre'), 3)))
    expect(html).toContain('<h1>Le dernier col</h1>')
    expect(html).toContain('Étape 3 sur 8 : Le pont de givre')
    expect(html).toContain('aria-label="Étape 8, Le nid de glace, le boss : à venir"')
  })
  it('sortent en anglais sans mot français', () => {
    for (const r of RECITS) {
      const c = jusqua(depart(r.id), 8)
      for (const x of [depart(r.id), c, finir(c), renoncer(finir(c, 'defaite'))]) expect(texte(vueCampagne(reglages(x, 'en')))).not.toMatch(FRANCAIS)
    }
    expect(texte(carteCampagne(reglages(null, 'en'), groupe(3)))).not.toMatch(FRANCAIS)
  })
})

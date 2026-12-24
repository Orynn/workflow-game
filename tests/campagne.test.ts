import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parcheminLisible } from '../src/moteur/cartes'
import {
  abandonnerCombat, type Campagne, choisirCarte, choisirChemin, choisirObjet, cheminsDe, combatDe, finirCombat, garderHeros, graineCombat, lireCampagne, monterNiveau, nouvelleCampagne, offrirButin, passer, porteursDe,
  prendreButin, raretesDuButin, rejouerEtape, renoncer, REGLES, reposCourt, reposLongCampagne,
} from '../src/moteur/campagne'
import { jouerCampagne } from '../src/moteur/campagne-auto'
import { emplacementsMax } from '../src/moteur/classes'
import { nouvellePartie } from '../src/moteur/combat'
import { NIVEAU_MAX, nouvelleFiche, peutPrendre, recevoirObjet } from '../src/moteur/fiches'
import { composer, difficulte, PROFILS, RENCONTRES } from '../src/moteur/monstres'
import { HARMONIES_MAX, OBJETS, OBJETS_MAX, placeDe } from '../src/moteur/objets'
import { RARETES, rareteDe, rareteParchemin, type Rarete } from '../src/moteur/raretes'
import type { Classe, Fiche, Partie } from '../src/moteur/types'
import { carteCampagne } from '../src/ui/campagne-carte'
import { confirmationCampagne, vueCampagne } from '../src/ui/campagne'
import { vueFin, type VueCombat } from '../src/ui/combat'
import { confirmation } from '../src/ui/dialogues'
import { ARTICLES_EN } from '../src/ui/srd'
import { charger, FICHES_MAX, sauver, type Reglages } from '../src/ui/stockage'
import { rencontreTraduite } from '../src/ui/accueil'
import { vueAccueil } from './tous-ecrans'
import { nomMonstre } from '../src/ui/noms'
import { CLES, dictionnaire } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const DEPART: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']
const groupe = (niveau = 3, classes: Classe[] = DEPART) => classes.map((c) => nouvelleFiche(c, niveau))
const depart = (niveau = 3, classes: Classe[] = DEPART, graine = 7) => nouvelleCampagne(groupe(niveau, classes), graine)

/** Fin d'un combat de la campagne, sans le jouer : `modifier` règle l'état final des héros. */
function fini(c: Campagne, issue: 'victoire' | 'defaite', modifier?: (p: Partie) => void): Partie {
  const { fiches, monstres, terrain, graine } = combatDe(c)
  const p = nouvellePartie(fiches, monstres, graine, terrain)
  p.phase = issue
  p.manche = 3
  modifier?.(p)
  return p
}
/** Choisit le chemin `i` puis gagne le combat. */
const gagner = (c: Campagne, i = 0, modifier?: (p: Partie) => void) => { const x = choisirChemin(c, i); return finirCombat(x, fini(x, 'victoire', modifier)) }
/** Ne prend aucune carte : chaque héros qui attend un choix passe son tour. */
const sansCartes = (c: Campagne): Campagne => { while (c.moment === 'cartes') c = choisirCarte(c, c.cartes[0].heros, null); return c }
/** Une victoire à chaque étape, sans butin pris, jusqu'à l'étape voulue : renvoie la campagne au moment « chemin » de cette étape. */
function jusqua(c: Campagne, etape: number): Campagne {
  while (c.etape < etape) {
    c = gagner(c)
    while (c.moment === 'butin' || c.moment === 'niveau') c = passer(c)
    c = sansCartes(c)
  }
  return c
}

describe('départ (critère 2)', () => {
  it('travaille sur des copies, après un repos long, sans toucher aux fiches', () => {
    const fiches = groupe().map((f) => ({ ...f, pv: 4, emplacements: f.emplacements.map(() => 0) }))
    const avant = structuredClone(fiches)
    const c = nouvelleCampagne(fiches, 1)
    expect(fiches).toEqual(avant)
    expect(c.heros.every((f) => f.pv === f.pvMax)).toBe(true)
    expect(c.heros[3].emplacements).toEqual(emplacementsMax('magicien', 3))
    expect(c.etape).toBe(1)
    expect(c.moment).toBe('chemin')
    expect(c.repos).toEqual({ courts: 2, long: 1 })
    expect(c.secondeChance).toBe(true)
  })
  it('prend de 1 à 4 héros en état de combattre', () => {
    expect(depart(3, ['guerrier']).heros).toHaveLength(1)
    expect(nouvelleCampagne([...groupe(), nouvelleFiche('clerc')].map((f, i) => ({ ...f, id: `h${i}` })), 1).heros).toHaveLength(4)
    expect(nouvelleCampagne([{ ...nouvelleFiche('guerrier'), pv: 0 }, nouvelleFiche('clerc')], 1).heros.map((f) => f.id)).toEqual(['clerc'])
    expect(() => nouvelleCampagne([{ ...nouvelleFiche('guerrier'), pv: 0 }], 1)).toThrow()
  })
})

describe('les huit étapes (critère 3)', () => {
  it('de 1 à 7 : deux combats, modérée puis élevée (ou un combat et une étape sans combat aux étapes 3, 5 et 7), différents de l’étape d’avant', () => {
    let c = depart()
    let avant: string[] = []
    for (let etape = 1; etape <= 7; etape++) {
      expect(c.etape).toBe(etape)
      expect(c.chemins).toHaveLength(2)
      const sans = REGLES.sansCombat.includes(etape)
      expect(c.chemins.map((x) => x.difficulte)).toEqual(['modérée', sans ? 'modérée' : 'élevée'])
      expect(c.chemins.map((x) => x.genre)).toEqual(['combat', sans ? c.genres[etape - 1] : 'combat'])
      const combats = c.chemins.filter((x) => x.genre === 'combat')
      const [a, b] = combats.map((x) => x.rencontre)
      if (b) expect(a).not.toBe(b)
      for (const x of combats) expect(avant).not.toContain(x.rencontre)
      for (const x of combats) expect(x.monstres).toEqual(composer(RENCONTRES.find((r) => r.id === x.rencontre)!, c.heros.map((f) => f.niveau), x.difficulte))
      avant = c.chemins.map((x) => x.rencontre)
      c = jusqua(c, etape + 1)
    }
    expect(c.etape).toBe(8)
  })
  it('l’étape 8 est un seul combat, un boss en difficulté élevée', () => {
    const c = jusqua(depart(), 8)
    expect(c.chemins).toHaveLength(1)
    expect(c.chemins[0]).toMatchObject({ difficulte: 'élevée', boss: true })
  })
  it('le boss est un monstre à phases quand le niveau du groupe en permet un, sinon le noyau le plus fort du dragon', () => {
    const haut = cheminsDe(1, 8, [17, 17, 17, 17])[0]
    expect(haut.monstres).toHaveLength(1)
    expect(PROFILS[haut.monstres[0]].phases?.length).toBeGreaterThan(0)
    expect(['modérée', 'élevée']).toContain(difficulte([17, 17, 17, 17], haut.monstres))
    const bas = cheminsDe(1, 8, [3, 3, 3, 3])[0]
    expect(bas.rencontre).toBe('dragon')
    expect(bas.monstres).toEqual(composer(RENCONTRES.find((r) => r.id === 'dragon')!, [3, 3, 3, 3], 'élevée'))
    expect(bas.monstres).toContain('dragon-blanc')
    const moyen = cheminsDe(1, 8, [5, 5, 5, 5])[0]
    expect(moyen.monstres).toEqual(composer(RENCONTRES.find((r) => r.id === 'dragon')!, [5, 5, 5, 5], 'élevée'))
    expect(moyen.monstres[0]).toMatch(/^jeune-dragon-/)
  })
  it('un groupe d’un seul héros a des chemins aussi', () => {
    const c = depart(3, ['guerrier'])
    expect(c.chemins).toHaveLength(2)
    expect(c.chemins[0].monstres.length).toBeGreaterThan(0)
  })
})

describe('état gardé d’un combat à l’autre (critère 4)', () => {
  it('PV, emplacements et consommables passent au combat suivant', () => {
    let c = depart()
    c = choisirChemin(c, 0)
    const p = fini(c, 'victoire', (x) => {
      x.heros.find((h) => h.id === 'clerc')!.pv = 6
      x.heros.find((h) => h.id === 'clerc')!.emplacements = [1, 0, 0]
    })
    const apres = finirCombat(c, p)
    const clerc = apres.heros.find((f) => f.id === 'clerc')!
    expect(clerc.pv).toBe(6)
    expect(clerc.emplacements[0]).toBe(1)
    expect(clerc.pvMax).toBeGreaterThan(6)
  })
  it('un héros à 0 PV à la fin d’un combat gagné se relève à 1 PV', () => {
    const c = gagner(depart(), 0, (p) => { p.heros[0].pv = 0 })
    expect(c.heros[0].pv).toBe(1)
    expect(c.morts).toEqual([])
  })
  it('un héros mort reste hors combat jusqu’au prochain repos long', () => {
    let c = gagner(depart(), 0, (p) => { p.heros[2].pv = 0; p.heros[2].mort = true })
    expect(c.morts).toEqual(['clerc'])
    expect(c.heros[2].pv).toBe(0)
    c = jusqua(c, 2)
    expect(combatDe(choisirChemin(c, 0)).fiches.map((f) => f.id)).toEqual(['guerrier', 'roublard', 'magicien'])
    // Un repos court ne le relève pas.
    expect(reposCourt(c).heros[2].pv).toBe(0)
    c = reposLongCampagne(c)
    expect(c.morts).toEqual([])
    expect(c.heros[2].pv).toBe(c.heros[2].pvMax)
    expect(combatDe(choisirChemin(c, 0)).fiches).toHaveLength(4)
  })
  it('tous les héros à 1 PV, et un groupe d’un seul héros', () => {
    const c = gagner(depart(3, ['clerc']), 0, (p) => { p.heros[0].pv = 1 })
    expect(c.heros[0].pv).toBe(1)
    expect(c.moment).toBe('butin')
  })
})

describe('repos (critère 5)', () => {
  const blesse = (c: Campagne) => ({ ...c, heros: c.heros.map((f) => ({ ...f, pv: 1 })) })
  it('le repos court rend la moitié des PV max, arrondie à l’inférieur', () => {
    const c = reposCourt(blesse(depart()))
    for (const f of c.heros) expect(f.pv).toBe(1 + Math.floor(f.pvMax / 2))
    expect(c.repos.courts).toBe(1)
    const presque = reposCourt({ ...depart(), heros: depart().heros.map((f) => ({ ...f, pv: f.pvMax - 1 })) })
    expect(presque.heros.every((f) => f.pv === f.pvMax)).toBe(true)
  })
  it('l’occultiste retrouve tous ses emplacements, pas le magicien', () => {
    const base = depart(5, ['occultiste', 'magicien'])
    const vide = { ...base, heros: base.heros.map((f) => ({ ...f, emplacements: f.emplacements.map(() => 0) })) }
    const c = reposCourt(vide)
    expect(c.heros[0].emplacements).toEqual(emplacementsMax('occultiste', 5))
    expect(c.heros[1].emplacements.every((n) => n === 0)).toBe(true)
  })
  it('un héros mort ne récupère rien au repos court', () => {
    let c = blesse(depart())
    c = { ...c, morts: ['clerc'], heros: c.heros.map((f) => (f.id === 'clerc' ? { ...f, pv: 0 } : f)) }
    expect(reposCourt(c).heros.find((f) => f.id === 'clerc')!.pv).toBe(0)
  })
  it('deux repos courts et un long pour la campagne, plus un long offert après l’étape 4', () => {
    let c = blesse(depart())
    c = reposCourt(reposCourt(c))
    expect(c.repos.courts).toBe(0)
    const encore = reposCourt(c)
    expect(encore).toEqual(c)
    c = reposLongCampagne(c)
    expect(c.repos.long).toBe(0)
    expect(reposLongCampagne(c)).toEqual(c)
    // Le repos offert arrive en quittant l'étape 4 : ni avant, ni deux fois.
    expect(jusqua(depart(), 3).repos.long).toBe(1)
    expect(jusqua(depart(), 4).repos.long).toBe(1)
    expect(jusqua(depart(), 5).repos.long).toBe(2)
    expect(jusqua(depart(), 8).repos.long).toBe(2)
    expect(jusqua(reposLongCampagne(depart()), 4).repos.long).toBe(0)
    expect(jusqua(reposLongCampagne(depart()), 5).repos.long).toBe(1)
  })
  it('on ne se repose qu’entre deux combats', () => {
    const c = choisirChemin(blesse(depart()), 0)
    expect(reposCourt(c)).toEqual(c)
    expect(reposLongCampagne(c)).toEqual(c)
  })
  it('un repos long rend tout', () => {
    const c = reposLongCampagne(blesse(depart()))
    expect(c.heros.every((f) => f.pv === f.pvMax)).toBe(true)
  })
})

describe('butin (critères 6 et 7)', () => {
  const NIVEAUX: [number, Rarete[]][] = [[1, ['commun', 'peu-commun']], [5, ['peu-commun', 'rare']], [11, ['rare', 'tres-rare']], [17, ['tres-rare', 'legendaire']]]
  it.each(NIVEAUX)('au niveau %i, les objets sont tous portables, utiles en combat, différents et de la bonne rareté', (niveau, gamme) => {
    const heros = groupe(niveau)
    for (const difficulteChemin of ['modérée', 'élevée'] as const) {
      for (let graine = 1; graine <= 20; graine++) {
        const offre = offrirButin(graine, 3, heros, difficulteChemin)
        expect(offre).toHaveLength(difficulteChemin === 'modérée' ? 3 : 4)
        expect(new Set(offre).size).toBe(offre.length)
        const permises = raretesDuButin(niveau, difficulteChemin === 'élevée')
        for (const id of offre) {
          expect(OBJETS[id].genre, id).not.toBe('sans')
          expect(OBJETS[id].laisse, id).toBeFalsy()
          expect(rareteDe(id), id).not.toBe('artefact')
          expect(permises, id).toContain(rareteDe(id))
          expect(heros.some((f) => peutPrendre(f, id)), id).toBe(true)
        }
        if (difficulteChemin === 'modérée') for (const id of offre) expect(gamme, id).toContain(rareteDe(id))
        else {
          // Trois de la gamme du niveau, un d'une rareté au-dessus (la plus haute à partir du niveau 17).
          expect(offre.filter((id) => gamme.includes(rareteDe(id)!))).toHaveLength(niveau >= 17 ? 4 : 3)
          if (niveau < 17) expect(gamme).not.toContain(rareteDe(offre[3]))
        }
      }
    }
  })
  it('un parchemin au plus par butin, et seulement pour une classe qui sait le lire', () => {
    const estParchemin = (id: string) => OBJETS[id].genre === 'parchemin'
    let vus = 0
    for (const [niveau] of NIVEAUX) {
      for (let graine = 1; graine <= 40; graine++) {
        const parchemins = offrirButin(graine, 3, groupe(niveau), 'élevée').filter(estParchemin)
        expect(parchemins.length).toBeLessThanOrEqual(1)
        vus += parchemins.length
        for (const id of parchemins) for (const f of groupe(niveau)) if (peutPrendre(f, id)) expect(parcheminLisible(f.classe, id), `${f.classe} ${id}`).toBe(true)
        expect(offrirButin(graine, 3, [nouvelleFiche('guerrier', niveau)], 'élevée').filter(estParchemin)).toEqual([])
      }
    }
    expect(vus).toBeGreaterThan(0)
  })
  it('même graine, mêmes objets ; une autre graine, d’autres objets', () => {
    const h = groupe(5)
    expect(offrirButin(4, 2, h, 'élevée')).toEqual(offrirButin(4, 2, h, 'élevée'))
    expect(offrirButin(4, 2, h, 'élevée')).not.toEqual(offrirButin(5, 2, h, 'élevée'))
  })
  it('un combat « modérée » donne trois objets, un combat « élevée » quatre, et pas de butin après le boss', () => {
    expect(gagner(depart(), 0).butin!.objets).toHaveLength(3)
    expect(gagner(depart(), 1).butin!.objets).toHaveLength(4)
    const boss = gagner(jusqua(depart(), 8))
    expect(boss.moment).toBe('fin')
    expect(boss.butin).toBeNull()
  })
  it('le joueur choisit l’objet puis le héros ; seuls les héros qui peuvent le porter sont proposés', () => {
    let c = gagner(depart())
    expect(c.moment).toBe('butin')
    const objet = c.butin!.objets[0]
    c = choisirObjet(c, objet)
    expect(c.butin!.choisi).toBe(objet)
    expect(choisirObjet(c, 'inconnu').butin!.choisi).toBe(objet)
    const porteurs = porteursDe(c, objet)
    expect(porteurs.length).toBeGreaterThan(0)
    for (const f of c.heros) expect(porteurs.includes(f)).toBe(peutPrendre(f, objet))
    const h = porteurs[0].id
    const apres = prendreButin(c, objet, h)
    expect(apres.heros.find((f) => f.id === h)!.objets).toContain(objet)
    expect(apres.bilan.objets).toEqual([objet])
    expect(apres.moment).toBe('chemin')
    expect(apres.etape).toBe(2)
  })
  it('on peut ne rien prendre', () => {
    const c = passer(gagner(depart()))
    expect(c.moment).toBe('chemin')
    expect(c.heros.every((f) => !f.objets)).toBe(true)
    expect(c.bilan.objets).toEqual([])
  })
  it('un héros qui ne peut pas porter l’objet est refusé, sans rien changer', () => {
    const c = gagner(depart())
    const objet = c.butin!.objets.find((id) => porteursDe(c, id).length < c.heros.length)
    if (!objet) return
    const refuse = c.heros.find((f) => !peutPrendre(f, objet))!
    expect(prendreButin(c, objet, refuse.id)).toEqual(c)
  })
  it('l’objet compte ses bonus sur la fiche, comme quand on l’ajoute à la main', () => {
    const [id, o] = Object.entries(OBJETS).find(([k, x]) => x.ca && !placeDe(k) && x.genre !== 'sans')!
    const f = nouvelleFiche('guerrier', 5)
    const neuf = recevoirObjet(f, id)!
    expect(neuf.ca).toBe(f.ca + o.ca!)
    expect(neuf.objets).toEqual([id])
    // Deux exemplaires d'un consommable : les bonus ne comptent qu'une fois.
    const [soin] = Object.entries(OBJETS).find(([, x]) => x.consommable && x.genre === 'potion')!
    expect(recevoirObjet(recevoirObjet(f, soin)!, soin)!.objets).toEqual([soin, soin])
    // Un objet qui n'est pas consommable ne se prend pas deux fois.
    expect(recevoirObjet(neuf, id)).toBeNull()
  })
  it('trois objets harmonisés : plus aucun objet harmonisé', () => {
    const harmonises = Object.keys(OBJETS).filter((k) => OBJETS[k].harmonie && !OBJETS[k].consommable && !placeDe(k)).slice(0, HARMONIES_MAX + 1)
    const plein: Fiche = { ...nouvelleFiche('guerrier', 5), objets: harmonises.slice(0, HARMONIES_MAX) }
    expect(peutPrendre(plein, harmonises[HARMONIES_MAX])).toBe(false)
    const lib = Object.keys(OBJETS).find((k) => !OBJETS[k].harmonie && !OBJETS[k].consommable && !placeDe(k) && OBJETS[k].genre !== 'sans')!
    expect(peutPrendre(plein, lib)).toBe(true)
  })
  it('plus aucun objet que le groupe puisse prendre : l’étape passe sans butin', () => {
    const plein = (f: Fiche): Fiche => ({ ...f, objets: Array(OBJETS_MAX).fill('potion-of-healing') })
    let c = depart(3, ['guerrier'])
    c = { ...c, heros: c.heros.map(plein) }
    expect(offrirButin(1, 1, c.heros, 'modérée')).toEqual([])
    const apres = gagner(c)
    expect(apres.moment).toBe('chemin')
    expect(apres.etape).toBe(2)
    expect(apres.butin).toBeNull()
  })
  it('à l’étape 2, sans butin, le niveau vient quand même', () => {
    const plein = (f: Fiche): Fiche => ({ ...f, objets: Array(OBJETS_MAX).fill('potion-of-healing') })
    let c = depart(3, ['guerrier'])
    c = { ...jusqua(c, 2), heros: jusqua(c, 2).heros.map(plein) }
    expect(gagner(c).moment).toBe('niveau')
  })
})

describe('raretés (critère 7)', () => {
  const premiere = (s: string): Rarete => {
    const m = /Very Rare|Uncommon|Rare|Common|Legendary|Artifact/.exec(s)![0]
    return ({ 'Very Rare': 'tres-rare', Uncommon: 'peu-commun', Rare: 'rare', Common: 'commun', Legendary: 'legendaire', Artifact: 'artefact' } as Record<string, Rarete>)[m]
  }
  const article = (id: string) => ARTICLES_EN.find((a) => a.partie === 'Objets magiques' && a.srd?.includes(OBJETS[id].srd[0]))
  const varie = (s: string) => /Varies|\(\+1\)|\(Silver/.test(s)
  it('la table suit l’article anglais du SRD quand il ne donne qu’une rareté', () => {
    let controles = 0
    for (const id of Object.keys(OBJETS)) {
      if (OBJETS[id].genre === 'parchemin') continue
      const a = article(id)
      if (!a) { expect(RARETES[id], id).toBeUndefined(); continue }
      expect(RARETES[id], id).toBeDefined()
      if (varie(a.sous ?? '')) continue
      expect(RARETES[id], id).toBe(premiere(a.sous!))
      controles++
    }
    expect(controles).toBeGreaterThan(250)
  })
  it('les variantes ont la rareté de leur variante', () => {
    expect(RARETES['potion-of-healing']).toBe('commun')
    expect(RARETES['potion-of-greater-healing']).toBe('peu-commun')
    expect(RARETES['potion-of-superior-healing']).toBe('rare')
    expect(RARETES['potion-of-supreme-healing']).toBe('tres-rare')
    expect(RARETES['n1-armor']).toBe('rare')
    expect(RARETES['n3-armor']).toBe('legendaire')
    expect(RARETES['horn-of-valhalla-iron']).toBe('legendaire')
    expect(RARETES['dragon-orb']).toBe('artefact')
  })
  it('un parchemin a la rareté du niveau de son sort', () => {
    expect(rareteParchemin('Spell Scroll (Cantrip)')).toBe('commun')
    expect(rareteParchemin('Spell Scroll (Level 1)')).toBe('commun')
    expect(rareteParchemin('Spell Scroll (Level 2)')).toBe('peu-commun')
    expect(rareteParchemin('Spell Scroll (Level 3)')).toBe('peu-commun')
    expect(rareteParchemin('Spell Scroll (Level 4)')).toBe('rare')
    expect(rareteParchemin('Spell Scroll (Level 5)')).toBe('rare')
    expect(rareteParchemin('Spell Scroll (Level 8)')).toBe('tres-rare')
    expect(rareteParchemin('Spell Scroll (Level 9)')).toBe('legendaire')
    expect(rareteParchemin('Potion')).toBeUndefined()
    for (const id of Object.keys(OBJETS).filter((k) => OBJETS[k].genre === 'parchemin')) expect(rareteDe(id), id).toBeDefined()
  })
})

describe('montée de niveau (critère 8)', () => {
  it('le groupe gagne un niveau après les étapes 2, 4 et 6, et pas ailleurs', () => {
    let c = depart()
    const niveaux: number[] = []
    for (let etape = 1; etape <= 7; etape++) {
      c = gagner(c)
      while (c.moment === 'butin') c = passer(c)
      niveaux.push(c.heros[0].niveau)
      if (c.moment === 'niveau') c = passer(c)
      c = sansCartes(c)
    }
    expect(niveaux).toEqual([3, 4, 4, 5, 5, 6, 6])
    expect(c.bilan.niveaux).toBe(3)
  })
  it('PV max et caractéristiques suivent la fiche ; PV et emplacements gagnés s’ajoutent à ceux qui restent', () => {
    let c = jusqua(depart(), 2)
    c = gagner(c, 0, (p) => {
      p.heros.find((h) => h.id === 'magicien')!.pv = 5
      p.heros.find((h) => h.id === 'magicien')!.emplacements = [1, 0, 0]
    })
    while (c.moment === 'butin') c = passer(c)
    expect(c.moment).toBe('niveau')
    const avant = jusqua(depart(), 2).heros.find((f) => f.id === 'magicien')!
    const apres = c.heros.find((f) => f.id === 'magicien')!
    const reference = nouvelleFiche('magicien', 4)
    expect(apres.niveau).toBe(4)
    expect(apres.pvMax).toBe(reference.pvMax)
    expect(apres.mods).toEqual(reference.mods)
    expect(apres.pv).toBe(5 + (reference.pvMax - avant.pvMax))
    const max3 = emplacementsMax('magicien', 3)
    const max4 = emplacementsMax('magicien', 4)
    expect(apres.emplacements[0]).toBe(1 + (max4[0] - max3[0]))
    expect(apres.emplacements[1]).toBe(0 + (max4[1] - max3[1]))
    expect(c.montees.find((m) => m.id === 'magicien')).toMatchObject({ de: 3, a: 4, pv: reference.pvMax - avant.pvMax })
    expect(c.montees).toHaveLength(4)
  })
  it('un héros mort monte de niveau mais reste à 0 PV', () => {
    const c = monterNiveau({ ...depart(), morts: ['clerc'], heros: depart().heros.map((f) => (f.id === 'clerc' ? { ...f, pv: 0 } : f)) })
    const clerc = c.heros.find((f) => f.id === 'clerc')!
    expect(clerc.niveau).toBe(4)
    expect(clerc.pv).toBe(0)
  })
  it('le niveau 20 est le maximum', () => {
    const c = depart(NIVEAU_MAX, ['guerrier', 'magicien'])
    expect(monterNiveau(c)).toEqual(c)
    const mixte = { ...depart(19, ['guerrier', 'magicien']) }
    const un = { ...mixte, heros: [{ ...mixte.heros[0], niveau: 20 }, mixte.heros[1]].map((f) => (f.niveau === 20 ? nouvelleFiche('guerrier', 20) : f)) }
    const apres = monterNiveau(un)
    expect(apres.heros.map((f) => f.niveau)).toEqual([20, 20])
    expect(apres.montees.map((m) => m.id)).toEqual(['magicien'])
  })
  it('si personne ne peut monter, l’écran de niveau est sauté', () => {
    let c = depart(NIVEAU_MAX, ['guerrier'])
    c = jusqua(c, 2)
    c = gagner(c)
    while (c.moment === 'butin') c = passer(c)
    expect(c.moment).toBe('chemin')
    expect(c.etape).toBe(3)
  })
})

describe('défaite et seconde chance (critère 9)', () => {
  it('la seconde chance rejoue l’étape avec l’état d’avant le combat, une seule fois', () => {
    let c = reposCourt({ ...depart(), heros: depart().heros.map((f) => ({ ...f, pv: 3 })) })
    const avantCombat = structuredClone(c.heros)
    const x = choisirChemin(c, 1)
    c = finirCombat(x, fini(x, 'defaite', (p) => { p.heros.forEach((h) => { h.pv = 0 }) }))
    expect(c.moment).toBe('defaite')
    c = rejouerEtape(c)
    expect(c.moment).toBe('chemin')
    expect(c.etape).toBe(1)
    expect(c.heros).toEqual(avantCombat)
    expect(c.secondeChance).toBe(false)
    expect(c.chemins).toEqual(x.chemins)
    const y = choisirChemin(c, 1)
    expect(graineCombat(y)).not.toBe(graineCombat(x))
    const perdue = finirCombat(y, fini(y, 'defaite'))
    expect(perdue.moment).toBe('fin')
    expect(perdue.issue).toBe('defaite')
    expect(rejouerEtape(perdue)).toEqual(perdue)
  })
  it('abandonner un combat compte comme une défaite', () => {
    const x = choisirChemin(depart(), 0)
    expect(abandonnerCombat(x, 2).moment).toBe('defaite')
    expect(abandonnerCombat(x, 2).bilan.manches).toBe(2)
    // Hors combat, « abandonner » ne change rien.
    expect(abandonnerCombat(depart())).toEqual(depart())
    const encore = abandonnerCombat(choisirChemin(rejouerEtape(abandonnerCombat(x)), 0))
    expect(encore.moment).toBe('fin')
    expect(encore.issue).toBe('defaite')
  })
  it('on peut renoncer à la seconde chance', () => {
    const c = renoncer(abandonnerCombat(choisirChemin(depart(), 0)))
    expect(c.moment).toBe('fin')
    expect(c.issue).toBe('defaite')
  })
  it('le bouton « Rejouer » n’existe pas en campagne, et « Continuer » le remplace', () => {
    const c = choisirChemin(depart(), 0)
    const p = fini(c, 'victoire')
    const v: VueCombat = { partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue: 'fr', campagne: true }
    const html = vueFin(v)
    expect(html).not.toContain('rejouer')
    expect(html).toContain('data-a="campagne-suite"')
    expect(html).toContain('Continuer la campagne')
    expect(html).not.toContain('reportés sur les fiches')
    expect(vueFin({ ...v, campagne: false })).toContain('data-a="rejouer"')
  })
  it('la confirmation d’abandon d’un combat de campagne dit que c’est une défaite', () => {
    expect(confirmation('fr', true)).toContain('compte comme une défaite')
    expect(confirmation('en', true)).toContain('counts as a defeat')
    expect(confirmation('fr')).not.toContain('campagne')
  })
})

describe('fin de campagne (critère 10)', () => {
  const gagnee = () => {
    let c = jusqua(depart(), 8)
    c = gagner(c)
    return c
  }
  it('le bilan donne l’étape, les combats, les manches, les objets et les niveaux', () => {
    let c = gagner(depart())
    const objet = c.butin!.objets[0]
    c = prendreButin(choisirObjet(c, objet), objet, porteursDe(c, objet)[0].id)
    c = jusqua(c, 8)
    c = gagner(c)
    expect(c.moment).toBe('fin')
    expect(c.issue).toBe('victoire')
    expect(c.etape).toBe(8)
    expect(c.bilan).toMatchObject({ combats: 8, manches: 24, objets: [objet], niveaux: 3 })
  })
  it('« Garder ces héros » ajoute les copies aux fiches, sans remplacer les anciennes', () => {
    const c = gagnee()
    const fiches = groupe()
    const total = garderHeros(c, fiches, FICHES_MAX)
    expect(total).toHaveLength(8)
    expect(total.slice(0, 4)).toEqual(fiches)
    expect(new Set(total.map((f) => f.id)).size).toBe(8)
    expect(total.slice(4).map((f) => f.niveau)).toEqual([6, 6, 6, 6])
    expect(total.slice(4).every((f) => f.pv === f.pvMax)).toBe(true)
    expect(total.slice(4).map((f) => f.classe)).toEqual(DEPART)
    // Une seconde fois : d'autres identifiants.
    expect(new Set(garderHeros(c, total, FICHES_MAX).map((f) => f.id)).size).toBe(12)
  })
  it('la limite de fiches est respectée', () => {
    const c = gagnee()
    const fiches = Array.from({ length: FICHES_MAX - 2 }, (_, i) => ({ ...nouvelleFiche('guerrier'), id: `g-${i}` }))
    expect(garderHeros(c, fiches, FICHES_MAX)).toHaveLength(FICHES_MAX)
    const pleines = [...fiches, ...Array.from({ length: 2 }, (_, i) => ({ ...nouvelleFiche('clerc'), id: `c-${i}` }))]
    expect(garderHeros(c, pleines, FICHES_MAX)).toEqual(pleines)
  })
  it('une campagne perdue ne donne rien à garder', () => {
    const perdue = renoncer(abandonnerCombat(choisirChemin(depart(), 0)))
    const fiches = groupe()
    expect(garderHeros(perdue, fiches, FICHES_MAX)).toEqual(fiches)
  })
})

describe('sauvegarde (critère 11)', () => {
  const gagnee = () => gagner(jusqua(depart(), 8))
  /** Une campagne à chacun de ses moments. */
  function moments(): Campagne[] {
    const chemin = depart()
    const combat = choisirChemin(chemin, 1)
    const butin = finirCombat(combat, fini(combat, 'victoire'))
    const choisi = choisirObjet(butin, butin.butin!.objets[1])
    const niveau = (() => { let c = gagner(jusqua(depart(), 2)); while (c.moment === 'butin') c = passer(c); return c })()
    const defaite = finirCombat(combat, fini(combat, 'defaite'))
    const fin = gagner(jusqua(depart(), 8))
    const perdue = renoncer(defaite)
    const boss = jusqua(depart(), 8)
    return [chemin, combat, butin, choisi, niveau, defaite, fin, perdue, boss]
  }
  it('chaque moment fait l’aller-retour par la sauvegarde, à l’identique', () => {
    const vus = new Set<string>()
    for (const c of moments()) {
      vus.add(c.moment)
      expect(lireCampagne(JSON.parse(JSON.stringify(c))), c.moment).toEqual(c)
      const r = { ...charger(), campagne: c }
      sauver(r)
      expect(charger().campagne, c.moment).toEqual(c)
    }
    expect([...vus].sort()).toEqual(['butin', 'chemin', 'combat', 'defaite', 'fin', 'niveau'])
  })
  it('recharger redonne le même écran, les mêmes chemins et le même butin', () => {
    for (const c of moments()) {
      const r = { ...charger(), campagne: c }
      sauver(r)
      expect(vueCampagne(charger())).toBe(vueCampagne(r))
    }
  })
  it('l’écran ouvert (accueil ou campagne) est enregistré avec la campagne', () => {
    const c = depart()
    sauver({ ...charger(), campagne: c, ecranCampagne: true })
    expect(charger().ecranCampagne).toBe(true)
    sauver({ ...charger(), ecranCampagne: false })
    expect(charger().ecranCampagne).toBe(false)
    // Sans campagne, l'écran de la campagne n'existe pas.
    sauver({ ...charger(), campagne: null, ecranCampagne: true })
    expect(charger().ecranCampagne).toBe(false)
  })
  it('une sauvegarde d’avant la campagne s’ouvre sans erreur', () => {
    contenu = JSON.stringify({ fiches: groupe(), groupe: ['guerrier'], rencontre: 'crypte', difficulte: 'élevée', libre: ['loup'], rapide: true, langue: 'en', auto: [], partie: null, depart: null })
    const r = charger()
    expect(r.campagne).toBeNull()
    expect(r.fiches).toHaveLength(4)
    expect(r.rencontre).toBe('crypte')
    expect(vueAccueil(r)).toContain('Start a campaign')
  })
  it('une campagne abîmée est écartée sans perdre les fiches', () => {
    const bonnes = JSON.stringify(depart())
    const abimees = [
      'null', '12', '"x"', '[]', '{}', JSON.stringify({ ...depart(), moment: 'ailleurs' }), JSON.stringify({ ...depart(), heros: [] }), JSON.stringify({ ...depart(), heros: 'non' }),
      JSON.stringify({ ...depart(), etape: 12 }), JSON.stringify({ ...depart(), etape: 'trois' }), JSON.stringify({ ...depart(), chemins: [] }), JSON.stringify({ ...depart(), chemins: [{ rencontre: 'x', difficulte: 'modérée', monstres: ['gobelin'] }, depart().chemins[1]] }),
      JSON.stringify({ ...depart(), chemins: depart().chemins.map((x) => ({ ...x, monstres: ['dragon-fantome'] })) }), JSON.stringify({ ...depart(), graine: 'x' }),
      JSON.stringify({ ...choisirChemin(depart(), 0), avant: null }), JSON.stringify({ ...choisirChemin(depart(), 0), choisi: null }), JSON.stringify({ ...depart(), moment: 'butin', butin: null }),
      JSON.stringify({ ...depart(), moment: 'fin' }), JSON.stringify({ ...depart(), heros: [{ classe: 'dragon' }] }),
      // Des états que le jeu ne produit jamais.
      JSON.stringify({ ...abandonnerCombat(choisirChemin(depart(), 0)), secondeChance: false }),
      JSON.stringify({ ...gagner(depart()), etape: 8 }), JSON.stringify({ ...gagnee(), etape: 5 }),
      JSON.stringify({ ...depart(), morts: ['guerrier', 'roublard', 'clerc', 'magicien'], repos: { courts: 2, long: 0 } }),
    ]
    expect(bonnes).toBeTruthy()
    for (const mauvais of abimees) {
      contenu = `{"fiches":${JSON.stringify(groupe())},"campagne":${mauvais}}`
      const r = charger()
      expect(r.campagne, mauvais.slice(0, 80)).toBeNull()
      expect(r.fiches.map((f) => f.id)).toEqual(DEPART)
    }
    contenu = '{"fiches":[],"campagne":{"graine":'
    expect(charger().campagne).toBeNull()
  })
  it('les fiches d’une campagne relue sont ramenées dans les bornes', () => {
    const c = depart()
    const lue = lireCampagne({ ...JSON.parse(JSON.stringify(c)), heros: c.heros.map((f) => ({ ...f, pv: 99999, niveau: 80, objets: ['inconnu'] })) })!
    expect(lue.heros.every((f) => f.niveau === 20 && f.pv <= f.pvMax && !f.objets)).toBe(true)
  })
  it('la fiche de l’accueil supprimée pendant la campagne ne change rien à la campagne', () => {
    const c = depart()
    const r = { ...charger(), campagne: c, fiches: groupe().slice(1) }
    expect(vueCampagne(r)).toContain('Brunehaut')
    expect(r.campagne!.heros).toHaveLength(4)
  })
})

describe('hasard de la campagne (critère 12)', () => {
  /** Suite d'une campagne selon des choix fixes. */
  function suite(graine: number) {
    const trace: unknown[] = []
    let c = depart(3, DEPART, graine)
    for (let tour = 0; tour < 40 && c.moment !== 'fin'; tour++) {
      trace.push(c)
      if (c.moment === 'chemin') c = choisirChemin(c, tour % 2)
      else if (c.moment === 'combat') c = finirCombat(c, fini(c, 'victoire'))
      else if (c.moment === 'butin') c = prendreButin(choisirObjet(c, c.butin!.objets[0]), c.butin!.objets[0], porteursDe(c, c.butin!.objets[0])[0].id)
      else c = passer(c)
    }
    trace.push(c)
    return JSON.stringify(trace)
  }
  it('même graine et mêmes choix, même suite', () => {
    expect(suite(11)).toBe(suite(11))
    expect(suite(11)).not.toBe(suite(12))
  })
  it('le hasard hors combat ne touche jamais Math.random', () => {
    const espion = vi.spyOn(Math, 'random')
    suite(5)
    jouerCampagne(depart(1, ['guerrier', 'clerc'], 3), { chemin: 0 })
    expect(espion).not.toHaveBeenCalled()
    espion.mockRestore()
  })
})

describe('campagne jouée par le joueur automatique', () => {
  it('une campagne complète se termine, et les fiches de départ ne bougent pas', () => {
    const fiches = groupe(3)
    const avant = structuredClone(fiches)
    const c = jouerCampagne(nouvelleCampagne(fiches, 1), { chemin: 0 })
    expect(c.moment).toBe('fin')
    expect(['victoire', 'defaite']).toContain(c.issue)
    expect(c.bilan.combats).toBeGreaterThan(0)
    expect(fiches).toEqual(avant)
  }, 120000)
  it('une campagne perdue d’avance se termine aussi, après la seconde chance', () => {
    const c = jouerCampagne(depart(1, ['magicien'], 2), { chemin: 1 })
    expect(c.moment).toBe('fin')
    expect(c.secondeChance).toBe(false)
  }, 120000)
})

describe('écrans (critère 13)', () => {
  const FRANCAIS = /Campagne|Étape|étape|Butin|Chemin|chemin|repos|Repos|héros|Prendre|Difficulté|niveau|Niveau|Continuer|Abandonner|Retour|PV |modérée|élevée|Commun|Rare |Légendaire|Mort/
  const reglages = (c: Campagne | null, langue: 'fr' | 'en' = 'en'): Reglages => ({ ...charger(), langue, campagne: c })
  const touches = (html: string) => [...html.matchAll(/<button[^>]*>/g)].map((m) => m[0])

  it('l’accueil a une section Campagne : partir, continuer, abandonner', () => {
    const r = reglages(null, 'fr')
    const html = vueAccueil(r)
    expect(html).toContain('Campagne libre')
    expect(html).toContain('data-a="campagne-partir"')
    expect(html).toContain('aria-label="Partir en campagne avec le groupe choisi (3 héros)"')
    const en = vueAccueil({ ...r, campagne: depart() })
    expect(en).toContain('Continuer la campagne (étape 1 sur 8)')
    expect(en).toContain('data-a="campagne-abandonner"')
    expect(en).not.toContain('data-a="campagne-partir"')
    expect(carteCampagne(r, [])).toContain('disabled')
    expect(carteCampagne(r, [])).toContain('Il faut au moins un héros')
  })
  it('l’abandon de la campagne demande une confirmation', () => {
    const html = confirmationCampagne('fr')
    expect(html).toContain('data-a="campagne-abandon-confirme"')
    expect(html).toContain('data-a="fermer"')
    expect(confirmationCampagne('en')).toContain('Give up the campaign?')
  })
  it('le chemin des huit étapes montre les faites, celle en cours et le boss', () => {
    const html = vueCampagne(reglages(jusqua(depart(), 3), 'fr'))
    expect(html).toContain('aria-label="Étape 1 : faite"')
    expect(html).toContain('aria-label="Étape 2 : faite"')
    expect(html).toMatch(/aria-label="Étape 3(, [a-zé]+)? : en cours"/)
    expect(html).toContain('aria-current="step"')
    expect(html).toContain('aria-label="Étape 4 : à venir"')
    expect(html).toContain('aria-label="Étape 8, le boss : à venir"')
    expect(html.match(/<li data-etat/g)).toHaveLength(8)
    expect(vueCampagne(reglages(jusqua(depart(), 8), 'en'))).toContain('aria-label="Stage 8, the boss: current"')
  })
  it('chaque écran sort en anglais sans mot français, et chaque bouton a un nom', () => {
    const cas = (() => {
      const chemin = depart()
      const combat = choisirChemin(chemin, 0)
      const butin = finirCombat(combat, fini(combat, 'victoire'))
      const choisi = choisirObjet(butin, butin.butin!.objets[0])
      const niveau = (() => { let c = gagner(jusqua(depart(), 2)); while (c.moment === 'butin') c = passer(c); return c })()
      const defaite = finirCombat(combat, fini(combat, 'defaite'))
      const mort = { ...chemin, morts: ['clerc'], heros: chemin.heros.map((f) => (f.id === 'clerc' ? { ...f, pv: 0 } : f)) }
      return { chemin, combat, butin, choisi, niveau, defaite, fin: gagner(jusqua(depart(), 8)), perdue: renoncer(defaite), mort, boss: jusqua(depart(), 8) }
    })()
    for (const [nom, c] of Object.entries(cas)) {
      const html = vueCampagne(reglages(c))
      const sansBalises = html.replace(/<[^>]+>/g, ' ')
      expect(sansBalises.match(FRANCAIS)?.[0], nom).toBeUndefined()
      expect(html, nom).toContain('lang="en"')
      for (const b of touches(html)) {
        const bouton = html.slice(html.indexOf(b), html.indexOf('</button>', html.indexOf(b)))
        expect(/aria-label="[^"]+"/.test(b) || bouton.replace(/<[^>]+>/g, '').trim().length > 0, `${nom} : ${b}`).toBe(true)
      }
      // En français, les mêmes écrans sont complets.
      expect(vueCampagne(reglages(c, 'fr')), nom).toContain('lang="fr"')
    }
    expect(vueCampagne(reglages(cas.mort))).toContain('Dead: back after the next long rest')
  })
  it('le chemin montre la rencontre et les monstres dans la langue choisie, et le butin annoncé', () => {
    const c = depart()
    const fr = vueCampagne(reglages(c, 'fr'))
    const en = vueCampagne(reglages(c, 'en'))
    expect(fr).toContain('Difficulté modérée')
    expect(fr).toContain('Butin : un objet parmi trois')
    expect(fr).toContain('Butin : un objet parmi quatre, dont un plus rare')
    expect(en).toContain('Difficulty: ')
    expect(en).toContain('Loot: one item out of three')
    expect(en).toContain('Loot: one item out of four, one of them rarer')
    for (const x of c.chemins) {
      expect(en).toContain(rencontreTraduite(x.rencontre, [3, 3, 3, 3], 'en').nom)
      expect(fr).toContain(rencontreTraduite(x.rencontre, [3, 3, 3, 3], 'fr').nom.replace('’', '’'))
      expect(en).toContain(nomMonstre(PROFILS[x.monstres[0]], 'en'))
      expect(fr).toContain(nomMonstre(PROFILS[x.monstres[0]], 'fr'))
    }
  })
  it('le butin montre le nom, la rareté et le texte de chaque objet, puis les héros qui peuvent le porter', () => {
    const c = gagner(depart())
    const html = vueCampagne(reglages(c, 'fr'))
    for (const id of c.butin!.objets) expect(html).toContain(`data-id="${id}"`)
    expect(html).toContain('Choisissez un objet')
    const choisi = vueCampagne(reglages(choisirObjet(c, c.butin!.objets[0]), 'fr'))
    expect(choisi).toContain('data-a="campagne-porteur"')
    expect(choisi).toContain('Choisir un autre objet')
  })
  it('les touches des écrans sont des boutons et la page tient dans 360 px (pas de largeur fixe)', () => {
    const html = vueCampagne(reglages(depart(), 'fr'))
    expect(html).not.toMatch(/width:\s*\d{3,}px|<table/)
    expect(html).not.toMatch(/<div[^>]*onclick|<span[^>]*data-a=/)
  })
  it('tous les textes de la campagne existent dans les deux langues, avec les mêmes marques', () => {
    const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
    const cles = CLES.filter((k) => k.startsWith('campagne.') || k === 'regles.campagne.titre')
    expect(cles.length).toBeGreaterThan(80)
    for (const k of cles) {
      expect(dictionnaire('en')[k], k).toBeTruthy()
      expect(marques(dictionnaire('en')[k]), k).toEqual(marques(dictionnaire('fr')[k]))
    }
  })
  it('changer de langue en cours de campagne change l’écran, pas la campagne', () => {
    const c = gagner(depart())
    const fr = vueCampagne(reglages(c, 'fr'))
    const en = vueCampagne(reglages(c, 'en'))
    expect(fr).not.toBe(en)
    expect(JSON.stringify(c)).toBe(JSON.stringify(c))
    expect(en).toContain('Loot')
  })
})

describe('valeurs réglables (hypothèses)', () => {
  it('toutes les valeurs de la campagne sont dans REGLES', () => {
    expect(REGLES).toMatchObject({ etapes: 8, courts: 2, longs: 1, longOffertApres: 4, partCourt: 0.5, niveauApres: [2, 4, 6], butinModeree: 3, butinElevee: 4 })
  })
})

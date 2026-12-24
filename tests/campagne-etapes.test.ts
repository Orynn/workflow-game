import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  acheter, type Campagne, choisirAchat, choisirCarte, choisirChemin, combatDe, continuerEvenement, finirCombat, garderHeros, genresDe, type Genre, jetDuDestin, jouerEvenement, lireCampagne, nouvelleCampagne, passer,
  prixDe, quitterBoutique, REGLES, sanctuaire,
} from '../src/moteur/campagne'
import { jouerCampagne } from '../src/moteur/campagne-auto'
import { AVANCE_MAX, CARTES, cartesProposees, comboDe, paquetDe } from '../src/moteur/cartes'
import { CLASSES } from '../src/moteur/classes'
import { agir, emplacementUtilise, nouvellePartie } from '../src/moteur/combat'
import { EVENEMENTS } from '../src/moteur/evenements'
import { normaliser, nouvelleFiche } from '../src/moteur/fiches'
import { OBJETS } from '../src/moteur/objets'
import type { Classe } from '../src/moteur/types'
import { vueCampagne } from '../src/ui/campagne'
import { charger, sauver } from '../src/ui/stockage'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const DEPART: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']
const depart = (niveau = 3, graine = 7) => nouvelleCampagne(DEPART.map((c) => nouvelleFiche(c, niveau)), graine)

/** Gagne le combat du chemin `i` sans le jouer. */
function gagner(c: Campagne, i = 0): Campagne {
  const x = choisirChemin(c, i)
  const { fiches, monstres, terrain, graine } = combatDe(x)
  const p = nouvellePartie(fiches, monstres, graine, terrain)
  p.phase = 'victoire'
  return finirCombat(x, p)
}
/** Passe butin, niveau et cartes. */
function suivre(c: Campagne): Campagne {
  while (c.moment === 'butin' || c.moment === 'niveau') c = passer(c)
  while (c.moment === 'cartes') c = choisirCarte(c, c.cartes[0].heros, null)
  return c
}
function jusqua(c: Campagne, etape: number): Campagne {
  while (c.etape < etape) c = suivre(gagner(c))
  return c
}
/** Une campagne dont l'étape 3 est du genre voulu, arrivée sur cette étape sans combat. */
function a(genre: Genre, niveau = 3, modifier: (c: Campagne) => Campagne = (c) => c): Campagne {
  for (let graine = 1; ; graine++) if (genresDe(graine)[2] === genre) return choisirChemin(modifier(jusqua(depart(niveau, graine), 3)), 1)
}
const relire = (c: Campagne) => lireCampagne(JSON.parse(JSON.stringify(c)))

describe('or', () => {
  it('chaque combat gagné en rapporte selon sa difficulté et le niveau du groupe, sauf le dernier', () => {
    expect(gagner(depart(3)).or).toBe(REGLES.or.modérée * 3)
    expect(gagner(depart(3), 1).or).toBe(REGLES.or.élevée * 3)
    const boss = jusqua(depart(3), 8)
    const fin = gagner(boss)
    expect(fin.moment).toBe('fin')
    expect(fin.or).toBe(boss.or)
    expect(fin.bilan.orGagne).toBe(boss.or)
  })
})

describe('cartes gagnées', () => {
  it.each(CLASSES)('%s : trois cartes différentes de sa classe, hors de son paquet et jamais combinées', (classe) => {
    for (const niveau of [1, 5, 11, 20]) {
      const f = nouvelleFiche(classe, niveau)
      const paquet = new Set(paquetDe(f).map((c) => c.id))
      for (let graine = 1; graine <= 10; graine++) {
        const cartes = cartesProposees(f, graine)
        expect(cartes.length).toBeLessThanOrEqual(3)
        if (niveau <= 5) expect(cartes.length, `${classe} ${niveau}`).toBeGreaterThan(0)
        expect(new Set(cartes.map((c) => c.id)).size).toBe(cartes.length)
        for (const c of cartes) {
          expect(paquet.has(c.id), c.id).toBe(false)
          expect(comboDe(c), c.id).toBeFalsy()
          expect(c.niveau, c.id).toBeLessThanOrEqual(niveau + AVANCE_MAX)
        }
        expect(cartesProposees(f, graine)).toEqual(cartes)
      }
    }
  })
  it('le choix vient après les étapes 2, 4 et 6, une ligne par héros vivant, dans n’importe quel ordre', () => {
    let c = gagner(jusqua(depart(), 2))
    while (c.moment !== 'cartes') c = passer(c)
    expect(c.cartes.map((x) => x.heros)).toEqual(DEPART)
    const { heros, propositions } = c.cartes[2]
    expect(choisirCarte(c, heros, 'frappe-inconnue')).toBe(c)
    c = choisirCarte(c, heros, propositions[1])
    expect(c.moment).toBe('cartes')
    expect(c.heros[2].cartesPlus).toEqual([propositions[1]])
    expect(c.bilan.cartes).toEqual([propositions[1]])
    expect(relire(c)).toEqual(c)
    c = suivre(c)
    expect(c.moment).toBe('chemin')
    expect(c.etape).toBe(3)
    expect(c.heros[0].cartesPlus).toBeUndefined()
  })
  it('un héros mort ne choisit pas', () => {
    let c = { ...gagner(jusqua(depart(), 2)), morts: ['clerc'] }
    while (c.moment !== 'cartes') c = passer(c) as typeof c
    expect(c.cartes.map((x) => x.heros)).toEqual(['guerrier', 'roublard', 'magicien'])
  })
  it('elle est en main au début du combat, en plus de la pioche, en une seule copie', () => {
    for (const classe of ['guerrier', 'magicien'] as const) {
      const f = nouvelleFiche(classe, 3)
      const [carte] = cartesProposees(f, 4)
      const sans = nouvellePartie([f], ['gobelin'], 5).heros[0]
      const h = nouvellePartie([{ ...f, cartesPlus: [carte.id] }], ['gobelin'], 5).heros[0]
      expect(h.main[0].carte).toBe(carte.id)
      expect(h.main).toHaveLength(sans.main.length + 1)
      expect([...h.main, ...h.pioche].filter((c) => c.carte === carte.id)).toHaveLength(1)
      expect(h.pioche).toHaveLength(sans.pioche.length)
    }
  })
  it('un sort gagné se lance une fois par combat sans emplacement, puis en dépense un', () => {
    const f = { ...nouvelleFiche('magicien', 3), sorts: [] as string[], cartesPlus: ['projectile'] }
    let p = nouvellePartie([f], ['ogre'], 5)
    const avant = [...p.heros[0].emplacements]
    expect(emplacementUtilise(p.heros[0], CARTES.projectile)).toBe(-1)
    p = agir(p, { type: 'carte', heros: 'magicien', uid: p.heros[0].main[0].uid, cible: 'm0', effort: [] })
    expect(p.heros[0].emplacements).toEqual(avant)
    expect(p.heros[0].offertes).toEqual([])
    expect(emplacementUtilise(p.heros[0], CARTES.projectile)).toBe(0)
  })
  it('elle n’est pas en double quand elle devient une carte normale du paquet', () => {
    const f = nouvelleFiche('guerrier', 1)
    const plus = cartesProposees(f, 1)[0]
    const haut = { ...nouvelleFiche('guerrier', plus.niveau), cartesPlus: [plus.id] }
    expect(paquetDe(haut).filter((c) => c.id === plus.id)).toHaveLength(1)
    expect(nouvellePartie([haut], ['ogre'], 3).heros[0].main).toHaveLength(nouvellePartie([{ ...haut, cartesPlus: undefined }], ['ogre'], 3).heros[0].main.length)
  })
  it('la fiche relue garde les cartes connues, sans doublon', () => {
    expect(normaliser({ ...nouvelleFiche('guerrier'), cartesPlus: ['projectile', 'projectile', 'inconnue', 'constructor'] }).cartesPlus).toEqual(['projectile'])
    expect(normaliser({ ...nouvelleFiche('guerrier'), cartesPlus: 'abc' as unknown as string[] }).cartesPlus).toBeUndefined()
  })
  it('« Garder ces héros » les retire', () => {
    const c = gagner(jusqua(depart(), 8))
    const avec = { ...c, heros: c.heros.map((f) => ({ ...f, cartesPlus: ['projectile'] })) }
    const fiches = garderHeros(avec, [], 24)
    expect(fiches).toHaveLength(4)
    for (const f of fiches) expect(f).not.toHaveProperty('cartesPlus')
  })
})

describe('chemin', () => {
  it('trois genres différents aux étapes 3, 5 et 7, selon la graine', () => {
    const ordres = new Set<string>()
    for (let graine = 1; graine <= 60; graine++) {
      const g = genresDe(graine)
      expect(g).toEqual(genresDe(graine))
      expect([g[2], g[4], g[6]].sort()).toEqual(['evenement', 'marchand', 'sanctuaire'])
      expect([g[0], g[1], g[3], g[5], g[7]].every((x) => x === 'combat')).toBe(true)
      ordres.add(g.join())
    }
    expect(ordres.size).toBe(6)
  })
  it('après une étape sans combat, les deux combats suivants sont « élevée » ; après un combat, non', () => {
    expect(quitterBoutique(a('marchand')).chemins.map((x) => x.difficulte)).toEqual(['élevée', 'élevée'])
    expect(jusqua(depart(), 4).chemins.map((x) => x.difficulte)).toEqual(['modérée', 'élevée'])
  })
})

describe('marchand', () => {
  const riche = (or: number) => a('marchand', 3, (c) => ({ ...c, or }))
  it('vend quatre objets utiles ; l’achat baisse l’or, retire l’objet et le donne au héros', () => {
    const c = riche(9999)
    expect(c.boutique!.objets).toHaveLength(4)
    for (const id of c.boutique!.objets) { expect(OBJETS[id].genre).not.toBe('sans'); expect(OBJETS[id].laisse).toBeFalsy() }
    const objet = c.boutique!.objets.find((o) => acheter(c, o, 'clerc') !== c)!
    const d = acheter(choisirAchat(c, objet), objet, 'clerc')
    expect(d.or).toBe(9999 - prixDe(c, objet))
    expect(d.boutique).toEqual({ objets: c.boutique!.objets.filter((o) => o !== objet), choisi: null })
    expect(d.heros[2].objets).toContain(objet)
    expect(d.bilan.orDepense).toBe(prixDe(c, objet))
    expect(acheter(d, objet, 'clerc')).toBe(d)
    expect(relire(d)).toEqual(d)
  })
  it('accepte l’or exact, refuse une pièce de moins', () => {
    const c = riche(9999)
    const objet = c.boutique!.objets.find((o) => acheter(c, o, 'clerc') !== c)!
    expect(acheter({ ...c, or: prixDe(c, objet) }, objet, 'clerc').or).toBe(0)
    const pauvre = { ...c, or: prixDe(c, objet) - 1 }
    expect(acheter(pauvre, objet, 'clerc')).toBe(pauvre)
    expect(choisirAchat(pauvre, objet)).toBe(pauvre)
  })
  it('se quitte sans rien acheter, même vidé', () => {
    const c = quitterBoutique({ ...riche(0), boutique: { objets: [], choisi: null } })
    expect([c.etape, c.moment, c.bilan.sansCombat]).toEqual([4, 'chemin', 1])
  })
})

describe('sanctuaire', () => {
  const blesses = (morts: string[]) => a('sanctuaire', 3, (c) => ({ ...c, morts, heros: c.heros.map((f) => ({ ...f, pv: morts.includes(f.id) ? 0 : 1 })) }))
  it('se recueillir soigne la moitié des PV max sans compter dans les repos', () => {
    const c = blesses(['clerc'])
    const d = sanctuaire(c, 'repos')
    expect(d.repos).toEqual(c.repos)
    expect(d.heros[0].pv).toBe(1 + Math.floor(c.heros[0].pvMax / 2))
    expect(d.heros[2].pv).toBe(0)
    expect(d.etape).toBe(4)
  })
  it('prier ramène un mort à la moitié de ses PV max, et lui seul', () => {
    const c = blesses(['clerc'])
    const d = sanctuaire(c, 'clerc')
    expect(d.morts).toEqual([])
    expect(d.heros[2].pv).toBe(Math.floor(c.heros[2].pvMax / 2))
    expect(d.heros[0].pv).toBe(1)
    expect(sanctuaire(c, 'guerrier')).toBe(c)
  })
})

describe('événement', () => {
  /** L'événement voulu, avec un héros au modificateur réglé pour réussir ou rater à coup sûr. */
  const sur = (id: string, mod: number, or = 500): Campagne => {
    const c = a('evenement', 3, (x) => ({ ...x, or, heros: x.heros.map((f) => ({ ...f, mods: { for: mod, dex: mod, con: mod, int: mod, sag: mod, cha: mod } })) }))
    return { ...c, evenement: { ...c.evenement!, id } }
  }
  it('le jet est enregistré, comparé au DD, et ne se retente pas', () => {
    const c = a('evenement')
    const d = jouerEvenement(c, 0, 'guerrier')
    const { carac, dd } = EVENEMENTS.find((e) => e.id === c.evenement!.id)!.choix[0]
    expect(d.evenement!.jet).toBe(jetDuDestin(c, 0))
    expect(d.evenement!.total).toBe(d.evenement!.jet! + c.heros[0].mods[carac])
    expect(d.evenement!.resultat!.reussi).toBe(d.evenement!.total! >= REGLES.dd[dd])
    expect(jouerEvenement(relire(d)!, 1, 'clerc').evenement).toEqual(d.evenement)
    expect(continuerEvenement(c)).toBe(c)
  })
  it.each(EVENEMENTS.flatMap((e) => e.choix.map((x, i) => [e.id, i, x] as const)))('%s, choix %i : le gain et la perte annoncés', (id, i, x) => {
    const gagne = jouerEvenement(sur(id, 30), i, 'magicien')
    expect(gagne.evenement!.resultat).toMatchObject({ reussi: true, effet: x.gain })
    const suite = continuerEvenement(gagne)
    if (x.gain === 'or') expect(gagne.or).toBeGreaterThan(500)
    expect(suite.moment).toBe({ or: 'chemin', objet: 'butin', carte: 'cartes' }[x.gain])
    if (x.gain === 'carte') expect(suite.cartes.map((y) => y.heros)).toEqual(['magicien'])
    expect(suivre(suite).etape).toBe(4)
    const perd = jouerEvenement(sur(id, -30), i, 'magicien')
    expect(perd.evenement!.resultat).toMatchObject({ reussi: false, effet: x.perte })
    if (x.perte === 'or') expect(perd.or).toBeLessThan(500)
    else expect(perd.heros[3].pv).toBeLessThan(perd.heros[3].pvMax)
  })
  it('jamais sous 1 PV ni sous 0 pièce', () => {
    const c = sur('pont', -30, 3)
    const faible = { ...c, heros: c.heros.map((f) => ({ ...f, pv: 1 })) }
    expect(jouerEvenement(faible, 0, 'clerc').heros[2].pv).toBe(1)
    expect(jouerEvenement(faible, 1, 'clerc').or).toBe(0)
  })
  it('un héros mort ne tente rien', () => {
    const c = { ...a('evenement'), morts: ['clerc'] }
    expect(jouerEvenement(c, 0, 'clerc')).toBe(c)
  })
})

describe('sauvegarde', () => {
  it('chaque nouveau moment revient à l’identique, avec le même écran', () => {
    let cartes = gagner(jusqua(depart(), 2))
    while (cartes.moment !== 'cartes') cartes = passer(cartes)
    const e = a('evenement')
    for (const c of [cartes, a('marchand'), a('sanctuaire'), e, jouerEvenement(e, 1, 'clerc')]) {
      expect(relire(c)).toEqual(c)
      const r = { ...charger(), campagne: c, ecranCampagne: true }
      sauver(r)
      expect(vueCampagne(charger())).toBe(vueCampagne(r))
    }
  })
  it('une campagne d’avant les étapes sans combat s’ouvre avec 0 pièce d’or et des combats partout', () => {
    const x = JSON.parse(JSON.stringify(jusqua(depart(), 2)))
    for (const k of ['or', 'genres', 'cartes', 'boutique', 'evenement', 'evenements']) delete x[k]
    for (const k of ['orGagne', 'orDepense', 'cartes', 'sansCombat']) delete x.bilan[k]
    for (const y of x.chemins) delete y.genre
    const c = lireCampagne(x)!
    expect(c.or).toBe(0)
    expect(new Set(c.genres)).toEqual(new Set(['combat']))
    expect(jusqua(c, 8).etape).toBe(8)
  })
  it('des valeurs abîmées sont ramenées dans les bornes ou écartées', () => {
    const c = a('marchand')
    expect(relire({ ...c, or: -5 })!.or).toBe(0)
    expect(relire({ ...c, genres: ['zzz'] as unknown as Genre[] })!.genres.every((g) => g === 'combat')).toBe(true)
    expect(relire({ ...c, boutique: { objets: ['inconnu'], choisi: 'inconnu' } })!.boutique).toEqual({ objets: [], choisi: null })
    expect(relire({ ...c, moment: 'sanctuaire' })).toBeNull()
    expect(relire({ ...a('evenement'), evenement: null })).toBeNull()
  })
})

describe('parcours entiers', () => {
  it('le joueur automatique finit la campagne ; même graine, même suite', () => {
    for (const graine of [1, 2, 3]) {
      const c = jouerCampagne(depart(3, graine), { chemin: 0 })
      expect(c.moment).toBe('fin')
      expect(c.or).toBeGreaterThanOrEqual(0)
      expect(jouerCampagne(depart(3, graine), { chemin: 0 })).toEqual(c)
    }
  })
  it('aucun événement deux fois, et des écrans anglais sans texte français', () => {
    const c = a('evenement')
    expect(c.evenements).toEqual([c.evenement!.id])
    for (const x of [a('marchand'), a('sanctuaire'), c, jouerEvenement(c, 0, 'clerc')]) {
      const html = vueCampagne({ ...charger(), campagne: x, langue: 'en' }).replace(/<[^>]+>/g, ' ').replace('Français', '')
      expect(html).not.toMatch(/[éèàùêç]|\b(le|la|les|des|une|vous|votre|pièces|héros)\b/i)
    }
  })
})

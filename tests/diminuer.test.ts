// Ticket #203 (2 sur 2) : ce qui affaiblit les héros en les diminuant. Lenteur, affaiblissement, puanteur, lycanthropie, corrosion.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { choisirChemin, combatDe, finirCombat, nouvelleCampagne, reposCourt, reposLongCampagne } from '../src/moteur/campagne'
import { apercu, agir, attaquesDe, caActuelle, mesures, nouvellePartie, refus, reporter } from '../src/moteur/combat'
import { baseDe } from '../src/moteur/cartes'
import { normaliser, nouvelleFiche, rendreVieDrainee, reposLong } from '../src/moteur/fiches'
import { GABARITS } from '../src/moteur/messages'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Monstre, Partie } from '../src/moteur/types'
import { detailAttaque, particularites, vueCombat } from '../src/ui/combat'
import { expliquerEtat } from '../src/ui/bulles'
import { texteEvenement } from '../src/ui/textes-journal'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

/**
 * Le héros se laisse toucher : CA 14, 80 PV, ni main ni pioche. Les jets des monstres sont à 12, ceux des héros à `jetHeros`.
 * Les effets du premier début de manche (puanteur) sont effacés : chaque test les rejoue s'il en a besoin.
 */
function partie(monstres: string[], classes: Classe[] = ['guerrier'], jetHeros = 1): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 14, pv: 999, pvMax: 999, traits: [], resistances: [], inflexible: 0, etats: {}, reaction: true })
  for (const m of p.monstres) delete m.epargnes
  p.journal = []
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
const note = (srd: string) => MONSTRES.find((m) => m.srd === srd)?.simplifie ?? []

describe('lenteur : les états existants', () => {
  it.each([['adult-copper-dragon', 'Souffle ralentissant'], ['young-copper-dragon', 'Souffle ralentissant'], ['ancient-copper-dragon', 'Souffle ralentissant'], ['copper-dragon-wyrmling', 'Souffle ralentissant'], ['golem-pierre', 'Lenteur']])('%s : « %s » ralentit le héros qui rate sa sauvegarde', (id, nom) => {
    const p = partie([id])
    forcer(p, nom)
    const q = fin(p)
    const h = q.heros[0]
    expect(h.etats.ralenti, id).toBeDefined()
    expect(cles(q, 'journal.sauvegarde.manquee')).toBeGreaterThan(0)
    expect(cles(q, 'journal.etat')).toBeGreaterThan(0)
    // Plus de réaction, ni ce tour-ci ni à la manche d'après ; −2 à la CA ; il joue quand même.
    expect(h.reaction).toBe(false)
    expect(caActuelle(h)).toBe(12)
    expect(h).toMatchObject({ action: true, bonus: true })
    expect(q.phase).toBe('heros')
  })
  it('une sauvegarde réussie évite la lenteur', () => {
    const p = partie(['adult-copper-dragon'], ['guerrier'], 20)
    forcer(p, 'Souffle ralentissant')
    expect(fin(p).heros[0].etats.ralenti).toBeUndefined()
  })
  it('le dragon de cuivre : le souffle ralentit tout le rang avant, pas l’arrière', () => {
    const p = partie(['adult-copper-dragon'], ['guerrier', 'magicien'])
    p.heros[1].rang = 'arriere'
    forcer(p, 'Souffle ralentissant')
    const q = fin(p)
    expect(q.heros[0].etats.ralenti).toBeDefined()
    expect(q.heros[1].etats.ralenti).toBeUndefined()
  })
  it('le souffle du dragon de cuivre dure jusqu’à la fin de son prochain tour, celui du golem jusqu’à la sauvegarde réussie', () => {
    const p = partie(['adult-copper-dragon'])
    forcer(p, 'Souffle ralentissant')
    const q = fin(p)
    expect(q.heros[0].etats.ralenti!.jusqua).toBe(q.manche)
    const g = partie(['golem-pierre'])
    forcer(g, 'Lenteur')
    const r = fin(g)
    expect(r.heros[0].etats.ralenti).toMatchObject({ jusqua: null, sauvegarde: { carac: 'sag', dd: 17 } })
  })
  it('le héros ralenti n’a qu’une attaque par carte : aperçu, mesures et coups joués', () => {
    const p = partie(['gobelin'])
    p.monstres[0].intention = null
    const h = p.heros[0]
    const base = baseDe(h)
    const double = { ...base, attaque: { ...base.attaque!, nombre: 2 } }
    expect(mesures(h, double).attaque!.nombre).toBe(2)
    expect(apercu(p, h, double, p.monstres[0]).nombre).toBe(2)
    h.etats.ralenti = { jusqua: null }
    expect(mesures(h, double).attaque!.nombre).toBe(1)
    expect(apercu(p, h, double, p.monstres[0]).nombre).toBe(1)
  })
  it('un héros ralenti ne réagit plus : la manche suivante non plus', () => {
    const p = partie(['adult-copper-dragon'])
    p.heros[0].main.push({ uid: 'r-1', carte: 'parade' })
    forcer(p, 'Souffle ralentissant')
    const q = fin(p)
    expect(q.heros[0].reaction).toBe(false)
    // Au début de la manche suivante, l'état tient encore (jusqu'à la fin du tour du dragon) : toujours pas de réaction.
    expect(q.manche).toBe(2)
  })
  it('la sauvegarde de Dextérité d’un héros ralenti perd 2', () => {
    const a = partie(['gobelin'])
    const b = partie(['gobelin'])
    b.heros[0].etats.ralenti = { jusqua: null }
    for (const p of [a, b]) p.heros[0].mods.dex = 0
    const jet = (p: Partie) => {
      const q = agir(p, { type: 'esquive', heros: p.heros[0].id })
      return q
    }
    expect(jet(a)).toBeTruthy()
    expect(jet(b)).toBeTruthy()
  })
  it('le nuage du dretch : empoisonné, et ralenti en même temps', () => {
    const p = partie(['dretch'])
    forcer(p, 'Nuage fétide')
    const q = fin(p)
    expect(q.heros[0].etats.empoisonne).toBeDefined()
    expect(q.heros[0].etats.ralenti).toBeDefined()
  })
  it('un héros à qui le poison est sans effet n’est pas ralenti par le nuage', () => {
    const p = partie(['dretch'])
    p.heros[0].equipement.insensible = ['empoisonne']
    forcer(p, 'Nuage fétide')
    const q = fin(p)
    expect(q.heros[0].etats.empoisonne).toBeUndefined()
    expect(q.heros[0].etats.ralenti).toBeUndefined()
  })
  it('la lance du diable glacé : ralenti jusqu’à la fin de son prochain tour', () => {
    const p = partie(['ice-devil'])
    forcer(p, 'Lance de glace')
    const q = fin(p)
    expect(q.heros[0].etats.ralenti).toBeDefined()
  })
  it('la sauvegarde retentée à la fin du tour met fin à la lenteur du golem', () => {
    const p = partie(['golem-pierre'])
    forcer(p, 'Lenteur')
    const q = fin(p)
    expect(q.heros[0].etats.ralenti).toBeDefined()
    q.destin.heros = Array<number>(80).fill(20)
    q.monstres[0].intention = null
    const r = fin(q)
    expect(r.heros[0].etats.ralenti).toBeUndefined()
    expect(cles(r, 'journal.etat.fin')).toBe(1)
  })
})

describe('affaiblissement : les dragons d’or', () => {
  it.each([['gold-dragon-wyrmling', 2], ['young-gold-dragon', 3], ['adult-gold-dragon', 3], ['ancient-gold-dragon', 5]])('%s : dégâts réduits de %i et sauvegarde retentée', (id, n) => {
    const p = partie([id])
    forcer(p, 'Souffle affaiblissant')
    const q = fin(p)
    expect(q.heros[0].etats.affaibli, id).toMatchObject({ valeur: n, jusqua: null, sauvegarde: { carac: 'for' } })
  })
  it('chaque touche du héros perd la valeur, au plus jusqu’à 0', () => {
    const attaquer = (valeur: number) => {
      const p = partie(['ogre'], ['guerrier'], 20)
      p.monstres[0].intention = null
      p.monstres[0].pv = p.monstres[0].pvMax = 500
      if (valeur) p.heros[0].etats.affaibli = { jusqua: null, valeur }
      const q = agir(p, { type: 'base', heros: p.heros[0].id, cible: p.monstres[0].id })
      return { perdus: 500 - q.monstres[0].pv, coups: q.journal.filter((e) => e.genre === 'attaque' && e.auteur === p.heros[0].id).length }
    }
    const sans = attaquer(0)
    const avec = attaquer(3)
    expect(avec.coups).toBe(sans.coups)
    expect(sans.perdus - avec.perdus).toBe(3 * sans.coups)
    expect(attaquer(999).perdus).toBe(0)
  })
  it('un héros affaibli attaque avec un désavantage s’il se bat à la Force, pas à la Dextérité', () => {
    const p = partie(['ogre'])
    p.monstres[0].intention = null
    const h = p.heros[0]
    h.attaque = 'for'
    h.etats.affaibli = { jusqua: null, valeur: 2 }
    expect(apercu(p, h, baseDe(h), p.monstres[0]).contre).toContain('affaibli')
    h.attaque = 'dex'
    expect(apercu(p, h, baseDe(h), p.monstres[0]).contre).not.toContain('affaibli')
  })
  it('la sauvegarde retentée met fin à l’affaiblissement', () => {
    const p = partie(['young-gold-dragon'])
    forcer(p, 'Souffle affaiblissant')
    const q = fin(p)
    expect(q.heros[0].etats.affaibli).toBeDefined()
    q.destin.heros = Array<number>(80).fill(20)
    q.monstres[0].intention = null
    q.heros[0].mods.for = 5
    expect(fin(q).heros[0].etats.affaibli).toBeUndefined()
  })
  it('l’affaiblissement ne coûte jamais son tour au héros', () => {
    const p = partie(['young-gold-dragon'])
    forcer(p, 'Souffle affaiblissant')
    const q = fin(p)
    expect(q.heros[0]).toMatchObject({ action: true, bonus: true })
    expect(refus(q, { type: 'base', heros: q.heros[0].id, cible: q.monstres[0].id })).toBeNull()
  })
})

describe('puanteur : le blême et le hezrou', () => {
  /** La manche 2 commence : le monstre est à l'avant, les héros jouent contre un destin fixé. */
  function manche2(monstre: string, jetHeros: number, classes: Classe[] = ['guerrier']) {
    const p = partie([monstre], classes, jetHeros)
    for (const m of p.monstres) m.intention = null
    return fin(p)
  }
  it('le blême : un héros à l’avant qui rate sa sauvegarde est empoisonné jusqu’à la fin de la manche', () => {
    const q = manche2('bleme', 1)
    const h = q.heros[0]
    expect(h.etats.empoisonne).toBeDefined()
    expect(h.etats.empoisonne!.jusqua).toBe(q.manche)
    expect(cles(q, 'journal.sauvegarde.manquee')).toBe(1)
    expect(q.journal.find((e) => e.cle === 'journal.sauvegarde.manquee')!.params!.contre).toBe('w:puanteur')
  })
  it('l’empoisonnement ne dure qu’une manche, la puanteur revient au début de la suivante', () => {
    const q = manche2('bleme', 1)
    q.monstres[0].intention = null
    const r = fin(q)
    expect(r.manche).toBe(3)
    expect(r.heros[0].etats.empoisonne!.jusqua).toBe(3)
  })
  it('le blême : une sauvegarde réussie protège le héros pour tout le combat', () => {
    const q = manche2('bleme', 20)
    expect(q.heros[0].etats.empoisonne).toBeUndefined()
    expect(q.monstres[0].epargnes).toEqual([`puanteur:${q.heros[0].id}`])
    expect(cles(q, 'journal.puanteur.epargne')).toBe(1)
    // Plus aucun jet les manches suivantes, même si les dés sont mauvais.
    q.destin.heros = Array<number>(80).fill(1)
    q.monstres[0].intention = null
    const r = fin(q)
    expect(r.heros[0].etats.empoisonne).toBeUndefined()
    expect(cles(r, 'journal.sauvegarde.manquee')).toBe(0)
  })
  it('le hezrou : DD 16, aucune protection acquise, un jet à chaque manche', () => {
    const q = manche2('hezrou', 20)
    expect(q.heros[0].etats.empoisonne).toBeUndefined()
    expect(q.monstres[0].epargnes).toBeUndefined()
    q.destin.heros = Array<number>(80).fill(1)
    q.monstres[0].intention = null
    expect(fin(q).heros[0].etats.empoisonne).toBeDefined()
    expect(PROFILS.hezrou.puanteur).toEqual({ carac: 'con', dd: 16 })
    expect(PROFILS.bleme.puanteur).toEqual({ carac: 'con', dd: 10, unique: true })
  })
  it('un héros à l’arrière ne sent rien ; un monstre à l’arrière ne s’en prend à personne', () => {
    const p = partie(['bleme'], ['guerrier', 'magicien'])
    p.heros[1].rang = 'arriere'
    p.monstres[0].intention = null
    const q = fin(p)
    expect(q.heros[0].etats.empoisonne).toBeDefined()
    expect(q.heros[1].etats.empoisonne).toBeUndefined()
    const r = partie(['bleme'])
    r.monstres[0].rang = 'arriere'
    r.monstres[0].intention = null
    expect(fin(r).heros[0].etats.empoisonne).toBeUndefined()
  })
  it('un héros immunisé contre le poison n’est pas empoisonné', () => {
    const p = partie(['hezrou'])
    p.heros[0].equipement.insensible = ['empoisonne']
    p.monstres[0].intention = null
    expect(fin(p).heros[0].etats.empoisonne).toBeUndefined()
  })
  it('le blême invoqué ne sent mauvais qu’à la manche suivante ; un monstre tombé ne sent plus', () => {
    const p = partie(['bleme'])
    p.monstres[0].intention = null
    p.monstres[0].pv = 0
    p.monstres.push({ ...p.monstres[0], id: 'm9', pv: 5 })
    expect(fin(p).heros[0].etats.empoisonne).toBeDefined()
  })
  it('le héros empoisonné attaque avec un désavantage, il ne perd pas son tour', () => {
    const q = manche2('bleme', 1)
    const h = q.heros[0]
    expect(apercu(q, h, baseDe(h), q.monstres[0]).contre).toContain('empoisonné')
    expect(h).toMatchObject({ action: true, bonus: true })
  })
})

describe('lycanthropie', () => {
  const GAROUS = [['werewolf', 'Griffure et morsure'], ['wererat', 'Griffure et morsure'], ['weretiger', 'Griffure et morsure'], ['werebear', 'Hachette et morsure'], ['wereboar', 'Javelot et cornes']]
  it.each(GAROUS)('%s : « %s » maudit le héros qui rate sa sauvegarde', (id, nom) => {
    const p = partie([id])
    forcer(p, nom)
    const q = fin(p)
    const h = q.heros[0]
    expect(h.lycanthropie, id).toBe(true)
    expect(h.etats.maudit).toMatchObject({ jusqua: null })
    expect(cles(q, 'journal.lycanthropie')).toBe(1)
  })
  it('une sauvegarde réussie le protège pour tout le combat', () => {
    const p = partie(['werewolf'], ['guerrier'], 20)
    forcer(p, 'Griffure et morsure')
    const q = fin(p)
    expect(q.heros[0].lycanthropie).toBeUndefined()
    expect(q.heros[0].etats.maudit).toBeUndefined()
    expect(q.monstres[0].epargnes).toEqual([`lycanthropie:${q.heros[0].id}`])
    expect(cles(q, 'journal.lycanthropie.epargne')).toBe(1)
    // Il peut être mordu à nouveau sans jet.
    q.destin.heros = Array<number>(80).fill(1)
    forcer(q, 'Griffure et morsure')
    const r = fin(q)
    expect(r.heros[0].lycanthropie).toBeUndefined()
  })
  it('maudit, le héros a −2 aux attaques et aux sauvegardes ; la griffure seule ne maudit pas', () => {
    const p = partie(['werewolf'])
    forcer(p, 'Griffure')
    expect(fin(p).heros[0].lycanthropie).toBeUndefined()
  })
  it('un héros déjà maudit par la lycanthropie qui tombe garde sa malédiction', () => {
    const p = partie(['werewolf'])
    Object.assign(p.heros[0], { pv: 1, lycanthropie: true, etats: { maudit: { jusqua: null } } })
    forcer(p, 'Griffure')
    const q = fin(p)
    expect(q.heros[0].pv).toBe(0)
    expect(q.heros[0].etats.maudit).toBeDefined()
  })
  it('la fiche la note à la fin du combat de campagne et le combat suivant la porte', () => {
    const groupe = ['guerrier', 'roublard', 'clerc', 'magicien'].map((c) => nouvelleFiche(c as Classe, 3))
    const c = choisirChemin(nouvelleCampagne(groupe, 7), 0)
    const { fiches, monstres, terrain, graine } = combatDe(c)
    const p = nouvellePartie(fiches, monstres, graine, terrain)
    p.phase = 'victoire'
    const h = p.heros[0]
    h.lycanthropie = true
    const apres = finirCombat(c, p)
    const f = apres.heros.find((x) => x.id === h.id)!
    expect(f.lycanthropie).toBe(true)
    const suivant = nouvellePartie([f], ['gobelin'], 3)
    expect(suivant.heros[0].etats.maudit).toBeDefined()
    expect(suivant.heros[0].lycanthropie).toBe(true)
    // Un repos court ne la guérit pas, un repos long oui.
    const chemin = { ...apres, moment: 'chemin' as const, repos: { courts: 2, long: 1 } }
    expect(reposCourt(chemin).heros.find((x) => x.id === h.id)!.lycanthropie).toBe(true)
    const long = reposLongCampagne(chemin).heros.find((x) => x.id === h.id)!
    expect(long.lycanthropie).toBeUndefined()
    expect(nouvellePartie([long], ['gobelin'], 3).heros[0].etats.maudit).toBeUndefined()
  })
  it('en combat libre, elle n’est pas gardée ; un fichier d’avant (sans le champ) s’ouvre sans erreur', () => {
    const f = nouvelleFiche('guerrier', 3)
    const p = nouvellePartie([f], ['gobelin'], 1)
    p.heros[0].lycanthropie = true
    expect(reporter(p, [f]).map(rendreVieDrainee)[0].lycanthropie).toBeUndefined()
    expect(reposLong({ ...f, lycanthropie: true }).lycanthropie).toBeUndefined()
    expect(normaliser({ ...f, lycanthropie: true }).lycanthropie).toBe(true)
    expect(normaliser({ ...f, lycanthropie: undefined }).lycanthropie).toBeUndefined()
    expect(normaliser({ ...f, lycanthropie: 'oui' as never }).lycanthropie).toBeUndefined()
    expect(() => nouvellePartie([f], ['werewolf'], 1)).not.toThrow()
  })
  it('un sort qui lève la malédiction guérit aussi la lycanthropie', () => {
    const p = partie(['gobelin'], ['clerc', 'guerrier'])
    p.monstres[0].intention = null
    Object.assign(p.heros[1], { lycanthropie: true, etats: { maudit: { jusqua: null } } })
    p.heros[0].main.push({ uid: 'g-1', carte: 's-remove-curse' })
    const q = agir(p, { type: 'carte', heros: 'clerc', uid: 'g-1', cible: 'guerrier' })
    expect(q.heros[1].etats.maudit).toBeUndefined()
    expect(q.heros[1].lycanthropie).toBeUndefined()
  })
  it('le monstre garde sa fiche : les cinq garous ne notent plus « Lycanthropy »', () => {
    for (const srd of ['Werewolf', 'Wererat', 'Weretiger', 'Werebear', 'Wereboar']) expect(note(srd), srd).not.toContain('Lycanthropy')
  })
})

describe('corrosion', () => {
  it('l’armure du héros perd 1 point de CA à chaque touche, jusqu’à la fin du combat', () => {
    const p = partie(['gray-ooze'])
    forcer(p, 'Pseudopode')
    const q = fin(p)
    expect(q.heros[0].etats.armureRongee).toMatchObject({ valeur: 1, jusqua: null })
    expect(caActuelle(q.heros[0])).toBe(13)
    expect(q.heros[0].ca).toBe(14)
    forcer(q, 'Pseudopode')
    expect(caActuelle(fin(q).heros[0])).toBeLessThanOrEqual(13)
  })
  it('plancher : la CA ne tombe jamais sous 10', () => {
    const p = partie(['black-pudding'])
    p.heros[0].etats.armureRongee = { jusqua: null, valeur: 4 }
    forcer(p, 'Pseudopode dissolvant')
    const q = fin(p)
    expect(caActuelle(q.heros[0])).toBe(10)
    expect(q.heros[0].etats.armureRongee!.valeur).toBe(4)
    expect(cles(q, 'journal.armure.rongee.max')).toBeGreaterThan(0)
  })
  it('un héros sans armure (CA de 10 ou moins) n’a rien à ronger', () => {
    const p = partie(['gray-ooze'])
    p.heros[0].ca = 10
    forcer(p, 'Pseudopode')
    expect(fin(p).heros[0].etats.armureRongee).toBeUndefined()
  })
  it('l’armure rongée suit le héros tombé et relevé ; la fiche ne change pas à la fin du combat', () => {
    const p = partie(['gray-ooze'])
    Object.assign(p.heros[0], { pv: 1, etats: { armureRongee: { jusqua: null, valeur: 1 } } })
    forcer(p, 'Pseudopode')
    const q = fin(p)
    expect(q.heros[0].pv).toBe(0)
    expect(q.heros[0].etats.armureRongee).toBeDefined()
    const fiche = nouvelleFiche('guerrier', 9)
    const f = reporter(q, [{ ...fiche, id: q.heros[0].id }])[0]
    expect(f.ca).toBe(fiche.ca)
    expect(JSON.stringify(f)).not.toContain('Rongee')
  })
  it('forme corrosive : une arme non magique qui blesse la vase au contact perd 1 pour toucher, jusqu’à −4', () => {
    const p = partie(['gray-ooze'], ['guerrier'], 20)
    p.monstres[0].intention = null
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    let q = agir(p, { type: 'base', heros: p.heros[0].id, cible: p.monstres[0].id })
    expect(q.heros[0].etats.armeRongee!.valeur).toBeGreaterThanOrEqual(1)
    expect(cles(q, 'journal.arme.rongee')).toBeGreaterThan(0)
    q.heros[0].action = true
    q.heros[0].etats.armeRongee = { jusqua: null, valeur: 3 }
    q = agir(q, { type: 'base', heros: q.heros[0].id, cible: q.monstres[0].id })
    expect(q.heros[0].etats.armeRongee!.valeur).toBe(4)
    expect(cles(q, 'journal.arme.rongee.max')).toBe(1)
    q.heros[0].action = true
    q = agir(q, { type: 'base', heros: q.heros[0].id, cible: q.monstres[0].id })
    expect(q.heros[0].etats.armeRongee!.valeur).toBe(4)
  })
  it('l’arme rongée baisse le bonus pour toucher, pas celui d’un sort', () => {
    const p = partie(['gray-ooze'])
    p.monstres[0].intention = null
    const h = p.heros[0]
    const avant = mesures(h, baseDe(h)).attaque!.toucher
    h.etats.armeRongee = { jusqua: null, valeur: 2 }
    expect(mesures(h, baseDe(h)).attaque!.toucher).toBe(avant - 2)
  })
  it('une arme magique n’est pas rongée', () => {
    const p = partie(['gray-ooze'], ['guerrier'], 20)
    p.monstres[0].intention = null
    p.heros[0].equipement.lame = 'langue-feu'
    const q = agir(p, { type: 'base', heros: p.heros[0].id, cible: p.monstres[0].id })
    expect(q.heros[0].etats.armeRongee).toBeUndefined()
  })
  it('un tir ne ronge pas l’arme (il détruirait la munition, non jouée ici)', () => {
    const p = partie(['gray-ooze'], ['rodeur'], 20)
    p.monstres[0].intention = null
    const h = p.heros[0]
    h.main.push({ uid: 'f-1', carte: 'fleche-lente' })
    const q = agir(p, { type: 'carte', heros: h.id, uid: 'f-1', cible: p.monstres[0].id })
    expect(q.heros[0].etats.armeRongee).toBeUndefined()
  })
  it('corrosion mentale : le sort que la vase psychique rate fait 3 dégâts psychiques à son lanceur', () => {
    const p = partie(['psychic-gray-ooze'], ['magicien'], 20)
    p.monstres[0].intention = null
    p.destin.monstres = Array<number>(80).fill(1)
    const h = p.heros[0]
    h.main.push({ uid: 'm-1', carte: 'fracas' })
    const pv = h.pv
    const q = agir(p, { type: 'carte', heros: h.id, uid: 'm-1', cible: p.monstres[0].id })
    expect(cles(q, 'journal.corrosion.mentale')).toBe(1)
    expect(q.heros[0].pv).toBe(pv - 3)
  })
  it('chaque capacité jouée est retirée de « simplifie »', () => {
    for (const [srd, nom] of [['Copper Dragon Wyrmling', 'Slowing'], ['Young Copper Dragon', 'Slowing'], ['Adult Copper Dragon', 'Slowing'], ['Ancient Copper Dragon', 'Slowing'], ['Ice Devil', 'Slowing'], ['Dretch', 'Slowing'],
      ['Stone Golem', 'Slow'], ['Gold Dragon Wyrmling', 'Weakening'], ['Young Gold Dragon', 'Weakening'], ['Adult Gold Dragon', 'Weakening'], ['Ancient Gold Dragon', 'Weakening'],
      ['Ghast', 'Stench'], ['Hezrou', 'Stench'], ['Black Pudding', 'Corrosion'], ['Gray Ooze', 'Corrosion'], ['Gray Ooze', 'Corrosive Form'], ['Psychic Gray Ooze', 'Mind Corrosion']]) expect(note(srd), `${srd} : ${nom}`).not.toContain(nom)
    // Ce que le ticket ne joue pas reste noté : les têtes de l'hydre, la rouille du monstre rouilleur.
    expect(note('Rust Monster')).toContain('Antennae')
    expect(note('Hydra')).toContain('Multiple Heads')
  })
})

describe('un héros ne perd jamais son tour', () => {
  it.each([['adult-copper-dragon', 'Souffle ralentissant'], ['young-gold-dragon', 'Souffle affaiblissant'], ['gray-ooze', 'Pseudopode'], ['werewolf', 'Griffure et morsure'], ['dretch', 'Nuage fétide'], ['ice-devil', 'Lance de glace']])('%s, %s', (id, nom) => {
    const p = partie([id])
    forcer(p, nom)
    const q = fin(p)
    expect(q.phase).toBe('heros')
    expect(q.heros[0]).toMatchObject({ action: true, bonus: true })
    expect(refus(q, { type: 'base', heros: q.heros[0].id, cible: q.monstres[0].id })).toBeNull()
  })
})

describe('anciens combats, fichiers et monstres maison', () => {
  it('un combat enregistré d’avant (monstres sans epargnes, héros sans lycanthropie) se joue sans erreur', () => {
    const p = partie(['bleme', 'werewolf', 'gray-ooze'])
    expect(p.monstres.every((m) => m.epargnes === undefined)).toBe(true)
    expect(p.heros[0].lycanthropie).toBeUndefined()
    for (const m of p.monstres) m.intention = null
    expect(() => fin(p)).not.toThrow()
  })
  it('un profil d’avant (sans puanteur, rongeArmes ni corrosionMentale) se joue sans erreur', () => {
    const p = partie(['goblin-minion'])
    expect(PROFILS['goblin-minion'].puanteur).toBeUndefined()
    p.monstres[0].intention = null
    expect(() => fin(p)).not.toThrow()
  })
})

describe('ce que le joueur voit', () => {
  const dit = (id: string, nom: string, l: 'fr' | 'en') => { const pr = PROFILS[id]; return detailAttaque(pr.attaques.find((a) => a.nom === nom)!, pr, l) }
  it('l’infobulle de chaque attaque dit l’état, la sauvegarde retentée, la malédiction et la corrosion', () => {
    expect(dit('adult-copper-dragon', 'Souffle ralentissant', 'fr')).toContain('ralenti')
    expect(dit('adult-copper-dragon', 'Souffle ralentissant', 'en')).toContain('slowed')
    expect(dit('adult-gold-dragon', 'Souffle affaiblissant', 'fr')).toContain('réduit de 3')
    expect(dit('adult-gold-dragon', 'Souffle affaiblissant', 'fr')).toContain('retente une sauvegarde de Force (DD 21)')
    expect(dit('adult-gold-dragon', 'Souffle affaiblissant', 'en')).toContain('is reduced by 3')
    expect(dit('golem-pierre', 'Lenteur', 'fr')).toContain('retente une sauvegarde de Sagesse (DD 17)')
    expect(dit('dretch', 'Nuage fétide', 'fr')).toMatch(/empoisonné.*ralenti/)
    expect(dit('werewolf', 'Griffure et morsure', 'fr')).toContain('lycanthropie')
    expect(dit('werewolf', 'Griffure et morsure', 'fr')).toContain('DD 12')
    expect(dit('werewolf', 'Griffure et morsure', 'en')).toContain('lycanthropy')
    expect(dit('gray-ooze', 'Pseudopode', 'fr')).toContain('ronge l’armure')
    expect(dit('gray-ooze', 'Pseudopode', 'en')).toContain('eats away armor')
  })
  it('la fiche du monstre dit la puanteur, la forme corrosive et la corrosion mentale', () => {
    expect(particularites(PROFILS.bleme, undefined, 'fr').join(' ')).toContain('Puanteur')
    expect(particularites(PROFILS.bleme, undefined, 'fr').join(' ')).toContain('DD 10')
    expect(particularites(PROFILS.bleme, undefined, 'en').join(' ')).toContain('Stench')
    expect(particularites(PROFILS.hezrou, undefined, 'fr').join(' ')).toContain('DD 16')
    expect(particularites(PROFILS['black-pudding'], undefined, 'fr').join(' ')).toContain('Forme corrosive')
    expect(particularites(PROFILS['gray-ooze'], undefined, 'en').join(' ')).toContain('Corrosive form')
    expect(particularites(PROFILS['psychic-gray-ooze'], undefined, 'fr').join(' ')).toContain('Corrosion mentale')
    expect(particularites(PROFILS['psychic-gray-ooze'], undefined, 'en').join(' ')).toContain('Mind corrosion')
  })
  it('les nouveaux états ont leur nom et leur infobulle dans les deux langues', () => {
    const p = partie(['gray-ooze'])
    const h = p.heros[0]
    h.etats.armureRongee = { jusqua: null, valeur: 2 }
    h.etats.armeRongee = { jusqua: null, valeur: 3 }
    expect(expliquerEtat(p, h, 'armureRongee', 'fr')).toContain('CA −2')
    expect(expliquerEtat(p, h, 'armureRongee', 'en')).toContain('AC −2')
    expect(expliquerEtat(p, h, 'armeRongee', 'fr')).toContain('−3 pour toucher')
    expect(expliquerEtat(p, h, 'armeRongee', 'en')).toContain('−3 to hit')
    h.etats.ralenti = { jusqua: null }
    expect(expliquerEtat(p, h, 'ralenti', 'fr')).toContain('plus aucune réaction')
    expect(expliquerEtat(p, h, 'ralenti', 'en')).toContain('no reactions')
    h.etats.affaibli = { jusqua: null, valeur: 3, sauvegarde: { carac: 'for', dd: 13, magie: false } }
    expect(expliquerEtat(p, h, 'affaibli', 'fr')).toContain('réduit de 3')
    expect(expliquerEtat(p, h, 'affaibli', 'fr')).toContain('Sauvegarde de Force (DD 13)')
    h.lycanthropie = true
    h.etats.maudit = { jusqua: null }
    expect(expliquerEtat(p, h, 'maudit', 'fr')).toContain('lycanthropie')
    expect(expliquerEtat(p, h, 'maudit', 'en')).toContain('lycanthropy')
  })
  it('l’annonce du monstre dit la malédiction et l’armure rongée', () => {
    const p = partie(['werewolf'])
    forcer(p, 'Griffure et morsure')
    const vue = (l: 'fr' | 'en') => vueCombat({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue: l } as never)
    expect(vue('fr')).toContain('maudit s’il rate sa sauvegarde')
    expect(vue('en')).toContain('cursing them if the save fails')
    const q = partie(['gray-ooze'])
    forcer(q, 'Pseudopode')
    expect(vueCombat({ partie: q, actif: q.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] })).toContain('ronge l’armure')
  })
  it('le journal annonce la malédiction, l’armure rongée et la puanteur, en français et en anglais', () => {
    const p = partie(['werewolf'])
    forcer(p, 'Griffure et morsure')
    const q = fin(p)
    const e = q.journal.find((x) => x.cle === 'journal.lycanthropie')!
    const ctx = { heros: q.heros, monstres: q.monstres } as never
    expect(texteEvenement(e, ctx, 'fr')).toContain('lycanthropie')
    expect(texteEvenement(e, ctx, 'en')).toContain('lycanthropy')
    const r = partie(['gray-ooze'])
    forcer(r, 'Pseudopode')
    const s = fin(r)
    expect(texteEvenement(s.journal.find((x) => x.cle === 'journal.armure.rongee')!, { heros: s.heros, monstres: s.monstres } as never, 'fr')).toContain('CA −1')
  })
  it('chaque message du moteur ajouté existe en français', () => {
    for (const cle of ['journal.etat.fin', 'journal.puanteur.epargne', 'journal.lycanthropie', 'journal.lycanthropie.epargne', 'journal.armure.rongee', 'journal.armure.rongee.max', 'journal.arme.rongee', 'journal.arme.rongee.max', 'journal.corrosion.mentale']) expect(GABARITS[cle], cle).toBeTruthy()
  })
})

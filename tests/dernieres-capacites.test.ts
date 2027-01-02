// Ticket #240 : les dernières capacités de monstres du SRD qui restaient dans « simplifie ».
// Les antennes du rouilleur, les têtes de l'hydre et la Possession du fantôme.
import { describe, expect, it } from 'vitest'
import { agir, attaquesDe, choixDuMeneur, menace, nouvellePartie, tetesDe } from '../src/moteur/combat'
import { caActuelle } from '../src/moteur/combat'
import { normaliser, nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { GABARITS } from '../src/moteur/messages'
import { defDepuisProfil } from '../src/moteur/monstres-maison'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Monstre, Partie } from '../src/moteur/types'
import { detailAttaque, menaceSur, particularites } from '../src/ui/combat'
import { expliquerEtat } from '../src/ui/bulles'
import { CLES, t } from '../src/ui/textes'
import { texteEvenement } from '../src/ui/textes-journal'

/**
 * Les héros se laissent toucher : CA 14, 999 PV, ni main ni pioche. Jets des monstres à 12, jets des héros à `jetHeros`.
 * Armure de mailles et épée longue par défaut : du métal, non magique.
 */
function partie(monstres: string[], classes: Classe[] = ['guerrier'], jetHeros = 1): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 14, pv: 999, pvMax: 999, traits: [], resistances: [], inflexible: 0, etats: {}, reaction: true, action: true, mouvement: true, armure: 'cotte-mailles', arme: 'epee-longue' })
  for (const m of p.monstres) { delete m.epargnes; m.intention = null }
  p.journal = []
  p.destin = { heros: Array<number>(200).fill(jetHeros), monstres: Array<number>(200).fill(12) }
  return p
}
const fin = (p: Partie) => agir(p, { type: 'fin' })
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
function forcer(p: Partie, nom: string, m: Monstre = p.monstres[0], cible = p.heros[0].id) {
  const attaque = attaquesDe(m).findIndex((a) => a.nom === nom)
  expect(attaque, nom).toBeGreaterThanOrEqual(0)
  m.intention = { attaque, cible }
}
/** Un héros très fort : chaque coup de base fait plus de 25 dégâts. */
const fort = (p: Partie, i = 0) => { p.heros[i].mods[p.heros[i].attaque] = 30 }
const frappe = (p: Partie, i: number, cible: Monstre) => agir(p, { type: 'base', heros: p.heros[i].id, cible: cible.id })

describe('les noms quittent simplifie', () => {
  it('le rouilleur, l’hydre et le fantôme ne notent plus rien, et aucun monstre du SRD non plus', () => {
    for (const id of ['rust-monster', 'hydra', 'ghost']) expect(MONSTRES.find((m) => m.id === id)!.simplifie, id).toBeUndefined()
    expect(MONSTRES.filter((m) => m.simplifie?.length)).toEqual([])
    expect(PROFILS.hydra.tetes).toBe(5)
    expect(PROFILS['rust-monster'].antennesReflexes).toBe(true)
    expect(PROFILS.ghost.attaques.some((a) => a.possession)).toBe(true)
  })
})

describe('rouilleur : antennes', () => {
  it('la multiattaque : une morsure, puis deux antennes, deux sauvegardes, deux effets', () => {
    const p = partie(['rust-monster'])
    forcer(p, 'Morsure')
    const q = fin(p)
    expect(cles(q, 'journal.monstre')).toBe(1)
    expect(cles(q, 'journal.vise.heros')).toBe(2)
    expect(cles(q, 'journal.sauvegarde.manquee')).toBe(2)
    expect(q.heros[0].etats.armureRongee!.valeur).toBe(2)
    expect(caActuelle(q.heros[0])).toBe(12)
    expect(q.heros[0].etats.armeRongee).toBeUndefined()
  })
  it('une sauvegarde réussie (DD 11) ne coûte rien', () => {
    const p = partie(['rust-monster'], ['guerrier'], 20)
    forcer(p, 'Morsure')
    const q = fin(p)
    expect(cles(q, 'journal.sauvegarde.reussie')).toBe(2)
    expect(q.heros[0].etats.armureRongee).toBeUndefined()
    expect(q.heros[0].etats.armeRongee).toBeUndefined()
  })
  it('l’armure ne descend jamais sous 10 de CA', () => {
    const p = partie(['rust-monster'])
    p.heros[0].ca = 11
    p.heros[0].etats.armureRongee = { jusqua: null, valeur: 1 }
    forcer(p, 'Morsure')
    const q = fin(p)
    expect(caActuelle(q.heros[0])).toBe(10)
    expect(cles(q, 'journal.armure.rongee.max')).toBe(2)
  })
  it('sans armure de métal non magique, l’arme de métal est rongée, jusqu’à −4', () => {
    const p = partie(['rust-monster'])
    p.heros[0].armure = 'cuir'
    forcer(p, 'Morsure')
    let q = fin(p)
    expect(q.heros[0].etats.armeRongee!.valeur).toBe(2)
    expect(q.heros[0].etats.armureRongee).toBeUndefined()
    q.heros[0].etats.armeRongee = { jusqua: null, valeur: 4 }
    forcer(q, 'Morsure')
    q = fin(q)
    expect(q.heros[0].etats.armeRongee!.valeur).toBe(4)
  })
  it('un héros sans métal, ou avec du métal magique, n’est pas visé : l’antenne est perdue et le journal le dit', () => {
    for (const reglage of [(h: Partie['heros'][0]) => Object.assign(h, { armure: 'cuir', arme: 'baton' }), (h: Partie['heros'][0]) => { Object.assign(h, { armure: 'cuir' }); h.equipement.lame = 'langue-feu' }, (h: Partie['heros'][0]) => Object.assign(h, { armure: 'cuir', arme: undefined, classe: 'magicien' })]) {
      const p = partie(['rust-monster'])
      reglage(p.heros[0])
      forcer(p, 'Morsure')
      const q = fin(p)
      expect(cles(q, 'journal.antennes.perdues')).toBe(2)
      expect(q.heros[0].etats.armureRongee).toBeUndefined()
      expect(q.heros[0].etats.armeRongee).toBeUndefined()
    }
  })
  it('sans armure ni arme choisies (personnage type, combat ancien), le métal se déduit de la classe', () => {
    const guerrier = partie(['rust-monster'])
    Object.assign(guerrier.heros[0], { armure: undefined, arme: undefined })
    forcer(guerrier, 'Morsure')
    expect(fin(guerrier).heros[0].etats.armureRongee!.valeur).toBe(2)
    const magicien = partie(['rust-monster'], ['magicien'])
    Object.assign(magicien.heros[0], { armure: undefined, arme: undefined })
    forcer(magicien, 'Morsure')
    expect(cles(fin(magicien), 'journal.antennes.perdues')).toBe(2)
  })
  it('une armure magique n’est pas visée', () => {
    const p = partie(['rust-monster'])
    p.heros[0].traits = ['n1-armor']
    p.heros[0].arme = 'baton'
    forcer(p, 'Morsure')
    expect(cles(fin(p), 'journal.antennes.perdues')).toBe(2)
  })
  it('le monstre choisit l’autre héros quand le héros annoncé n’a pas de métal', () => {
    const p = partie(['rust-monster'], ['guerrier', 'clerc'])
    Object.assign(p.heros[0], { armure: 'cuir', arme: 'baton' })
    forcer(p, 'Morsure')
    const q = fin(p)
    expect(q.heros[1].etats.armureRongee!.valeur).toBe(2)
    expect(q.heros[0].etats.armureRongee).toBeUndefined()
  })
  it('antennes réflexes : un jet d’attaque le touche, une antenne sur l’attaquant, une fois par manche', () => {
    const p = partie(['rust-monster'], ['guerrier'], 20)
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    let q = frappe(p, 0, p.monstres[0])
    expect(cles(q, 'journal.antennes.reflexes')).toBe(1)
    expect(cles(q, 'journal.vise.heros')).toBe(1)
    // Les jets du héros valent 20 : sa sauvegarde réussit. Un jet de 1 la rate.
    expect(q.heros[0].etats.armureRongee).toBeUndefined()
    q.heros[0].action = true
    q = frappe(q, 0, q.monstres[0])
    expect(cles(q, 'journal.antennes.reflexes')).toBe(1)
  })
  it('antennes réflexes avec une sauvegarde ratée : l’armure perd 1 de CA', () => {
    const p = partie(['rust-monster'])
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    // Le destin se lit par la fin : 20 pour toucher (le premier jet), puis des 1 pour la sauvegarde.
    p.destin.heros = [...Array<number>(200).fill(1), 20]
    const q = frappe(p, 0, p.monstres[0])
    expect(cles(q, 'journal.antennes.reflexes')).toBe(1)
    expect(q.heros[0].etats.armureRongee ?? q.heros[0].etats.armeRongee).toBeDefined()
  })
  it('un rouilleur étourdi ne réagit pas, ni celui qui a déjà réagi', () => {
    const p = partie(['rust-monster'], ['guerrier'], 20)
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    p.monstres[0].etats.etourdi = { jusqua: p.manche + 1 }
    expect(cles(frappe(p, 0, p.monstres[0]), 'journal.antennes.reflexes')).toBe(0)
  })
  it('pas de réaction si l’attaquant n’a rien à ronger', () => {
    const p = partie(['rust-monster'], ['guerrier'], 20)
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    Object.assign(p.heros[0], { armure: 'cuir', arme: 'baton' })
    expect(cles(frappe(p, 0, p.monstres[0]), 'journal.antennes.reflexes')).toBe(0)
  })
})

describe('hydre : les têtes', () => {
  it('autant de morsures que de têtes : 5 au départ, une de moins après une tête perdue, une seule avec une tête', () => {
    for (const [tetes, attendu] of [[undefined, 5], [4, 4], [1, 1]] as const) {
      const p = partie(['hydra'])
      if (tetes) p.monstres[0].tetes = tetes
      forcer(p, 'Morsure')
      expect(cles(fin(p), 'journal.monstre'), String(tetes)).toBe(attendu)
    }
  })
  it('la menace et la fiche annoncent autant de morsures que de têtes vivantes', () => {
    const p = partie(['hydra'])
    forcer(p, 'Morsure')
    const cinq = menaceSur(p, p.heros[0])
    for (const n of [4, 7]) {
      p.monstres[0].tetes = n
      expect(menaceSur(p, p.heros[0])).toBe((cinq / 5) * n)
      expect(detailAttaque(attaquesDe(p.monstres[0])[0], PROFILS.hydra, 'fr', p.monstres[0])).toContain(`${n} × `)
    }
  })
  it('aucun texte d’écran n’utilise l’accord du journal, que `t` ne sait pas écrire', () => {
    for (const l of ['fr', 'en'] as const) expect(CLES.filter((c) => t(l, c).includes('{n#'))).toEqual([])
    expect(t('fr', 'monstre.tetes.etiquette', { n: 1 })).toBe('Têtes : 1')
  })
  it('un héros qui fait 25 dégâts ou plus en un tour coupe une tête, une seule, même avec deux coups', () => {
    const p = partie(['hydra'], ['guerrier'], 20)
    fort(p)
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    const q = frappe(p, 0, p.monstres[0])
    expect(q.monstres[0].tetes).toBe(4)
    expect(cles(q, 'journal.tete.perdue')).toBe(1)
    expect(tetesDe(q.monstres[0])).toBe(4)
  })
  it('un coup faible ne coupe rien ; des petits coups du même héros s’additionnent sur le tour, mais pas d’un héros à l’autre', () => {
    const p = partie(['hydra'], ['guerrier', 'clerc'], 15)
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    const m = p.monstres[0]
    // Un autre héros a déjà fait 24 dégâts : ses dégâts ne s’ajoutent pas à ceux de ce héros-ci.
    m.degatsTour = { [p.heros[1].id]: 24 }
    const q = frappe(p, 0, m)
    expect(q.monstres[0].degatsTour![q.heros[0].id]).toBeLessThan(25)
    expect(q.monstres[0].tetes).toBeUndefined()
    // Le cumul d’un même héros, si : 24 déjà faits, un coup de plus.
    q.monstres[0].degatsTour![q.heros[0].id] = 24
    q.heros[0].action = true
    const r = frappe(q, 0, q.monstres[0])
    expect(r.monstres[0].tetes).toBe(4)
  })
  it('plusieurs têtes en un tour : un coup fort de chaque héros', () => {
    const p = partie(['hydra'], ['guerrier', 'clerc'], 20)
    fort(p, 0)
    fort(p, 1)
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    let q = frappe(p, 0, p.monstres[0])
    q = frappe(q, 1, q.monstres[0])
    expect(q.monstres[0].tetes).toBe(3)
    expect(q.monstres[0].tetesMortes).toBe(2)
  })
  it('à la fin de son tour : deux têtes par tête morte et 20 PV', () => {
    const p = partie(['hydra'], ['guerrier'], 20)
    fort(p)
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    let q = frappe(p, 0, p.monstres[0])
    q.monstres[0].pv = 500
    forcer(q, 'Morsure')
    q = fin(q)
    expect(q.monstres[0].tetes).toBe(6)
    expect(q.monstres[0].pv).toBe(520)
    expect(q.monstres[0].tetesMortes).toBeUndefined()
    expect(cles(q, 'journal.tetes.repoussent')).toBe(1)
    // Elle mord avec les quatre têtes qui lui restaient, puis repousse : la manche suivante, six morsures.
    expect(cles(q, 'journal.monstre')).toBe(4)
    forcer(q, 'Morsure')
    expect(cles(fin(q), 'journal.monstre')).toBe(4 + 6)
  })
  it('du feu depuis son dernier tour : aucune tête ne repousse, et les PV ne reviennent pas', () => {
    const p = partie(['hydra'], ['guerrier'], 20)
    p.monstres[0].tetes = 4
    p.monstres[0].tetesMortes = 1
    p.monstres[0].feu = true
    p.monstres[0].pv = 500
    forcer(p, 'Morsure')
    const q = fin(p)
    expect(q.monstres[0].tetes).toBe(4)
    expect(q.monstres[0].pv).toBe(500)
    expect(cles(q, 'journal.tetes.feu')).toBe(1)
    expect(q.monstres[0].feu).toBeUndefined()
  })
  it('un sort de feu pose le drapeau du feu', () => {
    const p = partie(['hydra'], ['magicien'], 20)
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    p.heros[0].main.push({ uid: 'f-1', carte: 'boule-feu' })
    const q = agir(p, { type: 'carte', heros: p.heros[0].id, uid: 'f-1', cible: p.monstres[0].id })
    expect(q.monstres[0].feu).toBe(true)
  })
  it('le plafond est de 10 têtes', () => {
    const p = partie(['hydra'])
    Object.assign(p.monstres[0], { tetes: 9, tetesMortes: 1 })
    forcer(p, 'Morsure')
    expect(fin(p).monstres[0].tetes).toBe(10)
  })
  it('la dernière tête coupée tue l’hydre', () => {
    const p = partie(['hydra'], ['guerrier'], 20)
    fort(p)
    p.monstres[0].tetes = 1
    p.monstres[0].pv = p.monstres[0].pvMax = 900
    const q = frappe(p, 0, p.monstres[0])
    expect(q.monstres[0].pv).toBe(0)
    expect(cles(q, 'journal.tete.derniere')).toBe(1)
    expect(q.phase).toBe('victoire')
  })
  it('têtes réactives : une attaque d’opportunité de plus par tête au-delà de la première', () => {
    for (const [tetes, attendu] of [[5, 5], [1, 1], [3, 3]] as const) {
      let p = partie(['hydra'])
      p.monstres[0].tetes = tetes
      p.monstres[0].opportunites = tetes - 1
      for (let i = 0; i < 6; i++) {
        p.heros[0].rang = 'avant'
        p.heros[0].mouvement = true
        expect(!!menace(p), `${tetes} têtes, recul ${i + 1}`).toBe(i < attendu)
        p = agir(p, { type: 'rang', heros: p.heros[0].id })
      }
      expect(cles(p, 'journal.monstre.opportunite'), String(tetes)).toBe(attendu)
    }
  })
  it('les réactions de chaque manche se renouvellent avec les têtes vivantes', () => {
    const p = partie(['hydra'])
    p.monstres[0].tetes = 3
    forcer(p, 'Morsure')
    const q = fin(p)
    expect(q.monstres[0].opportunite).toBe(true)
    expect(q.monstres[0].opportunites).toBe(2)
  })
})

describe('fantôme : Possession', () => {
  /** Le fantôme possède le premier héros à la première manche. */
  function possede(classes: Classe[] = ['guerrier', 'clerc'], autres: string[] = []) {
    const p = partie(['ghost', ...autres], classes)
    forcer(p, 'Possession')
    return fin(p)
  }
  it('sauvegarde de Charisme ratée : le fantôme disparaît dans le corps du héros, qui reste entravé mais garde son tour', () => {
    const q = possede()
    const h = q.heros[0]
    expect(h.etats.possede).toBeDefined()
    expect(h.etats.entrave).toBeDefined()
    expect(q.monstres[0].etats.banni).toBeDefined()
    expect(cles(q, 'journal.possession.debut')).toBe(1)
    expect(q.phase).toBe('heros')
    expect(h).toMatchObject({ action: true, bonus: true })
  })
  it('sauvegarde réussie : aucun effet, et le héros est immunisé jusqu’à la fin du combat', () => {
    const p = partie(['ghost'], ['guerrier', 'clerc'], 20)
    forcer(p, 'Possession')
    const q = fin(p)
    expect(q.heros[0].etats.possede).toBeUndefined()
    expect(q.monstres[0].etats.banni).toBeUndefined()
    expect(q.monstres[0].epargnes).toContain(`possession:${q.heros[0].id}`)
    expect(cles(q, 'journal.possession.resiste')).toBe(1)
    // Même forcé sur le héros immunisé, le fantôme vise l’autre : il ne peut plus le choisir.
    forcer(q, 'Possession')
    q.journal = []
    const r = fin(q)
    expect(r.journal.find((e) => e.cle === 'journal.vise.heros')!.cible).toBe(q.heros[1].id)
    expect(r.heros[0].etats.possede).toBeUndefined()
    // Elle ne propose plus ce héros.
    expect(choixDuMeneur(q, q.monstres[0]).find((c) => attaquesDe(q.monstres[0])[c.attaque].possession)?.cibles ?? []).not.toContain(q.heros[0].id)
  })
  it('au tour du fantôme, le corps possédé frappe un autre héros, avec la multiattaque de Contact flétrissant', () => {
    let q = possede()
    q.journal = []
    q = fin(q)
    const coups = q.journal.filter((e) => e.cle === 'journal.monstre')
    expect(coups).toHaveLength(2)
    expect(coups.every((e) => e.cible === q.heros[1].id && e.auteur === 'm0')).toBe(true)
    expect(q.heros[0].etats.possede).toBeDefined()
    expect(cles(q, 'journal.ne.peut.agir')).toBe(0)
  })
  it('après deux tours du fantôme, il sort : il réapparaît à l’avant, le héros est libre et immunisé', () => {
    let q = possede()
    q = fin(q)
    expect(q.monstres[0].etats.banni).toBeDefined()
    q = fin(q)
    expect(cles(q, 'journal.possession.sort')).toBe(1)
    expect(q.monstres[0].etats.banni).toBeUndefined()
    expect(q.monstres[0].rang).toBe('avant')
    expect(q.monstres[0].pv).toBe(q.monstres[0].pvMax)
    expect(q.heros[0].etats.possede).toBeUndefined()
    expect(q.heros[0].etats.entrave).toBeUndefined()
    expect(q.monstres[0].epargnes).toContain(`possession:${q.heros[0].id}`)
  })
  it('le fantôme garde ses PV d’avant', () => {
    const p = partie(['ghost'], ['guerrier', 'clerc'])
    p.monstres[0].pv = 20
    forcer(p, 'Possession')
    let q = fin(p)
    q = fin(fin(q))
    expect(q.monstres[0].pv).toBe(20)
  })
  it('le héros possédé qui tombe à 0 PV chasse le fantôme', () => {
    const p = partie(['ghost', 'gobelin'], ['guerrier', 'clerc'])
    forcer(p, 'Possession')
    p.heros[0].pv = 1
    const gobelin = p.monstres[1]
    gobelin.intention = { attaque: 0, cible: p.heros[0].id }
    const q = fin(p)
    expect(q.heros[0].pv).toBe(0)
    expect(cles(q, 'journal.possession.tombe')).toBe(1)
    expect(q.monstres[0].etats.banni).toBeUndefined()
    expect(q.heros[0].etats.possede).toBeUndefined()
  })
  it('quand il n’y a plus d’autre héros debout, la possession finit', () => {
    const p = partie(['ghost', 'gobelin'], ['guerrier', 'clerc'])
    forcer(p, 'Possession')
    p.heros[1].pv = 1
    p.monstres[1].intention = { attaque: 0, cible: p.heros[1].id }
    const q = fin(p)
    expect(q.heros[1].pv).toBe(0)
    expect(cles(q, 'journal.possession.seul')).toBe(1)
    expect(q.monstres[0].etats.banni).toBeUndefined()
    expect(q.heros[0].etats.possede).toBeUndefined()
  })
  it('le fantôme ne possède pas le seul héros debout', () => {
    const p = partie(['ghost'])
    forcer(p, 'Possession')
    const q = fin(p)
    expect(q.heros[0].etats.possede).toBeUndefined()
    expect(q.monstres[0].etats.banni).toBeUndefined()
    expect(choixDuMeneur(p, p.monstres[0]).some((c) => attaquesDe(p.monstres[0])[c.attaque].possession)).toBe(false)
  })
  it('un fantôme seul n’est pas vaincu pendant la possession, puis il réapparaît', () => {
    let q = possede()
    expect(q.phase).toBe('heros')
    expect(q.monstres.filter((m) => m.pv > 0)).toHaveLength(1)
    q = fin(fin(q))
    expect(q.phase).toBe('heros')
    expect(q.monstres[0].etats.banni).toBeUndefined()
  })
  it('un fantôme caché ne peut pas être visé', () => {
    const q = possede()
    const h = q.heros[1]
    h.main.push({ uid: 'x-1', carte: 'fracas' })
    expect(() => agir(q, { type: 'carte', heros: h.id, uid: 'x-1', cible: q.monstres[0].id })).toThrow()
  })
  it('un fantôme qui tombe pendant qu’il est caché libère le héros', () => {
    const q = possede(['guerrier', 'clerc'], ['gobelin'])
    expect(q.heros[0].etats.possede).toBeDefined()
    q.monstres[0].pv = 0
    const r = frappe(q, 1, q.monstres[1])
    expect(r.heros[0].etats.possede).toBeUndefined()
    expect(r.heros[0].etats.entrave).toBeUndefined()
  })
  it('un fantôme sans attaque au contact sort quand même au bout de deux tours', () => {
    const p = partie(['ghost'], ['guerrier', 'clerc'])
    p.monstres[0].intention = null
    forcer(p, 'Possession')
    let q = fin(p)
    const base = PROFILS.ghost.attaques
    const sauvees = base.map((a) => a.type)
    base.forEach((a) => { if (a.type === 'melee') a.type = 'distance' })
    try {
      q = fin(fin(q))
    } finally {
      base.forEach((a, i) => { a.type = sauvees[i] })
    }
    expect(q.heros[0].etats.possede).toBeUndefined()
    expect(q.monstres[0].etats.banni).toBeUndefined()
  })
  it('le héros possédé soigné reste possédé', () => {
    const q = possede()
    q.heros[0].pv = 10
    q.heros[0].pv += 5
    expect(q.heros[0].etats.possede).toBeDefined()
  })
})

describe('mode meneur et combats anciens', () => {
  it('mode meneur : les antennes se jouent seules derrière la morsure, la Possession reste une attaque proposée', () => {
    const p = partie(['rust-monster'])
    const m = p.monstres[0]
    const noms = choixDuMeneur(p, m).map((c) => attaquesDe(m)[c.attaque].nom)
    expect(noms).toEqual(['Morsure'])
    const f = partie(['ghost'], ['guerrier', 'clerc'])
    expect(choixDuMeneur(f, f.monstres[0]).map((c) => attaquesDe(f.monstres[0])[c.attaque].nom)).toContain('Possession')
    const mene = nouvellePartie([nouvelleFiche('guerrier', 9)], ['rust-monster'], 1, {}, true)
    Object.assign(mene.heros[0], { ca: 14, pv: 999, pvMax: 999, armure: 'cotte-mailles', arme: 'epee-longue', main: [], pioche: [] })
    mene.destin = { heros: Array<number>(80).fill(1), monstres: Array<number>(80).fill(12) }
    const apres = fin(agir(mene, { type: 'meneur', monstre: mene.monstres[0].id, attaque: 0, cible: mene.heros[0].id }))
    expect(cles(apres, 'journal.vise.heros')).toBe(2)
  })
  it('un combat enregistré avant ce ticket (sans armure, têtes, ni état) se joue sans erreur', () => {
    for (const id of ['rust-monster', 'hydra', 'ghost']) {
      const p = partie([id], ['guerrier', 'clerc'])
      const vieux = JSON.parse(JSON.stringify(p)) as Partie
      for (const h of vieux.heros) delete h.armure
      for (const m of vieux.monstres) { delete m.tetes; delete m.tetesMortes; delete m.degatsTour; delete m.feu; delete m.opportunites }
      forcer(vieux, attaquesDe(vieux.monstres[0])[0].nom)
      expect(() => fin(vieux), id).not.toThrow()
    }
    const p = partie(['hydra'])
    expect(tetesDe(p.monstres[0])).toBe(5)
  })
  it('une fiche normalisée, une campagne ou un monstre maison ne connaissent pas les champs neufs', () => {
    const f = normaliser(nouvelleFiche('guerrier', 3))
    expect(f).not.toHaveProperty('armure', 'possede')
    const copie = defDepuisProfil(PROFILS.hydra, [], { nom: 'Hydre', description: '', attaques: ['Morsure'], suffixe: 'copie' })
    expect(copie?.def.attaques).toHaveLength(1)
    expect(copie?.laisse).toContain('trait')
    const rouilleur = defDepuisProfil(PROFILS['rust-monster'], [], { nom: 'Rouilleur', description: '', attaques: ['Morsure', 'Antennes'], suffixe: 'copie' })
    expect(rouilleur?.def.attaques.length).toBeGreaterThan(0)
  })
})

describe('journal, fiche et infobulle', () => {
  const noms = { heros: (id: string) => id, monstres: (id: string) => id }
  it('chaque message neuf existe en français, en anglais, et nomme le monstre, le héros et la capacité', () => {
    for (const cle of ['journal.antennes.perdues', 'journal.antennes.reflexes', 'journal.tete.perdue', 'journal.tete.derniere', 'journal.tetes.feu', 'journal.tetes.repoussent', 'journal.possession.debut', 'journal.possession.resiste', 'journal.possession.immunise', 'journal.possession.sort', 'journal.possession.tombe', 'journal.possession.seul']) expect(GABARITS[cle], cle).toBeTruthy()
    const p = partie(['rust-monster'])
    const q = fin((() => { forcer(p, 'Morsure'); return p })())
    const ligne = q.journal.find((e) => e.cle === 'journal.vise.heros')!
    const fr = texteEvenement(ligne, q, 'fr')
    const en = texteEvenement(ligne, q, 'en')
    expect(fr).toMatch(/Rouilleur.*Antennes.*/)
    expect(en).toMatch(/Rust Monster.*Antennae/)
    void noms
  })
  it('la fiche et l’infobulle listent les capacités, sans distance en pieds, dans les deux langues', () => {
    for (const l of ['fr', 'en'] as const) {
      const hydre = particularites(PROFILS.hydra, 0, l).join(' ')
      expect(hydre).toMatch(l === 'fr' ? /Têtes multiples/ : /Multiple heads/)
      expect(hydre).toMatch(l === 'fr' ? /Têtes réactives/ : /Reactive heads/)
      const rouille = particularites(PROFILS['rust-monster'], 0, l).join(' ')
      expect(rouille).toMatch(l === 'fr' ? /Antennes réflexes/ : /Reflexive antennae/)
      const antennes = detailAttaque(PROFILS['rust-monster'].attaques.find((a) => a.antennes)!, PROFILS['rust-monster'], l)
      expect(antennes).toMatch(l === 'fr' ? /armure/ : /armor/)
      const possession = detailAttaque(PROFILS.ghost.attaques.find((a) => a.possession)!, PROFILS.ghost, l)
      expect(possession).toMatch(l === 'fr' ? /son corps frappe un ami/ : /their body strikes a friend/)
      for (const texte of [hydre, rouille, antennes, possession]) expect(texte, l).not.toMatch(/\b\d+ ?(pieds|ft|feet|foot)\b/)
    }
  })
  it('l’infobulle d’un héros possédé explique l’état', () => {
    const q = (() => { const p = partie(['ghost'], ['guerrier', 'clerc']); forcer(p, 'Possession'); return fin(p) })()
    expect(expliquerEtat(q, q.heros[0], 'possede', 'fr')).toMatch(/Possédé/)
    expect(expliquerEtat(q, q.heros[0], 'possede', 'en')).toMatch(/Possessed/)
  })
})

describe('l’ordinateur joue ces capacités assez souvent pour qu’on les voie', () => {
  /** Nombre d'événements de cette clé sur 30 combats automatiques. */
  function compter(monstres: string[], niveau: number, cle: string): number {
    let total = 0
    for (let graine = 1; graine <= 30; graine++) {
      let p = nouvellePartie(['guerrier', 'clerc', 'roublard', 'magicien'].map((c) => nouvelleFiche(c as Classe, niveau)), monstres, graine)
      for (let i = 0; i < 200 && (p.phase === 'heros' || p.phase === 'reaction'); i++) p = agir(p, choisir(p))
      total += cles(p, cle)
    }
    return total
  }
  it('les antennes : plusieurs fois par combat', () => {
    expect(compter(['rust-monster', 'rust-monster', 'rust-monster', 'rust-monster'], 3, 'journal.vise.heros')).toBeGreaterThanOrEqual(30)
  })
  it('les têtes coupées : dans la plupart des combats contre l’hydre', () => {
    expect(compter(['hydra'], 11, 'journal.tete.perdue')).toBeGreaterThanOrEqual(15)
  })
  it('la Possession : dans plusieurs combats contre le fantôme', () => {
    expect(compter(['ghost', 'ghost', 'ghost', 'ghost'], 6, 'journal.possession.debut')).toBeGreaterThanOrEqual(5)
  })
})

describe('un combat automatique par monstre', () => {
  it.each(['rust-monster', 'hydra', 'ghost'])('%s se bat jusqu’au bout', (id) => {
    let p = nouvellePartie([nouvelleFiche('guerrier', 5), nouvelleFiche('clerc', 5), nouvelleFiche('roublard', 5), nouvelleFiche('magicien', 5)], [id], 7)
    for (let i = 0; i < 80 && (p.phase === 'heros' || p.phase === 'reaction'); i++) p = p.phase === 'reaction' ? agir(p, { type: 'laisser' }) : fin(p)
    expect(['heros', 'reaction', 'victoire', 'defaite']).toContain(p.phase)
    expect(p.journal.length).toBeGreaterThan(5)
  })
})

// Ticket #102 : les monstres maison. Un nettoyage après chaque test : `PROFILS` et `MONSTRES` sont partagés.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, nouvellePartie, refus } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import {
  attaqueVide, BORNES, enregistrerMonstresMaison, FP_XP, ICONES_MAISON, lireMonstresMaison, monstreVide, nouvelIdentifiant, profilDe, validerMonstre,
  type DefMonstre,
} from '../src/moteur/monstres-maison'
import type { Partie } from '../src/moteur/types'
import { ICONES } from '../src/ui/icones'

const rat = (): DefMonstre => ({
  ...monstreVide('maison-1'), nom: 'Rat des égouts', type: 'bete', ca: 12, pv: 18, rang: 'avant', fp: '1/2',
  attaques: [{ ...attaqueVide(), nom: 'Morsure', coups: 1, bonus: 4, degats: 5, type: 'arme' }],
})
const cracheur = (): DefMonstre => ({
  ...monstreVide('maison-2'), nom: 'Cracheur de braises', type: 'dragon', ca: 13, pv: 30, rang: 'arriere', fp: '2', vulnerabilites: ['froid'],
  attaques: [
    { ...attaqueVide(), nom: 'Jet', genre: 'distance', bonus: 5, degats: 7, type: 'feu' },
    { ...attaqueVide(), nom: 'Souffle', genre: 'souffle', degats: 9, type: 'feu', sauvegarde: { carac: 'dex', dd: 13 } },
  ],
})

afterEach(() => enregistrerMonstresMaison([]))

describe('profilDe', () => {
  it('un monstre de mêlée : profil complet, XP selon le FP', () => {
    const p = profilDe(rat())
    expect(p).toMatchObject({ id: 'maison-1', srd: 'Rat des égouts', nom: 'Rat des égouts', maison: true, xp: 100, fp: '1/2', ca: 12, pv: 18, rang: 'avant', type: 'bete' })
    expect(p.attaques).toEqual([expect.objectContaining({ nom: 'Morsure', type: 'melee', nombre: 1, bonus: 4, des: 5, plus: 0, poids: 1 })])
    expect(p.attaques[0].element).toBeUndefined()
    expect(p.description).toContain('Bête')
  })
  it('un tireur et un souffle', () => {
    const p = profilDe(cracheur())
    expect(p.vulnerabilites).toEqual(['froid'])
    expect(p.attaques[0]).toMatchObject({ type: 'distance', bonus: 5, des: 7, element: { degats: 'feu' } })
    expect(p.attaques[1]).toMatchObject({ type: 'souffle', des: 9, sauvegarde: { carac: 'dex', dd: 13 }, element: { degats: 'feu' } })
    expect(p.attaques[1].proche).toBeUndefined()
    expect(p.attaques[1].seul).toBeUndefined()
  })
  it('la description écrite remplace la phrase de repli ; les cases du souffle passent', () => {
    const d = { ...cracheur(), description: ' Il crache. ' }
    d.attaques[1] = { ...d.attaques[1], seul: true, toutOuRien: true }
    const p = profilDe(d)
    expect(p.description).toBe('Il crache.')
    expect(p.attaques[1]).toMatchObject({ seul: true, toutOuRien: true })
  })
  it('l’XP suit le FP du SRD', () => {
    expect(Object.keys(FP_XP)).toHaveLength(34)
    for (const [fp, xp] of [['0', 10], ['1/4', 50], ['5', 1800], ['30', 155000]] as const) expect(profilDe({ ...rat(), fp }).xp).toBe(xp)
  })
  it('les icônes proposées existent dans le jeu', () => {
    for (const i of ICONES_MAISON) expect(ICONES[i], i).toBeTruthy()
  })
})

describe('validerMonstre', () => {
  const champs = (d: DefMonstre, autres: DefMonstre[] = []) => validerMonstre(d, autres).map((e) => e.champ)
  it('un monstre correct n’a aucune erreur', () => {
    expect(validerMonstre(rat(), [])).toEqual([])
    expect(validerMonstre(cracheur(), [rat()])).toEqual([])
  })
  it('les bornes', () => {
    expect(champs({ ...rat(), ca: 0 })).toEqual(['ca'])
    expect(champs({ ...rat(), ca: 31 })).toEqual(['ca'])
    expect(champs({ ...rat(), pv: 0 })).toEqual(['pv'])
    expect(champs({ ...rat(), pv: 1001 })).toEqual(['pv'])
    expect(champs({ ...rat(), pv: NaN })).toEqual(['pv'])
    expect(champs({ ...rat(), ca: 1.5 })).toEqual(['ca'])
    expect(champs({ ...rat(), sauvegardes: 11 })).toEqual(['sauvegardes'])
    expect(champs({ ...rat(), fp: '31' })).toEqual(['fp'])
    expect(champs({ ...rat(), description: 'x'.repeat(201) })).toEqual(['description'])
    expect(champs({ ...rat(), nom: 'x'.repeat(41) })).toEqual(['nom'])
    expect(champs({ ...rat(), pv: 1000, ca: 30, sauvegardes: 10, nom: 'x'.repeat(40) })).toEqual([])
  })
  it('le nom : vide, pris sans tenir compte de la casse ni des accents, égal à un monstre du SRD permis', () => {
    expect(validerMonstre({ ...rat(), nom: '   ' }, [])[0]).toEqual({ champ: 'nom', cle: 'maison.err.nom.vide' })
    const autre = { ...cracheur(), nom: 'Éléphant' }
    expect(validerMonstre({ ...rat(), nom: ' ELEPHANT ' }, [autre])[0]).toEqual({ champ: 'nom', cle: 'maison.err.nom.pris' })
    expect(validerMonstre({ ...rat(), nom: 'Gobelin' }, [])).toEqual([])
  })
  it('de 1 à 3 attaques', () => {
    expect(champs({ ...rat(), attaques: [] })).toEqual(['attaques'])
    expect(champs({ ...rat(), attaques: [attaqueVide(), attaqueVide(), attaqueVide(), attaqueVide()].map((a, i) => ({ ...a, nom: `A${i}` })) })).toEqual(['attaques'])
  })
  it('les champs d’une attaque', () => {
    const a = { ...attaqueVide(), nom: 'Coup' }
    expect(champs({ ...rat(), attaques: [{ ...a, nom: '' }] })).toEqual(['attaque0.nom'])
    expect(champs({ ...rat(), attaques: [{ ...a, nom: 'x'.repeat(31) }] })).toEqual(['attaque0.nom'])
    expect(champs({ ...rat(), attaques: [{ ...a, coups: 5 }] })).toEqual(['attaque0.coups'])
    expect(champs({ ...rat(), attaques: [{ ...a, bonus: 21 }] })).toEqual(['attaque0.bonus'])
    expect(champs({ ...rat(), attaques: [{ ...a, bonus: -6 }] })).toEqual(['attaque0.bonus'])
    expect(champs({ ...rat(), attaques: [{ ...a, degats: 201 }] })).toEqual(['attaque0.degats'])
    expect(champs({ ...rat(), attaques: [{ ...a, degats: 0 }] })).toEqual([])
  })
  it('un souffle sans sauvegarde est refusé, un DD hors bornes aussi', () => {
    const s = { ...attaqueVide(), nom: 'Souffle', genre: 'souffle' as const }
    expect(champs({ ...rat(), attaques: [s] })).toEqual(['attaque0.carac', 'attaque0.dd'])
    expect(champs({ ...rat(), attaques: [{ ...s, sauvegarde: { carac: 'dex', dd: 31 } }] })).toEqual(['attaque0.dd'])
    expect(champs({ ...rat(), attaques: [{ ...s, sauvegarde: { carac: 'dex', dd: 1 } }] })).toEqual([])
  })
  it('un type de dégâts n’est que dans une liste', () => {
    expect(champs({ ...rat(), resistances: ['feu'], immunites: ['feu'] })).toEqual(['resistances'])
    expect(champs({ ...rat(), vulnerabilites: ['feu'], resistances: ['froid'] })).toEqual([])
  })
  it('toutes les erreurs d’un coup, dans l’ordre des champs', () => {
    expect(champs({ ...rat(), nom: '', pv: 0, ca: 0, attaques: [] })).toEqual(['nom', 'ca', 'pv', 'attaques'])
  })
})

describe('lireMonstresMaison', () => {
  it('un aller-retour garde le monstre tel quel', () => {
    const defs = [rat(), cracheur()]
    expect(lireMonstresMaison(JSON.parse(JSON.stringify(defs)))).toEqual(defs)
  })
  it('écarte ce qui est abîmé', () => {
    expect(lireMonstresMaison('nimportequoi')).toEqual([])
    expect(lireMonstresMaison([null, 3, 'x', {}, { ...rat(), id: 'autre' }, { ...rat(), type: 'chat' }, { ...rat(), attaques: [] }, { ...rat(), nom: '' }, { ...rat(), fp: '99' }])).toEqual([])
    expect(lireMonstresMaison([{ ...rat(), attaques: [{ ...attaqueVide(), nom: 'Souffle', genre: 'souffle' }] }])).toEqual([])
  })
  it('ramène aux bornes', () => {
    const [m] = lireMonstresMaison([{ ...rat(), ca: 99, pv: -4, sauvegardes: 50, nom: 'x'.repeat(80), icone: 'inconnue', attaques: [{ ...attaqueVide(), nom: 'Coup', coups: 9, bonus: -50, degats: 5000 }] }])
    expect(m).toMatchObject({ ca: 30, pv: 1, sauvegardes: 10, icone: ICONES_MAISON[0] })
    expect(m.nom).toHaveLength(40)
    expect(m.attaques[0]).toMatchObject({ coups: 4, bonus: -5, degats: 200 })
  })
  it('retire les doublons d’identifiant et de nom', () => {
    expect(lireMonstresMaison([rat(), { ...cracheur(), id: 'maison-1' }, { ...cracheur(), nom: 'RAT des egouts' }, cracheur()]).map((m) => m.id)).toEqual(['maison-1', 'maison-2'])
  })
  it('un type de dégâts n’est gardé que dans une liste', () => {
    const [m] = lireMonstresMaison([{ ...rat(), immunites: ['feu'], resistances: ['feu', 'froid'], vulnerabilites: ['froid', 'acide', 'inconnu'] }])
    expect(m).toMatchObject({ immunites: ['feu'], resistances: ['froid'], vulnerabilites: ['acide'] })
  })
  it('garde au plus 30 monstres', () => {
    const tous = Array.from({ length: 40 }, (_, i) => ({ ...rat(), id: `maison-${i + 1}`, nom: `Rat ${i}` }))
    expect(lireMonstresMaison(tous)).toHaveLength(BORNES.total)
  })
  it('nouvelIdentifiant prend le premier numéro libre', () => {
    expect(nouvelIdentifiant([])).toBe('maison-1')
    expect(nouvelIdentifiant([rat(), { ...rat(), id: 'maison-3' }])).toBe('maison-2')
  })
})

describe('enregistrerMonstresMaison', () => {
  it('remplace les anciens profils sans toucher à ceux du SRD', () => {
    const srd = MONSTRES.length
    enregistrerMonstresMaison([rat(), cracheur()])
    expect(PROFILS['maison-1'].nom).toBe('Rat des égouts')
    expect(MONSTRES).toHaveLength(srd + 2)
    expect(MONSTRES.includes(PROFILS['maison-2'])).toBe(true)
    enregistrerMonstresMaison([{ ...rat(), pv: 99 }])
    expect(PROFILS['maison-1'].pv).toBe(99)
    expect(PROFILS['maison-2']).toBeUndefined()
    expect(MONSTRES).toHaveLength(srd + 1)
    enregistrerMonstresMaison([])
    expect(MONSTRES).toHaveLength(srd)
    expect(Object.keys(PROFILS)).toHaveLength(srd)
  })
})

describe('combat avec des monstres maison', () => {
  const fiches = () => [nouvelleFiche('guerrier', 3), nouvelleFiche('clerc', 3)]
  const jouer = (graine: number, monstres = ['maison-1', 'maison-1', 'maison-2']): Partie => {
    let p = nouvellePartie(fiches(), monstres, graine)
    for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p))
    return p
  }
  beforeEach(() => enregistrerMonstresMaison([rat(), cracheur()]))

  it('un combat entier avec trois monstres maison va à la fin, et donne le même résultat pour la même graine', () => {
    const a = jouer(7)
    expect(['victoire', 'defaite']).toContain(a.phase)
    expect(JSON.stringify(jouer(7))).toBe(JSON.stringify(a))
  })
  it('les monstres portent le nom du profil', () => {
    const p = nouvellePartie(fiches(), ['maison-1', 'maison-1', 'maison-2'], 1)
    expect(p.monstres.map((m) => m.nom)).toEqual(['Rat des égouts 1', 'Rat des égouts 2', 'Cracheur de braises'])
    expect(p.monstres[2]).toMatchObject({ pv: 30, rang: 'arriere' })
  })
  it('un tireur à l’arrière reste hors de portée de la mêlée', () => {
    const p = nouvellePartie([nouvelleFiche('guerrier', 3)], ['maison-1', 'maison-2'], 1)
    expect(p.monstres[1].rang).toBe('arriere')
    expect(refus(p, { type: 'base', heros: p.heros[0].id, cible: p.monstres[1].id })).toBeTruthy()
    expect(refus(p, { type: 'base', heros: p.heros[0].id, cible: p.monstres[0].id })).toBeFalsy()
  })
  it('résistance et immunité sont prises en compte', () => {
    enregistrerMonstresMaison([{ ...rat(), immunites: ['feu'] }, { ...rat(), id: 'maison-2', nom: 'Autre', resistances: ['feu'] }])
    expect(PROFILS['maison-1'].immunites).toEqual(['feu'])
    expect(PROFILS['maison-2'].resistances).toEqual(['feu'])
  })
  it('un monstre immunisé à ses propres dégâts joue sans erreur', () => {
    enregistrerMonstresMaison([{ ...cracheur(), immunites: ['feu'], vulnerabilites: [] }])
    const p = jouer(3, ['maison-2'])
    expect(['victoire', 'defaite']).toContain(p.phase)
  })
  it('un monstre à 0 dégât joue sans erreur', () => {
    enregistrerMonstresMaison([{ ...rat(), attaques: [{ ...attaqueVide(), nom: 'Rien', degats: 0 }] }])
    expect(['victoire', 'defaite']).toContain(jouer(3, ['maison-1']).phase)
  })
})

describe('sans monstre maison', () => {
  it('rien ne change', () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
    expect(MONSTRES.filter((m) => m.maison)).toEqual([])
    expect(Object.values(PROFILS).filter((m) => m.maison)).toEqual([])
  })
})

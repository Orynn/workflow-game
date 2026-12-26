// Ticket #129 : la sauvegarde dans un fichier — exporter et importer ses héros, ses cartes et ses monstres maison.
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CARTES } from '../src/moteur/cartes'
import { carteVide, enregistrerCartesMaison, type DefCarte } from '../src/moteur/cartes-maison'
import { nouvelleFiche } from '../src/moteur/fiches'
import { attaqueVide, enregistrerMonstresMaison, monstreVide, type DefMonstre } from '../src/moteur/monstres-maison'
import { exporter, fusionner, lirePartage, TAILLE_MAX, type Creations, type Partage } from '../src/moteur/partage'
import type { RencontreMaison } from '../src/moteur/rencontres-maison'
import type { Fiche } from '../src/moteur/types'
import { vueOptions } from '../src/ui/accueil'
import { FICHES_MAX, charger, sauver, type Reglages } from '../src/ui/stockage'
import { dictionnaire } from '../src/ui/textes'
import { vueAccueil } from './tous-ecrans'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})
afterEach(() => {
  vi.unstubAllGlobals()
  enregistrerCartesMaison([])
  enregistrerMonstresMaison([])
})

const carte = (n: number, nom = `Carte ${n}`): DefCarte => ({ ...carteVide(`maison-carte-${n}`), nom })
const monstre = (n: number, nom = `Monstre ${n}`): DefMonstre => ({ ...monstreVide(`maison-${n}`), nom, attaques: [{ ...attaqueVide(), nom: 'Morsure', degats: 5 }] })
const vide = (): Creations => ({ fiches: [], cartesMaison: [], monstresMaison: [], rencontresMaison: [] })
const rencontre = (n: number, nom: string, monstres: string[]): RencontreMaison => ({ id: `maison-rencontre-${n}`, nom, monstres })
let compteur = 0
const nouvelId = () => `p-${++compteur}`
const fusion = (a: Creations, p: Partage, max = FICHES_MAX) => fusionner(a, p, nouvelId, max)
const lire = (p: unknown) => {
  const l = lirePartage(typeof p === 'string' ? p : JSON.stringify(p))
  if (!l.ok) throw new Error(l.raison)
  return l.partage
}
const raison = (texte: string) => {
  const l = lirePartage(texte)
  return l.ok ? 'ok' : l.raison
}
/** Un héros qui porte des cartes maison. */
const heros = (id: string, cartes: string[], classe: 'guerrier' | 'magicien' = 'guerrier'): Fiche => {
  enregistrerCartesMaison([carte(1), carte(2), carte(3), carte(4), carte(5)])
  return { ...nouvelleFiche(classe), id, nom: `Héros ${id}`, cartesMaison: cartes }
}

describe('exporter', () => {
  it('ne contient que le jeu, la version, les fiches, les cartes et les monstres', () => {
    const r = { ...charger() }
    const p = exporter(r)
    expect(Object.keys(p).sort()).toEqual(['cartesMaison', 'fiches', 'jeu', 'monstresMaison', 'rencontresMaison', 'version'])
    expect(p.jeu).toBe('lames-et-destin')
    expect(p.version).toBe(1)
    const texte = JSON.stringify(p)
    for (const mot of ['"partie"', '"campagne"', '"touches"', '"depart"', '"sons"', '"langue"']) expect(texte).not.toContain(mot)
  })
  it('une sauvegarde sans héros créé est permise : les fiches de départ partent', () => {
    expect(exporter(charger()).fiches.length).toBeGreaterThan(0)
  })
})

describe('lirePartage : les fichiers refusés', () => {
  it('fichier vide, ou pas du JSON', () => {
    expect(raison('')).toBe('json')
    expect(raison('pas du json {')).toBe('json')
    expect(raison('\u0000\u0001\u0002')).toBe('json')
  })
  it('un autre jeu, ou un JSON qui n’est pas un objet', () => {
    expect(raison(JSON.stringify({ jeu: 'autre', version: 1, fiches: [] }))).toBe('jeu')
    expect(raison('null')).toBe('jeu')
    expect(raison('[1,2]')).toBe('jeu')
    expect(raison('42')).toBe('jeu')
  })
  it('une version plus récente', () => {
    expect(raison(JSON.stringify({ jeu: 'lames-et-destin', version: 2, fiches: [nouvelleFiche('guerrier')] }))).toBe('version')
  })
  it('plus de 2 Mo', () => {
    expect(raison(' '.repeat(TAILLE_MAX + 1))).toBe('taille')
  })
  it('un fichier du jeu sans rien à reprendre', () => {
    expect(raison(JSON.stringify({ jeu: 'lames-et-destin', version: 1, fiches: [], cartesMaison: [], monstresMaison: [] }))).toBe('vide')
    expect(raison(JSON.stringify({ jeu: 'lames-et-destin', version: 1 }))).toBe('vide')
  })
})

describe('lirePartage : un fichier édité à la main', () => {
  it('types faux, null et objets à la place des tableaux : aucune exception, rien d’accepté', () => {
    const base = { jeu: 'lames-et-destin', version: 1 }
    const abimes: unknown[] = [
      { ...base, fiches: {}, cartesMaison: {}, monstresMaison: {} },
      { ...base, fiches: null, cartesMaison: null, monstresMaison: null },
      { ...base, fiches: 'x', cartesMaison: 3, monstresMaison: true },
      { ...base, fiches: [null, 1, 'a', [], { classe: 'dragon' }, { classe: null }, { classe: ['guerrier'] }], cartesMaison: [null, 1, {}, { id: 3 }], monstresMaison: [null, [], { id: 'maison-1' }] },
    ]
    for (const a of abimes) expect(raison(JSON.stringify(a))).toBe('vide')
  })
  it('une fiche aux valeurs fausses est ramenée dans les bornes par `normaliser`', () => {
    const p = lire({ jeu: 'lames-et-destin', version: 1, fiches: [{ classe: 'guerrier', niveau: 99, pvMax: 'beaucoup', mods: null, sorts: 4, nom: 12, id: 'Pas Valide!' }] })
    expect(p.fiches).toHaveLength(1)
    expect(p.fiches[0].niveau).toBe(20)
    expect(p.fiches[0].id).toBe('guerrier')
    expect(typeof p.fiches[0].nom).toBe('string')
  })
  it('une carte ou un monstre abîmé est écarté', () => {
    const p = lire({ jeu: 'lames-et-destin', version: 1, cartesMaison: [carte(1), { ...carte(2), modele: 'inconnu' }, { ...carte(3), nom: '' }], monstresMaison: [monstre(1), { ...monstre(2), type: 'dragonnet' }, { ...monstre(3), attaques: [] }] })
    expect(p.cartesMaison.map((c) => c.id)).toEqual(['maison-carte-1'])
    expect(p.monstresMaison.map((m) => m.id)).toEqual(['maison-1'])
  })
  it('un fichier sans carte ni monstre, avec des héros, est repris', () => {
    const p = lire({ jeu: 'lames-et-destin', version: 1, fiches: [nouvelleFiche('magicien')] })
    expect(p.fiches).toHaveLength(1)
    expect(p.cartesMaison).toEqual([])
  })
})

describe('fusionner : aller-retour et nouveaux identifiants', () => {
  it('exporter, relire puis fusionner dans une sauvegarde vide redonne les mêmes éléments, aux identifiants près', () => {
    const source: Creations = { fiches: [heros('h1', ['maison-carte-2', 'maison-carte-5']), heros('h2', [], 'magicien')], cartesMaison: [carte(2, 'Éclair'), carte(5, 'Coup')], monstresMaison: [monstre(4, 'Ogre')], rencontresMaison: [] }
    enregistrerCartesMaison(source.cartesMaison)
    const texte = JSON.stringify(exporter(source))
    enregistrerCartesMaison([])
    const { reglages, bilan } = fusion(vide(), lire(texte))
    expect(bilan).toEqual({ heros: 2, cartes: 2, monstres: 1, herosLaisses: 0, cartesLaissees: 0, monstresLaisses: 0, nomsPris: 0, rencontres: 0, rencontresLaissees: 0 })
    expect(reglages.cartesMaison.map((c) => ({ ...c, id: '' }))).toEqual(source.cartesMaison.map((c) => ({ ...c, id: '' })))
    expect(reglages.monstresMaison.map((m) => ({ ...m, id: '' }))).toEqual(source.monstresMaison.map((m) => ({ ...m, id: '' })))
    expect(reglages.fiches.map((f) => ({ ...f, id: '', cartesMaison: undefined }))).toEqual(source.fiches.map((f) => ({ ...f, id: '', cartesMaison: undefined })))
    // Les cartes du héros suivent le changement d'identifiant.
    expect(reglages.cartesMaison.map((c) => c.id)).toEqual(['maison-carte-1', 'maison-carte-2'])
    expect(reglages.fiches[0].cartesMaison).toEqual(['maison-carte-1', 'maison-carte-2'])
    expect(reglages.monstresMaison[0].id).toBe('maison-1')
    expect(reglages.fiches.map((f) => f.id)).toEqual(['p-' + (compteur - 1), 'p-' + compteur])
    for (const id of reglages.fiches[0].cartesMaison!) expect(CARTES[id].maison).toBe(true)
  })
  it('ajoute sans rien supprimer ni remplacer, avec des identifiants libres', () => {
    const actuel: Creations = { fiches: [{ ...nouvelleFiche('clerc'), id: 'a' }], cartesMaison: [carte(1, 'Ancienne'), carte(3, 'Autre')], monstresMaison: [monstre(1, 'Vieux'), monstre(2, 'Loup noir')], rencontresMaison: [] }
    enregistrerCartesMaison(actuel.cartesMaison)
    const fichier = lire({ ...exporter({ fiches: [heros('h', ['maison-carte-1'])], cartesMaison: [carte(1, 'Nouvelle')], monstresMaison: [monstre(1, 'Neuf')], rencontresMaison: [] }) })
    const { reglages, bilan } = fusion(actuel, fichier)
    expect(bilan).toMatchObject({ heros: 1, cartes: 1, monstres: 1 })
    expect(reglages.cartesMaison.map((c) => [c.id, c.nom])).toEqual([['maison-carte-1', 'Ancienne'], ['maison-carte-3', 'Autre'], ['maison-carte-2', 'Nouvelle']])
    expect(reglages.monstresMaison.map((m) => [m.id, m.nom])).toEqual([['maison-1', 'Vieux'], ['maison-2', 'Loup noir'], ['maison-3', 'Neuf']])
    expect(reglages.fiches[0].id).toBe('a')
    expect(reglages.fiches[1].cartesMaison).toEqual(['maison-carte-2'])
    // L'actuel n'est pas modifié.
    expect(actuel.cartesMaison).toHaveLength(2)
    expect(actuel.fiches).toHaveLength(1)
  })
  it('une carte citée par un héros mais absente du fichier est retirée de sa liste', () => {
    const f = heros('h', ['maison-carte-1', 'maison-carte-9'])
    const p = lire({ jeu: 'lames-et-destin', version: 1, fiches: [f], cartesMaison: [carte(1, 'Seule')] })
    enregistrerCartesMaison([])
    expect(fusion(vide(), p).reglages.fiches[0].cartesMaison).toEqual(['maison-carte-1'])
    const sans = lire({ jeu: 'lames-et-destin', version: 1, fiches: [f] })
    expect(fusion(vide(), sans).reglages.fiches[0].cartesMaison).toBeUndefined()
  })
  it('un identifiant de héros du fichier en double ou déjà pris reçoit tout de même un nouvel identifiant', () => {
    const actuel: Creations = { fiches: [{ ...nouvelleFiche('guerrier'), id: 'p-100' }], cartesMaison: [], monstresMaison: [], rencontresMaison: [] }
    const f = { ...nouvelleFiche('guerrier'), id: 'p-100' }
    const { reglages } = fusion(actuel, lire({ ...exporter({ ...vide(), fiches: [f, f] }) }), FICHES_MAX)
    expect(new Set(reglages.fiches.map((x) => x.id)).size).toBe(3)
  })
  it('importer deux fois le même fichier : héros en double, cartes et monstres refusés par leur nom', () => {
    const source: Creations = { fiches: [heros('h', ['maison-carte-1'])], cartesMaison: [carte(1, 'Éclair')], monstresMaison: [monstre(1, 'Ogre')], rencontresMaison: [] }
    const p = lire(exporter(source))
    const un = fusion(vide(), p)
    const deux = fusion(un.reglages, p)
    expect(deux.bilan).toEqual({ heros: 1, cartes: 0, monstres: 0, herosLaisses: 0, cartesLaissees: 0, monstresLaisses: 0, nomsPris: 2, rencontres: 0, rencontresLaissees: 0 })
    expect(deux.reglages.fiches).toHaveLength(2)
    // La carte est déjà là, identique : le second héros la garde aussi.
    expect(deux.reglages.fiches[1].cartesMaison).toEqual([un.reglages.cartesMaison[0].id])
    expect(deux.reglages.cartesMaison).toHaveLength(1)
  })
})

describe('fusionner : noms et limites', () => {
  it('même nom mais carte différente : le héros importé ne prend pas celle qui est déjà là', () => {
    const f = heros('h', ['maison-carte-1'])
    const p = lire(exporter({ ...vide(), fiches: [f], cartesMaison: [carte(1, 'Coup')] }))
    const { reglages } = fusion({ ...vide(), cartesMaison: [{ ...carte(1, 'Coup'), description: 'Une autre' }] }, p)
    expect(reglages.fiches[0].cartesMaison).toBeUndefined()
    expect(reglages.cartesMaison).toHaveLength(1)
  })
  it('un nom déjà pris (sans accents ni majuscules) n’est pas repris, et la carte quitte la liste du héros', () => {
    const actuel: Creations = { fiches: [], cartesMaison: [carte(1, 'Éclair')], monstresMaison: [monstre(1, 'Éléphant')], rencontresMaison: [] }
    const f = heros('h', ['maison-carte-1', 'maison-carte-2'])
    const p = lire(exporter({ fiches: [f], cartesMaison: [carte(1, 'ECLAIR'), carte(2, 'Coup')], monstresMaison: [monstre(1, 'elephant'), monstre(2, 'Ours')], rencontresMaison: [] }))
    const { reglages, bilan } = fusion(actuel, p)
    expect(bilan).toMatchObject({ cartes: 1, monstres: 1, nomsPris: 2 })
    expect(reglages.cartesMaison.map((c) => c.nom)).toEqual(['Éclair', 'Coup'])
    expect(reglages.fiches[0].cartesMaison).toEqual(['maison-carte-2'])
  })
  it('deux cartes du fichier avec le même nom : une seule est reprise', () => {
    const p = lire({ jeu: 'lames-et-destin', version: 1, cartesMaison: [carte(1, 'Coup'), carte(2, 'coup'), carte(3, 'Autre')] })
    expect(fusion(vide(), p).reglages.cartesMaison.map((c) => c.nom)).toEqual(['Coup', 'Autre'])
  })
  it('camp plein : les héros en trop sont laissés de côté et comptés', () => {
    const actuel: Creations = { fiches: Array.from({ length: FICHES_MAX - 1 }, (_, i) => ({ ...nouvelleFiche('guerrier'), id: `a-${i}` })), cartesMaison: [], monstresMaison: [], rencontresMaison: [] }
    const f = nouvelleFiche('magicien')
    const { reglages, bilan } = fusion(actuel, lire(exporter({ ...vide(), fiches: [f, f, f] })))
    expect(reglages.fiches).toHaveLength(FICHES_MAX)
    expect(bilan).toMatchObject({ heros: 1, herosLaisses: 2 })
    expect(fusion({ ...actuel, fiches: reglages.fiches }, lire(exporter({ ...vide(), fiches: [f] }))).bilan).toMatchObject({ heros: 0, herosLaisses: 1 })
  })
  it('30 cartes et 30 monstres au plus : le reste est laissé de côté et compté', () => {
    const actuel: Creations = { fiches: [], cartesMaison: Array.from({ length: 29 }, (_, i) => carte(i + 1, `Ancienne ${i}`)), monstresMaison: Array.from({ length: 30 }, (_, i) => monstre(i + 1, `Vieux ${i}`)), rencontresMaison: [] }
    const p = lire(exporter({ fiches: [], cartesMaison: [carte(1, 'N1'), carte(2, 'N2'), carte(3, 'N3')], monstresMaison: [monstre(1, 'M1'), monstre(2, 'M2')], rencontresMaison: [] }))
    const { reglages, bilan } = fusion(actuel, p)
    expect(reglages.cartesMaison).toHaveLength(30)
    expect(reglages.monstresMaison).toHaveLength(30)
    expect(bilan).toMatchObject({ cartes: 1, cartesLaissees: 2, monstres: 0, monstresLaisses: 2, nomsPris: 0 })
    expect(new Set(reglages.cartesMaison.map((c) => c.id)).size).toBe(30)
  })
  it('un fichier de plus de 30 cartes est borné à la lecture, comme la sauvegarde du navigateur', () => {
    const p = lire({ jeu: 'lames-et-destin', version: 1, cartesMaison: Array.from({ length: 40 }, (_, i) => carte(i + 1)) })
    expect(p.cartesMaison).toHaveLength(30)
  })
})

describe('les rencontres maison dans le fichier (ticket #137)', () => {
  const avec = (rencontres: RencontreMaison[], monstres: DefMonstre[] = []): Creations => ({ ...vide(), monstresMaison: monstres, rencontresMaison: rencontres })
  const boss = () => avec([rencontre(1, 'Le pont des gobelins', ['ogre', 'gobelin', 'gobelin']), rencontre(2, 'Mon boss', ['maison-7', 'gobelin'])], [monstre(7, 'Ogre (copie)')])

  it('le fichier exporté a toujours la clé, vide s’il n’y a rien ; version 1', () => {
    expect(exporter(vide()).rencontresMaison).toEqual([])
    expect(JSON.parse(JSON.stringify(exporter(boss()))).version).toBe(1)
    expect(exporter(boss()).rencontresMaison).toHaveLength(2)
  })
  it('un ancien fichier sans la clé, ou avec une clé abîmée, s’importe comme avant', () => {
    const base = { jeu: 'lames-et-destin', version: 1, fiches: [nouvelleFiche('magicien')] }
    expect(lire(base).rencontresMaison).toEqual([])
    for (const faux of [{}, 'x', 3, null, true]) expect(lire({ ...base, rencontresMaison: faux }).rencontresMaison).toEqual([])
    const { bilan } = fusion(vide(), lire(base))
    expect(bilan).toMatchObject({ heros: 1, rencontres: 0, rencontresLaissees: 0 })
  })
  it('relecture prudente : entrée sans nom, troupe ramenée à 8, identifiant inconnu retiré', () => {
    const p = lire({ jeu: 'lames-et-destin', version: 1, rencontresMaison: [null, 4, { monstres: ['ogre'] }, rencontre(1, 'Grande', Array(12).fill('gobelin')), rencontre(2, 'Inconnu', ['ogre', 'dragon-inconnu', 'maison-3'])] })
    expect(p.rencontresMaison.map((x) => [x.nom, x.monstres.length])).toEqual([['Grande', 8], ['Inconnu', 1]])
  })
  it('un identifiant maison d’ici n’est pas pris pour un monstre du fichier', () => {
    enregistrerMonstresMaison([monstre(1, 'Local')])
    expect(raison(JSON.stringify({ jeu: 'lames-et-destin', version: 1, rencontresMaison: [rencontre(1, 'Fantôme', ['maison-1'])] }))).toBe('vide')
  })
  it('un fichier qui ne contient que des rencontres du SRD est accepté', () => {
    expect(raison(JSON.stringify({ jeu: 'lames-et-destin', version: 1, rencontresMaison: [rencontre(1, 'Loups', ['loup', 'loup'])] }))).toBe('ok')
    expect(raison(JSON.stringify({ jeu: 'lames-et-destin', version: 1, rencontresMaison: [rencontre(1, 'Rien', ['dragon-inconnu'])] }))).toBe('vide')
  })
  it('aller-retour dans une sauvegarde vide : mêmes rencontres, même ordre, « Mon boss » cite le nouveau monstre', () => {
    const { reglages, bilan } = fusion(vide(), lire(JSON.stringify(exporter(boss()))))
    expect(bilan).toMatchObject({ monstres: 1, rencontres: 2, rencontresLaissees: 0 })
    expect(reglages.rencontresMaison.map((x) => [x.id, x.nom, x.monstres])).toEqual([['maison-rencontre-1', 'Le pont des gobelins', ['ogre', 'gobelin', 'gobelin']], ['maison-rencontre-2', 'Mon boss', ['maison-1', 'gobelin']]])
  })
  it('le monstre change d’identifiant : la rencontre suit', () => {
    const actuel = avec([], [monstre(1, 'Vieux'), monstre(2, 'Autre')])
    const { reglages } = fusion(actuel, lire(exporter(boss())))
    expect(reglages.monstresMaison.map((m) => m.id)).toEqual(['maison-1', 'maison-2', 'maison-3'])
    expect(reglages.rencontresMaison[1].monstres).toEqual(['maison-3', 'gobelin'])
  })
  it('ajoute après les rencontres existantes, sans rien supprimer, avec de nouveaux identifiants', () => {
    const actuel = avec([rencontre(1, 'Ancienne', ['loup']), rencontre(3, 'Autre', ['ogre'])])
    const { reglages, bilan } = fusion(actuel, lire(exporter(boss())))
    expect(reglages.rencontresMaison.map((x) => [x.id, x.nom])).toEqual([['maison-rencontre-1', 'Ancienne'], ['maison-rencontre-3', 'Autre'], ['maison-rencontre-2', 'Le pont des gobelins'], ['maison-rencontre-4', 'Mon boss']])
    expect(bilan.rencontres).toBe(2)
    expect(actuel.rencontresMaison).toHaveLength(2)
  })
  it('monstre déjà là et identique : la rencontre cite celui qui est là', () => {
    // Le monstre d'ici est relu comme le fait la sauvegarde du navigateur.
    const actuel = avec([], lire(exporter(avec([], [monstre(5, 'Ogre (copie)')]))).monstresMaison)
    const { reglages, bilan } = fusion(actuel, lire(exporter(boss())))
    expect(bilan).toMatchObject({ monstres: 0, nomsPris: 1, rencontres: 2 })
    expect(reglages.rencontresMaison[1].monstres).toEqual(['maison-5', 'gobelin'])
  })
  it('monstre de même nom mais différent : retiré de la troupe', () => {
    const autre = { ...monstre(5, 'Ogre (copie)'), pv: 99 }
    const { reglages, bilan } = fusion(avec([], [autre]), lire(exporter(boss())))
    expect(bilan).toMatchObject({ monstres: 0, nomsPris: 1, rencontres: 2 })
    expect(reglages.rencontresMaison[1].monstres).toEqual(['gobelin'])
    expect(reglages.monstresMaison).toEqual([autre])
  })
  it('liste de 30 monstres pleine : le monstre est retiré de la troupe', () => {
    const pleins = Array.from({ length: 30 }, (_, i) => monstre(i + 1, `Vieux ${i}`))
    const { reglages, bilan } = fusion(avec([], pleins), lire(exporter(boss())))
    expect(bilan).toMatchObject({ monstresLaisses: 1, rencontres: 2 })
    expect(reglages.rencontresMaison[1].monstres).toEqual(['gobelin'])
  })
  it('une rencontre vidée est écartée et comptée', () => {
    const p = lire(exporter(avec([rencontre(1, 'Que lui', ['maison-7']), rencontre(2, 'Ok', ['loup'])], [monstre(7, 'Ogre (copie)')])))
    const autre = { ...monstre(5, 'Ogre (copie)'), pv: 99 }
    const { reglages, bilan } = fusion(avec([], [autre]), p)
    expect(reglages.rencontresMaison.map((x) => x.nom)).toEqual(['Ok'])
    expect(bilan).toMatchObject({ rencontres: 1, rencontresLaissees: 1 })
  })
  it('un nom déjà pris (casse et accents) est laissé de côté, sans rien remplacer', () => {
    const actuel = avec([rencontre(1, 'Épreuve', ['loup'])])
    const p = lire(exporter(avec([rencontre(1, 'EPREUVE', ['ogre']), rencontre(2, 'Neuve', ['ogre'])])))
    const { reglages, bilan } = fusion(actuel, p)
    expect(reglages.rencontresMaison.map((x) => [x.nom, x.monstres])).toEqual([['Épreuve', ['loup']], ['Neuve', ['ogre']]])
    expect(bilan).toMatchObject({ rencontres: 1, rencontresLaissees: 1 })
  })
  it('20 rencontres au plus : le reste est laissé de côté et compté', () => {
    const actuel = avec(Array.from({ length: 19 }, (_, i) => rencontre(i + 1, `R${i}`, ['loup'])))
    const p = lire(exporter(avec([rencontre(1, 'N1', ['loup']), rencontre(2, 'N2', ['loup']), rencontre(3, 'N3', ['loup'])])))
    const { reglages, bilan } = fusion(actuel, p)
    expect(reglages.rencontresMaison).toHaveLength(20)
    expect(bilan).toMatchObject({ rencontres: 1, rencontresLaissees: 2 })
    expect(new Set(reglages.rencontresMaison.map((x) => x.id)).size).toBe(20)
  })
  it('le même fichier importé deux fois : rien n’est ajouté, tout est compté', () => {
    const p = lire(exporter(boss()))
    const un = fusion(vide(), p)
    const deux = fusion(un.reglages, p)
    expect(deux.bilan).toMatchObject({ monstres: 0, rencontres: 0, rencontresLaissees: 2 })
    expect(deux.reglages.rencontresMaison).toEqual(un.reglages.rencontresMaison)
  })
  it('une troupe de 8 monstres, doublons compris, garde son ordre ; un nom avec < et & reste tel quel', () => {
    const troupe = ['ogre', 'gobelin', 'gobelin', 'loup', 'ogre', 'gobelin', 'loup', 'gobelin']
    const { reglages } = fusion(vide(), lire(exporter(avec([rencontre(1, 'A<b> & c', troupe)]))))
    expect(reglages.rencontresMaison[0]).toMatchObject({ nom: 'A<b> & c', monstres: troupe })
  })
  it('l’écran de résultat : rencontres ajoutées et laissées, en français', () => {
    const b = { heros: 0, cartes: 0, monstres: 0, rencontres: 2, herosLaisses: 0, cartesLaissees: 0, monstresLaisses: 0, nomsPris: 0, rencontresLaissees: 1 }
    const h = vueOptions({ ...charger() }, { bilan: b })
    expect(h).toContain('Ajouté : 0 héros, 0 carte, 0 monstre, 2 rencontres.')
    expect(h).toContain('Rencontres laissées de côté (liste pleine, nom déjà pris ou monstres absents) : 1.')
    // Sans rencontre : les mêmes phrases qu'avant.
    expect(vueOptions({ ...charger() }, { bilan: { ...b, rencontres: 0, rencontresLaissees: 0, heros: 1 } })).toContain('Ajouté : 1 héros, 0 carte, 0 monstre.')
    expect(vueOptions({ ...charger() }, { bilan: { ...b, rencontres: 0, rencontresLaissees: 0 } })).not.toContain('Rencontres laissées')
  })
  it('la phrase d’« Options » dit que le fichier contient les rencontres', () => {
    expect(vueOptions({ ...charger() })).toContain('vos rencontres maison')
    expect(vueOptions({ ...charger(), langue: 'en' })).toContain('your custom encounters')
  })
  it('main.ts : l’export compte les rencontres et l’import les enregistre sans toucher au groupe ni à `libre`', () => {
    const main = readFileSync('src/ui/main.ts', 'utf8')
    expect(main).toContain('rencontres: contenu.rencontresMaison.length')
    expect(main).toContain('r.rencontresMaison = reglages.rencontresMaison')
    const import_ = main.slice(main.indexOf('async function importerFichier'), main.indexOf('async function importer('))
    expect(import_).not.toMatch(/r\.libre|r\.depart|r\.groupe/)
  })
})

describe('l’écran « Options » et les commandes', () => {
  const r = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), ...plus })
  it('la section, ses deux boutons et la zone d’état en français', () => {
    const h = vueOptions(r())
    expect(h).toContain('Sauvegarde dans un fichier')
    expect(h).toContain('data-a="exporter-fichier"')
    expect(h).toContain('data-a="importer-fichier"')
    expect(h).toContain('Exporter mes héros et mes créations')
    expect(h).toContain('Importer un fichier')
    expect(h).toMatch(/role="status"[^>]*aria-live="polite"/)
    expect(h).toContain('ni images')
    expect(vueAccueil(r())).toContain('data-a="exporter-fichier"')
  })
  it('en anglais, sans mot français', () => {
    const h = vueOptions(r({ langue: 'en' }), { bilan: { heros: 2, cartes: 1, monstres: 0, herosLaisses: 1, cartesLaissees: 1, monstresLaisses: 1, nomsPris: 3, rencontres: 2, rencontresLaissees: 4 } })
    // Le sélecteur de langue montre « Français » dans sa propre langue : seule la section du fichier est relue.
    const texte = h.slice(h.indexOf('id="t-fichier"'), h.indexOf('id="t-sons"')).replace(/^[^>]*>/, '').replace(/<[^>]*>/g, ' ')
    expect(texte).toContain('Export my heroes and creations')
    expect(texte).toContain('Import a file')
    expect(texte).toContain('already taken: 3')
    expect(texte).toContain('Added: 2 heroes, 1 card, 0 monsters, 2 encounters.')
    expect(texte).toContain('Encounters left out (list full, name already taken or monsters missing): 4.')
    expect(texte).not.toMatch(/[àâçéèêëîïôùûœ]|\b(héros|carte|monstre|fichier|importer|exporter|sauvegarde)s?\b/i)
  })
  it('les clés du fichier existent dans les deux langues', () => {
    for (const l of ['fr', 'en'] as const) for (const [cle, valeur] of Object.entries(dictionnaire(l))) if (cle.startsWith('fichier.') || cle.startsWith('menu.options.fichier')) expect(valeur, cle).not.toBe('')
  })
  it('chaque résultat est annoncé dans la zone d’état', () => {
    expect(vueOptions(r(), { exporte: { heros: 1, cartes: 0, monstres: 2, rencontres: 0 } })).toContain('Fichier créé : 1 héros, 0 carte, 2 monstres.')
    expect(vueOptions(r(), { exporte: { heros: 1, cartes: 0, monstres: 2, rencontres: 2 } })).toContain('Fichier créé : 1 héros, 0 carte, 2 monstres, 2 rencontres.')
    for (const x of ['taille', 'json', 'jeu', 'version', 'vide'] as const) expect(vueOptions(r(), { raison: x })).toContain('Rien n’a changé.')
    const b = vueOptions(r(), { bilan: { heros: 0, cartes: 0, monstres: 0, herosLaisses: 2, cartesLaissees: 0, monstresLaisses: 0, nomsPris: 1, rencontres: 0, rencontresLaissees: 3 } })
    expect(b).toContain('Rencontres laissées de côté (liste pleine, nom déjà pris ou monstres absents) : 3.')
    expect(b).toContain('le camp est plein (24 au plus) : 2')
    expect(b).toContain('leur nom est déjà pris : 1')
  })
  it('l’état enregistré ne garde rien du fichier', () => {
    const avant = r()
    sauver(avant)
    expect(contenu).not.toContain('lames-et-destin"')
  })
  it('main.ts : exporter crée un Blob et un lien de téléchargement, importer lit le fichier choisi', () => {
    const main = readFileSync('src/ui/main.ts', 'utf8')
    expect(main).toContain("'exporter-fichier'")
    expect(main).toContain("'importer-fichier'")
    expect(main).toContain('URL.revokeObjectURL')
    expect(main).toContain('lames-et-destin-${jour.getFullYear()}')
    expect(main).toContain('accept: \'.json,application/json\'')
    expect(main).toContain('fichier.text()')
    expect(main).toContain('fusionner(r, lu.partage, nouvelId, FICHES_MAX)')
  })
})

describe('le terrain des rencontres dans le fichier (ticket #143)', () => {
  const feu = { danger: { monstres: { avant: 'feu' } }, dangerMobile: true as const }
  const avec = (...r: RencontreMaison[]): Creations => ({ ...vide(), rencontresMaison: r })
  it('aller-retour : les mêmes terrains, `{}` compris, sans terrain pour les autres', () => {
    const src = avec({ ...rencontre(1, 'Feu', ['ogre']), terrain: feu }, { ...rencontre(2, 'Nu', ['ogre']), terrain: {} }, rencontre(3, 'Hasard', ['ogre']))
    const p = lire(JSON.stringify(exporter(src)))
    expect(exporter(src).version).toBe(1)
    const { reglages } = fusion(vide(), p)
    expect(reglages.rencontresMaison.map((x) => x.terrain)).toEqual([feu, {}, undefined])
    expect(reglages.rencontresMaison[2]).not.toHaveProperty('terrain')
  })
  it('un ancien fichier, un terrain abîmé et un piège', () => {
    const base = { jeu: 'lames-et-destin', version: 1 }
    const r = (terrain: unknown) => lire({ ...base, rencontresMaison: [{ id: 'maison-rencontre-1', nom: 'A', monstres: ['ogre'], terrain }] }).rencontresMaison[0]
    expect(r(undefined)).not.toHaveProperty('terrain')
    expect(r('abîmé')).not.toHaveProperty('terrain')
    expect(r({ monstres: { avant: 'tonneaux' }, piege: 'avant' }).terrain).toEqual({ monstres: { avant: 'tonneaux' } })
  })
  it('une rencontre laissée de côté l’est avec son terrain', () => {
    const actuel = avec(rencontre(1, 'Feu', ['gobelin']))
    const { reglages, bilan } = fusion(actuel, lire(exporter(avec({ ...rencontre(1, 'feu', ['ogre']), terrain: feu }))))
    expect(bilan.rencontresLaissees).toBe(1)
    expect(reglages.rencontresMaison).toHaveLength(1)
    expect(reglages.rencontresMaison[0]).not.toHaveProperty('terrain')
  })
})

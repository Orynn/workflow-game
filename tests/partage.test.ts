// Ticket #129 : la sauvegarde dans un fichier — exporter et importer ses héros, ses cartes et ses monstres maison.
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CARTES } from '../src/moteur/cartes'
import { carteVide, enregistrerCartesMaison, type DefCarte } from '../src/moteur/cartes-maison'
import { nouvelleFiche } from '../src/moteur/fiches'
import { attaqueVide, enregistrerMonstresMaison, monstreVide, type DefMonstre } from '../src/moteur/monstres-maison'
import { exporter, fusionner, lirePartage, TAILLE_MAX, type Creations, type Partage } from '../src/moteur/partage'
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
const vide = (): Creations => ({ fiches: [], cartesMaison: [], monstresMaison: [] })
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
    expect(Object.keys(p).sort()).toEqual(['cartesMaison', 'fiches', 'jeu', 'monstresMaison', 'version'])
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
    const source: Creations = { fiches: [heros('h1', ['maison-carte-2', 'maison-carte-5']), heros('h2', [], 'magicien')], cartesMaison: [carte(2, 'Éclair'), carte(5, 'Coup')], monstresMaison: [monstre(4, 'Ogre')] }
    enregistrerCartesMaison(source.cartesMaison)
    const texte = JSON.stringify(exporter(source))
    enregistrerCartesMaison([])
    const { reglages, bilan } = fusion(vide(), lire(texte))
    expect(bilan).toEqual({ heros: 2, cartes: 2, monstres: 1, herosLaisses: 0, cartesLaissees: 0, monstresLaisses: 0, nomsPris: 0 })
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
    const actuel: Creations = { fiches: [{ ...nouvelleFiche('clerc'), id: 'a' }], cartesMaison: [carte(1, 'Ancienne'), carte(3, 'Autre')], monstresMaison: [monstre(1, 'Vieux'), monstre(2, 'Loup noir')] }
    enregistrerCartesMaison(actuel.cartesMaison)
    const fichier = lire({ ...exporter({ fiches: [heros('h', ['maison-carte-1'])], cartesMaison: [carte(1, 'Nouvelle')], monstresMaison: [monstre(1, 'Neuf')] }) })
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
    const actuel: Creations = { fiches: [{ ...nouvelleFiche('guerrier'), id: 'p-100' }], cartesMaison: [], monstresMaison: [] }
    const f = { ...nouvelleFiche('guerrier'), id: 'p-100' }
    const { reglages } = fusion(actuel, lire({ ...exporter({ ...vide(), fiches: [f, f] }) }), FICHES_MAX)
    expect(new Set(reglages.fiches.map((x) => x.id)).size).toBe(3)
  })
  it('importer deux fois le même fichier : héros en double, cartes et monstres refusés par leur nom', () => {
    const source: Creations = { fiches: [heros('h', ['maison-carte-1'])], cartesMaison: [carte(1, 'Éclair')], monstresMaison: [monstre(1, 'Ogre')] }
    const p = lire(exporter(source))
    const un = fusion(vide(), p)
    const deux = fusion(un.reglages, p)
    expect(deux.bilan).toEqual({ heros: 1, cartes: 0, monstres: 0, herosLaisses: 0, cartesLaissees: 0, monstresLaisses: 0, nomsPris: 2 })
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
    const actuel: Creations = { fiches: [], cartesMaison: [carte(1, 'Éclair')], monstresMaison: [monstre(1, 'Éléphant')] }
    const f = heros('h', ['maison-carte-1', 'maison-carte-2'])
    const p = lire(exporter({ fiches: [f], cartesMaison: [carte(1, 'ECLAIR'), carte(2, 'Coup')], monstresMaison: [monstre(1, 'elephant'), monstre(2, 'Ours')] }))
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
    const actuel: Creations = { fiches: Array.from({ length: FICHES_MAX - 1 }, (_, i) => ({ ...nouvelleFiche('guerrier'), id: `a-${i}` })), cartesMaison: [], monstresMaison: [] }
    const f = nouvelleFiche('magicien')
    const { reglages, bilan } = fusion(actuel, lire(exporter({ ...vide(), fiches: [f, f, f] })))
    expect(reglages.fiches).toHaveLength(FICHES_MAX)
    expect(bilan).toMatchObject({ heros: 1, herosLaisses: 2 })
    expect(fusion({ ...actuel, fiches: reglages.fiches }, lire(exporter({ ...vide(), fiches: [f] }))).bilan).toMatchObject({ heros: 0, herosLaisses: 1 })
  })
  it('30 cartes et 30 monstres au plus : le reste est laissé de côté et compté', () => {
    const actuel: Creations = { fiches: [], cartesMaison: Array.from({ length: 29 }, (_, i) => carte(i + 1, `Ancienne ${i}`)), monstresMaison: Array.from({ length: 30 }, (_, i) => monstre(i + 1, `Vieux ${i}`)) }
    const p = lire(exporter({ fiches: [], cartesMaison: [carte(1, 'N1'), carte(2, 'N2'), carte(3, 'N3')], monstresMaison: [monstre(1, 'M1'), monstre(2, 'M2')] }))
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
    const h = vueOptions(r({ langue: 'en' }), { bilan: { heros: 2, cartes: 1, monstres: 0, herosLaisses: 1, cartesLaissees: 1, monstresLaisses: 1, nomsPris: 3 } })
    // Le sélecteur de langue montre « Français » dans sa propre langue : seule la section du fichier est relue.
    const texte = h.slice(h.indexOf('id="t-fichier"'), h.indexOf('id="t-sons"')).replace(/^[^>]*>/, '').replace(/<[^>]*>/g, ' ')
    expect(texte).toContain('Export my heroes and creations')
    expect(texte).toContain('Import a file')
    expect(texte).toContain('Added: 2 heroes, 1 card, 0 monsters.')
    expect(texte).toContain('already taken: 3')
    expect(texte).not.toMatch(/[àâçéèêëîïôùûœ]|\b(héros|carte|monstre|fichier|importer|exporter|sauvegarde)s?\b/i)
  })
  it('les clés du fichier existent dans les deux langues', () => {
    for (const l of ['fr', 'en'] as const) for (const [cle, valeur] of Object.entries(dictionnaire(l))) if (cle.startsWith('fichier.') || cle.startsWith('menu.options.fichier')) expect(valeur, cle).not.toBe('')
  })
  it('chaque résultat est annoncé dans la zone d’état', () => {
    expect(vueOptions(r(), { exporte: { heros: 1, cartes: 0, monstres: 2 } })).toContain('Fichier créé : 1 héros, 0 carte, 2 monstres.')
    for (const x of ['taille', 'json', 'jeu', 'version', 'vide'] as const) expect(vueOptions(r(), { raison: x })).toContain('Rien n’a changé.')
    const b = vueOptions(r(), { bilan: { heros: 0, cartes: 0, monstres: 0, herosLaisses: 2, cartesLaissees: 0, monstresLaisses: 0, nomsPris: 1 } })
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

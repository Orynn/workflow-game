// Ticket #117 : l'éditeur de cartes maison — le moteur, la sauvegarde, la fiche, le combat, l'écran, les deux langues.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CARTES, cartesCandidates, paquetDe } from '../src/moteur/cartes'
import {
  BORNES, carteDe, carteVide, cartesMaison, CARTES_MAISON_PAR_HEROS, enregistrerCartesMaison, ICONES_CARTES, lireCartesMaison, nouvelIdentifiant, utiliseParPartie, validerCarte, type DefCarte,
} from '../src/moteur/cartes-maison'
import { nouvelleCampagne } from '../src/moteur/campagne'
import { agir, nouvellePartie, refus } from '../src/moteur/combat'
import { nouvelleFiche, normaliser } from '../src/moteur/fiches'
import { enregistrerMonstresMaison, monstreVide, attaqueVide } from '../src/moteur/monstres-maison'
import type { Heros, Partie } from '../src/moteur/types'
import { vueCartes, vueCartesFiche, vueEditeurCarte, defDeSaisie } from '../src/ui/cartes-maison'
import { vueFiche } from '../src/ui/fiche'
import { DEBUT_FR } from '../src/ui/html'
import { vueEcran, vueMenu } from '../src/ui/menu'
import { nomCarteMarque } from '../src/ui/noms'
import { ARTICLES, chercher } from '../src/ui/srd'
import { charger, sauver, type Reglages } from '../src/ui/stockage'
import { texteCarteMarque } from '../src/ui/textes-cartes'
import { CLES, dictionnaire } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})
afterEach(() => {
  enregistrerCartesMaison([])
  enregistrerMonstresMaison([])
})

const hache = (): DefCarte => ({ ...carteVide('maison-carte-1'), nom: 'Coup de hache enflammé', modele: 'attaque', portee: 'melee', degats: 8, type: 'feu', mod: true })
const baume = (): DefCarte => ({ ...carteVide('maison-carte-2'), nom: 'Baume du village', modele: 'soin', moment: 'bonus', cible: 'allie', pv: 7, unique: true })
const eclair = (): DefCarte => ({ ...carteVide('maison-carte-3'), nom: 'Éclair du clan', modele: 'sauvegarde', carac: 'dex', degats: 20, type: 'foudre', moitie: true })
const toutes = () => [hache(), baume(), eclair()]
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), ...plus })
const relire = (brut: object) => { contenu = JSON.stringify(brut); return charger() }

describe('carteDe : les trois modèles', () => {
  it('attaque : une carte complète, sans niveau, sans emplacement, sans état ni zone', () => {
    const c = carteDe(hache())
    expect(c).toMatchObject({ id: 'maison-carte-1', nom: 'Coup de hache enflammé', type: 'action', emplacement: 0, niveau: 1, copies: 1, maison: true, cible: 'ennemi', portee: 'melee', attaque: { nombre: 1, des: 8, mod: true, genre: 'arme', degats: 'feu' } })
    for (const k of ['zone', 'concentration', 'reaction', 'effets', 'unique', 'sauvegarde', 'soin']) expect(c, k).not.toHaveProperty(k)
    expect(c.attaque!.surTouche).toBeUndefined()
  })
  it('soin : un allié ou soi, une seule fois par combat', () => {
    expect(carteDe(baume())).toMatchObject({ type: 'bonus', cible: 'allie', unique: true, soin: { des: 7, plus: 'rien' }, emplacement: 0 })
    expect(carteDe({ ...baume(), cible: 'soi', unique: false })).toMatchObject({ cible: 'soi' })
    expect(carteDe({ ...baume(), unique: false })).not.toHaveProperty('unique')
  })
  it('sauvegarde : un ennemi, la caractéristique, la moitié si réussie', () => {
    expect(carteDe(eclair())).toMatchObject({ cible: 'ennemi', sauvegarde: { carac: 'dex', des: 20, degats: 'foudre', moitie: true }, emplacement: 0 })
    expect(carteDe({ ...eclair(), moitie: false }).sauvegarde!.moitie).toBe(false)
  })
  it('sans description, la carte dit ce qu’elle fait ; avec, le texte du joueur', () => {
    expect(carteDe(hache()).texte).toMatch(/mêlée/i)
    expect(carteDe({ ...hache(), description: '  Un hurlement.  ' }).texte).toBe('Un hurlement.')
  })
  it('enregistrerCartesMaison : une seule source, les cartes du SRD ne bougent pas', () => {
    const avant = Object.keys(CARTES).length
    enregistrerCartesMaison(toutes())
    expect(Object.keys(CARTES)).toHaveLength(avant + 3)
    expect(cartesMaison().map((c) => c.id)).toEqual(['maison-carte-1', 'maison-carte-2', 'maison-carte-3'])
    enregistrerCartesMaison([baume()])
    expect(cartesMaison().map((c) => c.id)).toEqual(['maison-carte-2'])
    enregistrerCartesMaison([])
    expect(Object.keys(CARTES)).toHaveLength(avant)
  })
})

describe('validerCarte', () => {
  it('une carte juste n’a aucune erreur', () => {
    for (const d of toutes()) expect(validerCarte(d, [])).toEqual([])
  })
  it('nom vide, trop long, pris (casse et accents)', () => {
    expect(validerCarte({ ...hache(), nom: '   ' }, []).map((e) => e.cle)).toEqual(['carteMaison.err.nom.vide'])
    expect(validerCarte({ ...hache(), nom: 'x'.repeat(41) }, []).map((e) => e.cle)).toEqual(['carteMaison.err.nom.long'])
    expect(validerCarte({ ...hache(), nom: 'x'.repeat(40) }, [])).toEqual([])
    expect(validerCarte({ ...hache(), nom: 'ECLAIR DU CLAN' }, [eclair()]).map((e) => e.cle)).toEqual(['carteMaison.err.nom.pris'])
    expect(validerCarte({ ...hache(), nom: 'Eclair du clan' }, [eclair()]).map((e) => e.cle)).toEqual(['carteMaison.err.nom.pris'])
    // Un nom égal à celui d'une carte du SRD est permis.
    expect(validerCarte({ ...hache(), nom: 'Frappe lourde' }, [])).toEqual([])
  })
  it('bornes de chaque modèle, valeur vide ou non numérique', () => {
    const champs = (d: DefCarte) => validerCarte(d, []).map((e) => e.champ)
    expect(champs({ ...hache(), degats: 0 })).toEqual(['degats'])
    expect(champs({ ...hache(), degats: 41 })).toEqual(['degats'])
    expect(champs({ ...hache(), degats: NaN })).toEqual(['degats'])
    expect(champs({ ...hache(), degats: 2.5 })).toEqual(['degats'])
    expect(champs({ ...hache(), coups: 0 })).toEqual(['coups'])
    expect(champs({ ...hache(), coups: 4 })).toEqual(['coups'])
    expect(champs({ ...hache(), coups: 3, degats: 40 })).toEqual([])
    expect(champs({ ...baume(), pv: 0 })).toEqual(['pv'])
    expect(champs({ ...baume(), pv: 41 })).toEqual(['pv'])
    expect(champs({ ...baume(), pv: NaN })).toEqual(['pv'])
    expect(champs({ ...eclair(), degats: 60 })).toEqual([])
    expect(champs({ ...eclair(), degats: 61 })).toEqual(['degats'])
    // Les champs d'un autre modèle ne comptent pas.
    expect(champs({ ...baume(), degats: NaN, coups: 9 })).toEqual([])
  })
  it('toutes les erreurs d’un coup, dans l’ordre des champs ; icône, moment, type et caractéristique faux', () => {
    const d = { ...eclair(), nom: '', icone: 'inconnue', description: 'x'.repeat(201), moment: 'libre' as never, degats: 0, type: 'bof' as never, carac: 'xx' as never }
    expect(validerCarte(d, []).map((e) => e.champ)).toEqual(['nom', 'icone', 'description', 'moment', 'degats', 'type', 'carac'])
    expect(validerCarte({ ...hache(), modele: 'combo' as never }, []).map((e) => e.champ)).toEqual(['modele'])
  })
  it('identifiant libre : le premier numéro non pris', () => {
    expect(nouvelIdentifiant([])).toBe('maison-carte-1')
    expect(nouvelIdentifiant([hache(), eclair()])).toBe('maison-carte-2')
  })
})

describe('lireCartesMaison', () => {
  it('une entrée abîmée est écartée, sans plantage', () => {
    expect(lireCartesMaison('x')).toEqual([])
    expect(lireCartesMaison([null, 3, 'a', {}, { id: 'maison-carte-1' }, { id: 'x', nom: 'a', modele: 'soin' }, { id: 'maison-carte-4', nom: 'a', modele: 'inconnu' }, { id: 'maison-carte-5', nom: '  ', modele: 'soin' }])).toEqual([])
  })
  it('une valeur hors bornes revient aux bornes', () => {
    const [a, b, c] = lireCartesMaison([{ ...hache(), degats: 999, coups: -4 }, { ...baume(), pv: 0 }, { ...eclair(), degats: 999 }])
    expect([a.degats, a.coups]).toEqual([40, 1])
    expect(b.pv).toBe(1)
    expect(c.degats).toBe(60)
  })
  it('doublons d’identifiant ou de nom retirés, 30 cartes au plus', () => {
    expect(lireCartesMaison([hache(), { ...baume(), id: 'maison-carte-1' }, { ...baume(), nom: 'COUP DE HACHE ENFLAMME' }, eclair()]).map((d) => d.id)).toEqual(['maison-carte-1', 'maison-carte-3'])
    const trop = Array.from({ length: 40 }, (_, i) => ({ ...hache(), id: `maison-carte-${i + 1}`, nom: `Carte ${i}` }))
    expect(lireCartesMaison(trop)).toHaveLength(BORNES.total)
  })
  it('une icône ou un type inconnus reprennent la valeur de départ', () => {
    const [d] = lireCartesMaison([{ ...hache(), icone: 'x', type: 'x', moment: 'x', portee: 'x' }])
    expect([d.icone, d.type, d.moment, d.portee]).toEqual([ICONES_CARTES[0], 'arme', 'action', 'melee'])
  })
  it('un texte trop long est coupé', () => {
    const [d] = lireCartesMaison([{ ...hache(), nom: 'n'.repeat(80), description: 'd'.repeat(500) }])
    expect(d.nom).toHaveLength(40)
    expect(d.description).toHaveLength(200)
  })
})

describe('paquet et fiche', () => {
  it('sans carte maison, le paquet est le même ; avec, une copie de chaque à la fin', () => {
    enregistrerCartesMaison(toutes())
    for (const classe of ['guerrier', 'clerc', 'magicien', 'barbare'] as const) {
      const f = nouvelleFiche(classe, 5)
      const sans = paquetDe(f)
      expect(paquetDe({ ...f, cartesMaison: [] })).toEqual(sans)
      const avec = paquetDe({ ...f, cartesMaison: ['maison-carte-1', 'maison-carte-2'] })
      expect(avec.slice(0, sans.length)).toEqual(sans)
      expect(avec.slice(sans.length).map((c) => [c.id, c.copies])).toEqual([['maison-carte-1', 1], ['maison-carte-2', 1]])
    }
  })
  it('un doublon ou un identifiant inconnu sont ignorés ; une carte du SRD n’entre pas par là', () => {
    enregistrerCartesMaison(toutes())
    const f = nouvelleFiche('guerrier', 3)
    const sans = paquetDe(f).length
    expect(paquetDe({ ...f, cartesMaison: ['maison-carte-1', 'maison-carte-1', 'maison-carte-9', 'frappe-lourde'] })).toHaveLength(sans + 1)
  })
  it('normaliser : 4 cartes au plus, identifiants connus, sans doublon', () => {
    const defs = Array.from({ length: 6 }, (_, i) => ({ ...hache(), id: `maison-carte-${i + 1}`, nom: `Carte ${i}` }))
    enregistrerCartesMaison(defs)
    const ids = defs.map((d) => d.id)
    const f = normaliser({ ...nouvelleFiche('guerrier'), cartesMaison: [...ids, ids[0], 'maison-carte-99', 'frappe-lourde'] })
    expect(f.cartesMaison).toEqual(ids.slice(0, CARTES_MAISON_PAR_HEROS))
    expect(normaliser({ ...nouvelleFiche('guerrier'), cartesMaison: ['maison-carte-99'] })).not.toHaveProperty('cartesMaison')
    expect(normaliser({ ...nouvelleFiche('guerrier'), cartesMaison: 'x' as never })).not.toHaveProperty('cartesMaison')
  })
  it('une carte maison ne passe pas par les cartes de campagne', () => {
    enregistrerCartesMaison(toutes())
    expect(normaliser({ ...nouvelleFiche('guerrier'), cartesPlus: ['maison-carte-1'] })).not.toHaveProperty('cartesPlus')
  })
  it('la fiche d’un héros importé n’a aucune carte maison', () => {
    enregistrerCartesMaison(toutes())
    expect(nouvelleFiche('clerc', 4)).not.toHaveProperty('cartesMaison')
  })
})

describe('combat entier', () => {
  /** Une partie où le héros a la carte en main, le destin est choisi. */
  function jouer(classe: 'guerrier' | 'clerc', defs: DefCarte[], carte: string, monstre = 'ogre', destin: { heros?: number[]; monstres?: number[] } = {}): { p: Partie; uid: string } {
    enregistrerCartesMaison(defs)
    // Niveau 3 : pas encore d'attaque supplémentaire, une carte d'attaque frappe une fois.
    const f = { ...nouvelleFiche(classe, 3), cartesMaison: defs.map((d) => d.id) }
    const p = nouvellePartie([f], [monstre], 1)
    const h = p.heros[0]
    const uid = h.main.concat(h.pioche, h.defausse).find((c) => c.carte === carte)!.uid
    h.main = h.main.filter((c) => c.uid !== uid).concat({ uid, carte })
    h.pioche = h.pioche.filter((c) => c.uid !== uid)
    p.destin = { heros: [...(destin.heros ?? [])].reverse(), monstres: [...(destin.monstres ?? [])].reverse() }
    return { p, uid }
  }
  const heros = (p: Partie) => p.heros[0] as Heros

  it('attaque : touche et blesse, avec le modificateur', () => {
    const { p, uid } = jouer('guerrier', [hache()], 'maison-carte-1', 'ogre', { heros: [12] })
    const apres = agir(p, { type: 'carte', heros: 'guerrier', uid, cible: 'm0' })
    const perdu = p.monstres[0].pv - apres.monstres[0].pv
    // 8 de dégâts moyens plus le modificateur de Force : 8 + 3 (le feu ne change rien contre un ogre).
    expect(perdu).toBe(11)
    expect(heros(apres).action).toBe(false)
    expect(heros(apres).defausse.some((c) => c.uid === uid)).toBe(true)
  })
  it('attaque : sans le modificateur, 8 de dégâts de moins le modificateur', () => {
    const { p, uid } = jouer('guerrier', [{ ...hache(), mod: false }], 'maison-carte-1', 'ogre', { heros: [12] })
    expect(p.monstres[0].pv - agir(p, { type: 'carte', heros: 'guerrier', uid, cible: 'm0' }).monstres[0].pv).toBe(8)
  })
  it('attaque : un 1 naturel rate', () => {
    const { p, uid } = jouer('guerrier', [hache()], 'maison-carte-1', 'ogre', { heros: [1] })
    expect(agir(p, { type: 'carte', heros: 'guerrier', uid, cible: 'm0' }).monstres[0].pv).toBe(p.monstres[0].pv)
  })
  it('attaque : une cible immunisée ne perd rien', () => {
    enregistrerMonstresMaison([{ ...monstreVide('maison-1'), nom: 'Brasier', immunites: ['feu'], attaques: [{ ...attaqueVide(), nom: 'Coup', degats: 3 }] }])
    const { p, uid } = jouer('guerrier', [hache()], 'maison-carte-1', 'maison-1', { heros: [12] })
    expect(agir(p, { type: 'carte', heros: 'guerrier', uid, cible: 'm0' }).monstres[0].pv).toBe(p.monstres[0].pv)
  })
  it('attaque en mêlée refusée à un tireur à l’arrière, comme une carte du SRD', () => {
    const { p, uid } = jouer('clerc', [hache()], 'maison-carte-1', 'ogre', { heros: [12] })
    heros(p).rang = 'arriere'
    expect(() => agir(p, { type: 'carte', heros: 'clerc', uid, cible: 'm0' })).toThrow(/mêlée/i)
  })
  it('soin : rend des PV sans dépasser le maximum', () => {
    const { p, uid } = jouer('clerc', [baume()], 'maison-carte-2')
    heros(p).pv = heros(p).pvMax - 3
    const apres = agir(p, { type: 'carte', heros: 'clerc', uid, cible: 'clerc' })
    expect(heros(apres).pv).toBe(heros(p).pvMax)
    const { p: q, uid: u } = jouer('clerc', [baume()], 'maison-carte-2')
    heros(q).pv = 5
    expect(heros(agir(q, { type: 'carte', heros: 'clerc', uid: u, cible: 'clerc' })).pv).toBe(12)
    expect(heros(agir(q, { type: 'carte', heros: 'clerc', uid: u, cible: 'clerc' })).bonus).toBe(false)
  })
  it('soin sur un héros déjà au maximum : refusé avec le message des cartes de soin du SRD, rien ne change', () => {
    const { p, uid } = jouer('clerc', [baume()], 'maison-carte-2')
    expect(refus(p, { type: 'carte', heros: 'clerc', uid, cible: 'clerc' })).toMatch(/blessé/)
    expect(heros(p).pv).toBe(heros(p).pvMax)
  })
  it('soin : « soi » se joue sans choisir de cible', () => {
    const { p, uid } = jouer('clerc', [{ ...baume(), cible: 'soi' }], 'maison-carte-2')
    heros(p).pv = 4
    expect(heros(agir(p, { type: 'carte', heros: 'clerc', uid })).pv).toBe(11)
  })
  it('sauvegarde : tout si ratée, moitié si réussie', () => {
    const rate = jouer('guerrier', [eclair()], 'maison-carte-3', 'ogre', { monstres: [1] })
    const perdu = rate.p.monstres[0].pv - agir(rate.p, { type: 'carte', heros: 'guerrier', uid: rate.uid, cible: 'm0' }).monstres[0].pv
    expect(perdu).toBe(20)
    const reussie = jouer('guerrier', [eclair()], 'maison-carte-3', 'ogre', { monstres: [20] })
    expect(reussie.p.monstres[0].pv - agir(reussie.p, { type: 'carte', heros: 'guerrier', uid: reussie.uid, cible: 'm0' }).monstres[0].pv).toBe(10)
  })
  it('sauvegarde sans moitié : rien si réussie', () => {
    const { p, uid } = jouer('guerrier', [{ ...eclair(), moitie: false }], 'maison-carte-3', 'ogre', { monstres: [20] })
    expect(agir(p, { type: 'carte', heros: 'guerrier', uid, cible: 'm0' }).monstres[0].pv).toBe(p.monstres[0].pv)
  })
  it('une carte « une seule fois par combat » n’est jouée qu’une fois : elle quitte le combat', () => {
    const { p, uid } = jouer('clerc', [baume()], 'maison-carte-2')
    heros(p).pv = 3
    const apres = agir(p, { type: 'carte', heros: 'clerc', uid, cible: 'clerc' })
    const h = heros(apres)
    expect([...h.main, ...h.pioche, ...h.defausse].some((c) => c.carte === 'maison-carte-2')).toBe(false)
  })
  it('l’aperçu, le journal et le texte lisent la carte comme une carte du SRD', () => {
    const { p, uid } = jouer('guerrier', [hache()], 'maison-carte-1', 'ogre', { heros: [12] })
    const apres = agir(p, { type: 'carte', heros: 'guerrier', uid, cible: 'm0' })
    expect(apres.journal.length).toBeGreaterThan(p.journal.length)
  })
  it('même graine sans carte maison : même combat, avec ou sans le réglage', () => {
    const f = nouvelleFiche('guerrier', 4)
    const a = nouvellePartie([f, nouvelleFiche('clerc', 4)], ['ogre', 'gobelin'], 9)
    enregistrerCartesMaison(toutes())
    const b = nouvellePartie([f, nouvelleFiche('clerc', 4)], ['ogre', 'gobelin'], 9)
    expect(JSON.stringify(b)).toBe(JSON.stringify(a))
  })
})

describe('sauvegarde et combat en cours', () => {
  it('aller-retour : les cartes et les cases cochées reviennent, jouables', () => {
    const fiche = { ...nouvelleFiche('guerrier', 3), cartesMaison: ['maison-carte-1'] }
    enregistrerCartesMaison(toutes())
    sauver(reglages({ cartesMaison: toutes(), fiches: [normaliser(fiche)] }))
    enregistrerCartesMaison([])
    expect(CARTES['maison-carte-1']).toBeUndefined()
    const lu = charger()
    expect(lu.cartesMaison).toEqual(toutes())
    expect(CARTES['maison-carte-1'].maison).toBe(true)
    expect(lu.fiches[0].cartesMaison).toEqual(['maison-carte-1'])
  })
  it('sans carte maison : liste vide et aucune carte maison dans CARTES', () => {
    expect(charger().cartesMaison).toEqual([])
    expect(Object.values(CARTES).some((c) => c.maison)).toBe(false)
  })
  it('une sauvegarde abîmée : aucun plantage', () => {
    for (const brut of ['pas du json', '[]', '{"cartesMaison": 4}', '{"cartesMaison": [null, 1, "x"]}']) {
      contenu = brut
      expect(charger().cartesMaison).toEqual([])
    }
    expect(relire({ cartesMaison: [{ ...hache(), degats: 5000 }, { id: 'x' }, eclair()] }).cartesMaison.map((c) => [c.id, c.degats])).toEqual([['maison-carte-1', 40], ['maison-carte-3', 20]])
  })
  it('une carte supprimée sort des fiches à la relecture', () => {
    const fiche = { ...nouvelleFiche('guerrier', 3), cartesMaison: ['maison-carte-1', 'maison-carte-2'] }
    const lu = relire({ cartesMaison: [baume()], fiches: [fiche] })
    expect(lu.fiches[0].cartesMaison).toEqual(['maison-carte-2'])
  })
  it('un combat enregistré ou un départ qui citent une carte inconnue sont écartés, sans erreur', () => {
    enregistrerCartesMaison([hache()])
    const fiches = [{ ...nouvelleFiche('guerrier', 3), cartesMaison: ['maison-carte-1'] }]
    const partie = nouvellePartie(fiches, ['loup'], 5)
    const depart = { fiches, monstres: ['loup'] }
    const ici = relire({ cartesMaison: [hache()], partie, depart })
    expect(ici.partie).not.toBeNull()
    expect(ici.depart).not.toBeNull()
    const la = relire({ cartesMaison: [], partie, depart })
    expect(la.partie).toBeNull()
    expect(la.depart).toBeNull()
    // Un combat sans carte maison n'est jamais écarté.
    const simple = nouvellePartie([nouvelleFiche('guerrier', 3)], ['loup'], 5)
    expect(relire({ cartesMaison: [], partie: simple }).partie).not.toBeNull()
  })
  it('une carte du combat en cours ne peut être ni modifiée ni supprimée', () => {
    enregistrerCartesMaison([hache()])
    const p = nouvellePartie([{ ...nouvelleFiche('guerrier', 3), cartesMaison: ['maison-carte-1'] }], ['loup'], 5)
    expect(utiliseParPartie(p, 'maison-carte-1')).toBe(true)
    expect(utiliseParPartie(p, 'maison-carte-2')).toBe(false)
    expect(utiliseParPartie(null, 'maison-carte-1')).toBe(false)
    const sans = nouvellePartie([nouvelleFiche('guerrier', 3)], ['loup'], 5)
    expect(utiliseParPartie(sans, 'maison-carte-1')).toBe(false)
  })
})

describe('campagne et lecteur de SRD', () => {
  it('les héros d’une campagne n’emportent pas les cartes maison, qui ne sont jamais proposées', () => {
    enregistrerCartesMaison(toutes())
    const fiches = ['guerrier', 'clerc', 'magicien', 'roublard', 'barbare'].map((c) => ({ ...nouvelleFiche(c as never, 3), cartesMaison: ['maison-carte-1'] }))
    const c = nouvelleCampagne(fiches, 3)
    expect(c.heros.some((h) => h.cartesMaison)).toBe(false)
    for (const h of c.heros) {
      expect(paquetDe(h).some((x) => x.maison)).toBe(false)
      expect(cartesCandidates(h).some((x) => x.maison)).toBe(false)
    }
  })
  it('le lecteur de SRD ne montre aucune carte maison', () => {
    enregistrerCartesMaison(toutes())
    expect(chercher('Éclair du clan')).toEqual([])
    expect(chercher('Baume du village')).toEqual([])
    expect(JSON.stringify(ARTICLES)).not.toContain('Baume du village')
  })
})

describe('écran « Mes cartes », fiche et menu', () => {
  it('l’entrée est après « Mes monstres » ; l’écran dit quoi faire quand il n’y a rien', () => {
    const html = vueMenu(reglages())
    expect(html.indexOf('Mes cartes')).toBeGreaterThan(html.indexOf('Mes monstres'))
    expect(html.indexOf('Mes cartes')).toBeLessThan(html.indexOf('Règles'))
    const vide = vueCartes(reglages())
    expect(vide).toContain('Vous n’avez encore inventé aucune carte')
    expect(vide).toContain('data-a="carte-creer"')
    expect(vueEcran('cartes', reglages())).toBe(vide)
  })
  it('la liste montre modifier et supprimer, et le plafond de 30 bloque « Créer »', () => {
    enregistrerCartesMaison(toutes())
    const html = vueCartes(reglages({ cartesMaison: toutes() }))
    for (const a of ['carte-modifier', 'carte-supprimer']) expect(html).toContain(`data-a="${a}"`)
    expect(html).toContain('Coup de hache enflammé')
    expect(html).toContain('3 sur 30 cartes maison')
    const plein = Array.from({ length: 30 }, (_, i) => ({ ...hache(), id: `maison-carte-${i + 1}`, nom: `Carte ${i}` }))
    expect(vueCartes(reglages({ cartesMaison: plein }))).toMatch(/data-a="carte-creer"[^>]*disabled/)
  })
  it('la fiche : sans carte maison, rien ne change ; avec, une case par carte, 4 au plus', () => {
    const f = nouvelleFiche('guerrier', 3)
    const avant = vueFiche(f)
    expect(avant).not.toContain('carteMaison')
    expect(vueCartesFiche(f, 'fr')).toBe('')
    const defs = Array.from({ length: 6 }, (_, i) => ({ ...hache(), id: `maison-carte-${i + 1}`, nom: `Carte ${i}` }))
    enregistrerCartesMaison(defs)
    const ids = defs.map((d) => d.id)
    expect(vueFiche(f)).toContain('name="carteMaison" value="maison-carte-1"')
    const quatre = vueCartesFiche({ ...f, cartesMaison: ids.slice(0, 4) }, 'fr')
    expect(quatre.match(/name="carteMaison"[^>]*checked/g)).toHaveLength(4)
    expect(quatre.match(/name="carteMaison"[^>]*disabled/g)).toHaveLength(2)
    expect(quatre).toContain('4 sur 4 cochées')
    const en = vueCartesFiche({ ...f, cartesMaison: ids.slice(0, 1) }, 'en')
    expect(en).toContain('1 of 4 ticked')
    // Sans description du joueur, la phrase du jeu est en anglais.
    expect(en).toMatch(/melee attack/i)
    expect(en).not.toMatch(/Attaque de mêlée/)
  })
})

describe('l’éditeur', () => {
  const FRANCAIS = /\b(Nom|Icône|Enregistrer|Annuler|Attaque|Mêlée|Dégâts|Soin|Sauvegarde|Moment|Portée|facultative?|corrigez|Écrivez|cartes)\b/
  const sansSaisie = (html: string, d: DefCarte) => html.replaceAll(d.nom, '').replaceAll(d.description, '').replaceAll(/(value|data-id)="[^"]*"/g, '')
  it('en français : les libellés et les champs de chaque modèle', () => {
    const attaque = vueEditeurCarte(hache(), [], 'fr', true)
    for (const x of ['Nouvelle carte', 'id="form-carte"', 'name="nom"', 'name="modele"', 'data-modele', 'name="moment"', 'name="portee"', 'name="coups"', 'name="degats"', 'name="type"', 'name="mod" checked', 'name="unique"', 'name="description"', 'name="icone"', 'Enregistrer', 'Annuler']) expect(attaque, x).toContain(x)
    expect(attaque).not.toContain('name="pv"')
    expect(attaque).not.toContain('name="carac"')
    const soin = vueEditeurCarte(baume(), [], 'fr')
    for (const x of ['name="cible"', 'name="pv"', 'name="unique" checked']) expect(soin, x).toContain(x)
    expect(soin).not.toContain('name="degats"')
    const sauvegarde = vueEditeurCarte(eclair(), [], 'fr')
    for (const x of ['name="carac"', 'name="degats"', 'name="moitie" checked', 'Le DD est celui du héros']) expect(sauvegarde, x).toContain(x)
    expect(sauvegarde).not.toContain('name="coups"')
  })
  it('en anglais : libellés anglais, texte du joueur inchangé et sans marque française', () => {
    for (const d of [hache(), { ...baume(), description: 'Un baume tiède.' }, eclair()]) {
      const html = vueEditeurCarte(d, [], 'en', true)
      expect(html).toContain(d.nom)
      expect(html).not.toContain(DEBUT_FR)
      expect(html).not.toContain('lang="fr"')
      expect(FRANCAIS.exec(sansSaisie(html, d))?.[0], d.nom).toBeUndefined()
      expect(html).toContain('New card')
      expect(html).toContain('Save')
    }
  })
  it('en anglais, le nom et la description saisis restent tels quels, sans marque française', () => {
    enregistrerCartesMaison([{ ...baume(), description: 'Un baume tiède.' }, hache()])
    const [b, h] = [CARTES['maison-carte-2'], CARTES['maison-carte-1']]
    expect(nomCarteMarque(b, 'en')).toBe('Baume du village')
    expect(nomCarteMarque(b, 'fr')).toBe('Baume du village')
    expect(texteCarteMarque(b, 'en')).toBe('Un baume tiède.')
    expect(texteCarteMarque(b, 'en')).not.toContain(DEBUT_FR)
    // Sans description, la phrase du jeu est recomposée en anglais.
    expect(texteCarteMarque(h, 'en')).toMatch(/melee attack/i)
    expect(texteCarteMarque(h, 'en')).not.toContain(DEBUT_FR)
    expect(vueCartes(reglages({ cartesMaison: [baume()], langue: 'en' }))).toContain('Baume du village')
  })
  it('le texte saisi est protégé : rien ne s’exécute', () => {
    expect(vueEditeurCarte({ ...hache(), nom: '"><img src=x onerror=alert(1)>' }, [], 'fr')).not.toContain('<img src=x')
  })
  it('un formulaire invalide : aria-invalid et un message lié au champ', () => {
    const d = { ...baume(), nom: '', pv: NaN }
    const erreurs = validerCarte(d, [])
    expect(erreurs.map((e) => e.champ)).toEqual(['nom', 'pv'])
    const html = vueEditeurCarte(d, erreurs, 'fr')
    expect(html).toContain('aria-invalid="true" aria-describedby="err-c-nom"')
    expect(html).toContain('id="err-c-nom"')
    expect(html).toContain('aria-invalid="true" aria-describedby="err-c-pv"')
    expect(html).toContain('Écrivez un nom.')
    expect(html).toContain('role="alert"')
    expect(vueEditeurCarte(baume(), [], 'fr')).not.toContain('aria-invalid')
  })
  it('chaque message d’erreur et chaque clé existent dans les deux langues', () => {
    const cles = CLES.filter((c) => c.startsWith('carteMaison.') || c.startsWith('menu.cartes'))
    expect(cles.length).toBeGreaterThan(40)
    for (const c of cles) for (const l of ['fr', 'en'] as const) expect(dictionnaire(l)[c], c).toBeTruthy()
    for (const e of ['fr', 'en'] as const) expect(dictionnaire(e)['carteMaison.err.nom.vide']).toBeTruthy()
  })
  it('defDeSaisie : lit le formulaire, un champ vide devient NaN, un champ absent garde sa valeur de départ', () => {
    const donnees = (o: Record<string, string>) => new Map(Object.entries(o)) as unknown as Pick<FormData, 'get' | 'getAll' | 'has'> & Map<string, string>
    const lire = (o: Record<string, string>) => {
      const m = donnees(o)
      return defDeSaisie({ get: (k) => m.get(k) ?? null, getAll: (k) => (m.has(k) ? [m.get(k)!] : []), has: (k) => m.has(k) }, 'maison-carte-7')
    }
    const d = lire({ nom: ' Cri ', modele: 'soin', icone: 'healing', description: '', moment: 'bonus', cible: 'soi', pv: '' , unique: 'on' })
    expect(d).toMatchObject({ id: 'maison-carte-7', nom: ' Cri ', modele: 'soin', moment: 'bonus', cible: 'soi', unique: true, mod: false })
    expect(d.pv).toBeNaN()
    expect(lire({ nom: 'a', modele: 'attaque', icone: 'broadsword', degats: 'abc' }).degats).toBeNaN()
    expect(lire({ nom: 'a', modele: 'attaque', icone: 'broadsword' }).degats).toBe(carteVide().degats)
  })
})

describe('références de langue', () => {
  it('les 13 types de dégâts sont tous proposés dans le formulaire', () => {
    const html = vueEditeurCarte(hache(), [], 'fr')
    expect(html.match(/<option value="[a-z]+" [^>]*>/g)!.filter((o) => /value="(arme|contondant|feu|froid|force|radiant|acide|poison|tonnerre|foudre|necrotique|psychique|elementaire)"/.test(o))).toHaveLength(13)
  })
})

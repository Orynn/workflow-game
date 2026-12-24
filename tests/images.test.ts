import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { garderHeros, type Campagne } from '../src/moteur/campagne'
import { nouvelleFiche } from '../src/moteur/fiches'
import { vueAccueil } from '../src/ui/accueil'
import { vueFiche } from '../src/ui/fiche'
import { imageDe, visage } from '../src/ui/html'
import {
  adresseSure, bornerCadrage, CADRAGE_DEPART, cadre, charger, cle, copier, copiesDeHeros, deplacer, enlever, erreurFichier, heroisUtilises, image, menage, poidsOctets, poser,
  POIDS_MAX, reduire, reinitialiser, stockageDurable, typeReel, ZOOM_MAX, zoomer,
} from '../src/ui/images'
import { charger as chargerReglages, sauver } from '../src/ui/stockage'
import { dictionnaire } from '../src/ui/textes'
import { EN_IMAGES, FR_IMAGES } from '../src/ui/textes-images'
import { boutonImage, interieurZoneImage, vueCadrage, vueDialogueImage, zoneImage } from '../src/ui/zone-image'

const PNG = 'data:image/png;base64,iVBORw0KGgo='
const WEBP = 'data:image/webp;base64,UklGRg=='

beforeEach(() => reinitialiser())
afterEach(() => vi.unstubAllGlobals())

describe('cadre : calcul pur', () => {
  it('au départ, le plus grand carré, centré en largeur et en haut', () => {
    expect(cadre(400, 200, CADRAGE_DEPART)).toEqual({ sx: 100, sy: 0, cote: 200 })
    expect(cadre(200, 400, CADRAGE_DEPART)).toEqual({ sx: 0, sy: 0, cote: 200 })
    expect(cadre(300, 300, CADRAGE_DEPART)).toEqual({ sx: 0, sy: 0, cote: 300 })
  })
  it('le zoom réduit le carré ; il reste toujours dans l’image', () => {
    for (const [l, h] of [[400, 200], [200, 400], [256, 256], [1000, 30]]) for (const zoom of [1, 1.5, 2, ZOOM_MAX]) for (const x of [0, 0.5, 1]) for (const y of [0, 0.5, 1]) {
      const { sx, sy, cote } = cadre(l, h, { zoom, x, y })
      expect(cote).toBeCloseTo(Math.min(l, h) / zoom)
      expect(sx).toBeGreaterThanOrEqual(0)
      expect(sy).toBeGreaterThanOrEqual(0)
      expect(sx + cote).toBeLessThanOrEqual(l + 1e-9)
      expect(sy + cote).toBeLessThanOrEqual(h + 1e-9)
    }
  })
  it('les bornes : zoom de 1 à 4, position de 0 à 1, valeurs absurdes ramenées', () => {
    expect(bornerCadrage({ zoom: 0.2, x: -3, y: 9 })).toEqual({ zoom: 1, x: 0, y: 1 })
    expect(bornerCadrage({ zoom: 99, x: 0.4, y: 0.6 })).toEqual({ zoom: ZOOM_MAX, x: 0.4, y: 0.6 })
    expect(bornerCadrage({ zoom: NaN, x: NaN, y: Infinity })).toEqual({ zoom: 1, x: 0, y: 0 })
    expect(cadre(100, 100, { zoom: 2, x: 5, y: 5 })).toEqual({ sx: 50, sy: 50, cote: 50 })
  })
  it('glisser l’image dans l’aperçu déplace le cadre dans l’autre sens, sans sortir de l’image', () => {
    const c = { zoom: 2, x: 0.5, y: 0.5 }
    const a = deplacer(200, 200, c, 10, 0, 100)
    expect(a.x).toBeLessThan(0.5)
    expect(deplacer(200, 200, c, -1e6, 1e6, 100)).toEqual({ zoom: 2, x: 1, y: 0 })
    expect(deplacer(200, 200, c, 1e6, -1e6, 100)).toEqual({ zoom: 2, x: 0, y: 1 })
  })
  it('sans marge (zoom 1 sur une image carrée), rien ne bouge', () => {
    expect(deplacer(300, 300, CADRAGE_DEPART, 50, 50, 100)).toEqual(CADRAGE_DEPART)
  })
  it('zoomer garde le centre du carré', () => {
    const avant = cadre(400, 300, { zoom: 1, x: 0.3, y: 0 })
    const c = zoomer(400, 300, { zoom: 1, x: 0.3, y: 0 }, 2)
    const apres = cadre(400, 300, c)
    expect(c.zoom).toBe(2)
    expect(apres.sx + apres.cote / 2).toBeCloseTo(avant.sx + avant.cote / 2)
    expect(zoomer(400, 300, CADRAGE_DEPART, 50).zoom).toBe(ZOOM_MAX)
    expect(zoomer(400, 300, CADRAGE_DEPART, 0).zoom).toBe(1)
  })
})

describe('adresses d’image', () => {
  it('seules des adresses data:image/ lisibles et blob: sont admises', () => {
    expect(adresseSure(PNG)).toBe(true)
    expect(adresseSure(WEBP)).toBe(true)
    expect(adresseSure('blob:https://exemple/abc-123')).toBe(true)
    for (const mauvaise of ['https://exemple.org/a.png', 'http://x/a.png', '//x/a.png', 'javascript:alert(1)', 'data:text/html;base64,AAAA', 'data:image/svg+xml;base64,AAAA', 'data:image/svg+xml,<svg/>', 'data:image/png;base64,AA" onerror="x', 'file:///etc/passwd', '', 'blob:', 'ftp://x', undefined, null, 12]) expect(adresseSure(mauvaise)).toBe(false)
  })
})

describe('fichier choisi : vérifié d’après son contenu', () => {
  const octets = (...o: number[]) => Uint8Array.from([...o, ...new Array(20).fill(0)])
  const texte = (s: string) => new TextEncoder().encode(s)
  it('reconnaît les quatre formats par leurs premiers octets', () => {
    expect(typeReel(octets(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe('png')
    expect(typeReel(octets(0xff, 0xd8, 0xff, 0xe0))).toBe('jpeg')
    expect(typeReel(octets(0x47, 0x49, 0x46, 0x38, 0x39, 0x61))).toBe('gif')
    expect(typeReel(octets(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50))).toBe('webp')
    expect(typeReel(octets(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45))).toBeNull()
  })
  it('un SVG est reconnu à son texte, même avec une déclaration XML ou un BOM', () => {
    expect(typeReel(texte('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBe('svg')
    expect(typeReel(texte('  \n<?xml version="1.0"?><svg></svg>'))).toBe('svg')
    expect(typeReel(texte('﻿<SVG></SVG>'))).toBe('svg')
  })
  it('refuse SVG, HEIC, PDF, texte, fichier trop gros ; accepte une image lisible', () => {
    expect(erreurFichier(1000, texte('<svg></svg>'))).toBe('image.err.svg')
    // HEIC : « ftyp » après quatre octets de taille.
    expect(erreurFichier(1000, octets(0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63))).toBe('image.err.type')
    expect(erreurFichier(1000, texte('%PDF-1.7'))).toBe('image.err.type')
    expect(erreurFichier(1000, texte('bonjour'))).toBe('image.err.type')
    expect(erreurFichier(0, new Uint8Array())).toBe('image.err.type')
    expect(erreurFichier(20 * 1024 * 1024 + 1, octets(0xff, 0xd8, 0xff))).toBe('image.err.gros')
    expect(erreurFichier(20 * 1024 * 1024, octets(0xff, 0xd8, 0xff))).toBeNull()
    // Le nom ne compte pas : seul le contenu décide.
    expect(erreurFichier(10, octets(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBeNull()
  })
})

describe('réduction à 40 Ko', () => {
  const adresse = (type: string, octetsVoulus: number) => `data:${type};base64,${'A'.repeat(Math.ceil((octetsVoulus * 4) / 3))}`
  it('compte les octets de l’image décodée', () => {
    expect(poidsOctets('data:image/png;base64,QUJD')).toBe(3)
    expect(poidsOctets('data:image/png;base64,QUI=')).toBe(2)
    expect(poidsOctets('data:image/png;base64,QQ==')).toBe(1)
  })
  it('garde la meilleure qualité qui tient, en WebP', () => {
    const essais: number[] = []
    const a = reduire((type, q) => {
      essais.push(q)
      return adresse(type, q > 0.5 ? 90_000 : 10_000)
    })
    expect(a).toMatch(/^data:image\/webp;/)
    expect(poidsOctets(a!)).toBeLessThanOrEqual(POIDS_MAX)
    // La qualité baisse d'essai en essai, et on s'arrête au premier qui tient.
    expect(essais).toEqual([...essais].sort((x, y) => y - x))
    expect(essais.at(-1)).toBeLessThanOrEqual(0.5)
    expect(essais.at(-2)).toBeGreaterThan(0.5)
  })
  it('sans WebP dans le navigateur (il rend du PNG), tombe sur le JPEG', () => {
    const a = reduire((type) => (type === 'image/webp' ? adresse('image/png', 100) : adresse('image/jpeg', 5_000)))
    expect(a).toMatch(/^data:image\/jpeg;/)
  })
  it('rien ne tient : pas d’image', () => {
    expect(reduire((type) => adresse(type, 500_000))).toBeNull()
  })
})

describe('visage', () => {
  it('sans image, l’icône ; avec image, un <img> décoratif', () => {
    expect(visage('heros', 'guerrier', 'crossed-swords')).toContain('<svg')
    expect(imageDe('heros', 'guerrier')).toBe('')
    return poser(cle('heros', 'guerrier'), PNG).then(() => {
      const html = visage('heros', 'guerrier', 'crossed-swords')
      expect(html).toContain('<img class="visage"')
      expect(html).toContain('alt=""')
      expect(html).toContain(PNG)
      expect(html).not.toContain('<svg')
      // Un autre héros, et un monstre du même nom, gardent leur icône.
      expect(visage('heros', 'roublard', 'crossed-swords')).toContain('<svg')
      expect(visage('monstre', 'guerrier', 'crossed-swords')).toContain('<svg')
    })
  })
  it('l’image d’un monstre vaut pour son profil, partout', async () => {
    await poser(cle('monstre', 'gobelin'), WEBP)
    expect(visage('monstre', 'gobelin', 'goblin-head')).toContain(WEBP)
    expect(visage('monstre', 'loup', 'wolf-head')).toContain('<svg')
  })
  it('« sans » garde l’icône (héros du tutoriel)', async () => {
    await poser(cle('heros', 'guerrier'), PNG)
    expect(visage('heros', 'guerrier', 'crossed-swords', true)).toContain('<svg')
  })
  it('une adresse qui n’est ni data:image/ ni blob: n’est jamais écrite dans la page', async () => {
    await poser(cle('heros', 'x'), 'https://exemple.org/a.png')
    await poser(cle('heros', 'y'), 'javascript:alert(1)')
    expect(image(cle('heros', 'x'))).toBeUndefined()
    expect(visage('heros', 'x', 'crossed-swords')).not.toContain('<img')
  })
  it('les identifiants et les noms sont échappés dans le bouton et le bloc', () => {
    const b = boutonImage('monstre', 'a"><script>', 'Gob"<b>lin', 'fr')
    expect(b).not.toContain('<script>')
    expect(b).not.toContain('<b>')
    expect(zoneImage('heros', 'p-"><img src=x>', 'crossed-swords', 'fr')).not.toContain('<img src=x>')
    expect(vueDialogueImage('monstre', 'gobelin', '<i>Gobelin</i>', 'goblin-head', 'fr')).not.toContain('<i>')
  })
})

describe('stockage des images', () => {
  it('sans IndexedDB : l’image sert, le jeu le sait', async () => {
    const durable = await poser(cle('heros', 'a'), PNG)
    expect(durable).toBe(false)
    expect(stockageDurable()).toBe(false)
    expect(image(cle('heros', 'a'))).toBe(PNG)
    await charger()
    expect(image(cle('heros', 'a'))).toBe(PNG)
  })
  it('stockage plein ou refusé : même chose, sans exception', async () => {
    vi.stubGlobal('indexedDB', { open: () => { throw new Error('plein') } })
    await expect(poser(cle('monstre', 'loup'), WEBP)).resolves.toBe(false)
    expect(image(cle('monstre', 'loup'))).toBe(WEBP)
    await expect(enlever(cle('monstre', 'loup'))).resolves.toBeUndefined()
    expect(image(cle('monstre', 'loup'))).toBeUndefined()
  })
  it('« Enlever » : l’icône revient', async () => {
    await poser(cle('monstre', 'gobelin'), WEBP)
    await enlever(cle('monstre', 'gobelin'))
    expect(visage('monstre', 'gobelin', 'goblin-head')).toContain('<svg')
  })
  it('prévient les vues à chaque changement', async () => {
    const { suivre } = await import('../src/ui/images')
    const f = vi.fn()
    suivre(f)
    await poser(cle('heros', 'a'), PNG)
    await enlever(cle('heros', 'a'))
    await charger()
    expect(f).toHaveBeenCalledTimes(3)
  })
  it('la sauvegarde du jeu ne contient aucun octet d’image', async () => {
    let contenu = ''
    vi.stubGlobal('localStorage', { getItem: () => (contenu || null), setItem: (_: string, v: string) => { contenu = v } })
    await poser(cle('heros', 'guerrier'), PNG)
    await poser(cle('monstre', 'gobelin'), WEBP)
    const r = chargerReglages()
    sauver(r)
    expect(contenu.length).toBeGreaterThan(100)
    expect(contenu).not.toContain('data:image')
    expect(contenu).not.toContain('base64')
    expect(contenu).not.toContain('blob:')
  })
})

describe('ménage', () => {
  const reglages = () => ({ ...chargerReglages(), campagne: null, partie: null, depart: null })
  it('une fiche supprimée perd son image ; les autres, et les monstres, restent', async () => {
    const r = reglages()
    const [a, b] = r.fiches
    await poser(cle('heros', a.id), PNG)
    await poser(cle('heros', b.id), PNG)
    await poser(cle('heros', 'supprime'), PNG)
    await poser(cle('monstre', 'gobelin'), WEBP)
    await menage(heroisUtilises(r))
    expect(image(cle('heros', a.id))).toBe(PNG)
    expect(image(cle('heros', b.id))).toBe(PNG)
    expect(image(cle('heros', 'supprime'))).toBeUndefined()
    expect(image(cle('monstre', 'gobelin'))).toBe(WEBP)
  })
  it('une campagne ou un combat en cours garde l’image d’un héros supprimé', async () => {
    const r = reglages()
    const f = { ...nouvelleFiche('clerc'), id: 'parti' }
    await poser(cle('heros', 'parti'), PNG)
    await poser(cle('heros', 'combat'), PNG)
    await poser(cle('heros', 'rejoue'), PNG)
    await poser(cle('heros', 'ouvert'), PNG)
    await poser(cle('heros', 'avant'), PNG)
    const garde = heroisUtilises({
      ...r,
      campagne: { heros: [f], avant: [{ ...f, id: 'avant' }] },
      partie: { heros: [{ id: 'combat' }] },
      depart: { fiches: [{ id: 'rejoue' }] },
    }, ['ouvert'])
    await menage(garde)
    for (const id of ['parti', 'combat', 'rejoue', 'ouvert', 'avant']) expect(image(cle('heros', id))).toBe(PNG)
    await menage(heroisUtilises(r))
    expect(image(cle('heros', 'parti'))).toBeUndefined()
  })
})

describe('héros gardés après une campagne', () => {
  it('chaque nouvelle fiche reprend l’image de son héros, avec son nouvel identifiant', async () => {
    const heros = ['guerrier', 'clerc'].map((c) => nouvelleFiche(c as 'guerrier'))
    const campagne = { moment: 'fin', issue: 'victoire', heros } as unknown as Campagne
    const avant = [{ ...nouvelleFiche('magicien'), id: 'autre' }]
    const fiches = garderHeros(campagne, avant, 24)
    const neufs = fiches.slice(avant.length)
    expect(neufs).toHaveLength(2)
    expect(neufs.every((f, i) => f.id !== heros[i].id)).toBe(true)
    await poser(cle('heros', heros[0].id), PNG)
    for (const [de, vers] of copiesDeHeros(heros, neufs)) await copier(de, vers)
    expect(image(cle('heros', neufs[0].id))).toBe(PNG)
    // Le second n'avait pas d'image : il n'en reçoit pas.
    expect(image(cle('heros', neufs[1].id))).toBeUndefined()
    expect(image(cle('heros', heros[0].id))).toBe(PNG)
  })
  it('quand la place manque, seuls les héros gardés sont copiés', () => {
    const heros = ['guerrier', 'clerc', 'magicien'].map((c) => nouvelleFiche(c as 'guerrier'))
    const campagne = { moment: 'fin', issue: 'victoire', heros } as unknown as Campagne
    const pleines = Array.from({ length: 23 }, (_, i) => ({ ...nouvelleFiche('guerrier'), id: `g-${i}` }))
    const neufs = garderHeros(campagne, pleines, 24).slice(pleines.length)
    expect(copiesDeHeros(heros, neufs)).toEqual([[`heros:${heros[0].id}`, `heros:${neufs[0].id}`]])
  })
})

describe('textes et vues', () => {
  it('chaque clé existe dans les deux langues, avec les mêmes {marques}', () => {
    const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
    expect(Object.keys(EN_IMAGES).sort()).toEqual(Object.keys(FR_IMAGES).sort())
    for (const k of Object.keys(FR_IMAGES) as (keyof typeof FR_IMAGES)[]) {
      expect(marques(EN_IMAGES[k])).toEqual(marques(FR_IMAGES[k]))
      expect(EN_IMAGES[k]).not.toBe('')
      expect(dictionnaire('en')[k]).toBe(EN_IMAGES[k])
      expect(dictionnaire('fr')[k]).toBe(FR_IMAGES[k])
    }
  })
  it('le bloc dit que rien ne sort de l’appareil, dans les deux langues', () => {
    expect(interieurZoneImage('heros', 'h', 'crossed-swords', 'fr')).toContain('rien n’est envoyé')
    expect(interieurZoneImage('heros', 'h', 'crossed-swords', 'en')).toContain('nothing is sent')
  })
  it('« Choisir une image » devient « Changer » et « Enlever » apparaît quand il y a une image', async () => {
    const sans = interieurZoneImage('heros', 'h', 'crossed-swords', 'fr')
    expect(sans).toContain('Choisir une image')
    expect(sans).not.toContain('data-a="image-enlever"')
    await poser(cle('heros', 'h'), PNG)
    const avec = interieurZoneImage('heros', 'h', 'crossed-swords', 'fr')
    expect(avec).toContain('Changer')
    expect(avec).toContain('data-a="image-enlever"')
    expect(avec).toContain('alt=""')
    expect(interieurZoneImage('heros', 'h', 'crossed-swords', 'en')).toContain('Remove the picture')
  })
  it('la fiche (création, import, modification) montre le bloc d’image ; la zone d’état est annoncée', () => {
    const f = nouvelleFiche('guerrier')
    for (const options of [{}, { nouvelle: true }]) for (const l of ['fr', 'en'] as const) {
      const html = vueFiche(f, options, l)
      expect(html).toContain('id="zone-image"')
      expect(html).toContain('role="status"')
    }
  })
  it('le cadrage a un aperçu au clavier, un zoom, valider et annuler, dans les deux langues', () => {
    for (const [l, mots] of [['fr', ['Valider', 'Annuler', 'Zoom']], ['en', ['Confirm', 'Cancel', 'Zoom']]] as const) {
      const html = vueCadrage(l)
      for (const m of mots) expect(html).toContain(m)
      expect(html).toContain('tabindex="0"')
      expect(html).toContain('type="range"')
    }
  })
  it('l’accueil : un bouton d’image par monstre de la rencontre libre, et l’image du héros sur sa carte', async () => {
    const r = { ...chargerReglages(), rencontre: 'libre' }
    expect(vueAccueil(r)).toContain('data-a="image-ouvrir"')
    await poser(cle('heros', r.fiches[0].id), PNG)
    await poser(cle('monstre', 'gobelin'), WEBP)
    const html = vueAccueil(r)
    expect(html).toContain(PNG)
    expect(html).toContain(WEBP)
    expect(html).not.toContain('<img src=')
  })
})

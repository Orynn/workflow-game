// Recherche dans « Mes rencontres » (ticket #173).
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nouvelleFiche } from '../src/moteur/fiches'
import { rencontresCherchees, type RencontreMaison } from '../src/moteur/rencontres-maison'
import { rechercheListe, vueListeRencontres, vueRencontresMaison } from '../src/ui/accueil'
import { nomMonstre } from '../src/ui/noms'
import { PROFILS } from '../src/moteur/monstres'
import { charger, type Reglages } from '../src/ui/stockage'
import { CLES } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  rechercheListe.texte = ''
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const rencontre = (n: number, nom: string, monstres = ['gobelin']): RencontreMaison => ({ id: `maison-rencontre-${n}`, nom, monstres })
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), rencontre: 'libre', ...plus })
const fiches = [nouvelleFiche('guerrier', 1)]
const liste = [rencontre(1, 'Embuscade'), rencontre(2, 'Repaire', ['ogre']), rencontre(3, 'Camp', ['gobelin', 'ogre']), rencontre(4, 'Élevée', new Array(8).fill('ogre'))]
const noms = (id: string) => nomMonstre(PROFILS[id], 'fr')
const lignes = (html: string) => (html.match(/data-a="rencontre-charger"/g) ?? []).length
const vue = (extra: Partial<Reglages> = {}, niveau: Parameters<typeof vueRencontresMaison>[1] = 'toutes') =>
  vueRencontresMaison(reglages({ rencontresMaison: liste, fiches, groupe: fiches.map((f) => f.id), ...extra }), niveau)

describe('rencontresCherchees', () => {
  it('par nom, par monstre, deux mots, accents et majuscules', () => {
    expect(rencontresCherchees(liste, 'embu', noms).map((x) => x.id)).toEqual(['maison-rencontre-1'])
    expect(rencontresCherchees(liste, 'OGRE', noms).map((x) => x.id)).toEqual(['maison-rencontre-2', 'maison-rencontre-3', 'maison-rencontre-4'])
    expect(rencontresCherchees(liste, 'camp ogre', noms).map((x) => x.id)).toEqual(['maison-rencontre-3'])
    expect(rencontresCherchees(liste, 'elevee', noms).map((x) => x.id)).toEqual(['maison-rencontre-4'])
  })
  it('mot absent : aucune ; ordre gardé', () => {
    expect(rencontresCherchees(liste, 'zzz', noms)).toEqual([])
    expect(rencontresCherchees(liste, 'camp zzz', noms)).toEqual([])
    const ids = rencontresCherchees(liste, 'o', noms).map((x) => x.id)
    expect(ids).toEqual([...ids].sort())
  })
  it('texte vide ou d’espaces : le même objet', () => {
    expect(rencontresCherchees(liste, '', noms)).toBe(liste)
    expect(rencontresCherchees(liste, '   ', noms)).toBe(liste)
  })
})

describe('Vue', () => {
  it('champ présent avec des rencontres, absent sans', () => {
    expect(vue()).toContain('data-rencontre-recherche')
    expect(vue()).toContain('maxlength="40"')
    expect(vue({ rencontresMaison: [] })).not.toContain('data-rencontre-recherche')
  })
  it('compte au pluriel et au singulier, et rien sans recherche ni niveau', () => {
    expect(vue()).not.toContain('affichées sur')
    rechercheListe.texte = 'ogre'
    expect(vue()).toContain('3 rencontres affichées sur 4')
    rechercheListe.texte = 'embu'
    expect(vue()).toContain('1 rencontre affichée sur 4')
  })
  it('recherche et niveau ensemble', () => {
    rechercheListe.texte = 'elevee'
    const html = vue({}, 'extrême')
    expect(lignes(html)).toBe(1)
    expect(lignes(vue({}, 'faible'))).toBe(0)
    expect(html).toContain('Élevée')
  })
  it('recherche sans résultat avec un niveau choisi : phrase de recherche, « Au hasard » grisé', () => {
    rechercheListe.texte = 'zzz'
    const html = vue({}, 'extrême')
    expect(html).toContain('Aucune de vos rencontres ne correspond à « zzz ».')
    expect(html).not.toContain('<ul')
    expect(html).toMatch(/data-a="rencontre-hasard"[^>]*disabled/)
  })
  it('noms de monstres dans les deux langues', () => {
    const n = nomMonstre(PROFILS.gobelin, 'en')
    rechercheListe.texte = n.toLowerCase()
    expect(lignes(vue({ langue: 'en' }))).toBeGreaterThan(0)
    expect(vue({ langue: 'en' })).toContain('encounter')
  })
  it('aucune : phrase avec < et & échappés, bouton pour effacer, « Au hasard » grisé', () => {
    rechercheListe.texte = '<b>&"x'
    const html = vue()
    expect(html).not.toContain('<b>')
    expect(html).toContain('Aucune de vos rencontres ne correspond à « &#60;b&#62;&#38;&#34;x ».')
    expect(html).toContain('rencontre-recherche-effacer')
    expect(html).not.toContain('<ul')
    expect(html).toMatch(/data-a="rencontre-hasard"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-hasard"/)
  })
  it('« Monter » et « Descendre » grisés dès qu’il y a une recherche, actifs ensuite', () => {
    rechercheListe.texte = 'o'
    const html = vue()
    expect(html).toMatch(/data-a="rencontre-monter"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-ordre"/)
    expect(html).toContain('id="rencontre-raison-ordre">« Monter » et « Descendre » attendent la liste entière, dans l’ordre enregistré.')
    rechercheListe.texte = '  '
    const apres = vue()
    expect(apres).not.toContain('rencontre-raison-ordre')
    expect(apres).not.toMatch(/data-a="rencontre-descendre"[^>]*maison-rencontre-1[^>]*disabled/)
  })
  it('la frappe ne redessine que la liste', () => {
    rechercheListe.texte = 'camp'
    const r = reglages({ rencontresMaison: liste, fiches, groupe: fiches.map((f) => f.id) })
    const html = vueListeRencontres(r)
    expect(html.startsWith('<div id="rencontres-resultats">')).toBe(true)
    expect(html).not.toContain('data-rencontre-recherche')
  })
  it('réglages et sauvegarde inchangés', () => {
    const r = reglages({ rencontresMaison: liste, fiches, groupe: fiches.map((f) => f.id) })
    const avant = JSON.stringify(r)
    rechercheListe.texte = 'ogre'
    vueRencontresMaison(r, 'toutes')
    expect(JSON.stringify(r)).toBe(avant)
    expect(contenu).toBeNull()
    expect(readFileSync('src/ui/stockage.ts', 'utf8')).not.toContain('rechercheListe')
  })
})

describe('Clés et garde-fous de main.ts', () => {
  it('clés', () => {
    for (const c of ['label', 'exemple', 'aucune', 'effacer']) expect(CLES).toContain(`rencontreMaison.recherche.${c}`)
  })
  it('pas de afficher() dans l’écouteur input, pas de data-filtre', () => {
    const main = readFileSync('src/ui/main.ts', 'utf8')
    const debut = main.indexOf("input[data-rencontre-recherche]")
    const fin = main.indexOf('})', debut)
    const ecouteur = main.slice(debut, fin)
    expect(ecouteur).not.toContain('afficher()')
    expect(ecouteur).not.toContain('data-filtre')
    expect(ecouteur).toContain('slice(0, 40)')
  })
})

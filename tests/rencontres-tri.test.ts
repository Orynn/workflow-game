// Tri de « Mes rencontres » (ticket #176).
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nouvelleFiche } from '../src/moteur/fiches'
import { difficulte } from '../src/moteur/monstres'
import { rencontresTriees, type RencontreMaison } from '../src/moteur/rencontres-maison'
import { rechercheListe, triDuMenu, triListe, vueListeRencontres, vueRencontresMaison } from '../src/ui/accueil'
import { charger, type Reglages } from '../src/ui/stockage'
import { CLES } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  rechercheListe.texte = ''
  triListe.tri = 'enregistre'
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const rencontre = (n: number, nom: string, monstres = ['gobelin']): RencontreMaison => ({ id: `maison-rencontre-${n}`, nom, monstres })
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), rencontre: 'libre', ...plus })
const fiches = [nouvelleFiche('guerrier', 1)]
const niveaux = fiches.map((f) => f.niveau)
const dur = new Array(8).fill('ogre')
const liste = [rencontre(1, 'Zèbre'), rencontre(2, 'Camp 10', dur), rencontre(3, 'camp 2'), rencontre(4, 'Élan', dur), rencontre(5, 'Abri')]
const ids = (l: RencontreMaison[]) => l.map((x) => x.id.replace('maison-rencontre-', ''))
const vue = (extra: Partial<Reglages> = {}, niveau: Parameters<typeof vueRencontresMaison>[1] = 'toutes') =>
  vueRencontresMaison(reglages({ rencontresMaison: liste, fiches, groupe: fiches.map((f) => f.id), ...extra }), niveau)
const ordreHtml = (html: string) => [...html.matchAll(/data-a="rencontre-charger" data-id="maison-rencontre-(\d+)"/g)].map((m) => m[1])

describe('rencontresTriees', () => {
  it('ordre enregistré : le même objet', () => {
    expect(rencontresTriees(liste, niveaux, 'enregistre', 'fr')).toBe(liste)
  })
  it('nom : accents, majuscules, nombres dans l’ordre', () => {
    expect(ids(rencontresTriees(liste, niveaux, 'nom', 'fr'))).toEqual(['5', '3', '2', '4', '1'])
  })
  it('deux noms égaux (sans accents ni majuscules) : l’ordre enregistré décide', () => {
    const l = [rencontre(1, 'Élan'), rencontre(2, 'elan'), rencontre(3, 'Abri')]
    expect(ids(rencontresTriees(l, niveaux, 'nom', 'fr'))).toEqual(['3', '1', '2'])
  })
  it('nom : même résultat dans les deux langues', () => {
    expect(ids(rencontresTriees(liste, niveaux, 'nom', 'en'))).toEqual(['5', '3', '2', '4', '1'])
  })
  it('une seule rencontre restante : le tri gardé n’a plus d’effet ni de phrase', () => {
    triListe.tri = 'nom'
    const html = vue({ rencontresMaison: [liste[0]] })
    expect(html).not.toContain('Liste triée')
    expect(html).not.toContain('rencontre-raison-ordre')
  })
  it('difficulté : de faible à extrême, égalité stable', () => {
    const d = (x: RencontreMaison) => difficulte(niveaux, x.monstres)
    expect(d(liste[0])).not.toBe(d(liste[1]))
    const tri = rencontresTriees(liste, niveaux, 'difficulte', 'fr')
    expect(ids(tri)).toEqual(['1', '3', '5', '2', '4'])
  })
  it('difficulté sans héros : liste inchangée', () => {
    expect(rencontresTriees(liste, [], 'difficulte', 'fr')).toBe(liste)
  })
  it('la liste reçue n’est jamais modifiée', () => {
    const copie = JSON.stringify(liste)
    rencontresTriees(liste, niveaux, 'nom', 'fr')
    rencontresTriees(liste, niveaux, 'difficulte', 'en')
    expect(JSON.stringify(liste)).toBe(copie)
  })
  it('triDuMenu : valeur inconnue = ordre enregistré', () => {
    expect(triDuMenu('nom')).toBe('nom')
    expect(triDuMenu('difficulte')).toBe('difficulte')
    expect(triDuMenu('x')).toBe('enregistre')
  })
})

describe('Vue', () => {
  it('menu absent à 0 et 1 rencontre, présent à 2', () => {
    expect(vue({ rencontresMaison: [] })).not.toContain('data-tri')
    expect(vue({ rencontresMaison: [liste[0]] })).not.toContain('data-tri')
    expect(vue({ rencontresMaison: liste.slice(0, 2) })).toContain('<select data-tri data-cle="rencontre-tri">')
    expect(vue()).toContain('Trier par')
  })
  it('option « Difficulté » absente sans héros', () => {
    expect(vue()).toContain('value="difficulte"')
    const sans = vue({ groupe: [] })
    expect(sans).toContain('value="nom"')
    expect(sans).not.toContain('value="difficulte"')
  })
  it('ordre des lignes dans le HTML', () => {
    expect(ordreHtml(vue())).toEqual(['1', '2', '3', '4', '5'])
    triListe.tri = 'nom'
    expect(ordreHtml(vue())).toEqual(['5', '3', '2', '4', '1'])
    triListe.tri = 'difficulte'
    expect(ordreHtml(vue())).toEqual(['1', '3', '5', '2', '4'])
  })
  it('tri avec filtre de niveau et recherche ensemble', () => {
    triListe.tri = 'nom'
    rechercheListe.texte = 'ogre'
    expect(ordreHtml(vue())).toEqual(['2', '4'])
    expect(ordreHtml(vue({}, 'extrême'))).toEqual(['2', '4'])
    expect(ordreHtml(vue({}, 'faible'))).toEqual([])
    rechercheListe.texte = 'camp'
    expect(ordreHtml(vue())).toEqual(['3', '2'])
  })
  it('« Monter » et « Descendre » grisés avec la raison liée, actifs en ordre enregistré', () => {
    const actif = vue()
    expect(actif).not.toContain('rencontre-raison-ordre')
    expect(actif).not.toMatch(/data-a="rencontre-descendre"[^>]*maison-rencontre-1[^>]*disabled/)
    triListe.tri = 'nom'
    const html = vue()
    expect(html).toMatch(/data-a="rencontre-monter"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-ordre"/)
    expect(html).toMatch(/data-a="rencontre-descendre"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-ordre"/)
    expect(html.match(/id="rencontre-raison-ordre"/g)).toHaveLength(1)
    expect(html).toContain('« Monter » et « Descendre » attendent la liste entière, dans l’ordre enregistré.')
  })
  it('raison présente une seule fois avec une recherche et un tri', () => {
    triListe.tri = 'nom'
    rechercheListe.texte = 'o'
    expect(vue().match(/id="rencontre-raison-ordre"/g)).toHaveLength(1)
  })
  it('phrase de statut', () => {
    expect(vue()).not.toContain('Liste triée')
    triListe.tri = 'nom'
    expect(vue()).toContain('role="status">Liste triée par nom.')
    triListe.tri = 'difficulte'
    expect(vue()).toContain('Liste triée par difficulté.')
    expect(vue({ langue: 'en' })).toContain('List sorted by difficulty.')
  })
  it('groupe vidé pendant le tri par difficulté : ordre enregistré, choix gardé', () => {
    triListe.tri = 'difficulte'
    const html = vue({ groupe: [] })
    expect(ordreHtml(html)).toEqual(['1', '2', '3', '4', '5'])
    expect(html).not.toContain('Liste triée')
    expect(html).not.toMatch(/data-a="rencontre-monter"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-ordre"/)
    expect(triListe.tri).toBe('difficulte')
    expect(ordreHtml(vue())).toEqual(['1', '3', '5', '2', '4'])
  })
  it('recherche sans résultat : la phrase « aucune » reste', () => {
    triListe.tri = 'nom'
    rechercheListe.texte = 'zzz'
    const html = vue()
    expect(html).toContain('Aucune de vos rencontres ne correspond à « zzz ».')
    expect(html).toContain('data-tri')
  })
  it('un seul résultat : le menu reste', () => {
    rechercheListe.texte = 'abri'
    expect(vue()).toContain('data-tri')
  })
  it('< et & dans les noms sont échappés', () => {
    triListe.tri = 'nom'
    const html = vue({ rencontresMaison: [rencontre(1, '<b>&x'), rencontre(2, 'a')] })
    expect(html).not.toContain('<b>')
    expect(html).toContain('&#60;b&#62;&#38;x')
  })
  it('la frappe ne redessine que la liste, avec le statut du tri', () => {
    triListe.tri = 'nom'
    const html = vueListeRencontres(reglages({ rencontresMaison: liste, fiches, groupe: fiches.map((f) => f.id) }))
    expect(html.startsWith('<div id="rencontres-resultats">')).toBe(true)
    expect(html).toContain('Liste triée par nom.')
    expect(html).not.toContain('data-tri')
  })
  it('réglages et sauvegarde inchangés', () => {
    const r = reglages({ rencontresMaison: liste, fiches, groupe: fiches.map((f) => f.id) })
    const avant = JSON.stringify(r)
    triListe.tri = 'nom'
    vueRencontresMaison(r, 'toutes')
    expect(JSON.stringify(r)).toBe(avant)
    expect(contenu).toBeNull()
    expect(readFileSync('src/ui/stockage.ts', 'utf8')).not.toContain('triListe')
  })
})

describe('Clés et garde-fous de main.ts', () => {
  it('clés', () => {
    for (const c of ['label', 'enregistre', 'nom', 'difficulte', 'statut.nom', 'statut.difficulte']) expect(CLES).toContain(`rencontreMaison.tri.${c}`)
  })
  const main = readFileSync('src/ui/main.ts', 'utf8')
  it('écouteur data-tri : lit par triDuMenu, redessine, focus sur le menu', () => {
    const debut = main.indexOf("select[data-tri]")
    const ecouteur = main.slice(debut, main.indexOf('})', debut))
    expect(ecouteur).toContain('triDuMenu(champ.value)')
    expect(ecouteur).toContain('afficher()')
    expect(ecouteur).toContain('rencontre-tri')
  })
  it('liste vidée : le tri revient à « Ordre enregistré »', () => {
    expect(main.match(/rechercheListe\.texte = ''; triListe\.tri = 'enregistre'/g)).toHaveLength(2)
  })
  it('« Au hasard » ne dépend pas du tri', () => {
    const debut = main.indexOf("'rencontre-hasard': ()")
    const bloc = main.slice(debut, main.indexOf('},', debut))
    expect(bloc).not.toContain('triListe')
    expect(bloc).not.toContain('rencontresTriees')
  })
  it('« Au hasard » tire parmi les rencontres filtrées, pas triées', () => {
    expect(readFileSync('src/ui/accueil.ts', 'utf8')).toMatch(/rencontresTirables = [^\n]*\.filtrees/)
  })
})

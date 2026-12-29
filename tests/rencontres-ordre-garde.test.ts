// « Garder cet ordre » dans « Mes rencontres » (ticket #178).
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nouvelleFiche } from '../src/moteur/fiches'
import { garderOrdre, rencontresTriees, type RencontreMaison } from '../src/moteur/rencontres-maison'
import { choixListe, ordreAffiche, rechercheListe, triListe, vueConfirmerOrdre, vueRencontresMaison } from '../src/ui/accueil'
import { charger, sauver, type Reglages } from '../src/ui/stockage'
import { CLES } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  rechercheListe.texte = ''
  triListe.tri = 'enregistre'
  choixListe.difficulte = 'toutes'
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const rencontre = (n: number, nom: string, monstres = ['gobelin']): RencontreMaison => ({ id: `maison-rencontre-${n}`, nom, monstres })
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), rencontre: 'libre', ...plus })
const fiches = [nouvelleFiche('guerrier', 1)]
const niveaux = fiches.map((f) => f.niveau)
const dur = new Array(8).fill('ogre')
const liste = [rencontre(1, 'Zèbre'), rencontre(2, 'Camp 10', dur), rencontre(3, 'camp 2'), rencontre(4, 'Élan', dur), rencontre(5, 'Abri')]
const ids = (l: RencontreMaison[]) => l.map((x) => x.id.replace('maison-rencontre-', ''))
const reg = (extra: Partial<Reglages> = {}) => reglages({ rencontresMaison: liste, fiches, groupe: fiches.map((f) => f.id), ...extra })
const vue = (extra: Partial<Reglages> = {}) => vueRencontresMaison(reg(extra), choixListe.difficulte)

describe('garderOrdre', () => {
  it('par nom', () => {
    expect(ids(garderOrdre(liste, rencontresTriees(liste, niveaux, 'nom', 'fr')))).toEqual(['5', '3', '2', '4', '1'])
  })
  it('par difficulté, égalité : l’ordre d’avant décide', () => {
    expect(ids(garderOrdre(liste, rencontresTriees(liste, niveaux, 'difficulte', 'fr')))).toEqual(['1', '3', '5', '2', '4'])
  })
  it('deux noms égaux : l’ordre d’avant décide', () => {
    const l = [rencontre(1, 'Élan'), rencontre(2, 'elan'), rencontre(3, 'Abri')]
    expect(ids(garderOrdre(l, rencontresTriees(l, niveaux, 'nom', 'fr')))).toEqual(['3', '1', '2'])
  })
  it('déjà dans cet ordre : le même objet', () => {
    expect(garderOrdre(liste, liste)).toBe(liste)
    expect(garderOrdre(liste, [...liste])).toBe(liste)
  })
  it('une rencontre absente de l’affichage va à la fin, dans l’ordre enregistré', () => {
    expect(ids(garderOrdre(liste, [liste[4], liste[2]]))).toEqual(['5', '3', '1', '2', '4'])
  })
  it('un identifiant inconnu est ignoré', () => {
    expect(ids(garderOrdre(liste, [rencontre(9, 'x'), liste[1], liste[0]]))).toEqual(['2', '1', '3', '4', '5'])
  })
  it('les listes reçues ne sont jamais modifiées', () => {
    const copie = JSON.stringify(liste)
    const affichees = rencontresTriees(liste, niveaux, 'nom', 'fr')
    const copieA = JSON.stringify(affichees)
    garderOrdre(liste, affichees)
    expect(JSON.stringify(liste)).toBe(copie)
    expect(JSON.stringify(affichees)).toBe(copieA)
  })
  it('identifiants, noms, troupes et terrains inchangés', () => {
    const l = [{ ...rencontre(1, 'B'), terrain: {} }, rencontre(2, 'A', ['ogre', 'gobelin'])] as RencontreMaison[]
    const apres = garderOrdre(l, rencontresTriees(l, niveaux, 'nom', 'fr'))
    expect(apres).toHaveLength(2)
    for (const x of l) expect(apres.find((y) => y.id === x.id)).toEqual(x)
  })
  it('aller-retour par la sauvegarde avec le nouvel ordre', () => {
    const apres = garderOrdre(liste, rencontresTriees(liste, niveaux, 'nom', 'fr'))
    sauver(reglages({ rencontresMaison: apres }))
    expect(ids(charger().rencontresMaison)).toEqual(['5', '3', '2', '4', '1'])
  })
})

describe('Vue', () => {
  const bouton = (html: string) => html.match(/<button[^>]*data-a="rencontre-ordonner"[^>]*>/)?.[0]
  it('absent en « Ordre enregistré », à 0 et 1 rencontre', () => {
    expect(vue()).not.toContain('rencontre-ordonner')
    triListe.tri = 'nom'
    expect(vue({ rencontresMaison: [] })).not.toContain('rencontre-ordonner')
    expect(vue({ rencontresMaison: [liste[0]] })).not.toContain('rencontre-ordonner')
  })
  it('présent et actif en tri par nom', () => {
    triListe.tri = 'nom'
    const html = vue()
    expect(bouton(html)).toContain('data-cle="rencontre-ordonner"')
    expect(bouton(html)).not.toContain('disabled')
    expect(html).toContain('Garder cet ordre')
    expect(html).not.toContain('rencontre-raison-garder-ordre')
  })
  it('grisé avec raison : recherche, niveau, déjà trié', () => {
    triListe.tri = 'nom'
    rechercheListe.texte = 'o'
    let html = vue()
    expect(bouton(html)).toContain('disabled aria-disabled="true" aria-describedby="rencontre-raison-garder-ordre"')
    expect(html).toContain('id="rencontre-raison-garder-ordre">Affichez toutes les rencontres pour garder cet ordre.')
    rechercheListe.texte = ''
    choixListe.difficulte = 'extrême'
    html = vue()
    expect(bouton(html)).toContain('disabled')
    expect(html).toContain('Affichez toutes les rencontres')
    choixListe.difficulte = 'toutes'
    html = vue({ rencontresMaison: [rencontre(1, 'A'), rencontre(2, 'B')] })
    expect(bouton(html)).toContain('disabled')
    expect(html).toContain('id="rencontre-raison-garder-ordre">La liste est déjà dans cet ordre.')
  })
  it('en anglais', () => {
    triListe.tri = 'nom'
    expect(vue({ langue: 'en' })).toContain('Keep this order')
    rechercheListe.texte = 'o'
    expect(vue({ langue: 'en' })).toContain('Show all the encounters to keep this order.')
  })
  it('groupe vidé pendant le tri par difficulté : plus de bouton', () => {
    triListe.tri = 'difficulte'
    expect(vue()).toContain('rencontre-ordonner')
    expect(vue({ groupe: [] })).not.toContain('rencontre-ordonner')
  })
  it('ordreAffiche : tri effectif et rangement', () => {
    triListe.tri = 'nom'
    const o = ordreAffiche(reg(), 'toutes')
    expect(o.tri).toBe('nom')
    expect(o.actif).toBe(false)
    expect(ids(o.affichees)).toEqual(['5', '3', '2', '4', '1'])
  })
  it('la boîte : titre, phrase, boutons, langues, échappement', () => {
    const fr = vueConfirmerOrdre('nom', 'fr')
    expect(fr).toContain('Garder l’ordre par nom ?')
    expect(fr).toContain('Votre ordre actuel sera remplacé. Il ne pourra pas être retrouvé.')
    expect(fr).toContain('>Annuler<')
    expect(fr).toContain('data-a="rencontre-ordonner-valider"')
    expect(vueConfirmerOrdre('difficulte', 'fr')).toContain('par difficulté ?')
    expect(vueConfirmerOrdre('nom', 'en')).toContain('Keep the order by name?')
  })
  it('< et & dans les noms sont échappés', () => {
    triListe.tri = 'nom'
    const html = vue({ rencontresMaison: [rencontre(1, '<b>&x'), rencontre(2, 'a')] })
    expect(html).not.toContain('<b>')
  })
  it('la vue ne change ni les réglages ni la sauvegarde', () => {
    const r = reg()
    const avant = JSON.stringify(r)
    triListe.tri = 'nom'
    vueRencontresMaison(r, 'toutes')
    expect(JSON.stringify(r)).toBe(avant)
    expect(contenu).toBeNull()
  })
})

describe('Clés et garde-fous de main.ts', () => {
  it('clés fr et en', () => {
    for (const c of ['', '.titre.nom', '.titre.difficulte', '.texte', '.valider', '.fait.nom', '.fait.difficulte', '.deja', '.filtre']) expect(CLES).toContain(`rencontreMaison.ordonner${c}`)
  })
  const main = readFileSync('src/ui/main.ts', 'utf8')
  const bloc = (nom: string) => { const d = main.indexOf(`'${nom}': () =>`); return main.slice(d, main.indexOf('\n  },', d)) }
  it('ouverture : garde-fou puis boîte', () => {
    const b = bloc('rencontre-ordonner')
    expect(b).toContain("tri === 'enregistre' || actif")
    expect(b).toContain('montrer(vueConfirmerOrdre')
  })
  it('validation : boîte fermée avant l’écriture, tri remis, focus sur le menu', () => {
    const b = bloc('rencontre-ordonner-valider')
    expect(b.indexOf('dialogue.close()')).toBeGreaterThan(-1)
    expect(b.indexOf('dialogue.close()')).toBeLessThan(b.indexOf('sauver(r)'))
    expect(b).toContain('if (!dialogue.open) return')
    expect(b).toContain("tri === 'enregistre' || actif")
    expect(b).toContain('garderOrdre(gardees, affichees)')
    expect(b).toContain("triListe.tri = 'enregistre'")
    expect(b).toContain('rencontre-tri')
    expect(b).not.toContain('r.libre')
    expect(b).not.toContain('r.groupe')
  })
})

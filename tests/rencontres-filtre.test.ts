// Filtre de difficulté de « Mes rencontres » (ticket #170).
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { RencontreMaison } from '../src/moteur/rencontres-maison'
import { choixListe, vueRencontresMaison } from '../src/ui/accueil'
import { charger, type Reglages } from '../src/ui/stockage'
import { CLES } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const rencontre = (n: number, nom: string, monstres = ['gobelin']): RencontreMaison => ({ id: `maison-rencontre-${n}`, nom, monstres })
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), rencontre: 'libre', ...plus })
const groupe = (niveau: number, n = 1) => {
  const fiches = Array.from({ length: n }, () => nouvelleFiche('guerrier', niveau))
  return { fiches, groupe: fiches.map((f) => f.id) }
}
const faible = rencontre(1, 'Petit')
const extreme = rencontre(2, 'Horde', new Array(8).fill('ogre'))
const liste = [faible, extreme, rencontre(3, 'Autre petit')]
const lignes = (html: string) => (html.match(/data-a="rencontre-charger"/g) ?? []).length
const vue = (extra: Partial<Reglages> = {}, filtre: Parameters<typeof vueRencontresMaison>[1] = 'toutes') =>
  vueRencontresMaison(reglages({ rencontresMaison: liste, ...groupe(1), ...extra }), filtre)

describe('Filtre de difficulté de « Mes rencontres » (ticket #170)', () => {
  it('« Toutes » : menu, nombres, toutes les lignes, pas de phrase de compte', () => {
    const html = vue()
    expect(html).toContain('data-liste')
    expect(html).toContain('toutes (3)')
    expect(html).toContain('faible (2)')
    expect(lignes(html)).toBe(3)
    expect(html).not.toContain('affichées sur')
    expect(html).not.toContain('rencontre-raison-ordre')
  })
  it('un niveau : lignes de ce niveau dans l’ordre, phrase de compte (pluriel et singulier)', () => {
    const f = vue({}, 'faible')
    expect(lignes(f)).toBe(2)
    expect(f.indexOf('Petit')).toBeLessThan(f.indexOf('Autre petit'))
    expect(f).not.toContain('Horde')
    expect(f).toContain('2 rencontres affichées sur 3')
    expect(vue({}, 'extrême')).toContain('1 rencontre affichée sur 3')
  })
  it('niveau vide : phrase, pas de liste, menu gardé', () => {
    const html = vue({}, 'élevée')
    expect(lignes(html)).toBe(0)
    expect(html).not.toContain('<ul')
    expect(html).toContain('Aucune de vos rencontres n’est de difficulté « élevée » pour ce groupe.')
    expect(html).toContain('data-liste')
  })
  it('sans groupe : pas de menu, liste entière ; sans rencontre : pas de menu', () => {
    const html = vue({ groupe: [] }, 'faible')
    expect(html).not.toContain('data-liste')
    expect(lignes(html)).toBe(3)
    expect(vue({ rencontresMaison: [] })).not.toContain('data-liste')
  })
  it('« Monter » et « Descendre » grisés avec la raison seulement si un niveau est choisi', () => {
    const f = vue({}, 'faible')
    expect(f).toMatch(/data-a="rencontre-monter"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-ordre"/)
    expect(f).toMatch(/data-a="rencontre-descendre"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-ordre"/)
    expect(f).toContain('id="rencontre-raison-ordre">« Monter » et « Descendre » attendent la liste entière, dans l’ordre enregistré.')
    const toutes = vue()
    expect(toutes).not.toMatch(/data-a="rencontre-descendre"[^>]*maison-rencontre-1[^>]*disabled/)
    expect(toutes).not.toContain('rencontre-raison-ordre')
  })
  it('un seul menu : « Au hasard » suit le niveau choisi, et se grise si rien n’est affiché', () => {
    expect(vue({}, 'faible').match(/<select data-liste/g)).toHaveLength(1)
    expect(vue({}, 'faible')).not.toMatch(/data-a="rencontre-hasard"[^>]*disabled/)
    const vide = vue({}, 'élevée')
    expect(vide).toMatch(/data-a="rencontre-hasard"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-hasard"/)
    expect(vide.match(/Aucune de vos rencontres/g)).toHaveLength(1)
  })
  it('les nombres suivent le groupe', () => {
    expect(vue()).toContain('extrême (1)')
    expect(vue({ ...groupe(20, 4) })).toContain('extrême (0)')
  })
  it('< et & échappés, réglages inchangés, anglais', () => {
    const r = reglages({ rencontresMaison: [rencontre(1, 'A<b>&B')], ...groupe(3) })
    const avant = JSON.stringify(r)
    expect(vueRencontresMaison(r, 'faible')).not.toContain('<b>')
    expect(JSON.stringify(r)).toBe(avant)
    const en = vueRencontresMaison({ ...reglages({ rencontresMaison: liste, ...groupe(1) }), langue: 'en' }, 'faible')
    expect(en).toContain('2 encounters shown out of 3')
    expect(en).toContain('Difficulty<select')
  })
  it('clés et garde-fous de main.ts', () => {
    for (const c of ['afficher', 'toutes', 'option', 'compte', 'compte.un', 'aucune', 'ordre']) expect(CLES).toContain(`rencontreMaison.liste.${c}`)
    expect(readFileSync('src/ui/main.ts', 'utf8')).toContain('select[data-liste]')
    const main = readFileSync('src/ui/main.ts', 'utf8')
    expect(main.slice(main.indexOf('function afficher()'), main.indexOf('const actif = document.activeElement'))).toContain("choixListe.difficulte = 'toutes'")
    expect(readFileSync('src/ui/stockage.ts', 'utf8')).not.toContain('choixListe')
    expect(choixListe.difficulte).toBe('toutes')
  })
})

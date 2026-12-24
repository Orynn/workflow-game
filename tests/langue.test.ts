import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NOMS_TYPES, RENCONTRES } from '../src/moteur/monstres'
import { COUVERTS, ZONES } from '../src/moteur/terrain'
import { rencontreTraduite, TRANCHES } from '../src/ui/accueil'
import { vueAccueil } from './tous-ecrans'
import { charger, sauver, type Reglages } from '../src/ui/stockage'
import { CLES, dictionnaire, nb, RENCONTRES_EN, t, type Cle } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const reglages = (langue: 'fr' | 'en', rencontre = 'embuscade'): Reglages => ({ ...charger(), langue, rencontre })
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()

describe('choix de la langue', () => {
  it('l’accueil est en français par défaut', () => {
    const r = charger()
    expect(r.langue).toBe('fr')
    const html = vueAccueil(r)
    expect(html).toContain('Lancer le combat')
    expect(html).toContain('Consulter le SRD')
  })
  it('l’accueil en anglais : titres, boutons, consignes, rencontres', () => {
    const html = vueAccueil(reglages('en'))
    for (const x of ['Start combat', 'Read the rules', 'Browse the SRD', 'The party', 'The encounter', 'Import a PDF sheet', 'Custom encounter', 'Ambush on the road', 'Difficulty for this party', 'moderate']) expect(html).toContain(x)
    for (const x of ['Lancer le combat', 'Lire les règles', 'La rencontre', 'Embuscade sur la route', 'Rencontre libre']) expect(html).not.toContain(x)
  })
  it('propose Français et English, avec la langue active marquée', () => {
    const html = vueAccueil(reglages('en'))
    expect(html).toMatch(/data-a="langue" data-id="fr"[^>]*aria-pressed="false">Français/)
    expect(html).toMatch(/data-a="langue" data-id="en"[^>]*aria-pressed="true">English/)
  })
  it('se souvient de la langue d’une partie à l’autre, et la même que celle du SRD', () => {
    const r = charger()
    r.langue = 'en'
    sauver(r)
    expect(charger().langue).toBe('en')
    expect(vueAccueil(charger())).toContain('Start combat')
  })
  it.each(['de', 3, null, undefined])('une langue inconnue (%s) redevient le français', (valeur) => {
    contenu = JSON.stringify({ langue: valeur })
    expect(charger().langue).toBe('fr')
  })
  it('traduit aussi la rencontre libre, le terrain et le pied de page', () => {
    const libre = vueAccueil(reglages('en', 'libre'))
    for (const x of ['Monster name', 'Type', 'Challenge', 'Fan game, 5E compatible.', 'This work includes material from the System Reference Document 5.2.1']) expect(libre).toContain(x)
    expect(libre).toContain('may be drawn at random')
    expect(vueAccueil(reglages('en', 'bandits'))).toContain('Cover: barrels in the back of the monsters.')
    expect(vueAccueil(reglages('en', 'crypte'))).toContain('everyone is in the open')
  })
  it('marque la langue de l’accueil pour les lecteurs d’écran', () => {
    expect(vueAccueil(reglages('en'))).toContain('<main class="accueil menu" lang="en">')
    expect(vueAccueil(reglages('en'))).toContain('<main class="accueil ecran" lang="en">')
    expect(vueAccueil(reglages('fr'))).toContain('<main class="accueil menu" lang="fr">')
    expect(vueAccueil(reglages('fr'))).toContain('<main class="accueil ecran" lang="fr">')
  })
  it('garde l’attribution française mot pour mot en français', () => {
    expect(vueAccueil(charger())).toContain('Cette œuvre inclut du matériel issu du System Reference Document 5.2.1')
  })
})

describe('dictionnaires', () => {
  it('chaque clé est traduite, avec les mêmes {marques}', () => {
    for (const cle of CLES) {
      expect(dictionnaire('en')[cle], cle).toBeTruthy()
      expect(marques(dictionnaire('en')[cle]), cle).toEqual(marques(dictionnaire('fr')[cle]))
    }
  })
  it('chaque version de chaque rencontre prête a son texte anglais', () => {
    for (const x of RENCONTRES) for (const p of x.paliers) {
      expect(RENCONTRES_EN[`${x.id}-${p.depuis}`], `${x.id}-${p.depuis}`).toBeTruthy()
      expect(rencontreTraduite(x.id, [p.depuis], 'en').nom).not.toBe(p.nom)
      expect(rencontreTraduite(x.id, [p.depuis], 'fr').nom).toBe(p.nom)
    }
  })
  it('chaque famille de monstres, chaque difficulté et chaque tranche a sa clé', () => {
    for (const k of Object.keys(NOMS_TYPES)) expect(CLES).toContain(`libre.type.${k}` as Cle)
    for (const d of ['faible', 'modérée', 'élevée', 'extrême']) expect(CLES).toContain(`difficulte.${d}` as Cle)
    for (const [k] of TRANCHES) expect(CLES).toContain(`libre.tranche.${k}` as Cle)
    for (const id of [...Object.keys(COUVERTS), ...Object.keys(ZONES)]) expect(CLES).toContain(`terrain.${id}` as Cle)
    for (const rang of ['avant', 'arriere', 'heros', 'monstres']) expect(CLES).toContain(`terrain.${rang}` as Cle)
  })
  it('remplace les marques et accorde le pluriel selon la langue', () => {
    expect(t('fr', 'rencontre.retirerNom', { nom: 'Loup' })).toBe('Retirer : Loup')
    expect(t('en', 'rencontre.retirerNom', { nom: 'Wolf' })).toBe('Remove: Wolf')
    expect(nb('fr', 0, 'groupe.sorts')).toBe('0 sort')
    expect(nb('fr', 2, 'groupe.sorts')).toBe('2 sorts')
    expect(nb('en', 1, 'groupe.sorts')).toBe('1 spell')
    expect(nb('en', 0, 'groupe.sorts')).toBe('0 spells')
  })
})

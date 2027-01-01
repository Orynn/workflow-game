// Ticket #231 : les petits traits des monstres. Blurred Form (méphite de vapeur), Aversion to Fire (golem de chair), War Cry (géant du givre),
// Adhesive (mimique) ; retraits avec leur raison : Confer Fire Resistance, Draconic Origin, Protection.
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
// @ts-ignore le script de conversion est du JavaScript
import { RAISONS_SANS_USAGE as RAISONS } from '../scripts/monstres-noms.mjs'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { GABARITS } from '../src/moteur/messages'
import { defDepuisProfil } from '../src/moteur/monstres-maison'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Partie } from '../src/moteur/types'
import { particularites } from '../src/ui/combat'
import { texteEvenement } from '../src/ui/textes-journal'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

/** Les héros se laissent toucher (999 PV) ; les dés des héros alternent 20 et 1 (un désavantage garde le 1), ceux des monstres sont à 12. */
function partie(monstres: string[], classes: Classe[]): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 14, pv: 999, pvMax: 999, traits: [], resistances: [], inflexible: 0, etats: {}, reaction: true, action: true, bonus: true, mouvement: true })
  for (const m of p.monstres) { m.intention = null; m.pv = m.pvMax = 5000 }
  p.journal = []
  p.destin = { heros: Array.from({ length: 200 }, (_, i) => (i % 2 ? 20 : 1)), monstres: Array<number>(200).fill(12) }
  return p
}
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
const note = (id: string) => PROFILS[id].simplifie ?? []
/** `agir` rend une copie de la partie. */
const tirer = (p: Partie, classe: Classe) => agir(p, { type: 'base', heros: classe, cible: p.monstres[0].id })
const fin = (p: Partie) => agir(p, { type: 'fin' })

describe('retraits avec leur raison', () => {
  const NOMS = ['Confer Fire Resistance', 'Draconic Origin', 'Protection']
  const doc = readFileSync(new URL('../docs/combat-cartes.md', import.meta.url), 'utf8')
  it.each(NOMS)('%s : une raison écrite, dans le script et dans la doc, et plus dans simplifie', (nom) => {
    expect((RAISONS as Record<string, string>)[nom]?.length, nom).toBeGreaterThan(40)
    expect(MONSTRES.filter((m) => m.simplifie?.includes(nom)).map((m) => m.id), nom).toEqual([])
    expect(doc, nom).toMatch(new RegExp(`- \\*\\*${nom}\\*\\*`))
  })
  it('les noms joués quittent simplifie ; ceux qui restent sont notés', () => {
    const joues = ['Blurred Form', 'Aversion to Fire', 'War Cry', 'Adhesive']
    expect(MONSTRES.filter((m) => m.simplifie?.some((x) => joues.includes(x))).map((m) => m.id)).toEqual([])
    expect(MONSTRES.some((m) => m.simplifie?.includes('Pursuit'))).toBe(true)
    expect(MONSTRES.some((m) => m.simplifie?.includes('Burst of Ingenuity'))).toBe(true)
    expect(MONSTRES.some((m) => m.simplifie?.includes('Shadow Stealth'))).toBe(true)
    expect(note('geant-givre')).not.toContain('War Cry')
  })
})

describe('les valeurs viennent du texte du SRD', () => {
  const srd = readFileSync(new URL('../scripts/srd-monstres.json', import.meta.url), 'utf8')
  it('méphite, golem, géant du givre, mimique', () => {
    expect(srd).toContain('Attack rolls against the mephit are made with {@variantrule Disadvantage} unless the mephit has the {@condition Incapacitated} condition.')
    expect(srd).toContain('until the end of its next turn.')
    expect(srd).toContain('gains 16 ({@dice 2d10 + 5}) {@variantrule Temporary Hit Points}')
    expect(srd).toContain('(escape {@dc 13})')
    expect(PROFILS['steam-mephit'].flou).toBe(true)
    expect(PROFILS['flesh-golem'].aversionFeu).toBe(true)
    expect(PROFILS['geant-givre'].cri).toEqual({ des: 2, plus: 5, recharge: 1 / 3 })
    expect(PROFILS.mimic.colle).toEqual({ dd: 13 })
  })
})

describe('Blurred Form', () => {
  it('le coup d’un héros a le désavantage ; neutralisé, le méphite n’en a plus', () => {
    const p = tirer(partie(['steam-mephit'], ['guerrier']), 'guerrier')
    expect(p.monstres[0].pv).toBe(5000)
    const q0 = partie(['steam-mephit'], ['guerrier'])
    q0.monstres[0].etats.etourdi = { jusqua: null }
    expect(tirer(q0, 'guerrier').monstres[0].pv).toBeLessThan(5000)
  })
  it('un monstre sans ce trait n’a pas de désavantage', () => {
    expect(tirer(partie(['mule'], ['guerrier']), 'guerrier').monstres[0].pv).toBeLessThan(5000)
  })
})

describe('Aversion to Fire', () => {
  const feu = (p: Partie) => {
    p.heros[0].main.push({ uid: 'test-1', carte: 'embrasement' })
    return agir(p, { type: 'carte', heros: 'magicien', uid: 'test-1', cible: p.monstres[0].id })
  }
  it('le feu donne le désavantage au golem, qui le perd à la fin de son tour', () => {
    const p = feu(partie(['flesh-golem'], ['magicien']))
    expect(p.monstres[0].pv).toBeLessThan(5000)
    expect(cles(p, 'journal.aversion')).toBe(1)
    expect(p.monstres[0].aversion).toBe(true)
    expect(fin(p).monstres[0].aversion).toBeUndefined()
  })
  it('un autre élément ne change rien', () => {
    const p = tirer(partie(['flesh-golem'], ['guerrier']), 'guerrier')
    expect(p.monstres[0].aversion).toBeUndefined()
    expect(cles(p, 'journal.aversion')).toBe(0)
  })
})

describe('War Cry', () => {
  it('le géant se donne des PV temporaires et l’avantage, une fois, puis attend sa recharge', () => {
    const p = fin(partie(['geant-givre'], ['guerrier']))
    expect(cles(p, 'journal.cri')).toBe(1)
    const m = p.monstres[0]
    expect(m.criActif).toBe(true)
    expect(m.temporaires).toBeGreaterThanOrEqual(7)
    expect(m.temporaires).toBeLessThanOrEqual(25)
  })
  it('non rechargé : rien', () => {
    const p0 = partie(['geant-givre'], ['guerrier'])
    p0.monstres[0].criEpuise = true
    const p = fin(p0)
    expect(cles(p, 'journal.cri')).toBe(0)
    expect(p.monstres[0].temporaires).toBeUndefined()
  })
  it('les PV temporaires encaissent les coups avant les PV', () => {
    const p0 = partie(['mule'], ['guerrier'])
    p0.monstres[0].temporaires = 100000
    const p = tirer(p0, 'guerrier')
    expect(p.monstres[0].pv).toBe(5000)
    expect(p.monstres[0].temporaires).toBeLessThan(100000)
  })
})

describe('Adhesive', () => {
  it('un héros qui touche la mimique au corps à corps est agrippé, sans être entravé, avec le désavantage pour se libérer', () => {
    const p = tirer(partie(['mimic'], ['guerrier']), 'guerrier')
    const e = p.heros[0].etats.etreint
    expect(e).toMatchObject({ monstre: p.monstres[0].id, libere: 13, agrippe: true, desavantage: true })
    expect(cles(p, 'journal.agrippe')).toBe(1)
  })
  it('pas de prise à distance, ni pour un héros déjà tenu', () => {
    const p = tirer(partie(['mimic'], ['magicien']), 'magicien')
    expect(p.monstres[0].pv).toBeLessThan(5000)
    expect(p.heros[0].etats.etreint).toBeUndefined()
    const q0 = partie(['mimic', 'mule'], ['guerrier'])
    q0.heros[0].etats.etreint = { jusqua: null, monstre: 'm1', libere: 10 }
    expect(tirer(q0, 'guerrier').heros[0].etats.etreint?.monstre).toBe('m1')
  })
})

describe('affichage, compatibilité', () => {
  it('journal, fiche et infobulle en français et en anglais', () => {
    expect(GABARITS).toHaveProperty('journal.aversion')
    expect(GABARITS).toHaveProperty('journal.cri')
    const p = fin(partie(['geant-givre'], ['guerrier']))
    const e = p.journal.find((x) => x.cle === 'journal.cri')!
    expect(texteEvenement(e, p, 'fr')).toMatch(/^Cri de guerre : .* gagne \d+ PV temporaires/)
    expect(texteEvenement(e, p, 'en')).toMatch(/^War Cry: .* gains \d+ temporary HP/)
    const attendu: Record<string, [RegExp, RegExp]> = {
      'steam-mephit': [/Forme floue/, /Blurred Form/], 'flesh-golem': [/Aversion au feu/, /Aversion to Fire/],
      'geant-givre': [/Cri de guerre \(recharge 5-6\)/, /War Cry \(recharge 5-6\)/], mimic: [/Colle : .*DD 13/, /Adhesive: .*DC 13/],
    }
    for (const [id, [fr, en]] of Object.entries(attendu)) {
      expect(particularites(PROFILS[id], undefined, 'fr').join(' | '), id).toMatch(fr)
      expect(particularites(PROFILS[id], undefined, 'en').join(' | '), id).toMatch(en)
      for (const ligne of [...particularites(PROFILS[id], undefined, 'fr'), ...particularites(PROFILS[id], undefined, 'en')]) expect(ligne, id).not.toMatch(/\b(pieds?|feet|ft)\b/)
    }
  })
  it('copier ces monstres dans l’éditeur garde leurs attaques et signale la capacité laissée de côté', () => {
    for (const id of ['steam-mephit', 'flesh-golem', 'geant-givre', 'mimic']) {
      const r = defDepuisProfil(PROFILS[id], [], { nom: 'x', description: '', attaques: [], suffixe: '' })
      expect(r?.laisse, id).toContain('trait')
      expect(r?.def.attaques.length, id).toBeGreaterThan(0)
    }
  })
  it('un combat enregistré sans ces champs se joue sans erreur', () => {
    const p = partie(['mimic', 'flesh-golem', 'geant-givre', 'steam-mephit'], ['guerrier'])
    for (const m of p.monstres) { delete m.aversion; delete m.criActif; delete m.criEpuise; delete m.temporaires }
    const q = JSON.parse(JSON.stringify(p)) as Partie
    expect(() => agir(q, { type: 'fin' })).not.toThrow()
  })
})

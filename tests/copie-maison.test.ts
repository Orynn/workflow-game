// Ticket #131 : copier un monstre (du SRD ou maison) ou une carte maison, pour en faire le point de départ d'un nouveau.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { copierCarte, carteVide, validerCarte, type DefCarte } from '../src/moteur/cartes-maison'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { PROFILS } from '../src/moteur/monstres'
import {
  BORNES, attaqueVide, copierMonstre, defDepuisProfil, enregistrerMonstresMaison, monstreVide, nomCopie, validerMonstre, type DefMonstre,
} from '../src/moteur/monstres-maison'
import { filtre, vueTrouves } from '../src/ui/accueil'
import { vueCartes } from '../src/ui/cartes-maison'
import { descriptionDe, nomAttaque, nomMonstre } from '../src/ui/noms'
import { vueEditeurMonstre, vueMonstres } from '../src/ui/monstres-maison'
import { charger, type Reglages } from '../src/ui/stockage'
import { t } from '../src/ui/textes'

beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }))
afterEach(() => enregistrerMonstresMaison([]))

const textes = (id: string, l: 'fr' | 'en' = 'fr') => {
  const p = PROFILS[id]
  return { nom: nomMonstre(p, l), description: descriptionDe(p, l), attaques: p.attaques.map((a) => nomAttaque(a, p, l)), suffixe: t(l, 'maison.copie.suffixe') }
}
const copie = (id: string, autres: DefMonstre[] = [], l: 'fr' | 'en' = 'fr') => defDepuisProfil(PROFILS[id], autres, textes(id, l))
const rat = (id = 'maison-1', nom = 'Rat'): DefMonstre => ({ ...monstreVide(id), nom, attaques: [{ ...attaqueVide(), nom: 'Morsure', degats: 3 }] })
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), ...plus })

describe('nomCopie', () => {
  it('ajoute le suffixe, en français comme en anglais', () => {
    expect(nomCopie('Ogre', '(copie)', [])).toBe('Ogre (copie)')
    expect(nomCopie('Ogre', '(copy)', [])).toBe('Ogre (copy)')
  })
  it('numérote tant que le nom est pris, sans tenir compte des accents ni des majuscules', () => {
    expect(nomCopie('Ogre', '(copie)', ['OGRE (COPIE)'])).toBe('Ogre (copie) 2')
    expect(nomCopie('Ogre', '(copie)', ['Ogre (copie)', 'ogre (copie) 2'])).toBe('Ogre (copie) 3')
    expect(nomCopie('Éléphant', '(copie)', ['elephant (copie)'])).toBe('Éléphant (copie) 2')
  })
  it('coupe le nom pour tenir dans 40 caractères, suffixe et numéro gardés', () => {
    const long = 'A'.repeat(40)
    const a = nomCopie(long, '(copie)', [])
    expect(a).toBe(`${'A'.repeat(32)} (copie)`)
    expect(a).toHaveLength(40)
    const b = nomCopie(long, '(copie)', [a])
    expect(b.endsWith(' (copie) 2')).toBe(true)
    expect(b).toHaveLength(40)
  })
})

describe('copier un monstre maison', () => {
  it('reprend tous les champs, avec un identifiant et un nom libres', () => {
    const def: DefMonstre = { ...rat(), icone: 'wolf-head', ca: 15, pv: 77, fp: '3', sauvegardes: 4, description: 'Un rat.', resistances: ['feu'], vulnerabilites: ['froid'], immunites: ['poison'] }
    const c = copierMonstre(def, [def], '(copie)')
    expect(c).toEqual({ ...def, id: 'maison-2', nom: 'Rat (copie)' })
    expect(c.attaques).not.toBe(def.attaques)
    expect(validerMonstre(c, [def])).toEqual([])
  })
  it('le 2e essai donne « (copie) 2 »', () => {
    const a = rat()
    const b = copierMonstre(a, [a], '(copie)')
    expect(copierMonstre(a, [a, b], '(copie)').nom).toBe('Rat (copie) 2')
  })
})

describe('copier une carte maison', () => {
  it('reprend tous les champs, avec un identifiant et un nom libres', () => {
    const def: DefCarte = { ...carteVide('maison-carte-1'), nom: 'Coup de bâton', degats: 9, mod: true, unique: true, description: 'Un coup.' }
    const c = copierCarte(def, [def], '(copie)')
    expect(c).toEqual({ ...def, id: 'maison-carte-2', nom: 'Coup de bâton (copie)' })
    expect(validerCarte(c, [def])).toEqual([])
    expect(copierCarte(def, [def, c], '(copy)').nom).toBe('Coup de bâton (copy)')
  })
})

describe('copier un monstre du SRD', () => {
  it('l’ogre : CA, PV, rang, puissance, attaques et nom copiés', () => {
    const r = copie('ogre')!
    const o = PROFILS.ogre
    expect(r.laisse).toEqual([])
    expect(r.def).toMatchObject({ id: 'maison-1', nom: 'Ogre (copie)', ca: o.ca, pv: o.pv, rang: o.rang, fp: o.fp, type: 'geant', icone: 'ogre', description: o.description, resistances: [], vulnerabilites: [], immunites: [] })
    expect(r.def.attaques).toHaveLength(2)
    expect(r.def.attaques[0]).toMatchObject({ nom: 'Massue', genre: 'melee', coups: 1, bonus: 6, degats: 13, type: 'arme' })
    expect(validerMonstre(r.def, [])).toEqual([])
  })
  it('les sauvegardes sont la moyenne arrondie des six modificateurs, entre 0 et 10', () => {
    // Ogre : 4, -1, 3, -3, -2, -2 → moyenne -1/6 → 0.
    expect(copie('ogre')!.def.sauvegardes).toBe(0)
    for (const id of Object.keys(PROFILS)) {
      const s = copie(id)?.def.sauvegardes
      if (s !== undefined) expect(s).toBeGreaterThanOrEqual(0)
    }
  })
  it('les dégâts sont la moyenne arrondie à l’inférieur, et le type est celui de l’élément', () => {
    const r = copie('goule')!
    expect(r.def.attaques[0]).toMatchObject({ coups: 2, bonus: 4, degats: 9, type: 'necrotique' })
    expect(r.def.immunites).toEqual(['poison'])
  })
  it('un souffle garde sa sauvegarde ; une recharge est laissée de côté et dite', () => {
    const r = copie('dragon-blanc')!
    expect(r.def.attaques[1]).toMatchObject({ genre: 'souffle', degats: 22, type: 'froid', sauvegarde: { carac: 'con', dd: 12 } })
    expect(r.laisse).toContain('recharge')
    expect(validerMonstre(r.def, [])).toEqual([])
  })
  it('au plus 3 attaques : la 4e est laissée de côté', () => {
    const base = PROFILS.ogre
    const profil = { ...base, attaques: [0, 1, 2, 3, 4, 5].map((i) => ({ ...base.attaques[0], nom: `Coup ${i}` })) }
    const r = defDepuisProfil(profil, [], { nom: 'Ogre', description: '', attaques: profil.attaques.map((a) => a.nom), suffixe: '(copie)' })!
    expect(r.def.attaques.map((a) => a.nom)).toEqual(['Coup 0', 'Coup 1', 'Coup 2'])
    expect(r.laisse).toContain('attaques')
  })
  it('un monstre à une seule attaque de soutien est refusé', () => {
    const base = PROFILS.ogre
    const profil = { ...base, attaques: [{ ...base.attaques[0], type: 'soutien' as const }] }
    expect(defDepuisProfil(profil, [], { nom: 'X', description: '', attaques: ['X'], suffixe: '(copie)' })).toBeNull()
  })
  it('une attaque de soutien parmi d’autres est écartée et dite', () => {
    const base = PROFILS.ogre
    const profil = { ...base, attaques: [{ ...base.attaques[0], type: 'soutien' as const }, base.attaques[0]] }
    const r = defDepuisProfil(profil, [], { nom: 'X', description: '', attaques: ['Soin', 'Coup'], suffixe: '(copie)' })!
    expect(r.def.attaques.map((a) => a.nom)).toEqual(['Coup'])
    expect(r.laisse).toEqual(['soutien'])
  })
  it('les PV hors bornes, la CA et le bonus sont ramenés aux bornes', () => {
    const base = PROFILS.ogre
    const profil = { ...base, pv: 5000, ca: 99, attaques: [{ ...base.attaques[0], bonus: 40, des: 900, plus: 0, nombre: 9 }] }
    const r = defDepuisProfil(profil, [], { nom: 'X', description: 'D'.repeat(500), attaques: ['A'.repeat(60)], suffixe: '(copie)' })!
    expect(r.def).toMatchObject({ pv: BORNES.pvMax, ca: BORNES.caMax })
    expect(r.def.description).toHaveLength(BORNES.descriptionMax)
    expect(r.def.attaques[0]).toMatchObject({ bonus: BORNES.toucheMax, degats: BORNES.degatsMax, coups: BORNES.coupsMax })
    expect(r.def.attaques[0].nom).toHaveLength(BORNES.attaqueNomMax)
    expect(validerMonstre(r.def, [])).toEqual([])
  })
  it('le nom suit la langue, et un nom pris reçoit un numéro', () => {
    expect(copie('ogre', [], 'en')!.def.nom).toBe('Ogre (copy)')
    expect(copie('gobelin', [], 'en')!.def.nom).toBe(`${nomMonstre(PROFILS.gobelin, 'en')} (copy)`)
    const pris = copie('ogre')!.def
    expect(copie('ogre', [pris])!.def.nom).toBe('Ogre (copie) 2')
    expect(copie('ogre', [pris])!.def.id).toBe('maison-2')
  })
  it('un bonus d’avantage, un souffle au contact ou un sort sont dits « traits »', () => {
    const base = PROFILS.ogre
    for (const effet of [{ siAvantage: 3 }, { magie: true }]) {
      const profil = { ...base, attaques: [{ ...base.attaques[0], ...effet }] }
      expect(defDepuisProfil(profil, [], textes('ogre'))!.laisse).toEqual(['trait'])
    }
  })
  it('une icône hors des 14 de l’éditeur devient la première', () => {
    const profil = { ...PROFILS.ogre, icone: 'inconnue' }
    expect(defDepuisProfil(profil, [], textes('ogre'))!.def.icone).toBe('goblin')
  })
  it('tous les monstres du SRD : la copie passe validerMonstre, ou est refusée proprement', () => {
    let copies = 0
    for (const [id, p] of Object.entries(PROFILS)) {
      if (p.maison) continue
      for (const l of ['fr', 'en'] as const) {
        const r = copie(id, [], l)
        if (!r) { expect(p.attaques.every((a) => a.type === 'soutien' || (a.type === 'souffle' && !a.sauvegarde))).toBe(true); continue }
        expect(validerMonstre(r.def, []), `${id} ${l}`).toEqual([])
        copies++
      }
    }
    expect(copies).toBeGreaterThan(50)
  })
})

describe('un monstre copié se joue comme un monstre maison', () => {
  it('combat entier, avec le même résultat pour la même graine', () => {
    const r = copie('dragon-blanc')!.def
    enregistrerMonstresMaison([r])
    expect(PROFILS[r.id].maison).toBe(true)
    const jouer = () => {
      let p = nouvellePartie([nouvelleFiche('guerrier', 3), nouvelleFiche('clerc', 3)], [r.id, 'gobelin'], 4)
      for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p))
      return p
    }
    expect(['victoire', 'defaite']).toContain(jouer().phase)
    expect(JSON.stringify(jouer())).toBe(JSON.stringify(jouer()))
  })
})

describe('à l’écran', () => {
  it('« Mes monstres » : chaque monstre a « Copier », avec un aria-label qui cite le nom, en français et en anglais', () => {
    const def = rat()
    // `charger()` enregistre les monstres de la sauvegarde : on enregistre après avoir construit les réglages.
    const rfr = reglages({ monstresMaison: [def], langue: 'fr' })
    const ren = reglages({ monstresMaison: [def], langue: 'en' })
    enregistrerMonstresMaison([def])
    expect(vueMonstres(rfr)).toMatch(/data-a="monstre-copier" data-id="maison-1"[^>]*aria-label="Copier le monstre Rat">Copier</)
    expect(vueMonstres(ren)).toMatch(/data-a="monstre-copier"[^>]*aria-label="Copy the monster Rat">Copy</)
  })
  it('« Combat libre » : monstres du SRD et maison ont « Copier »', () => {
    const def = rat()
    const rfr = reglages({ monstresMaison: [def], langue: 'fr' })
    const ren = reglages({ monstresMaison: [def], langue: 'en' })
    enregistrerMonstresMaison([def])
    filtre.texte = filtre.type = filtre.force = ''
    filtre.tout = true
    const fr = vueTrouves(rfr)
    expect(fr).toContain('data-a="monstre-copier" data-id="ogre"')
    expect(fr).toContain('data-a="monstre-copier" data-id="maison-1"')
    expect(fr).toContain('aria-label="Copier Ogre en monstre maison">Copier<')
    const en = vueTrouves(ren)
    expect(en).toContain('aria-label="Copy Ogre as a custom monster">Copy<')
    expect(en).not.toContain('Copier')
  })
  it('« Mes cartes » : chaque carte a « Copier »', () => {
    const def = { ...carteVide('maison-carte-1'), nom: 'Coup de bâton' }
    expect(vueCartes(reglages({ cartesMaison: [def], langue: 'fr' }))).toMatch(/data-a="carte-copier" data-id="maison-carte-1"[^>]*aria-label="Copier la carte Coup de bâton">Copier</)
    expect(vueCartes(reglages({ cartesMaison: [def], langue: 'en' }))).toMatch(/data-a="carte-copier"[^>]*aria-label="Copy the card Coup de bâton">Copy</)
  })
  it('le formulaire d’une copie est en mode « nouveau », et dit ce qui a été laissé de côté (role="status")', () => {
    const r = copie('dragon-blanc')!
    const fr = vueEditeurMonstre(r.def, [], 'fr', true, r.laisse)
    expect(fr).toContain('data-nouveau="true"')
    expect(fr).toContain('value="Dragonnet blanc (copie)"')
    expect(fr).toMatch(/<p role="status"[^>]*>Cette copie est un point de départ. Elle ne reprend pas : [^<]*attaques à recharge/)
    const en = vueEditeurMonstre(copie('dragon-blanc', [], 'en')!.def, [], 'en', true, r.laisse)
    expect(en).toMatch(/<p role="status"[^>]*>This copy is a starting point. It does not include: [^<]*recharging attacks/)
    expect(en).not.toContain('Copie')
  })
  it('sans perte, pas de phrase', () => {
    expect(vueEditeurMonstre(copie('ogre')!.def, [], 'fr', true, [])).not.toContain('copie-laisse')
    expect(vueEditeurMonstre(rat(), [], 'fr', true)).not.toContain('role="status"')
  })
  it('chaque clé de texte de la copie existe dans les deux langues', () => {
    for (const k of ['etat', 'recharge', 'fois', 'phases', 'legendaire', 'invocation', 'trait', 'attaques', 'soutien']) {
      expect(t('fr', `maison.copie.laisse.${k}` as never)).not.toBe(`maison.copie.laisse.${k}`)
      expect(t('en', `maison.copie.laisse.${k}` as never)).not.toBe(t('fr', `maison.copie.laisse.${k}` as never))
    }
  })
})

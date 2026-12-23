import { describe, expect, it } from 'vitest'
import { classeSrd, donConnu, especeConnue, historiqueConnu, niveauDuSort, objetConnu, sortMax, SRD } from '../src/import/srd'
import { CARTES } from '../src/moteur/cartes'
import { REPRIS } from '../src/moteur/sorts'
import { emplacementsMax, INFOS, pvSelonConstitution } from '../src/moteur/fiches'
import type { Classe } from '../src/moteur/types'

describe('noms du SRD', () => {
  it.each(['Chain Mail', 'chain mail', 'Plate', 'Leather', 'Arrows', 'Torches', 'Clothes, Traveler’s', 'Rations (1 day)', 'Potion of Healing', 'Longsword, +1', '+2 Shield', 'Flame Tongue Longsword', 'Longsword of Sharpness', 'Arrow, +1', 'Ball Bearings (bag of 1,000)', 'Heward’s Handy Haversack', 'Spellbook', 'Holy Symbol', 'Crossbow Bolts'])('reconnaît l’objet %s', (n) => expect(objetConnu(n)).toBe(true))
  it.each(['', 'Longsword, +4', 'Fromage', 'Zorro’s Longsword', 'Zorro’s Horn', 'Long', 'Armor', '+1'])('ne reconnaît pas l’objet « %s »', (n) => expect(objetConnu(n)).toBe(false))
  it.each(['Elf', 'High Elf', 'Elf (Drow)', 'Rock Gnome', 'Black Dragonborn', 'Infernal Tiefling', 'Naine', 'Tieffelin'])('reconnaît l’espèce %s', (n) => expect(especeConnue(n)).toBe(true))
  it.each(['', 'Half-Elf', 'Sea Elf', 'Dragonborn (Gem)', 'Tortle'])('ne reconnaît pas l’espèce « %s »', (n) => expect(especeConnue(n)).toBe(false))
  it('reconnaît historiques, dons et sorts', () => {
    expect(['Sage', 'Soldat', 'Artisan'].map(historiqueConnu)).toEqual([true, true, false])
    expect(['Two-Weapon Fighting', 'Magic Initiate (Wizard)', 'Tough'].map(donConnu)).toEqual([true, true, false])
    expect(['Fireball', 'Identify [R]', 'Light', 'Tasha’s Hideous Laughter', 'Zorro’s Magic Missile', ''].map(niveauDuSort)).toEqual([3, 1, 0, 1, undefined, undefined])
  })
  it('donne le plus haut niveau de sort', () => {
    const max = (c: string, niveaux: number[]) => niveaux.map((n) => sortMax(classeSrd(c)!, n))
    expect(max('Wizard', [1, 2, 3, 17, 20])).toEqual([1, 1, 2, 9, 9])
    expect(max('Paladin', [1, 4, 5, 9, 13, 17, 20])).toEqual([1, 1, 2, 3, 4, 5, 5])
    expect(max('Fighter', [20])).toEqual([0])
  })
})

describe('valeurs du jeu et du SRD', () => {
  it.each([['guerrier', 'Fighter'], ['roublard', 'Rogue'], ['clerc', 'Cleric'], ['magicien', 'Wizard'], ['barbare', 'Barbarian'], ['barde', 'Bard'], ['druide', 'Druid'], ['ensorceleur', 'Sorcerer'], ['moine', 'Monk'], ['occultiste', 'Warlock'], ['paladin', 'Paladin'], ['rodeur', 'Ranger']] as [Classe, string][])('%s : dé de vie, sauvegardes et sorts', (classe, nom) => {
    const c = classeSrd(nom)!
    expect(pvSelonConstitution(classe, 1, 0)).toBe(c.de)
    expect([...INFOS[classe].sauvegardes].sort()).toEqual([...c.sauvegardes].sort())
    expect(c.sousClasses).toContain(INFOS[classe].sousClasse.srd)
    for (let n = 1; n <= 20; n++) expect(emplacementsMax(classe, n).findLastIndex(Boolean) + 1).toBe(sortMax(c, n))
  })
  it('chaque sort repris a le niveau, le temps et la concentration du SRD', () => {
    const ecarts = Object.entries(REPRIS).filter(([srd, id]) => {
      const [c, s] = [CARTES[id], SRD.sorts[srd]]
      return c.emplacement !== s.niveau || c.type !== s.temps || !!c.concentration !== !!s.concentration
    })
    expect(ecarts).toEqual([])
  })
  it('ne contient que des entrées nommées', () => {
    expect([SRD.classes.length, SRD.especes.length, SRD.historiques.length]).toEqual([12, 9, 4])
    expect(Object.keys(SRD.sorts)).toHaveLength(339)
  })
})

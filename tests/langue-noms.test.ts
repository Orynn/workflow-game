import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CLASSES, INFOS, nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import { EFFET_COUVERT } from '../src/moteur/terrain'
import type { Classe } from '../src/moteur/types'
import { vueErreurImport, vueFiche } from '../src/ui/accueil'
import { vueAccueil } from './tous-ecrans'
import { bulle } from '../src/ui/bulles'
import { detailAttaque, particularites } from '../src/ui/combat'
import { CLASSES_EN, EXEMPLES_EN, nomHeros, nomMonstre } from '../src/ui/noms'
import { charger, type Reglages } from '../src/ui/stockage'
import { t } from '../src/ui/textes'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

const reglages = (langue: 'fr' | 'en', plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), langue, ...plus })
const FRANCAIS = /Guerrier|Gobelin|Modificateurs|Classe d’armure|Enregistrer|Équipement|Sorts du paquet|Niveau \d|Sorts mineurs/

describe('noms traduits sur l’accueil', () => {
  it('les classes, les héros d’exemple et les monstres suivent la langue', () => {
    const r = reglages('en', { fiches: [nouvelleFiche('guerrier', 3), nouvelleFiche('magicien', 3)], groupe: ['guerrier', 'magicien'], rencontre: 'embuscade' })
    const html = vueAccueil(r)
    for (const x of ['Fighter, level 3', 'Wizard, level 3', 'Brunhild', 'Melusine', 'Goblin']) expect(html).toContain(x)
    for (const x of ['Guerrier', 'Magicien', 'Brunehaut', 'Mélusine', 'Gobelin', 'niveau']) expect(html).not.toContain(x)
  })
  it('en français, rien ne change', () => {
    const html = vueAccueil(reglages('fr', { fiches: [nouvelleFiche('guerrier', 3)], groupe: ['guerrier'], rencontre: 'embuscade' }))
    for (const x of ['Guerrier de niveau 3', 'Brunehaut', 'Gobelin']) expect(html).toContain(x)
  })
  it('la rencontre libre liste les monstres sous leur nom anglais, et leur compteur aussi', () => {
    const html = vueAccueil(reglages('en', { rencontre: 'libre', libre: ['gobelin', 'loup'] }))
    for (const x of ['Goblin', 'Wolf', 'Remove: Goblin', 'Remove: Wolf', '1 × Goblin', 'Add: Raven']) expect(html).toContain(x)
    expect(html).not.toContain('Loup')
  })
  it('un nom choisi par le joueur ne change jamais', () => {
    const f = { ...nouvelleFiche('guerrier', 3), nom: 'Brunehaut le Grand' }
    expect(nomHeros(f, 'en')).toBe('Brunehaut le Grand')
    expect(nomHeros({ ...f, nom: 'Hrodgar' }, 'en')).toBe('Hrodgar')
    expect(vueAccueil(reglages('en', { fiches: [f], groupe: [f.id] }))).toContain('Brunehaut le Grand')
  })
  it('chaque classe, chaque héros d’exemple et chaque monstre a un nom anglais', () => {
    for (const c of CLASSES) {
      expect(CLASSES_EN[c], c).toBeTruthy()
      expect(EXEMPLES_EN[c], c).toBeTruthy()
      expect(nomHeros({ classe: c, nom: INFOS[c].exemple }, 'en')).toBe(EXEMPLES_EN[c])
    }
    for (const m of MONSTRES) {
      expect(nomMonstre(m, 'en'), m.id).toMatch(/^[A-Za-z][A-Za-z' -]+$/)
      expect(nomMonstre(m, 'fr'), m.id).toBe(m.nom)
    }
    expect(nomMonstre(PROFILS.gobelin, 'en')).toBe('Goblin')
    expect(nomMonstre(PROFILS['chef-gobelin'], 'en')).toBe('Goblin boss')
  })
})

describe('infobulles de l’accueil', () => {
  const equipe = { ...nouvelleFiche('guerrier', 5), arme: 'dague', armure: 'cotte-mailles', bouclier: true }
  const r = reglages('en', { fiches: [equipe, ...CLASSES.filter((c) => c !== 'guerrier').map((c) => nouvelleFiche(c, 5))], groupe: ['guerrier'], rencontre: 'embuscade' })
  const rfr = { ...r, langue: 'fr' as const }

  it('la fiche d’un héros', () => {
    const b = bulle('fiche|guerrier', null, r)!
    for (const x of ['Brunhild', 'Fighter, level 5 (Champion)', 'HP, AC', 'Modifiers:', 'Str. ', 'Equipment:']) expect(b).toContain(x)
    expect(b).not.toMatch(FRANCAIS)
    expect(bulle('fiche|magicien', null, r)).toContain('Spells:')
  })
  it('la fiche d’un héros n’a aucun mot français en anglais, pour chaque classe', () => {
    for (const c of CLASSES) expect(bulle(`fiche|${c}`, null, r)!, c).not.toMatch(FRANCAIS)
  })
  it('la fiche reste en français en français', () => {
    expect(bulle('fiche|guerrier', null, rfr)).toContain('Guerrier de niveau 5 (Champion)')
    expect(bulle('fiche|guerrier', null, rfr)).toContain('Modificateurs :')
  })
  it('le profil d’un monstre : nom, type, attaques et sauvegardes en anglais', () => {
    for (const id of ['gobelin', 'loup', 'dragon-blanc', 'liche', 'troll', 'aboleth']) {
      const b = bulle(`profil|${id}`, null, r)!
      expect(b, id).toContain(nomMonstre(PROFILS[id], 'en'))
      expect(b, id).toContain('challenge')
      expect(b, id).toContain('Saves:')
      expect(b, id).not.toMatch(/PV|puissance|Sauvegardes|dégâts|mêlée|pour toucher/)
    }
    expect(bulle('profil|gobelin', null, r)).toContain('Scimitar: 5 damage, +4 to hit, melee')
    expect(bulle('profil|gobelin', null, r)).not.toContain('Cimeterre')
    expect(bulle('troupe|gobelin', null, r)).toBe(bulle('profil|gobelin', null, r))
  })
  it('toutes les attaques et particularités de tous les monstres se disent en anglais', () => {
    for (const m of MONSTRES) {
      for (const a of m.attaques) expect(detailAttaque(a, m, 'en'), m.id).not.toMatch(/undefined|NaN|[éèêà]|dégâts|mêlée/)
      for (const x of particularites(m, undefined, 'en')) expect(x, m.id).not.toMatch(/undefined|NaN|[éèêà]/)
    }
  })
  it('le profil reste en français en français', () => {
    const b = bulle('profil|gobelin', null, rfr)!
    expect(b).toContain('Gobelin')
    expect(b).toContain('Cimeterre')
    expect(b).toContain('de puissance')
  })
  it('une rencontre, sa difficulté et le terrain', () => {
    // Un groupe de niveau 5 : la version « trolls » de l'embuscade.
    expect(bulle('rencontre|embuscade', null, r)).toContain('The hill trolls')
    expect(bulle('rencontre|embuscade', null, r)).toContain('For this party:')
    expect(bulle('rencontre|embuscade', null, r)).toMatch(/× Troll/)
    expect(bulle('rencontre|embuscade', null, { ...r, fiches: [nouvelleFiche('guerrier', 1)], groupe: ['guerrier'] })).toMatch(/× Goblin/)
    expect(bulle('difficulte|extrême', null, r)).toContain('Difficulty: extreme')
    expect(bulle('terrain|accueil', null, r)).toContain('Hazard zone')
    expect(bulle('terrain|accueil', null, r)).not.toMatch(/Couvert|Zone dangereuse/)
  })
  it('le terrain et la difficulté en français reprennent mot pour mot le moteur', () => {
    expect(bulle('terrain|accueil', null, rfr)).toContain(`Couvert : ${EFFET_COUVERT}`)
    expect(t('fr', 'bulle.terrain.couvert')).toBe(`Couvert : ${EFFET_COUVERT}`)
    expect(bulle('difficulte|extrême', null, rfr)).toContain('Difficulté extrême')
    expect(bulle('rencontre|embuscade', null, rfr)).toContain('Pour ce groupe :')
  })
})

describe('formulaire de la fiche', () => {
  it('en anglais : intitulés, classes, caractéristiques, boutons', () => {
    const html = vueFiche(nouvelleFiche('clerc', 5), { supprimable: true }, 'en')
    for (const x of ['Sheet:', 'Character', 'Class', 'Cleric', 'Armor class', 'Current HP', 'Wisdom', 'Equipment', 'Weapon', 'Background', 'Species', 'Feats', 'Modifiers', 'Spells in the deck', 'Cantrips', 'Save', 'Cancel', 'Delete', 'lang="en"']) expect(html).toContain(x)
    expect(html).not.toMatch(FRANCAIS)
    expect(html).not.toMatch(/Supprimer|Annuler|Sagesse|Clerc/)
  })
  it('en anglais, un sort s’appelle comme dans le SRD', () => {
    const html = vueFiche(nouvelleFiche('clerc', 5), {}, 'en')
    expect(html).toContain('Cure Wounds')
    expect(html).not.toContain('Soins')
  })
  it('en anglais, une nouvelle fiche et une feuille importée', () => {
    expect(vueFiche(nouvelleFiche('roublard'), { nouvelle: true }, 'en')).toContain('New character')
    expect(vueFiche(nouvelleFiche('roublard'), { nouvelle: true }, 'en')).toContain('Add the character')
    const html = vueFiche(nouvelleFiche('roublard'), { nouvelle: true, lecture: { fichier: 'x.pdf', manquants: ['ca'], adaptations: [], controles: [{ nom: 'Items', connus: ['Mace'], absents: ['Foo'] }], douteux: [], ignores: [] } }, 'en')
    for (const x of ['Check the imported sheet', 'Compared with the SRD 5.2.1', 'Not in the SRD: Foo', 'Not found, please check']) expect(html).toContain(x)
  })
  it('en anglais, l’équipement et les origines portent leur nom du SRD', () => {
    const f = { ...nouvelleFiche('guerrier', 5), arme: 'dague', armure: 'cotte-mailles', bouclier: true, espece: 'elfe-drow', historique: 'soldat', objets: ['potion-of-healing'] }
    const html = vueFiche(f, {}, 'en')
    for (const x of ['Dagger', 'Soldier', 'Elf (Drow)', 'AC']) expect(html).toContain(x)
    expect(html).not.toMatch(/Dague|Soldat|Elfe/)
  })
  it('en français, le formulaire ne change pas', () => {
    const html = vueFiche(nouvelleFiche('magicien', 5), {})
    for (const x of ['Fiche : ', 'Classe d’armure', 'Sorts du paquet', 'Sorts mineurs', 'Enregistrer', 'Modificateurs', 'Magicien', 'lang="fr"']) expect(html).toContain(x)
  })
  it('chaque classe se dessine dans les deux langues, sans mot français en anglais', () => {
    for (const c of CLASSES as Classe[]) {
      for (const niveau of [1, 5, 20]) {
        expect(vueFiche(nouvelleFiche(c, niveau), {}, 'en'), `${c} ${niveau}`).not.toMatch(/Classe d’armure|Enregistrer|Modificateurs|Sorts du paquet|Emplacements/)
        expect(vueFiche(nouvelleFiche(c, niveau), {}, 'fr')).toContain('Enregistrer')
      }
    }
  })
  it('la feuille illisible', () => {
    expect(vueErreurImport('a.pdf', 'vide', 'en')).toContain('Unreadable sheet')
    expect(vueErreurImport('a.pdf', 'vide')).toContain('Feuille illisible')
  })
})

describe('titre de l’onglet', () => {
  it('le titre anglais est « Blades and Destiny », le français « Lames et destin »', () => {
    expect(t('en', 'accueil.titre')).toBe('Blades and Destiny')
    expect(t('fr', 'accueil.titre')).toBe('Lames et destin')
  })
})

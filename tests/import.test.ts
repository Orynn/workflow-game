import { describe, expect, it } from 'vitest'
import { FeuilleIllisible, interpreter, type Champs } from '../src/import/feuille'
import { CARTES } from '../src/moteur/cartes'
import { lirePdf } from '../src/import/pdf'
import { ORSOLA, pdfExemple } from './pdf-exemple'

const lire = (champs: Champs) => interpreter(champs, 'feuille.pdf')
const orsola = (plus: Champs) => lire({ ...ORSOLA, ...plus })

describe('lecture du PDF', () => {
  it.each([false, true])('rend les champs remplis, formulaire déclaré : %s', async (formulaire) => {
    expect(await lirePdf(pdfExemple(ORSOLA, { formulaire }))).toEqual(ORSOLA)
  })
  it.each([
    ['un autre type de fichier', new Blob(['bonjour']), 'pas un PDF'],
    ['un PDF sans champ rempli', pdfExemple({ CharacterName: '' }), 'pas de champ rempli'],
    ['un PDF coupé', new Blob(['%PDF-1.4\n1 0 obj']), 'abîmé'],
  ])('explique le refus : %s', async (_, fichier, raison) => {
    const erreur = await lirePdf(fichier).catch((e) => e)
    expect(erreur).toBeInstanceOf(FeuilleIllisible)
    expect(erreur.message).toContain(raison)
  })
})

describe('export D&D Beyond', () => {
  it('remplit toute la fiche', () => {
    const { fiche, lecture } = orsola({})
    expect(fiche).toMatchObject({ nom: 'Orsola Vent-d’Est', classe: 'clerc', niveau: 3, pvMax: 27, pv: 19, ca: 18, attaque: 'sag', emplacements: [4, 2], mods: { for: 2, dex: 0, con: 2, int: -1, sag: 3, cha: 1 } })
    expect(lecture.manquants).toEqual([])
  })
  it('dit quels sorts ont une carte et ce qui est laissé', () => {
    const { adaptations, ignores } = orsola({}).lecture
    expect(adaptations.join()).toContain('Flamme sacrée, Soins, Bénédiction')
    expect(ignores.join('\n')).toContain('hors du SRD : Augury.')
    expect(adaptations.join('\n')).toContain('Équipement repris : Masse d’armes')
  })
  it('reprend l’espèce, l’historique et les dons', () => {
    const { fiche, lecture } = orsola({ RACE: 'Dragonborn', FeaturesTraits1: '=== FEATS ===\n* Savage Attacker • PHB-2024 201\n* Nez fin • X 2' })
    expect(orsola({}).fiche).toMatchObject({ espece: 'nain', historique: 'sage' })
    expect(fiche).toMatchObject({ espece: 'drakeide-noir', dons: ['sauvagerie'] })
    expect(lecture.adaptations.join()).toContain('Lignée non précisée')
    expect(lecture.ignores.join()).toContain('don Nez fin')
  })
  it('prend les sorts préparés, et complète quand il y en a trop peu', () => {
    const sorts = { spellName0: 'Sacred Flame', spellName1: 'Cure Wounds', spellName2: 'Bane', spellName3: 'Heat Metal', spellPrepared0: 'O', spellPrepared1: 'O', spellPrepared2: 'P', spellPrepared3: 'P' }
    const { fiche, lecture } = orsola(sorts)
    expect(fiche.sorts!.map((id) => CARTES[id].srd)).toEqual(['Bane', 'Heat Metal', 'Cure Wounds'])
    expect(lecture.adaptations.join()).toContain('que 2 sorts de combat préparés : le jeu a ajouté Soins,')
    const beaucoup = ['Bane', 'Command', 'Sanctuary', 'Aid', 'Bless', 'Hold Person'].map((n, i) => [[`spellName${i}`, n], [`spellPrepared${i}`, 'P']]).flat()
    const pleine = orsola({ ...Object.fromEntries(beaucoup), spellName6: 'Cure Wounds', spellPrepared6: 'O' })
    expect(pleine.fiche.sorts).toHaveLength(6)
    expect(pleine.lecture.ignores.join()).toContain('pas dans le paquet : Soins.')
    const rien = orsola({ spellName0: 'Augury', spellName1: 'Augury', spellName2: 'Augury' })
    expect(rien.fiche.sorts).toBeUndefined()
    expect(rien.lecture.adaptations.join()).toContain('Aucun sort de cette feuille')
  })
  it('prend le nom du joueur quand le personnage n’a pas été nommé', () => {
    expect(orsola({ CharacterName: 'Table 3’s Character' }).fiche.nom).toBe('Table 3')
  })
  it.each(['0', '--', ''])('considère des PV actuels « %s » comme non remplis', (CurrentHP) => {
    expect(orsola({ CurrentHP }).fiche.pv).toBe(27)
  })
})

describe('caractéristiques', () => {
  it.each([
    ['score puis modificateur', { STR: '16', STRmod: '+3' }],
    ['cases échangées', { STR: '+3', STRmod: '16' }],
    ['score seul', { STR: '16' }],
    ['modificateur seul', { STRmod: '+3' }],
    ['feuille en français', { Force: '16' }],
  ])('%s', (_, champs) => {
    expect(lire({ 'CLASS  LEVEL': 'Fighter 2', ...champs } as unknown as Champs).fiche.mods.for).toBe(3)
  })
  it('lit un modificateur négatif écrit avec le signe typographique', () => {
    expect(orsola({ INT: '', INTmod: '−1' }).fiche.mods.int).toBe(-1)
  })
  it('fait attaquer un guerrier agile avec la Dextérité', () => {
    expect(orsola({ 'CLASS  LEVEL': 'Fighter 2', DEX: '18', 'DEXmod ': '+4' }).fiche.attaque).toBe('dex')
  })
})

describe('classe et niveau', () => {
  it.each([
    ['Barbarian 2', 'barbare', 'for'], ['Paladin 1', 'paladin', 'for'], ['Rôdeuse 2', 'rodeur', 'for'], ['Monk 4', 'moine', 'for'],
    ['Bard 2', 'barde', 'cha'], ['Druide 3', 'druide', 'sag'], ['Sorcerer 3', 'ensorceleur', 'cha'], ['Occultiste 1', 'occultiste', 'cha'],
  ])('%s joue avec sa propre classe', (texte, classe, attaque) => {
    expect(orsola({ 'CLASS  LEVEL': texte }).fiche).toMatchObject({ classe, attaque })
  })
  it('un paladin garde ses sorts préparés', () => {
    const { fiche } = orsola({ 'CLASS  LEVEL': 'Paladin 5', spellName0: 'Divine Smite', spellName1: 'Bless', spellName2: 'Aid', spellName3: 'Fireball' })
    expect(fiche.emplacements).toEqual([4, 2])
    expect(fiche.sorts!.map((id) => CARTES[id].srd)).toEqual(expect.arrayContaining(['Divine Smite', 'Bless', 'Aid']))
  })
  it('annonce la sous-classe du SRD', () => {
    expect(orsola({}).lecture.adaptations.join()).toContain('Domaine de la vie')
  })
  it('garde le Charisme des lanceurs qui s’en servent', () => {
    expect(orsola({ 'CLASS  LEVEL': 'Warlock 2' }).fiche.attaque).toBe('cha')
  })
  it('ne prend pas la sous-classe pour une deuxième classe', () => {
    const { fiche, lecture } = orsola({ 'CLASS  LEVEL': 'Fighter 3 (Order of the Wizard, Rogue)' })
    expect(fiche.classe).toBe('guerrier')
    expect(lecture.adaptations.join()).not.toContain('Multiclassage')
  })
  it('garde la classe principale d’un personnage multiclassé, au niveau total', () => {
    const { fiche, lecture } = orsola({ 'CLASS  LEVEL': 'Fighter 1 / Rogue 2' })
    expect(fiche).toMatchObject({ classe: 'roublard', niveau: 3 })
    expect(lecture.adaptations.join()).toContain('Multiclassage')
  })
  it('reprend un haut niveau tel quel, avec ses PV et ses emplacements', () => {
    const { fiche, lecture } = orsola({ 'CLASS  LEVEL': 'Cleric 9', MaxHP: '120', CurrentHP: '33', spellName4: 'Spirit Guardians', spellName5: 'Guardian of Faith' })
    expect(fiche).toMatchObject({ niveau: 9, pvMax: 120, pv: 33, emplacements: [4, 3, 3, 3, 1] })
    expect(lecture.adaptations.join()).not.toContain('ramené')
    expect(lecture.adaptations.join()).toContain('Bénédiction, Esprits gardiens, Gardien de la foi')
  })
  it('ne promet pas une carte qui n’est pas dans le paquet à ce niveau', () => {
    expect(orsola({ spellName4: 'Spirit Guardians' }).lecture.ignores.join('\n')).toContain('trop hauts pour le niveau 3 : Spirit Guardians.')
    const { lecture } = orsola({ 'CLASS  LEVEL': 'Wizard 9', spellName0: 'Knock', spellName1: 'Fireball', spellName2: '' })
    expect(lecture.adaptations.join()).toContain('Sorts dans le paquet : Boule de feu.')
    expect(lecture.ignores.join()).toContain('Knock')
  })
  it('ramène un niveau au-delà de 20, avec la même part de blessures', () => {
    const { fiche, lecture } = orsola({ 'CLASS  LEVEL': 'Cleric 24', MaxHP: '200', CurrentHP: '100' })
    expect(fiche).toMatchObject({ niveau: 20, pvMax: 143, pv: 72 })
    expect(lecture.adaptations.join()).toContain('Niveau 24 ramené à 20')
  })
  it.each([['Artificer 3 / Wizard 1', 'Artificer'], ['Cleric 1 / Blood Hunter 3', 'Blood Hunter']])('nomme la classe écartée : %s', (texte, ecartee) => {
    expect(orsola({ 'CLASS  LEVEL': texte }).lecture.adaptations.join()).toContain(`laissée de côté : ${ecartee}.`)
  })
  it('refait le compte rendu pour la classe choisie par le joueur', () => {
    const { fiche, lecture } = interpreter(ORSOLA, 'x.pdf', 'guerrier')
    expect(fiche).toMatchObject({ classe: 'guerrier', attaque: 'for' })
    expect(lecture.adaptations.join()).toContain('comme vous l’avez choisi')
    expect(lecture.adaptations.join()).not.toMatch(/Emplacements|Sorts dans/)
    expect(interpreter({ ...ORSOLA, 'CLASS  LEVEL': 'Bard 2' }, 'x.pdf', 'magicien').fiche.attaque).toBe('int')
  })
  it('refait le compte rendu pour le niveau choisi par le joueur', () => {
    const champs = { ...ORSOLA, 'CLASS  LEVEL': 'Wizard 5', spellName1: 'Fireball' }
    expect(interpreter(champs, 'x.pdf', 'magicien', 5).lecture).toEqual(interpreter(champs, 'x.pdf').lecture)
    const { fiche, lecture } = interpreter(champs, 'x.pdf', 'magicien', 3)
    expect(fiche.niveau).toBe(3)
    expect(lecture.adaptations.join()).toContain('Niveau 5 sur la feuille : le personnage joue au niveau 3')
    expect(lecture.adaptations.join()).not.toContain('Boule de feu')
    expect(lecture.ignores.join()).toContain('Fireball')
  })
  it('signale une classe inconnue', () => {
    const { lecture } = orsola({ 'CLASS  LEVEL': 'Artificer 3' })
    expect(lecture.manquants).toEqual(['classe'])
    expect(lecture.adaptations.join()).toContain('Artificer 3')
  })
})

describe('comparaison avec le SRD', () => {
  const controle = (nom: string, plus: Champs) => orsola(plus).lecture.controles.find((c) => c.nom === nom)

  it('reconnaît tout ce qui vient du SRD, sans rien trouver de douteux', () => {
    const { controles, douteux } = orsola({ StrProf: '', WisProf: '•', ChaProf: '•' }).lecture
    expect(controles).toEqual([
      { nom: 'Classe', connus: ['Clerc'], absents: [] }, { nom: 'Sous-classe', connus: ['Life Domain'], absents: [] },
      { nom: 'Espèce', connus: ['Dwarf'], absents: [] }, { nom: 'Historique', connus: ['Sage'], absents: [] },
      { nom: 'Sorts', connus: ['Sacred Flame', 'Cure Wounds', 'Bless', 'Augury'], absents: [] }, { nom: 'Objets', connus: ['Chain Mail', 'Mace'], absents: [] },
    ])
    expect(douteux).toEqual([])
  })
  it('signale le reste sans bloquer l’import', () => {
    const plus = { 'CLASS  LEVEL': 'Cleric 3 (Domaine du Fromage)', RACE: 'Lapinoïde', BACKGROUND: 'Fromager', spellName4: 'Pluie de gruyère [R]', 'Eq Name1': 'Râpe +4' }
    for (const [nom, absent] of [['Sous-classe', 'Domaine du Fromage'], ['Espèce', 'Lapinoïde'], ['Historique', 'Fromager'], ['Sorts', 'Pluie de gruyère'], ['Objets', 'Râpe +4']]) expect(controle(nom, plus)!.absents).toEqual([absent])
    expect(orsola(plus).fiche).toEqual({ ...orsola({}).fiche, espece: undefined, historique: undefined })
  })
  it('signale une classe hors du SRD', () => {
    expect(controle('Classe', { 'CLASS  LEVEL': 'Artificer 3 / Wizard 1' })).toEqual({ nom: 'Classe', connus: ['Magicien'], absents: ['Artificer'] })
  })
  it('lit les dons, même coupés entre deux cases', () => {
    const plus = {
      FeaturesTraits1: '=== CLERIC FEATURES === \n\n* Spellcasting • PHB-2024 69 \n\n=== FEATS === \n\n* Magic Initiate (Cleric) • PHB-2024 201 \n   | Détail • 1 \n* Fromager Ability Score Improvements • X 1',
      FeaturesTraits2: '* Nez fin • X 2 \nTexte.\n\n=== AUTRE === \n* Hors sujet',
    }
    expect(controle('Dons', plus)).toEqual({ nom: 'Dons', connus: ['Magic Initiate (Cleric)'], absents: ['Nez fin'] })
  })
  it('lit les objets d’une case libre, avec leur nombre et sans les pièces', () => {
    expect(controle('Objets', { 'Eq Name0': '', 'Wpn Name': '', Equipment: '2 Daggers, Rope (hempen, 50 ft), 10 gp, Rations x5, Fromage' })).toEqual({ nom: 'Objets', connus: ['Daggers', 'Rope (hempen, 50 ft)', 'Rations'], absents: ['Fromage'] })
  })
  it.each([
    ['un bonus de maîtrise faux', { ProfBonus: '+4' }, 'Bonus de maîtrise : +4 sur la feuille, +2 au niveau 3'],
    ['trop de PV', { MaxHP: '90' }, 'PV maximum : 90, alors que cette classe en a entre 16 et 39'],
    ['trop peu de PV', { MaxHP: '9' }, 'PV maximum : 9'],
    ['un sort trop haut', { spellName4: 'Fireball' }, 'qui s’arrête au niveau 2 : Fireball'],
    ['une sauvegarde oubliée', { WisProf: '•', StrProf: '•' }, 'la classe Clerc maîtrise aussi Charisme, absente'],
  ])('trouve douteux %s', (_, plus, texte) => {
    const { fiche, lecture } = orsola(plus as unknown as Champs)
    expect(lecture.douteux).toHaveLength(1)
    expect(lecture.douteux[0]).toContain(texte)
    expect(fiche.classe).toBe('clerc')
  })
  it.each(['Fighter 7 / Wizard 1', 'Fighter 4 / Wizard 1', 'Paladin 4'])('accepte un sort de niveau 2 donné par une espèce, un don ou une sous-classe : %s', (texte) => {
    expect(orsola({ 'CLASS  LEVEL': texte, MaxHP: '40', ProfBonus: '', spellName4: 'Misty Step' }).lecture.douteux).toEqual([])
  })
  it('compare les valeurs au niveau écrit, pas à celui que le joueur choisit', () => {
    expect(interpreter(ORSOLA, 'x.pdf', 'clerc', 12).lecture.douteux).toEqual([])
  })
})

describe('points de vie', () => {
  it('traite un maximum à 0 comme une case vide', () => {
    const { fiche, lecture } = orsola({ MaxHP: '0', CurrentHP: '' })
    expect(fiche.pvMax).toBe(24)
    expect(lecture.manquants).toEqual(['pvMax'])
  })
  it.each([[{ CurrentHP: '0' }, 'PV actuels à 0'], [{ CurrentHP: '35' }, 'PV actuels : 35 ramené à 27'], [{ MaxHP: '1200' }, 'PV maximum : 1200 ramené à 999']])('dit ce qui a changé : %o', (champs, texte) => {
    expect(orsola(champs as unknown as Champs).lecture.adaptations.join()).toContain(texte)
  })
})

describe('feuille incomplète', () => {
  it('reconnaît les champs rangés par page', () => {
    const ranges = Object.fromEntries(Object.entries(ORSOLA).map(([k, v]) => [`feuille[0].page1[0].${k}[0]`, v]))
    expect(lire(ranges).fiche).toEqual(orsola({}).fiche)
  })
  it('signale ce qui manque et propose une valeur', () => {
    const { fiche, lecture } = lire({ CharacterName: 'Ilva', 'CLASS  LEVEL': 'Wizard 2', CON: '14' })
    expect(lecture.manquants).toEqual(['for', 'dex', 'int', 'sag', 'cha', 'pvMax', 'ca'])
    expect(fiche).toMatchObject({ nom: 'Ilva', pvMax: 14, pv: 14 })
  })
  it('refuse un formulaire qui n’est pas une feuille de personnage', () => {
    expect(() => lire({ adresse: '3 rue du Port', ville: 'Brest' })).toThrow(FeuilleIllisible)
  })
  it('ramène dans les bornes et le dit', () => {
    const { fiche, lecture } = orsola({ AC: '35', CharacterName: 'Un nom vraiment beaucoup trop long' })
    expect(fiche.ca).toBe(30)
    expect(lecture.adaptations.join()).toContain('35 ramené à 30')
    expect(lecture.adaptations.join()).toContain('Nom raccourci')
  })
})

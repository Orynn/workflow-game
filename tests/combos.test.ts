// Cartes combinées : une amorce d'un héros, une conclusion d'un autre.
import { describe, expect, it } from 'vitest'
import { CARTES, comboDe, paquetDe, paquetsDuGroupe } from '../src/moteur/cartes'
import { CARTES_CLASSES } from '../src/moteur/cartes-classes'
import { agir, apercu, bonusCombo, carteDe, MAIN_MAX, nomEtat, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import type { Action, Classe, Combo, Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { vueCombat, type VueCombat } from '../src/ui/combat'
import { nomCarte, nomEtatDe } from '../src/ui/noms'
import { vueRegles } from '../src/ui/regles'
import { texteCarte } from '../src/ui/textes-cartes'
import { texteEvenement } from '../src/ui/textes-journal'
import type { Reglages } from '../src/ui/stockage'

const COMBOS: { combo: Combo; amorce: string; conclusion: string; de: Classe; vers: Classe }[] = [
  { combo: 'faille', amorce: 'breche', conclusion: 'coup-breche', de: 'guerrier', vers: 'barbare' },
  { combo: 'brasier', amorce: 'embrasement', conclusion: 'fleche-enflammee', de: 'magicien', vers: 'rodeur' },
  { combo: 'sacre', amorce: 'marque-sacree', conclusion: 'chatiment-conjoint', de: 'clerc', vers: 'paladin' },
  { combo: 'desequilibre', amorce: 'paume-desequilibrante', conclusion: 'estocade', de: 'moine', vers: 'roublard' },
  { combo: 'resonance', amorce: 'note-dissonante', conclusion: 'onde-amplifiee', de: 'barde', vers: 'ensorceleur' },
  { combo: 'spores', amorce: 'spores-brume', conclusion: 'eclair-brume', de: 'druide', vers: 'occultiste' },
]

function partie(classes: Classe[], niveau = 3, graine = 1, monstres = ['ogre']): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, niveau)), monstres, graine)
  for (const h of p.heros) Object.assign(h, { pv: 400, pvMax: 400, main: [], rang: 'avant', action: true, bonus: true })
  for (const m of p.monstres) Object.assign(m, { pv: 900, pvMax: 900, intention: null })
  return p
}
const heros = (p: Partie, id: string) => p.heros.find((h) => h.id === id)!
/** Joue une carte donnée, avec des cartes du destin imposées (le même nombre à chaque tirage). */
function jouer(p: Partie, id: string, carte: string, jet: number, cible = 'm0'): Partie {
  heros(p, id).main = [...heros(p, id).main, { uid: `t-${carte}`, carte }]
  p.destin = { heros: Array(30).fill(jet), monstres: Array(30).fill(1) }
  return agir(p, { type: 'carte', heros: id, uid: `t-${carte}`, cible })
}
const resultat = (p: Partie) => p.journal.filter((e) => e.genre === 'attaque').at(-1)!.resultat
const perdu = (p: Partie) => p.monstres[0].pvMax - p.monstres[0].pv
const amorcer = (p: Partie, combo: Combo, auteur: string) => { p.monstres[0].etats.amorce = { jusqua: p.manche, auteur, combo } }
const reglages = (langue: 'fr' | 'en') => ({ fiches: [], groupe: [], rencontre: 'pont', difficulte: 'modérée', libre: [], partie: null, depart: null, rapide: false, langue }) as unknown as Reglages
const vue = (p: Partie, actif: string, langue: 'fr' | 'en', choisie: string | null = null) => ({ partie: p, actif, choisie, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue }) as VueCombat

describe.each(COMBOS)('combo $combo', ({ combo, amorce, conclusion, de, vers }) => {
  const groupe = () => partie([de, vers])

  it('l’amorce pose l’état sur une touche ou un critique, avec son auteur, jusqu’à la fin de la manche', () => {
    for (const jet of [15, 20]) {
      const q = jouer(groupe(), de, amorce, jet)
      const e = q.monstres[0].etats.amorce
      expect(e, `jet ${jet}`).toMatchObject({ combo, auteur: de, jusqua: q.manche })
    }
  })
  it('l’amorce qui rate ou effleure ne pose rien', () => {
    expect(jouer(groupe(), de, amorce, 1).monstres[0].etats.amorce).toBeUndefined()
    let effleure = false
    for (let jet = 2; jet < 20; jet++) {
      const q = jouer(groupe(), de, amorce, jet)
      if (resultat(q) === 'effleure') {
        effleure = true
        expect(q.monstres[0].etats.amorce).toBeUndefined()
      }
    }
    expect(effleure).toBe(true)
  })
  it('le journal dit l’amorce', () => {
    const q = jouer(groupe(), de, amorce, 15)
    expect(q.journal.some((e) => e.genre === 'etat' && /faille ouverte|embrasé|marque sacrée|déséquilibré|résonance|spores/.test(e.texte))).toBe(true)
  })
  it('la conclusion profite de l’amorce d’un autre héros : 2d6 de plus, l’amorce disparaît, l’auteur pioche', () => {
    const sans = jouer(groupe(), vers, conclusion, 15)
    const p = groupe()
    amorcer(p, combo, de)
    const q = jouer(p, vers, conclusion, 15)
    expect(perdu(q) - perdu(sans)).toBe(7)
    expect(q.monstres[0].etats.amorce).toBeUndefined()
    expect(heros(q, de).main).toHaveLength(heros(p, de).main.length + 1)
    expect(q.journal.some((e) => e.texte.startsWith('Combo !') && e.texte.includes(heros(q, de).nom))).toBe(true)
  })
  it('un critique double la part de dés', () => {
    const sans = jouer(groupe(), vers, conclusion, 20)
    const p = groupe()
    amorcer(p, combo, de)
    expect(perdu(jouer(p, vers, conclusion, 20)) - perdu(sans)).toBe(14)
  })
  it('sans amorce, avec la sienne ou avec un autre héros à terre : une attaque simple, et l’amorce reste', () => {
    const p = groupe()
    amorcer(p, combo, vers)
    expect(bonusCombo(p, heros(p, vers), carteDe(heros(p, vers), CARTES[conclusion]), p.monstres[0])).toBe(0)
    const q = jouer(p, vers, conclusion, 15)
    expect(q.monstres[0].etats.amorce).toBeDefined()
    expect(heros(q, de).main).toHaveLength(0)
    const r = groupe()
    amorcer(r, combo, de)
    heros(r, de).pv = 0
    expect(bonusCombo(r, heros(r, vers), carteDe(heros(r, vers), CARTES[conclusion]), r.monstres[0])).toBe(0)
    // Même groupe, même héros à terre, mais sans amorce (le roublard perd sa diversion dans les deux cas).
    const s = groupe()
    heros(s, de).pv = 0
    expect(perdu(jouer(r, vers, conclusion, 15))).toBe(perdu(jouer(s, vers, conclusion, 15)))
  })
  it('la conclusion qui rate ou effleure garde l’amorce', () => {
    for (let jet = 1; jet < 20; jet++) {
      const p = groupe()
      amorcer(p, combo, de)
      const q = jouer(p, vers, conclusion, jet)
      if (resultat(q) === 'rate' || resultat(q) === 'effleure') expect(q.monstres[0].etats.amorce, `jet ${jet}`).toBeDefined()
      else expect(q.monstres[0].etats.amorce).toBeUndefined()
    }
  })
  it('une main pleine ne dépasse pas 7 cartes', () => {
    const p = groupe()
    amorcer(p, combo, de)
    heros(p, de).main = Array.from({ length: MAIN_MAX }, (_, i) => ({ uid: `x${i}`, carte: 'rage' }))
    const q = jouer(p, vers, conclusion, 15)
    expect(heros(q, de).main).toHaveLength(MAIN_MAX)
    expect(q.journal.some((e) => e.texte.startsWith('Combo !') && e.texte.includes('main pleine'))).toBe(true)
  })
  it('l’aperçu annonce la part de dés en plus, et seulement quand elle servirait', () => {
    const p = groupe()
    const h = heros(p, vers)
    const sans = apercu(p, h, CARTES[conclusion], p.monstres[0])
    expect(sans.combo).toBe(0)
    amorcer(p, combo, de)
    const avec = apercu(p, h, CARTES[conclusion], p.monstres[0])
    expect(avec.combo).toBe(7)
    expect(avec.degats - sans.degats).toBe(7)
    expect(apercu(p, heros(p, de), CARTES[amorce], p.monstres[0]).combo).toBe(0)
  })
  it('la part croît avec le niveau', () => {
    for (const [niveau, des] of [[3, 7], [5, 14], [11, 21], [17, 28]]) {
      const p = partie([de, vers], niveau)
      expect(carteDe(heros(p, vers), CARTES[conclusion]).conclusion!.des).toBe(des)
    }
  })
  it('une cible vaincue par la conclusion : l’auteur pioche quand même', () => {
    const p = groupe()
    amorcer(p, combo, de)
    p.monstres[0].pv = 3
    const q = jouer(p, vers, conclusion, 15)
    expect(q.monstres[0].pv).toBe(0)
    expect(heros(q, de).main).toHaveLength(1)
  })
  it('chaque carte est dans le paquet à son niveau, et pas avant', () => {
    for (const [classe, id] of [[de, amorce], [vers, conclusion]] as const) {
      expect(paquetDe(nouvelleFiche(classe, 3)).map((c) => c.id)).toContain(id)
      expect(paquetDe(nouvelleFiche(classe, 2)).map((c) => c.id)).not.toContain(id)
    }
  })
})

describe('cas particuliers', () => {
  it('l’amorceur qui tombe entre l’amorce et la conclusion : pas de bonus, l’aperçu non plus', () => {
    let p = jouer(partie(['guerrier', 'barbare']), 'guerrier', 'breche', 15)
    expect(apercu(p, heros(p, 'barbare'), CARTES['coup-breche'], p.monstres[0]).combo).toBe(7)
    heros(p, 'guerrier').pv = 0
    expect(apercu(p, heros(p, 'barbare'), CARTES['coup-breche'], p.monstres[0]).combo).toBe(0)
    p = jouer(p, 'barbare', 'coup-breche', 15)
    expect(p.monstres[0].etats.amorce).toBeDefined()
    expect(p.journal.some((e) => e.texte.startsWith('Combo !'))).toBe(false)
  })
  it('l’IA ne réamorce pas une cible qui porte déjà ce combo', () => {
    const p = partie(['guerrier', 'barbare'])
    heros(p, 'guerrier').main = [{ uid: 'a', carte: 'breche' }]
    heros(p, 'barbare').main = [{ uid: 'b', carte: 'coup-breche' }]
    heros(p, 'barbare').action = false
    expect(choisir(p)).toMatchObject({ type: 'carte', heros: 'guerrier', uid: 'a' })
    amorcer(p, 'faille', 'guerrier')
    heros(p, 'barbare').action = true
    expect(choisir(p)).toMatchObject({ heros: 'barbare', uid: 'b' })
  })
  it('l’amorce d’un autre combo ne sert pas', () => {
    const p = partie(['guerrier', 'barbare'])
    amorcer(p, 'brasier', 'guerrier')
    expect(bonusCombo(p, heros(p, 'barbare'), carteDe(heros(p, 'barbare'), CARTES['coup-breche']), p.monstres[0])).toBe(0)
  })
  it('une nouvelle amorce remplace l’ancienne', () => {
    const p = partie(['guerrier', 'clerc'])
    amorcer(p, 'sacre', 'clerc')
    const q = jouer(p, 'guerrier', 'breche', 15)
    expect(q.monstres[0].etats.amorce).toMatchObject({ combo: 'faille', auteur: 'guerrier' })
  })
  it('une amorce du même combo par un autre héros remplace aussi l’ancienne', () => {
    const p = partie(['guerrier', 'barbare'])
    amorcer(p, 'faille', 'barbare')
    const q = jouer(p, 'guerrier', 'breche', 15)
    expect(q.monstres[0].etats.amorce).toMatchObject({ auteur: 'guerrier' })
  })
  it('l’amorce n’existe plus à la manche suivante', () => {
    let q = jouer(partie(['guerrier', 'barbare']), 'guerrier', 'breche', 15)
    expect(q.monstres[0].etats.amorce).toBeDefined()
    q = agir(q, { type: 'fin' })
    while (q.phase === 'reaction') q = agir(q, { type: 'laisser' })
    expect(q.manche).toBe(2)
    expect(q.monstres[0].etats.amorce).toBeUndefined()
  })
  it('une conclusion à plusieurs attaques n’en profite qu’une fois', () => {
    const p = partie(['guerrier', 'barbare'], 5)
    amorcer(p, 'faille', 'guerrier')
    const carte = carteDe(heros(p, 'barbare'), CARTES['coup-breche'])
    expect(carte.attaque!.nombre).toBeGreaterThan(1)
    const q = jouer(p, 'barbare', 'coup-breche', 15)
    expect(q.journal.filter((e) => e.texte.startsWith('Combo !'))).toHaveLength(1)
    expect(heros(q, 'guerrier').main).toHaveLength(1)
  })
  it('un groupe sans ces classes ne reçoit aucune carte nouvelle', () => {
    const nouvelles = CARTES_CLASSES.filter((c) => c.conclusion || c.attaque?.surTouche?.some((e) => e.etat === 'amorce')).map((c) => c.id)
    expect(nouvelles).toHaveLength(16)
    // Un groupe sans paire (ni guerrier avec barbare ou roublard, etc.) joue comme avant : aucune carte combinée dans la pioche.
    const combinees = (classes: Classe[]) => nouvellePartie(classes.map((c) => nouvelleFiche(c, 20)), ['ogre'], 1).heros.map((h) => [...h.main, ...h.pioche].filter((c) => nouvelles.includes(c.carte)).length)
    expect(combinees(['barbare', 'paladin', 'rodeur', 'moine', 'druide'])).toEqual([0, 0, 0, 0, 0])
  })
  it('une carte combinée n’est dans la pioche que si un autre héros a l’autre moitié du combo', () => {
    const combinees = (classes: Classe[], niveau = 3) => nouvellePartie(classes.map((c) => nouvelleFiche(c, niveau)), ['ogre'], 1).heros
      .map((h) => [...new Set([...h.main, ...h.pioche].map((c) => c.carte).filter((id) => comboDe(CARTES[id])))])
    // Le groupe de départ a une paire : la Brèche du guerrier et l'Estocade du roublard, et le soutien du clerc pour la faille.
    expect(combinees(['guerrier', 'roublard', 'clerc', 'magicien'])).toEqual([['breche'], ['estocade'], ['priere-breche'], []])
    expect(combinees(['guerrier', 'barbare', 'roublard'])).toEqual([['breche'], ['coup-breche'], ['estocade']])
    expect(combinees(['moine', 'roublard', 'clerc'])).toEqual([['souffle-apaisant', 'paume-desequilibrante'], ['estocade'], ['marque-sacree']])
    expect(combinees(['moine', 'barbare'])).toEqual([[], []])
    expect(combinees(['barbare', 'paladin', 'rodeur'], 20)).toEqual([[], [], []])
    expect(combinees(['guerrier', 'barbare', 'clerc'])).toEqual([['breche'], ['coup-breche'], ['priere-breche']])
  })
  it('les cartes à ouverture existantes restent telles quelles', () => {
    expect(CARTES['ouverture'].attaque?.surTouche?.some((e) => e.etat === 'amorce') ?? false).toBe(false)
    expect(CARTES['frappe-ajustee'].attaque?.surTouche?.[0].etat).toBe('vise')
  })
})

describe('joueur automatique', () => {
  const six: Classe[] = ['guerrier', 'barbare', 'magicien', 'rodeur', 'clerc', 'paladin']
  const derouler = (graine: number) => {
    let p = nouvellePartie(six.map((c) => nouvelleFiche(c, 4)), ['troll', 'troll', 'troll', 'troll', 'ogre', 'ogre'], graine)
    for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p) as Action)
    return p
  }
  it('une partie complète avec les six classes se termine, et le combo se joue sur plusieurs graines', () => {
    let combos = 0
    for (let g = 1; g <= 20; g++) {
      const p = derouler(g)
      expect(['victoire', 'defaite']).toContain(p.phase)
      combos += p.journal.filter((e) => e.texte.startsWith('Combo')).length
    }
    expect(combos).toBeGreaterThan(0)
  })
  it('même graine, même partie', () => {
    expect(derouler(7)).toEqual(derouler(7))
  })
  it('une amorce vaut un peu plus quand un autre héros a la conclusion en main', () => {
    const p = partie(['guerrier', 'barbare'])
    heros(p, 'guerrier').main = [{ uid: 'a', carte: 'breche' }]
    const sans = choisir(p)
    heros(p, 'barbare').main = [{ uid: 'b', carte: 'coup-breche' }]
    expect(sans).toBeDefined()
    // La conclusion sur une cible amorcée vaut ses dégâts en plus.
    amorcer(p, 'faille', 'guerrier')
    heros(p, 'guerrier').main = []
    expect(choisir(p)).toMatchObject({ type: 'carte', heros: 'barbare', uid: 'b' })
  })
})

describe('sauvegarde et rejeu', () => {
  it('une partie enregistrée avec une amorce redonne la même suite', () => {
    const p = partie(['guerrier', 'barbare'])
    const q = jouer(p, 'guerrier', 'breche', 15)
    const copie = JSON.parse(JSON.stringify(q)) as Partie
    const suite = (x: Partie) => { x.destin = { heros: Array(30).fill(15), monstres: Array(30).fill(1) }; heros(x, 'barbare').main = [{ uid: 'c', carte: 'coup-breche' }]; return agir(x, { type: 'carte', heros: 'barbare', uid: 'c', cible: 'm0' }) }
    expect(suite(copie)).toEqual(suite(JSON.parse(JSON.stringify(q)) as Partie))
    expect(suite(copie).monstres[0].etats.amorce).toBeUndefined()
  })
  it('un combat enregistré avant n’a pas l’état et ne casse pas', () => {
    const p = partie(['guerrier', 'barbare'])
    expect(p.monstres[0].etats.amorce).toBeUndefined()
    const q = jouer(p, 'barbare', 'coup-breche', 15)
    expect(q.journal.some((e) => e.texte.startsWith('Combo !'))).toBe(false)
    expect(perdu(q)).toBeGreaterThan(0)
  })
})

describe('textes', () => {
  it('étiquette et infobulle de l’état, dans les deux langues', () => {
    const p = partie(['guerrier', 'barbare'])
    amorcer(p, 'faille', 'guerrier')
    const m = p.monstres[0]
    expect(nomEtat(m, 'amorce')).toBe('faille ouverte')
    expect(nomEtatDe(m, 'amorce', 'en')).toBe('open breach')
    const v = vue(p, 'barbare', 'fr')
    expect(bulle(`etat|${m.id}|amorce`, v, reglages('fr'))).toContain('Une faille est ouverte')
    expect(bulle(`etat|${m.id}|amorce`, { ...v, langue: 'en' }, reglages('en'))).toContain('There is an opening')
    expect(vueCombat(v)).toContain('>faille ouverte</span>')
    expect(vueCombat({ ...v, langue: 'en' })).toContain('>open breach</span>')
  })
  it('le repère « Combo » et la ligne de chances', () => {
    const p = partie(['guerrier', 'barbare'])
    heros(p, 'barbare').main = [{ uid: 'b', carte: 'coup-breche' }]
    amorcer(p, 'faille', 'guerrier')
    const html = vueCombat(vue(p, 'barbare', 'fr', 'b'))
    expect(html).toContain('repere-combo')
    expect(html).toContain('combo : +2d6')
    expect(vueCombat({ ...vue(p, 'barbare', 'en', 'b') })).toContain('combo: +2d6')
  })
  it('les noms et textes anglais des six cartes n’ont pas de français', () => {
    const FRANCAIS = /[àâäçéèêëîïôöùûüœ]|\b(le|la|les|une?|des|du|de|et|ou|sur|avec|dans|pour|qui|est|ne|pas|dégâts|attaque|manche|héros)\b/i
    for (const c of COMBOS.flatMap((x) => [x.amorce, x.conclusion])) {
      expect(nomCarte(CARTES[c], 'en'), c).not.toMatch(FRANCAIS)
      expect(texteCarte(CARTES[c], 'en'), c).not.toMatch(FRANCAIS)
    }
  })
  it('les règles en bref anglaises citent les noms anglais des cartes', () => {
    const regles = vueRegles('en')
    for (const nom of ['Breach', 'Kindle', 'Sacred Mark', 'Strike the Breach', 'Flaming Arrow', 'Joint Smite']) expect(regles).toContain(nom)
    expect(regles).not.toContain('Brèche')
  })
  it('le journal du combo en anglais', () => {
    const p = partie(['guerrier', 'barbare'])
    amorcer(p, 'faille', 'guerrier')
    const q = jouer(p, 'barbare', 'coup-breche', 15)
    const e = q.journal.find((x) => x.texte.startsWith('Combo !'))!
    expect(texteEvenement(e, q, 'en')).toMatch(/^Combo! .* finishes with .*2 extra damage dice, and .* draws a card\.$/)
  })
})

describe('six autres classes', () => {
  it('chaque combo a une amorce et une conclusion, de classes différentes', () => {
    const combos = ['faille', 'brasier', 'sacre', 'desequilibre', 'resonance', 'spores'] as Combo[]
    for (const combo of combos) {
      const amorces = CARTES_CLASSES.filter((c) => comboDe(c)?.role === 'amorce' && comboDe(c)!.combos.includes(combo))
      const conclusions = CARTES_CLASSES.filter((c) => comboDe(c)?.role === 'conclusion' && comboDe(c)!.combos.includes(combo))
      expect(amorces.length, combo).toBeGreaterThan(0)
      expect(conclusions.length, combo).toBeGreaterThan(0)
      for (const a of amorces) for (const k of conclusions) expect(a.classe, combo).not.toBe(k.classe)
    }
  })
  it('les types d’attaque : armes pour le moine et le roublard, sorts sans emplacement pour les autres', () => {
    for (const [id, genre] of [['paume-desequilibrante', 'arme'], ['estocade', 'arme'], ['note-dissonante', 'sort'], ['onde-amplifiee', 'sort'], ['spores-brume', 'sort'], ['eclair-brume', 'sort']] as const) {
      expect(CARTES[id].attaque!.genre, id).toBe(genre)
      expect(CARTES[id].emplacement, id).toBe(0)
      expect(CARTES[id].copies, id).toBe(1)
      expect(CARTES[id].srd, id).toBeUndefined()
    }
    expect(CARTES['onde-amplifiee'].attaque!.degats).toBe('tonnerre')
  })
  it('l’Estocade conclut la faille du guerrier comme le déséquilibre du moine', () => {
    for (const [combo, de] of [['faille', 'guerrier'], ['desequilibre', 'moine']] as const) {
      const sans = jouer(partie([de, 'roublard']), 'roublard', 'estocade', 15)
      const p = partie([de, 'roublard'])
      amorcer(p, combo, de)
      const q = jouer(p, 'roublard', 'estocade', 15)
      expect(perdu(q) - perdu(sans), combo).toBeGreaterThanOrEqual(7)
      expect(q.monstres[0].etats.amorce).toBeUndefined()
      expect(heros(q, de).main).toHaveLength(1)
    }
    // Un autre combo ne sert pas.
    const p = partie(['barde', 'roublard'])
    amorcer(p, 'resonance', 'barde')
    expect(bonusCombo(p, heros(p, 'roublard'), carteDe(heros(p, 'roublard'), CARTES['estocade']), p.monstres[0])).toBe(0)
  })
  it('la Brèche peut être conclue par le barbare comme par le roublard', () => {
    const p = partie(['guerrier', 'barbare', 'roublard'])
    amorcer(p, 'faille', 'guerrier')
    for (const [id, carte] of [['barbare', 'coup-breche'], ['roublard', 'estocade']]) expect(bonusCombo(p, heros(p, id), carteDe(heros(p, id), CARTES[carte]), p.monstres[0]), id).toBe(7)
  })
  it('la conclusion du roublard cumule avec l’attaque sournoise (une seule par manche)', () => {
    const sans = partie(['moine', 'roublard'])
    const p = partie(['moine', 'roublard'])
    amorcer(p, 'desequilibre', 'moine')
    const a = apercu(p, heros(p, 'roublard'), CARTES['estocade'], p.monstres[0])
    const b = apercu(sans, heros(sans, 'roublard'), CARTES['estocade'], sans.monstres[0])
    expect(a.degats - b.degats).toBe(7)
    const q = jouer(p, 'roublard', 'estocade', 15)
    expect(heros(q, 'roublard').sournoise).toBe(true)
  })
  it('l’IA joue une amorce plus volontiers quand l’Estocade est en main, sans code propre aux nouveaux combos', () => {
    const p = partie(['moine', 'roublard'])
    heros(p, 'moine').main = [{ uid: 'a', carte: 'paume-desequilibrante' }]
    heros(p, 'roublard').main = [{ uid: 'b', carte: 'estocade' }]
    heros(p, 'roublard').action = false
    expect(choisir(p)).toMatchObject({ type: 'carte', heros: 'moine', uid: 'a' })
    amorcer(p, 'desequilibre', 'moine')
    heros(p, 'moine').main = []
    heros(p, 'roublard').action = true
    expect(choisir(p)).toMatchObject({ heros: 'roublard', uid: 'b' })
  })
  it('le roublard conclut dans le même tour que l’amorce du moine', () => {
    let p = jouer(partie(['moine', 'roublard']), 'moine', 'paume-desequilibrante', 15)
    expect(p.monstres[0].etats.amorce).toMatchObject({ combo: 'desequilibre', auteur: 'moine' })
    p = jouer(p, 'roublard', 'estocade', 15)
    expect(p.journal.some((e) => e.texte.startsWith('Combo !'))).toBe(true)
  })
  it('parties complètes à l’IA avec ces classes : elles se terminent, et un combo se joue', () => {
    const groupes: Classe[][] = [['moine', 'roublard', 'barde', 'ensorceleur'], ['druide', 'occultiste', 'guerrier', 'clerc']]
    let combos = 0
    for (const classes of groupes) for (let g = 1; g <= 12; g++) {
      let p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 4)), ['troll', 'troll', 'ogre', 'ogre'], g)
      for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p) as Action)
      expect(['victoire', 'defaite']).toContain(p.phase)
      combos += p.journal.filter((e) => e.texte.startsWith('Combo')).length
    }
    expect(combos).toBeGreaterThan(0)
  })
  it('étiquette et infobulle de chaque nouvel état, dans les deux langues', () => {
    const noms: [Combo, string, string, string, string][] = [
      ['desequilibre', 'déséquilibré', 'off balance', 'Il est déséquilibré', 'It is off balance'],
      ['resonance', 'en résonance', 'resonating', 'Il vibre en résonance', 'It vibrates in resonance'],
      ['spores', 'couvert de spores', 'spore-covered', 'Il est couvert de spores', 'It is covered in spores'],
    ]
    for (const [combo, fr, en, bulleFr, bulleEn] of noms) {
      const p = partie(['guerrier', 'barbare'])
      amorcer(p, combo, 'guerrier')
      const m = p.monstres[0]
      expect(nomEtat(m, 'amorce')).toBe(fr)
      expect(nomEtatDe(m, 'amorce', 'en')).toBe(en)
      const v = vue(p, 'barbare', 'fr')
      expect(bulle(`etat|${m.id}|amorce`, v, reglages('fr'))).toContain(bulleFr)
      expect(bulle(`etat|${m.id}|amorce`, { ...v, langue: 'en' }, reglages('en'))).toContain(bulleEn)
    }
  })
  it('l’infobulle de la faille cite les deux conclusions', () => {
    const p = partie(['guerrier', 'barbare'])
    amorcer(p, 'faille', 'guerrier')
    const v = vue(p, 'barbare', 'fr')
    expect(bulle(`etat|${p.monstres[0].id}|amorce`, v, reglages('fr'))).toMatch(/Coup dans la brèche.*Estocade/)
    expect(bulle(`etat|${p.monstres[0].id}|amorce`, { ...v, langue: 'en' }, reglages('en'))).toMatch(/Strike the Breach.*Lunge/)
  })
  it('les règles en bref citent les nouvelles cartes dans les deux langues', () => {
    for (const nom of ['Paume déséquilibrante', 'Note dissonante', 'Spores de brume', 'Estocade', 'Onde amplifiée', 'Éclair dans la brume']) expect(vueRegles('fr')).toContain(nom)
    for (const nom of ['Unbalancing Palm', 'Dissonant Note', 'Mist Spores', 'Lunge', 'Amplified Wave', 'Bolt in the Mist']) expect(vueRegles('en')).toContain(nom)
  })
  it('le journal de chaque nouvelle amorce, en français et en anglais', () => {
    for (const [de, carte, fr, en] of [['moine', 'paume-desequilibrante', 'est déséquilibré', 'thrown off balance'], ['barde', 'note-dissonante', 'vibre en résonance', 'vibrates in resonance'], ['druide', 'spores-brume', 'couvert de spores', 'covered in spores']] as const) {
      const q = jouer(partie([de, 'guerrier']), de, carte, 15)
      const e = q.journal.find((x) => x.genre === 'etat')!
      expect(e.texte).toContain(fr)
      expect(texteEvenement(e, q, 'en')).toContain(en)
    }
  })
})

describe('combos à trois', () => {
  const TROIS: { combo: Combo; amorce: string; relais: string; de: Classe; par: Classe; fin: Classe; conclusion: string }[] = [
    { combo: 'faille', amorce: 'breche', relais: 'eclat-faille', de: 'guerrier', par: 'clerc', fin: 'roublard', conclusion: 'estocade' },
    { combo: 'brasier', amorce: 'embrasement', relais: 'souffle-braise', de: 'magicien', par: 'druide', fin: 'rodeur', conclusion: 'fleche-enflammee' },
    { combo: 'sacre', amorce: 'marque-sacree', relais: 'chant-consacre', de: 'clerc', par: 'barde', fin: 'paladin', conclusion: 'chatiment-conjoint' },
  ]
  const trio = (t: (typeof TROIS)[number], niveau = 5) => partie([t.de, t.par, t.fin], niveau)
  const avecRelais = (p: Partie, combo: Combo, auteur: string, relais?: string) => { p.monstres[0].etats.amorce = { jusqua: p.manche, auteur, combo, ...(relais && { relais }) } }
  const bonus = (p: Partie, id: string, carte: string) => apercu(p, heros(p, id), CARTES[carte], p.monstres[0]).combo

  describe.each(TROIS)('relais $relais', (t) => {
    const a: string = t.de
    const r: string = t.par
    const c: string = t.fin
    it('est une attaque de sort à cible unique, de niveau 5, une copie', () => {
      const k = CARTES[t.relais]
      expect(k).toMatchObject({ classe: t.par, niveau: 5, copies: 1, relais: { combo: t.combo }, cible: 'ennemi' })
      expect(k.attaque).toMatchObject({ nombre: 1, genre: 'sort' })
      expect(k.zone).toBeUndefined()
      expect(comboDe(k)).toEqual({ combos: [t.combo], role: 'relais' })
    })
    it('relaie sur une touche ou un critique, et le journal le dit', () => {
      for (const jet of [15, 20]) {
        const p = trio(t)
        amorcer(p, t.combo, a)
        const q = jouer(p, r, t.relais, jet)
        expect(q.monstres[0].etats.amorce, `jet ${jet}`).toMatchObject({ combo: t.combo, auteur: a, relais: r })
        const e = q.journal.find((x) => x.cle === `journal.relais.${t.combo}`)!
        expect(e.texte).toMatch(/relayé/)
        expect(texteEvenement(e, q, 'en')).toMatch(/relayed/)
      }
    })
    it('ne relaie pas quand il rate ou effleure', () => {
      const p0 = trio(t)
      amorcer(p0, t.combo, a)
      expect(jouer(p0, r, t.relais, 1).monstres[0].etats.amorce?.relais).toBeUndefined()
      let effleure = false
      for (let jet = 2; jet < 20; jet++) {
        const p = trio(t)
        amorcer(p, t.combo, a)
        const q = jouer(p, r, t.relais, jet)
        if (resultat(q) === 'effleure') {
          effleure = true
          expect(q.monstres[0].etats.amorce?.relais).toBeUndefined()
        }
      }
      expect(effleure).toBe(true)
    })
    it('sans amorce, avec l’amorce d’un autre combo ou la sienne : rien', () => {
      expect(jouer(trio(t), r, t.relais, 15).monstres[0].etats.amorce).toBeUndefined()
      const autre = TROIS.find((x) => x.combo !== t.combo)!.combo
      const p = trio(t)
      amorcer(p, autre, a)
      const q = jouer(p, r, t.relais, 15)
      expect(q.monstres[0].etats.amorce).toMatchObject({ combo: autre, auteur: a })
      expect(q.monstres[0].etats.amorce?.relais).toBeUndefined()
      const s = trio(t)
      amorcer(s, t.combo, r)
      expect(jouer(s, r, t.relais, 15).monstres[0].etats.amorce?.relais).toBeUndefined()
    })
    it('une amorce déjà relayée garde son premier relayeur', () => {
      const p = trio(t)
      avecRelais(p, t.combo, a, c)
      expect(jouer(p, r, t.relais, 15).monstres[0].etats.amorce?.relais).toBe(c)
    })
    it('une amorce dont l’auteur est à terre n’est pas relayée', () => {
      const p = trio(t)
      amorcer(p, t.combo, a)
      Object.assign(heros(p, a), { pv: 0 })
      expect(jouer(p, r, t.relais, 15).monstres[0].etats.amorce?.relais).toBeUndefined()
    })
    it('une nouvelle amorce efface le relais', () => {
      const p = trio(t)
      avecRelais(p, t.combo, a, r)
      const q = jouer(p, a, t.amorce, 15)
      expect(q.monstres[0].etats.amorce).toMatchObject({ combo: t.combo, auteur: a })
      expect(q.monstres[0].etats.amorce?.relais).toBeUndefined()
    })
    it('la conclusion double son bonus ; un critique double toujours la part en dés', () => {
      const p = trio(t)
      amorcer(p, t.combo, a)
      const simple = bonus(p, c, t.conclusion)
      expect(simple).toBeGreaterThan(0)
      avecRelais(p, t.combo, a, r)
      expect(bonus(p, c, t.conclusion)).toBe(simple * 2)
      for (const jet of [15, 20]) {
        const q = trio(t)
        avecRelais(q, t.combo, a, r)
        const s = trio(t)
        amorcer(s, t.combo, a)
        const ecart = perdu(jouer(q, c, t.conclusion, jet)) - perdu(jouer(s, c, t.conclusion, jet))
        // La part en plus du doublement est exactement `simple` (doublée sur un critique), à un point d'arrondi près.
        const attendu = simple * (jet === 20 ? 2 : 1)
        expect(ecart, `jet ${jet}`).toBeGreaterThanOrEqual(Math.floor(attendu) - 1)
        expect(ecart, `jet ${jet}`).toBeLessThanOrEqual(Math.ceil(attendu) + 1)
      }
    })
    it('l’amorce relayée n’existe plus à la manche suivante', () => {
      let p = trio(t)
      avecRelais(p, t.combo, a, r)
      p = agir(p, { type: 'fin' } as Action)
      for (let i = 0; i < 60 && p.phase !== 'victoire' && p.phase !== 'defaite' && p.manche < 2; i++) p = agir(p, choisir(p) as Action)
      expect(p.manche).toBeGreaterThanOrEqual(2)
      expect(p.monstres[0].etats.amorce).toBeUndefined()
    })
    it('les deux héros piochent, le journal dit « Combo à trois ! », l’amorce disparaît', () => {
      const p = trio(t)
      avecRelais(p, t.combo, a, r)
      const q = jouer(p, c, t.conclusion, 15)
      expect(heros(q, a).main).toHaveLength(1)
      expect(heros(q, r).main).toHaveLength(1)
      expect(q.monstres[0].etats.amorce).toBeUndefined()
      const e = q.journal.find((x) => x.cle === 'journal.combo.triple')!
      expect(e.texte).toMatch(/^Combo à trois !/)
      expect(texteEvenement(e, q, 'en')).toMatch(/^Three-hero combo!/)
      expect(q.journal.some((x) => x.cle === 'journal.combo')).toBe(false)
    })
    it('main pleine pour l’un des deux ou pour les deux : le journal le dit, l’autre pioche', () => {
      for (const pleins of [[a], [r], [a, r]]) {
        const p = trio(t)
        avecRelais(p, t.combo, a, r)
        for (const id of pleins) heros(p, id).main = Array.from({ length: MAIN_MAX }, (_, i) => ({ uid: `${id}${i}`, carte: 'breche' }))
        const q = jouer(p, c, t.conclusion, 15)
        for (const id of [a, r]) expect(heros(q, id).main).toHaveLength(pleins.includes(id) ? MAIN_MAX : 1)
        const e = q.journal.find((x) => x.cle === 'journal.combo.triple.plein')!
        expect(e.texte).toMatch(/main pleine/)
        expect(texteEvenement(e, q, 'en')).toMatch(/full hand/)
      }
    })
    it('relayeur à terre ou relayeur qui conclut : combo à deux', () => {
      const p = trio(t)
      avecRelais(p, t.combo, a, r)
      const double = bonus(p, c, t.conclusion)
      Object.assign(heros(p, r), { pv: 0 })
      expect(bonus(p, c, t.conclusion)).toBe(double / 2)
      const q = trio(t)
      avecRelais(q, t.combo, a, c)
      expect(bonus(q, c, t.conclusion)).toBe(double / 2)
      const f = jouer(q, c, t.conclusion, 15)
      expect(heros(f, a).main).toHaveLength(1)
      expect(f.journal.some((x) => x.cle === 'journal.combo')).toBe(true)
    })
    it('relayeur à terre avant la conclusion : seul l’auteur pioche', () => {
      const p = trio(t)
      avecRelais(p, t.combo, a, r)
      Object.assign(heros(p, r), { pv: 0 })
      const q = jouer(p, c, t.conclusion, 15)
      expect(heros(q, a).main).toHaveLength(1)
      expect(heros(q, r).main).toHaveLength(0)
    })
    it('auteur à terre : pas de bonus, même avec un relais', () => {
      const p = trio(t)
      avecRelais(p, t.combo, a, r)
      Object.assign(heros(p, a), { pv: 0 })
      expect(bonus(p, c, t.conclusion)).toBe(0)
    })
    it('l’aperçu annonce le bonus doublé', () => {
      const p = trio(t)
      avecRelais(p, t.combo, a, r)
      heros(p, c).main = [{ uid: 'u', carte: t.conclusion }]
      const n = Math.round(bonus(p, c, t.conclusion) / 3.5)
      expect(n).toBeGreaterThanOrEqual(4)
      expect(n).toBe(2 * Math.round(carteDe(heros(p, c), CARTES[t.conclusion]).conclusion!.des / 3.5))
    })
    it('l’infobulle dit que l’amorce est relayée et par qui ; la pastille reste celle du combo', () => {
      const p = trio(t)
      avecRelais(p, t.combo, a, r)
      const m = p.monstres[0]
      const v = vue(p, c, 'fr')
      const simple = nomEtat(m, 'amorce')
      expect(bulle(`etat|${m.id}|amorce`, v, reglages('fr'))).toMatch(/relayée par/)
      expect(bulle(`etat|${m.id}|amorce`, { ...v, langue: 'en' }, reglages('en'))).toMatch(/relayed by/)
      amorcer(p, t.combo, a)
      expect(nomEtat(m, 'amorce')).toBe(simple)
      expect(bulle(`etat|${m.id}|amorce`, v, reglages('fr'))).not.toMatch(/relayée par/)
    })
    it('sans relais, le combo à deux marche comme avant', () => {
      const p = trio(t)
      amorcer(p, t.combo, a)
      const q = jouer(p, c, t.conclusion, 15)
      expect(heros(q, a).main).toHaveLength(1)
      expect(heros(q, r).main).toHaveLength(0)
      expect(q.journal.some((x) => x.cle === 'journal.combo')).toBe(true)
    })
  })

  it('l’exemple 1 du ticket : brèche, relais, estocade', () => {
    let p = partie(['guerrier', 'clerc', 'roublard'], 5)
    p = jouer(p, 'guerrier', 'breche', 15)
    p = jouer(p, 'clerc', 'eclat-faille', 15)
    expect(p.monstres[0].etats.amorce).toMatchObject({ combo: 'faille', auteur: 'guerrier', relais: 'clerc' })
    expect(bonus(p, 'roublard', 'estocade')).toBe(28)
    p = jouer(p, 'roublard', 'estocade', 15)
    expect(heros(p, 'guerrier').main).toHaveLength(1)
    expect(heros(p, 'clerc').main).toHaveLength(1)
    // Au niveau 3, la part passe de 2d6 à 4d6.
    const bas = partie(['guerrier', 'clerc', 'roublard'], 3)
    amorcer(bas, 'faille', 'guerrier')
    expect(bonus(bas, 'roublard', 'estocade')).toBe(7)
    avecRelais(bas, 'faille', 'guerrier', 'clerc')
    expect(bonus(bas, 'roublard', 'estocade')).toBe(14)
  })
  it('l’exemple 2 du ticket : relais sans amorce, puis amorce et conclusion sans relais', () => {
    let p = partie(['guerrier', 'clerc', 'barbare'], 5)
    p = jouer(p, 'clerc', 'eclat-faille', 15)
    expect(p.monstres[0].etats.amorce).toBeUndefined()
    p = jouer(p, 'guerrier', 'breche', 15)
    expect(bonus(p, 'barbare', 'coup-breche')).toBe(14)
    p = jouer(p, 'barbare', 'coup-breche', 15)
    expect(heros(p, 'guerrier').main).toHaveLength(1)
    expect(heros(p, 'clerc').main).toHaveLength(0)
  })
  it('deux relais successifs : le premier reste', () => {
    let p = partie(['guerrier', 'clerc', 'barde', 'roublard'], 5)
    avecRelais(p, 'faille', 'guerrier')
    p = jouer(p, 'clerc', 'eclat-faille', 15)
    p = jouer(p, 'barde', 'eclat-faille', 15)
    expect(p.monstres[0].etats.amorce).toMatchObject({ combo: 'faille', relais: 'clerc' })
  })
  it('groupe de quatre avec deux conclusions possibles : une seule profite', () => {
    const p = partie(['guerrier', 'clerc', 'roublard', 'barbare'], 5)
    avecRelais(p, 'faille', 'guerrier', 'clerc')
    expect(bonus(p, 'roublard', 'estocade')).toBe(28)
    expect(bonus(p, 'barbare', 'coup-breche')).toBe(28)
    const q = jouer(p, 'barbare', 'coup-breche', 15)
    expect(q.monstres[0].etats.amorce).toBeUndefined()
    expect(bonus(q, 'roublard', 'estocade')).toBe(0)
  })
  it('conclusion à plusieurs attaques : le doublement et la pioche ne comptent qu’une fois', () => {
    const p = partie(['guerrier', 'clerc', 'barbare'], 5)
    avecRelais(p, 'faille', 'guerrier', 'clerc')
    expect(carteDe(heros(p, 'barbare'), CARTES['coup-breche']).attaque!.nombre).toBeGreaterThan(1)
    const q = jouer(p, 'barbare', 'coup-breche', 15)
    expect(q.journal.filter((e) => e.cle === 'journal.combo.triple')).toHaveLength(1)
    expect(heros(q, 'guerrier').main).toHaveLength(1)
    expect(heros(q, 'clerc').main).toHaveLength(1)
  })
  it('cible vaincue par la conclusion : le bonus compte, les deux piochent', () => {
    const p = partie(['guerrier', 'clerc', 'roublard'], 5)
    avecRelais(p, 'faille', 'guerrier', 'clerc')
    p.monstres[0].pv = 5
    const q = jouer(p, 'roublard', 'estocade', 15)
    expect(q.monstres[0].pv).toBe(0)
    expect(heros(q, 'guerrier').main).toHaveLength(1)
    expect(heros(q, 'clerc').main).toHaveLength(1)
  })

  describe('pioche', () => {
    const relais = (classes: Classe[], niveau = 5) => nouvellePartie(classes.map((c) => nouvelleFiche(c, niveau)), ['ogre'], 1).heros
      .map((h) => [...new Set([...h.main, ...h.pioche].map((c) => c.carte).filter((id) => CARTES[id].relais))])
    it('le relais n’entre dans le paquet qu’avec les trois rôles', () => {
      expect(relais(['guerrier', 'roublard', 'clerc', 'magicien'])).toEqual([[], [], ['eclat-faille'], []])
      expect(relais(['guerrier', 'clerc', 'barbare'])).toEqual([[], ['eclat-faille'], []])
      expect(relais(['magicien', 'druide', 'rodeur'])).toEqual([[], ['souffle-braise'], []])
      expect(relais(['clerc', 'barde', 'paladin'])).toEqual([[], ['chant-consacre'], []])
    })
    it('sans l’un des trois rôles, ou à deux héros : pas de relais', () => {
      expect(relais(['guerrier', 'clerc'])).toEqual([[], []])
      expect(relais(['clerc', 'barbare', 'rodeur'])).toEqual([[], [], []])
      expect(relais(['guerrier', 'clerc', 'magicien'])).toEqual([[], [], []])
      expect(relais(['guerrier', 'barbare', 'roublard'])).toEqual([[], [], []])
    })
    it('le relais est au niveau 5, pas au niveau 4', () => {
      expect(relais(['guerrier', 'clerc', 'barbare'], 4)).toEqual([[], [], []])
      for (const t of TROIS) expect(relais([t.de, t.par, t.fin], 5).flat()).toContain(t.relais)
    })
  })

  describe('joueur automatique', () => {
    it('joue un relais quand un troisième héros a la conclusion en main', () => {
      const p = partie(['guerrier', 'clerc', 'roublard'], 5)
      avecRelais(p, 'faille', 'guerrier')
      heros(p, 'clerc').main = [{ uid: 'r', carte: 'eclat-faille' }]
      heros(p, 'guerrier').action = false
      heros(p, 'roublard').action = false
      heros(p, 'roublard').main = [{ uid: 'e', carte: 'estocade' }]
      expect(choisir(p)).toMatchObject({ heros: 'clerc', uid: 'r' })
    })
    it('avec l’amorce, le relais et la conclusion en main, la conclusion attend le relais', () => {
      // Sans la prime du relais, l'IA jouerait d'abord l'Estocade, qui rapporte plus tout de suite.
      const p = partie(['guerrier', 'clerc', 'roublard'], 5)
      avecRelais(p, 'faille', 'guerrier')
      heros(p, 'guerrier').action = false
      heros(p, 'clerc').main = [{ uid: 'r', carte: 'eclat-faille' }]
      heros(p, 'roublard').main = [{ uid: 'e', carte: 'estocade' }]
      expect(choisir(p)).toMatchObject({ heros: 'clerc', uid: 'r' })
    })
    it('parties complètes avec un groupe de quatre : elles se terminent', () => {
      const groupes: Classe[][] = [['guerrier', 'clerc', 'roublard', 'magicien'], ['guerrier', 'clerc', 'barbare', 'roublard'], ['magicien', 'druide', 'rodeur', 'guerrier'], ['clerc', 'barde', 'paladin', 'roublard']]
      for (const classes of groupes) for (let g = 1; g <= 12; g++) {
        let p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 6)), ['troll', 'troll', 'ogre', 'ogre'], g)
        for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p) as Action)
        expect(['victoire', 'defaite']).toContain(p.phase)
      }
    })
    it('avec les trois cartes en main, l’IA joue amorce, relais puis conclusion : le combo à trois se joue sur plusieurs graines', () => {
      let triples = 0
      for (const t of TROIS) for (let g = 1; g <= 12; g++) {
        let p = nouvellePartie([t.de, t.par, t.fin, 'barbare'].map((c) => nouvelleFiche(c as Classe, 5)), ['ogre', 'ogre'], g)
        for (const h of p.heros) Object.assign(h, { pv: 400, pvMax: 400, main: [] })
        for (const m of p.monstres) Object.assign(m, { pv: 900, pvMax: 900, intention: null })
        heros(p, t.de).main = [{ uid: 'a', carte: t.amorce }]
        heros(p, t.par).main = [{ uid: 'r', carte: t.relais }]
        heros(p, t.fin).main = [{ uid: 'c', carte: t.conclusion }]
        for (let i = 0; i < 8 && p.phase === 'heros' && p.manche === 1; i++) p = agir(p, choisir(p) as Action)
        triples += p.journal.filter((e) => e.cle === 'journal.combo.triple' || e.cle === 'journal.combo.triple.plein').length
      }
      expect(triples).toBeGreaterThan(5)
    })
  })

  describe('textes et rejeu', () => {
    it('les trois cartes ont un nom et un texte en français et en anglais', () => {
      const noms: Record<string, [string, string]> = { 'eclat-faille': ['Éclat dans la faille', 'Flash into the Breach'], 'souffle-braise': ['Souffle sur la braise', 'Breath on the Embers'], 'chant-consacre': ['Chant consacré', 'Consecrated Chant'] }
      for (const [id, [fr, en]] of Object.entries(noms)) {
        expect(nomCarte(CARTES[id], 'fr')).toBe(fr)
        expect(nomCarte(CARTES[id], 'en')).toBe(en)
        expect(texteCarte(CARTES[id], 'fr')).toMatch(/relaie/)
        expect(texteCarte(CARTES[id], 'en')).toMatch(/relays/)
      }
    })
    it('les règles en bref citent les relais dans les deux langues', () => {
      for (const nom of ['Éclat dans la faille', 'Souffle sur la braise', 'Chant consacré']) expect(vueRegles('fr')).toContain(nom)
      for (const nom of ['Flash into the Breach', 'Breath on the Embers', 'Consecrated Chant']) expect(vueRegles('en')).toContain(nom)
    })
    it('rejeu, graine et sauvegarde donnent la même suite ; une vieille sauvegarde (amorce sans relais) ne casse pas', () => {
      const suite = (p0: Partie) => {
        let p = p0
        for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p) as Action)
        return JSON.stringify([p.journal.map((e) => e.texte), p.phase, p.manche])
      }
      const neuve = () => nouvellePartie((['guerrier', 'clerc', 'roublard', 'magicien'] as Classe[]).map((c) => nouvelleFiche(c, 6)), ['troll', 'ogre'], 7)
      expect(suite(neuve())).toBe(suite(neuve()))
      const p = neuve()
      avecRelais(p, 'faille', 'guerrier', 'clerc')
      expect(suite(JSON.parse(JSON.stringify(p)) as Partie)).toBe(suite(JSON.parse(JSON.stringify(p)) as Partie))
      const vieille = JSON.parse(JSON.stringify(neuve())) as Partie
      vieille.monstres[0].etats.amorce = { jusqua: vieille.manche, auteur: 'guerrier', combo: 'faille' }
      expect(() => suite(vieille)).not.toThrow()
    })
  })
})

describe('conclusions de soutien', () => {
  const SOUTIENS = [
    { carte: 'secours-breche', classe: 'paladin', combo: 'faille', auteur: 'guerrier', temporaire: false },
    { carte: 'priere-breche', classe: 'clerc', combo: 'faille', auteur: 'guerrier', temporaire: false },
    { carte: 'ecran-braise', classe: 'rodeur', combo: 'brasier', auteur: 'magicien', temporaire: true },
    { carte: 'souffle-apaisant', classe: 'moine', combo: 'sacre', auteur: 'clerc', temporaire: false },
  ] as const
  type Soutien = (typeof SOUTIENS)[number]
  /** Groupe d'un soutien, de l'auteur de son amorce et d'un allié blessé (le guerrier pour le groupe du magicien, le magicien sinon). */
  const groupeDe = (s: Soutien, niveau = 3) => {
    const blesse = s.auteur === 'magicien' ? 'guerrier' : 'magicien'
    const p = partie([s.auteur, s.classe, blesse] as Classe[], niveau)
    heros(p, blesse).pv = 100
    return { p, blesse }
  }
  /** Joue la carte de soutien sur l'allié `cible` (rien pour les PV temporaires). */
  function soutenir(p: Partie, id: string, carte: string, cible?: string): Partie {
    heros(p, id).main = [...heros(p, id).main, { uid: `t-${carte}`, carte }]
    return agir(p, { type: 'carte', heros: id, uid: `t-${carte}`, ...(cible && { cible }) })
  }
  const soutien = (s: Soutien, p: Partie, blesse: string) => soutenir(p, s.classe, s.carte, s.temporaire ? undefined : blesse)
  const gain = (s: Soutien, p: Partie, blesse: string) => (s.temporaire ? heros(p, s.classe).temporaires : heros(p, blesse).pv - 100)
  const journalSoutien = (p: Partie) => p.journal.filter((e) => e.texte.startsWith('Combo de soutien'))

  it('quatre cartes de soutien de niveau 3, une copie, en action bonus, une par combo (la faille en a deux)', () => {
    for (const s of SOUTIENS) {
      const c = CARTES[s.carte]
      expect(c, s.carte).toMatchObject({ classe: s.classe, niveau: 3, copies: 1, type: 'bonus', soutien: true, conclusion: { combo: s.combo } })
      expect(c.attaque).toBeUndefined()
      expect(comboDe(c)).toEqual({ combos: [s.combo], role: 'conclusion' })
      expect(c.texte.length, s.carte).toBeLessThanOrEqual(170)
      expect(texteCarte(c, 'en').length, s.carte).toBeLessThanOrEqual(170)
    }
    expect(new Set(CARTES_CLASSES.map((c) => c.id)).size).toBe(CARTES_CLASSES.length)
    expect(new Set(CARTES_CLASSES.map((c) => c.nom)).size).toBe(CARTES_CLASSES.length)
  })

  describe.each(SOUTIENS)('$carte', (s) => {
    it('sans amorce : soin ou protection de base, rien ne change, personne ne pioche', () => {
      const { p, blesse } = groupeDe(s)
      const avant = heros(p, s.auteur).main.length
      const q = soutien(s, p, blesse)
      expect(gain(s, q, blesse)).toBe(3)
      expect(heros(q, s.auteur).main).toHaveLength(avant)
      expect(journalSoutien(q)).toHaveLength(0)
    })
    it('avec l’amorce du bon combo posée par un autre héros : +2d6, l’amorce disparaît, l’auteur pioche, le journal le dit', () => {
      const { p, blesse } = groupeDe(s)
      amorcer(p, s.combo, s.auteur)
      const avant = heros(p, s.auteur).main.length
      const q = soutien(s, p, blesse)
      expect(gain(s, q, blesse)).toBe(3 + 7)
      expect(q.monstres[0].etats.amorce).toBeUndefined()
      expect(heros(q, s.auteur).main).toHaveLength(avant + 1)
      expect(journalSoutien(q).some((e) => e.texte.startsWith('Combo de soutien !') && e.texte.includes('2 dés') && e.texte.includes(heros(q, s.auteur).nom))).toBe(true)
    })
    it('l’amorce d’un autre combo, la sienne, ou un auteur à terre ou mort : effet de base, l’amorce reste', () => {
      const autre: Combo = s.combo === 'faille' ? 'brasier' : 'faille'
      const cas: [Combo, string, string][] = [[autre, s.auteur, 'debout'], [s.combo, s.classe, 'debout'], [s.combo, s.auteur, 'terre'], [s.combo, s.auteur, 'mort']]
      for (const [combo, auteur, etat] of cas) {
        const { p, blesse } = groupeDe(s)
        amorcer(p, combo, auteur)
        if (etat !== 'debout') Object.assign(heros(p, s.auteur), { pv: 0, mort: etat === 'mort' })
        const avant = heros(p, s.auteur).main.length
        const q = soutien(s, p, blesse)
        expect(gain(s, q, blesse), `${combo} ${auteur} ${etat}`).toBe(3)
        expect(q.monstres[0].etats.amorce, `${combo} ${auteur} ${etat}`).toMatchObject({ combo, auteur })
        expect(heros(q, s.auteur).main).toHaveLength(avant)
      }
    })
    it('main pleine de l’auteur : le bonus compte, le journal dit « main pleine »', () => {
      const { p, blesse } = groupeDe(s)
      amorcer(p, s.combo, s.auteur)
      heros(p, s.auteur).main = Array.from({ length: MAIN_MAX }, (_, i) => ({ uid: `x${i}`, carte: 'breche' }))
      const q = soutien(s, p, blesse)
      expect(gain(s, q, blesse)).toBe(3 + 7)
      expect(heros(q, s.auteur).main).toHaveLength(MAIN_MAX)
      expect(journalSoutien(q).some((e) => e.texte.includes('main pleine'))).toBe(true)
    })
    it('ennemi amorcé vaincu avant le soutien : pas de bonus', () => {
      const { p, blesse } = groupeDe(s)
      amorcer(p, s.combo, s.auteur)
      p.monstres[0].pv = 0
      expect(gain(s, soutien(s, p, blesse), blesse)).toBe(3)
    })
    it('croît aux niveaux 5, 11 et 17 ; le soin de base ne double pas', () => {
      for (const [niveau, des] of [[3, 7], [5, 14], [11, 21], [17, 28]]) {
        const { p, blesse } = groupeDe(s, niveau)
        expect(carteDe(heros(p, s.classe), CARTES[s.carte]).soin!.des, `niveau ${niveau}`).toBe(0)
        amorcer(p, s.combo, s.auteur)
        expect(gain(s, soutien(s, p, blesse), blesse), `niveau ${niveau}`).toBe(niveau + des)
      }
    })
    it('l’aperçu de la carte compte la part en plus quand elle s’appliquerait', () => {
      const { p } = groupeDe(s)
      const h = heros(p, s.classe)
      h.main = [{ uid: 'b', carte: s.carte }]
      expect(bulle(`carte|${h.id}|b`, vue(p, h.id, 'fr', 'b'), reglages('fr'))).not.toContain('combo')
      amorcer(p, s.combo, s.auteur)
      expect(bulle(`carte|${h.id}|b`, vue(p, h.id, 'fr', 'b'), reglages('fr'))).toContain('combo : +2d6')
      expect(bulle(`carte|${h.id}|b`, vue(p, h.id, 'en', 'b'), reglages('en'))).toContain('combo: +2d6')
    })
  })

  it('une seule amorce par carte : la deuxième carte de soutien du même combo n’a plus de bonus', () => {
    const p = partie(['guerrier', 'paladin', 'clerc', 'magicien'])
    heros(p, 'magicien').pv = 100
    amorcer(p, 'faille', 'guerrier')
    const a = soutenir(p, 'paladin', 'secours-breche', 'magicien')
    expect(heros(a, 'magicien').pv).toBe(110)
    const b = soutenir(a, 'clerc', 'priere-breche', 'magicien')
    expect(heros(b, 'magicien').pv).toBe(113)
    expect(journalSoutien(b)).toHaveLength(1)
  })
  it('une amorce consommée par une conclusion d’attaque ne sert plus au soutien, et inversement', () => {
    const p = partie(['guerrier', 'barbare', 'paladin', 'magicien'])
    heros(p, 'magicien').pv = 100
    amorcer(p, 'faille', 'guerrier')
    const q = soutenir(jouer(p, 'barbare', 'coup-breche', 15), 'paladin', 'secours-breche', 'magicien')
    expect(heros(q, 'magicien').pv).toBe(103)
    const r = partie(['guerrier', 'barbare', 'paladin', 'magicien'])
    heros(r, 'magicien').pv = 100
    amorcer(r, 'faille', 'guerrier')
    const sansAmorce = jouer(partie(['guerrier', 'barbare']), 'barbare', 'coup-breche', 15)
    const apres = jouer(soutenir(r, 'paladin', 'secours-breche', 'magicien'), 'barbare', 'coup-breche', 15)
    expect(perdu(apres)).toBe(perdu(sansAmorce))
  })
  it('deux ennemis amorcés : on prend le premier qui convient, l’autre garde son amorce', () => {
    const p = partie(['guerrier', 'paladin', 'magicien'], 3, 1, ['ogre', 'ogre'])
    heros(p, 'magicien').pv = 100
    for (const m of p.monstres) m.etats.amorce = { jusqua: p.manche, auteur: 'guerrier', combo: 'faille' }
    const q = soutenir(p, 'paladin', 'secours-breche', 'magicien')
    expect(q.monstres[0].etats.amorce).toBeUndefined()
    expect(q.monstres[1].etats.amorce).toBeDefined()
    // Une amorce du joueur lui-même est sautée.
    const r = partie(['guerrier', 'paladin', 'magicien'], 3, 1, ['ogre', 'ogre'])
    heros(r, 'magicien').pv = 100
    r.monstres[0].etats.amorce = { jusqua: r.manche, auteur: 'paladin', combo: 'faille' }
    r.monstres[1].etats.amorce = { jusqua: r.manche, auteur: 'guerrier', combo: 'faille' }
    const s = soutenir(r, 'paladin', 'secours-breche', 'magicien')
    expect(s.monstres[0].etats.amorce).toBeDefined()
    expect(s.monstres[1].etats.amorce).toBeUndefined()
  })
  it('soin d’un héros à terre : il se relève, le bonus compte', () => {
    const p = partie(['guerrier', 'paladin', 'magicien'])
    heros(p, 'magicien').pv = 0
    amorcer(p, 'faille', 'guerrier')
    expect(heros(soutenir(p, 'paladin', 'secours-breche', 'magicien'), 'magicien').pv).toBe(10)
  })
  it('soin refusé à PV pleins malgré l’amorce : rien n’est consommé', () => {
    const p = partie(['guerrier', 'paladin', 'magicien'])
    amorcer(p, 'faille', 'guerrier')
    expect(() => soutenir(p, 'paladin', 'secours-breche', 'magicien')).toThrow()
    expect(p.monstres[0].etats.amorce).toBeDefined()
    expect(journalSoutien(p)).toHaveLength(0)
  })
  it('la carte n’entre dans la pioche que si un autre héros a l’amorce de son combo', () => {
    const de = (classes: Classe[]) => paquetsDuGroupe(classes.map((c) => nouvelleFiche(c, 3))).map((x) => x.filter((c) => c.soutien).map((c) => c.id))
    expect(de(['paladin', 'magicien', 'barbare'])).toEqual([[], [], []])
    expect(de(['paladin', 'guerrier'])).toEqual([['secours-breche'], []])
    expect(de(['rodeur', 'magicien'])).toEqual([['ecran-braise'], []])
    expect(de(['moine', 'clerc'])).toEqual([['souffle-apaisant'], []])
    expect(de(['guerrier', 'roublard', 'clerc', 'magicien'])).toEqual([[], [], ['priere-breche'], []])
    expect(de(['paladin', 'clerc'])).toEqual([[], []])
  })
  it('l’IA joue un soutien sur plusieurs graines avec un groupe qui forme la paire', () => {
    let soutiens = 0
    for (let g = 1; g <= 12; g++) {
      let p = nouvellePartie((['guerrier', 'paladin', 'magicien', 'barbare'] as Classe[]).map((c) => nouvelleFiche(c, 3)), ['ogre', 'ogre'], g)
      for (const h of p.heros) Object.assign(h, { pv: 400, pvMax: 400, main: [] })
      for (const m of p.monstres) Object.assign(m, { pv: 900, pvMax: 900, intention: null })
      heros(p, 'magicien').pv = 100
      heros(p, 'guerrier').main = [{ uid: 'a', carte: 'breche' }]
      heros(p, 'paladin').main = [{ uid: 's', carte: 'secours-breche' }]
      for (let i = 0; i < 8 && p.phase === 'heros' && p.manche === 1; i++) p = agir(p, choisir(p) as Action)
      soutiens += journalSoutien(p).length
    }
    expect(soutiens).toBeGreaterThan(5)
  })

  describe('textes et rejeu', () => {
    it('noms et textes français et anglais, sans français dans l’anglais', () => {
      const FRANCAIS = /[àâäçéèêëîïôöùûüœ]|\b(le|la|les|une?|des|du|de|et|ou|sur|avec|dans|pour|qui|est|ne|pas|soigne|héros)\b/i
      const noms: Record<string, [string, string]> = { 'secours-breche': ['Secours dans la brèche', 'Aid in the Breach'], 'priere-breche': ['Prière dans la brèche', 'Prayer in the Breach'], 'ecran-braise': ['Écran de braise', 'Ember Screen'], 'souffle-apaisant': ['Souffle apaisant', 'Soothing Breath'] }
      for (const [id, [fr, en]] of Object.entries(noms)) {
        expect(nomCarte(CARTES[id], 'fr')).toBe(fr)
        expect(nomCarte(CARTES[id], 'en')).toBe(en)
        expect(nomCarte(CARTES[id], 'en')).not.toMatch(FRANCAIS)
        expect(texteCarte(CARTES[id], 'en')).not.toMatch(FRANCAIS)
        expect(texteCarte(CARTES[id], 'en')).toMatch(/draws a card/)
      }
    })
    it('le journal en anglais et les règles en bref', () => {
      const p = partie(['guerrier', 'paladin', 'magicien'])
      heros(p, 'magicien').pv = 100
      amorcer(p, 'faille', 'guerrier')
      const q = soutenir(p, 'paladin', 'secours-breche', 'magicien')
      expect(texteEvenement(journalSoutien(q)[0], q, 'en')).toMatch(/^Support combo! .* plays .*2 extra dice, and .* draws a card\.$/)
      for (const nom of ['Secours dans la brèche', 'Prière dans la brèche', 'Écran de braise', 'Souffle apaisant']) expect(vueRegles('fr')).toContain(nom)
      for (const nom of ['Aid in the Breach', 'Prayer in the Breach', 'Ember Screen', 'Soothing Breath']) expect(vueRegles('en')).toContain(nom)
    })
    it('rejeu, graine et sauvegarde donnent la même suite', () => {
      const suite = (p0: Partie) => {
        let p = p0
        for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p) as Action)
        return JSON.stringify([p.journal.map((e) => e.texte), p.phase, p.manche])
      }
      const neuve = () => nouvellePartie((['guerrier', 'paladin', 'rodeur', 'magicien'] as Classe[]).map((c) => nouvelleFiche(c, 6)), ['troll', 'ogre'], 7)
      expect(suite(neuve())).toBe(suite(neuve()))
      expect(suite(JSON.parse(JSON.stringify(neuve())) as Partie)).toBe(suite(neuve()))
    })
  })
})

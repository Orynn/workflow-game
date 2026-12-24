// Cartes combinées : une amorce d'un héros, une conclusion d'un autre.
import { describe, expect, it } from 'vitest'
import { CARTES, comboDe, paquetDe } from '../src/moteur/cartes'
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
    expect(nouvelles).toHaveLength(12)
    // Un groupe sans paire (ni guerrier avec barbare ou roublard, etc.) joue comme avant : aucune carte combinée dans la pioche.
    const combinees = (classes: Classe[]) => nouvellePartie(classes.map((c) => nouvelleFiche(c, 20)), ['ogre'], 1).heros.map((h) => [...h.main, ...h.pioche].filter((c) => nouvelles.includes(c.carte)).length)
    expect(combinees(['barbare', 'paladin', 'rodeur', 'moine', 'druide'])).toEqual([0, 0, 0, 0, 0])
  })
  it('une carte combinée n’est dans la pioche que si un autre héros a l’autre moitié du combo', () => {
    const combinees = (classes: Classe[], niveau = 3) => nouvellePartie(classes.map((c) => nouvelleFiche(c, niveau)), ['ogre'], 1).heros
      .map((h) => [...new Set([...h.main, ...h.pioche].map((c) => c.carte).filter((id) => comboDe(CARTES[id])))])
    // Le groupe de départ a une paire : la Brèche du guerrier et l'Estocade du roublard.
    expect(combinees(['guerrier', 'roublard', 'clerc', 'magicien'])).toEqual([['breche'], ['estocade'], [], []])
    expect(combinees(['guerrier', 'barbare', 'roublard'])).toEqual([['breche'], ['coup-breche'], ['estocade']])
    expect(combinees(['moine', 'roublard', 'clerc'])).toEqual([['paume-desequilibrante'], ['estocade'], []])
    expect(combinees(['moine', 'barbare'])).toEqual([[], []])
    expect(combinees(['barbare', 'paladin', 'rodeur'], 20)).toEqual([[], [], []])
    expect(combinees(['guerrier', 'barbare', 'clerc'])).toEqual([['breche'], ['coup-breche'], []])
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
      combos += p.journal.filter((e) => e.texte.startsWith('Combo !')).length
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
      combos += p.journal.filter((e) => e.texte.startsWith('Combo !')).length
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

// Ticket #229 : les monstres qui font venir d'autres monstres ou qui se nourrissent des héros tombés.
// Loathsome Limbs (troll), Create Specter (âme-en-peine), Animate Trees (tréant), Consume Life et Vanish (feu follet) se jouent ;
// Troll Spawn et Ephemeral quittent `simplifie` avec leur raison.
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
// @ts-ignore le script de conversion est du JavaScript
import { RAISONS_SANS_USAGE as RAISONS } from '../scripts/monstres-noms.mjs'
import { agir, choixDuMeneur, debout, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { GABARITS } from '../src/moteur/messages'
import { defDepuisProfil } from '../src/moteur/monstres-maison'
import { MONSTRES, MONSTRES_MAX, PROFILS } from '../src/moteur/monstres'
import type { Classe, Partie } from '../src/moteur/types'
import { particularites } from '../src/ui/combat'
import { texteEvenement } from '../src/ui/textes-journal'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

/** Des héros solides ; les jets des monstres sont à `jetMonstres`, ceux des héros à `jetHeros`. */
function partie(monstres: string[], classes: Classe[] = ['guerrier'], niveau = 9, jetHeros = 10, jetMonstres = 2): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, niveau)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 30, pv: 900, pvMax: 900, traits: [], resistances: [], inflexible: 0, etats: {}, reaction: true, action: true, bonus: true, mouvement: true })
  for (const m of p.monstres) m.intention = null
  p.journal = []
  p.destin = { heros: Array<number>(300).fill(jetHeros), monstres: Array<number>(300).fill(jetMonstres) }
  return p
}
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
const note = (srd: string) => MONSTRES.find((m) => m.srd === srd)?.simplifie ?? []
const vivants = (p: Partie) => p.monstres.filter(debout)
const epee = (p: Partie, cible = 'm0') => {
  p.heros[0].main = [{ uid: 'c1', carte: 'a-epee-longue' }]
  p.heros[0].action = true
  return agir(p, { type: 'carte', heros: p.heros[0].id, uid: 'c1', cible })
}
const finir = (p: Partie) => agir(p, { type: 'fin' })

describe('Loathsome Limbs (troll)', () => {
  it('le seuil et le nombre viennent du texte du SRD', () => {
    const srd = readFileSync(new URL('../src/donnees/srd-texte-en.json', import.meta.url), 'utf8')
    expect(srd).toContain('Loathsome Limbs (4/Day).** If the troll ends any turn Bloodied and took 15+ Slashing damage during that turn')
    expect(PROFILS.troll.membre).toEqual({ profil: 'troll-limb', seuil: 15, fois: 4 })
    expect(PROFILS['troll-limb'].id).toBe('troll-limb')
  })
  it('un gros coup tranchant sur un troll blessé détache un membre, qui agira à la manche suivante', () => {
    const p = partie(['troll'], ['guerrier'], 11, 20)
    p.monstres[0].pv = 60
    const q = epee(p)
    expect(vivants(q).length).toBe(2)
    const membre = q.monstres[1]
    expect(membre.profil).toBe('troll-limb')
    expect(membre.maitre).toBe('m0')
    expect(membre.arrivee).toBe(q.manche)
    expect(q.monstres[0].membres).toBe(1)
    expect(cles(q, 'journal.membre')).toBe(1)
    const e = q.journal.find((x) => x.cle === 'journal.membre')!
    expect(texteEvenement(e, q, 'fr')).toContain('Troll')
    expect(texteEvenement(e, q, 'fr')).toContain('Membre de troll')
  })
  it('sous le seuil, ou en bonne santé, aucun membre ne se détache', () => {
    const faible = partie(['troll'], ['guerrier'], 1, 10)
    faible.monstres[0].pv = 40
    expect(vivants(epee(faible))).toHaveLength(1)
    const sain = partie(['troll'], ['guerrier'], 11, 10)
    expect(vivants(epee(sain))).toHaveLength(1)
  })
  it('un coup contondant ne détache rien', () => {
    const p = partie(['troll'], ['guerrier'], 11, 20)
    p.monstres[0].pv = 60
    p.heros[0].main = [{ uid: 'c1', carte: 'a-maillet' }]
    expect(vivants(agir(p, { type: 'carte', heros: p.heros[0].id, uid: 'c1', cible: 'm0' }))).toHaveLength(1)
  })
  it('quatre membres au plus par combat ; un membre n’en perd pas d’autre', () => {
    const p = partie(['troll'], ['guerrier'], 11, 20)
    p.monstres[0].pv = 60
    p.monstres[0].membres = 4
    expect(vivants(epee(p))).toHaveLength(1)
    const membre = partie(['troll-limb'], ['guerrier'], 11, 20)
    membre.monstres[0].pv = 5
    expect(PROFILS['troll-limb'].membre).toBeUndefined()
    expect(membre.monstres).toHaveLength(1)
  })
  it('plus de place : le journal le dit et le membre ne vient pas', () => {
    const p = partie(['troll', ...Array<string>(MONSTRES_MAX - 1).fill('gobelin')], ['guerrier'], 11, 20)
    for (const m of p.monstres.slice(1)) m.pv = 5000
    p.monstres[0].pv = 60
    const q = epee(p)
    expect(q.monstres).toHaveLength(MONSTRES_MAX)
    expect(cles(q, 'journal.membre.plein')).toBe(1)
    expect(q.monstres[0].membres).toBeUndefined()
  })
  it('mode meneur : le membre vient tout seul, le meneur n’a aucun choix en plus', () => {
    expect(choixDuMeneur(partie(['troll']), partie(['troll']).monstres[0]).every((c) => c.attaque === 0)).toBe(true)
  })
})

describe('Create Specter (âme-en-peine)', () => {
  const mourant = (monstres = ['ame-en-peine']) => {
    const p = partie(monstres, ['guerrier', 'clerc'])
    Object.assign(p.heros[0], { pv: 0, echecs: 2, succes: 0 })
    // Le prochain tirage du destin est un 2 : un échec, le héros meurt.
    p.destin.heros = Array<number>(300).fill(2)
    return p
  }
  it('le texte du SRD : un cadavre humanoïde, 10 pieds, sept spectres au plus', () => {
    const srd = readFileSync(new URL('../src/donnees/srd-texte-en.json', import.meta.url), 'utf8')
    expect(srd).toContain('The wraith targets a Humanoid corpse within 10 feet of itself that has been dead for no longer than 1 minute')
    expect(srd).toContain('The wraith can have no more than seven specters under its control at a time.')
    expect(PROFILS['ame-en-peine'].leve).toEqual({ profil: 'specter', max: 7 })
  })
  it('un héros qui meurt près de l’âme-en-peine devient un spectre à son service', () => {
    const p = mourant()
    // Jouer jusqu'au début de la manche suivante : le héros tire sa carte du destin.
    const q = finir(p)
    expect(q.heros[0].mort).toBe(true)
    const spectre = q.monstres.find((m) => m.profil === 'specter')!
    expect(spectre.maitre).toBe('m0')
    expect(spectre.arrivee).toBe(q.manche)
    expect(cles(q, 'journal.specter')).toBe(1)
    expect(texteEvenement(q.journal.find((e) => e.cle === 'journal.specter')!, q, 'fr')).toContain('Âme-en-peine')
  })
  it('pas de spectre si l’âme-en-peine est tombée, ou sans elle', () => {
    const p = mourant()
    p.monstres[0].pv = 0
    expect(finir(p).monstres.some((m) => m.profil === 'specter')).toBe(false)
    expect(finir(mourant(['gobelin'])).monstres.some((m) => m.profil === 'specter')).toBe(false)
  })
  it('un héros qui ne meurt pas ne donne rien', () => {
    const p = mourant()
    p.heros[0].echecs = 0
    expect(finir(p).monstres.some((m) => m.profil === 'specter')).toBe(false)
  })
  it('sept spectres à la fois au plus, comptés par monstre', () => {
    const p = mourant()
    for (let i = 0; i < 7; i++) p.monstres.push({ ...p.monstres[0], id: `s${i}`, profil: 'specter', nom: 'Spectre', maitre: 'm0', pv: 22, pvMax: 22 })
    // Une place manque : huit monstres debout déjà (l'âme-en-peine et sept spectres).
    const q = finir(p)
    expect(q.monstres.filter((m) => m.profil === 'specter')).toHaveLength(7)
    // Le même nombre de spectres sous la tutelle d'un autre monstre ne bloque pas celle-ci : un autre maître les tient.
    const r = mourant()
    for (let i = 0; i < 3; i++) r.monstres.push({ ...r.monstres[0], id: `s${i}`, profil: 'specter', nom: 'Spectre', maitre: 'autre', pv: 22, pvMax: 22 })
    expect(finir(r).monstres.filter((m) => m.profil === 'specter')).toHaveLength(4)
  })
  it('plus de place : le journal le dit', () => {
    const p = mourant(['ame-en-peine', ...Array<string>(MONSTRES_MAX - 1).fill('gobelin')])
    const q = finir(p)
    expect(q.monstres.filter((m) => m.profil === 'specter')).toHaveLength(0)
    expect(cles(q, 'journal.specter.plein')).toBe(1)
  })
})

describe('Animate Trees (tréant)', () => {
  it('le texte du SRD : deux arbres au plus, du profil du tréant', () => {
    const srd = readFileSync(new URL('../src/donnees/srd-texte-en.json', import.meta.url), 'utf8')
    expect(srd).toContain('animates up to two trees it can see within 60 feet of itself. Each tree uses the **Treant** stat block')
    expect(PROFILS.treant.arbres).toEqual({ profil: 'treant', nombre: 2 })
  })
  it('le tréant anime deux arbres une seule fois ; les arbres n’ont pas cette capacité', () => {
    const p = partie(['treant'])
    const q = finir(p)
    const arbres = q.monstres.filter((m) => m.maitre === 'm0')
    expect(arbres).toHaveLength(2)
    expect(arbres.every((a) => a.profil === 'treant' && a.arrivee === q.manche - 1)).toBe(true)
    expect(q.monstres[0].arbresAnimes).toBe(true)
    expect(cles(q, 'journal.arbres')).toBe(1)
    const r = finir(q)
    expect(r.monstres.filter((m) => m.maitre)).toHaveLength(2)
    expect(cles(r, 'journal.arbres')).toBe(1)
  })
  it('quand le tréant tombe, ses arbres tombent avec lui (SRD)', () => {
    const q = finir(partie(['treant']))
    expect(q.monstres.filter((m) => m.maitre === 'm0' && debout(m))).toHaveLength(2)
    q.monstres[0].pv = 1
    q.destin.heros = Array<number>(300).fill(20)
    const r = epee(q)
    expect(r.monstres[0].pv).toBe(0)
    expect(r.monstres.filter(debout)).toHaveLength(0)
    expect(cles(r, 'journal.arbres.tombent')).toBe(1)
  })
  it('une boule de feu qui abat le tréant d’abord ne frappe pas ses arbres déjà tombés', () => {
    const q = finir(partie(['treant'], ['magicien']))
    q.monstres[0].pv = 1
    q.journal = []
    q.heros[0].main = [{ uid: 'c1', carte: 'boule-feu' }]
    q.heros[0].action = true
    const r = agir(q, { type: 'carte', heros: q.heros[0].id, uid: 'c1', cible: 'm0' })
    expect(r.monstres.filter(debout)).toHaveLength(0)
    const fin = r.journal.findIndex((e) => e.cle === 'journal.arbres.tombent')
    expect(fin).toBeGreaterThan(-1)
    expect(r.journal.slice(fin + 1).filter((e) => e.cible && e.cible !== 'm0' && e.genre !== 'fin')).toEqual([])
    expect(cles(r, 'journal.immunise')).toBe(0)
  })
  it('un arbre animé n’en anime pas d’autres', () => {
    const p = partie(['treant'])
    p.monstres[0].maitre = 'ailleurs'
    expect(finir(p).monstres).toHaveLength(1)
  })
  it('pas de place : rien ne vient, et l’action est gardée', () => {
    const p = partie(['treant', ...Array<string>(MONSTRES_MAX - 1).fill('gobelin')])
    const q = finir(p)
    expect(q.monstres).toHaveLength(MONSTRES_MAX)
    expect(q.monstres[0].arbresAnimes).toBeUndefined()
  })
  it('une seule place : un seul arbre', () => {
    const p = partie(['treant', ...Array<string>(MONSTRES_MAX - 2).fill('gobelin')])
    expect(finir(p).monstres.filter((m) => m.maitre === 'm0')).toHaveLength(1)
  })
  it('étourdi, il n’anime rien', () => {
    const p = partie(['treant'])
    p.monstres[0].etats.etourdi = { jusqua: null }
    expect(finir(p).monstres).toHaveLength(1)
  })
})

describe('Consume Life et Vanish (feu follet)', () => {
  const texte = readFileSync(new URL('../src/donnees/srd-texte-en.json', import.meta.url), 'utf8')
  const tombe = (jet: number) => {
    const p = partie(['will-o-wisp'], ['guerrier', 'clerc'], 9, 10, jet)
    p.monstres[0].pv = 10
    Object.assign(p.heros[0], { pv: 0, echecs: 0, succes: 0 })
    // Le héros tombé fait sa sauvegarde de Constitution avec ce dé (pas de carte du destin avant la manche suivante).
    p.destin.heros = Array<number>(300).fill(jet)
    return p
  }
  it('le texte du SRD : DD 10, 3d6 PV, invisible jusqu’à une attaque ou au vol de vie', () => {
    expect(texte).toContain('*Constitution Saving Throw:* DC 10, one living creature the wisp can see within 5 feet that has 0 Hit Points. *Failure:* The target dies, and the wisp regains 10 (3d6) Hit Points.')
    expect(texte).toContain('which ends early immediately after the wisp makes an attack roll or uses Consume Life')
    expect(PROFILS['will-o-wisp'].consomme).toEqual({ dd: 10, des: 3, faces: 6 })
    expect(PROFILS['will-o-wisp'].disparition).toBe(true)
  })
  it('sauvegarde ratée (1) : le héros meurt et le feu follet regagne des PV', () => {
    const q = finir(tombe(1))
    expect(q.heros[0].mort).toBe(true)
    expect(q.monstres[0].pv).toBeGreaterThan(10)
    expect(cles(q, 'journal.consomme')).toBe(1)
    const e = q.journal.find((x) => x.cle === 'journal.consomme')!
    expect(texteEvenement(e, q, 'fr')).toMatch(/Vol de vie.*Feu follet.*/)
    expect(texteEvenement(e, q, 'en')).toContain('Consume Life')
  })
  it('sauvegarde réussie (20) : le héros reste à 0 PV, vivant', () => {
    const q = finir(tombe(20))
    expect(q.heros[0].mort).toBeFalsy()
    expect(cles(q, 'journal.consomme')).toBe(0)
    expect(q.monstres[0].pv).toBeLessThanOrEqual(27)
    // Le journal nomme tout de même le feu follet, le héros et la capacité.
    const e = q.journal.find((x) => x.cle === 'journal.consomme.tente')!
    expect(texteEvenement(e, q, 'fr')).toMatch(/Vol de vie.*Feu follet.*/)
    expect(texteEvenement(e, q, 'en')).toContain('Consume Life')
  })
  it('aucun héros à 0 PV : pas de vol de vie', () => {
    const p = partie(['will-o-wisp'])
    expect(cles(finir(p), 'journal.consomme')).toBe(0)
  })
  it('un feu follet étourdi ne consomme rien', () => {
    const p = tombe(1)
    p.monstres[0].etats.etourdi = { jusqua: null }
    expect(finir(p).heros[0].mort).toBeFalsy()
  })
  it('les PV regagnés ne dépassent pas le maximum', () => {
    const p = tombe(1)
    p.monstres[0].pv = p.monstres[0].pvMax - 2
    expect(finir(p).monstres[0].pv).toBe(p.monstres[0].pvMax)
  })
  it('Vanish : un feu follet en bonne santé ne disparaît pas', () => {
    expect(cles(finir(partie(['will-o-wisp'])), 'journal.disparait')).toBe(0)
  })
  it('Vanish : invisible en fin de manche quand il est blessé, jusqu’à sa prochaine attaque', () => {
    const p = partie(['will-o-wisp'])
    p.monstres[0].pv = 12
    // Les monstres n'attaquent qu'avec une intention : sans elle il ne frappe pas et reste invisible.
    const q = finir(p)
    expect(q.monstres[0].etats.invisible).toBeTruthy()
    expect(q.monstres[0].concentre).toBe('disparition')
    expect(cles(q, 'journal.disparait')).toBe(1)
    // À la manche suivante il annonce son attaque, la porte, et redevient visible.
    const r = finir(q)
    expect(cles(r, 'journal.disparition.fin')).toBeGreaterThanOrEqual(1)
    // Action bonus de chaque manche : il disparaît de nouveau en fin de manche.
    expect(cles(r, 'journal.disparait')).toBe(2)
  })
  it('Vanish : une attaque, ou le vol de vie, met fin à l’invisibilité', () => {
    const p = tombe(1)
    p.monstres[0].etats.invisible = { jusqua: null, fragile: true, source: 'm0' }
    p.monstres[0].concentre = 'disparition'
    const q = finir(p)
    expect(q.monstres[0].etats.invisible).toBeFalsy()
    expect(q.monstres[0].concentre).toBeUndefined()
  })
  it('Vanish : un coup qui rompt la concentration rend le feu follet visible', () => {
    const p = partie(['will-o-wisp'])
    p.monstres[0].pv = 12
    const q = finir(p)
    expect(q.monstres[0].etats.invisible).toBeTruthy()
    // Concentration rompue : sauvegarde de Constitution ratée (1).
    q.destin.monstres = Array<number>(300).fill(1)
    const r = epee(q)
    expect(r.monstres[0].concentre).toBeUndefined()
    expect(r.monstres[0].etats.invisible).toBeFalsy()
  })
})

describe('retraits avec leur raison', () => {
  const doc = readFileSync(new URL('../docs/combat-cartes.md', import.meta.url), 'utf8')
  it.each(['Troll Spawn', 'Ephemeral'])('%s : une raison écrite, dans le script et dans la doc, et plus dans simplifie', (nom) => {
    expect((RAISONS as Record<string, string>)[nom]?.length, nom).toBeGreaterThan(40)
    expect(MONSTRES.filter((m) => m.simplifie?.includes(nom)).map((m) => m.id), nom).toEqual([])
    expect(doc, nom).toMatch(new RegExp(`- \\*\\*${nom}\\*\\*`))
  })
  it('les noms joués quittent simplifie', () => {
    for (const [srd, nom] of [['Troll', 'Loathsome Limbs'], ['Wraith', 'Create Specter'], ['Treant', 'Animate Trees'], ['Will-o\'-Wisp', 'Consume Life'], ['Will-o\'-Wisp', 'Vanish'], ['Will-o\'-Wisp', 'Ephemeral'], ['Troll Limb', 'Troll Spawn']]) expect(note(srd), `${srd} : ${nom}`).not.toContain(nom)
    expect(MONSTRES.filter((m) => m.simplifie?.some((x) => ['Loathsome Limbs', 'Create Specter', 'Animate Trees', 'Consume Life', 'Ephemeral', 'Vanish', 'Troll Spawn'].includes(x)))).toEqual([])
  })
  it('les autres capacités uniques restent notées, rien n’est perdu en silence', () => {
    expect(note('Hydra')).toEqual(expect.arrayContaining(['Multiple Heads']))
  })
})

describe('ce que le joueur voit', () => {
  const lignes = (id: string, l: 'fr' | 'en') => particularites(PROFILS[id], undefined, l).join(' | ')
  it('la fiche et l’infobulle disent chaque capacité, en français et en anglais, sans pieds', () => {
    expect(lignes('troll', 'fr')).toContain('Membres détachés')
    expect(lignes('troll', 'en')).toContain('Loathsome Limbs')
    expect(lignes('ame-en-peine', 'fr')).toContain('Création de spectre')
    expect(lignes('ame-en-peine', 'en')).toContain('Create Specter')
    expect(lignes('treant', 'fr')).toContain('Animation des arbres')
    expect(lignes('treant', 'en')).toContain('Animate Trees')
    expect(lignes('will-o-wisp', 'fr')).toMatch(/Vol de vie.*Disparition/)
    expect(lignes('will-o-wisp', 'en')).toMatch(/Consume Life.*Vanish/)
    for (const id of ['troll', 'ame-en-peine', 'treant', 'will-o-wisp']) for (const l of ['fr', 'en'] as const) expect(lignes(id, l), `${id} ${l}`).not.toMatch(/\b(pieds|feet|ft)\b/)
  })
  it('chaque message du journal existe dans le moteur', () => {
    for (const cle of ['journal.membre', 'journal.membre.plein', 'journal.specter', 'journal.specter.plein', 'journal.arbres', 'journal.consomme', 'journal.consomme.tente', 'journal.arbres.tombent', 'journal.disparait', 'journal.disparition.fin']) expect(GABARITS[cle], cle).toBeTruthy()
  })
})

describe('compatibilité', () => {
  it('un combat enregistré sans ces champs se joue comme avant', () => {
    const p = partie(['troll', 'ame-en-peine', 'treant', 'will-o-wisp'], ['guerrier', 'clerc'])
    for (const m of p.monstres) for (const k of ['maitre', 'membres', 'tranchant', 'arbresAnimes'] as const) expect(m[k]).toBeUndefined()
    let q = p
    for (let i = 0; i < 3 && q.phase === 'heros'; i++) q = finir(q)
    expect(q.monstres.length).toBeGreaterThanOrEqual(4)
  })
  it('un monstre copié dans l’éditeur garde ses autres capacités et signale celles laissées de côté', () => {
    for (const [id, laisse] of [['troll', 'invocation'], ['ame-en-peine', 'invocation'], ['treant', 'invocation'], ['will-o-wisp', 'trait']]) {
      const r = defDepuisProfil(PROFILS[id], [], { nom: 'x', description: '', attaques: [], suffixe: '' })
      expect(r?.laisse, id).toContain(laisse)
      expect(r?.def.attaques.length, id).toBeGreaterThan(0)
    }
    // Le troll garde sa régénération.
    expect(defDepuisProfil(PROFILS.troll, [], { nom: 'x', description: '', attaques: [], suffixe: '' })?.laisse).toContain('trait')
  })
  it('un monstre maison n’a aucune de ces capacités et ne les joue pas', () => {
    const r = defDepuisProfil(PROFILS.troll, [], { nom: 'x', description: '', attaques: [], suffixe: '' })!
    expect(Object.keys(r.def)).not.toEqual(expect.arrayContaining(['membre']))
  })
})

describe('combats automatiques : chaque capacité se déclenche pour de vrai', () => {
  const joue = (monstres: string[], classes: Classe[], niveau: number, graine: number) => {
    let p = nouvellePartie(classes.map((c) => nouvelleFiche(c, niveau)), monstres, graine)
    for (let i = 0; i < 600 && p.phase !== 'victoire' && p.phase !== 'defaite'; i++) p = agir(p, choisir(p))
    return p
  }
  const sur = (monstres: string[], classes: Classe[], niveau: number, essais: number, cle: string) => {
    for (let graine = 1; graine <= essais; graine++) if (joue(monstres, classes, niveau, graine).journal.some((e) => e.cle === cle)) return true
    return false
  }
  it('un troll perd un membre', () => {
    expect(sur(['troll'], ['guerrier', 'barbare', 'paladin'], 8, 40, 'journal.membre')).toBe(true)
  })
  it('un tréant anime ses arbres', () => {
    expect(sur(['treant'], ['guerrier', 'clerc', 'magicien'], 9, 5, 'journal.arbres')).toBe(true)
  })
  it('un feu follet disparaît', () => {
    expect(sur(['will-o-wisp'], ['guerrier', 'clerc', 'magicien'], 3, 5, 'journal.disparait')).toBe(true)
  })
  it('un feu follet boit la vie d’un héros tombé', () => {
    expect(sur(['will-o-wisp', 'will-o-wisp', 'ogre'], ['magicien', 'roublard', 'clerc'], 1, 80, 'journal.consomme')).toBe(true)
  })
  it('une âme-en-peine lève un spectre', () => {
    expect(sur(['ame-en-peine', 'ame-en-peine'], ['magicien', 'roublard', 'clerc'], 3, 80, 'journal.specter')).toBe(true)
  })
})

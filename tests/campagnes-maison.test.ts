// Ticket #191 : les campagnes maison. Une campagne de huit lieux écrite par le joueur, jouée comme les histoires du jeu.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { choisirChemin, cheminsDe, combatDe, commencer, lireCampagne, monterNiveau, nouvelleCampagne, passer, REGLES, type Campagne } from '../src/moteur/campagne'
import { jouerCampagne } from '../src/moteur/campagne-auto'
import {
  BORNES, campagneVide, COMBATS_PAR_LIEU, estTroupe, lireCampagnesMaison, monstresDe, niveauxDe, nouvelIdentifiant, validerCampagne, versRecit, type CampagneMaison, type Combat,
} from '../src/moteur/campagnes-maison'
import { nouvelleFiche } from '../src/moteur/fiches'
import { composer, PROFILS, RENCONTRES } from '../src/moteur/monstres'
import { attaqueVide, enregistrerMonstresMaison, monstreVide, type DefMonstre } from '../src/moteur/monstres-maison'
import { groupeAdmis } from '../src/moteur/recits'
import type { Classe } from '../src/moteur/types'
import { carteCampagne } from '../src/ui/campagne-carte'
import { vueCampagne } from '../src/ui/campagne'
import { defDeSaisie, vueCampagnesMaison, vueEditeurCampagne } from '../src/ui/campagnes-maison'
import { entrees, vueEcran } from '../src/ui/menu'
import { charger, sauver, type Reglages } from '../src/ui/stockage'
import { CLES, dictionnaire } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})
afterEach(() => enregistrerMonstresMaison([]))

const DEPART: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']
const groupe = (niveau: number) => DEPART.map((c) => nouvelleFiche(c, niveau))
const connu = (id: string) => Object.hasOwn(PROFILS, id)
const dragon = (): DefMonstre => ({ ...monstreVide('maison-1'), nom: 'Dragon de la Brume', type: 'dragon', ca: 15, pv: 90, fp: '5', attaques: [{ ...attaqueVide(), nom: 'Griffe', bonus: 8, degats: 20 }] })

/** Une campagne prête à jouer : deux troupes du jeu partout, un boss facile, niveaux 3 à 8. */
function valide(plus: Partial<CampagneMaison> = {}): CampagneMaison {
  return {
    ...campagneVide('maison-1'), nom: 'Les cendres de Brumevent', accroche: 'Une ville sous la cendre.', ouverture: 'La brume tombe.', victoire: 'Le feu s’éteint.', defaite: 'La brume reste.',
    niveaux: [3, 8],
    lieux: Array.from({ length: 8 }, (_, i) => ({ nom: `Lieu écrit ${i + 1}`, scene: `Scène ${i + 1}` })),
    combats: COMBATS_PAR_LIEU.map((n, i) => Array.from({ length: n }, (_, j): Combat => ({ troupe: ['embuscade', 'crypte', 'pont', 'dragon'][(i + j) % 4] }))),
    boss: { monstre: 'gobelin' }, ...plus,
  }
}
const champs = (def: CampagneMaison, cles = connu) => validerCampagne(def, cles).map((e) => e.champ)
const texte = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), ...plus })

describe('2 et 7. validation', () => {
  it('une campagne complète est valide ; tous les textes sont facultatifs', () => {
    expect(champs(valide())).toEqual([])
    expect(champs(valide({ accroche: '', ouverture: '', victoire: '', defaite: '', lieux: campagneVide('x').lieux }))).toEqual([])
  })
  it('le nom est obligatoire, le boss et chaque combat aussi', () => {
    expect(champs(valide({ nom: '   ' }))).toEqual(['nom'])
    expect(champs(valide({ boss: { monstre: '' } }))).toEqual(['boss'])
    expect(champs(campagneVide('maison-1'))).toEqual(['nom', 'combat-1-0', 'combat-1-1', 'combat-2-0', 'combat-2-1', 'combat-3-0', 'combat-4-0', 'combat-4-1', 'combat-5-0', 'combat-6-0', 'combat-6-1', 'combat-7-0', 'boss'])
  })
  it('chaque erreur dit son champ et sa clé', () => {
    const v = valide()
    v.combats[2][0] = { troupe: '' }
    expect(validerCampagne(v, connu)).toEqual([{ champ: 'combat-3-0', cle: 'campagneMaison.err.combat.vide' }])
    v.combats[2][0] = { troupe: 'inconnue' }
    expect(validerCampagne(v, connu)).toEqual([{ champ: 'combat-3-0', cle: 'campagneMaison.err.combat.inconnu' }])
    expect(validerCampagne(valide({ boss: { monstre: 'nexistepas' } }), connu)).toEqual([{ champ: 'boss', cle: 'campagneMaison.err.boss.inconnu' }])
    const maison = valide()
    maison.combats[0][0] = { nom: 'Mon embuscade', monstres: ['maison-9'] }
    expect(validerCampagne(maison, connu).map((e) => e.cle)).toEqual(['campagneMaison.err.combat.inconnu'])
  })
  it('les limites : nom 60, accroche 160, scène 260, ouverture et fins 600', () => {
    const e = (def: CampagneMaison) => validerCampagne(def, connu).map((x) => `${x.champ}:${x.max}`)
    expect(e(valide({ nom: 'n'.repeat(60), accroche: 'a'.repeat(160), ouverture: 'o'.repeat(600), victoire: 'v'.repeat(600), defaite: 'd'.repeat(600) }))).toEqual([])
    expect(e(valide({ nom: 'n'.repeat(61) }))).toEqual(['nom:60'])
    expect(e(valide({ accroche: 'a'.repeat(161) }))).toEqual(['accroche:160'])
    expect(e(valide({ ouverture: 'o'.repeat(601), victoire: 'v'.repeat(601), defaite: 'd'.repeat(601) }))).toEqual(['ouverture:600', 'victoire:600', 'defaite:600'])
    const v = valide()
    v.lieux[4].scene = 's'.repeat(261)
    expect(e(v)).toEqual(['lieu-5-scene:260'])
  })
  it('les niveaux : de 1 à 20, « de » au plus égal à « à », entiers', () => {
    for (const bon of [[1, 1], [1, 20], [20, 20], [3, 8]] as [number, number][]) expect(champs(valide({ niveaux: bon }))).toEqual([])
    for (const mauvais of [[0, 5], [5, 21], [8, 3], [NaN, 4], [2.5, 4]] as [number, number][]) expect(champs(valide({ niveaux: mauvais }))).toEqual(['niveaux'])
  })
  it('au plus 10 campagnes', () => {
    const dix = Array.from({ length: 10 }, (_, i) => valide({ id: `maison-${i + 1}` }))
    expect(champs(valide({ id: 'maison-11' }), connu)).toEqual([])
    expect(validerCampagne(valide({ id: 'maison-11' }), connu, dix)).toEqual([{ champ: 'plein', cle: 'campagneMaison.err.plein', max: 10 }])
    expect(BORNES.total).toBe(10)
  })
})

describe('6. niveaux du groupe', () => {
  it('B à H par paliers égaux arrondis ; B = H : le groupe ne monte pas', () => {
    expect(niveauxDe({ niveaux: [3, 8] })).toEqual([3, 5, 6, 8])
    expect(niveauxDe({ niveaux: [1, 20] })).toEqual([1, 7, 14, 20])
    expect(niveauxDe({ niveaux: [4, 4] })).toEqual([4, 4, 4, 4])
    expect(niveauxDe({ niveaux: [1, 2] })).toEqual([1, 1, 2, 2])
  })
  it('le groupe monte après les étapes 2, 4 et 6 jusqu’à H', () => {
    let c = commencer(nouvelleCampagne(groupe(3), 5, 'maison-1', false, valide()))
    const niveaux: number[] = []
    for (const etape of REGLES.niveauApres) {
      c = monterNiveau({ ...c, etape })
      niveaux.push(c.heros[0].niveau)
    }
    expect(niveaux).toEqual([5, 6, 8])
  })
  it('B = H : aucune montée, et un groupe plus haut que B ne descend pas', () => {
    const c = nouvelleCampagne(groupe(4), 5, 'maison-1', false, valide({ niveaux: [4, 4] }))
    expect(monterNiveau({ ...c, etape: 2 }).montees).toEqual([])
    expect(monterNiveau({ ...c, etape: 6 }).heros.map((f) => f.niveau)).toEqual([4, 4, 4, 4])
  })
  it('la plage décide qui peut partir', () => {
    const recit = versRecit(valide())
    expect(groupeAdmis(recit, groupe(3))).toBe(true)
    expect(groupeAdmis(recit, groupe(8))).toBe(true)
    expect(groupeAdmis(recit, groupe(2))).toBe(false)
    expect(groupeAdmis(recit, groupe(9))).toBe(false)
    expect(() => nouvelleCampagne(groupe(2), 1, 'maison-1', false, valide())).toThrow()
  })
})

describe('lecture prudente', () => {
  it('relit une campagne valide telle quelle, et tolère le reste', () => {
    expect(lireCampagnesMaison([valide()], connu)).toEqual([valide()])
    expect(lireCampagnesMaison(undefined, connu)).toEqual([])
    expect(lireCampagnesMaison('abîmé', connu)).toEqual([])
    expect(lireCampagnesMaison([null, 3, 'x', [], {}], connu).map((c) => c.id)).toEqual(['maison-1'])
  })
  it('une campagne abîmée garde huit lieux et tous ses combats, à choisir', () => {
    const [c] = lireCampagnesMaison([{ id: 'maison-4', nom: 7, lieux: 'x', combats: [[null]], niveaux: [9, 2], boss: 'x' }], connu)
    expect(c.id).toBe('maison-4')
    expect(c.nom).toBe('')
    expect(c.lieux).toHaveLength(8)
    expect(c.combats.map((x) => x.length)).toEqual([...COMBATS_PAR_LIEU])
    expect(c.niveaux).toEqual([9, 9])
    expect(validerCampagne(c, connu).length).toBeGreaterThan(0)
  })
  it('un monstre ou une troupe inconnus redeviennent « à choisir » ; le reste est gardé', () => {
    const v = valide({ boss: { monstre: 'maison-3', renforts: 'inconnue' } })
    v.combats[0][0] = { nom: 'Mon embuscade', monstres: ['gobelin', 'maison-3'] }
    v.combats[0][1] = { nom: 'Vide', monstres: ['maison-3'] }
    v.combats[1][0] = { troupe: 'disparue' }
    const [c] = lireCampagnesMaison([v], connu)
    expect(c.combats[0][0]).toEqual({ nom: 'Mon embuscade', monstres: ['gobelin'] })
    expect(c.combats[0][1]).toEqual({ troupe: '' })
    expect(c.combats[1][0]).toEqual({ troupe: '' })
    expect(c.boss).toEqual({ monstre: '' })
    expect(c.combats[2][0]).toEqual(valide().combats[2][0])
  })
  it('les textes sont rognés, les niveaux ramenés dans 1 à 20, au plus 10 campagnes et des identifiants uniques', () => {
    const [c] = lireCampagnesMaison([{ ...valide(), nom: 'n'.repeat(90), niveaux: [0, 99], accroche: 'a'.repeat(400) }], connu)
    expect(c.nom).toHaveLength(60)
    expect(c.accroche).toHaveLength(160)
    expect(c.niveaux).toEqual([1, 20])
    const douze = lireCampagnesMaison(Array.from({ length: 12 }, () => valide()), connu)
    expect(douze).toHaveLength(10)
    expect(new Set(douze.map((x) => x.id)).size).toBe(10)
    expect(nouvelIdentifiant(douze)).toBe('maison-11')
  })
  it('« Une sauvegarde d’avant le ticket » s’ouvre sans changement : aucune campagne maison', () => {
    contenu = JSON.stringify({ rapide: true, langue: 'en' })
    const r = charger()
    expect(r.campagnesMaison).toEqual([])
    expect(r.langue).toBe('en')
  })
  it('la sauvegarde garde les campagnes, relues après les monstres maison', () => {
    const v = valide({ boss: { monstre: 'maison-1' } })
    contenu = JSON.stringify({ monstresMaison: [dragon()], campagnesMaison: [v] })
    expect(charger().campagnesMaison).toEqual([v])
    contenu = JSON.stringify({ campagnesMaison: [v] })
    expect(charger().campagnesMaison[0].boss.monstre).toBe('')
    sauver(reglages({ campagnesMaison: [valide()] }))
    expect(charger().campagnesMaison).toEqual([valide()])
  })
})

describe('3, 4 et 5. combats et boss', () => {
  const niveaux = [3, 3, 3, 3]
  const recit = () => versRecit(valide())
  it('deux chemins aux lieux 1, 2, 4 et 6 ; un combat et une étape sans combat aux lieux 3, 5 et 7 ; le boss au lieu 8', () => {
    for (const etape of [1, 2, 4, 6]) expect(cheminsDe(9, etape, niveaux, [], 'combat', false, recit()).map((x) => x.genre)).toEqual(['combat', 'combat'])
    for (const etape of [3, 5, 7]) expect(cheminsDe(9, etape, niveaux, [], 'marchand', false, recit()).map((x) => x.genre)).toEqual(['combat', 'marchand'])
    const [boss, ...autres] = cheminsDe(9, 8, niveaux, [], 'combat', false, recit())
    expect(autres).toEqual([])
    expect(boss.boss).toBe(true)
  })
  it('une troupe du jeu est composée selon le niveau : « modérée » puis « élevée »', () => {
    const c = cheminsDe(9, 1, [3, 3, 3, 3], [], 'combat', false, recit())
    const r = RENCONTRES.find((x) => x.id === 'embuscade')!
    expect(c.map((x) => x.rencontre)).toEqual(['embuscade', 'crypte'])
    expect(c.map((x) => x.difficulte)).toEqual(['modérée', 'élevée'])
    expect(c[0].monstres).toEqual(composer(r, [3, 3, 3, 3], 'modérée'))
    expect(cheminsDe(9, 1, [9, 9, 9, 9], [], 'combat', false, recit())[0].monstres).toEqual(composer(r, [9, 9, 9, 9], 'modérée'))
    // Tirage sans hasard : même graine ou autre, mêmes combats.
    expect(cheminsDe(1, 1, niveaux, [], 'combat', false, recit())).toEqual(c)
  })
  it('la même troupe choisie dans deux lieux se joue dans les deux', () => {
    const v = valide()
    v.combats[0][0] = { troupe: 'pont' }
    v.combats[1][0] = { troupe: 'pont' }
    const r = versRecit(v)
    expect(cheminsDe(1, 1, niveaux, [], 'combat', false, r)[0].rencontre).toBe('pont')
    expect(cheminsDe(1, 2, niveaux, ['pont'], 'combat', false, r)[0].rencontre).toBe('pont')
  })
  it('la même troupe deux fois dans le même lieu : les deux chemins existent, composés pour deux difficultés', () => {
    const v = valide()
    v.combats[0] = [{ troupe: 'pont' }, { troupe: 'pont' }]
    const c = cheminsDe(1, 1, niveaux, [], 'combat', false, versRecit(v))
    expect(c.map((x) => x.rencontre)).toEqual(['pont', 'pont'])
    expect(c.map((x) => x.difficulte)).toEqual(['modérée', 'élevée'])
  })
  it('une rencontre maison garde ses monstres et son terrain, tels quels, à tout niveau', () => {
    const v = valide()
    v.combats[0][0] = { nom: 'Mon embuscade', monstres: ['gobelin', 'gobelin', 'loup'], terrain: { monstres: { arriere: 'tonneaux' } } }
    const c = nouvelleCampagne(groupe(3), 4, 'maison-1', false, v)
    expect(c.chemins[0].monstres).toEqual(['gobelin', 'gobelin', 'loup'])
    expect(c.chemins[0].rencontre).toBe('maison:1:0')
    expect(combatDe({ ...choisirChemin(commencer(c), 0) }).terrain).toEqual({ monstres: { arriere: 'tonneaux' } })
    expect(combatDe(choisirChemin(commencer(c), 0)).monstres).toEqual(['gobelin', 'gobelin', 'loup'])
    // Le second chemin est une troupe du jeu : pas de terrain.
    expect(combatDe(choisirChemin(commencer(c), 1)).terrain).toEqual({})
    expect(cheminsDe(4, 1, [20, 20], [], 'combat', false, versRecit(v))[0].monstres).toEqual(['gobelin', 'gobelin', 'loup'])
  })
  it('le boss est seul sans renforts ; avec une troupe du jeu, ses renforts viennent d’elle', () => {
    const seul = cheminsDe(1, 8, [8, 8, 8, 8], [], 'combat', false, versRecit(valide({ boss: { monstre: 'jeune-dragon-blanc' } })))[0]
    expect(seul.monstres).toEqual(['jeune-dragon-blanc'])
    const avec = cheminsDe(1, 8, [8, 8, 8, 8], [], 'combat', false, versRecit(valide({ boss: { monstre: 'jeune-dragon-blanc', renforts: 'embuscade' } })))[0]
    expect(avec.monstres[0]).toBe('jeune-dragon-blanc')
    expect(avec.monstres.length).toBeGreaterThan(1)
    const permis = RENCONTRES.find((r) => r.id === 'embuscade')!.paliers.flatMap((p) => p.renforts)
    for (const m of avec.monstres.slice(1)) expect(permis).toContain(m)
    expect(avec.rencontre).toBe('maison:boss')
  })
  it('un monstre maison peut être le boss', () => {
    enregistrerMonstresMaison([dragon()])
    const c = cheminsDe(1, 8, [8, 8, 8, 8], [], 'combat', false, versRecit(valide({ boss: { monstre: 'maison-1' } })))[0]
    expect(c.monstres).toEqual(['maison-1'])
    expect(c.boss).toBe(true)
    expect(monstresDe(valide({ boss: { monstre: 'maison-1' } }))).toEqual(['maison-1'])
  })
})

describe('8. la campagne se joue jusqu’au bout', () => {
  it('victoire : huit lieux, ouverture, fin de victoire, bilan, niveaux prévus', () => {
    const def = valide({ niveaux: [8, 8], boss: { monstre: 'gobelin' } })
    const depart = nouvelleCampagne(groupe(8), 3, 'maison-1', false, def)
    expect(depart.moment).toBe('ouverture')
    expect(depart.id).toBe('maison-1')
    const fin = jouerCampagne(depart, { chemin: 0 })
    expect(fin.issue).toBe('victoire')
    expect(fin.etape).toBe(8)
    expect(fin.bilan.combats + fin.bilan.sansCombat).toBe(8)
    const html = vueCampagne(reglages({ campagne: fin }))
    expect(html).toContain('Le feu s’éteint.')
    expect(html).toContain('Les cendres de Brumevent')
  })
  it('les niveaux prévus (3, 5, 6, 8) sont atteints pendant la partie jouée', () => {
    const fin = jouerCampagne(nouvelleCampagne(groupe(3), 11, 'maison-1', false, valide({ boss: { monstre: 'gobelin' } })), { chemin: 0 })
    expect(fin.heros.every((f) => f.niveau >= 3 && f.niveau <= 8)).toBe(true)
    // Le niveau du groupe suit la dernière montée franchie : 5 après l'étape 2, 6 après la 4, 8 après la 6.
    const prevu = fin.etape > 6 ? 8 : fin.etape > 4 ? 6 : fin.etape > 2 ? 5 : 3
    expect(fin.heros.every((f) => f.niveau === prevu)).toBe(true)
  })
  it('défaite : la fin de défaite et le lieu', () => {
    const def = valide({ niveaux: [1, 1], boss: { monstre: 'dragon-rouge-ancien' }, defaite: 'La brume reste.' })
    const fin = jouerCampagne(nouvelleCampagne(groupe(1), 3, 'maison-1', false, def), { chemin: 0 })
    expect(fin.issue).toBe('defaite')
    const html = vueCampagne(reglages({ campagne: fin }))
    expect(html).toContain('La brume reste.')
    expect(html).toContain(fin.etape < 8 ? `Lieu écrit ${fin.etape}` : 'Lieu écrit 8')
  })
  it('chaque lieu montre son nom et sa scène, et le boss prend le nom de son monstre', () => {
    let c = commencer(nouvelleCampagne(groupe(3), 3, 'maison-1', false, valide()))
    expect(vueCampagne(reglages({ campagne: c }))).toContain('Scène 1')
    expect(vueCampagne(reglages({ campagne: c }))).toContain('Lieu écrit 1')
    c = { ...c, etape: 8, chemins: cheminsDe(1, 8, [8, 8, 8, 8], [], 'combat', false, versRecit(c.maison!)) }
    const html = vueCampagne(reglages({ campagne: c }))
    expect(html).toContain('Scène 8')
    expect(html).toContain('Gobelin')
  })
})

describe('9 et 10. une copie dans la partie', () => {
  it('modifier ou supprimer la définition ne change pas la partie en cours', () => {
    const def = valide()
    const c = commencer(nouvelleCampagne(groupe(3), 3, 'maison-1', false, def))
    def.nom = 'Autre nom'
    def.combats[0][0] = { troupe: 'pont' }
    expect(c.maison!.nom).toBe('Les cendres de Brumevent')
    expect(c.chemins[0].rencontre).toBe('embuscade')
    const apres = passer(c)
    expect(apres.maison).toBe(c.maison)
    const r = reglages({ campagne: c, campagnesMaison: [] })
    expect(vueCampagne(r)).toContain('Les cendres de Brumevent')
  })
  it('relue après un rechargement, avec sa copie', () => {
    const c = enCours()
    expect(c.moment).toBe('combat')
    const lue = lireCampagne(JSON.parse(JSON.stringify(c)))
    expect(lue).toEqual(c)
    expect(lue!.maison!.id).toBe('maison-1')
    sauver(reglages({ campagne: c }))
    expect(charger().campagne).toEqual(c)
  })
  it('une campagne dont la copie est abîmée, ou d’un autre identifiant, est écartée', () => {
    const c = JSON.parse(JSON.stringify(commencer(nouvelleCampagne(groupe(3), 3, 'maison-1', false, valide()))))
    expect(lireCampagne({ ...c, maison: undefined })).toBeNull()
    expect(lireCampagne({ ...c, maison: { ...c.maison, id: 'maison-2' } })).toBeNull()
    expect(lireCampagne({ ...c, maison: { ...c.maison, boss: { monstre: '' } } })).toBeNull()
    expect(lireCampagne({ ...c, id: 'maison-7' })).toBeNull()
  })
  it('un monstre maison nommé par la partie reste dans la partie ; il est protégé tant qu’elle dure', () => {
    enregistrerMonstresMaison([dragon()])
    const def = valide({ boss: { monstre: 'maison-1' } })
    const c = commencer(nouvelleCampagne(groupe(3), 3, 'maison-1', false, def))
    expect(monstresDe(c.maison!)).toEqual(['maison-1'])
    expect(lireCampagne(JSON.parse(JSON.stringify(c)))).toEqual(c)
  })
  it('la définition dont un monstre a disparu ne s’enregistre pas et ne part pas : le champ est marqué', () => {
    enregistrerMonstresMaison([dragon()])
    const def = valide({ boss: { monstre: 'maison-1' } })
    def.combats[0][0] = { nom: 'Mon embuscade', monstres: ['maison-1'] }
    expect(champs(def)).toEqual([])
    enregistrerMonstresMaison([])
    expect(champs(def)).toEqual(['combat-1-0', 'boss'])
    const r = reglages({ campagnesMaison: [def], fiches: groupe(3), groupe: groupe(3).map((f) => f.id) })
    expect(carteCampagne(r, groupe(3), true)).toContain('disabled')
    expect(carteCampagne(r, groupe(3), true)).toContain('pas prête')
  })
  it('une campagne abandonnée : rien ne reste de la partie, la définition est intacte', () => {
    const def = valide()
    const r = reglages({ campagnesMaison: [def], campagne: commencer(nouvelleCampagne(groupe(3), 3, 'maison-1', false, def)) })
    const sans = { ...r, campagne: null }
    expect(sans.campagnesMaison).toEqual([def])
  })
  it('le meneur et les étapes sans combat marchent comme ailleurs', () => {
    const c = commencer(nouvelleCampagne(groupe(3), 3, 'maison-1', true, valide()))
    expect(c.meneur).toBe(true)
    expect(combatDe(choisirChemin(c, 0)).meneur).toBe(true)
  })
})

/** Une campagne en cours, au moment du combat du lieu 1. */
const enCours = (): Campagne => choisirChemin(commencer(nouvelleCampagne(groupe(3), 3, 'maison-1', false, valide())), 1)

describe('8 et 11. l’écran « Campagne »', () => {
  const prete = (plus: Partial<Reglages> = {}) => reglages({ campagnesMaison: [valide()], fiches: groupe(3), groupe: groupe(3).map((f) => f.id), ...plus })
  it('sept cartes à choisir : les six histoires, puis la campagne maison, puis la libre', () => {
    const html = carteCampagne(prete(), groupe(3), true)
    const ordre = [...html.matchAll(/data-recit="([^"]+)"/g)].map((m) => m[1])
    expect(ordre).toEqual(['mare', 'givre', 'nuit', 'tombeau', 'gouffre', 'forge', 'maison-1', 'libre'])
    expect(html).toContain('Les cendres de Brumevent')
    expect(html).toContain('Niveaux 3 à 8')
    expect(html).toContain('Une ville sous la cendre.')
    expect(html).toContain('Boss : Gobelin')
    expect(html).toContain('data-id="maison-1"')
  })
  it('un groupe hors plage : le refus est dit, « Partir » est éteint', () => {
    const html = carteCampagne(prete(), groupe(2), true)
    const carte = html.split('data-recit="maison-1"')[1].split('data-recit="libre"')[0]
    expect(carte).toContain('Il faut des héros de niveau 3 à 8.')
    expect(carte).toContain('disabled')
    const bon = carteCampagne(prete(), groupe(5), true).split('data-recit="maison-1"')[1].split('data-recit="libre"')[0]
    expect(bon).not.toContain('disabled')
    expect(bon).not.toContain('refus')
  })
  it('une accroche vide n’écrit aucun paragraphe', () => {
    const r = prete({ campagnesMaison: [valide({ accroche: '' })] })
    const carte = carteCampagne(r, groupe(3), true).split('data-recit="maison-1"')[1].split('data-recit="libre"')[0]
    expect(carte).not.toMatch(/<p><\/p>/)
    expect(carte.match(/<p[ >]/g)).toHaveLength(1)
  })
  it('les histoires du jeu et la campagne libre ne changent pas', () => {
    const sans = carteCampagne(prete({ campagnesMaison: [] }), groupe(3), true)
    expect(sans).not.toContain('maison-')
    expect(sans.match(/data-recit=/g)).toHaveLength(7)
    const avant = commencer(nouvelleCampagne(groupe(3), 1, 'givre'))
    expect(vueCampagne(reglages({ campagne: avant }))).toContain(dictionnaire('fr')['recit.givre.scene.1'])
  })
  it('anglais : mêmes cartes, textes du jeu traduits, textes du joueur dans sa langue', () => {
    const html = carteCampagne(prete({ langue: 'en' }), groupe(3), true)
    expect(html).toContain('Les cendres de Brumevent')
    expect(html).toContain('Levels 3 to 8')
    expect(html).toContain('Set out for')
    expect(html).not.toContain('Niveaux 3 à 8')
  })
})

describe('7 et 12. textes vides et textes du joueur', () => {
  const lancer = (def: CampagneMaison, etape = 1) => {
    const c = nouvelleCampagne(groupe(3), 3, 'maison-1', false, def)
    return { ...commencer(c), etape, chemins: cheminsDe(3, etape, [3, 3, 3, 3], [], etape === 3 ? 'marchand' : 'combat', false, versRecit(def)) } as Campagne
  }
  it('une scène vide : le lieu n’affiche aucune scène, sans trou', () => {
    const def = valide()
    def.lieux[4].scene = ''
    const html = vueCampagne(reglages({ campagne: lancer(def, 5) }))
    expect(html).not.toContain('scene-lieu')
    expect(html).not.toContain('data-scene')
    expect(html).not.toMatch(/<p[^>]*class="recit"[^>]*>\s*<\/p>/)
    expect(vueCampagne(reglages({ campagne: lancer(valide(), 5) }))).toContain('data-scene="5"')
  })
  it('une ouverture vide : la campagne commence au premier lieu, sans titre ni paragraphe', () => {
    const c = nouvelleCampagne(groupe(3), 3, 'maison-1', false, valide({ ouverture: '' }))
    expect(c.moment).toBe('chemin')
    const avec = nouvelleCampagne(groupe(3), 3, 'maison-1', false, valide())
    expect(avec.moment).toBe('ouverture')
    expect(vueCampagne(reglages({ campagne: avec }))).toContain('La brume tombe.')
    expect(vueCampagne(reglages({ campagne: avec }))).toContain('Lieu écrit 1')
  })
  it('une fin vide n’écrit aucun paragraphe', () => {
    const fin = { ...commencer(nouvelleCampagne(groupe(3), 3, 'maison-1', false, valide({ victoire: '' }))), moment: 'fin' as const, issue: 'victoire' as const, etape: 8 }
    const html = vueCampagne(reglages({ campagne: fin }))
    expect(html).not.toContain('class="recit"')
    expect(html).toContain('Bilan')
  })
  it('un lieu sans nom s’appelle « Lieu n » (« Place n » en anglais)', () => {
    const def = valide()
    def.lieux[2].nom = ''
    const c = lancer(def, 3)
    expect(vueCampagne(reglages({ campagne: c }))).toContain('Lieu 3')
    expect(vueCampagne(reglages({ campagne: c, langue: 'en' }))).toContain('Place 3')
  })
  it('les textes avec < & et guillemets sont échappés partout', () => {
    const vil = '<img src=x onerror=alert(1)> & "ça" \'là\''
    const def = valide({ nom: vil, accroche: vil, ouverture: vil, victoire: vil, defaite: vil })
    def.lieux[0] = { nom: vil, scene: vil }
    const c = nouvelleCampagne(groupe(3), 3, 'maison-1', false, def)
    const r = reglages({ campagne: c, campagnesMaison: [def], fiches: groupe(3), groupe: groupe(3).map((f) => f.id) })
    for (const html of [vueCampagne(r), vueCampagne({ ...r, campagne: commencer(c) }), carteCampagne({ ...r, campagne: null }, groupe(3), true), vueCampagnesMaison(r), vueEcran('menu', r), vueEditeurCampagne(def, [], r, 'fr')]) {
      expect(html).not.toContain('<img src=x')
      expect(html).toContain('&#60;img src=x onerror=alert(1)&#62;')
    }
    expect(entrees(r).find((e) => e.id === 'continuer')!.texte).toContain('<img')
  })
})

describe('1 et 2. « Mes campagnes » et le formulaire', () => {
  it('l’entrée du menu, avec Mes cartes et Mes monstres, dans les deux langues', () => {
    const r = reglages()
    expect(entrees(r).map((e) => e.id)).toEqual(expect.arrayContaining(['monstres', 'cartes', 'mescampagnes']))
    expect(entrees(r).find((e) => e.id === 'mescampagnes')!.titre).toBe('Mes campagnes')
    expect(entrees({ ...r, langue: 'en' }).find((e) => e.id === 'mescampagnes')!.titre).toBe('My campaigns')
  })
  it('la liste : nouvelle campagne, modifier, supprimer ; « à compléter » quand elle ne peut pas partir', () => {
    expect(vueCampagnesMaison(reglages())).toContain('data-a="campagne-creer"')
    expect(texte(vueCampagnesMaison(reglages()))).toContain('Aucune campagne écrite')
    const incomplete = valide({ boss: { monstre: '' } })
    const html = vueCampagnesMaison(reglages({ campagnesMaison: [valide(), { ...incomplete, id: 'maison-2', nom: 'Brouillon' }] }))
    expect(html).toContain('data-a="campagne-modifier" data-id="maison-1"')
    expect(html).toContain('data-a="campagne-supprimer" data-id="maison-2"')
    expect(html.match(/À compléter avant de partir/g)).toHaveLength(1)
    expect(texte(html)).toContain('2 sur 10')
  })
  it('à 10 campagnes, « Nouvelle campagne » est éteint et dit pourquoi', () => {
    const dix = Array.from({ length: 10 }, (_, i) => valide({ id: `maison-${i + 1}` }))
    const html = vueCampagnesMaison(reglages({ campagnesMaison: dix }))
    expect(html).toMatch(/data-cle="campagne-creer" disabled aria-describedby="campagnes-plein"/)
    expect(html).toContain('id="campagnes-plein"')
  })
  it('le formulaire : champs étiquetés, huit lieux, combats par lieu, boss, niveaux', () => {
    const html = vueEditeurCampagne(campagneVide('maison-1'), [], reglages(), 'fr', true)
    for (const nom of ['nom', 'accroche', 'ouverture', 'victoire', 'defaite', 'bas', 'haut', 'boss', 'renforts']) expect(html).toContain(`name="${nom}"`)
    for (let n = 1; n <= 8; n++) expect(html).toContain(`name="lieu-${n}-nom"`)
    for (let i = 1; i <= 7; i++) for (let j = 0; j < COMBATS_PAR_LIEU[i - 1]; j++) expect(html).toContain(`name="combat-${i}-${j}"`)
    expect(html).not.toContain('name="combat-3-1"')
    expect(html).not.toContain('name="combat-8-0"')
    // Chaque champ a une étiquette liée par for/id.
    for (const [, id] of html.matchAll(/<(?:input|select|textarea) id="([^"]+)"/g)) expect(html).toContain(`for="${id}"`)
    expect(html).toContain('maxlength="60"')
    expect(html).toContain('maxlength="260"')
    expect(html).toContain('maxlength="600"')
  })
  it('le menu des combats : deux groupes, « Troupes du jeu » puis « Mes rencontres », sans boss', () => {
    const r = reglages({ rencontresMaison: [{ id: 'maison-rencontre-1', nom: 'Mon embuscade', monstres: ['gobelin'] }] })
    const html = vueEditeurCampagne(campagneVide('maison-1'), [], r, 'fr', true)
    const menu = html.split('name="combat-1-0"')[1].split('</select>')[0]
    expect(menu.indexOf('Troupes du jeu')).toBeGreaterThan(-1)
    expect(menu.indexOf('Troupes du jeu')).toBeLessThan(menu.indexOf('Mes rencontres'))
    expect(menu).toContain('value="troupe:embuscade"')
    expect(menu).toContain('value="troupe:mare-')
    expect(menu).not.toContain('forge-balor')
    expect(menu).not.toContain('mare-guenaude')
    expect(menu).toContain('value="maison:maison-rencontre-1"')
    expect(menu.match(/<optgroup/g)).toHaveLength(2)
    const sans = vueEditeurCampagne(campagneVide('maison-1'), [], reglages(), 'fr', true).split('name="combat-1-0"')[1].split('</select>')[0]
    expect(sans.match(/<optgroup/g)).toHaveLength(1)
  })
  it('les erreurs sont dites près du champ, liées par aria-describedby, en français et en anglais', () => {
    const def = campagneVide('maison-1')
    def.niveaux = [9, 2]
    for (const langue of ['fr', 'en'] as const) {
      const erreurs = validerCampagne(def, connu)
      const html = vueEditeurCampagne(def, erreurs, reglages({ langue }), langue, true)
      expect(html).toContain('role="alert"')
      for (const e of erreurs) {
        expect(html).toContain(`id="err-c-${e.champ}"`)
        expect(html).toContain(`aria-describedby="err-c-${e.champ}`)
        expect(html).toContain('aria-invalid="true"')
        expect(html).toContain(dictionnaire(langue)[e.cle].replace('{max}', String(e.max ?? '')).replace(/\{max\}/g, ''))
      }
    }
    expect(vueEditeurCampagne(valide(), [], reglages(), 'fr')).not.toContain('aria-invalid')
  })
  it('lit le formulaire : textes, niveaux, troupes du jeu, copie d’une rencontre maison, copie gardée', () => {
    const rencontres = [{ id: 'maison-rencontre-1', nom: 'Mon embuscade', monstres: ['gobelin', 'loup'], terrain: { monstres: { arriere: 'tonneaux' as const } } }]
    const f = new FormData()
    const mets = (k: string, v: string) => f.set(k, v)
    mets('nom', 'Ma campagne'); mets('bas', '2'); mets('haut', ''); mets('boss', 'gobelin'); mets('renforts', 'crypte')
    mets('combat-1-0', 'troupe:crypte'); mets('combat-1-1', 'maison:maison-rencontre-1'); mets('combat-2-0', 'garde'); mets('combat-2-1', 'maison:disparue')
    const avant = valide()
    avant.combats[1][0] = { nom: 'Gardée', monstres: ['loup'] }
    const def = defDeSaisie(f, 'maison-3', avant, rencontres)
    expect(def.id).toBe('maison-3')
    expect(def.niveaux[0]).toBe(2)
    expect(def.niveaux[1]).toBeNaN()
    expect(def.combats[0][0]).toEqual({ troupe: 'crypte' })
    expect(def.combats[0][1]).toEqual({ nom: 'Mon embuscade', monstres: ['gobelin', 'loup'], terrain: { monstres: { arriere: 'tonneaux' } } })
    expect(def.combats[1][0]).toEqual({ nom: 'Gardée', monstres: ['loup'] })
    expect(def.combats[1][1]).toEqual({ troupe: '' })
    expect(def.combats[2][0]).toEqual({ troupe: '' })
    expect(def.boss).toEqual({ monstre: 'gobelin', renforts: 'crypte' })
    expect(def.lieux).toHaveLength(8)
    // La copie est indépendante de la rencontre maison.
    rencontres[0].monstres.push('ogre')
    expect(def.combats[0][1]).toMatchObject({ monstres: ['gobelin', 'loup'] })
    expect(estTroupe(def.combats[0][0])).toBe(true)
  })
  it('le formulaire relu montre la copie gardée et la troupe choisie', () => {
    const def = valide()
    def.combats[0][0] = { nom: 'Mon embuscade', monstres: ['gobelin'] }
    const html = vueEditeurCampagne(def, [], reglages(), 'fr')
    expect(html).toContain('<option value="garde" selected>Mon embuscade (copie gardée)</option>')
    expect(html).toContain('<option value="troupe:crypte" selected>')
  })
})

describe('12. deux langues', () => {
  it('chaque texte de l’éditeur existe en français et en anglais, et l’anglais n’a pas de mot français', () => {
    const cles = CLES.filter((k) => k.startsWith('campagneMaison.') || k === 'menu.mescampagnes' || k.startsWith('menu.mescampagnes.'))
    expect(cles.length).toBeGreaterThan(40)
    for (const k of cles) {
      expect(dictionnaire('fr')[k].length).toBeGreaterThan(0)
      expect(dictionnaire('en')[k].length).toBeGreaterThan(0)
      expect(dictionnaire('en')[k].replace(/\{\w+\}/g, '')).not.toMatch(/\b(campagne|lieu|combat|choisi|nom)\b/i)
    }
  })
  it('changer de langue en route garde les textes du joueur et traduit le reste', () => {
    const c = commencer(nouvelleCampagne(groupe(3), 3, 'maison-1', false, valide()))
    const fr = vueCampagne(reglages({ campagne: c }))
    const en = vueCampagne(reglages({ campagne: c, langue: 'en' }))
    for (const h of [fr, en]) { expect(h).toContain('Scène 1'); expect(h).toContain('Lieu écrit 1') }
    expect(fr).toContain('Choisissez')
    expect(en).not.toContain('Choisissez')
  })
})

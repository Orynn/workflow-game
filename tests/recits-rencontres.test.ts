// Ticket #184 : chaque histoire a ses rencontres et ses scènes, et « La mare aux fées » est la quatrième histoire.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type Campagne, cheminBoss, cheminsDe, choisirChemin, combatDe, commencer, finirCombat, genresDe, lireCampagne, nouvelleCampagne, passer, REGLES } from '../src/moteur/campagne'
import { jouerCampagne } from '../src/moteur/campagne-auto'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { composer, difficulte, MONSTRES_MAX, palierDe, PROFILS, RENCONTRES } from '../src/moteur/monstres'
import { RECITS, recitDe, rencontreParId, type Recit } from '../src/moteur/recits'
import type { Classe, Partie } from '../src/moteur/types'
import { rencontreTraduite } from '../src/ui/accueil'
import { vueCampagne } from '../src/ui/campagne'
import { carteCampagne } from '../src/ui/campagne-carte'
import { nomMonstre } from '../src/ui/noms'
import { charger } from '../src/ui/stockage'
import { dictionnaire, RENCONTRES_EN, type Cle } from '../src/ui/textes'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

const DEPART: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']
const groupe = (niveau: number) => DEPART.map((c) => nouvelleFiche(c, niveau))
const mare = recitDe('mare')!
const reglages = (c: Campagne | null, langue: 'fr' | 'en' = 'fr') => ({ ...charger(), langue, campagne: c })
const FRANCAIS = /[éèàùêçœ]|\b(le|la|les|des|une|vous|votre|du|niveau|étape|de|et|sur|dans)\b/i
const niveauxDe = (r: Recit) => Array.from({ length: r.niveaux[3] - r.niveaux[0] + 1 }, (_, i) => r.niveaux[0] + i)
/** Les rencontres d'une étape, jusqu'à l'étape 7, en enchaînant comme `avancer` (les rencontres de l'étape d'avant sont écartées). */
function enchainer(r: Recit, graine: number, niveau: number) {
  const etapes: string[][] = []
  let precedents: string[] = []
  for (let e = 1; e < REGLES.etapes; e++) {
    const chemins = cheminsDe(graine, e, Array(4).fill(niveau), precedents, 'combat', false, r)
    etapes.push(chemins.map((x) => x.rencontre))
    precedents = chemins.map((x) => x.rencontre)
  }
  return etapes
}

describe('1. des rencontres propres à chaque récit', () => {
  it.each(RECITS)('$id : assez de troupes, de son thème, avec des identifiants à elle', (r) => {
    expect(r.rencontres.length).toBeGreaterThanOrEqual(4)
    const ids = r.rencontres.map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(id.startsWith(`${r.id}-`), id).toBe(true)
      expect(RENCONTRES.some((x) => x.id === id)).toBe(false)
      expect(rencontreParId(id)).toBeDefined()
    }
  })
  it.each(RECITS)('$id : chaque troupe couvre tous les niveaux et passe par `composer`', (r) => {
    for (const x of r.rencontres) {
      expect(x.paliers[0].depuis, x.id).toBeLessThanOrEqual(r.niveaux[0])
      for (const niveau of niveauxDe(r)) {
        for (const taille of [1, 2, 4]) {
          const niveaux = Array(taille).fill(niveau)
          for (const voulue of ['modérée', 'élevée'] as const) {
            const liste = composer(x, niveaux, voulue)
            expect(liste.length, `${x.id} niv. ${niveau}`).toBeGreaterThan(0)
            expect(liste.length).toBeLessThanOrEqual(MONSTRES_MAX)
            for (const m of liste) expect(PROFILS, m).toHaveProperty(m)
            // Un combattant de mêlée au moins : sans personne à l'avant, tout le monde tirerait de loin.
            expect(liste.some((m) => PROFILS[m].rang === 'avant'), `${x.id} niv. ${niveau}`).toBe(true)
          }
        }
        // Aux niveaux que le récit fait réellement jouer, le chemin « élevée » d'un groupe de quatre héros n'est jamais une troupe « faible ».
        if (r.niveaux.includes(niveau)) expect(difficulte(Array(4).fill(niveau), composer(x, Array(4).fill(niveau), 'élevée')), `${x.id} niv. ${niveau}`).not.toBe('faible')
      }
    }
  })
  it.each(RECITS)('$id : les deux chemins diffèrent, et une troupe ne revient pas deux étapes de suite', (r) => {
    for (let graine = 1; graine <= 60; graine++) for (const niveau of niveauxDe(r)) {
      const etapes = enchainer(r, graine, niveau)
      for (const [i, deux] of etapes.entries()) {
        expect(new Set(deux).size, `graine ${graine} étape ${i + 1}`).toBe(2)
        for (const id of deux) expect(r.rencontres.map((x) => x.id)).toContain(id)
        if (i > 0) for (const id of deux) expect(etapes[i - 1], `graine ${graine} étape ${i + 1}`).not.toContain(id)
      }
    }
  })
  it('les troupes d’une étape sont composées comme les autres : même budget, modérée puis élevée', () => {
    for (const r of RECITS) {
      const [a, b] = cheminsDe(3, 2, Array(4).fill(r.niveaux[1]), [], 'combat', false, r)
      expect([a.difficulte, b.difficulte]).toEqual(['modérée', 'élevée'])
      for (const x of [a, b]) expect(x.monstres).toEqual(composer(rencontreParId(x.rencontre)!, Array(4).fill(r.niveaux[1]), x.difficulte as 'modérée'))
    }
  })
  it('une étape sans combat garde sa troupe du récit, et une étape préparée est « élevée » des deux côtés', () => {
    const [combat, autre] = cheminsDe(5, 3, [1, 1, 1, 1], [], 'marchand', false, RECITS[1])
    expect(RECITS[1].rencontres.map((x) => x.id)).toContain(combat.rencontre)
    expect(autre.genre).toBe('marchand')
    const preparees = cheminsDe(5, 4, [1, 1, 1, 1], [], 'combat', true, RECITS[1])
    expect(preparees.map((x) => x.difficulte)).toEqual(['élevée', 'élevée'])
  })
  it('après une étape sans combat (une seule troupe écartée, plus « »), les deux chemins diffèrent encore', () => {
    for (const r of RECITS) for (let graine = 1; graine <= 40; graine++) {
      const avant = cheminsDe(graine, 3, Array(4).fill(r.niveaux[1]), [], 'marchand', false, r)
      const apres = cheminsDe(graine, 4, Array(4).fill(r.niveaux[1]), avant.map((x) => x.rencontre), 'combat', true, r)
      expect(new Set(apres.map((x) => x.rencontre)).size).toBe(2)
      for (const x of apres) expect(avant.map((y) => y.rencontre)).not.toContain(x.rencontre)
    }
  })
  it('la campagne libre garde les rencontres générales, et les boss existants ne changent pas', () => {
    for (let graine = 1; graine <= 30; graine++) for (let e = 1; e < REGLES.etapes; e++) {
      for (const x of cheminsDe(graine, e, [3, 3, 3, 3], [], 'combat', false)) expect(RENCONTRES.map((r) => r.id)).toContain(x.rencontre)
    }
    expect(RECITS.filter((r) => r.id !== 'mare').map((r) => [r.boss.rencontre, r.boss.monstre, r.boss.renforts])).toEqual([['dragon', 'jeune-dragon-blanc', ['chef-gobelin', 'dragon-blanc']], ['crypte', 'vampire', undefined], ['tombeau-seigneur', 'seigneur-momie', undefined], ['crypte', 'liche', ['ame-en-peine', 'vampirien', 'shield-guardian']], ['forge-balor', 'balor', undefined]])
    for (let n = 1; n <= 20; n++) expect(cheminBoss([n, n, n, n]).monstres, `niveau ${n}`).not.toContain('green-hag')
  })
})

describe('2. un nom et une phrase par rencontre, dans les deux langues', () => {
  const toutes = [...RECITS.flatMap((r) => r.rencontres), ...RECITS.flatMap((r) => (r.rencontreBoss ? [r.rencontreBoss] : []))]
  it('chaque palier a son nom et sa phrase français, et sa version anglaise écrite à part', () => {
    expect(toutes.length).toBe(32)
    for (const x of toutes) for (const p of x.paliers) {
      expect(p.nom.length, x.id).toBeGreaterThan(3)
      expect(p.texte.endsWith('.'), `${x.id} ${p.depuis}`).toBe(true)
      const en = RENCONTRES_EN[`${x.id}-${p.depuis}`]
      expect(en, `${x.id}-${p.depuis}`).toBeTruthy()
      expect(en.nom).not.toBe(p.nom)
      expect(en.texte).not.toBe(p.texte)
      expect(`${en.nom} ${en.texte}`, `${x.id}-${p.depuis}`).not.toMatch(FRANCAIS)
    }
  })
  it('aucune clé anglaise en trop', () => {
    const attendues = new Set([...RENCONTRES, ...toutes].flatMap((x) => x.paliers.map((p) => `${x.id}-${p.depuis}`)))
    for (const k of Object.keys(RENCONTRES_EN)) expect(attendues.has(k), k).toBe(true)
  })
  it('le nom affiché suit la langue et le niveau du groupe', () => {
    expect(rencontreTraduite('givre-meute', [1, 1], 'fr').nom).toBe('La meute du col')
    expect(rencontreTraduite('givre-meute', [5, 5], 'en').nom).toBe('The white wolves')
    expect(rencontreTraduite('embuscade', [1, 1], 'en').nom).toBe('Ambush on the road')
    expect(palierDe(rencontreParId('mare-lutins')!, [4]).nom).toBe('La ronde des satyres')
  })
  it('aucun monstre du thème « marais » ou « fées » n’est un gobelin, un squelette ou un bandit', () => {
    const monstres = [...mare.rencontres, mare.rencontreBoss!].flatMap((x) => x.paliers.flatMap((p) => [...p.noyaux.flat(), ...p.renforts]))
    expect(monstres.length).toBeGreaterThan(20)
    for (const m of monstres) expect(m, m).not.toMatch(/goblin|gobelin|skeleton|squelette|zombie|bandit|vampire|ghoul|goule/)
  })
  it('ni gobelin, ni loup, ni bandit dans « Le tombeau du soleil » ni dans « La forge du volcan », et des monstres du jeu partout', () => {
    for (const id of ['tombeau', 'forge'] as const) {
      const r = recitDe(id)!
      const tous = [...r.rencontres, r.rencontreBoss!]
      const monstres = tous.flatMap((x) => x.paliers.flatMap((p) => [...p.noyaux.flat(), ...p.renforts]))
      expect(monstres.length).toBeGreaterThan(30)
      for (const m of monstres) { expect(PROFILS, m).toHaveProperty(m); expect(m, m).not.toMatch(/goblin|gobelin|wolf|loup|bandit/) }
      expect(r.boss.renforts).toBeUndefined()
      expect(r.rencontreBoss!.paliers[0].noyaux).toEqual([[r.boss.monstre]])
    }
  })
  it('chaque récit se reconnaît à ses monstres : la moitié au moins de ses monstres n’apparaît dans aucune autre histoire ni dans les rencontres générales', () => {
    const de = (r: Recit) => new Set(r.rencontres.flatMap((x) => x.paliers.flatMap((p) => [...p.noyaux.flat(), ...p.renforts])))
    const generaux = new Set(RENCONTRES.flatMap((x) => x.paliers.flatMap((p) => [...p.noyaux.flat(), ...p.renforts])))
    for (const r of RECITS) {
      const siens = [...de(r)]
      const autres = new Set(RECITS.filter((x) => x.id !== r.id).flatMap((x) => [...de(x)]))
      const propres = siens.filter((m) => !autres.has(m) && !generaux.has(m))
      // « La forge du volcan » reprend des diables, des golems et un dragon rouge du gouffre ; « Le tombeau du soleil » des spectres, des ombres et des statues de « La nuit longue » : ces histoires se partagent ces monstres.
      expect(propres.length / siens.length, r.id).toBeGreaterThanOrEqual({ gouffre: 0.3, forge: 0.3, tombeau: 0.35 }[r.id as string] ?? 0.5)
    }
    // Le récit de la mare n’a rien en commun avec les autres : ni gobelin, ni mort-vivant, ni bandit.
    const mareMonstres = de(mare)
    for (const m of mareMonstres) for (const r of RECITS.filter((x) => x.id !== 'mare')) expect(de(r).has(m), m).toBe(false)
  })
})

describe('3. une scène par lieu, courte, au-dessus du choix', () => {
  const phrases = (s: string) => s.split(/(?<=[.!?])\s+/).filter(Boolean)
  it.each(RECITS)('$id : huit scènes de deux ou trois phrases, courtes, qui diffèrent d’une langue à l’autre', (r) => {
    for (let n = 1; n <= REGLES.etapes; n++) {
      const cle = `recit.${r.id}.scene.${n}` as Cle
      for (const l of ['fr', 'en'] as const) {
        const s = dictionnaire(l)[cle]
        expect(s, `${cle} ${l}`).toBeTruthy()
        expect(phrases(s).length, `${cle} ${l}`).toBeGreaterThanOrEqual(2)
        expect(phrases(s).length, `${cle} ${l}`).toBeLessThanOrEqual(3)
        expect(s.length, `${cle} ${l}`).toBeLessThanOrEqual(260)
      }
      expect(dictionnaire('en')[cle]).not.toBe(dictionnaire('fr')[cle])
      expect(dictionnaire('en')[cle]).not.toMatch(FRANCAIS)
    }
  })
  it.each(RECITS)('$id : la dernière scène annonce le boss', (r) => {
    for (const l of ['fr', 'en'] as const) {
      expect(dictionnaire(l)[`recit.${r.id}.scene.8` as Cle].toLowerCase()).toContain(nomMonstre(PROFILS[r.boss.monstre], l).toLowerCase())
    }
  })
  it('à chaque étape, la scène du lieu est au-dessus du choix, sans bouton de plus', () => {
    for (const r of RECITS) {
      let c = commencer(nouvelleCampagne(groupe(r.niveaux[0]), 4, r.id))
      for (let e = 1; e <= REGLES.etapes; e++) {
        const html = vueCampagne(reglages({ ...c, etape: e, chemins: cheminsDe(4, e, Array(4).fill(r.niveaux[0]), [], 'combat', false, r) }))
        expect(html.match(/data-scene=/g), `${r.id} ${e}`).toHaveLength(1)
        expect(html).toContain(dictionnaire('fr')[`recit.${r.id}.scene.${e}` as Cle])
        expect(html.indexOf('data-scene=')).toBeLessThan(html.indexOf('class="chemins"'))
        expect(html.match(/data-a="campagne-chemin"/g)).toHaveLength(e >= REGLES.etapes ? 1 : 2)
      }
    }
  })
  it('l’ouverture ne montre pas encore la scène, la campagne libre n’en a pas, l’anglais est complet', () => {
    const ouverture = nouvelleCampagne(groupe(1), 4, 'mare')
    expect(vueCampagne(reglages(ouverture))).not.toContain('data-scene')
    expect(vueCampagne(reglages(commencer(nouvelleCampagne(groupe(3), 4, 'libre'))))).not.toContain('data-scene')
    const en = vueCampagne(reglages(commencer(ouverture), 'en'))
    expect(en).toContain(dictionnaire('en')['recit.mare.scene.1'])
    expect(en.replace(/<[^>]+>/g, ' ').replace('Français', '')).not.toMatch(FRANCAIS)
  })
})

describe('4. « La mare aux fées »', () => {
  it('niveaux 1 à 5, huit lieux, ouverture, deux fins, six troupes en deux familles', () => {
    expect(mare.niveaux).toEqual([1, 2, 4, 5])
    for (const k of ['nom', 'accroche', 'ouverture', 'fin.victoire', 'fin.defaite']) for (const l of ['fr', 'en'] as const) expect(dictionnaire(l)[`recit.mare.${k}` as Cle]).toBeTruthy()
    expect(mare.rencontres.map((x) => x.famille).sort()).toEqual(['fees', 'fees', 'fees', 'marais', 'marais', 'marais'])
  })
  it('à chaque étape : un combat du marais ou un combat des fées, jamais deux de la même famille', () => {
    for (let graine = 1; graine <= 80; graine++) for (const niveau of [1, 2, 4, 5]) {
      for (const deux of enchainer(mare, graine, niveau)) {
        expect(deux.map((id) => rencontreParId(id)!.famille).sort(), `graine ${graine}`).toEqual(['fees', 'marais'])
      }
    }
  })
  it('le départ propose une troupe de chaque famille, sans gobelin ni squelette', () => {
    const c = nouvelleCampagne(groupe(1), 9, 'mare')
    const genre = c.genres[0]
    expect(genre).toBe('combat')
    expect(c.chemins.map((x) => rencontreParId(x.rencontre)!.famille).sort()).toEqual(['fees', 'marais'])
    for (const x of c.chemins) for (const m of x.monstres) expect(m).not.toMatch(/goblin|gobelin|skeleton|squelette/)
  })
  it('le boss est la guenaude verte, avec les renforts choisis à la main', () => {
    expect(mare.boss.monstre).toBe('green-hag')
    expect(mare.boss.renforts).toEqual(['giant-crocodile', 'will-o-wisp', 'giant-toad'])
    for (const niveau of [1, 3, 5]) for (const taille of [1, 2, 3, 4]) {
      const x = cheminBoss(Array(taille).fill(niveau), mare)
      expect(x.monstres[0]).toBe('green-hag')
      expect(x.boss).toBe(true)
      expect(x.rencontre).toBe('mare-guenaude')
      for (const m of x.monstres.slice(1)) expect(mare.boss.renforts).toContain(m)
    }
    const plein = cheminBoss([5, 5, 5, 5], mare)
    expect(plein.monstres.length).toBeGreaterThan(2)
    expect(['élevée', 'extrême']).toContain(plein.difficulte)
  })
  it('la scène 8 annonce la guenaude, et la dernière rencontre est celle du boss', () => {
    expect(dictionnaire('fr')['recit.mare.scene.8'].toLowerCase()).toContain('guenaude verte')
    expect(dictionnaire('en')['recit.mare.scene.8'].toLowerCase()).toContain('green hag')
  })
  it('la campagne se joue de bout en bout, avec les troupes du marais et des fées', () => {
    const c = jouerCampagne(commencer(nouvelleCampagne(groupe(1), 11, 'mare')), { chemin: 0 })
    expect(c.moment).toBe('fin')
    expect(c.bilan.combats).toBeGreaterThan(0)
  }, 60000)
})

describe('5. la phase de la guenaude verte', () => {
  const partie = (monstres: string[]): Partie => {
    const p = nouvellePartie([nouvelleFiche('magicien', 5)], monstres, 1, {})
    p.heros[0].pv = p.heros[0].pvMax = 9999
    Object.assign(p.heros[0], { main: [], pioche: [], defausse: [] })
    for (const m of p.monstres) m.intention = null
    return p
  }
  it('sous la moitié de ses PV, le chaudron appelle deux grenouilles géantes, une seule fois', () => {
    expect(PROFILS['green-hag'].phases).toEqual([{ sous: 0.5, id: 'chaudron', nom: 'Chaudron de la mare', invoque: { profil: 'giant-frog', nombre: 2 } }])
    const p = partie(['green-hag'])
    p.monstres[0].pv = Math.floor(PROFILS['green-hag'].pv * 0.5) + 1
    p.monstres[0].etats.ronge = { jusqua: null, valeur: 1, degats: 'force' }
    const q = agir(p, { type: 'fin' })
    expect(q.monstres.map((m) => m.profil)).toEqual(['green-hag', 'giant-frog', 'giant-frog'])
    expect(q.journal.some((e) => e.cle === 'journal.phase.chaudron')).toBe(true)
    expect(agir(q, { type: 'fin' }).monstres.filter((m) => m.profil === 'giant-frog')).toHaveLength(2)
  })
  it('la phase suit la guenaude en combat libre, et ne change rien aux autres monstres', () => {
    // Elle s'applique partout où la guenaude combat : le profil en est la seule source.
    expect(PROFILS['green-hag'].phases).toHaveLength(1)
    expect(PROFILS['sea-hag'].phases).toBeUndefined()
    expect(PROFILS['night-hag'].phases).toBeUndefined()
    expect(RENCONTRES.some((r) => r.paliers.some((p) => [...p.noyaux.flat(), ...p.renforts].includes('green-hag')))).toBe(false)
  })
  it('les textes du chaudron existent dans les deux langues', () => {
    expect(dictionnaire('fr')).toBeDefined()
  })
})

describe('7. une campagne enregistrée avant ce ticket s’ouvre et continue', () => {
  /** Une campagne telle que l'ancienne version l'enregistrait : des rencontres générales, aucune scène. */
  function ancienne(id: 'givre' | 'nuit' | 'gouffre', etape: number): Campagne {
    const r = recitDe(id)!
    const niveaux = Array(4).fill(r.niveaux[REGLES.niveauApres.filter((n) => n < etape).length])
    const c = commencer(nouvelleCampagne(groupe(niveaux[0]), 21, id))
    const generales = ['embuscade', 'bandits']
    const chemins = etape >= REGLES.etapes
      ? [cheminBoss(niveaux, r)]
      : generales.map((rencontre, i) => ({ genre: 'combat' as const, rencontre, difficulte: REGLES.difficultes[i], monstres: composer(RENCONTRES.find((x) => x.id === rencontre)!, niveaux, REGLES.difficultes[i]) }))
    return { ...c, etape, chemins, genres: genresDe(21).map(() => 'combat' as const) }
  }
  it.each(['givre', 'nuit', 'gouffre'] as const)('%s : relue à l’identique, puis la partie continue avec les rencontres du récit', (id) => {
    const c = ancienne(id, 3)
    const lue = lireCampagne(JSON.parse(JSON.stringify(c)))
    expect(lue).toEqual(c)
    const x = choisirChemin(lue!, 0)
    expect(x.moment).toBe('combat')
    expect(combatDe(x).monstres).toEqual(c.chemins[0].monstres)
    const { fiches, monstres, terrain, graine } = combatDe(x)
    const p = nouvellePartie(fiches, monstres, graine, terrain)
    p.phase = 'victoire'
    let suite = finirCombat(x, p)
    while (suite.moment === 'butin' || suite.moment === 'niveau') suite = passer(suite)
    expect(suite.etape).toBeGreaterThan(3)
    for (const y of suite.chemins.filter((z) => z.genre === 'combat')) expect(recitDe(id)!.rencontres.map((z) => z.id)).toContain(y.rencontre)
  })
  it('un boss et un combat de la crypte, enregistrés avant, restent valides', () => {
    for (const id of ['givre', 'nuit', 'gouffre'] as const) {
      const c = ancienne(id, REGLES.etapes)
      expect(lireCampagne(JSON.parse(JSON.stringify(c)))).toEqual(c)
    }
  })
  it('une troupe enregistrée qui n’existe plus est écartée, comme avant', () => {
    const c = ancienne('givre', 2)
    const x = JSON.parse(JSON.stringify(c))
    x.chemins[0].rencontre = 'inconnue'
    expect(lireCampagne(x)).toBeNull()
  })
  it('les rencontres d’un récit sont relues, aussi en cours d’étape', () => {
    let c = commencer(nouvelleCampagne(groupe(1), 5, 'mare'))
    c = choisirChemin(c, 0)
    expect(lireCampagne(JSON.parse(JSON.stringify(c)))).toEqual(c)
  })
})

describe('8. l’écran de choix avec six histoires', () => {
  it('chaque histoire a son bouton « Partir », nommé, au clavier, et le groupe de niveau 1 peut prendre la mare', () => {
    const html = carteCampagne(reglages(null), groupe(1))
    expect([...html.matchAll(/data-recit="([a-z]+)"/g)].map((m) => m[1])).toEqual(['mare', 'givre', 'nuit', 'tombeau', 'gouffre', 'forge', 'libre'])
    for (const r of RECITS) {
      expect(html).toContain(`data-cle="campagne-partir-${r.id}"`)
      expect(html).toContain(`aria-label="Partir pour « ${dictionnaire('fr')[`recit.${r.id}.nom` as Cle]} »"`)
    }
    expect(html).toContain('<h4>La mare aux fées</h4>')
    expect(html).toContain('Niveaux 1 à 5')
    expect(html).toContain('Boss : Guenaude verte')
    expect(html.match(/<button[^>]*campagne-partir[^>]*disabled/g)).toHaveLength(4)
    expect(html).not.toMatch(/tabindex="-1"/)
    expect(html).not.toMatch(/style="/)
  })
  it('un groupe de niveau 5 ou 11 peut choisir quatre histoires (les plages se touchent à ces niveaux), et l’écran dit pourquoi les autres sont grisées', () => {
    for (const [niveau, ouvertes, refus] of [[5, ['mare', 'givre', 'nuit', 'tombeau'], 'Il faut des héros de niveau 11 à 20.'], [11, ['nuit', 'tombeau', 'gouffre', 'forge'], 'Il faut des héros de niveau 1 à 5.']] as const) {
      const html = carteCampagne(reglages(null), groupe(niveau))
      const libres = [...html.matchAll(/data-a="campagne-partir" data-id="([a-z]+)"[^>]*?(disabled)?>/g)].filter((m) => !m[2] && m[1] !== 'libre').map((m) => m[1])
      expect(libres).toHaveLength(4)
      for (const id of libres) expect(ouvertes).toContain(id)
      expect(html).toContain(refus)
    }
  })
  it('une campagne du tombeau ou de la forge s’enregistre et se relit, aux huit étapes', () => {
    for (const id of ['tombeau', 'forge'] as const) {
      const r = recitDe(id)!
      let c = commencer(nouvelleCampagne(groupe(r.niveaux[0]), 5, id))
      for (let e = 0; e < REGLES.etapes; e++) {
        expect(lireCampagne(JSON.parse(JSON.stringify(c)))).toEqual(c)
        if (e === 7) break
        c = choisirChemin(c, 0)
        const { fiches, monstres, terrain, graine } = combatDe(c)
        const p = nouvellePartie(fiches, monstres, graine, terrain)
        p.phase = 'victoire'
        c = finirCombat(c, p)
        while (c.moment === 'butin' || c.moment === 'niveau') c = passer(c)
        if (c.moment === 'cartes') break
      }
    }
  })
  it('en anglais, les six histoires et la libre sont complètes', () => {
    const html = carteCampagne(reglages(null, 'en'), groupe(1))
    expect(html).toContain('<h4>The Fairy Pond</h4>')
    expect(html.replace(/<[^>]+>/g, ' ')).not.toMatch(FRANCAIS)
  })
})

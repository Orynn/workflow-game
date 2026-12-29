// Ticket #78 : phases pour les six autres boss (dragons blanc et rouge adultes, dragon blanc ancien, balor, marilith, golem de fer).
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, attaquesDe, caActuelle, nouvellePartie, phasesCommencees } from '../src/moteur/combat'
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import { GABARITS } from '../src/moteur/messages'
import type { Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { nomPhase, PHASES_EN } from '../src/ui/noms'
import { texteEvenement, JOURNAL_EN } from '../src/ui/textes-journal'
import { figureDe } from './langue-figure.rendu'
import { reglages, vue } from './langue-heros-bulle.rendu'

const FRANCAIS = /[àâäçéèêëîïôöùûüœ]|\b(?:le|la|les|une?|des|du|de|et|ou|au|aux|sur|avec|sans|dans|pour|qui|que|est|PV|manche|puissance|dégâts|héros|mêlée|sauvegarde|attaque|attaques|entre|cœur|lames|danse|givre|fureur)\b/i

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

/** Les six boss : seuil, identifiant, noms, phrases, et ce que la phase change. */
const BOSS = [
  { id: 'dragon-blanc-ancien', phase: 'givre', sous: 0.5, fr: 'Givre', en: 'Frost', logFr: 'Dragon blanc ancien se couvre de givre.', logEn: 'Ancient White Dragon covers itself in frost.', ca: 1, attaques: 1, regeneration: 0 },
  { id: 'dragon-rouge-adulte', phase: 'fureur', sous: 0.5, fr: 'Fureur', en: 'Blazing Rage', logFr: 'Dragon rouge adulte entre dans une fureur ardente.', logEn: 'Adult Red Dragon flies into a blazing rage.', ca: 0, attaques: 1, regeneration: 0 },
  { id: 'dragon-blanc-adulte', phase: 'blizzard', sous: 0.5, fr: 'Blizzard', en: 'Blizzard', logFr: 'Dragon blanc adulte déchaîne un blizzard.', logEn: 'Adult White Dragon unleashes a blizzard.', ca: 0, attaques: 1, regeneration: 0 },
  { id: 'balor', phase: 'embrasement', sous: 0.33, fr: 'Embrasement', en: 'Conflagration', logFr: 'Balor s’embrase.', logEn: 'Balor bursts into flames.', ca: 0, attaques: 1, regeneration: 0 },
  { id: 'marilith', phase: 'danse', sous: 0.5, fr: 'Danse des lames', en: 'Dance of Blades', logFr: 'Marilith entame la danse des lames.', logEn: 'Marilith begins its dance of blades.', ca: 2, attaques: 1, regeneration: 0 },
  { id: 'golem-fer', phase: 'forge', sous: 0.5, fr: 'Cœur de forge', en: 'Forge Heart', logFr: 'Golem de fer rallume son cœur de forge.', logEn: 'Iron Golem rekindles its forge heart.', ca: 0, attaques: 0, regeneration: 15 },
]
const DIXIEME = ['balor', 'dragon-blanc-adulte', 'dragon-blanc-ancien', 'dragon-rouge-adulte', 'dragon-rouge-ancien', 'golem-fer', 'green-hag', 'liche', 'marilith', 'seigneur-momie', 'vampire']

function partie(monstres: string[], graine = 1): Partie {
  const p = nouvellePartie([nouvelleFiche('magicien', 20)], monstres, graine, {})
  p.heros[0].pv = p.heros[0].pvMax = 9999
  Object.assign(p.heros[0], { main: [], pioche: [], defausse: [] })
  for (const m of p.monstres) m.intention = null
  return p
}
const seuil = (id: string) => Math.floor(PROFILS[id].phases![0].sous * PROFILS[id].pv)
const ronger = (p: Partie, i: number, valeur = 1) => { p.monstres[i].etats.ronge = { jusqua: null, valeur, degats: 'force' } }
const finDeManche = (p: Partie) => agir(p, { type: 'fin' })
const lignes = (p: Partie) => p.journal.filter((e) => e.cle?.startsWith('journal.phase.'))

describe('1. profils et identifiants', () => {
  it('chaque boss a une phase au bon seuil, avec son nom', () => {
    for (const b of BOSS) {
      expect(PROFILS[b.id].phases, b.id).toHaveLength(1)
      expect(PROFILS[b.id].phases![0], b.id).toMatchObject({ sous: b.sous, id: b.phase, nom: b.fr })
    }
  })
  it('les onze monstres qui ont des phases sont exactement ceux attendus, et aucun autre monstre', () => {
    expect(MONSTRES.filter((m) => m.phases).map((m) => m.id).sort()).toEqual(DIXIEME)
  })
  it('les identifiants de phase sont uniques dans tout le jeu, chacun avec sa phrase et son nom anglais', () => {
    const ids = MONSTRES.flatMap((m) => (m.phases ?? []).map((f) => f.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(GABARITS[`journal.phase.${id}`], id).toBeTruthy()
      expect(JOURNAL_EN[`journal.phase.${id}`], id).toBeTruthy()
      expect(PHASES_EN[id], id).toBeTruthy()
    }
  })
  it('seuils décroissants, effets déjà permis, pas deux boss avec le même effet à l’identique', () => {
    const effets = new Set<string>()
    for (const b of BOSS) {
      const f = PROFILS[b.id].phases![0]
      expect(f.invoque, b.id).toBeUndefined()
      effets.add(JSON.stringify({ ...f, id: undefined, nom: undefined }))
    }
    expect(effets.size).toBe(BOSS.length)
  })
  it('le dragon rouge ancien, la liche, le vampire et le seigneur momie ne changent pas', () => {
    expect(PROFILS['dragon-rouge-ancien'].phases).toMatchObject([{ sous: 0.5, id: 'furie' }])
    expect(PROFILS.liche.phases).toMatchObject([{ sous: 0.65, id: 'releve' }, { sous: 0.35, id: 'phylactere', ca: 2, soin: 0.1 }])
    expect(PROFILS.vampire.phases).toMatchObject([{ sous: 0.5, id: 'brume', regeneration: 20 }])
    expect(PROFILS['seigneur-momie'].phases).toMatchObject([{ sous: 0.5, id: 'sarcophages', invoque: { profil: 'momie', nombre: 2 } }])
  })
})

describe('2. la phase commence au seuil, une seule fois, avec sa ligne de journal', () => {
  for (const b of BOSS) {
    it(`${b.id}`, () => {
      const p = partie([b.id])
      p.monstres[0].pv = seuil(b.id) + 2
      ronger(p, 0)
      let q = finDeManche(p)
      expect(q.monstres[0].phase ?? 0).toBe(0)
      expect(lignes(q)).toHaveLength(0)
      q.monstres[0].pv = seuil(b.id) + 1
      q = finDeManche(q)
      expect(q.monstres[0].phase).toBe(1)
      expect(lignes(q)).toHaveLength(1)
      expect(phasesCommencees(q.monstres[0])).toHaveLength(1)
      const e = lignes(q)[0]
      expect(e.cle).toBe(`journal.phase.${b.phase}`)
      expect(texteEvenement(e, q, 'fr')).toBe(b.logFr)
      expect(texteEvenement(e, q, 'en')).toBe(b.logEn)
      expect(texteEvenement(e, q, 'en')).not.toMatch(FRANCAIS)
      // Une seule fois : un nouveau coup plus bas n'en ouvre pas d'autre.
      q.monstres[0].pv = 5
      q = finDeManche(q)
      expect(lignes(q)).toHaveLength(1)
      expect(q.monstres[0].phase).toBe(1)
    })
  }
})

describe('3. effet de chaque phase', () => {
  for (const b of BOSS) {
    it(`${b.id} : CA, attaques, régénération`, () => {
      const p = partie([b.id])
      const m = p.monstres[0]
      const ca = caActuelle(m)
      expect(attaquesDe(m)).toHaveLength(PROFILS[b.id].attaques.length)
      m.pv = seuil(b.id) + 1
      ronger(p, 0)
      const q = finDeManche(p)
      const x = q.monstres[0]
      expect(caActuelle(x)).toBe(ca + b.ca)
      expect(attaquesDe(x)).toHaveLength(PROFILS[b.id].attaques.length + b.attaques)
      // Les numéros d'attaque d'avant ne bougent pas.
      expect(attaquesDe(x).slice(0, PROFILS[b.id].attaques.length)).toEqual(PROFILS[b.id].attaques)
      expect(x.pv).toBeLessThanOrEqual(x.pvMax)
      if (b.regeneration) expect(q.journal.map((e) => e.texte)).toContain(`Golem de fer régénère ${b.regeneration} PV.`)
    })
  }
  it('les attaques de phase ont les mêmes noms que celles du profil (déjà traduits)', () => {
    for (const b of BOSS) for (const a of PROFILS[b.id].phases![0].attaques ?? []) expect(PROFILS[b.id].attaques.map((x) => x.nom), b.id).toContain(a.nom)
  })
  it('le balor gagne une attaque qui frappe tout un rang ; le dragon une attaque de souffle sans recharge', () => {
    const a = PROFILS.balor.phases![0].attaques![0]
    expect(a).toMatchObject({ type: 'souffle', sauvegarde: { carac: 'dex' } })
    expect(a.seul).toBeFalsy()
    for (const id of ['dragon-blanc-ancien', 'dragon-rouge-adulte', 'dragon-blanc-adulte']) {
      const s = PROFILS[id].phases![0].attaques![0]
      expect(s.type).toBe('souffle')
      expect(s.recharge).toBeUndefined()
      expect(s.poids).toBeGreaterThan(1)
    }
  })
  it('la marilith gagne plus de lames', () => {
    expect(PROFILS.marilith.phases![0].attaques![0].nombre).toBeGreaterThan(PROFILS.marilith.attaques[0].nombre)
  })
})

describe('4. cas limites', () => {
  it('deux exemplaires du même boss : chacun sa phase, ligne de journal pour chacun', () => {
    const p = partie(['balor', 'balor'])
    expect(p.monstres.map((m) => m.nom)).toEqual(['Balor 1', 'Balor 2'])
    p.monstres[0].pv = seuil('balor') + 1
    ronger(p, 0)
    const q = finDeManche(p)
    expect(q.monstres[0].phase).toBe(1)
    expect(q.monstres[1].phase ?? 0).toBe(0)
    expect(texteEvenement(lignes(q)[0], q, 'fr')).toBe('Balor 1 s’embrase.')
    q.monstres[1].pv = seuil('balor') + 1
    ronger(q, 1)
    const r = finDeManche(q)
    expect(r.monstres.map((m) => m.phase)).toEqual([1, 1])
    expect(lignes(r)).toHaveLength(2)
  })
  it('boss banni : pas de phase tant qu’il est banni', () => {
    for (const id of ['balor', 'marilith']) {
      const p = partie([id])
      p.monstres[0].etats.banni = { jusqua: null }
      p.monstres[0].pv = seuil(id) + 1
      ronger(p, 0)
      const q = finDeManche(p)
      expect(q.monstres[0].phase ?? 0, id).toBe(0)
    }
  })
  it('le golem de fer qui absorbe le feu : un soin ne rouvre pas la phase', () => {
    let p = partie(['golem-fer'])
    p.monstres[0].pv = seuil('golem-fer') + 1
    ronger(p, 0)
    p = finDeManche(p)
    expect(p.monstres[0].phase).toBe(1)
    delete p.monstres[0].etats.ronge
    p.monstres[0].pv = p.monstres[0].pvMax
    p = finDeManche(p)
    expect(p.monstres[0].phase).toBe(1)
    expect(lignes(p)).toHaveLength(1)
    expect(p.monstres[0].pv).toBeLessThanOrEqual(p.monstres[0].pvMax)
  })
  it('un boss soigné au-dessus du seuil garde sa phase et ses effets', () => {
    let p = partie(['marilith'])
    p.monstres[0].pv = seuil('marilith') + 1
    ronger(p, 0)
    p = finDeManche(p)
    delete p.monstres[0].etats.ronge
    p.monstres[0].pv = p.monstres[0].pvMax
    p = finDeManche(p)
    expect(caActuelle(p.monstres[0])).toBe(PROFILS.marilith.ca + 2)
  })
  it('un boss tiré en renfort d’une autre rencontre a ses phases (le balor)', () => {
    const p = partie(['hezrou', 'balor'])
    const b = p.monstres[1]
    b.pv = seuil('balor') + 1
    ronger(p, 1)
    const q = finDeManche(p)
    expect(q.monstres[1].phase).toBe(1)
    expect(q.monstres[0].phase ?? 0).toBe(0)
  })
  it('un combat enregistré avant : sans phase, la phase vient à la prochaine blessure', () => {
    const p = partie(['dragon-blanc-ancien'])
    p.monstres[0].pv = 100
    delete p.monstres[0].phase
    expect(attaquesDe(p.monstres[0])).toBe(PROFILS['dragon-blanc-ancien'].attaques)
    ronger(p, 0)
    expect(finDeManche(p).monstres[0].phase).toBe(1)
  })
})

describe('5. rejeu et graine', () => {
  it('une même graine donne la même suite, phases comprises', () => {
    const jouer = () => {
      let p = nouvellePartie(CLASSES_DEPART.map((c) => nouvelleFiche(c, 17)), ['balor'], 7)
      for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p))
      return p.journal.map((e) => e.texte)
    }
    expect(jouer()).toEqual(jouer())
  })
  it('une phase ne tire aucune carte du destin', () => {
    const a = partie(['marilith'])
    const b = partie(['marilith'])
    a.monstres[0].pv = seuil('marilith') + 1
    ronger(a, 0)
    const avant = JSON.stringify(a.destin)
    const qa = finDeManche(a)
    expect(qa.monstres[0].phase).toBe(1)
    // Sans phase (PV au-dessus du seuil), le destin consommé est le même.
    ronger(b, 0)
    expect(JSON.stringify(finDeManche(b).destin)).toBe(JSON.stringify(qa.destin))
    expect(avant).toBeTruthy()
  })
})

describe('6. affichage', () => {
  for (const b of BOSS) {
    it(`${b.id} : étiquette « Phase 2 · ${b.fr} » et infobulle`, () => {
      const p = partie([b.id])
      expect(figureDe('fr', p, 'm0')).not.toContain('Phase 2')
      p.monstres[0].phase = 1
      expect(figureDe('fr', p, 'm0')).toContain(`Phase 2 · ${b.fr}`)
      expect(figureDe('en', p, 'm0')).toContain(`Phase 2 · ${b.en}`)
      expect(nomPhase(PROFILS[b.id].phases![0], 'en')).toBe(b.en)
      p.monstres[0].phase = 0
      const pct = Math.round(b.sous * 100)
      expect(bulle('figure|m0', vue(p), reglages('fr'))).toContain(`Phase 2 : ${b.fr}, sous ${pct} % des PV`)
      expect(bulle('figure|m0', vue(p), reglages('en'))).toContain(`Phase 2: ${b.en}, below ${pct}% of HP`)
    })
  }
})

describe('7. parties complètes de l’IA contre chacun des six boss', () => {
  for (const b of BOSS) {
    it(`${b.id} : plusieurs graines, elles se terminent`, () => {
      let commencees = 0
      for (const graine of [1, 2, 3, 4]) {
        let p = nouvellePartie(CLASSES_DEPART.map((c) => nouvelleFiche(c, 17)), [b.id], graine)
        for (let i = 0; p.phase === 'heros' || p.phase === 'reaction'; i++) {
          if (i > 3000) throw new Error('partie sans fin')
          p = agir(p, choisir(p))
          for (const m of p.monstres) expect(m.pv).toBeLessThanOrEqual(m.pvMax)
        }
        expect(['victoire', 'defaite']).toContain(p.phase)
        commencees += p.monstres.reduce((s, m) => s + (m.phase ?? 0), 0)
      }
      expect(commencees).toBeGreaterThan(0)
    })
  }
})

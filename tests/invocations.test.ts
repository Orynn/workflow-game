// Ticket #76 : une phase de boss invoque des monstres (liche et seigneur momie).
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, attaquesDe, caActuelle, debout, menace, nouvellePartie, texteFrancais } from '../src/moteur/combat'
import { charger } from '../src/ui/stockage'
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { MONSTRES, MONSTRES_MAX, PROFILS } from '../src/moteur/monstres'
import type { Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { vueCombat } from '../src/ui/combat'
import { vueRegles } from '../src/ui/regles'
import { texteEvenement } from '../src/ui/textes-journal'
import { figureDe, vue as vueScene } from './langue-figure.rendu'
import { reglages, vue } from './langue-heros-bulle.rendu'
import type { Terrain } from '../src/moteur/terrain'

/** Un mot qu'on ne doit pas lire dans un texte anglais. */
const FRANCAIS = /[àâäçéèêëîïôöùûüœ]|\b(?:le|la|les|une?|des|du|de|et|ou|au|aux|sur|avec|sans|dans|pour|qui|que|est|PV|manche|renfort|renforts|arrivent|invoque|invoqué)\b/i

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

function partie(monstres: string[], terrain: Terrain = {}, graine = 1): Partie {
  const p = nouvellePartie([nouvelleFiche('magicien', 20)], monstres, graine, terrain)
  p.heros[0].pv = p.heros[0].pvMax = 9999
  Object.assign(p.heros[0], { main: [], pioche: [], defausse: [] })
  for (const m of p.monstres) m.intention = null
  return p
}
const seuil = (id: string, i = 0) => Math.floor(PROFILS[id].phases![i].sous * PROFILS[id].pv)
/** Le monstre `i` est rongé : à la fin de la manche, il perd `valeur` PV. */
const ronger = (p: Partie, i: number, valeur: number) => { p.monstres[i].etats.ronge = { jusqua: null, valeur, degats: 'force' } }
const finDeManche = (p: Partie) => agir(p, { type: 'fin' })
const textes = (p: Partie) => p.journal.map((e) => e.texte)
/** Une liche juste au-dessus de son seuil d'invocation, rongée pour le franchir. */
const lichePrete = (autres: string[] = [], terrain: Terrain = {}) => {
  const p = partie(['liche', ...autres], terrain)
  p.monstres[0].pv = seuil('liche') + 1
  ronger(p, 0, 1)
  return p
}
const momiePrete = (autres: string[] = []) => {
  const p = partie(['seigneur-momie', ...autres])
  p.monstres[0].pv = seuil('seigneur-momie') + 1
  ronger(p, 0, 1)
  return p
}
const renforts = (p: Partie) => p.monstres.filter((m) => m.arrivee !== undefined)

describe('1. les renforts arrivent à la bonne phase, une seule fois', () => {
  it('liche : sous 65 % de ses PV, deux âmes-en-peine', () => {
    expect(PROFILS.liche.phases![0]).toMatchObject({ sous: 0.65, id: 'releve', invoque: { profil: 'ame-en-peine', nombre: 2 } })
    const q = finDeManche(lichePrete())
    expect(q.monstres.map((m) => m.profil)).toEqual(['liche', 'ame-en-peine', 'ame-en-peine'])
    expect(q.monstres[0].phase).toBe(1)
  })
  it('seigneur momie : sous 50 %, des momies', () => {
    expect(PROFILS['seigneur-momie'].phases![0]).toMatchObject({ sous: 0.5, id: 'sarcophages', invoque: { profil: 'momie' } })
    const q = finDeManche(momiePrete())
    expect(q.monstres.slice(1).every((m) => m.profil === 'momie')).toBe(true)
    expect(q.monstres.length).toBe(1 + PROFILS['seigneur-momie'].phases![0].invoque!.nombre)
  })
  it('juste au-dessus du seuil : rien', () => {
    const p = partie(['liche'])
    p.monstres[0].pv = seuil('liche') + 2
    ronger(p, 0, 1)
    expect(finDeManche(p).monstres).toHaveLength(1)
  })
  it('une seule fois : une blessure de plus, ou un boss soigné puis blessé, n’appelle personne', () => {
    let p = finDeManche(lichePrete())
    expect(p.monstres).toHaveLength(3)
    p.monstres[0].etats.ronge = { jusqua: null, valeur: 3, degats: 'force' }
    p = finDeManche(p)
    p.monstres[0].pv = p.monstres[0].pvMax
    p = finDeManche(p)
    p.monstres[0].pv = seuil('liche') + 1
    p = finDeManche(p)
    expect(p.monstres.filter((m) => m.profil === 'ame-en-peine')).toHaveLength(2)
  })
})

describe('2. de vrais monstres, sur le rang de leur profil', () => {
  it('PV pleins, CA, rang, attaques et états du profil', () => {
    const q = finDeManche(lichePrete())
    for (const m of renforts(q)) {
      const pr = PROFILS['ame-en-peine']
      expect(m).toMatchObject({ camp: 'monstres', profil: 'ame-en-peine', pv: pr.pv, pvMax: pr.pv, ca: pr.ca, rang: pr.rang, volontes: 0, opportunite: true })
    }
    expect(renforts(q).map((m) => m.id)).toEqual(['m1', 'm2'])
  })
  it('un profil invisible garde ses états de départ', () => {
    const profil = Object.values(PROFILS).find((x) => x.invisible && !x.phases)!
    PROFILS['test-appel'] = { ...PROFILS.ogre, id: 'test-appel', nom: 'Appeleur', phases: [{ sous: 0.5, id: 'furie', nom: 'Appel', invoque: { profil: profil.id, nombre: 1 } }] }
    try {
      const p = partie(['test-appel'])
      p.monstres[0].pv = seuil('test-appel') + 1
      ronger(p, 0, 1)
      expect(finDeManche(p).monstres[1].etats.invisible).toBeDefined()
    } finally {
      delete PROFILS['test-appel']
    }
  })
})

describe('3. ils n’agissent pas à la manche d’arrivée', () => {
  it('arrivée au début d’une manche (état rongé) : pas d’intention, puis une intention à la suivante', () => {
    let p = finDeManche(lichePrete())
    expect(p.manche).toBe(2)
    expect(renforts(p).map((m) => m.arrivee)).toEqual([2, 2])
    expect(renforts(p).every((m) => m.intention === null)).toBe(true)
    expect(p.journal.some((e) => e.auteur === 'm1' || e.auteur === 'm2')).toBe(false)
    delete p.monstres[0].etats.ronge
    p = finDeManche(p)
    expect(p.manche).toBe(3)
    expect(renforts(p).every((m) => m.intention !== null)).toBe(true)
  })
  it('arrivée à la fin de la manche (zone dangereuse) : même règle, et la zone ne les touche pas cette fois-ci', () => {
    // La zone de ronces blesse la liche (dégâts d'arme) à la fin de la manche.
    const p = partie(['liche'], { danger: { monstres: { arriere: 'ronces' } } })
    p.monstres[0].pv = seuil('liche') + 1
    const q = finDeManche(p)
    expect(q.monstres).toHaveLength(3)
    expect(q.monstres[1].arrivee).toBe(1)
    expect(q.monstres[1].pv).toBe(q.monstres[1].pvMax)
    // Arrivés à la manche 1, ils annoncent dès le début de la manche 2.
    expect(q.manche).toBe(2)
    expect(q.monstres[1].intention).not.toBeNull()
  })
  it('invoqué pendant le tour d’un héros (coup de carte) : pas d’intention, puis une intention à la manche suivante', () => {
    let trouve: Partie | undefined
    for (let graine = 1; graine <= 30 && !trouve; graine++) {
      const p = partie(['liche'], {}, graine)
      p.monstres[0].pv = seuil('liche') + 1
      const q = agir(p, { type: 'base', heros: p.heros[0].id, cible: 'm0' })
      if (q.monstres.length > 1) trouve = q
    }
    expect(trouve, 'aucune graine ne touche la liche').toBeDefined()
    expect(trouve!.manche).toBe(1)
    expect(renforts(trouve!).map((m) => [m.arrivee, m.intention])).toEqual([[1, null], [1, null]])
    expect(finDeManche(trouve!).monstres.slice(1).every((m) => m.intention !== null)).toBe(true)
  })
  it('un renfort ne frappe pas en attaque d’opportunité à la manche où il arrive', () => {
    const p = partie(['momie'])
    expect(menace(p)).toBe(p.monstres[0])
    p.monstres[0].arrivee = p.manche
    expect(menace(p)).toBeUndefined()
    p.monstres[0].arrivee = p.manche - 1
    expect(menace(p)).toBe(p.monstres[0])
  })
  it('un renfort sans intention n’est jamais joué', () => {
    const q = finDeManche(lichePrete())
    expect(q.heros[0].pv).toBe(q.heros[0].pvMax)
  })
})

describe('4. le journal et l’écran', () => {
  it('une ligne après la ligne de phase, avec le nombre et les noms', () => {
    const q = finDeManche(lichePrete())
    const t = textes(q)
    const i = t.indexOf('Liche relève les morts.')
    expect(i).toBeGreaterThan(0)
    expect(t[i + 1]).toBe('2 renforts arrivent : Âme-en-peine 1, Âme-en-peine 2.')
    expect(q.journal[i + 1]).toMatchObject({ cle: 'journal.invoque', params: { n: 2, liste: 'c:m1,m2' } })
    expect(texteEvenement(q.journal[i + 1], q, 'en')).toBe('2 reinforcements arrive: Wraith 1, Wraith 2.')
    expect(texteEvenement(q.journal[i], q, 'en')).toBe('Lich raises the dead.')
  })
  it('le seigneur momie : sa phrase et ses momies', () => {
    const q = finDeManche(momiePrete())
    const t = textes(q)
    expect(t).toContain('Des sarcophages s’ouvrent autour de Seigneur momie.')
    expect(t.some((x) => /^\d+ renforts arrivent : Momie 1, Momie 2/.test(x))).toBe(true)
  })
  it('l’événement connaît les PV des renforts, pour rejouer la scène', () => {
    const q = finDeManche(lichePrete())
    const e = q.journal.find((x) => x.cle === 'journal.invoque')!
    expect(e.pvs.m1).toBe(PROFILS['ame-en-peine'].pv)
    expect(e.pvs.m2).toBe(PROFILS['ame-en-peine'].pv)
    expect(q.journal.find((x) => x.cle === 'journal.phase.releve')!.pvs.m1).toBeUndefined()
  })
  it('un seul renfort : « 1 renfort arrive »', () => {
    const p = lichePrete(['gobelin', 'gobelin', 'gobelin', 'gobelin', 'gobelin', 'gobelin'])
    const q = finDeManche(p)
    expect(textes(q).some((x) => x.startsWith('1 renfort arrive : Âme-en-peine'))).toBe(true)
  })
})

describe('5. au plus 8 monstres debout', () => {
  const gobelins = (n: number) => Array<string>(n).fill('gobelin')
  it('une seule place : un seul renfort arrive', () => {
    const q = finDeManche(lichePrete(gobelins(6)))
    expect(q.monstres.filter(debout)).toHaveLength(MONSTRES_MAX)
    expect(renforts(q)).toHaveLength(1)
  })
  it('aucune place : le journal le dit', () => {
    const q = finDeManche(lichePrete(gobelins(7)))
    expect(q.monstres).toHaveLength(8)
    expect(textes(q)).toContain('Il n’y a plus de place : aucun renfort n’arrive.')
    expect(texteEvenement(q.journal.find((e) => e.cle === 'journal.invoque.aucun')!, q, 'en')).toBe('There is no room left: no reinforcement arrives.')
  })
  it('les monstres vaincus ne comptent pas', () => {
    const p = lichePrete(gobelins(7))
    p.monstres[1].pv = 0
    p.monstres[2].pv = 0
    const q = finDeManche(p)
    expect(renforts(q)).toHaveLength(2)
    expect(q.monstres.filter(debout)).toHaveLength(8)
    expect(q.monstres).toHaveLength(10)
  })
})

describe('6. noms avec exemplaire', () => {
  it('« Âme-en-peine » seule, puis numérotée dès qu’il y en a deux', () => {
    const q = finDeManche(lichePrete())
    expect(q.monstres.slice(1).map((m) => m.nom)).toEqual(['Âme-en-peine 1', 'Âme-en-peine 2'])
  })
  it('un monstre déjà là sans numéro reçoit le 1 ; les lignes déjà écrites suivent', () => {
    const p = lichePrete(['ame-en-peine'])
    expect(p.monstres[1].nom).toBe('Âme-en-peine')
    p.journal.push({ genre: 'info', texte: 'Âme-en-peine récupère 3 PV.', cle: 'journal.soin', params: { c: 'c:m1', n: 3 }, pvs: {} })
    const q = finDeManche(p)
    expect(q.monstres.slice(1).map((m) => m.nom)).toEqual(['Âme-en-peine 1', 'Âme-en-peine 2', 'Âme-en-peine 3'])
    expect(textes(q)).toContain('Âme-en-peine 1 récupère 3 PV.')
    expect(textes(q)).not.toContain('Âme-en-peine récupère 3 PV.')
  })
  it('un seul renfort pour un profil déjà présent : le monstre présent devient « 1 »', () => {
    const q = finDeManche(lichePrete(['ame-en-peine', 'gobelin', 'gobelin', 'gobelin', 'gobelin', 'gobelin']))
    expect(q.monstres.filter((m) => m.profil === 'ame-en-peine').map((m) => m.nom)).toEqual(['Âme-en-peine 1', 'Âme-en-peine 2'])
  })
  it('en anglais, les noms suivent', () => {
    const q = finDeManche(lichePrete())
    const en = vueCombat(vueScene('en', q) as never)
    expect(en).toContain('Wraith 1')
    expect(en).toContain('Wraith 2')
  })
})

describe('7. la victoire demande que tout le monde soit tombé', () => {
  it('boss vaincu, renforts vivants : le combat continue', () => {
    let p = finDeManche(lichePrete())
    p.monstres[0].pv = 0
    p = finDeManche(p)
    expect(p.phase).toBe('heros')
    expect(p.monstres.slice(1).every(debout)).toBe(true)
  })
  it('renforts et boss tombés : victoire', () => {
    const p = finDeManche(lichePrete())
    for (const m of p.monstres) m.pv = 0
    p.monstres[2].pv = 1
    delete p.monstres[0].etats.ronge
    p.monstres[2].etats.ronge = { jusqua: null, valeur: 5, degats: 'force' }
    const q = finDeManche(p)
    expect(q.phase).toBe('victoire')
  })
})

describe('8. cas limites', () => {
  it('couvert du rang : il compte', () => {
    const q = finDeManche(lichePrete([], { monstres: { avant: 'muret' } }))
    expect(q.terrain!.monstres!.avant).toBe('muret')
    expect(renforts(q).every((m) => m.rang === 'avant')).toBe(true)
  })
  it('un renfort arrivé sur le rang du piège ne change pas de rang', () => {
    const q = finDeManche(lichePrete([], { piegeMonstres: 'avant' }))
    expect(renforts(q).every((m) => m.rang === 'avant')).toBe(true)
    expect(textes(q).some((x) => x.includes('fosse') || x.includes('piège'))).toBe(false)
  })
  it('coup qui franchit deux seuils : les invocations et phases arrivent dans l’ordre', () => {
    const p = partie(['liche'])
    p.monstres[0].pv = 10
    ronger(p, 0, 1)
    const q = finDeManche(p)
    const cles = q.journal.map((e) => e.cle).filter((c) => c?.startsWith('journal.phase.') || c?.startsWith('journal.invoque'))
    expect(cles).toEqual(['journal.phase.releve', 'journal.invoque', 'journal.phase.phylactere'])
    expect(q.monstres).toHaveLength(3)
  })
  it('deux seigneurs momies : chacun invoque une fois', () => {
    const p = partie(['seigneur-momie', 'seigneur-momie'])
    for (const i of [0, 1]) {
      p.monstres[i].pv = seuil('seigneur-momie') + 1
      ronger(p, i, 1)
    }
    const q = finDeManche(p)
    const n = PROFILS['seigneur-momie'].phases![0].invoque!.nombre
    expect(q.monstres).toHaveLength(2 + 2 * n)
    expect(q.monstres.filter((m) => m.profil === 'momie').map((m) => m.nom)).toEqual(Array.from({ length: 2 * n }, (_, i) => `Momie ${i + 1}`))
  })
  it('boss banni ou endormi qui passe le seuil : invoque quand même s’il est blessé', () => {
    const p = lichePrete()
    p.monstres[0].etats.endormi = { jusqua: null }
    // Le sommeil cesse à la blessure ; la phase commence.
    expect(finDeManche(p).monstres).toHaveLength(3)
  })
  it('boss banni : pas de blessure rongée, donc pas d’invocation', () => {
    const p = lichePrete()
    p.monstres[0].etats.banni = { jusqua: null }
    expect(finDeManche(p).monstres).toHaveLength(1)
  })
})

describe('9. rejeu, graine, sauvegarde', () => {
  it('la même partie donne le même journal, et l’invocation ne tire aucune carte du destin', () => {
    const a = finDeManche(lichePrete())
    const b = finDeManche(lichePrete())
    expect(a).toEqual(b)
    // Même suite de cartes du destin, avec ou sans invocation : aucune n'est tirée par elle.
    const sans = partie(['liche'])
    sans.monstres[0].pv = seuil('liche') + 5
    ronger(sans, 0, 1)
    const c = finDeManche(sans)
    expect(c.monstres).toHaveLength(1)
    expect(a.destin).toEqual(c.destin)
  })
  it('rejouer ce combat repart de la liste de départ, sans les renforts', () => {
    const depart = ['liche']
    const p = nouvellePartie([nouvelleFiche('magicien', 20)], depart, 1)
    expect(p.monstres).toHaveLength(1)
    expect(p.monstres[0].arrivee).toBeUndefined()
  })
  it('un combat enregistré avant ce ticket se relit tel quel', () => {
    const p = partie(['liche', 'ame-en-peine'])
    const vieux = JSON.parse(JSON.stringify(p)) as Partie
    for (const m of vieux.monstres) expect('arrivee' in m).toBe(false)
    const q = finDeManche(vieux)
    expect(q.manche).toBe(2)
    expect(q.monstres).toHaveLength(2)
  })
  it('une sauvegarde d’avant, avec une liche déjà en phylactère (phase 1), garde ses effets et n’invoque pas après coup', () => {
    const p = partie(['liche'])
    // Ce que l'ancien code enregistrait : phase 1 = le phylactère, sans le marqueur `invocations`.
    p.monstres[0].phase = 1
    p.monstres[0].pv = 100
    const { invocations: _, ...ancienne } = p
    const stockage = JSON.stringify({ partie: ancienne })
    vi.stubGlobal('localStorage', { getItem: () => stockage, setItem: () => {} })
    const lue = charger().partie!
    expect(lue.monstres[0].phase).toBe(2)
    expect(caActuelle(lue.monstres[0])).toBe(22)
    expect(attaquesDe(lue.monstres[0]).at(-1)!.nom).toBe('Terreur')
    // Relue une seconde fois (la partie enregistrée porte le marqueur) : rien ne bouge.
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ partie: lue }), setItem: () => {} })
    expect(charger().partie!.monstres[0].phase).toBe(2)
    ronger(lue, 0, 1)
    expect(finDeManche(lue).monstres).toHaveLength(1)
  })
  it('une sauvegarde en cours de partie avec des renforts continue', () => {
    let p = finDeManche(lichePrete())
    p = JSON.parse(JSON.stringify(p)) as Partie
    delete p.monstres[0].etats.ronge
    p = finDeManche(p)
    expect(p.manche).toBe(3)
    expect(renforts(p).every((m) => m.intention !== null)).toBe(true)
  })
})

describe('10. texte et affichage en français et en anglais', () => {
  it('étiquette « Invoqué » sur la figure des renforts, pas sur le boss', () => {
    const q = finDeManche(lichePrete())
    const fr = figureDe('fr', q, 'm1')
    const en = figureDe('en', q, 'm1')
    expect(fr).toContain('Invoqué')
    expect(fr).toContain(', invoqué')
    expect(en).toContain('Summoned')
    expect(en).toContain(', summoned')
    expect(en.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/Âme-en-peine \d/, '')).not.toMatch(/Invoqué|invoqué/)
    expect(figureDe('fr', q, 'm0')).not.toContain('Invoqué')
  })
  it('infobulle du boss : la phase et le mot « invoque »', () => {
    const p = partie(['liche'])
    expect(bulle('figure|m0', vue(p), reglages('fr'))).toContain('Phase 2 : Les morts se relèvent, sous 65 % des PV, invoque 2 × Âme-en-peine')
    const en = bulle('figure|m0', vue(p), reglages('en'))!
    expect(en).toContain('Phase 2: The Dead Rise, below 65% of HP, summons 2 × Wraith')
    const m = partie(['seigneur-momie'])
    expect(bulle('figure|m0', vue(m), reglages('fr'))).toContain('Phase 2 : Sarcophages ouverts, sous 50 % des PV, invoque')
  })
  it('le texte anglais n’a aucun mot français', () => {
    const q = finDeManche(lichePrete())
    for (const e of q.journal.filter((x) => x.cle === 'journal.phase.releve' || x.cle === 'journal.invoque')) expect(texteEvenement(e, q, 'en')).not.toMatch(FRANCAIS)
    const m = finDeManche(momiePrete())
    for (const e of m.journal.filter((x) => x.cle === 'journal.phase.sarcophages' || x.cle === 'journal.invoque')) expect(texteEvenement(e, m, 'en')).not.toMatch(FRANCAIS)
    expect(texteFrancais(q, { cle: 'journal.invoque', params: { n: 2, liste: 'c:m1,m2' } })).toBe('2 renforts arrivent : Âme-en-peine 1, Âme-en-peine 2.')
  })
  it('les règles en bref expliquent le principe', () => {
    expect(vueRegles('fr')).toContain('Invoqué')
    expect(vueRegles('en')).toContain('Summoned')
    expect(vueRegles('en')).not.toContain('Invoqué')
  })
  it('pendant la scène, un renfort n’apparaît qu’à l’événement qui l’invoque', () => {
    const q = finDeManche(lichePrete())
    const avant = q.journal.find((e) => e.cle === 'journal.phase.releve')!
    const apres = q.journal.find((e) => e.cle === 'journal.invoque')!
    expect(vueCombat(vueScene('fr', q, { scene: avant }) as never)).not.toContain('data-id="m1"')
    expect(vueCombat(vueScene('fr', q, { scene: apres }) as never)).toContain('data-id="m1"')
  })
})

describe('11. seuls la guenaude verte, la liche et le seigneur momie invoquent', () => {
  it('aucun autre profil n’invoque, et aucun profil invoqué n’invoque', () => {
    const invocateurs = MONSTRES.filter((m) => m.phases?.some((f) => f.invoque)).map((m) => m.id).sort()
    expect(invocateurs).toEqual(['green-hag', 'liche', 'seigneur-momie'])
    for (const m of MONSTRES) for (const f of m.phases ?? []) {
      if (!f.invoque) continue
      expect(PROFILS[f.invoque.profil], f.id).toBeDefined()
      expect(PROFILS[f.invoque.profil].phases?.some((x) => x.invoque) ?? false).toBe(false)
      expect(f.invoque.nombre).toBeGreaterThan(0)
    }
  })
  it('les phases restent dans l’ordre des seuils décroissants', () => {
    for (const m of MONSTRES) {
      const s = (m.phases ?? []).map((f) => f.sous)
      expect(s).toEqual([...s].sort((a, b) => b - a))
    }
  })
})

describe('12. parties complètes de l’IA contre chaque boss', () => {
  for (const boss of ['liche', 'seigneur-momie']) {
    it(`${boss} : l’IA finit plusieurs parties, et les renforts arrivent`, () => {
      let invoques = 0
      for (const graine of [1, 2, 3, 4]) {
        let p = nouvellePartie(CLASSES_DEPART.map((c) => nouvelleFiche(c, 17)), [boss], graine)
        for (let i = 0; p.phase === 'heros' || p.phase === 'reaction'; i++) {
          if (i > 3000) throw new Error('partie sans fin')
          p = agir(p, choisir(p))
          expect(p.monstres.filter(debout).length).toBeLessThanOrEqual(MONSTRES_MAX)
          expect(new Set(p.monstres.map((m) => m.id)).size).toBe(p.monstres.length)
        }
        invoques += renforts(p).length
      }
      expect(invoques).toBeGreaterThan(0)
    })
  }
})

// Ticket #74 : boss en plusieurs phases (vampire, liche, dragon rouge ancien).
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, apercu, attaquesDe, caActuelle, caContre, nouvellePartie, phasesCommencees, texteFrancais } from '../src/moteur/combat'
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { MONSTRES, PROFILS, RENCONTRES } from '../src/moteur/monstres'
import { CARTES } from '../src/moteur/cartes'
import type { Evenement, Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { nomPhase } from '../src/ui/noms'
import { vueRegles } from '../src/ui/regles'
import { texteEvenement } from '../src/ui/textes-journal'
import { vueCombat } from '../src/ui/combat'
import { figureDe } from './langue-figure.rendu'
import { reglages, vue } from './langue-heros-bulle.rendu'
import type { Terrain } from '../src/moteur/terrain'

/** Un mot qu'on ne doit pas lire dans un texte anglais. */
const FRANCAIS = /[àâäçéèêëîïôöùûüœ]|\b(?:le|la|les|une?|des|du|de|et|ou|au|aux|sur|avec|sans|dans|pour|qui|que|est|PV|manche|puissance|dégâts|héros|mêlée|sauvegarde|attaque|attaques|entre|furie|forme|brume|phylactère|puise)\b/i

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

// Deux profils de test : deux phases d'un coup, et une phase qui rend presque tout.
PROFILS['test-deux-phases'] = {
  ...PROFILS.ogre, id: 'test-deux-phases', nom: 'Colosse', pv: 100,
  phases: [{ sous: 0.5, id: 'furie', nom: 'Furie', ca: 1 }, { sous: 0.25, id: 'brume', nom: 'Forme de brume', ca: 2 }],
}
PROFILS['test-soin'] = { ...PROFILS.ogre, id: 'test-soin', nom: 'Revenant', pv: 100, phases: [{ sous: 0.5, id: 'phylactere', nom: 'Phylactère', soin: 0.9 }] }
// La liche du ticket #74 : sa seule phase d'alors (le phylactère), sans l'invocation du ticket #76.
PROFILS['test-liche'] = { ...PROFILS.liche, id: 'test-liche', phases: PROFILS.liche.phases!.filter((f) => f.id === 'phylactere') }
afterAll(() => {
  delete PROFILS['test-liche']
  delete PROFILS['test-deux-phases']
  delete PROFILS['test-soin']
})

const seuil = (id: string, i = 0) => Math.floor(PROFILS[id].phases![i].sous * PROFILS[id].pv)

function partie(monstres: string[], terrain: Terrain = {}, graine = 1): Partie {
  const p = nouvellePartie([nouvelleFiche('magicien', 20)], monstres, graine, terrain)
  p.heros[0].pv = p.heros[0].pvMax = 9999
  Object.assign(p.heros[0], { main: [], pioche: [], defausse: [] })
  for (const m of p.monstres) m.intention = null
  return p
}
/** Le monstre `i` est rongé : à la fin de la manche, il perd `valeur` PV (de force, que personne ne résiste). */
function ronger(p: Partie, i: number, valeur: number) {
  p.monstres[i].etats.ronge = { jusqua: null, valeur, degats: 'force' }
}
const finDeManche = (p: Partie) => agir(p, { type: 'fin' })
const textes = (p: Partie) => p.journal.map((e) => e.texte)
const lignesPhase = (p: Partie) => p.journal.filter((e) => e.cle?.startsWith('journal.phase.'))

describe('1. la phase commence au seuil, une seule fois', () => {
  it('juste au-dessus du seuil : rien ; au seuil ou en dessous : la phase commence', () => {
    const p = partie(['vampire'])
    p.monstres[0].pv = seuil('vampire') + 2
    ronger(p, 0, 1)
    expect(finDeManche(p).monstres[0].phase).toBeUndefined()
    const q = partie(['vampire'])
    q.monstres[0].pv = seuil('vampire') + 1
    ronger(q, 0, 1)
    expect(finDeManche(q).monstres[0].phase).toBe(1)
  })
  it('au-dessous du seuil, la phase commence à la blessure, quelle que soit la taille du coup', () => {
    const p = partie(['dragon-rouge-ancien'])
    p.monstres[0].pv = seuil('dragon-rouge-ancien') - 10
    ronger(p, 0, 10)
    const q = finDeManche(p)
    expect(q.monstres[0].phase).toBe(1)
    expect(phasesCommencees(q.monstres[0]).map((f) => f.id)).toEqual(['furie'])
  })
  it('une seule fois par combat : une deuxième blessure ne la relance pas', () => {
    let p = partie(['dragon-rouge-ancien'])
    p.monstres[0].pv = 200
    ronger(p, 0, 5)
    p = finDeManche(p)
    expect(lignesPhase(p)).toHaveLength(1)
    p = finDeManche(p)
    p = finDeManche(p)
    expect(lignesPhase(p)).toHaveLength(1)
    expect(p.monstres[0].phase).toBe(1)
  })
})

describe('2. le journal écrit une ligne, après la ligne de dégâts', () => {
  it('« Dragon rouge ancien entre en furie. » suit « perd N PV. »', () => {
    const p = partie(['dragon-rouge-ancien'])
    p.monstres[0].pv = seuil('dragon-rouge-ancien') + 3
    ronger(p, 0, 3)
    const q = finDeManche(p)
    const t = textes(q)
    const i = t.indexOf('Dragon rouge ancien entre en furie.')
    expect(i).toBeGreaterThan(0)
    expect(t[i - 1]).toBe('Dragon rouge ancien perd 3 PV.')
    expect(q.journal[i]).toMatchObject({ cle: 'journal.phase.furie', params: { c: 'c:m0' }, cible: 'm0' })
    expect(texteFrancais(q, { cle: q.journal[i].cle!, params: q.journal[i].params })).toBe('Dragon rouge ancien entre en furie.')
  })
  it('un monstre vaincu par le coup n’entre pas dans une phase', () => {
    const p = partie(['liche'])
    p.monstres[0].pv = 5
    ronger(p, 0, 50)
    const q = finDeManche(p)
    expect(q.monstres[0].pv).toBe(0)
    expect(q.monstres[0].phase).toBeUndefined()
    expect(lignesPhase(q)).toHaveLength(0)
  })
})

describe('3. une blessure, d’où qu’elle vienne', () => {
  it('une carte de héros', () => {
    const p = partie(['vampire'])
    p.heros[0].main = [{ uid: 't1', carte: 'projectile' }]
    expect(CARTES.projectile.auto).toBeTruthy()
    p.monstres[0].pv = seuil('vampire') + 1
    const q = agir(p, { type: 'carte', heros: p.heros[0].id, uid: 't1', cible: p.monstres[0].id })
    expect(q.monstres[0].phase).toBe(1)
    expect(lignesPhase(q).map((e) => e.cle)).toEqual(['journal.phase.brume'])
  })
  it('une zone dangereuse', () => {
    // Le dragon est immunisé au feu : une zone de ronces (dégâts d'arme) le blesse.
    const r = partie(['dragon-rouge-ancien'], { danger: { monstres: { avant: 'ronces' } } })
    expect(r.monstres[0].rang).toBe('avant')
    r.monstres[0].pv = seuil('dragon-rouge-ancien') + 1
    const q = finDeManche(r)
    expect(q.monstres[0].pv).toBeLessThan(seuil('dragon-rouge-ancien') + 1)
    expect(q.monstres[0].phase).toBe(1)
    expect(textes(q).some((t) => t.startsWith('Rang de ronces : Dragon rouge ancien subit'))).toBe(true)
  })
  it('un piège caché côté monstres', () => {
    // Un monstre de l'avant à la moitié de ses PV recule sur le rang piégé : la fosse (2d6, au moins 2) passe le seuil de 40 %.
    PROFILS['test-piege'] = { ...PROFILS.ogre, id: 'test-piege', nom: 'Colosse', pv: 100, phases: [{ sous: 0.4, id: 'furie', nom: 'Furie' }] }
    try {
      const p = partie(['test-piege'], { piegeMonstres: 'arriere' })
      p.monstres[0].pv = 42
      const q = finDeManche(p)
      expect(textes(q).some((t) => t.startsWith('Piège !'))).toBe(true)
      expect(q.monstres[0].pv).toBeLessThanOrEqual(40)
      expect(q.monstres[0].phase).toBe(1)
    } finally {
      delete PROFILS['test-piege']
    }
  })
  it('l’état « rongé »', () => {
    const p = partie(['test-liche'])
    p.monstres[0].pv = seuil('test-liche') + 1
    ronger(p, 0, 1)
    expect(finDeManche(p).monstres[0].phase).toBe(1)
  })
  it('un coup qui franchit deux seuils d’un coup : les deux phases arrivent, dans l’ordre', () => {
    const p = partie(['test-deux-phases'])
    ronger(p, 0, 80)
    const q = finDeManche(p)
    expect(q.monstres[0].phase).toBe(2)
    expect(lignesPhase(q).map((e) => e.cle)).toEqual(['journal.phase.furie', 'journal.phase.brume'])
    expect(caActuelle(q.monstres[0])).toBe(PROFILS.ogre.ca + 3)
  })
  it('un boss banni, endormi ou étourdi qui passe sous le seuil entre dans la phase', () => {
    for (const etat of ['banni', 'endormi', 'etourdi'] as const) {
      const p = partie(['vampire'])
      p.monstres[0].etats[etat] = { jusqua: null }
      p.monstres[0].pv = seuil('vampire') + 1
      p.monstres[0].etats.ronge = { jusqua: null, valeur: 1, degats: 'force' }
      // Le banni n'est pas « présent » : la ronge ne l'atteint pas. Les autres états la laissent faire.
      const q = finDeManche(p)
      expect(q.monstres[0].phase ?? 0, etat).toBe(etat === 'banni' ? 0 : 1)
    }
  })
})

describe('4. PV rendus, CA et attaques de la phase', () => {
  it('la liche puise dans son phylactère : PV rendus, +2 CA, un sort de plus', () => {
    const p = partie(['test-liche'])
    const m = p.monstres[0]
    m.pv = seuil('test-liche') + 1
    ronger(p, 0, 1)
    expect(caActuelle(m)).toBe(20)
    const q = finDeManche(p)
    const l = q.monstres[0]
    expect(l.phase).toBe(1)
    expect(l.pv).toBe(seuil('test-liche') + Math.floor(0.1 * l.pvMax))
    expect(textes(q)).toContain(`Liche récupère ${Math.floor(0.1 * l.pvMax)} PV.`)
    expect(caActuelle(l)).toBe(22)
    expect(attaquesDe(l)).toHaveLength(PROFILS.liche.attaques.length + 1)
    expect(attaquesDe(l).at(-1)!.nom).toBe('Terreur')
  })
  it('les PV rendus ne dépassent jamais les PV max', () => {
    const p = partie(['test-soin'])
    p.monstres[0].pv = 51
    ronger(p, 0, 1)
    const q = finDeManche(p)
    // 50 PV après le coup, 90 % rendus (90 PV) : le plafond est à 100.
    expect(q.monstres[0].pv).toBe(100)
    expect(textes(q)).toContain('Revenant récupère 50 PV.')
    expect(q.monstres[0].phase).toBe(1)
  })
  it('boss soigné au-dessus du seuil : la phase reste, sans nouvelle phase', () => {
    let p = partie(['test-liche'])
    p.monstres[0].pv = seuil('test-liche') + 1
    ronger(p, 0, 1)
    p = finDeManche(p)
    delete p.monstres[0].etats.ronge
    p.monstres[0].pv = p.monstres[0].pvMax
    p = finDeManche(p)
    expect(p.monstres[0].phase).toBe(1)
    expect(caActuelle(p.monstres[0])).toBe(22)
    expect(lignesPhase(p)).toHaveLength(1)
  })
  it('la CA en plus compte dans caContre et dans l’aperçu des chances', () => {
    const p = partie(['test-liche'])
    const h = p.heros[0]
    const attaque = Object.values(CARTES).find((c) => c.id === 'base-magicien' || c.attaque)!
    const avant = apercu(p, h, attaque, p.monstres[0]).touche
    expect(caContre(p, p.monstres[0], false)).toBe(20)
    p.monstres[0].phase = 1
    expect(caContre(p, p.monstres[0], false)).toBe(22)
    const apres = apercu(p, h, attaque, p.monstres[0]).touche
    expect(apres).toBeLessThan(avant)
  })
  it('les attaques de phase se placent à la suite : indices, usages et épuisées ne bougent pas', () => {
    const p = partie(['dragon-rouge-ancien'])
    const m = p.monstres[0]
    const avant = attaquesDe(m).map((a) => a.nom)
    m.usages = { 2: 1 }
    m.epuisees = [1]
    m.pv = seuil('dragon-rouge-ancien') + 1
    ronger(p, 0, 1)
    const q = finDeManche(p)
    const d = q.monstres[0]
    expect(attaquesDe(d).slice(0, avant.length).map((a) => a.nom)).toEqual(avant)
    expect(attaquesDe(d)).toHaveLength(avant.length + 1)
    expect(attaquesDe(d)[3]).toMatchObject({ nom: 'Souffle de feu', poids: 4 })
    expect(attaquesDe(d)[3].recharge).toBeUndefined()
    expect(d.usages[2]).toBeGreaterThanOrEqual(0)
  })
  it('une intention déjà annoncée ne change pas ; la suivante peut choisir l’attaque de phase', () => {
    const p = partie(['dragon-rouge-ancien'])
    const m = p.monstres[0]
    m.intention = { attaque: 0, cible: p.heros[0].id }
    p.heros[0].main = [{ uid: 't1', carte: 'projectile' }]
    m.pv = seuil('dragon-rouge-ancien') + 1
    const q = agir(p, { type: 'carte', heros: p.heros[0].id, uid: 't1', cible: m.id })
    expect(q.monstres[0].phase).toBe(1)
    expect(q.monstres[0].intention).toEqual({ attaque: 0, cible: p.heros[0].id })
    // Sur plusieurs manches, le souffle de la furie est annoncé (poids fort, sans recharge).
    let r = partie(['dragon-rouge-ancien'], {}, 5)
    r.monstres[0].phase = 1
    let souffles = 0
    for (let i = 0; i < 12; i++) {
      r = finDeManche(r)
      if (r.monstres[0].intention?.attaque === 3) souffles++
    }
    expect(souffles).toBeGreaterThan(0)
  })
  it('la régénération du vampire : plus forte une fois en forme de brume', () => {
    const p = partie(['vampire'])
    p.monstres[0].pv = 50
    expect(finDeManche(p).monstres[0].pv).toBe(50)
    const q = partie(['vampire'])
    q.monstres[0].pv = 50
    q.monstres[0].phase = 1
    const r = finDeManche(q)
    expect(r.monstres[0].pv).toBe(70)
    expect(textes(r)).toContain('Vampire régénère 20 PV.')
  })
  it('la régénération d’un troll n’est pas changée', () => {
    const p = partie(['troll'])
    p.monstres[0].pv = 50
    expect(finDeManche(p).monstres[0].pv).toBe(65)
  })
})

describe('5. exemplaires, rejeu, vieilles sauvegardes', () => {
  it('deux exemplaires du même boss : chacun a sa phase', () => {
    const p = partie(['test-liche', 'test-liche'])
    p.monstres[1].pv = seuil('test-liche') + 1
    ronger(p, 1, 1)
    const q = finDeManche(p)
    expect(q.monstres[0].phase).toBeUndefined()
    expect(q.monstres[1].phase).toBe(1)
    expect(caActuelle(q.monstres[0])).toBe(20)
    expect(caActuelle(q.monstres[1])).toBe(22)
    expect(textes(q)).toContain('Liche 2 puise dans son phylactère.')
    const en = lignesPhase(q).map((e) => texteEvenement(e, q, 'en'))
    expect(en).toEqual(['Lich 2 draws on its phylactery.'])
  })
  it('la même partie rejouée donne le même journal', () => {
    const jouer = () => {
      let p = partie(['dragon-rouge-ancien'], {}, 9)
      p.monstres[0].pv = 300
      ronger(p, 0, 20)
      for (let i = 0; i < 4; i++) p = finDeManche(p)
      return JSON.stringify(p)
    }
    expect(jouer()).toBe(jouer())
  })
  it('un combat enregistré avant les phases se relit sans phase ; la phase vient à la prochaine blessure', () => {
    const p = partie(['vampire'])
    p.monstres[0].pv = 40
    delete p.monstres[0].phase
    expect(attaquesDe(p.monstres[0])).toBe(PROFILS.vampire.attaques)
    expect(caActuelle(p.monstres[0])).toBe(PROFILS.vampire.ca)
    expect(lignesPhase(p)).toHaveLength(0)
    ronger(p, 0, 1)
    const q = finDeManche(p)
    expect(q.monstres[0].phase).toBe(1)
  })
})

describe('6. les trois boss, et eux seuls', () => {
  it('seuils, noms et effets', () => {
    expect(PROFILS['dragon-rouge-ancien'].phases).toMatchObject([{ sous: 0.5, id: 'furie', nom: 'Furie' }])
    // Depuis le ticket #76, la liche a d'abord une phase d'invocation (sous 65 %), puis le phylactère du ticket #74.
    expect(PROFILS.liche.phases).toMatchObject([{ sous: 0.65, id: 'releve' }, { sous: 0.35, id: 'phylactere', nom: 'Phylactère', ca: 2 }])
    expect(PROFILS.liche.phases![1].soin).toBeGreaterThan(0)
    expect(PROFILS.vampire.phases).toMatchObject([{ sous: 0.5, id: 'brume', nom: 'Forme de brume' }])
    expect(PROFILS.vampire.phases![0].regeneration).toBeGreaterThan(PROFILS.vampire.regeneration ?? 0)
  })
  it('aucun autre profil n’a de phases', () => {
    expect(MONSTRES.filter((m) => m.phases).map((m) => m.id).sort()).toEqual(['balor', 'dragon-blanc-adulte', 'dragon-blanc-ancien', 'dragon-rouge-adulte', 'dragon-rouge-ancien', 'golem-fer', 'green-hag', 'liche', 'marilith', 'seigneur-momie', 'vampire'])
  })
  it('les phases sont dans l’ordre des seuils décroissants', () => {
    for (const m of MONSTRES) {
      const s = (m.phases ?? []).map((f) => f.sous)
      expect(s).toEqual([...s].sort((a, b) => b - a))
    }
  })
  it('rencontres prêtes : chaque boss est dans l’un de leurs paliers', () => {
    const noyaux = RENCONTRES.flatMap((r) => r.paliers.flatMap((x) => x.noyaux.flat()))
    for (const id of ['vampire', 'liche', 'dragon-rouge-ancien']) expect(noyaux, id).toContain(id)
  })
})

describe('7. texte et affichage en français et en anglais', () => {
  const NOMS = { furie: ['Furie', 'Fury'], phylactere: ['Phylactère', 'Phylactery'], brume: ['Forme de brume', 'Mist Form'], releve: ['Les morts se relèvent', 'The Dead Rise'], sarcophages: ['Sarcophages ouverts', 'Open Sarcophagi'], blizzard: ['Blizzard', 'Blizzard'], fureur: ['Fureur', 'Blazing Rage'], givre: ['Givre', 'Frost'], danse: ['Danse des lames', 'Dance of Blades'], embrasement: ['Embrasement', 'Conflagration'], forge: ['Cœur de forge', 'Forge Heart'], chaudron: ['Chaudron de la mare', 'Pond Cauldron'] }
  it('chaque phase a un nom français et un nom anglais sans mot français', () => {
    for (const m of MONSTRES) for (const f of m.phases ?? []) {
      expect(nomPhase(f, 'fr')).toBe(NOMS[f.id as keyof typeof NOMS][0])
      expect(nomPhase(f, 'en')).toBe(NOMS[f.id as keyof typeof NOMS][1])
      expect(nomPhase(f, 'en')).not.toMatch(FRANCAIS)
    }
  })
  it('chaque ligne de journal : français puis anglais sans mot français', () => {
    const attendu: Record<string, [string, string]> = {
      furie: ['Dragon rouge ancien entre en furie.', 'Ancient Red Dragon flies into a fury.'],
      phylactere: ['Liche puise dans son phylactère.', 'Lich draws on its phylactery.'],
      brume: ['Vampire prend sa forme de brume.', 'Vampire takes its mist form.'],
    }
    for (const [boss, id] of [['dragon-rouge-ancien', 'furie'], ['liche', 'phylactere'], ['vampire', 'brume']]) {
      const p = partie([boss])
      // La liche a deux phases : on vise le seuil de la phase testée.
      p.monstres[0].pv = seuil(boss, PROFILS[boss].phases!.findIndex((f) => f.id === id)) + 1
      ronger(p, 0, 1)
      const q = finDeManche(p)
      const e = lignesPhase(q).find((x) => x.cle === `journal.phase.${id}`) as Evenement
      expect(e.cle).toBe(`journal.phase.${id}`)
      expect(texteEvenement(e, q, 'fr')).toBe(attendu[id][0])
      expect(texteEvenement(e, q, 'en')).toBe(attendu[id][1])
      expect(texteEvenement(e, q, 'en')).not.toMatch(FRANCAIS)
    }
  })
  it('étiquette « Phase 2 · Furie » sur la figure, en français et en anglais', () => {
    const p = partie(['dragon-rouge-ancien'])
    expect(figureDe('fr', p, 'm0')).not.toContain('Phase 2')
    p.monstres[0].phase = 1
    const fr = figureDe('fr', p, 'm0')
    const en = figureDe('en', p, 'm0')
    expect(fr).toContain('Phase 2 · Furie')
    expect(fr).toContain(', phase 2 : Furie')
    expect(en).toContain('Phase 2 · Fury')
    expect(en).toContain(', phase 2: Fury')
    expect(en).not.toContain('Furie')
  })
  it('infobulle : la liste des phases avec seuil et nom, sans le détail des effets', () => {
    const cas: [string, string, string][] = [
      ['dragon-rouge-ancien', 'Phase 2 : Furie, sous 50 % des PV', 'Phase 2: Fury, below 50% of HP'],
      ['liche', 'Phase 3 : Phylactère, sous 35 % des PV', 'Phase 3: Phylactery, below 35% of HP'],
      ['vampire', 'Phase 2 : Forme de brume, sous 50 % des PV', 'Phase 2: Mist Form, below 50% of HP'],
    ]
    for (const [boss, fr, en] of cas) {
      const p = partie([boss])
      expect(bulle('figure|m0', vue(p), reglages('fr'))).toContain(fr)
      const b = bulle('figure|m0', vue(p), reglages('en'))!
      expect(b).toContain(en)
      // Pas le détail des effets : la ligne de phase ne dit ni PV rendus ni CA.
      expect(new RegExp(`${en.slice(0, 8)}[^<]*`).exec(b)![0]).toBe(en)
      expect(new RegExp(`${fr.slice(0, 8)}[^<]*`).exec(bulle('figure|m0', vue(p), reglages('fr'))!)![0]).toBe(fr)
    }
  })
  it('l’infobulle et l’examen listent l’attaque de phase à la suite, une fois la phase commencée', () => {
    const p = partie(['liche'])
    const avant = bulle('figure|m0', vue(p), reglages('fr'))!
    expect(avant).not.toContain('Terreur')
    expect(vueCombat({ ...vue(p), examine: 'm0' } as never)).not.toContain('Terreur')
    p.monstres[0].phase = 2
    p.monstres[0].intention = { attaque: PROFILS.liche.attaques.length, cible: p.heros[0].id }
    const apres = bulle('figure|m0', vue(p), reglages('fr'))!
    expect(apres).toContain('Prochain coup :</b> Terreur (sort)')
    expect(bulle('figure|m0', vue(p), reglages('en'))!).toContain('Fear (spell)')
    for (const langue of ['fr', 'en'] as const) expect(vueCombat({ ...vue(p), examine: 'm0', langue } as never)).toContain(langue === 'fr' ? 'Terreur (sort)' : 'Fear (spell)')
  })
  it('les règles en bref expliquent le principe', () => {
    expect(vueRegles('fr')).toContain('Boss en plusieurs phases')
    expect(vueRegles('en')).toContain('Bosses with several phases')
    expect(vueRegles('en')).not.toContain('plusieurs')
    expect(vueRegles('en')).not.toContain('seuil')
  })
})

describe('8. parties complètes contre chaque boss', () => {
  const nPhases = (p: Partie) => p.monstres.reduce((s, m) => s + (m.phase ?? 0), 0)
  for (const boss of ['vampire', 'liche', 'dragon-rouge-ancien']) {
    it(`${boss} : l’IA finit plusieurs parties, sans PV hors bornes`, () => {
      let commencees = 0
      for (const graine of [1, 2, 3, 4, 5, 6]) {
        let p = nouvellePartie(CLASSES_DEPART.map((c) => nouvelleFiche(c, 17)), [boss], graine)
        for (let i = 0; p.phase === 'heros' || p.phase === 'reaction'; i++) {
          if (i > 3000) throw new Error('partie sans fin')
          p = agir(p, choisir(p))
          for (const m of p.monstres) {
            expect(m.pv).toBeLessThanOrEqual(m.pvMax)
            expect(m.phase ?? 0).toBeLessThanOrEqual(PROFILS[boss].phases!.length)
          }
        }
        expect(['victoire', 'defaite']).toContain(p.phase)
        commencees += nPhases(p)
      }
      expect(commencees).toBeGreaterThan(0)
    })
  }
})

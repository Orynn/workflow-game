import { describe, expect, it } from 'vitest'
import { BASES, CARTES } from '../src/moteur/cartes'
import { agir, apercu, cibleReelle, issueReaction, nouvellePartie, refus, refusCarte } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import { reactionAuto } from '../src/moteur/reflexes'
import type { AttaqueMonstre, Classe, Partie } from '../src/moteur/types'
import { SRD } from '../src/import/srd'
import { ICONES } from '../src/ui/icones'
import { trouver } from '../src/ui/accueil'

const FINI = ['victoire', 'defaite']

/** Mains et pioches vides ; destin choisi, la première valeur sort en premier. */
function partie(classes: Classe[], monstres: string[], destin: { heros?: number[]; monstres?: number[] } = {}, niveau = 9): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, niveau)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], traits: [], resistances: [] })
  p.destin = { heros: [...(destin.heros ?? [])].reverse(), monstres: [...(destin.monstres ?? [])].reverse() }
  return p
}
const numero = (id: string, f: (a: AttaqueMonstre) => boolean) => {
  const i = PROFILS[id].attaques.findIndex(f)
  if (i < 0) throw new Error(`Attaque introuvable : ${id}`)
  return i
}
const donner = (p: Partie, i: number, carte: string) => {
  p.heros[i].main.push({ uid: `t-${carte}`, carte })
  return { heros: p.heros[i].id, uid: `t-${carte}` }
}
const textes = (p: Partie) => p.journal.map((e) => e.texte).join('\n')

describe('monstres du SRD', () => {
  it('sont tous là, avec leur classe d’armure, leurs points de vie et leur puissance', () => {
    expect(Object.keys(SRD.monstres)).toHaveLength(331)
    expect(new Set(MONSTRES.map((m) => m.srd))).toEqual(new Set(Object.keys(SRD.monstres)))
    for (const m of MONSTRES) expect({ srd: m.srd, ca: m.ca, pv: m.pv, fp: m.fp }).toEqual({ srd: m.srd, ...(SRD.monstres as Record<string, object>)[m.srd] })
    expect(new Set(MONSTRES.map((m) => m.id)).size).toBe(MONSTRES.length)
    expect(new Set(MONSTRES.map((m) => m.nom)).size).toBe(MONSTRES.length)
  })
  it('tiennent le compte annoncé dans la documentation', () => {
    const parNom = new Map(MONSTRES.map((m) => [m.srd, m]))
    const l = [...parNom.values()]
    expect({ simplifies: l.filter((m) => m.simplifie).length, desarmes: l.filter((m) => !m.attaques.length).map((m) => m.srd) }).toEqual({ simplifies: 0, desarmes: ['Seahorse', 'Shrieker Fungus'] })
  })
  it('ont des attaques complètes et cohérentes', () => {
    for (const m of MONSTRES) {
      expect(ICONES[m.icone], m.icone).toBeTruthy()
      expect(m.type, m.srd).toBeTruthy()
      expect(m.xp, m.srd).toBeGreaterThan(0)
      expect(Object.values(m.sauvegardes).every(Number.isFinite)).toBe(true)
      for (const a of [...m.attaques, ...(m.explosion ? [m.explosion] : [])]) {
        const ou = `${m.srd}, ${a.nom}`
        expect(ICONES[a.icone], `${ou} : ${a.icone}`).toBeTruthy()
        expect([a.des, a.plus, a.bonus, a.nombre, a.poids].every(Number.isFinite), ou).toBe(true)
        expect(a.nombre, ou).toBeGreaterThanOrEqual(1)
        if (a.soutien || a.rang || a.zone || a.protege || a.leve || a.dissipe) expect(a.des, ou).toBe(0)
        else if (a.type === 'soutien') expect(a.des, ou).toBeGreaterThan(0)
        else expect(a.des + a.plus > 0 || !!a.surTouche || !!a.prise || !!a.antennes || !!a.possession, ou).toBe(true)
        if (a.type === 'souffle' && !a.sauvegarde && !a.tenu) expect(a.magie, ou).toBe(true)
        if (a.type !== 'souffle') expect(a.sauvegarde, ou).toBeUndefined()
      }
    }
  })
  it.each(MONSTRES.map((m) => [m.nom, m.id]))('%s se bat jusqu’au bout', (_, id) => {
    const niveau = Math.min(20, 1 + Math.floor(Math.sqrt(PROFILS[id].xp / 40)))
    for (let g = 0; g < 3; g++) {
      let p = nouvellePartie((['guerrier', 'clerc', 'magicien'] as Classe[]).map((c) => nouvelleFiche(c, niveau)), [id, id], g)
      for (let i = 0; !FINI.includes(p.phase); i++) {
        if (i > 2500) throw new Error('partie sans fin')
        p = agir(p, choisir(p))
        for (const c of [...p.heros, ...p.monstres]) if (!Number.isInteger(c.pv) || c.pv < 0 || c.pv > c.pvMax) throw new Error(`PV de ${c.nom} : ${c.pv}`)
      }
      expect(textes(p)).not.toMatch(/undefined|NaN/)
    }
  })
})

describe('capacités des monstres', () => {
  it('un pouvoir à cible unique ne touche qu’un héros, et une réussite l’évite', () => {
    const i = numero('behir', (a) => a.type === 'souffle' && !!a.seul)
    for (const [de, blesse] of [[1, true], [20, false]] as const) {
      const p = partie(['guerrier', 'barbare'], ['behir'], { heros: [de] })
      p.monstres[0].intention = { attaque: i, cible: 'barbare' }
      const q = agir(p, { type: 'fin' })
      expect(q.heros[0].pv).toBe(q.heros[0].pvMax)
      expect(q.heros[1].pv < q.heros[1].pvMax).toBe(blesse)
      expect(!!q.heros[1].etats.etreint).toBe(blesse)
    }
  })
  it('un pouvoir de contact ne vise que l’avant', () => {
    const p = partie(['guerrier', 'magicien'], ['behir'])
    p.monstres[0].intention = { attaque: numero('behir', (a) => !!a.proche), cible: 'magicien' }
    expect(cibleReelle(p, p.monstres[0])!.id).toBe('guerrier')
  })
  it('un sort limité ne sert pas plus de fois que prévu', () => {
    const i = numero('mage', (a) => a.fois === 1)
    let p = partie(['guerrier'], ['mage'], {}, 20)
    p.monstres[0].usages = { [i]: 1 }
    for (let k = 0; k < 40; k++) {
      expect(p.monstres[0].intention?.attaque).not.toBe(i)
      p.heros[0].pv = p.heros[0].pvMax
      p = agir(p, { type: 'fin' })
    }
  })
  it('un soigneur soigne le plus blessé, et seulement s’il y a un blessé', () => {
    const i = numero('priest', (a) => a.type === 'soutien' && a.des > 0)
    let p = partie(['guerrier'], ['priest', 'ogre'])
    for (let k = 0; k < 15; k++) {
      expect(p.monstres[0].intention!.attaque).not.toBe(i)
      p.heros[0].pv = p.heros[0].pvMax
      p = agir(p, { type: 'fin' })
    }
    p.monstres[1].pv = 10
    p.monstres[0].intention = { attaque: i, cible: 'guerrier' }
    p = agir(p, { type: 'fin' })
    expect(p.monstres[1].pv).toBe(18)
  })
  it('un monstre invisible se révèle en frappant, sauf s’il l’est toujours', () => {
    const p = partie(['guerrier'], ['imp', 'invisible-stalker'])
    expect(p.monstres.every((m) => m.etats.invisible)).toBe(true)
    expect(apercu(p, p.heros[0], BASES.guerrier!, p.monstres[0]).contre).toContain('cible invisible')
    const q = agir(p, { type: 'fin' })
    expect(q.monstres[0].etats.invisible).toBeUndefined()
    expect(q.monstres[1].etats.invisible).toBeTruthy()
  })
  it('une parade dévie une seule touche par manche, et l’aperçu le sait', () => {
    const p = partie(['guerrier'], ['knight'], { heros: [12, 12, 12, 12] }, 5)
    p.heros[0].mods.for = 3 // +6 : 18 contre CA 18, dévié par +2
    const q = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })
    expect(q.journal.filter((e) => e.genre === 'attaque').map((e) => e.resultat)).toEqual(['effleure', 'touche'])
  })
  it('la chance des attaques suivantes tient compte de la parade', () => {
    const p = partie(['guerrier'], ['archmage'], {}, 5)
    delete p.monstres[0].etats.invisible
    let touches = 0
    const n = 4000
    for (let g = 0; g < n; g++) {
      const q = structuredClone(p)
      q.graine = g * 7919 + 1
      const coups = agir(q, { type: 'base', heros: 'guerrier', cible: 'm0' }).journal.filter((e) => e.genre === 'attaque')
      touches += Number(['touche', 'critique'].includes(coups[1].resultat!))
    }
    expect(Math.abs(apercu(p, p.heros[0], BASES.guerrier!, p.monstres[0]).suite - touches / n)).toBeLessThan(0.05)
  })
  it('toucher en mêlée une créature de feu brûle, une fois par carte', () => {
    const p = partie(['guerrier'], ['fire-elemental'], { heros: [15, 15, 15] }, 11)
    const q = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })
    expect(q.heros[0].pvMax - q.heros[0].pv).toBe(5)
  })
  it('une explosion frappe les héros à l’avant quand le monstre tombe', () => {
    const p = partie(['guerrier', 'magicien'], ['magmin', 'ogre'], { heros: [15, 1, 1] }, 5)
    p.monstres[0].pv = 1
    const q = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })
    expect(q.heros[0].pvMax - q.heros[0].pv).toBe(7)
    expect(q.heros[1].pv).toBe(q.heros[1].pvMax)
  })
  it('un héros effrayé ou maudit se bat moins bien, sans perdre son tour', () => {
    const p = partie(['guerrier'], ['ogre'])
    const avant = apercu(p, p.heros[0], BASES.guerrier!, p.monstres[0])
    p.heros[0].etats.maudit = { jusqua: null }
    expect(apercu(p, p.heros[0], BASES.guerrier!, p.monstres[0]).touche).toBeLessThan(avant.touche)
    p.heros[0].etats.effraye = { jusqua: 9 }
    expect(apercu(p, p.heros[0], BASES.guerrier!, p.monstres[0]).contre).toContain('effrayé')
    expect(refus(p, { type: 'base', heros: 'guerrier', cible: 'm0' })).toBeNull()
  })
  it('un monstre désarmé n’empêche pas de jouer', () => {
    const p = partie(['guerrier'], ['shrieker-fungus', 'seahorse'])
    expect(p.monstres.every((m) => m.intention === null)).toBe(true)
    const q = agir(p, { type: 'fin' })
    expect(q.manche).toBe(2)
    expect(q.heros[0].pv).toBe(q.heros[0].pvMax)
  })
})

describe('conversion depuis le SRD', () => {
  const des = (id: string, i = 0) => PROFILS[id].attaques[i]
  it('joue l’élan à part des dégâts du coup : dégâts en plus et chute, valeurs du SRD', () => {
    expect(des('triceratops')).toMatchObject({ nombre: 2, des: 13, plus: 6, si: [{ quand: 'elan', des: 9, chute: true }] })
    expect(des('triceratops').surTouche).toBeUndefined()
    expect(PROFILS.triceratops.simplifie).toBeUndefined()
    // Sans dégâts en plus : seulement la chute. Avec une autre formule de dés : la différence des moyennes.
    expect(des('elephant').si).toEqual([{ quand: 'elan', des: 0, chute: true }])
    expect(des('giant-seahorse').si).toEqual([{ quand: 'elan', des: 2 }])
  })
  it('joue l’élan de l’allosaure et du sanglier-garou : les attaques qui le portent sont gardées', () => {
    expect(PROFILS.allosaurus.simplifie ?? []).not.toContain('Charge')
    expect(PROFILS.wereboar.simplifie ?? []).not.toContain('Charge')
    expect(PROFILS.allosaurus.attaques.find((a) => a.nom === 'Griffes')?.si).toEqual([{ quand: 'elan', des: 0, chute: true, suite: 0 }])
    expect(PROFILS.wereboar.attaques.find((a) => a.si)?.si).toEqual([{ quand: 'elan', des: 7, chute: true }])
  })
  it('garde les sorts à recharge et les attaques de remplacement à effet', () => {
    expect(PROFILS['pit-fiend'].attaques.find((a) => a.nom === 'Boule de feu')).toMatchObject({ niveau: 5, des: 35, recharge: 0.5 })
    expect(PROFILS['dragon-turtle'].attaques.some((a) => a.nombre === 3 && a.surTouche?.etat === 'aTerre')).toBe(true)
  })
  it('sépare les trois rugissements du sphinx, un usage chacun', () => {
    const cris = PROFILS['sphinx-of-valor'].attaques.filter((a) => a.nom === 'Rugissement')
    expect(cris.map((a) => [a.fois, a.des, a.sauvegarde?.carac, a.surTouche?.etat])).toEqual([[1, 0, 'sag', 'effraye'], [1, 0, 'sag', 'entrave'], [1, 44, 'con', 'aTerre']])
  })
  it('un effet qui n’arrive qu’à 0 PV n’est pas appliqué avant', () => {
    expect(des('phase-spider').surTouche).toBeUndefined()
  })
})

describe('contre la magie', () => {
  const boule = () => numero('mage', (a) => a.nom === 'Boule de feu')
  const mage = (destin: { heros?: number[]; monstres?: number[] } = {}, niveau = 9) => {
    const p = partie(['guerrier', 'magicien'], ['mage'], destin, niveau)
    p.monstres[0].intention = { attaque: boule(), cible: 'magicien' }
    return p
  }
  it('Contresort arrête un sort quand le monstre rate sa sauvegarde', () => {
    const p = mage({ monstres: [1] })
    const o = donner(p, 1, 's-counterspell')
    const q = agir(p, { type: 'fin' })
    expect(q).toMatchObject({ phase: 'reaction', attente: { sort: true } })
    const r = agir(q, { type: 'reagir', ...o })
    expect(r.heros.every((h) => h.pv === h.pvMax)).toBe(true)
    expect(r.monstres[0].usages[boule()] ?? 0).toBe(0)
    expect(r.heros[1].emplacements[2]).toBe(p.heros[1].emplacements[2] - 1)
    expect(r.manche).toBe(2)
  })
  it('le sort part si le monstre résiste ou si on laisse faire', () => {
    for (const resiste of [true, false]) {
      const p = mage({ monstres: [20], heros: [2, 2, 2] })
      const o = donner(p, 1, 's-counterspell')
      const q = agir(p, { type: 'fin' })
      const r = agir(q, resiste ? { type: 'reagir', ...o } : { type: 'laisser' })
      expect(r.heros[1].pv).toBeLessThan(r.heros[1].pvMax)
      expect(r.monstres[0].usages[boule()]).toBe(1)
    }
  })
  it('ne se propose pas contre une attaque ordinaire, et marche en réaction automatique', () => {
    const p = partie(['magicien'], ['ogre'])
    donner(p, 0, 's-counterspell')
    expect(agir(p, { type: 'fin' }).phase).not.toBe('reaction')
    const q = mage()
    donner(q, 1, 's-counterspell')
    const s = agir(q, { type: 'fin' })
    expect(reactionAuto(s, ['magicien'])).toMatchObject({ type: 'reagir', auto: true })
    expect(issueReaction(s, s.attente!, s.heros[1], CARTES['s-counterspell']).degats).toBe(0)
  })
  it('une pierre d’absorption annule d’office un sort qui ne vise que son porteur', () => {
    const f = { ...nouvelleFiche('guerrier', 9), objets: ['ioun-stone-absorption'] }
    const p = nouvellePartie([f], ['night-hag', 'mage'], 1)
    const uid = [...p.heros[0].main, ...p.heros[0].pioche].find((c) => CARTES[c.carte].reaction?.contresort)!
    Object.assign(p.heros[0], { main: [uid], pioche: [] })
    p.monstres[0].intention = { attaque: numero('night-hag', (a) => a.nom === 'Projectile magique'), cible: 'guerrier' }
    p.monstres[1].intention = null
    const q = agir(p, { type: 'fin' })
    expect(q.phase).toBe('reaction')
    expect(agir(q, { type: 'reagir', heros: 'guerrier', uid: uid.uid }).heros[0].pv).toBe(p.heros[0].pv)
    // Une boule de feu vise une zone : la pierre n'y peut rien.
    p.monstres[0].intention = null
    p.monstres[1].intention = { attaque: boule(), cible: 'guerrier' }
    expect(agir(p, { type: 'fin' }).phase).not.toBe('reaction')
  })
  it('ne se propose pas contre un sort déjà arrêté par un champ', () => {
    const p = mage()
    donner(p, 1, 's-counterspell')
    p.heros[1].etats.globe = { jusqua: null }
    expect(agir(p, { type: 'fin' }).phase).not.toBe('reaction')
  })
  it('laisser passer un sort ne fait pas tirer deux fois la confusion', () => {
    let partis = 0
    let annonces = 0
    for (let g = 0; g < 300; g++) {
      const p = mage()
      p.graine = g * 7919 + 1
      donner(p, 1, 's-counterspell')
      p.monstres[0].etats.confus = { jusqua: null }
      const q = agir(p, { type: 'fin' })
      if (q.phase !== 'reaction') continue
      annonces++
      partis += agir(q, { type: 'laisser' }).monstres[0].usages[boule()] ?? 0
    }
    expect(annonces).toBeGreaterThan(30)
    expect(partis).toBe(annonces)
  })
  it('les cartes contre la magie se refusent quand aucun ennemi n’en use', () => {
    const p = partie(['magicien'], ['loup'], {}, 17)
    for (const c of ['s-silence', 's-globe-of-invulnerability', 's-antimagic-field', 's-mind-blank']) expect(refusCarte(p, p.heros[0], CARTES[c]), c).toMatch(/Aucun ennemi/)
    const q = partie(['magicien'], ['mage'], {}, 17)
    for (const c of ['s-silence', 's-globe-of-invulnerability', 's-antimagic-field']) expect(refusCarte(q, q.heros[0], CARTES[c]), c).toBeNull()
  })
  it('une résistance au froid ne réduit que la part de froid d’une grêle', () => {
    const id = MONSTRES.find((m) => m.attaques.some((a) => a.nom === 'Tempête de grêle'))!.id
    const i = numero(id, (a) => a.nom === 'Tempête de grêle')
    const a = PROFILS[id].attaques[i]
    const p = partie(['guerrier'], [id], { heros: [1] }, 8)
    p.heros[0].resistances = ['froid']
    p.monstres[0].intention = { attaque: i, cible: 'guerrier' }
    const q = agir(p, { type: 'fin' })
    // Le sort d'abord ; un coup légendaire peut suivre.
    expect(q.journal.find((e) => e.genre === 'degats' && e.cible === 'guerrier')?.montant).toBe(Math.floor(a.des - a.element!.des! / 2))
  })
  it('le silence empêche les sorts annoncés, puis le monstre fait autre chose', () => {
    const p = mage()
    p.monstres[0].etats.silence = { jusqua: null }
    let q = agir(p, { type: 'fin' })
    expect(q.heros.every((h) => h.pv === h.pvMax)).toBe(true)
    for (let k = 0; k < 12 && !FINI.includes(q.phase); k++) {
      expect(PROFILS.mage.attaques[q.monstres[0].intention!.attaque].magie).toBeUndefined()
      for (const h of q.heros) h.pv = h.pvMax
      q = agir(q, { type: 'fin' })
    }
  })
  it('le globe arrête les sorts de niveau 5 au plus, le champ antimagie tous les sorts', () => {
    for (const [etat, id, nom, protege] of [['globe', 'mage', 'Boule de feu', true], ['globe', 'archmage', 'Cône de froid', false], ['antimagie', 'archmage', 'Cône de froid', true]] as const) {
      const p = partie(['guerrier'], [id], {}, 15)
      p.heros[0].etats[etat] = { jusqua: null }
      p.monstres[0].intention = { attaque: numero(id, (a) => a.nom === nom), cible: 'guerrier' }
      const q = agir(p, { type: 'fin' })
      expect(q.heros[0].pv === q.heros[0].pvMax, `${etat}, ${nom}`).toBe(protege)
    }
  })
  it('sous le champ antimagie, un héros ne lance plus de sorts mais frappe encore', () => {
    const p = partie(['magicien'], ['ogre'], {}, 15)
    const o = donner(p, 0, 'boule-feu')
    p.heros[0].etats.antimagie = { jusqua: null }
    expect(refus(p, { type: 'carte', ...o, cible: 'm0' })).toMatch(/antimagie/)
  })
  it('un esprit fermé ignore les charmes et les dégâts psychiques', () => {
    const p = partie(['guerrier'], ['succubus', 'dryad'], { heros: [1, 1, 1] })
    p.heros[0].etats.esprit = { jusqua: null }
    p.monstres[0].intention = { attaque: numero('succubus', (a) => a.nom === 'Baiser drainant'), cible: 'guerrier' }
    p.monstres[1].intention = { attaque: numero('dryad', (a) => !!a.surTouche?.charme), cible: 'guerrier' }
    const q = agir(p, { type: 'fin' })
    expect(q.heros[0].pv).toBe(q.heros[0].pvMax)
    expect(q.heros[0].etats.gene).toBeUndefined()
  })
  it('Délivrance des malédictions lève la malédiction d’une momie', () => {
    const p = partie(['clerc'], ['momie'])
    const o = donner(p, 0, 's-remove-curse')
    expect(refus(p, { type: 'carte', ...o, cible: 'clerc' })).not.toBeNull()
    p.heros[0].etats.maudit = { jusqua: null }
    expect(agir(p, { type: 'carte', ...o, cible: 'clerc' }).heros[0].etats.maudit).toBeUndefined()
  })
})

describe('recherche de monstres', () => {
  const noms = (texte: string, type = '', force = '') => trouver({ texte, type, force }).map((m) => m.srd)
  it('ignore les accents et la casse, et connaît le nom anglais', () => {
    expect(noms('GEANT feu')).toContain('Fire Giant')
    expect(noms('beholder')).toEqual([])
    expect(noms('owlbear')).toEqual(['Owlbear'])
  })
  it('filtre par famille et par puissance, du plus faible au plus fort', () => {
    const l = trouver({ texte: '', type: 'dragon', force: '17 et plus' })
    expect(l.length).toBeGreaterThan(5)
    expect(l.every((m) => m.type === 'dragon' && m.xp >= 18000)).toBe(true)
    expect(l.map((m) => m.xp)).toEqual([...l.map((m) => m.xp)].sort((a, b) => a - b))
    const tranches = ['0 à 1/2', '1 à 4', '5 à 10', '11 à 16', '17 et plus'].reduce((s, f) => s + noms('', '', f).length, 0)
    expect(tranches).toBe(MONSTRES.length)
  })
})

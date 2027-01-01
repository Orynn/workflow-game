import { describe, expect, it } from 'vitest'
import { BASES, CARTES, paquetDe } from '../src/moteur/cartes'
import { agir, apercu, carteDe, nouvellePartie } from '../src/moteur/combat'
import { CLASSES, normaliser, nouvelleFiche, suivreConseils } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { MONSTRES } from '../src/moteur/monstres'
import { DONS, donsDe, ESPECES, HISTORIQUES } from '../src/moteur/origines'
import type { Classe, Fiche, Partie } from '../src/moteur/types'
import { SRD, donDuNom, especeDuNom, historiqueDuNom } from '../src/import/srd'

function partie(f: Partial<Fiche> & { classe: Classe }, niveau: number, main: string[] = [], monstres = ['ogre', 'ogre']): Partie {
  const p = nouvellePartie([{ ...nouvelleFiche(f.classe, niveau), ...f }, { ...nouvelleFiche('guerrier', niveau), id: 'ami' }], monstres, 1)
  p.heros[0].main = main.map((carte, i) => ({ uid: `t${i}`, carte }))
  p.heros[1].main = []
  p.heros[0].rang = 'avant'
  p.heros.forEach((h) => { h.pv = h.pvMax = 400 })
  p.monstres.forEach((m) => { m.pv = m.pvMax = 900; m.intention = null })
  return p
}
const jouer = (p: Partie, uid: string, cible?: string): Partie => agir(p, { type: 'carte', heros: p.heros[0].id, uid, cible })
const base = (p: Partie, cible = 'm0'): Partie => agir(p, { type: 'base', heros: p.heros[0].id, cible })
const forcer = (p: Partie, heros: number[], monstres: number[] = Array(20).fill(1)) => { p.destin = { heros: [...heros].reverse(), monstres: [...monstres].reverse() }; return p }
const attaque = (p: Partie, i: number, cible: string) => { p.monstres[0].intention = { attaque: i, cible }; let q = agir(p, { type: 'fin' }); while (q.phase === 'reaction') q = agir(q, { type: 'laisser' }); return q }
const perdu = (p: Partie, i = 0) => p.monstres[i].pvMax - p.monstres[i].pv

describe('origines du SRD', () => {
  it('couvre toutes les espèces et lignées, tous les historiques et tous les dons', () => {
    for (const e of SRD.especes) {
      const l = Object.values(ESPECES).filter((x) => x.srd === e.nom)
      expect(l.length, e.nom).toBe(Math.max(1, e.lignees.length))
      for (const n of l) if (n.lignee && e.nom !== 'Goliath') expect(e.lignees.join()).toContain(n.lignee)
    }
    expect(Object.values(HISTORIQUES).map((x) => x.srd).sort()).toEqual([...SRD.historiques].sort())
    expect([...new Set(Object.values(DONS).map((x) => x.srd))].sort()).toEqual([...SRD.dons].sort())
  })
  it('chaque carte annoncée existe', () => {
    for (const x of [...Object.values(ESPECES), ...Object.values(DONS)]) for (const id of x.cartes ?? []) expect(CARTES[id], id).toBeDefined()
  })
  it('l’historique donne son don ; une faveur épique attend le niveau 19', () => {
    expect(donsDe({ niveau: 3, historique: 'soldat', dons: ['prouesse', 'sauvagerie'] })).toEqual(['sauvagerie'])
    expect(donsDe({ niveau: 19, dons: ['prouesse'] })).toEqual(['prouesse'])
  })
  it('retire ce qui n’existe pas d’une fiche relue', () => {
    const f = normaliser({ ...nouvelleFiche('guerrier'), espece: 'toString', historique: 'x', dons: ['prouesse', 'vigilant', 'vigilant', 'y'] })
    expect([f.espece, f.historique, f.dons]).toEqual([undefined, undefined, ['vigilant']])
  })
  it('n’ajoute pas un sort mineur qui est déjà l’attaque de base', () => {
    const ids = (classe: Classe) => paquetDe({ classe, niveau: 1, dons: ['initie-magicien'] }).map((c) => c.id).filter((id) => id.startsWith('o-'))
    expect(ids('magicien')).toEqual(['o-magic-missile'])
    expect(ids('guerrier')).toEqual(['o-fire-bolt', 'o-magic-missile'])
  })
  it('un nain a 1 PV de plus par niveau quand la fiche suit les conseils', () => {
    const f = nouvelleFiche('guerrier', 5)
    expect(suivreConseils(f, { ...f, espece: 'nain' }).pvMax).toBe(f.pvMax + 5)
    const e = nouvelleFiche('ensorceleur', 5)
    expect(suivreConseils(e, { ...e, niveau: 6 }).pvMax).toBe(nouvelleFiche('ensorceleur', 6).pvMax)
  })
})

describe('espèces en combat', () => {
  it('résistance : seule la part élémentaire est divisée', () => {
    // Le cri de guerre du géant (ticket #231) lui donnerait l'avantage : on le compte déjà joué pour ne mesurer que la résistance.
    const subi = (espece: string | undefined, monstre: string, i: number) => {
      const p = partie({ classe: 'guerrier', espece }, 5, [], [monstre])
      for (const m of p.monstres) m.criEpuise = true
      return 400 - attaque(forcer(p, Array(9).fill(1), [18]), i, 'guerrier').heros[0].pv
    }
    // Hache de givre : 22 de dés dont 9 de froid, et 6.
    expect(subi(undefined, 'geant-givre', 0)).toBe(2 * 28)
    expect(subi('drakeide-blanc', 'geant-givre', 0)).toBe(2 * 23)
    expect(subi('drakeide-rouge', 'geant-givre', 0)).toBe(2 * 28)
    expect(subi('drakeide-rouge', 'jeune-dragon-rouge', 1)).toBe(Math.floor(subi(undefined, 'jeune-dragon-rouge', 1) / 2))
  })
  it('la Rage n’arrête que la part physique', () => {
    const p = partie({ classe: 'barbare' }, 5, ['rage'], ['geant-givre'])
    expect(400 - attaque(forcer(jouer(p, 't0'), Array(9).fill(1), [18]), 0, 'barbare').heros[0].pv).toBe(2 * Math.floor(28 - 19 / 2))
  })
  it('souffle draconique : élément de l’ancêtre, DD de Constitution', () => {
    const p = partie({ classe: 'magicien', espece: 'drakeide-rouge' }, 5, ['o-souffle'], ['geant-feu', 'ogre', 'ogre'])
    expect(carteDe(p.heros[0], CARTES['o-souffle']).sauvegarde).toMatchObject({ degats: 'feu', des: 11 })
    const q = jouer(forcer(p, [10], [1, 1, 1]), 't0', 'm1')
    expect([0, 1, 2].map((i) => perdu(q, i))).toEqual([0, 11, 11])
    // DD 8 + 2 de Constitution + 3 de maîtrise = 13, contre -1 en Dextérité.
    expect(q.journal.find((e) => e.genre === 'sauvegarde')!.destin!.contre).toBe(13)
    expect(q.heros[0].magie).toBeUndefined()
  })
  it('un sort d’espèce ne coûte rien et prend la meilleure caractéristique mentale', () => {
    const p = partie({ classe: 'guerrier', espece: 'tieffelin-infernal', mods: { for: 3, dex: 1, con: 2, int: 0, sag: 1, cha: 4 } }, 5, ['o-fire-bolt'])
    const q = jouer(forcer(p, [10, 10]), 't0', 'm0')
    expect(q.journal.find((e) => e.genre === 'attaque')!.destin!.bonus).toBe(4 + 3)
    expect(perdu(q)).toBe(11)
    expect(apercu(p, p.heros[0], CARTES['o-fire-bolt'], p.monstres[0]).degats).toBe(11)
  })
  it('halfelin : le 1 est remplacé, et la chance affichée reste exacte', () => {
    const p = partie({ classe: 'guerrier', espece: 'halfelin' }, 1)
    expect(base(forcer(structuredClone(p), [1, 15])).journal.find((e) => e.genre === 'attaque')!.destin!.gardee).toBe(15)
    forcer(p, [1, 2, 3, 19])
    // Sans le 1, trois cartes : seul le 19 touche ; le 1 rejoue sur ces trois cartes.
    const a = apercu(p, p.heros[0], BASES.guerrier, p.monstres[0])
    expect(a.touche).toBeCloseTo(1 / 4 + (1 / 4) * (1 / 3))
  })
  it('gnome : avantage aux sauvegardes mentales seulement ; nain : contre l’empoisonnement', () => {
    const tirees = (espece: string, sauvegarde: 'sag' | 'con', etat: 'entrave' | 'empoisonne') => {
      const p = partie({ classe: 'guerrier', espece }, 5, [], ['bleme'])
      const s = { etat, duree: 1, sauvegarde: { carac: sauvegarde, dd: 10 } } as const
      const pr = MONSTRES.find((m) => m.id === 'bleme')!.attaques[1]
      const avant = pr.surTouche
      pr.surTouche = s
      try { return attaque(forcer(p, Array(20).fill(9), [18]), 1, 'guerrier').journal.find((e) => e.genre === 'sauvegarde' && e.params?.contre !== 'w:puanteur')!.destin!.tirees.length } finally { pr.surTouche = avant }
    }
    expect(tirees('gnome-forets', 'sag', 'entrave')).toBe(2)
    expect(tirees('gnome-forets', 'con', 'entrave')).toBe(1)
    expect(tirees('nain', 'con', 'empoisonne')).toBe(2)
    expect(tirees('nain', 'con', 'entrave')).toBe(1)
  })
  it('orc : une seule chute évitée', () => {
    const p = partie({ classe: 'guerrier', espece: 'orc' }, 3)
    p.heros[0].pv = 1
    const q = attaque(forcer(p, Array(9).fill(10), [18]), 0, 'guerrier')
    expect(q.heros[0].pv).toBe(1)
    expect(attaque(forcer(q, Array(9).fill(10), [18]), 0, 'guerrier').heros[0].pv).toBe(0)
  })
  it('goliath du givre : dégâts et ralentissement à la prochaine touche, une fois', () => {
    const p = jouer(partie({ classe: 'guerrier', espece: 'goliath-givre' }, 1, ['o-gel']), 't0')
    const prevu = apercu(p, p.heros[0], BASES.guerrier, p.monstres[0]).degats
    const q = base(forcer(p, [15]))
    expect(perdu(q)).toBe(prevu)
    expect(q.monstres[0].etats.ralenti).toBeDefined()
    expect(q.heros[0].etats.geant).toBeUndefined()
  })
  it('goliath des tempêtes : la riposte ne demande pas de sauvegarde', () => {
    let p = partie({ classe: 'guerrier', espece: 'goliath-tempetes' }, 1, ['o-tonnerre'])
    p.monstres[0].intention = { attaque: 0, cible: 'guerrier' }
    p = agir(forcer(p, [10], [18]), { type: 'fin' })
    expect(p.phase).toBe('reaction')
    expect(perdu(agir(p, { type: 'reagir', heros: 'guerrier', uid: 't0' }))).toBe(4)
  })
})

describe('dons en combat', () => {
  const degats = (dons: string[], classe: Classe = 'guerrier', carte = BASES[classe]) => { const p = partie({ classe, dons }, 1); return apercu(p, p.heros[0], carte, p.monstres[0]) }
  it('sauvagerie martiale : une fois par manche', () => {
    expect(degats(['sauvagerie']).degats).toBe(degats([]).degats + 1)
    const q = base(forcer(partie({ classe: 'guerrier', dons: ['sauvagerie'] }, 5), [15, 15]))
    expect(perdu(q)).toBe(9 + 8)
  })
  it('styles de combat', () => {
    const tir = (dons: string[]) => { const p = partie({ classe: 'rodeur', dons }, 1); p.heros[0].rang = 'arriere'; return apercu(p, p.heros[0], BASES.rodeur, p.monstres[0]).touche }
    expect(tir(['archerie']) - tir([])).toBeCloseTo(0.1)
    const lourde = CARTES['frappe-lourde']
    expect(degats(['deux-mains'], 'guerrier', lourde).degats).toBeGreaterThanOrEqual(degats([], 'guerrier', lourde).degats)
    expect(degats(['deux-armes'], 'roublard', CARTES['seconde-lame']).degats).toBe(degats([], 'roublard', CARTES['seconde-lame']).degats + 3)
  })
  it('prouesse martiale : la première attaque manquée touche', () => {
    const p = partie({ classe: 'magicien', dons: ['prouesse'] }, 19)
    expect(apercu(p, p.heros[0], BASES.magicien, p.monstres[0]).touche).toBeCloseTo(1)
    expect(base(forcer(p, [1])).journal.find((e) => e.genre === 'attaque')!.resultat).toBe('touche')
  })
  it('vigilant pioche une carte de plus', () => {
    const main = (dons: string[]) => nouvellePartie([{ ...nouvelleFiche('guerrier'), dons }], ['ogre'], 1).heros[0].main.length
    expect([main([]), main(['vigilant'])]).toEqual([6, 7])
  })
  it('voyage dimensionnel : reculer n’expose à rien', () => {
    const recul = (dons: string[]) => agir(partie({ classe: 'guerrier', dons }, 19), { type: 'rang', heros: 'guerrier' }).journal.filter((e) => e.genre === 'attaque').length
    expect([recul([]), recul(['voyage'])]).toEqual([1, 0])
  })
})

it('chaque espèce et chaque don vont au bout d’un combat', () => {
  const niveau = 19
  for (const [i, espece] of Object.keys(ESPECES).entries()) for (const don of [Object.keys(DONS)[i % 18], Object.keys(DONS)[(i + 9) % 18]]) for (const n of [3, niveau]) {
    const f = { ...nouvelleFiche(CLASSES[i % 12], n), espece, dons: [don], historique: Object.keys(HISTORIQUES)[i % 4] }
    let p = nouvellePartie([f, { ...f, id: 'b' }], n === 3 ? ['ogre', 'loup'] : ['geant-feu', 'jeune-dragon-blanc'], i)
    for (let k = 0; p.phase === 'heros' || p.phase === 'reaction'; k++) {
      if (k > 3000) throw new Error(`${espece} ${don} : partie sans fin`)
      p = agir(p, choisir(p))
    }
    expect(p.journal.filter((e) => /undefined|NaN/.test(e.texte))).toEqual([])
  }
})

describe('noms des feuilles', () => {
  it.each([
    ['Human', '', 'humain', true], ['Naine', '', 'nain', true], ['High Elf', '', 'elfe-haut', true], ['Drow', '', 'elfe-drow', true], ['Elf', '* Elven Lineage\nWood Elf', 'elfe-sylvestre', true],
    ['Dragonborn', '', 'drakeide-noir', false], ['Red Dragonborn', '', 'drakeide-rouge', true], ['Tiefling', 'Fiendish Legacy: Infernal', 'tieffelin-infernal', true],
  ])('%s', (nom, texte, id, sure) => { expect(especeDuNom(nom, texte)).toEqual({ id, sure }) })
  it('ignore ce qui n’est pas du SRD', () => { expect([especeDuNom('Aasimar', ''), historiqueDuNom('Artisan'), donDuNom('Tough')]).toEqual([undefined, undefined, undefined]) })
  it('historiques et dons', () => { expect([historiqueDuNom('Soldat'), historiqueDuNom('Sage'), donDuNom('Alert'), donDuNom('Magic Initiate (Wizard)'), donDuNom('Magic Initiate')]).toEqual(['soldat', 'sage', 'vigilant', 'initie-magicien', 'initie-clerc']) })
})

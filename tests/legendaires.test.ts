// Ticket #205 : chaque monstre légendaire joue ses propres actions légendaires du SRD, au lieu de répéter son attaque principale.
import { describe, expect, it } from 'vitest'
import { actionsLegendaires, agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Partie, ProfilMonstre } from '../src/moteur/types'
import { texteEvenement } from '../src/ui/textes-journal'
import { particularites } from '../src/ui/combat'
import { nomAttaque } from '../src/ui/noms'

/** Le héros encaisse tout : CA 1, des milliers de PV. Les jets des monstres sont à 12. */
function partie(monstres: string[], graine = 1, ca = 1): Partie {
  const p = nouvellePartie([nouvelleFiche('guerrier', 9)], monstres, graine)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca, pv: 5000, pvMax: 5000, traits: [], resistances: [] })
  p.destin = { heros: [], monstres: Array<number>(60).fill(12) }
  return p
}
const fin = (p: Partie) => agir(p, { type: 'fin' })
const actions = (p: Partie) => p.journal.filter((e) => e.cle === 'journal.legendaire.action' || e.cle === 'journal.legendaire.soin')
const noms = (p: Partie) => actions(p).map((e) => String(e.params!.x))

describe('actions légendaires : le tirage', () => {
  it('un dragon rouge joue trois actions parmi les siennes, jamais le même sort deux fois par manche', () => {
    for (let graine = 1; graine <= 30; graine++) {
      const l = noms(fin(partie(['dragon-rouge-adulte'], graine)))
      expect(l.length).toBe(3)
      for (const sort of ['Rayons de feu', 'Présence impérieuse']) expect(l.filter((x) => x.endsWith(`|${sort}`)).length).toBeLessThanOrEqual(1)
    }
  })
  it('chaque action du dragon sort un jour, et le journal donne son nom', () => {
    const vus = new Set<string>()
    for (let graine = 1; graine <= 40; graine++) for (const x of noms(fin(partie(['dragon-rouge-adulte'], graine)))) vus.add(x.split('|')[1])
    expect([...vus].sort()).toEqual(['Bond', 'Présence impérieuse', 'Rayons de feu'])
    const p = fin(partie(['dragon-rouge-adulte'], 1))
    expect(p.journal.some((e) => /action légendaire : (Bond|Rayons de feu|Présence impérieuse)\./.test(e.texte))).toBe(true)
    expect(texteEvenement(actions(p)[0], p, 'en')).toMatch(/legendary action: (Pounce|Fiery Rays|Commanding Presence)\./)
  })
  it('même graine, même combat : le tirage se rejoue à l’identique', () => {
    const a = fin(partie(['dragon-rouge-adulte', 'aboleth'], 7))
    const b = fin(partie(['dragon-rouge-adulte', 'aboleth'], 7))
    expect(a.journal.map((e) => e.texte)).toEqual(b.journal.map((e) => e.texte))
  })
  it('le nombre de coups reste celui du SRD', () => {
    expect(PROFILS['dragon-rouge-adulte'].legendaire).toMatchObject({ coups: 3, volontes: 3 })
    expect(PROFILS.liche.legendaire?.coups).toBe(1)
    expect(noms(fin(partie(['liche']))).length).toBeLessThanOrEqual(1)
  })
  it('une action de sort frappe un héros à portée : l’attaque légendaire passe par les règles du jeu (jet, CA)', () => {
    const p = fin(partie(['dragon-rouge-adulte'], 3))
    expect(p.journal.filter((e) => e.cle === 'journal.monstre.legendaire' || e.cle === 'journal.vise.heros').length).toBeGreaterThan(0)
    // CA très haute : les attaques légendaires ratent.
    const q = fin(partie(['dragon-rouge-adulte'], 3, 100))
    expect(q.journal.filter((e) => e.cle === 'journal.monstre.legendaire' && e.resultat !== 'rate')).toEqual([])
  })
})

describe('actions légendaires : sorts et jets multiples', () => {
  const rayons = (p: Partie) => p.journal.filter((e) => e.cle === 'journal.monstre.legendaire' && String(e.params!.a).endsWith('|Rayon ardent')).length
  it('Rayons de feu : trois rayons au niveau 2, quatre au niveau 3, chacun avec son jet', () => {
    for (const [id, n] of [['dragon-rouge-adulte', 3], ['dragon-rouge-ancien', 4]] as const) {
      const vus = new Set<number>()
      for (let graine = 1; graine <= 40; graine++) {
        const p = fin(partie([id], graine))
        const tires = noms(p).filter((x) => x.endsWith('|Rayons de feu')).length
        expect(rayons(p)).toBe(tires * n)
        vus.add(tires)
      }
      expect(vus.has(1)).toBe(true)
    }
  })
  it('un monstre réduit au silence ne lance aucun sort légendaire', () => {
    for (let graine = 1; graine <= 20; graine++) {
      const p = partie(['dragon-rouge-adulte'], graine)
      p.monstres[0].etats.silence = { jusqua: null }
      expect(noms(fin(p)).filter((x) => /Rayons de feu|Présence impérieuse/.test(x))).toEqual([])
    }
  })
  it('un sort légendaire ne consomme ni l’usage ni la recharge du pouvoir du monstre (Rupture vitale de la liche)', () => {
    const q = partie(['liche'])
    q.monstres[0].intention = { attaque: 0, cible: q.heros[0].id }
    const r = fin(q)
    expect(r.monstres[0].epuisees).not.toContain(1)
    expect(r.monstres[0].usages[1]).toBeUndefined()
  })
})

describe('actions légendaires : conditions', () => {
  const aboleth = (graine: number, tenu: boolean) => {
    const p = partie(['aboleth'], graine, tenu ? 1 : 100)
    const m = p.monstres[0]
    m.pv = m.pvMax - 60
    if (tenu) p.heros[0].etats.etreint = { jusqua: null, monstre: m.id, libere: 99, agrippe: true }
    return p
  }
  it('Drain psychique : le monstre se soigne de 5 PV quand il tient un héros', () => {
    const soins = [...Array(40).keys()].flatMap((g) => fin(aboleth(g + 1, true)).journal.filter((e) => e.cle === 'journal.legendaire.soin'))
    expect(soins.length).toBeGreaterThan(0)
    expect(soins.every((e) => e.params!.n === 5 && e.montant === 5)).toBe(true)
    expect(soins[0].texte).toBe('Aboleth, action légendaire : Drain psychique, regagne 5 PV.')
  })
  it('sans héros charmé ni agrippé, l’action n’est pas tirée', () => {
    const p = aboleth(1, false)
    expect(actionsLegendaires(p, p.monstres[0]).map((i) => PROFILS.aboleth.legendaire!.actions![i].srd)).toEqual(['Lash'])
    for (let g = 1; g <= 30; g++) expect(fin(aboleth(g, false)).journal.filter((e) => e.cle === 'journal.legendaire.soin')).toEqual([])
  })
  it('Drain psychique blesse le héros tenu (Vol de souvenirs), même quand l’aboleth a tous ses PV', () => {
    const vues = [...Array(40).keys()].map((g) => {
      const p = aboleth(g + 1, true)
      p.monstres[0].pv = p.monstres[0].pvMax
      return fin(p)
    }).filter((p) => noms(p).some((x) => x.endsWith('|Drain psychique')))
    expect(vues.length).toBeGreaterThan(0)
    for (const p of vues) {
      expect(p.monstres[0].pv).toBe(p.monstres[0].pvMax)
      expect(p.journal.some((e) => e.cle === 'journal.vise.heros' && String(e.params!.a).endsWith('|Vol de souvenirs'))).toBe(true)
    }
  })
  it('les tentacules de l’aboleth agrippent : le Drain psychique sert vraiment en combat', () => {
    const p = partie(['aboleth'])
    p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
    expect(fin(p).heros[0].etats.etreint).toMatchObject({ monstre: p.monstres[0].id, agrippe: true })
  })
  it('un sort déjà pris cette manche n’est plus disponible ; sans aucune action, le coup est perdu sans erreur', () => {
    const p = partie(['dragon-rouge-adulte'])
    const m = p.monstres[0]
    m.legendairesPrises = [0, 1]
    expect(actionsLegendaires(p, m)).toEqual([2])
    m.legendairesPrises = [0, 1]
    p.heros[0].pv = 0
    expect(actionsLegendaires(p, m)).toEqual([])
  })
  it('un monstre étourdi ne fait aucune action légendaire', () => {
    const p = partie(['dragon-rouge-adulte'])
    p.monstres[0].etats.etourdi = { jusqua: null }
    expect(actions(fin(p))).toEqual([])
  })
  it('un monstre abattu avant son coup n’agit pas', () => {
    const p = partie(['dragon-rouge-adulte'])
    p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
    p.monstres[0].pv = 0
    expect(actions(fin(p))).toEqual([])
  })
  it('un boss en phase garde ses actions : les numéros d’attaque ne bougent pas', () => {
    const p = partie(['dragon-rouge-adulte'])
    const m = p.monstres[0]
    m.pv = Math.floor(m.pvMax / 3)
    m.phase = 1
    expect(actionsLegendaires(p, m).length).toBe(3)
  })
})

describe('actions légendaires : effets propres', () => {
  /** Joue la seule action `srd` du monstre, sur un héros qui rate ses sauvegardes, et rend la partie. */
  function seule(id: string, srd: string, joue: (p: Partie) => void) {
    const pr = PROFILS[id]
    const avant = pr.legendaire!
    pr.legendaire = { ...avant, coups: 1, actions: avant.actions!.filter((x) => x.srd === srd) }
    try {
      // Le coup annoncé rate (CA 100) : seul l'effet de l'action légendaire compte.
      const p = partie([id], 1, 100)
      p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
      Object.assign(p.heros[0], { inflexible: 0 })
      p.destin.heros = Array<number>(60).fill(1)
      joue(fin(p))
    } finally {
      pr.legendaire = avant
    }
  }
  it.each([
    ['adult-black-dragon', 'Cloud of Insects', 22, undefined], ['adult-brass-dragon', 'Scorching Sands', 27, undefined], ['adult-bronze-dragon', 'Thunderclap', 10, undefined],
    ['adult-copper-dragon', 'Giggling Magic', 24, 'maudit'], ['adult-gold-dragon', 'Banish', 10, 'entrave'], ['adult-green-dragon', 'Noxious Miasma', 7, 'armureRongee'],
    ['adult-silver-dragon', 'Cold Gale', 14, undefined], ['dragon-blanc-adulte', 'Freezing Burst', 7, undefined], ['dragon-blanc-ancien', 'Freezing Burst', 14, undefined],
    ['kraken', 'Toxic Ink', 0, 'aveugle'], ['solar', 'Blinding Gaze', 0, 'aveugle'], ['solar', 'Radiant Teleport', 11, undefined], ['sphinx-of-lore', 'Weight of Years', 0, 'maudit'],
    ['tarrasque', 'World-Shaking Movement', 0, 'aTerre'], ['liche', 'Deathly Teleport', 11, undefined],
  ] as const)('%s, %s : %i dégâts, état %s', (id, srd, degats, etat) => {
    seule(id, srd, (p) => {
      expect(noms(p)).toHaveLength(1)
      expect(5000 - p.heros[0].pv).toBe(degats)
      // « À terre » : le héros se relève au début de son tour, l'état est noté dans le journal.
      if (etat === 'aTerre') expect(p.journal.some((e) => e.cle === 'journal.etat' || String(e.texte).includes('à terre'))).toBe(true)
      else if (etat) expect(p.heros[0].etats[etat]).toBeDefined()
    })
  })
  it('Encre toxique : aveuglé et empoisonné', () => seule('kraken', 'Toxic Ink', (p) => expect(Object.keys(p.heros[0].etats)).toEqual(expect.arrayContaining(['aveugle', 'empoisonne']))))
  it('Vol dissimulé : le dragon bleu devient invisible jusqu’à sa prochaine attaque, et ne le reprend pas tant qu’il l’est', () => seule('adult-blue-dragon', 'Cloaked Flight', (p) => {
    expect(p.monstres[0].etats.invisible).toMatchObject({ fragile: true })
    expect(actionsLegendaires(p, p.monstres[0])).toEqual([])
    p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
    PROFILS['adult-blue-dragon'].legendaire!.coups = 0
    expect(fin(p).monstres[0].etats.invisible).toBeUndefined()
  }))
  it('chaque attaque d’une action a un nom anglais', () => {
    for (const m of MONSTRES) for (const x of m.legendaire?.actions ?? []) if (x.sort) expect(nomAttaque(x.sort, m, 'en'), `${m.id} ${x.nom}`).not.toMatch(/[àâéèêîôûç’]|<|span/)
  })
})

describe('actions légendaires : anciens combats et monstres maison', () => {
  it('sans `actions`, le monstre répète l’attaque principale comme avant', () => {
    const pr: ProfilMonstre = PROFILS.ogre
    expect(pr.legendaire).toBeUndefined()
    const profil = { ...PROFILS['dragon-rouge-adulte'], id: 'ancien-dragon', legendaire: { volontes: 3, coups: 3 } }
    PROFILS['ancien-dragon'] = profil
    try {
      const p = fin(partie(['ancien-dragon']))
      expect(actions(p)).toEqual([])
      expect(p.journal.filter((e) => e.cle === 'journal.monstre.legendaire').length).toBe(3)
    } finally {
      delete PROFILS['ancien-dragon']
    }
  })
  it('un combat enregistré (sans legendairesPrises) s’ouvre et se joue', () => {
    const p = JSON.parse(JSON.stringify(partie(['dragon-rouge-adulte'])))
    expect(p.monstres[0].legendairesPrises).toBeUndefined()
    expect(() => fin(p)).not.toThrow()
  })
})

describe('actions légendaires : les données', () => {
  const legendaires = MONSTRES.filter((m) => m.legendaire?.coups)
  it('chaque action est une attaque, un sort ou un soin, avec un nom français et son nom du SRD', () => {
    for (const m of legendaires) for (const x of m.legendaire!.actions ?? []) {
      expect(x.nom, m.id).toBeTruthy()
      expect(x.srd, m.id).toMatch(/^[A-Z][A-Za-z' -]+$/)
      expect([x.attaque !== undefined, !!x.sort, !!x.soin && !x.sort, !!x.etat, !!x.bouclier].filter(Boolean).length, `${m.id} ${x.nom}`).toBe(1)
      if (x.attaque !== undefined) expect(m.attaques[x.attaque], `${m.id} ${x.nom}`).toBeTruthy()
      if (x.sort?.magie) expect(x.unParTour, `${m.id} ${x.nom}`).toBe(true)
    }
  })
  it('« Legendary Actions » ne reste dans « simplifie » que pour un monstre dont une action manque', () => {
    expect(legendaires.filter((m) => !m.legendaire!.actions?.length)).toEqual([])
    // Le Bouclier scintillant de la licorne est joué depuis le ticket #235 (PV temporaires des monstres, #231) : plus aucun monstre n'a d'action manquante.
    expect(legendaires.filter((m) => m.simplifie?.includes('Legendary Actions')).map((m) => m.id)).toEqual([])
    expect(legendaires.length).toBe(30)
  })
  it('la fiche liste les actions, en français et en anglais', () => {
    const rouge = PROFILS['dragon-rouge-adulte']
    expect(particularites(rouge, 3, 'fr').join('|')).toContain('Actions légendaires (une tirée au sort à chaque coup) : Rayons de feu, Présence impérieuse, Bond')
    expect(particularites(rouge, 3, 'en').join('|')).toContain('Legendary actions (one drawn at random for each strike): Fiery Rays, Commanding Presence, Pounce')
    // La licorne et le sphinx ont leur propre liste.
    expect(PROFILS.unicorn.legendaire!.actions!.map((x) => x.srd)).not.toEqual(rouge.legendaire!.actions!.map((x) => x.srd))
    expect(MONSTRES.filter((m) => m.srd.startsWith('Sphinx') && m.legendaire?.coups).every((m) => m.legendaire!.actions!.length > 0)).toBe(true)
  })
})

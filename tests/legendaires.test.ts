// Ticket #205 : chaque monstre légendaire joue ses propres actions légendaires du SRD, au lieu de répéter son attaque principale.
import { describe, expect, it } from 'vitest'
import { actionsLegendaires, agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Partie, ProfilMonstre } from '../src/moteur/types'
import { texteEvenement } from '../src/ui/textes-journal'
import { particularites } from '../src/ui/combat'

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
  it('un monstre à tous ses PV ne se soigne pas : l’action n’est pas disponible', () => {
    const p = aboleth(1, true)
    p.monstres[0].pv = p.monstres[0].pvMax
    expect(actionsLegendaires(p, p.monstres[0]).map((i) => PROFILS.aboleth.legendaire!.actions![i].srd)).toEqual(['Lash'])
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
      expect([x.attaque !== undefined, !!x.sort, !!x.soin].filter(Boolean).length, `${m.id} ${x.nom}`).toBe(1)
      if (x.attaque !== undefined) expect(m.attaques[x.attaque], `${m.id} ${x.nom}`).toBeTruthy()
      if (x.sort?.magie) expect(x.unParTour, `${m.id} ${x.nom}`).toBe(true)
    }
  })
  it('« Legendary Actions » ne reste dans « simplifie » que pour un monstre dont une action manque', () => {
    // Sans aucune action jouable (le Solaire), le monstre répète son attaque principale et garde la mention.
    const sans = legendaires.filter((m) => !m.legendaire!.actions?.length)
    expect(sans.map((m) => m.id)).toEqual(['solar'])
    for (const m of sans) expect(m.simplifie).toContain('Legendary Actions')
    const entiers = legendaires.filter((m) => !m.simplifie?.includes('Legendary Actions')).map((m) => m.srd).sort()
    expect(entiers).toEqual(expect.arrayContaining(['Aboleth', 'Adult Red Dragon', 'Ancient Red Dragon', 'Mummy Lord', 'Vampire']))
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

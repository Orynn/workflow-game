// Ticket #218 : les monstres jouent les sorts de protection et de soin du SRD (Sanctuaire, Image miroir, Restaurations, Dissipations, Apaisement, Esprit impénétrable).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { baseDe } from '../src/moteur/cartes'
import { agir, attaquesDe, choixDuMeneur, ciblesPossibles, nouvellePartie, refus } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { AttaqueMonstre, Partie } from '../src/moteur/types'
import { detailAttaque } from '../src/ui/combat'
import { texteEvenement } from '../src/ui/textes-journal'

/** Les attaques des monstres sont en meneur : chaque test choisit le sort du lanceur, les autres monstres jouent seuls. */
function partie(monstres: string[], jet = 12): Partie {
  const p = nouvellePartie([nouvelleFiche('guerrier', 11)], monstres, 1, {}, true)
  Object.assign(p.heros[0], { main: [], pioche: [], defausse: [], ca: 1, pv: 900, pvMax: 900, traits: [], resistances: [] })
  p.destin = { heros: Array<number>(60).fill(10), monstres: Array<number>(60).fill(jet) }
  // Le lanceur se concentre déjà : sans cela, sa Bénédiction prendrait son action bonus.
  p.monstres[0].concentre = 'beni'
  return p
}
const numero = (id: string, test: (a: AttaqueMonstre) => boolean) => PROFILS[id].attaques.findIndex(test)
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
/** Le monstre m0 lance le sort `i` (tout seul, au début de son tour, pour un sort en action bonus), les autres monstres jouent seuls, puis la manche se termine. */
function lancer(p: Partie, i: number): Partie {
  let q = agir(p, attaquesDe(p.monstres[0])[i].actionBonus ? { type: 'meneur', monstre: 'm0', auto: true } : { type: 'meneur', monstre: 'm0', attaque: i })
  for (const m of q.monstres.slice(1)) q = agir(q, { type: 'meneur', monstre: m.id, auto: true })
  q = agir(q, { type: 'fin' })
  while (q.phase === 'reaction') q = agir(q, { type: 'laisser' })
  return q
}
/** Le sort sert : le meneur peut le choisir, ou le monstre le lance en action bonus. */
const propose = (p: Partie, id: string, i: number) => attaquesDe(p.monstres[0])[i].actionBonus ? !!lancer(p, i).monstres[0].usages[i] : choixDuMeneur(p, p.monstres.find((m) => m.profil === id)!).some((o) => o.attaque === i)
/** Un monstre qui ne bouge pas : il garde ses états sans attaquer. */
const fige = (p: Partie, i: number) => { p.monstres[i].etats.interdit = { jusqua: p.manche + 1 } }

const JOUES = ['Sanctuary', 'Mirror Image', 'Lesser Restoration', 'Greater Restoration', 'Dispel Magic', 'Dispel Evil and Good', 'Calm Emotions', 'Mind Blank']
const SANS_USAGE = ['Fly', 'Gaseous Form', 'Wind Walk', 'Dimension Door', 'Control Water', 'Resurrection', 'Create Undead', 'Protection from Evil and Good', 'Magic Circle', 'Animate Dead']

describe('simplifie', () => {
  it('les sorts joués et les sorts retirés ne sont plus notés', () => {
    for (const m of MONSTRES) for (const x of [...JOUES, ...SANS_USAGE]) expect(m.simplifie ?? [], `${m.srd} ${x}`).not.toContain(x)
  })
  it('chaque retrait a sa raison écrite dans le script', () => {
    const script = readFileSync('scripts/monstres.mjs', 'utf8')
    const bloc = script.slice(script.indexOf('const SORTS_SANS_USAGE'))
    for (const x of SANS_USAGE) expect(bloc, x).toMatch(new RegExp(`'?${x}'?: '[^']{20,}`))
  })
  it('les monstres du SRD qui lancent ces sorts les ont, avec leurs usages', () => {
    const a = (id: string, f: (x: AttaqueMonstre) => boolean) => PROFILS[id].attaques.find(f)
    expect(a('priest-acolyte', (x) => x.protege === 'sanctuaire')).toMatchObject({ nom: 'Sanctuaire', type: 'soutien', fois: expect.any(Number) })
    expect(a('cloaker', (x) => x.protege === 'mirage')).toBeTruthy()
    expect(a('archmage', (x) => x.protege === 'esprit')).toBeTruthy()
    expect(a('priest', (x) => !!x.dissipe)).toBeTruthy()
    expect(a('unicorn', (x) => !!x.leve?.tous)).toBeTruthy()
    expect(a('couatl', (x) => x.leve?.etats.includes('gene') === true)).toBeTruthy()
    for (const id of ['liche', 'seigneur-momie', 'glabrezu']) expect(a(id, (x) => !!x.dissipe), id).toBeTruthy()
  })
})

describe('Sanctuaire', () => {
  it('l’acolyte protège un allié blessé : les héros ne peuvent plus le viser', () => {
    const p = partie(['priest-acolyte', 'ogre', 'ogre'])
    p.monstres[1].pv = 20
    fige(p, 1)
    fige(p, 2)
    const i = numero('priest-acolyte', (a) => a.protege === 'sanctuaire')
    expect(propose(p, 'priest-acolyte', i)).toBe(true)
    const q = lancer(p, i)
    expect(q.monstres[1].etats.sanctuaire).toBeTruthy()
    expect(cles(q, 'journal.protege.monstre')).toBe(1)
    expect(ciblesPossibles(q, q.heros[0], baseDe(q.heros[0]))).not.toContain('m1')
    expect(q.monstres[0].usages[i]).toBe(1)
  })
  it('le dernier monstre visable reste visable', () => {
    const p = partie(['ogre', 'ogre'])
    for (const m of p.monstres) m.etats.sanctuaire = { jusqua: null, fragile: true }
    expect(ciblesPossibles(p, p.heros[0], baseDe(p.heros[0])).sort()).toEqual(['m0', 'm1'])
    delete p.monstres[1].etats.sanctuaire
    expect(ciblesPossibles(p, p.heros[0], baseDe(p.heros[0]))).toEqual(['m1'])
    delete p.meneur
    delete p.attenteMeneur
    expect(refus(p, { type: 'base', heros: p.heros[0].id, cible: 'm0' })).toContain('sanctuaire')
  })
  it('le sort n’est pas lancé quand personne n’est blessé, ni quand le lanceur est seul', () => {
    const i = numero('priest-acolyte', (a) => a.protege === 'sanctuaire')
    expect(propose(partie(['priest-acolyte', 'ogre']), 'priest-acolyte', i)).toBe(false)
    const seul = partie(['priest-acolyte'])
    seul.monstres[0].pv = 5
    expect(propose(seul, 'priest-acolyte', i)).toBe(false)
  })
  it('lancé après les coups de la manche, il tient pendant le tour des héros et tombe quand l’allié attaque', () => {
    const p = partie(['priest-acolyte', 'ogre', 'ogre'])
    p.monstres[1].pv = 20
    const q = lancer(p, numero('priest-acolyte', (a) => a.protege === 'sanctuaire'))
    expect(cles(q, 'journal.protege.monstre')).toBe(1)
    // L'ogre a frappé pendant la manche, puis l'acolyte le protège.
    expect(q.journal.some((e) => e.auteur === 'm1' && e.genre === 'attaque')).toBe(true)
    expect(q.monstres[1].etats.sanctuaire).toBeTruthy()
    const r = lancer(q, numero('priest-acolyte', (a) => a.protege === 'sanctuaire'))
    expect(r.monstres[1].etats.sanctuaire).toBeUndefined()
  })
})

describe('action bonus et usages partagés', () => {
  it('un sort en action bonus ne coûte pas l’attaque du monstre', () => {
    const p = partie(['priest', 'ogre'])
    p.heros[0].etats.beni = { jusqua: null }
    const q = lancer(p, numero('priest', (a) => !!a.dissipe))
    expect(cles(q, 'journal.dissipe')).toBe(1)
    expect(q.journal.some((e) => e.auteur === 'm0' && e.genre === 'attaque')).toBe(true)
  })
  it('« Divine Aid » compte ses usages pour tous ses sorts ensemble', () => {
    const p = partie(['priest', 'ogre'])
    p.heros[0].etats.beni = { jusqua: null }
    const i = numero('priest', (a) => !!a.dissipe)
    const autre = numero('priest', (a) => a.soutien === 'beni')
    p.monstres[0].usages[autre] = 2
    expect(propose(p, 'priest', i)).toBe(true)
    p.monstres[0].usages[autre] = 3
    expect(propose(p, 'priest', i)).toBe(false)
  })
  it('les images du manteleur ne se lancent qu’une fois par combat (recharge après un repos)', () => {
    expect(PROFILS.cloaker.attaques.find((a) => a.protege === 'mirage')).toMatchObject({ fois: 1, actionBonus: true })
  })
})

describe('Image miroir', () => {
  it('le monstre blessé pose trois images, et chaque image prend un coup', () => {
    const p = partie(['cloaker'])
    p.monstres[0].pv -= 5
    const i = numero('cloaker', (a) => a.protege === 'mirage')
    expect(propose(p, 'cloaker', i)).toBe(true)
    const q = lancer(p, i)
    expect(q.monstres[0].etats.mirage?.valeur).toBe(3)
  })
  it('chaque touche détruit une image et ne blesse pas', () => {
    let q = nouvellePartie([nouvelleFiche('guerrier', 1)], ['ogre'], 1)
    q.destin = { heros: Array<number>(60).fill(20), monstres: Array<number>(60).fill(12) }
    q.monstres[0].etats.mirage = { jusqua: null, valeur: 3 }
    const pv = q.monstres[0].pv
    q = agir(q, { type: 'base', heros: q.heros[0].id, cible: 'm0' })
    expect(q.monstres[0].pv).toBe(pv)
    expect(q.monstres[0].etats.mirage?.valeur).toBe(2)
    expect(cles(q, 'journal.image')).toBe(1)
  })
  it('pas lancée quand le monstre est intact ou déjà entouré d’images', () => {
    const i = numero('cloaker', (a) => a.protege === 'mirage')
    const p = partie(['cloaker'])
    expect(propose(p, 'cloaker', i)).toBe(false)
    p.monstres[0].pv -= 5
    p.monstres[0].etats.mirage = { jusqua: null, valeur: 2 }
    expect(propose(p, 'cloaker', i)).toBe(false)
  })
})

describe('Restaurations', () => {
  it('le prêtre lève l’entrave d’un allié, et le journal le dit', () => {
    const p = partie(['priest', 'ogre'])
    p.monstres[1].etats.entrave = { jusqua: p.manche + 3 }
    fige(p, 1)
    const i = numero('priest', (a) => a.leve?.etats.includes('entrave') === true && !a.leve.tous)
    expect(propose(p, 'priest', i)).toBe(true)
    const q = lancer(p, i)
    expect(q.monstres[1].etats.entrave).toBeUndefined()
    expect(cles(q, 'journal.leve')).toBe(1)
  })
  it('le lanceur se lève lui-même un état, avant ses alliés', () => {
    const p = partie(['priest', 'ogre'])
    p.monstres[0].etats.empoisonne = { jusqua: p.manche + 3 }
    p.monstres[1].etats.empoisonne = { jusqua: p.manche + 3 }
    fige(p, 1)
    const i = numero('priest', (a) => a.leve?.etats.includes('empoisonne') === true && !a.leve.tous)
    const q = lancer(p, i)
    expect(q.monstres[0].etats.empoisonne).toBeUndefined()
    expect(q.monstres[1].etats.empoisonne).toBeTruthy()
  })
  it('pas lancée quand il n’y a rien à lever', () => {
    const p = partie(['priest', 'ogre'])
    for (const [i, a] of attaquesDe(p.monstres[0]).entries()) if (a.leve) expect(propose(p, 'priest', i), a.nom).toBe(false)
  })
})

describe('Dissipation de la magie', () => {
  it('retire un effet de sort au héros, le plus récent', () => {
    const p = partie(['priest', 'ogre'])
    p.heros[0].etats.foi = { jusqua: null }
    p.heros[0].etats.beni = { jusqua: null }
    const i = numero('priest', (a) => !!a.dissipe)
    expect(propose(p, 'priest', i)).toBe(true)
    const q = lancer(p, i)
    expect(q.heros[0].etats.beni).toBeUndefined()
    expect(q.heros[0].etats.foi).toBeTruthy()
    expect(cles(q, 'journal.dissipe')).toBe(1)
  })
  it('pas lancée quand aucun héros n’a d’effet de sort, ni pour un état de classe', () => {
    const p = partie(['liche'])
    const i = numero('liche', (a) => !!a.dissipe)
    expect(propose(p, 'liche', i)).toBe(false)
    p.heros[0].etats.rage = { jusqua: null }
    expect(propose(p, 'liche', i)).toBe(false)
  })
  it('un seigneur momie et un glabrezu la lancent aussi', () => {
    for (const id of ['seigneur-momie', 'glabrezu']) {
      const p = partie([id])
      p.heros[0].etats.hate = { jusqua: null }
      expect(propose(p, id, numero(id, (a) => !!a.dissipe)), id).toBe(true)
    }
  })
})

describe('Apaisement des émotions et Esprit impénétrable', () => {
  it('la licorne apaise tous les alliés effrayés ou fascinés', () => {
    const p = partie(['unicorn', 'ogre', 'ogre'])
    for (const m of [p.monstres[1], p.monstres[2]]) m.etats.effraye = { jusqua: p.manche + 3 }
    const i = numero('unicorn', (a) => a.leve?.tous === true)
    expect(propose(p, 'unicorn', i)).toBe(true)
    const q = lancer(p, i)
    expect(q.monstres[1].etats.effraye).toBeUndefined()
    expect(q.monstres[2].etats.effraye).toBeUndefined()
    expect(cles(q, 'journal.leve')).toBe(2)
  })
  it('l’archimage ferme son esprit seulement si un héros peut l’attaquer', () => {
    const p = partie(['archmage'])
    const i = numero('archmage', (a) => a.protege === 'esprit')
    expect(propose(p, 'archmage', i)).toBe(false)
    p.heros[0].main = [{ uid: 'x', carte: 's-mind-spike' }]
    expect(propose(p, 'archmage', i)).toBe(true)
    const q = lancer(p, i)
    expect(q.monstres[0].etats.esprit).toBeTruthy()
  })
})

describe('Protection contre le Mal et le Bien, Cercle magique', () => {
  it('ne sont pas jouées : les héros ne sont d’aucun type visé', () => {
    for (const m of MONSTRES) for (const a of m.attaques) expect(a.nom, m.srd).not.toMatch(/Protection contre le mal|Cercle magique/i)
  })
})

describe('mode automatique et compatibilité', () => {
  it('un combat enregistré, sans ces champs, se rejoue', () => {
    const p = partie(['priest', 'ogre'])
    p.heros[0].etats.beni = { jusqua: null }
    const q = JSON.parse(JSON.stringify(p)) as Partie
    expect(() => lancer(q, numero('priest', (a) => !!a.dissipe))).not.toThrow()
  })
  it('un monstre qui n’a aucune de ces capacités joue comme avant', () => {
    let p = nouvellePartie([nouvelleFiche('guerrier', 3)], ['ogre'], 3)
    let n = 0
    while ((p.phase === 'heros' || p.phase === 'reaction') && n++ < 500) p = agir(p, choisir(p))
    expect(['victoire', 'defaite']).toContain(p.phase)
  })
  it('des combats automatiques avec les monstres touchés vont à leur terme, et le sort se lance au moins une fois', () => {
    let lances = 0
    for (const id of ['priest-acolyte', 'cloaker', 'priest', 'unicorn', 'archmage', 'liche']) {
      for (let g = 0; g < 8; g++) {
        let p = nouvellePartie([nouvelleFiche('guerrier', 11), nouvelleFiche('clerc', 11), nouvelleFiche('magicien', 11)], [id, 'ogre', 'ogre'], g)
        let n = 0
        while ((p.phase === 'heros' || p.phase === 'reaction') && n++ < 2000) p = agir(p, choisir(p))
        expect(['victoire', 'defaite'], `${id} ${g}`).toContain(p.phase)
        lances += p.journal.filter((e) => e.cle === 'journal.protege.monstre' || e.cle === 'journal.leve' || e.cle === 'journal.dissipe').length
      }
    }
    expect(lances).toBeGreaterThan(0)
  })
})

describe('journal, fiche et infobulle, en français et en anglais', () => {
  it('le journal nomme le monstre et le sort', () => {
    const p = partie(['priest', 'ogre'])
    p.heros[0].etats.beni = { jusqua: null }
    const q = lancer(p, numero('priest', (a) => !!a.dissipe))
    const e = q.journal.find((x) => x.cle === 'journal.dissipe')!
    expect(e.texte).toMatch(/^Prêtre lance Dissipation de la magie : .* perd un effet de sort/)
    expect(texteEvenement(e, q, 'en')).toMatch(/^Priest casts Dispel Magic: .* loses a spell effect/)
  })
  it('la fiche liste chaque sort dans les deux langues', () => {
    const pr = PROFILS.unicorn
    const a = pr.attaques.find((x) => x.leve?.tous)!
    expect(detailAttaque(a, pr, 'fr')).toMatch(/Apaisement des émotions \(sort\) : lève sur tous ses alliés/)
    expect(detailAttaque(a, pr, 'en')).toMatch(/Calm Emotions \(spell\): removes from all its allies/)
    const s = PROFILS['priest-acolyte'].attaques.find((x) => x.protege === 'sanctuaire')!
    expect(detailAttaque(s, PROFILS['priest-acolyte'], 'en')).toMatch(/Sanctuary \(spell, bonus action\)/)
    const d = PROFILS.priest.attaques.find((x) => x.dissipe)!
    expect(detailAttaque(d, PROFILS.priest, 'fr')).toContain('retire un effet de sort')
  })
})

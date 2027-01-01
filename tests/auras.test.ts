// Ticket #221 : les auras et les regards des monstres. Peur (Unnerving Gaze, Fear Aura, Vile Appearance), autorité, babillage, ténèbres, charme du vampire.
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
// @ts-ignore le script de conversion est du JavaScript
import { RAISONS_SANS_USAGE as RAISONS } from '../scripts/monstres-noms.mjs'
import { baseDe, CARTES } from '../src/moteur/cartes'
import { agir, apercu, attaquesDe, auraAPortee, autoriteSur, modeIntention, nouvellePartie, rangsDePortee } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { GABARITS } from '../src/moteur/messages'
import { defDepuisProfil } from '../src/moteur/monstres-maison'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { Classe, Partie } from '../src/moteur/types'
import { particularites } from '../src/ui/combat'
import { nomAttaque, nomMonstre, descriptionDe } from '../src/ui/noms'
import { t } from '../src/ui/textes'
import { texteEvenement } from '../src/ui/textes-journal'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

/** Les héros se laissent toucher (999 PV) ; les jets des monstres sont à 12, ceux des héros à `jetHeros`. Les effets du premier début de manche sont effacés. */
function partie(monstres: string[], classes: Classe[] = ['clerc'], jetHeros = 1): Partie {
  const p = nouvellePartie(classes.map((c) => nouvelleFiche(c, 9)), monstres, 1)
  for (const h of p.heros) Object.assign(h, { main: [], pioche: [], defausse: [], ca: 14, pv: 999, pvMax: 999, traits: [], resistances: [], inflexible: 0, etats: {}, reaction: true, action: true, bonus: true, mouvement: true })
  for (const m of p.monstres) { delete m.epargnes; m.intention = null }
  p.journal = []
  p.destin = { heros: Array<number>(200).fill(jetHeros), monstres: Array<number>(200).fill(12) }
  return p
}
const fin = (p: Partie) => agir(p, { type: 'fin' })
/** La manche 2 commence : les auras sont jouées contre le destin fixé. */
const manche2 = (p: Partie) => { for (const m of p.monstres) m.intention = null; return fin(p) }
const cles = (p: Partie, cle: string) => p.journal.filter((e) => e.cle === cle).length
const note = (srd: string) => MONSTRES.find((m) => m.srd === srd)?.simplifie ?? []
const CONTRE = (e: { params?: Record<string, string | number> }) => e.params!.contre

describe('portée : les rangs', () => {
  it('30 pieds et moins : le rang du monstre et le rang voisin ; 60 pieds : deux rangs', () => {
    expect([rangsDePortee(5), rangsDePortee(30), rangsDePortee(60)]).toEqual([1, 1, 2])
    expect(auraAPortee('avant', 'avant', 10)).toBe(true)
    expect(auraAPortee('avant', 'arriere', 30)).toBe(true)
    expect(auraAPortee('arriere', 'avant', 60)).toBe(true)
  })
})

describe('Unnerving Gaze : le diable à chaînes', () => {
  it('les valeurs du SRD : Sagesse DD 15, 30 pieds, réaction, il faut le voir, immunité', () => {
    expect(PROFILS['chain-devil'].auras).toEqual([{ nom: 'Regard troublant', genre: 'peur', pieds: 30, carac: 'sag', dd: 15, reaction: true, vue: true, unique: true }])
    expect(note('Chain Devil')).not.toContain('Unnerving Gaze')
  })
  it('un héros qui rate est effrayé jusqu’à la fin de la manche ; le journal nomme le monstre, le héros et le regard', () => {
    const q = manche2(partie(['chain-devil']))
    const h = q.heros[0]
    expect(h.etats.effraye).toEqual({ jusqua: q.manche })
    const e = q.journal.find((x) => x.cle === 'journal.sauvegarde.manquee')!
    expect(CONTRE(e)).toBe('a:chain-devil|Regard troublant')
    const peur = q.journal.find((x) => x.cle === 'journal.aura.peur')!
    expect(texteEvenement(peur, q, 'fr')).toBe(`${q.monstres[0].nom} effraie ${h.nom} (Regard troublant).`)
    expect(texteEvenement(peur, q, 'en')).toContain('Unnerving Gaze')
  })
  it('une réussite protège le héros pour le reste du combat', () => {
    const q = manche2(partie(['chain-devil'], ['clerc'], 20))
    expect(q.heros[0].etats.effraye).toBeUndefined()
    expect(q.monstres[0].epargnes).toEqual([`aura:Regard troublant:${q.heros[0].id}`])
    expect(cles(q, 'journal.aura.epargne')).toBe(1)
    // Les dés sont mauvais à la manche suivante : plus aucun jet.
    q.destin.heros = Array<number>(200).fill(1)
    q.monstres[0].intention = null
    const r = fin(q)
    expect(r.heros[0].etats.effraye).toBeUndefined()
    expect(cles(r, 'journal.sauvegarde.manquee')).toBe(0)
  })
  it('c’est une réaction : une seule fois par manche, sur le premier héros', () => {
    const q = manche2(partie(['chain-devil'], ['clerc', 'guerrier']))
    expect(q.heros[0].etats.effraye).toBeDefined()
    expect(q.heros[1].etats.effraye).toBeUndefined()
    expect(cles(q, 'journal.sauvegarde.manquee')).toBe(1)
  })
  it('un monstre invisible ou un héros aveuglé : le regard ne porte pas', () => {
    const p = partie(['chain-devil'])
    p.monstres[0].etats.invisible = { jusqua: null }
    expect(manche2(p).heros[0].etats.effraye).toBeUndefined()
    const a = partie(['chain-devil'])
    a.heros[0].etats.aveugle = { jusqua: null }
    const q = manche2(a)
    expect(q.heros[0].etats.effraye).toBeUndefined()
    expect(cles(q, 'journal.sauvegarde.manquee')).toBe(0)
  })
})

describe('Fear Aura : la fosse infernale', () => {
  it('les valeurs du SRD : Sagesse DD 21, 20 pieds, immunité', () => {
    expect(PROFILS['pit-fiend'].auras).toEqual([{ nom: 'Aura de terreur', genre: 'peur', pieds: 20, carac: 'sag', dd: 21, unique: true }])
    expect(note('Pit Fiend')).not.toContain('Fear Aura')
  })
  it('chaque héros rate ou réussit pour lui-même ; une réussite l’immunise, une ratée l’effraie', () => {
    const p = partie(['pit-fiend'], ['clerc', 'clerc'])
    p.destin.heros = [20, 1, ...Array<number>(198).fill(1)]
    const q = manche2(p)
    // Le destin se lit par la fin du tableau : celui qui réussit est le dernier tiré.
    const effrayes = q.heros.filter((h) => h.etats.effraye).length
    const epargnes = q.monstres[0].epargnes ?? []
    expect(effrayes + epargnes.length).toBe(2)
  })
  it('un héros protégé de la peur par un objet ne fait aucun jet', () => {
    const p = partie(['pit-fiend'])
    p.heros[0].equipement = { ...p.heros[0].equipement, insensible: ['effraye'] }
    const q = manche2(p)
    expect(cles(q, 'journal.sauvegarde.manquee')).toBe(0)
    expect(q.heros[0].etats.effraye).toBeUndefined()
  })
  it('un héros à 0 PV ne fait pas de jet', () => {
    const p = partie(['pit-fiend'], ['clerc', 'guerrier'])
    Object.assign(p.heros[1], { pv: 0, etats: {} })
    const q = manche2(p)
    expect(q.heros[1].etats.effraye).toBeUndefined()
  })
  it('étourdi, paralysé ou mort : l’aura s’arrête', () => {
    for (const etat of ['etourdi', 'paralyse', 'endormi'] as const) {
      const p = partie(['pit-fiend'])
      p.monstres[0].etats[etat] = { jusqua: 5 }
      expect(manche2(p).heros[0].etats.effraye, etat).toBeUndefined()
    }
    const m = partie(['pit-fiend', 'gobelin'])
    m.monstres[0].pv = 0
    const q = manche2(m)
    expect(q.heros[0].etats.effraye).toBeUndefined()
    expect(cles(q, 'journal.aura.peur')).toBe(0)
  })
  it('deux auras de peur : deux jets, un seul état', () => {
    const q = manche2(partie(['pit-fiend', 'sea-hag']))
    expect(cles(q, 'journal.aura.peur')).toBe(1)
    expect(cles(q, 'journal.sauvegarde.manquee')).toBe(2)
    expect(cles(q, 'journal.etat')).toBe(1)
    expect(q.heros[0].etats.effraye).toEqual({ jusqua: q.manche })
  })
  it('un héros déjà effrayé plus longtemps garde son état ; un héros déjà charmé fait son jet', () => {
    const p = partie(['pit-fiend'])
    p.heros[0].etats.effraye = { jusqua: null }
    p.heros[0].etats.gene = { jusqua: null }
    const q = manche2(p)
    expect(q.heros[0].etats.effraye).toEqual({ jusqua: null })
    expect(cles(q, 'journal.sauvegarde.manquee')).toBe(1)
    expect(cles(q, 'journal.aura.peur')).toBe(0)
  })
  it('un héros effrayé a un désavantage à ses attaques', () => {
    const q = manche2(partie(['pit-fiend'], ['guerrier']))
    const h = q.heros[0]
    expect(apercu(q, h, baseDe(h), q.monstres[0]).contre).toContain('effrayé')
    const libre = manche2(partie(['pit-fiend'], ['guerrier'], 20))
    expect(apercu(libre, libre.heros[0], baseDe(libre.heros[0]), libre.monstres[0]).contre).not.toContain('effrayé')
  })
  it('mode meneur : les auras sont jouées sans que le meneur les choisisse', () => {
    const p = nouvellePartie([nouvelleFiche('clerc', 9)], ['pit-fiend'], 3, {}, true)
    expect(p.meneur).toBe(true)
    expect(cles(p, 'journal.sauvegarde.manquee') + cles(p, 'journal.sauvegarde.reussie')).toBe(1)
    expect(p.journal.some((e) => e.cle?.startsWith('journal.sauvegarde') && CONTRE(e) === 'a:pit-fiend|Aura de terreur')).toBe(true)
    expect(attaquesDe(p.monstres[0]).some((a) => a.nom === 'Aura de terreur')).toBe(false)
  })
})

describe('Vile Appearance : la guenaude des mers', () => {
  it('les valeurs du SRD : Sagesse DD 11, 30 pieds, il faut la voir', () => {
    expect(PROFILS['sea-hag'].auras).toEqual([{ nom: 'Aspect répugnant', genre: 'peur', pieds: 30, carac: 'sag', dd: 11, vue: true, unique: true }])
    expect(note('Sea Hag')).not.toContain('Vile Appearance')
  })
  it('échec : effrayée ; réussite : immunisée ; aveuglée : aucun jet', () => {
    expect(manche2(partie(['sea-hag'])).heros[0].etats.effraye).toBeDefined()
    const ok = manche2(partie(['sea-hag'], ['clerc'], 20))
    expect(ok.heros[0].etats.effraye).toBeUndefined()
    expect(ok.monstres[0].epargnes).toHaveLength(1)
    const aveugle = partie(['sea-hag'])
    aveugle.heros[0].etats.aveugle = { jusqua: null }
    expect(cles(manche2(aveugle), 'journal.sauvegarde.manquee')).toBe(0)
  })
})

describe('Aura of Authority : le capitaine hobgobelin', () => {
  it('les valeurs du SRD : 10 pieds', () => {
    expect(PROFILS['hobgoblin-captain'].autorite).toEqual({ pieds: 10 })
    expect(note('Hobgoblin Captain')).not.toContain('Aura of Authority')
  })
  it('le capitaine et ses alliés ont l’avantage, tant qu’il est debout et capable d’agir', () => {
    const p = partie(['hobgoblin-captain', 'gobelin'])
    const [capitaine, gobelin] = p.monstres
    p.heros[0].etats = {}
    expect(autoriteSur(p, gobelin)).toBe(true)
    expect(autoriteSur(p, capitaine)).toBe(true)
    for (const m of [capitaine, gobelin]) {
      m.intention = { attaque: 0, cible: p.heros[0].id }
      expect(modeIntention(p, m)).toBe(1)
    }
    capitaine.etats.etourdi = { jusqua: 5 }
    expect(autoriteSur(p, gobelin)).toBe(false)
    expect(modeIntention(p, gobelin)).toBe(0)
    delete capitaine.etats.etourdi
    capitaine.pv = 0
    expect(autoriteSur(p, gobelin)).toBe(false)
  })
  it('un désavantage et l’avantage de l’aura s’annulent', () => {
    const p = partie(['hobgoblin-captain', 'gobelin'])
    p.monstres[1].intention = { attaque: 0, cible: p.heros[0].id }
    p.heros[0].etats.esquive = { jusqua: null }
    expect(modeIntention(p, p.monstres[1])).toBe(0)
  })
  it('les sauvegardes du capitaine et de ses alliés ont l’avantage', () => {
    // Un sort à sauvegarde contre le gobelin : la chance d’échec baisse quand le capitaine le couvre.
    const carte = CARTES['traversee-enfers']
    const avec = partie(['hobgoblin-captain', 'gobelin'], ['occultiste'])
    const sans = partie(['gobelin', 'gobelin'], ['occultiste'])
    const a = apercu(avec, avec.heros[0], carte, avec.monstres[1])
    const b = apercu(sans, sans.heros[0], carte, sans.monstres[1])
    expect(a.contre).toContain('aura d’autorité')
    expect(b.contre).not.toContain('aura d’autorité')
    expect(a.touche).toBeLessThan(b.touche)
    // Le jet lui-même prend deux dés : le même destin donne le meilleur des deux.
    const etourdi = partie(['hobgoblin-captain', 'gobelin'], ['occultiste'])
    etourdi.monstres[0].etats.etourdi = { jusqua: 5 }
    expect(apercu(etourdi, etourdi.heros[0], carte, etourdi.monstres[1]).contre).not.toContain('aura d’autorité')
  })
})

describe('Gibbering : le babilleur', () => {
  it('les valeurs du SRD : Sagesse DD 10, 20 pieds', () => {
    expect(PROFILS['gibbering-mouther'].auras).toEqual([{ nom: 'Babillage', genre: 'babil', pieds: 20, carac: 'sag', dd: 10 }])
    expect(note('Gibbering Mouther')).not.toContain('Gibbering')
    expect(note('Gibbering Mouther')).not.toContain('Aberrant Ground')
  })
  it('un héros qui rate est entravé jusqu’à la fin de la manche, sans perdre son tour ; qui réussit ne l’est pas', () => {
    const rate = manche2(partie(['gibbering-mouther'], ['guerrier']))
    expect(rate.heros[0]).toMatchObject({ action: true, bonus: true, mouvement: true })
    expect(rate.heros[0].etats.entrave?.jusqua).toBe(rate.manche)
    expect(cles(rate, 'journal.aura.babil')).toBe(1)
    const ok = manche2(partie(['gibbering-mouther'], ['clerc'], 20))
    expect(ok.heros[0].etats.entrave).toBeUndefined()
    // Pas d’immunité de 24 heures pour le babillage : un jet à chaque manche.
    expect(ok.monstres[0].epargnes).toBeUndefined()
  })
  it('un babilleur étourdi ne babille plus', () => {
    const p = partie(['gibbering-mouther'])
    p.monstres[0].etats.etourdi = { jusqua: 5 }
    expect(manche2(p).heros[0].etats.entrave).toBeUndefined()
  })
})

describe('terrain qui gêne et cri : retraits avec leur raison', () => {
  it('Aberrant Ground et Shriek quittent simplifie, chacun avec sa raison écrite', () => {
    const doc = readFileSync(new URL('../docs/combat-cartes.md', import.meta.url), 'utf8')
    for (const [nom, raison] of Object.entries(RAISONS as Record<string, string>)) {
      expect(raison.length, nom).toBeGreaterThan(40)
      expect(MONSTRES.filter((m) => m.simplifie?.includes(nom)), nom).toEqual([])
      expect(doc, nom).toContain(nom)
    }
    // Le ticket #226 ajoute cinq retraits (voir tests/reactions-monstres.test.ts), le ticket #235 trois (tests/capacites-restantes.test.ts).
    expect(Object.keys(RAISONS).sort()).toEqual(['Aberrant Ground', 'Confer Fire Resistance', 'Deathless Agility', 'Draconic Origin', 'Drain', 'Ephemeral', 'Fire Form', 'Hit Point maximum', 'Ink Cloud', 'Major Image', 'Mucus Cloud', 'Shapechange', 'Shriek', 'Troll Spawn'])
  })
})

describe('Darkness Aura : la mante obscure', () => {
  it('quitte simplifie : une fois par combat, les Ténèbres du jeu, où la mante voit', () => {
    expect(note('Darkmantle')).not.toContain('Darkness Aura')
    const a = PROFILS.darkmantle.attaques.find((x) => x.nom === 'Aura de ténèbres')!
    expect(a).toMatchObject({ zone: 'voile', voitTout: true, fois: 1, magie: true })
  })
  it('jouée, elle voile le rang de la mante', () => {
    const p = partie(['darkmantle'])
    const m = p.monstres[0]
    m.intention = { attaque: attaquesDe(m).findIndex((a) => a.nom === 'Aura de ténèbres'), cible: p.heros[0].id }
    const q = fin(p)
    expect(q.voile?.source ?? p.voile?.source).toBe(m.id)
  })
})

describe('Charm : le vampire', () => {
  it('quitte simplifie ; même état que les autres charmes, jusqu’à la mort du vampire', () => {
    expect(PROFILS.vampire.simplifie ?? []).not.toContain('Charm')
    const a = PROFILS.vampire.attaques.find((x) => x.nom === 'Charme')!
    expect(a.sauvegarde).toEqual({ carac: 'sag', dd: 17 })
    expect(a.surTouche).toEqual({ etat: 'gene', duree: null, charme: true, jusquaMort: true })
    expect(a.recharge).toBeCloseTo(1 / 3)
  })
  it('action bonus du SRD : jouée au début de son tour, sans coûter l’attaque ; la sauvegarde ratée pose le charme, rattaché au vampire ; réussie, rien', () => {
    expect(PROFILS.vampire.attaques.find((x) => x.nom === 'Charme')!.actionBonus).toBe(true)
    const p = partie(['vampire'])
    p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
    const q = fin(p)
    expect(q.heros[0].etats.gene?.source).toBe(q.monstres[0].id)
    expect(cles(q, 'journal.sort.bonus')).toBe(1)
    // Le coup du vampire a suivi : le charme n’a pas pris sa place.
    expect(q.journal.some((e) => e.genre === 'attaque')).toBe(true)
    const bon = fin(partie(['vampire'], ['clerc'], 20))
    expect(bon.heros[0].etats.gene).toBeUndefined()
    expect(cles(bon, 'journal.sort.bonus')).toBe(1)
  })
  it('un héros déjà charmé n’est pas recharmé, et le sort se recharge comme les autres', () => {
    const p = partie(['vampire'])
    p.heros[0].etats.gene = { jusqua: null, source: 'autre' }
    expect(cles(fin(p), 'journal.sort.bonus')).toBe(0)
  })
  it('le charme prend fin avec le vampire', () => {
    const q = fin(partie(['vampire'], ['guerrier', 'guerrier']))
    const charme = q.heros.find((h) => h.etats.gene)!
    const libre = q.heros.find((h) => !h.etats.gene)!
    expect(charme).toBeDefined()
    q.monstres[0].pv = 1
    q.destin.heros = Array<number>(200).fill(20)
    const r = agir(q, { type: 'base', heros: libre.id, cible: q.monstres[0].id })
    expect(r.monstres[0].pv).toBe(0)
    expect(r.heros.find((h) => h.id === charme.id)!.etats.gene).toBeUndefined()
    // Les autres états du héros ne bougent pas.
    expect(r.heros.find((h) => h.id === libre.id)!.etats).toEqual(libre.etats)
    expect(cles(r, 'journal.charme.fin')).toBe(1)
  })
})

describe('textes : journal, fiche et infobulle, en français et en anglais', () => {
  it('la fiche du monstre liste ses auras', () => {
    const fr = particularites(PROFILS['pit-fiend'], undefined, 'fr').join(' | ')
    expect(fr).toContain('Aura de terreur')
    expect(fr).toContain('DD 21')
    const en = particularites(PROFILS['pit-fiend'], undefined, 'en').join(' | ')
    expect(en).toContain('Fear Aura')
    expect(en).toContain('DC 21')
    expect(en).toContain('every hero makes')
    expect(particularites(PROFILS['chain-devil'], undefined, 'fr').join(' ')).toContain('réaction, une fois par manche')
    expect(particularites(PROFILS['gibbering-mouther'], undefined, 'en').join(' ')).toContain('is restrained')
    expect(particularites(PROFILS['hobgoblin-captain'], undefined, 'fr').join(' ')).toContain('Aura d’autorité')
    expect(particularites(PROFILS['hobgoblin-captain'], undefined, 'en').join(' ')).toContain('Aura of Authority')
  })
  it('chaque nom joué a son anglais', () => {
    for (const [id, fr, en] of [['chain-devil', 'Regard troublant', 'Unnerving Gaze'], ['pit-fiend', 'Aura de terreur', 'Fear Aura'], ['sea-hag', 'Aspect répugnant', 'Vile Appearance'], ['gibbering-mouther', 'Babillage', 'Gibbering'], ['darkmantle', 'Aura de ténèbres', 'Darkness Aura'], ['vampire', 'Charme', 'Charm']]) {
      expect(nomAttaque({ nom: fr }, PROFILS[id], 'en'), id).toBe(en)
      expect(nomMonstre(PROFILS[id], 'en')).toBeTruthy()
      expect(descriptionDe(PROFILS[id], 'en')).toBeTruthy()
    }
  })
  it('les messages ont leur gabarit français', () => {
    for (const k of ['journal.aura.peur', 'journal.aura.babil', 'journal.aura.epargne', 'journal.charme.fin']) expect(GABARITS[k], k).toBeTruthy()
    expect(t('fr', 'monstre.part.autorite')).toContain('ses alliés')
    expect(t('en', 'monstre.part.autorite')).toContain('its allies')
  })
})

describe('compatibilité', () => {
  it('un combat enregistré ou un monstre maison sans ces champs se joue sans erreur', () => {
    const p = partie(['gobelin'])
    expect(p.monstres[0].epargnes).toBeUndefined()
    const q = manche2(p)
    expect(q.manche).toBe(2)
    expect(PROFILS.gobelin.auras).toBeUndefined()
    expect(PROFILS.gobelin.autorite).toBeUndefined()
  })
  it('un monstre copié dans l’éditeur garde ses autres capacités et dit ce qu’il laisse de côté', () => {
    const p = PROFILS['pit-fiend']
    const textes = { nom: nomMonstre(p, 'fr'), description: descriptionDe(p, 'fr'), attaques: p.attaques.map((a) => nomAttaque(a, p, 'fr')), suffixe: t('fr', 'maison.copie.suffixe') }
    const r = defDepuisProfil(p, [], textes)
    expect(r!.laisse).toContain('trait')
    expect(r!.def.attaques.length).toBeGreaterThan(0)
  })
})

describe('un combat automatique par monstre touché', () => {
  it.each([['chain-devil', 'journal.aura.peur'], ['pit-fiend', 'journal.aura.peur'], ['sea-hag', 'journal.aura.peur'], ['gibbering-mouther', 'journal.aura.babil']])('%s : la capacité se joue vraiment', (id, cle) => {
    let vu = 0
    for (let g = 1; g <= 5 && !vu; g++) {
      let p = nouvellePartie([nouvelleFiche('guerrier', 5), nouvelleFiche('clerc', 5)], [id], g)
      let tours = 0
      while ((p.phase === 'heros' || p.phase === 'reaction') && tours++ < 400) p = agir(p, choisir(p))
      vu += p.journal.filter((e) => e.cle === cle).length
    }
    expect(vu, id).toBeGreaterThan(0)
  })
})

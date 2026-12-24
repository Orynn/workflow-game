// Ticket #126 : le mode meneur dans la campagne.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { choisirChemin, combatDe, lireCampagne, nouvelleCampagne, rejouerEtape, abandonnerCombat, type Campagne } from '../src/moteur/campagne'
import { jouerCampagne } from '../src/moteur/campagne-auto'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { carteCampagne, vueCampagnes } from '../src/ui/campagne-carte'
import { vueCampagne } from '../src/ui/campagne'
import { CLES, dictionnaire } from '../src/ui/textes'
import { charger } from '../src/ui/stockage'
import { vueAccueil } from './tous-ecrans'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const fiches = () => [nouvelleFiche('guerrier'), nouvelleFiche('clerc')]
const enCombat = (meneur: boolean, graine = 7) => choisirChemin(nouvelleCampagne(fiches(), graine, 'libre', meneur), 0)
const texte = (h: string) => h.replace(/<[^>]+>/g, ' ')

describe('la campagne et le meneur', () => {
  it('pose le champ seulement avec un meneur', () => {
    expect(nouvelleCampagne(fiches(), 1).meneur).toBeUndefined()
    expect('meneur' in nouvelleCampagne(fiches(), 1)).toBe(false)
    expect(nouvelleCampagne(fiches(), 1, 'libre', true).meneur).toBe(true)
  })

  it('combatDe renvoie le mode', () => {
    expect(combatDe(enCombat(true)).meneur).toBe(true)
    expect(combatDe(enCombat(false)).meneur).toBe(false)
  })

  it('sans meneur, la campagne est la même qu\'avant', () => {
    const a = nouvelleCampagne(fiches(), 5)
    const b = nouvelleCampagne(fiches(), 5, 'libre', false)
    expect(b).toEqual(a)
    expect(jouerCampagne(b, { chemin: 0 })).toEqual(jouerCampagne(a, { chemin: 0 }))
  })

  it('la lecture ne garde que true', () => {
    const c = nouvelleCampagne(fiches(), 3, 'libre', true)
    expect(lireCampagne(JSON.parse(JSON.stringify(c)))?.meneur).toBe(true)
    for (const v of [1, 'oui', false, null, 'true', {}]) expect(lireCampagne({ ...c, meneur: v })?.meneur, String(v)).toBeUndefined()
    const { meneur: _m, ...ancienne } = c
    const lue = lireCampagne(ancienne)
    expect(lue).not.toBeNull()
    expect(lue && 'meneur' in lue).toBe(false)
  })

  it('un combat de campagne en mode meneur attend le choix, puis se joue', () => {
    const { fiches: f, monstres, terrain, graine, meneur } = combatDe(enCombat(true))
    const p = nouvellePartie(f, monstres, graine, terrain, meneur)
    expect(p.meneur).toBe(true)
    expect(p.attenteMeneur?.length).toBeGreaterThan(0)
    expect(() => agir(p, { type: 'fin' })).toThrow()
    const apres = p.attenteMeneur!.reduce((q, m) => agir(q, { type: 'meneur', monstre: m, auto: true }), p)
    expect(apres.attenteMeneur).toBeUndefined()
  })

  it('« choisir pour tous » refait la partie de l\'ordinateur pour des monstres sans recharge', () => {
    const { fiches: f, monstres, terrain, graine } = combatDe(enCombat(false))
    const sans = nouvellePartie(f, monstres, graine, terrain)
    const avec = nouvellePartie(f, monstres, graine, terrain, true)
    expect(avec.meneur).toBe(true)
    expect(avec.monstres.map((m) => m.id)).toEqual(sans.monstres.map((m) => m.id))
  })

  it('la seconde chance garde le mode', () => {
    const c = abandonnerCombat(enCombat(true))
    expect(c.moment).toBe('defaite')
    const r = rejouerEtape(c)
    expect(r.meneur).toBe(true)
    expect(combatDe(choisirChemin(r, 0)).meneur).toBe(true)
  })

  it('le joueur automatique ignore le meneur', () => {
    const c = jouerCampagne(nouvelleCampagne(fiches(), 5, 'libre', true), { chemin: 0 })
    expect(c.moment).toBe('fin')
  })
})

describe('l\'écran', () => {
  const r = () => ({ ...charger(), campagne: null as Campagne | null })

  it('la case est là avant le départ, avec son aide', () => {
    for (const langue of ['fr', 'en'] as const) {
      const h = carteCampagne({ ...r(), langue }, [nouvelleFiche('guerrier')])
      expect(h, langue).toContain('data-a="meneur-campagne"')
      expect(h).toContain('aria-describedby="aide-meneur-campagne"')
      expect(h).toContain('id="aide-meneur-campagne"')
      expect(h).not.toContain('checked')
      expect(h).not.toContain('meneur-etat')
    }
    expect(carteCampagne({ ...r(), langue: 'fr' }, [])).toContain('Un meneur joue les monstres')
    expect(carteCampagne({ ...r(), langue: 'en' }, [])).toContain('A game master plays the monsters')
    expect(carteCampagne({ ...r(), meneurCampagne: true }, [])).toContain('checked')
  })

  it('la case disparaît en cours de campagne, une ligne dit le mode', () => {
    for (const langue of ['fr', 'en'] as const) {
      const sans = { ...r(), langue, campagne: nouvelleCampagne(fiches(), 1) }
      const avec = { ...r(), langue, campagne: nouvelleCampagne(fiches(), 1, 'libre', true) }
      expect(carteCampagne(sans, [])).not.toContain('meneur')
      expect(carteCampagne(avec, [])).not.toContain('data-a="meneur-campagne"')
      expect(carteCampagne(avec, [])).toContain('meneur-etat')
      expect(vueCampagne(avec)).toContain('meneur-etat')
      expect(vueCampagne(sans)).not.toContain('meneur-etat')
    }
    const en = texte(vueCampagnes({ ...r(), langue: 'en', campagne: nouvelleCampagne(fiches(), 1, 'libre', true) }))
    expect(en).toContain('A game master plays the monsters')
    expect(en).not.toMatch(/meneur|monstres/i)
  })

  it('les nouveaux textes existent dans les deux langues, sans français en anglais', () => {
    for (const cle of ['campagne.meneur.etat', 'campagne.meneur.nom'] as const) {
      expect(CLES).toContain(cle)
      expect(dictionnaire('fr')[cle]).toBeTruthy()
      expect(dictionnaire('en')[cle]).toBeTruthy()
      expect(dictionnaire('en')[cle]).not.toMatch(/meneur|joue|campagne/i)
    }
  })

  it('le réglage est lu avec prudence', () => {
    expect(charger().meneurCampagne).toBe(false)
    for (const v of [1, 'oui', null]) {
      contenu = JSON.stringify({ meneurCampagne: v })
      expect(charger().meneurCampagne, String(v)).toBe(false)
    }
    contenu = JSON.stringify({ meneurCampagne: true })
    expect(charger().meneurCampagne).toBe(true)
  })

  it('l\'écran « Campagne » et la vue d\'ensemble montrent la case', () => {
    expect(vueCampagnes(r())).toContain('data-cle="meneur-campagne"')
    expect(vueAccueil(r())).toContain('data-cle="meneur-campagne"')
  })

  it('un rechargement en plein choix du meneur retrouve le mode et la liste d\'attente', () => {
    const c = enCombat(true)
    const { fiches: f, monstres, terrain, graine, meneur } = combatDe(c)
    const partie = nouvellePartie(f, monstres, graine, terrain, meneur)
    contenu = JSON.stringify({ ...charger(), campagne: c, partie })
    const lu = charger()
    expect(lu.campagne?.meneur).toBe(true)
    expect(lu.partie?.meneur).toBe(true)
    expect(lu.partie?.attenteMeneur).toEqual(partie.attenteMeneur)
    contenu = JSON.stringify({ ...charger(), campagne: { ...c, meneur: 'oui' } })
    expect(charger().campagne?.meneur).toBeUndefined()
  })
})

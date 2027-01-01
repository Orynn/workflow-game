import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CARTES } from '../src/moteur/cartes'
import { PROFILS } from '../src/moteur/monstres'
import { vueCombat } from '../src/ui/combat'
import { nomAttaque } from '../src/ui/noms'
import { CLES, dictionnaire } from '../src/ui/textes'
import { annonce, attaque, casHeros, casMonstres, figureDe, partie, rendreMonstre, rendu, vue } from './langue-figure.rendu'

const REFERENCE: Record<string, string> = JSON.parse(readFileSync(new URL('./langue-figure.reference.json', import.meta.url), 'utf8'))
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
const sansSvg = (h: string) => h.replace(/<svg.*?<\/svg>/g, '')
/** Le texte sous la figure : de `annonce` jusqu'aux états. */
/** Ce qu'un lecteur d'écran lirait : sans balises. */
const lu = (h: string) => h.replace(/<[^>]*>/g, '')
const bas = (h: string) => sansSvg(h.match(/<span class="annonce".*?(?=<span class="etats">)/s)?.[0] ?? '')
const aria = (h: string) => h.match(/aria-label="([^"]*)"/)![1]
const heros = (cas: string, langue: 'fr' | 'en' | undefined) => {
  const p = partie()
  casHeros()[cas](p)
  return figureDe(langue, p, p.heros[0].id)
}
const monstre = (cas: string, langue: 'fr' | 'en' | undefined) => rendreMonstre(langue, casMonstres()[cas])

describe('figures du combat : langue', () => {
  it('1. sous un héros : mort, stable, inconscient (singulier et pluriel)', () => {
    expect(bas(heros('heros-mort', 'en'))).toContain('<span class="annonce" lang="en">dead</span>')
    expect(bas(heros('heros-stable', 'en'))).toContain('<span class="annonce" lang="en">stable</span>')
    expect(bas(heros('heros-0-0', 'en'))).toContain('unconscious, 0 successes, 0 failures')
    expect(bas(heros('heros-1-1', 'en'))).toContain('unconscious, 1 success, 1 failure')
    expect(bas(heros('heros-2-2', 'en'))).toContain('unconscious, 2 successes, 2 failures')
    expect(bas(heros('heros-0-1', 'en'))).toContain('unconscious, 0 successes, 1 failure')
    expect(bas(heros('heros-1-1', 'fr'))).toContain('inconscient, 1 succès, 1 échec<')
    expect(bas(heros('heros-2-2', 'fr'))).toContain('inconscient, 2 succès, 2 échecs<')
    expect(bas(heros('heros-0-0', 'fr'))).toContain('inconscient, 0 succès, 0 échec<')
  })
  it('héros debout : rien sous la figure', () => {
    expect(bas(heros('heros-debout', 'en'))).toBe('')
  })
  it('2. sous un monstre : n’agira pas, frappera les siens, n’attaquera pas', () => {
    for (const k of ['endormi', 'effraye', 'fascine', 'paralyse', 'interdit', 'etourdi', 'banni']) expect(bas(monstre(`agit-pas-${k}`, 'en')), k).toContain('<span class="annonce" lang="en">won’t act</span>')
    expect(bas(monstre('souleve', 'en'))).toContain('won’t act')
    expect(bas(monstre('silence', 'en'))).toContain('won’t act')
    expect(bas(monstre('domine', 'en'))).toContain('<span class="annonce" lang="en">will hit its own</span>')
    expect(bas(monstre('sans-scene-ni-phase', 'en'))).toContain('<span class="annonce" lang="en">won’t attack</span>')
  })
  it('3. intention : attaque, cible, rang, avantage, confus, légendaire', () => {
    const simple = bas(monstre('simple', 'en'))
    // Le héros d'exemple prend son nom anglais, sans `lang="fr"`.
    expect(simple).toMatch(/<span lang="en"><span class="coup">\d+<\/span><span class="sr"> on Brunhild<\/span><\/span>/)
    expect(bas(monstre('souffle-rang', 'en'))).toContain(' on the front rank')
    expect(bas(monstre('souffle-rang-arriere', 'en'))).toContain(' on the back rank')
    expect(bas(monstre('souffle-seul', 'en'))).toContain(' on Brunhild')
    expect(lu(bas(monstre('multiple', 'en')))).toMatch(/\d+ × \d+ on /)
    expect(lu(bas(monstre('ralenti', 'en')))).toMatch(/^\d+ on /)
    expect(bas(monstre('confus', 'en'))).toContain(', lost half the time')
    expect(bas(monstre('legendaire-un', 'en'))).toContain(', then 1 legendary hit<')
    expect(bas(monstre('legendaire-plusieurs', 'en'))).toContain(', then 3 legendary hits<')
    expect(bas(monstre('legendaire-un', 'fr'))).toContain(', puis 1 coup légendaire<')
    expect(bas(monstre('legendaire-plusieurs', 'fr'))).toContain(', puis 3 coups légendaires<')
  })
  it('attaque à 0 dégât : le nom seul, dans la langue', () => {
    const x = attaque((a) => a.type === 'souffle' && a.des + a.plus <= 0)
    const a = PROFILS[x.id].attaques[x.i]
    expect(lu(bas(monstre('zero-degat', 'en')))).toContain(`${nomAttaque(a, PROFILS[x.id], 'en')} on `)
    expect(bas(monstre('zero-degat', 'en'))).not.toContain('lang="fr"')
    expect(lu(bas(monstre('zero-degat', 'fr')))).toContain(`${a.nom} sur `)
  })
  it('attaque de soutien : « for its allies »', () => {
    const x = attaque(() => true)
    const sauve = PROFILS[x.id].attaques[x.i]
    const type = sauve.type
    sauve.type = 'soutien'
    try {
      const p = partie([x.id])
      annonce(p, x.i)
      expect(bas(figureDe('en', p, p.monstres[0].id))).toContain(`${nomAttaque(sauve, PROFILS[x.id], 'en')} for its allies`)
      expect(bas(figureDe('fr', p, p.monstres[0].id))).toContain(`${sauve.nom} pour les siens`)
    } finally {
      sauve.type = type
    }
  })
  it('avantage et désavantage', () => {
    const avec = (etat: string, cible: 'heros' | 'monstre') => {
      const p = partie()
      annonce(p)
      if (cible === 'heros') (p.heros[0].etats as Record<string, unknown>)[etat] = { jusqua: null }
      else (p.monstres[0].etats as Record<string, unknown>)[etat] = { jusqua: null }
      return p
    }
    const trouve = (langue: 'fr' | 'en') => {
      for (const [etat, cible] of [['paralyse', 'heros'], ['endormi', 'heros'], ['aveugle', 'monstre'], ['effraye', 'monstre'], ['entrave', 'heros'], ['invisible', 'heros'], ['empoisonne', 'monstre']] as const) {
        const p = avec(etat, cible)
        const h = bas(figureDe(langue, p, p.monstres[0].id))
        if (/advantage|avantage/.test(h)) return h
      }
      return ''
    }
    expect(trouve('en')).toMatch(/, (advantage|disadvantage)<\/span>/)
    expect(trouve('fr')).toMatch(/, (avantage|désavantage)<\/span>/)
    expect(dictionnaire('en')['combat.figure.avantage']).toBe(', advantage')
    expect(dictionnaire('en')['combat.figure.desavantage']).toBe(', disadvantage')
  })
  it('monstre sans intention, à 0 PV, en phase des monstres : aucun texte', () => {
    expect(bas(monstre('zero-pv', 'en'))).toBe('')
    expect(bas(monstre('hors-phase', 'en'))).toBe('')
    expect(bas(monstre('scene', 'en'))).toContain('<span class="annonce">')
    expect(bas(monstre('sans-intention', 'en'))).toContain('won’t attack')
  })
  it('4. aria-label dans la langue, avec et sans « cible possible »', () => {
    const p = partie()
    const id = p.monstres[0].id
    expect(aria(figureDe('en', p, id))).toBe(`Goblin, ${p.monstres[0].pv} HP of ${p.monstres[0].pvMax}, armor class ${p.monstres[0].ca}`)
    expect(aria(figureDe('fr', p, id))).toBe(`Gobelin, ${p.monstres[0].pv} PV sur ${p.monstres[0].pvMax}, classe d’armure ${p.monstres[0].ca}`)
    expect(aria(figureDe(undefined, p, id))).toBe(aria(figureDe('fr', p, id)))
  })
  it('4. aria-label d’une cible possible', () => {
    const p = partie()
    const carte = Object.values(CARTES).find((c) => c.cible === 'allie' && !c.srd)!.id
    p.heros[0].main = [{ uid: 'x-1', carte }]
    const rendre = (langue: 'fr' | 'en') => vueCombat({ ...vue(langue, p), choisie: 'x-1' })
    const cible = (h: string) => h.match(/<button class="figure[^>]*data-cible="true"[^>]*>/)![0]
    expect(aria(cible(rendre('en')))).toMatch(/^[^,]+, \d+ HP of \d+, armor class \d+, possible target$/)
    expect(aria(cible(rendre('fr')))).toMatch(/^[^,]+, \d+ PV sur \d+, classe d’armure \d+, cible possible$/)
    expect(aria(figureDe('en', p, p.monstres[0].id))).not.toContain('possible target')
  })
  it('5. lang="en" sur les textes traduits et sur le nom, pas sur le bouton', () => {
    for (const [k, h] of Object.entries(rendu('en'))) {
      expect(h, k).not.toMatch(/<button[^>]* lang=/)
      expect(h.match(/<strong[^>]*>[^<]*<\/strong>/)![0], k).toContain('<strong lang="en">')
      const texte = bas(h)
      // Chaque annonce porte lang="en" elle-même, ou par le <span> de son texte quand elle a une icône.
      if (texte) expect(texte, k).toMatch(/^<span class="annonce" lang="en">|^<span class="annonce"><span lang="en">/)
    }
    expect(bas(monstre('simple', 'en'))).toContain('<span lang="en">')
    expect(bas(heros('heros-mort', 'fr'))).not.toContain('lang=')
  })
  it('8. les chances de toucher sont traduites (ticket #63), avec les mêmes chiffres', () => {
    const p = partie()
    const carte = Object.values(CARTES).find((c) => c.cible === 'ennemi' && !c.srd)!.id
    p.heros[0].main = [{ uid: 'x-1', carte }]
    const chances = (langue: 'fr' | 'en') => vueCombat({ ...vue(langue, p), choisie: 'x-1' }).match(/<span class="chances">.*?<\/span><\/span>/s)?.[0]
    expect(chances('fr')).toBeTruthy()
    expect(chances('en')).toContain('lang="en"')
    expect(chances('en')!.match(/\d+/g)).toEqual(chances('fr')!.match(/\d+/g))
  })
  it('6. en français, rendu identique à la copie de référence', () => {
    const r = rendu('fr')
    expect(Object.keys(r)).toEqual(Object.keys(REFERENCE))
    for (const k of Object.keys(REFERENCE)) expect(r[k], k).toBe(REFERENCE[k])
    expect(JSON.stringify(rendu(undefined))).toBe(JSON.stringify(r))
  })
  it('anglais sans mot français, hors noms', () => {
    for (const [k, h] of Object.entries(rendu('en'))) {
      const texte = bas(h).replace(/<span lang="fr">.*?<\/span>/g, '') + aria(h).replace(/^[^,]*,/, '')
      for (const x of ['mort', 'agira', 'succès', 'échec', ' sur ', 'classe d’armure', 'les siens', 'avantage', 'légendaire', 'attaquera', 'inconscient']) expect(texte, `${k} ${x}`).not.toContain(x)
    }
  })
  it('noms avec < ou & : échappés', () => {
    const h = bas(monstre('nom-echappe', 'en'))
    expect(h).toContain('<span lang="fr">A&#60;b&#62;&#38;Co</span>')
    expect(h).not.toContain('<b>')
  })
  it('7. clés FR et EN identiques, mêmes marques', () => {
    const c = CLES.filter((x) => x.startsWith('combat.figure.'))
    expect(c).toHaveLength(32)
    for (const k of c) {
      expect(dictionnaire('en')[k], k).toBeTruthy()
      expect(marques(dictionnaire('en')[k]), k).toEqual(marques(dictionnaire('fr')[k]))
    }
    expect(marques(dictionnaire('en')['combat.figure.aria'])).toEqual(['{nom}', '{pv}', '{max}', '{ca}'].sort())
  })
  it('8. chances de toucher, noms et états inchangés', () => {
    for (const k of Object.keys(REFERENCE)) {
      const fr = REFERENCE[k]
      const en = rendu('en')[k]
      for (const a of ['class', 'data-a', 'data-id', 'data-cible', 'data-tombe', 'data-actif']) expect(en.match(new RegExp(` ${a}="[^"]*"`, 'g')), `${k} ${a}`).toEqual(fr.match(new RegExp(` ${a}="[^"]*"`, 'g')))
      // Le nom est traduit (tests/langue-combattants.test.ts) : il porte lang="en" et n'a plus le texte français.
      expect(en.match(/<strong[^>]*>.*?<\/strong>/)![0], k).toContain(' lang="en"')
    }
  })
})

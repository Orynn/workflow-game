import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bulle } from '../src/ui/bulles'
import { particularites } from '../src/ui/combat'
import { PROFILS } from '../src/moteur/monstres'
import { CLES, dictionnaire } from '../src/ui/textes'
import { partieMonstre, rendu, reglages, SCENARIOS, vue } from './langue-monstre-bulle.rendu'

const REFERENCE: Record<string, string> = JSON.parse(readFileSync(new URL('./langue-monstre-bulle.reference.json', import.meta.url), 'utf8'))
const texte = (h: string) => h.replace(/<[^>]+>/g, ' ')
/** Le texte sans le titre (nom du monstre, français). */
const anglais = (h: string) => texte(h.replace(/<strong[^>]*>.*?<\/strong>/, ''))
const FRANCAIS = /\b(puissance|Prochain|Sauvegardes|Volonté|dégâts|mêlée|toucher|Encore|Désavantage|Avantage|évite)\b/

describe('infobulle d’un monstre en combat : langue', () => {
  it('1. figure| suit r.langue ; onglet| passe par le même code', () => {
    expect(rendu('ogre', 'en')).toContain('lang="en"')
    expect(rendu('ogre', 'fr')).not.toContain('lang=')
    expect(rendu('ogre', 'en', 'onglet')).toBe(rendu('ogre', 'en'))
    expect(rendu('ogre', 'fr', 'onglet')).toBe(rendu('ogre', 'fr'))
  })

  it('2. sous-titre anglais avec les PV actuels', () => {
    expect(rendu('gobelin-blesse', 'en')).toMatch(/<span class="sous" lang="en">Fey, challenge 1\/4\. 3\/10 HP, AC 15<\/span>/)
    expect(rendu('gobelin-zero', 'en')).toContain('0/10 HP')
  })

  it('3. « Next hit: » seulement sur l’attaque annoncée', () => {
    expect(rendu('gobelin-premiere', 'en')).toContain('<b>Next hit:</b> Scimitar: 5 damage, +4 to hit, melee')
    expect(rendu('gobelin-premiere', 'fr')).toContain('<b>Prochain coup :</b> Cimeterre')
    const h = rendu('dragon-deuxieme', 'en')
    expect(h.match(/Next hit:/g)).toHaveLength(1)
    expect(h).toMatch(/<b>Next hit:<\/b> [A-Z][A-Za-z ]+: /)
    expect(h.indexOf('Next hit:')).toBeGreaterThan(h.indexOf('to hit, melee'))
    expect(rendu('gobelin-aucune', 'en')).not.toContain('Next hit')
    expect(rendu('gobelin-aucune', 'fr')).not.toContain('Prochain')
  })

  it('4. attaques et particularités comme à l’accueil', () => {
    const h = rendu('ogre', 'en')
    expect(h).toContain('<b>Next hit:</b> Greatclub: ')
    const momie = rendu('seigneur-momie', 'en')
    expect(momie).toContain('Legendary strikes: 3 per round, on any hero in reach')
    expect(momie).toContain('Advantage on saving throws against spells')
    expect(rendu('liche-pleines', 'en')).toContain('Parry: +5 AC against one hit per round')
    expect(rendu('troll', 'en')).toContain('Regeneration: ')
    expect(rendu('troll', 'en')).not.toMatch(FRANCAIS)
  })

  it('5. états du monstre dans la langue, sous-titre d’état inchangé', () => {
    const h = rendu('gobelin-etats', 'en')
    expect(h).toContain('<b>Hindered:</b> Disadvantage on their next attack.')
    expect(h).toMatch(/<b>Cursed:<\/b> −2 to their attacks and saves\. Ends as soon as they attack\. For 2 more rounds\./)
    expect(h).toContain('Strength save (DC 12)')
    expect(h).not.toMatch(FRANCAIS)
    const { p, id } = partieMonstre('gobelin-etats')
    expect(bulle(`etat|${id}|maudit`, vue(p), reglages('en'))).toContain('<span class="sous" lang="en">Goblin</span>')
  })

  it('6. sauvegardes et « Has no attack. » en anglais', () => {
    expect(rendu('gobelin-aucune', 'en')).toContain('Saves: Str. ')
    expect(rendu('sans-attaque', 'en')).toContain('<span class="ligne" lang="en">Has no attack.</span>')
    expect(rendu('sans-attaque', 'fr')).toContain('N’a pas d’attaque.')
  })

  it('7. volontés légendaires pleines, entamées et épuisées', () => {
    expect(rendu('liche-pleines', 'en')).toContain('Legendary resistance: avoids 4 effects')
    expect(rendu('liche-entamees', 'en')).toContain('Legendary resistance: avoids 1 effect<')
    expect(rendu('liche-epuisees', 'en')).toContain('Legendary resistance used up')
    expect(rendu('liche-epuisees', 'en')).not.toContain('avoids')
    expect(rendu('liche-epuisees', 'fr')).toContain('Volonté légendaire épuisée')
    expect(rendu('sans-volontes', 'en')).not.toContain('Legendary')
    expect(rendu('sans-volontes', 'fr')).not.toContain('Volonté')
    // Sans monstre (accueil), le maximum reste affiché.
    expect(particularites(PROFILS.liche, undefined, 'en')).toContain('Legendary resistance: avoids 4 effects')
  })

  it('8. le français est identique à la copie de référence', () => {
    for (const nom of Object.keys(SCENARIOS)) expect(rendu(nom, 'fr'), nom).toBe(REFERENCE[nom])
    expect(Object.keys(REFERENCE).sort()).toEqual(Object.keys(SCENARIOS).sort())
  })

  it('9. lang="en" sur chaque élément traduit, nom du monstre compris', () => {
    for (const nom of Object.keys(SCENARIOS)) {
      const h = rendu(nom, 'en')
      expect(h, nom).toMatch(/^<strong class="titre-bulle" lang="en">[^<]+<\/strong><span class="sous" lang="en">/)
      expect(anglais(h), nom).not.toMatch(FRANCAIS)
      for (const m of h.matchAll(/<span class="ligne"([^>]*)>/g)) expect(m[1], nom).toBe(' lang="en"')
    }
  })

  it('10. héros, accueil et autres genres inchangés ; sans langue, français', () => {
    const { p, id } = partieMonstre('ogre')
    // L'accueil est déjà en anglais, sans attribut `lang` : rien ne change.
    const accueil = bulle('profil|ogre', null, reglages('en'))!
    expect(accueil).toContain('Giant, challenge 2. 68 HP, AC 11')
    expect(accueil).not.toContain('lang=')
    expect(bulle('troupe|ogre', null, reglages('fr'))).not.toContain('lang=')
    expect(bulle('terrain|x', vue(p), reglages('en'))).not.toContain('lang=')
    const h = bulle(`figure|${p.heros[0].id}`, vue(p), reglages('en'))!
    expect(h).toContain(' HP, AC ')
    const sansLangue = bulle(`figure|${id}`, vue(p), { ...reglages('fr'), langue: undefined } as never)!
    expect(sansLangue).toBe(rendu('ogre', 'fr'))
  })

  it('11. clés FR et EN identiques, mêmes marques', () => {
    const fr = dictionnaire('fr')
    const ang = dictionnaire('en')
    const marques = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
    for (const cle of CLES.filter((c) => c === 'bulle.prochainCoup' || c.startsWith('bulle.legendaire.'))) {
      expect(fr[cle], cle).toBeTruthy()
      expect(ang[cle], cle).toBeTruthy()
      expect(marques(ang[cle]), cle).toBe(marques(fr[cle]))
    }
    expect(fr['bulle.prochainCoup']).toBe('Prochain coup :')
    expect(ang['bulle.prochainCoup']).toBe('Next hit:')
  })

  it('cas limites : soutien, résistances, identifiant inconnu, nom échappé', () => {
    expect(rendu('soutien', 'en')).toContain('(spell): heals 8 HP to a monster, 2 times per combat')
    expect(rendu('ame-resistances', 'en')).toMatch(/Resistant \(half\): /)
    expect(rendu('seigneur-momie', 'en')).toMatch(/Vulnerable \(double\): fire/)
    expect(rendu('seigneur-momie', 'en')).toMatch(/Immune: necrotic, poison/)
    const { p, id } = partieMonstre('gobelin-aucune')
    expect(bulle('figure|inconnu', vue(p), reglages('en'))).toBeNull()
    expect(bulle('onglet|inconnu', vue(p), reglages('en'))).toBeNull()
    p.monstres.find((x) => x.id === id)!.nom = 'A<b>&"'
    const h = bulle(`figure|${id}`, vue(p), reglages('en'))!
    expect(h).toContain('lang="fr">A&#60;b&#62;&#38;&#34;</strong>')
    expect(h).not.toContain('<b>&')
  })
})

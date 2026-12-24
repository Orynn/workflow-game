import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { baseDe, CARTES } from '../src/moteur/cartes'
import { bulle } from '../src/ui/bulles'
import { BASE, longueurCarte, SEUIL_COURT, TYPES, typeCarte, vueCombat, vuePupitre } from '../src/ui/combat'
import { nomCarte } from '../src/ui/noms'
import { CLES, dictionnaire } from '../src/ui/textes'
import { texteCarte } from '../src/ui/textes-cartes'
import { empreinte, reglages, rendu, vue, type L } from './langue-cartes.rendu'

const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
const cartes = (html: string) => html.split('<ul class="main">')[1]
const lis = (html: string) => cartes(html).split('<li class="carte').slice(1)
const sansIcones = (html: string) => html.replace(/<svg[\s\S]*?<\/svg>/g, '')
/** Le cadre d'une face de carte : le nom et le texte français en sont retirés. */
const cadre = (li: string) => sansIcones(li).replace(/<strong[^>]*>[\s\S]*?<\/strong>/, '').replace(/(<span class="texte"[^>]*>)[\s\S]*?( <span lang="en">|<\/span>)/, '$1$2')
const bulleDe = (langue: L, classe: 'guerrier' | 'clerc' | 'magicien' | 'barde', niveau: number, id: string, situation: Parameters<typeof vue>[3] = 'depart', f: (v: ReturnType<typeof vue>) => void = () => {}) => {
  const v = vue(langue, classe, niveau, situation)
  f(v)
  return bulle(`carte|${v.partie.heros[0].id}|${id === BASE ? BASE : `x-${id}`}`, v, reglages(langue))!
}
const texte = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const sort = (id: string) => CARTES[id]
const ids = Object.keys(CARTES)
const avec = (f: (c: (typeof CARTES)[string]) => boolean) => ids.filter((id) => f(CARTES[id]))

describe('cadre des cartes du combat : langue', () => {
  it('1. le ruban dit Action, Bonus action, Reaction, Free (et le français ne change pas)', () => {
    for (const t of ['action', 'bonus', 'reaction', 'libre'] as const) {
      expect(typeCarte(t, 'fr')).toBe(TYPES[t])
    }
    expect(['action', 'bonus', 'reaction', 'libre'].map((t) => typeCarte(t as 'action', 'en'))).toEqual(['Action', 'Bonus action', 'Reaction', 'Free'])
    const en = vuePupitre(vue('en', 'magicien', 5, 'depart'))
    for (const m of ['>Action<', '>Bonus action<', '>Reaction<']) expect(en).toContain(m)
  })

  it('2. le coût : « Spell lvl n » et « Ongoing » ; sort mineur sans coût', () => {
    const en = vuePupitre(vue('en', 'magicien', 5, 'depart'))
    expect(en).toMatch(/<span lang="en">Spell lvl [1-9]<\/span>/)
    expect(vuePupitre(vue('fr', 'magicien', 5, 'depart'))).toMatch(/<span>Sort niv\. [1-9]<\/span>/)
    const maintenu = avec((c) => !!c.maintien && !!c.emplacement)[0]
    const v = vue('en', 'clerc', 5, 'depart')
    v.partie.heros[0].concentration = maintenu
    expect(vuePupitre(v)).toContain('<span lang="en">Ongoing</span>')
    expect(vuePupitre({ ...v, langue: 'fr' })).toContain('<span>En cours</span>')
    // Un sort mineur (emplacement 0) n'a pas de coût : son ruban garde le type et un coût vide.
    const mineur = sort(avec((c) => !!c.srd && !c.emplacement)[0])
    const li = lis(vuePupitre(vue('en', 'magicien', 5, 'depart'))).find((x) => x.includes(`<strong lang="en">${nomCarte(mineur, 'en')}</strong>`))!
    expect(li).toMatch(/<span class="ruban"><span lang="en">[^<]+<\/span><span lang="en"><\/span><\/span>/)
  })

  it('3. suffixes « Concentration. » et « Once per combat. » dans un span à part ; le texte est anglais, sans lang="fr"', () => {
    const conc = avec((c) => !!c.concentration)[0]
    const unique = avec((c) => !!c.unique)[0]
    const v = vue('en', 'magicien', 5, 'depart')
    const html = cartes(vuePupitre(v))
    expect(html).toContain(`${texteCarte(sort(conc), 'en')} <span lang="en">Concentration.</span>`)
    expect(html).toContain(`${texteCarte(sort(unique), 'en')}${sort(unique).concentration ? ' <span lang="en">Concentration.</span>' : ''} <span lang="en">Once per combat.</span>`)
    const fr = cartes(vuePupitre(vue('fr', 'magicien', 5, 'depart')))
    expect(fr).toContain(`${sort(conc).texte} Concentration.`)
    expect(fr).toContain('Une fois par combat.</span>')
    expect(fr).not.toContain('lang=')
  })

  it('4. le lien SRD est traduit', () => {
    const id = avec((c) => !!c.srd)[0]
    const lien = (langue: L) => vueCombat(vue(langue, 'magicien', 5, 'depart', `x-${id}`)).match(/<button class="lien" data-a="srd-nom"[^>]*>[^<]*<\/button>/)![0]
    expect(lien('en')).toContain(' lang="en">Read this spell in the SRD<')
    expect(lien('fr')).toContain('data-cle="srd-nom">Lire ce sort dans le SRD<')
    expect(lien('fr')).not.toContain('lang=')
    // Carte sans `srd` : pas de lien.
    const sans = avec((c) => !c.srd && c.cible !== 'ennemi')[0]
    expect(vueCombat(vue('en', 'magicien', 5, 'depart', `x-${sans}`))).not.toContain('data-a="srd-nom"')
  })

  it('5. sous-titre de l’infobulle : type, portée, niveau ou « cantrip »', () => {
    const sous = (html: string) => html.match(/<span class="sous"[^>]*>(.*?)<\/span>/)![1]
    const mel = avec((c) => c.portee === 'melee' && !c.srd)[0]
    expect(sous(bulleDe('en', 'guerrier', 5, mel))).toMatch(/^(Action|Bonus action|Free), melee, from the front$/)
    const souple = avec((c) => c.portee === 'souple' && !c.srd)[0]
    expect(sous(bulleDe('en', 'guerrier', 5, souple))).toMatch(/, melee or ranged$/)
    const dist = avec((c) => c.portee === 'distance' && !c.srd)[0]
    expect(sous(bulleDe('en', 'guerrier', 5, dist))).toMatch(/, ranged$/)
    const mineur = avec((c) => !!c.srd && !c.emplacement)[0]
    expect(sous(bulleDe('en', 'magicien', 5, mineur))).toMatch(/, cantrip$/)
    const niveau = avec((c) => !!c.srd && c.emplacement === 3)[0]
    expect(sous(bulleDe('en', 'magicien', 11, niveau))).toMatch(/, spell level 3$/)
    expect(sous(bulleDe('fr', 'magicien', 11, niveau))).toMatch(/, sort de niveau 3$/)
    expect(sous(bulleDe('fr', 'magicien', 5, mineur))).toMatch(/, sort mineur$/)
    // Carte sans `srd` : ni niveau ni « cantrip ».
    expect(sous(bulleDe('en', 'guerrier', 5, mel))).not.toMatch(/cantrip|spell level/)
  })

  it('6. intitulés et lignes fixes de l’infobulle', () => {
    const boule = avec((c) => !!c.sauvegarde && c.emplacement === 3 && !!c.sauvegarde.moitie)[0]
    const en = bulleDe('en', 'magicien', 11, boule)
    expect(texte(en)).toMatch(/Save: (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma), DC \d+\. Failed: \d+d?\d* damage( \(\w[\w ]*\))?, success: half/)
    expect(texte(en)).toMatch(/Costs a level \d spell slot \(\d+ left\)\./)
    expect(texte(bulleDe('fr', 'magicien', 11, boule))).toMatch(/Sauvegarde : \w+, DD \d+\. Ratée : .* dégâts.*, réussie : moitié/)
    const attaque = avec((c) => !!c.attaque && !c.srd)[0]
    expect(texte(bulleDe('en', 'guerrier', 5, attaque))).toMatch(/Attack: [+−-]\d+ to hit, .* damage/)
    expect(texte(bulleDe('fr', 'guerrier', 5, attaque))).toMatch(/Attaque : [+−-]\d+ pour toucher, .* dégâts/)
    const auto = avec((c) => !!c.auto)[0]
    expect(texte(bulleDe('en', 'magicien', 11, auto))).toContain('Damage, no roll:')
    const reaction = avec((c) => c.type === 'reaction')[0]
    expect(texte(bulleDe('en', 'guerrier', 5, reaction))).toContain('Played during the monsters’ turn, when it can help.')
    const conc = avec((c) => !!c.concentration)[0]
    expect(texte(bulleDe('en', 'magicien', 11, conc))).toContain('Concentration: only one spell of this kind at a time, and a wound can break it.')
    const evite = avec((c) => !!c.reaction?.reduction)[0]
    expect(evite).toBeTruthy()
    expect(texte(bulleDe('en', 'guerrier', 5, evite))).toMatch(/Damage prevented: up to \d+/)
    // Types de dégâts : tables anglaises.
    expect(texte(bulleDe('en', 'magicien', 11, avec((c) => c.attaque?.degats === 'feu')[0]))).toContain('(fire)')
  })

  it('6b. soins : trois intitulés, « all HP » à partir de 999', () => {
    const soin = avec((c) => !!c.soin && !c.soin.temporaire && !c.soin.partage)[0]
    expect(texte(bulleDe('en', 'clerc', 11, soin))).toMatch(/Healing: (all|\d+) HP/)
    const tous = avec((c) => !!c.soin && !c.soin.temporaire && !c.soin.partage).find((id) => /all HP/.test(texte(bulleDe('en', 'clerc', 11, id))))
    expect(tous, 'une carte soigne tous les PV').toBeTruthy()
    expect(texte(bulleDe('fr', 'clerc', 11, tous!))).toContain('Soin : tous les PV')
    const temp = avec((c) => !!c.soin?.temporaire)[0]
    expect(temp, 'une carte donne des PV temporaires').toBeTruthy()
    expect(texte(bulleDe('en', 'clerc', 11, temp))).toContain('Temporary HP:')
    const partage = avec((c) => !!c.soin?.partage)[0]
    expect(partage, 'une carte répartit des PV').toBeTruthy()
    expect(texte(bulleDe('en', 'clerc', 11, partage))).toContain('HP to share out:')
  })

  it('6c. concentration qui remplace un autre sort : son nom est celui du SRD, sans lang="fr"', () => {
    const [a, b] = avec((c) => !!c.concentration && !!c.srd)
    const en = bulleDe('en', 'magicien', 11, b, 'depart', (v) => { v.partie.heros[0].concentration = a })
    expect(en).toContain(` Ends ${sort(a).srd}.`)
    expect(en).not.toContain('lang="fr"')
    const fr = bulleDe('fr', 'magicien', 11, b, 'depart', (v) => { v.partie.heros[0].concentration = a })
    expect(fr).toContain(` Met fin à ${sort(a).nom}.`)
    expect(fr).not.toContain('lang=')
  })

  it('6d. plus d’emplacement libre et sort gratuit', () => {
    const niveau1 = avec((c) => !!c.srd && c.emplacement === 1 && !c.concentration)[0]
    expect(texte(bulleDe('en', 'magicien', 5, niveau1, 'sans-emplacement'))).not.toMatch(/Costs a level/)
    expect(texte(bulleDe('fr', 'magicien', 5, niveau1, 'sans-emplacement'))).not.toMatch(/Coûte/)
    const gratuit = avec((c) => !!c.maintien)[0]
    const g = bulleDe('en', 'clerc', 5, gratuit, 'depart', (v) => { v.partie.heros[0].concentration = gratuit })
    expect(texte(g)).toContain('Costs no spell slot.')
    expect(texte(bulleDe('fr', 'clerc', 5, gratuit, 'depart', (v) => { v.partie.heros[0].concentration = gratuit }))).toContain('Ne coûte pas d’emplacement.')
  })

  it('7. en français, le rendu est identique à la copie de référence', () => {
    const ref = JSON.parse(readFileSync(new URL('./langue-cartes.reference.json', import.meta.url), 'utf8')) as Record<string, string>
    const maintenant = rendu('fr')
    expect(Object.keys(maintenant).sort()).toEqual(Object.keys(ref).sort())
    const diff = Object.entries(maintenant).filter(([k, v]) => empreinte(v) !== ref[k]).map(([k]) => k)
    expect(diff).toEqual([])
    // Une vue sans langue donne le français.
    expect(rendu(undefined)).toEqual(maintenant)
  }, 60000)

  it('8. en anglais : aucun mot français courant dans le cadre ; lang="en" sur le cadre, jamais de lang="fr" sur une carte traduite', () => {
    const pupitre = vuePupitre(vue('en', 'magicien', 11, 'concentre'))
    for (const li of lis(pupitre)) {
      const ruban = li.match(/<span class="ruban">[\s\S]*?<\/span><\/span>/)![0]
      expect(ruban).not.toMatch(/Action bonus|Sort niv|En cours|Réaction|Libre/)
      const c = cadre(li)
      expect(c).not.toMatch(/Une fois par combat|Concentration\.(?!<\/span>)/)
      expect(c).toContain('<span class="ruban"><span lang="en">')
      // Le nom français n'est jamais marqué anglais.
      expect(li).toMatch(/<strong lang="en">(?:[^<]|<wbr>)*<\/strong>/)
      expect(li).toMatch(/<span class="vignette"/)
    }
    // Aucune infobulle de carte n'a de mot français hors nom, texte et alerte du moteur.
    for (const id of ids.filter((x) => CARTES[x].srd).slice(0, 60)) {
      const h = bulleDe('en', 'magicien', 11, id).replace(/<span class="alerte-bulle"[^>]*>.*?<\/span>/g, '').replace(/<span lang="fr">.*?<\/span>/g, '').replace(/<strong class="titre-bulle"[^>]*>.*?<\/strong>/, '')
      expect(texte(h), id).not.toMatch(/Sauvegarde|Coûte|emplacement|Dégâts|Attaque :|Soin :|Se joue|Ratée|réussie|Concentration :|Met fin|sort de niveau|sort mineur|PV\b/)
      expect(h).not.toMatch(/lang="fr"[^>]*lang="en"/)
    }
    const html = bulleDe('en', 'magicien', 11, ids.find((id) => CARTES[id].srd)!)
    expect(html).toContain(`<strong class="titre-bulle" lang="en">${CARTES[ids.find((id) => CARTES[id].srd)!].srd}</strong>`)
    expect(html).toContain('<span class="sous" lang="en">')
    expect(html).toMatch(/<span class="ligne" lang="en">[^<]/)
    // Les autres infobulles ne changent pas.
    const v = vue('en', 'magicien', 5, 'depart')
    const h = v.partie.heros[0]
    // Les infobulles des héros (#55) et des monstres (#59) sont traduites ; celle du terrain reste sans langue.
    expect(bulle('terrain|x', v, reglages('en'))).not.toContain('lang=')
    h.etats.gene = { valeur: 0, jusqua: null } as never
    // L'infobulle d'état est traduite depuis le ticket #53 (voir `langue-etats.test.ts`) ; celle de la figure reste française.
    expect(bulle(`etat|${h.id}|gene`, v, reglages('en'))).toContain('>Hindered</strong>')
  })

  it('9. data-bulle, data-cle, classes et data-refus ne changent pas entre les langues ; data-court suit le texte affiché', () => {
    const attr = (html: string, nom: string) => [...html.matchAll(new RegExp(`${nom}="([^"]*)"`, 'g'))].map((m) => m[1])
    const [fr, en] = [vuePupitre(vue('fr', 'magicien', 5, 'concentre')), vuePupitre(vue('en', 'magicien', 5, 'concentre'))]
    for (const nom of ['data-bulle', 'data-cle', 'class', 'data-uid', 'data-choisie', 'data-bloquee', 'aria-pressed']) expect(attr(en, nom), nom).toEqual(attr(fr, nom))
    // Le seuil se calcule sur le nom et le texte affichés, dans chaque langue.
    for (const [html, langue] of [[fr, 'fr'], [en, 'en']] as const) {
      const v = vue(langue, 'magicien', 5, 'concentre')
      const h = v.partie.heros[0]
      lis(html).forEach((li, i) => {
        const c = i === 0 ? baseDe(h) : CARTES[h.main[i - 1].carte]
        const long = longueurCarte(c, langue) > SEUIL_COURT[langue]
        expect(li.includes('data-court'), `${langue} ${c.id}`).toBe(long)
      })
    }
    expect(en.match(/data-refus/g)?.length).toBeGreaterThan(0)
    // Le HTML reste échappé : le nom du SRD de la carte remplacée, mis dans la phrase, passe par `esc`.
    const [a, b] = avec((c) => !!c.concentration && !!c.srd)
    const srd = sort(a).srd
    sort(a).srd = 'A<b>&"x'
    try {
      const html = bulleDe('en', 'magicien', 11, b, 'depart', (v) => { v.partie.heros[0].concentration = a })
      expect(html).toContain('Ends A&#60;b&#62;&#38;&#34;x.')
      expect(html).not.toContain('A<b>')
    } finally { sort(a).srd = srd }
  })

  it('9b. l’alerte de refus du moteur est traduite en anglais (ticket #71)', () => {
    const id = avec((c) => !!c.srd && c.emplacement === 1 && !c.concentration)[0]
    const sans = (langue: L) => bulleDe(langue, 'magicien', 5, id, 'sans-emplacement')
    expect(sans('en')).toMatch(/<span class="alerte-bulle" lang="en">No spell slot of level 1 left\.<\/span>/)
    expect(sans('fr')).toMatch(/<span class="alerte-bulle">[^<]+<\/span>/)
  })

  it('10. les deux dictionnaires ont les mêmes clés et les mêmes {marques}', () => {
    const [fr, en] = [dictionnaire('fr'), dictionnaire('en')]
    const nouvelles = CLES.filter((c) => c.startsWith('carte.') || c.startsWith('bulle.carte.'))
    expect(nouvelles.length).toBe(34)
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort())
    for (const c of nouvelles) expect(marques(en[c]), c).toEqual(marques(fr[c]))
  })

  it('carte unique et carte de base', () => {
    const unique = avec((c) => !!c.unique)[0]
    expect(texte(bulleDe('en', 'guerrier', 5, unique))).toContain('Once per combat.')
    expect(texte(bulleDe('fr', 'guerrier', 5, unique))).toContain('Une fois par combat.')
    const base = bulleDe('en', 'guerrier', 5, BASE)
    expect(base).toContain('<span class="sous" lang="en">Action, melee')
    expect(texte(base)).toMatch(/Attack: [+−-]\d+ to hit/)
    // Type changé par `typeDe` : le ruban suit le type rendu par le moteur.
    expect(vuePupitre(vue('en', 'guerrier', 5, 'depart'))).toContain('<span class="ruban"><span lang="en">Action</span>')
  })
})

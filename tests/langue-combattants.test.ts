// Ticket #65 : noms, attaques, descriptions et examen des monstres et des héros du combat, dans la langue choisie.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
// @ts-ignore le script de conversion est du JavaScript
import { ATTAQUES, PROPRES } from '../scripts/monstres-noms.mjs'
import { ATTAQUES_EN, ATTAQUES_EN_DE } from '../src/donnees/attaques-en'
import { DESCRIPTIONS_EN } from '../src/donnees/descriptions-en'
import { nouvellePartie, profilDe } from '../src/moteur/combat'
import { INFOS, nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { AttaqueMonstre, Partie } from '../src/moteur/types'
import { bulle } from '../src/ui/bulles'
import { detailAttaque, particularites, vueCombat, vueFin, vueFinManche, vueReaction } from '../src/ui/combat'
import { descriptionDe, nomAttaque, nomCombattant, nomMonstre } from '../src/ui/noms'
import { CLES, dictionnaire } from '../src/ui/textes'
import { empreinte, examen, groupe, partieReaction, rendu, vue } from './langue-combattants.rendu'
import { figureDe } from './langue-figure.rendu'
import { reglages } from './langue-monstre-bulle.rendu'

const REFERENCE: Record<string, string> = JSON.parse(readFileSync(new URL('./langue-combattants.reference.json', import.meta.url), 'utf8'))
const SRD: { nom: string; texte: string }[] = JSON.parse(readFileSync(new URL('../src/donnees/srd-texte-en.json', import.meta.url), 'utf8'))

/** Un mot qu'on ne doit pas lire dans un texte anglais. */
const FRANCAIS = /[àâäçéèêëîïôöùûüœ]|\b(?:de|du|des|le|la|les|et|un|une|par|sur|avec|sans|dans|pour|qui|est|PV|manche|puissance|dégâts|héros|mêlée|sauvegarde|attaque|attaques)\b/i
const texte = (h: string) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ')

describe('1. le français est identique mot pour mot', () => {
  it('examen de chacun des monstres, groupe, fin, réaction : copie de référence', () => {
    const r = rendu('fr')
    expect(Object.keys(r)).toEqual(Object.keys(REFERENCE))
    for (const k of Object.keys(REFERENCE)) expect(r[k], k).toBe(REFERENCE[k])
  })
  it('une vue sans langue donne le français', () => {
    expect(rendu(undefined)).toEqual(rendu('fr'))
  })
  it('le français ne contient aucun attribut lang', () => {
    for (const m of MONSTRES) expect(examen('fr', m.id), m.id).not.toContain('lang=')
  })
})

describe('2. noms des monstres', () => {
  it('un nom du SRD suivi du numéro ; seul, sans numéro', () => {
    const p = groupe()
    expect(p.monstres.map((m) => nomCombattant(m, 'fr'))).toEqual(['Gobelin 1', 'Gobelin 2', 'Squelette', 'Ogre'])
    expect(p.monstres.map((m) => nomCombattant(m, 'en'))).toEqual(['Goblin 1', 'Goblin 2', 'Skeleton', 'Ogre'])
    for (const m of p.monstres) expect(nomCombattant(m, 'en').startsWith(nomMonstre(profilDe(m), 'en'))).toBe(true)
  })
  it('chaque monstre du SRD, seul et en double', () => {
    for (const pr of MONSTRES) {
      const p = nouvellePartie([nouvelleFiche('guerrier')], [pr.id, pr.id], 1)
      expect(nomCombattant(p.monstres[0], 'en'), pr.id).toBe(`${nomMonstre(pr, 'en')} 1`)
      expect(nomCombattant(p.monstres[1], 'en'), pr.id).toBe(`${nomMonstre(pr, 'en')} 2`)
      expect(nomCombattant(p.monstres[0], 'fr'), pr.id).toBe(`${pr.nom} 1`)
    }
  })
  it('sur la figure, l’aria-label, l’intention, l’examen, « Réagir ? » et les infobulles', () => {
    const p = groupe()
    p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
    const f = figureDe('en', p, p.monstres[0].id)
    expect(f).toContain('<strong lang="en">Goblin 1</strong>')
    expect(f).toContain('aria-label="Goblin 1, ')
    expect(figureDe('fr', p, p.monstres[0].id)).toContain('<strong>Gobelin 1</strong>')
    const q = partieReaction()
    expect(vueReaction(vue('en', q))).toContain('Goblin archer hits')
    expect(vueReaction(vue('fr', q))).toContain('Gobelin archer touche')
    // Seul dans sa partie, un monstre n'a pas de numéro.
    expect(examen('en', 'gobelin')).toContain('<h2 lang="en">Goblin</h2>')
    expect(vueCombat({ ...vue('en', p, 'm0') })).toContain('<h2 lang="en">Goblin 1</h2>')
    expect(bulle('figure|m0', vue('en', p), reglages('en'))).toContain('<strong class="titre-bulle" lang="en">Goblin 1</strong>')
    expect(bulle('figure|m0', vue('fr', p), reglages('fr'))).toContain('>Gobelin 1</strong>')
  })
  it('« Held by … concentration » et le sous-titre d’une pastille', () => {
    const p = groupe()
    const m = p.monstres[2]
    m.etats.endormi = { jusqua: null, source: p.heros[1].id }
    const b = bulle(`etat|${m.id}|endormi`, vue('en', p), reglages('en'))!
    expect(b).toContain('<span class="sous" lang="en">Skeleton</span>')
    expect(b).toContain('Held by Anselm’s concentration')
  })
  it('un monstre appelé en cours de combat est numéroté comme les autres ; un id disparu ne casse rien', () => {
    const p = groupe()
    const appele = structuredClone(p.monstres[0])
    appele.id = 'm9'
    appele.nom = 'Gobelin 3'
    p.monstres.push(appele)
    expect(nomCombattant(appele, 'en')).toBe('Goblin 3')
    const v = { ...vue('en', p, 'm-disparu') }
    expect(vueCombat(v)).toContain('class="scene repos"')
    p.monstres.splice(0, 1)
    expect(vueCombat({ ...vue('en', p, 'm0') })).toContain('class="scene repos"')
  })
  it('un monstre renommé hors du modèle garde son nom, marqué en français', () => {
    const p = groupe()
    p.monstres[0].nom = 'A<b>&"'
    expect(nomCombattant(p.monstres[0], 'en')).toBe('A<b>&"')
    const h = bulle('figure|m0', vue('en', p), reglages('en'))!
    expect(h).toContain('lang="fr">A&#60;b&#62;&#38;&#34;</strong>')
  })
})

describe('3. noms des héros', () => {
  const fiche = (classe: Parameters<typeof nouvelleFiche>[0], nom?: string) => ({ ...nouvelleFiche(classe), ...(nom && { nom }) })
  it('un héros d’exemple prend son nom anglais, un nom saisi ne change jamais', () => {
    const p = nouvellePartie([fiche('guerrier'), fiche('clerc', 'Brunehaut'), fiche('magicien', 'Zoé')], ['ogre'], 1)
    expect(p.heros.map((h) => nomCombattant(h, 'en'))).toEqual(['Brunhild', 'Brunehaut', 'Zoé'])
    expect(p.heros.map((h) => nomCombattant(h, 'fr'))).toEqual(p.heros.map((h) => h.nom))
  })
  it('partout sur l’écran : onglets, figures, pupitre, fin de manche, fin de combat', () => {
    const p = groupe()
    const h = vueCombat(vue('en', p))
    expect(h).toContain('>Brunhild<small>')
    expect(h).toContain('>Anselm<small>')
    expect(h).toContain('aria-label="Brunhild’s hand"')
    // Les refus du moteur (`data-refus`) restent français : ils sont du ticket suivant.
    expect(h.replace(/data-refus="[^"]*"/g, '')).not.toMatch(/Brunehaut|Anselme/)
    expect(vueFinManche(p, 'en')).toContain('Brunhild and Anselm have not used their action')
    p.phase = 'defaite'
    p.heros[0].mort = true
    expect(vueFin(vue('en', p))).toContain('Brunhild: died in the fight')
    expect(vueFin(vue('fr', p))).toContain(`${INFOS.guerrier.exemple} : mort au combat`)
  })
  it('héros d’exemple et héros saisi dans la même partie ; deux héros du même nom', () => {
    const p = nouvellePartie([fiche('guerrier'), fiche('clerc', 'Brunehaut'), fiche('guerrier')], ['ogre'], 1)
    const h = vueCombat(vue('en', p))
    expect(h.match(/>Brunhild<small>/g)).toHaveLength(2)
    expect(h).toContain('>Brunehaut<small>')
  })
  it('un nom saisi avec une apostrophe ou « < » est échappé et marqué en français', () => {
    const p = nouvellePartie([fiche('guerrier', 'D’Artagnan <3 & Cie')], ['gobelin'], 1)
    p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
    p.phase = 'heros'
    const f = figureDe('en', p, p.monstres[0].id)
    expect(f).toContain('<span lang="fr">D&#8217;Artagnan &#60;3 &#38; Cie</span>'.replace('&#8217;', '’'))
    expect(f).not.toContain('<3')
    expect(vueCombat(vue('en', p))).toContain('>D’Artagnan &#60;3 &#38; Cie<small>')
  })
  it('une vue sans langue garde les noms français', () => {
    expect(vueCombat(vue(undefined, groupe()))).toContain(`>${INFOS.guerrier.exemple}<small>`)
  })
})

describe('4. noms des attaques', () => {
  const toutes = MONSTRES.flatMap((m) => m.attaques.map((a) => ({ m, a })))
  const noms = new Set(toutes.map(({ a }) => a.nom))
  it('267 noms français différents, tous traduits', () => {
    expect(noms.size).toBe(267)
    for (const { m, a } of toutes) {
      const en = nomAttaque(a, m, 'en')
      // Sans correspondance, `nomAttaque` rendrait le nom français entre les bornes de `marquerFr`.
      expect(en, `${m.id} ${a.nom}`).not.toMatch(//)
    }
  })
  it('chaque nom anglais est sans mot français et se lit dans le texte du SRD du monstre', () => {
    for (const { m, a } of toutes) {
      const en = nomAttaque(a, m, 'en')
      expect(en, `${m.id} ${a.nom}`).not.toMatch(FRANCAIS)
      // Certains noms sont aussi ceux d'une classe ou d'un sort : on prend la fiche de monstre.
      // Une variante (« Psychic Gray Ooze ») se lit dans la fiche du monstre de base (« Gray Ooze »).
      const fiches = SRD.filter((x) => x.texte.includes('**AC**'))
      const lettres = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')
      const srd = fiches.find((x) => lettres(x.nom) === lettres(m.srd)) ?? fiches.find((x) => m.srd.endsWith(x.nom))
      expect(srd, m.id).toBeTruthy()
      // Les attaques propres à une variante ne sont pas dans la fiche de base : on ne les lit pas dans son texte.
      if (lettres(srd!.nom) !== lettres(m.srd)) continue
      const lu = srd!.texte.replaceAll('’', "'")
      for (const part of en.replaceAll('’', "'").split(/, and |, | and /)) {
        expect(lu.includes(part) || lu.includes(part.replace(/s$/, '')), `${m.id} ${a.nom} → ${part}`).toBe(true)
      }
    }
  })
  it('la table suit scripts/monstres-noms.mjs : le français de chaque nom anglais y mène', () => {
    const inverse = new Map<string, Set<string>>()
    for (const [en, fr] of Object.entries(ATTAQUES as Record<string, string>)) inverse.set(fr, (inverse.get(fr) ?? new Set()).add(en))
    for (const [, t] of Object.entries(PROPRES as Record<string, Record<string, string>>)) for (const [en, fr] of Object.entries(t)) inverse.set(fr, (inverse.get(fr) ?? new Set()).add(en))
    for (const [fr, en] of Object.entries(ATTAQUES_EN)) {
      const sources = inverse.get(fr)
      if (sources) expect([...sources].map((x) => x.replace(/'/g, '’')), fr).toContain(en)
    }
    for (const [id, t] of Object.entries(ATTAQUES_EN_DE)) {
      expect(PROFILS[id], id).toBeTruthy()
      for (const fr of Object.keys(t)) expect(PROFILS[id].attaques.some((a) => a.nom === fr), `${id} ${fr}`).toBe(true)
    }
  })
  it('un même nom français vient de deux noms anglais : choisi par monstre', () => {
    const pince = (id: string) => nomAttaque({ nom: 'Pince' }, PROFILS[id], 'en')
    expect(pince('chuul')).toBe('Pincer')
    expect(pince('giant-crab')).toBe('Claw')
    expect(nomAttaque({ nom: 'Domination' }, PROFILS.aboleth, 'en')).toBe('Dominate Mind')
    expect(nomAttaque({ nom: 'Entaille' }, PROFILS['giant-vulture'], 'en')).toBe('Gouge')
    expect(nomAttaque({ nom: 'Éclair' }, PROFILS['storm-giant'], 'en')).toBe('Thunderbolt')
    expect(nomAttaque({ nom: 'Éclair' }, PROFILS.archmage, 'en')).toBe('Lightning Bolt')
  })
  it('sans correspondance, le nom reste français, marqué lang="fr" en anglais', () => {
    const p = nouvellePartie([nouvelleFiche('guerrier')], ['gobelin'], 1)
    const pr = profilDe(p.monstres[0])
    // Le profil est partagé : on le remet comme il était.
    const copie = { ...pr.attaques[0] }
    try {
      Object.assign(pr.attaques[0], { nom: 'Frappe inconnue', des: 0, plus: 0 })
      p.monstres[0].intention = { attaque: 0, cible: p.heros[0].id }
      p.phase = 'heros'
      expect(figureDe('en', p, p.monstres[0].id)).toContain('<span class="coup"><span lang="fr">Frappe inconnue</span></span><span class="sr"> on Brunhild</span>')
      expect(figureDe('fr', p, p.monstres[0].id)).toContain('Frappe inconnue</span><span class="sr"> sur ')
    } finally {
      Object.assign(pr.attaques[0], copie)
    }
  })
  it('les noms sont dans les tableaux de l’examen et des infobulles', () => {
    expect(examen('en', 'gobelin')).toContain('Scimitar: 5 damage, +4 to hit, melee')
    expect(examen('fr', 'gobelin')).toContain('Cimeterre : 5 dégâts, +4 pour toucher, mêlée')
  })
})

describe('5. descriptions des monstres', () => {
  it('les 212 textes français sont rendus en anglais, sans mot français', () => {
    expect(new Set(MONSTRES.map((m) => m.description)).size).toBe(212)
    for (const m of MONSTRES) {
      const d = descriptionDe(m, 'en')
      expect(d, m.id).toBeTruthy()
      expect(d, m.id).not.toMatch(FRANCAIS)
      expect(d, m.id).not.toMatch(/\{|undefined|NaN/)
    }
  })
  it('la table ne sert qu’aux textes écrits à la main ; les autres suivent leur modèle', () => {
    const main = MONSTRES.filter((m) => !m.description.includes(' de puissance ')).map((m) => m.id)
    expect(Object.keys(DESCRIPTIONS_EN).sort()).toEqual([...main].sort())
    expect(descriptionDe(MONSTRES.find((m) => m.description.startsWith('Bête de puissance'))!, 'en')).toMatch(/^Beast of power /)
  })
  it('un modèle donne la même description à tous ceux qui le suivent', () => {
    const modele = (d: string) => d.replace(/ of power [\d/]+\./, ' of power N.').replace(/Strikes \d+ times/, 'Strikes N times')
    const vus = new Map<string, number>()
    for (const m of MONSTRES) if (m.description.includes(' de puissance ')) vus.set(modele(descriptionDe(m, 'en')), (vus.get(modele(descriptionDe(m, 'en'))) ?? 0) + 1)
    expect(vus.size).toBeLessThan(120)
    const corps = MONSTRES.find((m) => m.description === 'Bête de puissance 1/4. Se bat au corps à corps.')!
    expect(descriptionDe(corps, 'en')).toBe('Beast of power 1/4. Fights up close.')
  })
  it('« Frappe n fois par manche » : le nombre de coups', () => {
    const m = MONSTRES.find((x) => x.description.includes('Frappe 2 fois par manche'))!
    expect(descriptionDe(m, 'en')).toContain('Strikes 2 times per round.')
    expect(descriptionDe(m, 'fr')).toBe(m.description)
  })
  it('l’examen affiche la description dans la langue', () => {
    expect(examen('en', 'ogre')).toContain('<p lang="en">Lots of HP and devastating blows.</p>')
    expect(examen('fr', 'ogre')).toContain('<p>Beaucoup de PV et des coups dévastateurs.</p>')
  })
})

describe('6. examen d’un monstre', () => {
  it('chaque monstre, en anglais : aucun mot français, lang="en" partout', () => {
    for (const m of MONSTRES) {
      const h = examen('en', m.id)
      expect(texte(h), m.id).not.toMatch(FRANCAIS)
      expect(h, m.id).not.toContain('lang="fr"')
      expect(h, m.id).not.toContain('undefined')
      expect(h, m.id).toMatch(/^<div class="scene examen"><h2 lang="en">/)
      for (const li of h.matchAll(/<li([^>]*)>/g)) expect(li[1], m.id).toBe(' lang="en"')
      expect(h, m.id).toContain('lang="en">Read its profile in the SRD</button>')
    }
  })
  it('un monstre sans attaque, un monstre de soutien, un souffle', () => {
    const sans = MONSTRES.find((m) => !m.attaques.length)!
    expect(sans.attaques).toHaveLength(0)
    expect(examen('en', sans.id)).not.toMatch(FRANCAIS)
    const souffle = MONSTRES.find((m) => m.attaques.some((a) => a.type === 'souffle' && a.sauvegarde))!
    expect(examen('en', souffle.id)).toMatch(/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) save DC \d+/)
    const a: AttaqueMonstre = { nom: 'Soins', icone: 'x', type: 'soutien', nombre: 1, bonus: 0, des: 7, plus: 1, fois: 2, poids: 1, magie: true }
    expect(detailAttaque(a, PROFILS.priest ?? PROFILS.gobelin, 'en')).toBe('Cure Wounds (spell): heals 8 HP to a monster, 2 times per combat')
    expect(detailAttaque(a, PROFILS.gobelin, 'fr')).toBe('Soins (sort) : rend 8 PV à un monstre, 2 fois par combat')
  })
  it('monstre légendaire : volontés restantes, entamées, épuisées', () => {
    const l = MONSTRES.find((m) => m.legendaire?.volontes)!
    const max = l.legendaire!.volontes
    expect(examen('en', l.id)).toContain(max > 1 ? `avoids ${max} effects` : `avoids ${max} effect<`)
    expect(examen('en', l.id, 1)).toContain('Legendary resistance: avoids 1 effect<')
    expect(examen('en', l.id, 0)).toContain('Legendary resistance used up')
    expect(examen('fr', l.id, 0)).toContain('Volonté légendaire épuisée')
    expect(examen('en', l.id)).toContain('Legendary strikes')
  })
  it('particularités : chaque champ du profil', () => {
    const toutes = particularites(PROFILS.liche, 4, 'en').concat(particularites(PROFILS.troll, 0, 'en'), particularites(PROFILS.loup, 0, 'en'))
    for (const x of toutes) expect(x).not.toMatch(FRANCAIS)
    expect(particularites(PROFILS.loup, 0, 'en')).toContain('Advantage when another monster holds the front')
    expect(particularites(PROFILS.troll, 0, 'en')).toContain('Regeneration: 15 HP per round, except after fire or acid')
    expect(particularites(PROFILS.liche, 4, 'fr')).toEqual(particularites(PROFILS.liche, 4))
  })
  it('le lien vers le SRD garde le même data-nom ; en français le texte est celui d’avant', () => {
    expect(examen('en', 'ogre')).toContain('data-a="srd-nom" data-nom="Ogre" data-cle="srd-nom" lang="en">')
    expect(examen('fr', 'ogre')).toContain('data-cle="srd-nom">Lire son profil dans le SRD</button>')
  })
})

describe('7. changement de langue et clés', () => {
  it('le même combat rendu en anglais puis en français redonne le français d’avant', () => {
    const p: Partie = groupe()
    const fr = vueCombat(vue('fr', p))
    vueCombat(vue('en', p))
    expect(vueCombat(vue('fr', p))).toBe(fr)
    expect(empreinte(fr)).toBe(REFERENCE.groupe)
  })
  it('les clés monstre.* existent dans les deux langues avec les mêmes marques', () => {
    const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
    const c = CLES.filter((x) => x.startsWith('monstre.'))
    expect(c.length).toBeGreaterThan(30)
    for (const k of c) {
      expect(dictionnaire('en')[k], k).toBeTruthy()
      expect(marques(dictionnaire('en')[k]), k).toEqual(marques(dictionnaire('fr')[k]))
    }
  })
})

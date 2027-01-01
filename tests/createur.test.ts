import { describe, expect, it } from 'vitest'
import { ARMES, ARMURES } from '../src/moteur/armes'
import { CARTES, PAQUET_PLANCHER, sortsConseilles, tailleDuPaquet } from '../src/moteur/cartes'
import { sortsMax } from '../src/moteur/classes'
import { aDeuxMains, armesConseillees, ARMURES_CLASSE, auHasard, CARACS_HISTORIQUE, cartesDeClasse, changer, choisirStyle, choixDepart, donHumain, donsLibres, ficheDe, repartitionDe, STYLES, VALEURS } from '../src/moteur/createur'
import { CARACS, CLASSES, INFOS, lanceur, normaliser, nouvelleFiche } from '../src/moteur/fiches'
import { DONS, ESPECES, HISTORIQUES } from '../src/moteur/origines'
import { carteDuSort } from '../src/moteur/sorts'
import { agirCreateur, ETAPES, nouveauCreateur, vueCreateur, vueHerosCree, type EtatCreateur } from '../src/ui/createur'
import { CLES, dictionnaire } from '../src/ui/textes'

const suite = (e: EtatCreateur, ...clics: [string, string?][]) => clics.reduce((x, [q, id]) => agirCreateur(x, q, id), e)
const pour = (classe: string) => suite(nouveauCreateur(), ['classe', classe])

describe('le moteur du créateur', () => {
  it('les choix de départ donnent un héros proche du personnage type, à chaque classe et à plusieurs niveaux', () => {
    for (const classe of CLASSES) for (const niveau of [1, 3, 9, 20]) {
      const [f, type] = [ficheDe({ ...choixDepart(classe), niveau, espece: 'halfelin' }), nouvelleFiche(classe, niveau)]
      expect(f.mods[type.attaque], `${classe} ${niveau}`).toBe(type.mods[type.attaque])
      expect(f.mods.con, `${classe} ${niveau}`).toBeGreaterThanOrEqual(type.mods.con)
      expect(f.ca, `${classe} ${niveau}`).toBeGreaterThanOrEqual(type.ca - 1)
      expect(f.attaque).toBe(type.attaque)
      expect(f.emplacements).toEqual(type.emplacements)
      // Une fiche du créateur se relit sans rien perdre.
      expect(normaliser(f)).toEqual(f)
    }
  })
  it('chaque style nomme des armes, armures et sorts qui existent, et change vraiment le paquet ou l’attaque', () => {
    for (const classe of CLASSES) STYLES[classe].forEach((s, k) => {
      if (s.arme) expect(ARMES).toHaveProperty(s.arme)
      if (s.armure) expect(ARMURES_CLASSE[classe]).toContain(s.armure)
      for (const srd of s.sorts ?? []) expect(carteDuSort(srd), srd).toBeTruthy()
      const [avant, apres] = [choixDepart(classe), choisirStyle(choixDepart(classe), k + 1)].map((c) => ficheDe(c))
      expect([apres.arme, apres.sorts], `${classe} ${k + 1}`).not.toEqual([avant.arme, avant.sorts])
      if (lanceur(classe)) expect((apres.sorts ?? sortsConseilles(classe, 3)).length).toBe(sortsConseilles(classe, 3).length)
      expect(s.arme && s.bouclier && aDeuxMains({ arme: s.arme })).toBeFalsy()
    })
    for (const classe of CLASSES) for (const a of armesConseillees(classe)) expect(ARMES).toHaveProperty(a)
    for (const a of Object.values(ARMURES_CLASSE).flat()) expect(ARMURES).toHaveProperty(a)
    expect(Object.keys(CARACS_HISTORIQUE).sort()).toEqual(Object.keys(HISTORIQUES).sort())
  })
  it('la répartition utilise les six valeurs standard, et les bonus restent ceux que l’historique permet', () => {
    for (const classe of CLASSES) for (const historique of [...Object.keys(HISTORIQUES), 'mesure']) {
      const { scores, bonus } = repartitionDe({ ...choixDepart(classe), historique })
      expect(Object.values(scores).sort((a, b) => b - a)).toEqual(VALEURS)
      expect(bonus.deux).not.toBe(bonus.un)
      for (const c of [bonus.deux, bonus.un]) expect(CARACS_HISTORIQUE[historique] ?? CARACS).toContain(c)
    }
  })
  it('PV, CA et attaque suivent les choix : nain, style de défense, arme de finesse, bouclier', () => {
    const c = { ...choixDepart('guerrier'), espece: 'orc' }
    expect(ficheDe({ ...c, espece: 'nain' }).pvMax).toBe(ficheDe(c).pvMax + 3)
    expect(ficheDe({ ...c, dons: ['defense'] }).ca).toBe(ficheDe(c).ca + 1)
    const bretteur = ficheDe(choisirStyle(c, 2))
    expect([bretteur.attaque, bretteur.arme, bretteur.bouclier, bretteur.ca]).toEqual(['dex', 'rapiere', true, 17])
    // Une arme à deux mains fait poser le bouclier.
    expect(changer(choisirStyle(c, 2), { arme: 'espadon' }).bouclier).toBe(false)
    expect(ficheDe({ ...choixDepart('roublard'), arme: 'arc-long' }).attaque).toBe('dex')
  })
  it('l’humain n’a jamais deux fois le même don, et les dons libres laissent de côté ceux déjà donnés', () => {
    const c = { ...choixDepart('roublard'), historique: 'criminel', donHumain: 'vigilant' }
    expect(donHumain(c)).not.toBe('vigilant')
    expect(donsLibres(c)).not.toContain('vigilant')
    expect(donsLibres(c).some((d) => DONS[d].epique)).toBe(false)
    expect(donsLibres({ ...c, niveau: 19 }).some((d) => DONS[d].epique)).toBe(true)
  })
  it('mettre des cartes de côté garde les limites du paquet, et baisser le niveau écarte ce qui n’est plus permis', () => {
    let c = choixDepart('guerrier')
    for (let k = 0; k < 6; k++) c = cartesDeClasse(c).gardees.find((x) => x.prise && x.choix)?.choix ?? c
    expect(c.retirees.length).toBeGreaterThan(0)
    expect(c.retirees.length).toBeLessThanOrEqual(3)
    expect(tailleDuPaquet(ficheDe(c))).toBeGreaterThanOrEqual(PAQUET_PLANCHER)
    const prise = cartesDeClasse(c).avenir.find((x) => x.choix)!
    c = prise.choix!
    expect(ficheDe(c).cartesPrises).toEqual([prise.carte.id])
    const bas = changer(c, { niveau: 1 })
    expect(bas.retirees).toEqual(ficheDe(bas).cartesRetirees ?? [])
    expect(bas.prises).toEqual(ficheDe(bas).cartesPrises ?? [])
  })
  it('« Au hasard » donne toujours un héros complet, au niveau demandé', () => {
    for (let n = 0; n < 60; n++) {
      let k = n
      const f = ficheDe(auHasard(5, () => (k = (k * 7919 + 13) % 1000) / 1000))
      expect(f.niveau).toBe(5)
      expect(f.espece! in ESPECES).toBe(true)
      expect(normaliser(f)).toEqual(f)
    }
  })
})

describe('les clics', () => {
  it('une demande inconnue ne change rien', () => {
    const e = nouveauCreateur()
    for (const [q, id] of [['classe', 'pirate'], ['espece', 'x'], ['historique', 'toString'], ['arme', 'constructor'], ['objet', 'x'], ['sort', 'fireball'], ['etape', '9'], ['style', '4'], ['rien', '']]) expect(agirCreateur(e, q, id), q).toBe(e)
  })
  it('échanger deux caractéristiques, puis revenir à la répartition conseillée', () => {
    const e = nouveauCreateur()
    const avant = repartitionDe(e.choix)
    const apres = suite(e, ['carac', 'for'], ['carac', 'cha'])
    const r = repartitionDe(apres.choix)
    expect([r.scores.for, r.scores.cha]).toEqual([avant.scores.cha, avant.scores.for])
    expect(r.bonus).toEqual(avant.bonus)
    expect(apres.carac).toBeNull()
    expect(repartitionDe(suite(apres, ['forces-conseil']).choix)).toEqual(avant)
  })
  it('le +2 et le +1 ne vont jamais à la même caractéristique', () => {
    const e = suite(nouveauCreateur(), ['deux', 'dex'], ['un', 'dex'])
    expect(repartitionDe(e.choix).bonus.un).toBe('dex')
    expect(repartitionDe(e.choix).bonus.deux).not.toBe('dex')
    expect(agirCreateur(e, 'deux', 'cha')).toBe(e)
    expect(repartitionDe(suite(e, ['historique', 'mesure'], ['deux', 'cha']).choix).bonus.deux).toBe('cha')
  })
  it('un sort de trop est refusé avec sa raison ; un sort retiré laisse la place', () => {
    let e = pour('magicien')
    const max = sortsMax('magicien', 3)
    for (const c of Object.values(CARTES)) if (c.srd) e = agirCreateur(e, 'sort', c.id)
    while (ficheDe(e.choix).sorts!.length < max) {
      const avant = e
      for (const c of Object.values(CARTES)) if (c.srd && !ficheDe(e.choix).sorts!.includes(c.id) && ficheDe(e.choix).sorts!.length < max) e = agirCreateur(e, 'sort', c.id)
      if (e === avant) break
    }
    const pris = ficheDe(e.choix).sorts!
    expect(pris.length).toBe(max)
    const autre = Object.values(CARTES).find((c) => c.srd === 'Sleep' && !pris.includes(c.id)) ?? Object.values(CARTES).find((c) => c.srd === 'Grease' && !pris.includes(c.id)) ?? Object.values(CARTES).find((c) => c.srd === 'Web' && !pris.includes(c.id))
    if (autre) {
      const refuse = agirCreateur(e, 'sort', autre.id)
      expect(refuse.refus).toBe('sorts')
      expect(refuse.choix).toBe(e.choix)
      expect(ficheDe(suite(e, ['sort', pris[0]], ['sort', autre.id]).choix).sorts).toContain(autre.id)
    }
  })
  it('changer de classe garde le nom, le niveau et l’espèce ; un objet pris compte dans la CA', () => {
    const e = { ...nouveauCreateur(), choix: { ...choixDepart(), nom: 'Zoé' } }
    const x = suite(e, ['niveau', 'plus'], ['famille', 'nain'], ['arme', 'rapiere'], ['classe', 'moine'])
    expect([x.choix.nom, x.choix.niveau, x.choix.espece, x.choix.arme]).toEqual(['Zoé', 4, 'nain', ''])
    const avec = agirCreateur(x, 'objet', 'ring-of-protection')
    expect(avec.choix.objets).toEqual(['ring-of-protection'])
    expect(ficheDe(avec.choix).ca).toBe(ficheDe(x.choix).ca + 1)
    expect(ficheDe(agirCreateur(avec, 'objet-oter', 'ring-of-protection').choix).ca).toBe(ficheDe(x.choix).ca)
  })
  it('le bouclier est refusé avec une arme à deux mains', () => {
    const e = suite(nouveauCreateur(), ['armure', 'harnois'], ['arme', 'espadon'], ['bouclier'])
    expect(e.refus).toBe('bouclier')
    expect(ficheDe(e.choix).bouclier).toBeUndefined()
  })
})

describe('l’écran', () => {
  const texte = (h: string) => h.replace(/<span lang="fr">.*?<\/span>/g, '').replace(/<[^>]+>/g, ' ')
  it('chaque étape de chaque classe s’affiche, sans valeur manquante ni clé en double, et le choix en cours est le seul arrêt de Tab de son groupe', () => {
    for (const l of ['fr', 'en'] as const) for (const classe of CLASSES) for (let k = 0; k < ETAPES.length; k++) {
      const html = vueCreateur({ ...pour(classe), etape: k, donsOuverts: true, toutesArmes: true }, l)
      expect(html, `${classe} ${k}`).not.toMatch(/undefined|NaN|\[object|\{\w+\}/)
      const cles = [...html.matchAll(/data-cle="([^"]+)"/g)].map((m) => m[1])
      expect(new Set(cles).size, `${classe} ${k}`).toBe(cles.length)
      for (const [, groupe] of html.matchAll(/role="group"[^>]*>(.*?)<\/div>/gs)) if (groupe.includes('<button')) expect(groupe.match(/<button (?!tabindex="-1")/g)?.length).toBeGreaterThan(0)
    }
  })
  it('un nom saisi est échappé, et garde la place du nom d’exemple', () => {
    const e = nouveauCreateur()
    e.choix.nom = '<b>"x'
    expect(vueCreateur(e, 'fr')).not.toContain('<b>"x')
    expect(vueHerosCree(ficheDe(e.choix), true, 'fr')).not.toContain('<b>"x')
    expect(vueCreateur(nouveauCreateur(), 'en')).toContain('placeholder="Brunhild"')
  })
  it('en anglais, aucune phrase du créateur ne reste en français', () => {
    for (const classe of CLASSES) for (let k = 0; k < ETAPES.length; k++) expect(texte(vueCreateur({ ...pour(classe), etape: k }, 'en')), `${classe} ${k}`).not.toMatch(/\b(le|les|une|des|avec|sans|pour|dans|sorts|Touchez|Choisissez)\b/)
    const memes = new Set(['createur.quoi', 'createur.bonus', 'createur.type.action', 'createur.type.bonus', 'createur.espece.gnome', 'createur.espece.goliath', 'createur.espece.orc'])
    for (const c of CLES.filter((x) => x.startsWith('createur.') && !memes.has(x))) expect(dictionnaire('en')[c], c).not.toBe(dictionnaire('fr')[c])
  })
  it('INFOS a une phrase et deux styles pour chaque classe', () => {
    for (const c of Object.keys(INFOS)) for (const cle of [`createur.phrase.${c}`, `createur.style.${c}.1`, `createur.style.${c}.2.texte`]) expect(CLES).toContain(cle)
  })
})

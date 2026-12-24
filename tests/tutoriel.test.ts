// Ticket #106 : le tutoriel jouable. Le moteur (`src/moteur/tutoriel.ts`), les textes, les vues et la sauvegarde.
import { reglerTouches } from '../src/ui/clavier'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agir } from '../src/moteur/combat'
import { nouvelleCampagne } from '../src/moteur/campagne'
import { CARTES } from '../src/moteur/cartes'
import { CLASSES_DEPART } from '../src/moteur/classes'
import { nouvelleFiche } from '../src/moteur/fiches'
import { actionPourPasser, admise, BASE_TUTORIEL, cartePourEffort, devant, fichesTutoriel, LECONS, montre, MONSTRES_TUTORIEL, partieTutoriel, sortDuTutoriel, type EtatTuto, cleDeAction } from '../src/moteur/tutoriel'
import type { Action, Partie } from '../src/moteur/types'
import { vueAccueil } from '../src/ui/accueil'
import { vueCombat, type VueCombat } from '../src/ui/combat'
import { vueRegles } from '../src/ui/regles'
import { charger, sauver } from '../src/ui/stockage'
import { dictionnaire, LANGUES, t, type Cle } from '../src/ui/textes'
import { boutonsBulle, cleTexte, consigne, toucheDe, vueFinTutoriel, vuePropose } from '../src/ui/tutoriel'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const etat = (partie: Partie, actif = 'guerrier', choisie: string | null = null, effort: string[] = []): EtatTuto => ({ partie, actif, choisie, effort })
const commande = (nom: string, id?: string, uid?: string) => ({ nom, id, uid })
/** La vue de combat telle que l'écran la fait pour cet état. */
const vue = (e: EtatTuto): VueCombat => ({ partie: e.partie, actif: e.actif, choisie: e.choisie, effort: e.effort, scene: null, message: '', examine: null, rapide: false, auto: [], tutoriel: true })

/** Le parcours attendu, leçon par leçon, avec les commandes du joueur. Rend la partie à la fin de chaque leçon. */
function parcours(choix: { cible?: (p: Partie, leçon: number) => string } = {}) {
  let p = partieTutoriel()
  const cible = (leçon: number) => choix.cible?.(p, leçon) ?? devant(p).id
  const jouer = (i: number, a: Action) => {
    const avant = p
    p = agir(p, a)
    return LECONS[i].reussie(a, avant, p)
  }
  const dits: string[] = []
  const note = (i: number, e: EtatTuto) => { const m = montre(LECONS[i], e); dits.push(`${LECONS[i].id}:${m.etape || '-'}:${m.cle}`); return m }

  // 1 et 2 : à lire.
  for (const i of [0, 1]) { note(i, etat(p)); expect(actionPourPasser(LECONS[i], etat(p))).toBeNull() }

  // 3 : prendre la carte, choisir la cible, jouer.
  expect(note(2, etat(p))).toEqual({ etape: 'carte', cle: 'carte-base' })
  expect(admise(LECONS[2], commande('carte', undefined, BASE_TUTORIEL), etat(p))).toBe(true)
  expect(note(2, etat(p, 'guerrier', BASE_TUTORIEL))).toMatchObject({ etape: 'cible' })
  const c3 = cible(2)
  expect(admise(LECONS[2], commande('figure', c3), etat(p, 'guerrier', BASE_TUTORIEL))).toBe(true)
  expect(jouer(2, { type: 'base', heros: 'guerrier', cible: c3 })).toBe(true)

  // 4 et 5 : à lire.
  for (const i of [3, 4]) note(i, etat(p))

  // 6 : changer de héros, lancer un sort.
  expect(note(5, etat(p, 'guerrier'))).toEqual({ etape: 'heros', cle: 'onglet-magicien' })
  expect(admise(LECONS[5], commande('actif', 'magicien'), etat(p))).toBe(true)
  const sort = sortDuTutoriel(p)!
  expect(note(5, etat(p, 'magicien'))).toEqual({ etape: 'carte', cle: `carte-${sort.uid}` })
  expect(admise(LECONS[5], commande('carte', undefined, sort.uid), etat(p, 'magicien'))).toBe(true)
  expect(note(5, etat(p, 'magicien', sort.uid))).toMatchObject({ etape: 'cible' })
  expect(jouer(5, { type: 'carte', heros: 'magicien', uid: sort.uid, cible: cible(5) })).toBe(true)
  expect(p.heros[1].emplacements.reduce((s, n) => s + n, 0)).toBeLessThan(fichesTutoriel()[1].emplacements.reduce((s, n) => s + n, 0))

  // 7 : avancer ou reculer.
  expect(note(6, etat(p, 'magicien'))).toEqual({ etape: 'rang', cle: 'rang' })
  expect(jouer(6, { type: 'rang', heros: 'magicien' })).toBe(true)
  expect(p.heros[1].rang).toBe('avant')

  // 8 : finir la manche, puis réagir à un coup s'il y en a un.
  expect(note(7, etat(p, 'magicien'))).toEqual({ etape: '', cle: 'fin' })
  const avantFin = p
  let fini = jouer(7, { type: 'fin' })
  while (p.phase === 'reaction') {
    expect(fini).toBe(false)
    expect(note(7, etat(p, 'magicien')).etape).toBe('reaction')
    expect(admise(LECONS[7], commande('carte', undefined, BASE_TUTORIEL), etat(p))).toBe(false)
    expect(admise(LECONS[7], commande('laisser'), etat(p))).toBe(true)
    fini = jouer(7, { type: 'laisser' })
  }
  expect(fini).toBe(true)
  expect(p.manche).toBe(avantFin.manche + 1)

  // 9 : sacrifier une carte.
  expect(note(8, etat(p, 'magicien'))).toEqual({ etape: 'heros', cle: 'onglet-guerrier' })
  expect(note(8, etat(p, 'guerrier'))).toEqual({ etape: 'carte', cle: 'carte-base' })
  expect(note(8, etat(p, 'guerrier', BASE_TUTORIEL))).toEqual({ etape: 'effort', cle: `effort-${cartePourEffort(p, 'guerrier')}` })
  const sacrifiee = cartePourEffort(p, 'guerrier')!
  const c9 = cible(8)
  // Tant que rien n'est sacrifié, la cible est refusée : la leçon veut l'effort.
  expect(admise(LECONS[8], commande('figure', c9), etat(p, 'guerrier', BASE_TUTORIEL))).toBe(false)
  expect(note(8, etat(p, 'guerrier', BASE_TUTORIEL, [sacrifiee]))).toMatchObject({ etape: 'cible' })
  expect(admise(LECONS[8], commande('figure', c9), etat(p, 'guerrier', BASE_TUTORIEL, [sacrifiee]))).toBe(true)
  // Sans effort, l'attaque ne réussit pas la leçon (sans être jouée : la partie ne bouge pas).
  const sans: Action = { type: 'base', heros: 'guerrier', cible: c9 }
  expect(LECONS[8].reussie(sans, p, agir(p, sans))).toBe(false)
  expect(jouer(8, { type: 'base', heros: 'guerrier', cible: c9, effort: [sacrifiee] })).toBe(true)
  return { p, dits }
}

/** « Passer cette étape » partout : chaque leçon joue l'action attendue, jusqu'à la victoire. */
function toutPasser(choix: { depart?: Partie } = {}) {
  let p = choix.depart ?? partieTutoriel()
  let i = 0
  const parties: Partie[] = [p]
  for (let tours = 0; i < LECONS.length && tours < 60; tours++) {
    const lecon = LECONS[i]
    if (lecon.lire) { i++; continue }
    const a = actionPourPasser(lecon, etat(p))!
    const apres = agir(p, a)
    if (lecon.reussie(a, p, apres)) i++
    p = apres
    parties.push(p)
  }
  return { p, i, parties }
}

describe('1. la partie de départ', () => {
  it('deux héros d’exemple de niveau 3 face à deux gobelins, qui visent le guerrier', () => {
    const p = partieTutoriel()
    expect(p.heros.map((h) => [h.id, h.niveau, h.rang])).toEqual([['guerrier', 3, 'avant'], ['magicien', 3, 'arriere']])
    expect(p.monstres.map((m) => [m.profil, m.rang])).toEqual(MONSTRES_TUTORIEL.map((m) => [m, 'avant']))
    expect(p.monstres.every((m) => m.intention?.cible === 'guerrier')).toBe(true)
    expect(p.manche).toBe(1)
  })
  it('est toujours la même : mêmes cartes en main, même pioche du destin', () => {
    expect(partieTutoriel()).toEqual(partieTutoriel())
    expect(partieTutoriel().heros.map((h) => h.main.map((c) => c.carte))).toEqual(partieTutoriel().heros.map((h) => h.main.map((c) => c.carte)))
  })
  it('a de quoi faire toutes les leçons : un sort pour le magicien, une carte à sacrifier pour le guerrier', () => {
    const p = partieTutoriel()
    expect(sortDuTutoriel(p)).toBeTruthy()
    expect(CARTES[sortDuTutoriel(p)!.carte].emplacement).toBeGreaterThan(0)
    expect(cartePourEffort(p, 'guerrier')).toBeTruthy()
    expect(LECONS).toHaveLength(10)
  })
  it('ne partage rien avec les fiches du joueur', () => {
    const avant = JSON.stringify(CLASSES_DEPART.map((c) => nouvelleFiche(c)))
    toutPasser()
    expect(JSON.stringify(CLASSES_DEPART.map((c) => nouvelleFiche(c)))).toBe(avant)
    expect(fichesTutoriel()).not.toBe(fichesTutoriel())
  })
})

describe('2. le parcours, leçon par leçon', () => {
  it('chaque leçon montre le bon élément, admet ses commandes et réussit avec l’action attendue', () => {
    const { p, dits } = parcours()
    expect(p.phase).toBe('heros')
    expect(p.monstres.some((m) => m.pv > 0)).toBe(true)
    expect(dits.map((d) => d.split(':')[0])).toContain('effort')
  })
  it('le gobelin de devant ou l’autre : les deux cibles réussissent la leçon, et personne ne perd', () => {
    // Le n-ième monstre encore debout (le premier s'il n'y en a plus assez).
    for (const n of [0, 1]) {
      const { p } = parcours({ cible: (x) => (x.monstres.filter((m) => m.pv > 0)[n] ?? devant(x)).id })
      expect(p.heros.every((h) => h.pv > 0)).toBe(true)
    }
  })
  it('une action hors leçon est refusée, mais pas les infobulles, le journal, les règles ni le SRD', () => {
    const p = partieTutoriel()
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const hors of [commande('esquive'), commande('fouiller', 'avant'), commande('jouer'), commande('carte', undefined, 'inconnue'), commande('fin-confirmee'), commande('rejouer')]) {
        // `fin` est permise à la leçon de la fin de manche, et rien d'autre.
        if (LECONS[i].id === 'fin' && hors.nom === 'fin-confirmee') continue
        expect(admise(LECONS[i], hors, etat(p)), `${LECONS[i].id} / ${hors.nom}`).toBe(false)
      }
      for (const libre of ['journal', 'regles', 'srd', 'srd-lire', 'srd-nom', 'raccourcis', 'fermer', 'tuto-quitter', 'quitter', 'abandonner']) expect(admise(LECONS[i], commande(libre), etat(p))).toBe(true)
    }
  })
  it('la dernière leçon laisse tout faire, sauf rejouer et les réactions automatiques du joueur', () => {
    const p = partieTutoriel()
    for (const nom of ['esquive', 'rang', 'fin', 'carte', 'figure', 'actif']) expect(admise(LECONS[9], commande(nom), etat(p))).toBe(true)
    for (const nom of ['rejouer', 'auto']) expect(admise(LECONS[9], commande(nom), etat(p))).toBe(false)
  })
  it('un coup en attente ne laisse que réagir ou laisser, à toute leçon', () => {
    // La manche est finie par un coup qui attend une réaction : on cherche le moment où le jeu s'arrête.
    let p = partieTutoriel()
    for (const a of [{ type: 'base', heros: 'guerrier', cible: 'm0' }, { type: 'rang', heros: 'magicien' }, { type: 'fin' }] as Action[]) {
      p = agir(p, a)
      if (p.phase === 'reaction') break
    }
    expect(p.phase).toBe('reaction')
    const o = p.attente!.options[0]
    for (const lecon of LECONS) {
      expect(admise(lecon, commande('reagir', o.heros, o.uid), etat(p))).toBe(true)
      expect(admise(lecon, commande('laisser'), etat(p))).toBe(true)
      expect(admise(lecon, commande('esquive'), etat(p))).toBe(false)
      expect(montre(lecon, etat(p))).toEqual({ etape: 'reaction', cle: `reagir-${o.uid}` })
      expect(actionPourPasser(lecon, etat(p))).toEqual({ type: 'laisser' })
    }
  })
})

describe('3. « Passer cette étape » partout', () => {
  it('mène à la victoire sans qu’aucun héros tombe', () => {
    const { p, i, parties } = toutPasser()
    expect(i).toBe(LECONS.length)
    expect(p.phase).toBe('victoire')
    expect(parties.every((x) => x.heros.every((h) => h.pv > 0))).toBe(true)
  })
  it('les deux monstres sont encore debout au début de la dernière leçon, qui a donc de quoi faire', () => {
    let p = partieTutoriel()
    for (let i = 0; i < 9; i++) {
      if (LECONS[i].lire) continue
      let fini = false
      for (let n = 0; !fini && n < 5; n++) {
        const a = actionPourPasser(LECONS[i], etat(p))!
        const apres = agir(p, a)
        fini = LECONS[i].reussie(a, p, apres)
        p = apres
      }
    }
    expect(p.phase).toBe('heros')
    expect(p.monstres.filter((m) => m.pv > 0).length).toBeGreaterThan(0)
  })
  it('perdre est impossible en suivant les leçons : le guerrier et le magicien gardent des PV', () => {
    const { parties } = toutPasser()
    const pires = Math.min(...parties.flatMap((x) => x.heros.map((h) => h.pv)))
    expect(pires).toBeGreaterThan(10)
  })
  it('le déroulé est celui que le texte annonce : le premier coup touche, le sort abat un gobelin, un coup attend une réaction', () => {
    const { parties } = toutPasser()
    // parties[0] : le départ ; [1] : après l'attaque de la leçon 3 ; [2] : après le sort de la leçon 6.
    expect(parties[1].monstres[0].pv).toBeLessThan(parties[0].monstres[0].pv)
    expect(parties[2].monstres[0].pv).toBe(0)
    expect(parties.some((x) => x.phase === 'reaction')).toBe(true)
  })
  it('« Passer » ne plante pas dans un état inattendu : un autre héros actif, une carte déjà prise, plus de sort', () => {
    const p = partieTutoriel()
    for (const lecon of LECONS) for (const e of [etat(p, 'magicien'), etat(p, 'guerrier', BASE_TUTORIEL, ['x'])]) expect(() => actionPourPasser(lecon, e)).not.toThrow()
    const sansSort = structuredClone(p)
    sansSort.heros[1].main = []
    expect(actionPourPasser(LECONS[5], etat(sansSort))).toBeNull()
  })
  it('la leçon à lire n’a pas d’action', () => {
    for (const l of LECONS.filter((x) => x.lire)) expect(l.passer(etat(partieTutoriel()))).toBeNull()
    expect(LECONS.filter((x) => x.lire).map((x) => x.id)).toEqual(['plateau', 'annonces', 'destin', 'jetons'])
  })
})

describe('4. les textes', () => {
  const etapes = (id: string) => LECONS.find((l) => l.id === id)!.etapes
  it('chaque leçon a son texte dans les deux langues, sans accolade oubliée', () => {
    for (const l of LECONS) for (const etape of [...l.etapes, 'heros', 'reaction']) for (const langue of LANGUES) {
      const texte = t(langue, cleTexte(l.id, etape), { carte: 'Carte', nom: 'Nom' })
      expect(texte, `${l.id}/${etape}/${langue}`).toBeTruthy()
      expect(texte).not.toMatch(/[{}]/)
    }
    expect(etapes('effort')).toEqual(['carte', 'effort', 'cible'])
  })
  it('deux phrases courtes au plus par consigne', () => {
    for (const l of LECONS) for (const etape of l.etapes) for (const langue of LANGUES) {
      const phrases = t(langue, cleTexte(l.id, etape), { carte: 'Carte', nom: 'Nom' }).split(/[.!?](?:\s|$)/).filter(Boolean)
      expect(phrases.length, `${l.id}/${etape}/${langue}`).toBeLessThanOrEqual(2)
    }
  })
  it('toutes les clés du tutoriel existent dans les deux langues', () => {
    const cles = Object.keys(dictionnaire('fr')).filter((c) => c.startsWith('tutoriel.'))
    expect(cles.length).toBeGreaterThan(40)
    for (const c of cles) {
      expect(dictionnaire('en')[c as Cle], c).toBeTruthy()
      // Les mêmes marques à remplacer dans les deux langues.
      expect(dictionnaire('en')[c as Cle].match(/\{\w+\}/g)?.sort(), c).toEqual(dictionnaire('fr')[c as Cle].match(/\{\w+\}/g)?.sort())
    }
  })
})

describe('5. la bulle et le contour', () => {
  it('l’élément montré existe dans le combat affiché, à chaque étape', () => {
    let p = partieTutoriel()
    const sort = sortDuTutoriel(p)!
    const verifier = (i: number, e: EtatTuto) => {
      const c = consigne(i, e, 'fr')
      expect(c.texte).toBeTruthy()
      if (c.cle) expect(vueCombat(vue(e)), `${LECONS[i].id} : ${c.cle}`).toContain(`data-cle="${c.cle}"`)
      return c
    }
    for (const i of [0, 1, 3, 4]) verifier(i, etat(p))
    verifier(2, etat(p)); verifier(2, etat(p, 'guerrier', BASE_TUTORIEL))
    verifier(5, etat(p)); verifier(5, etat(p, 'magicien')); verifier(5, etat(p, 'magicien', sort.uid))
    verifier(6, etat(p, 'magicien'))
    verifier(7, etat(p, 'magicien'))
    p = agir(agir(agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' }), { type: 'rang', heros: 'magicien' }), { type: 'fin' })
    while (p.phase === 'reaction') p = agir(p, { type: 'laisser' })
    verifier(8, etat(p, 'magicien')); verifier(8, etat(p, 'guerrier')); verifier(8, etat(p, 'guerrier', BASE_TUTORIEL))
    verifier(8, etat(p, 'guerrier', BASE_TUTORIEL, [cartePourEffort(p, 'guerrier')!]))
  })
  it('« Suivant » pour une leçon à lire, « Passer cette étape » sinon, « Quitter le tutoriel » toujours', () => {
    const p = partieTutoriel()
    const lire = boutonsBulle(consigne(0, etat(p), 'fr'), 'fr')
    expect(lire).toContain('data-a="tuto-suivant"')
    expect(lire).not.toContain('tuto-passer')
    const jeu = boutonsBulle(consigne(2, etat(p), 'fr'), 'fr')
    expect(jeu).toContain('data-a="tuto-passer"')
    expect(jeu).toContain('Passer cette étape')
    for (const html of [lire, jeu, boutonsBulle(consigne(9, etat(p), 'en'), 'en')]) expect(html).toContain('data-a="tuto-quitter"')
    expect(boutonsBulle(consigne(9, etat(p), 'en'), 'en')).toContain('A hint')
  })
  it('à la dernière leçon, rien n’est entouré avant la demande d’un indice', () => {
    const p = partieTutoriel()
    expect(consigne(9, etat(p), 'fr').cle).toBe('')
    expect(consigne(9, etat(p), 'fr', { indice: true }).cle).toMatch(/^(carte|onglet|fig|rang|fin)/)
    expect(consigne(9, etat(p), 'fr', { indice: true }).texte).toContain('entouré')
  })
  it('au clavier, la consigne nomme la touche ; à la souris, non', () => {
    const p = partieTutoriel()
    expect(consigne(2, etat(p), 'fr', { clavier: true }).texte).toContain('Touche : 1.')
    expect(consigne(2, etat(p), 'en', { clavier: true }).texte).toContain('Key: 1.')
    expect(consigne(2, etat(p), 'fr').texte).not.toContain('Touche')
    expect(consigne(2, etat(p, 'guerrier', BASE_TUTORIEL), 'fr', { clavier: true }).texte).toContain('← → puis Entrée')
    // Une leçon à lire n'a pas de touche à nommer : « Suivant » a le focus.
    expect(consigne(0, etat(p), 'fr', { clavier: true }).texte).not.toContain('Touche')
    expect(toucheDe('rang', etat(p), 'fr')).toBe('M')
    expect(toucheDe('fin', etat(p), 'fr')).toBe('T')
    expect(toucheDe('onglet-magicien', etat(p), 'fr')).toBe('H')
  })
  it('la carte du sort montrée est la deuxième de la main, au bon numéro de touche', () => {
    const p = partieTutoriel()
    const sort = sortDuTutoriel(p)!
    const n = p.heros[1].main.findIndex((c) => c.uid === sort.uid) + 2
    expect(toucheDe(`carte-${sort.uid}`, etat(p, 'magicien'), 'fr')).toBe(String(n))
  })
  it('le texte nomme la carte du jeu, dans la langue choisie', () => {
    const p = partieTutoriel()
    expect(consigne(2, etat(p), 'fr').texte).toContain('Épée longue')
    expect(consigne(2, etat(p), 'en').texte).toContain('Longsword')
  })
})

describe('6. l’accueil et les règles', () => {
  it('l’accueil propose « Apprendre à jouer » et « Non merci » à un nouveau joueur, sans bouton discret', () => {
    const html = vueAccueil(charger())
    expect(html).toContain('Apprendre à jouer')
    expect(html).toContain('Non merci')
    expect(html).not.toContain('data-cle="tutoriel"')
    expect(html.indexOf('tuto-propose')).toBeLessThan(html.indexOf('t-groupe'))
  })
  it('après un refus, la proposition disparaît pour de bon, et un bouton « Tutoriel » reste', () => {
    const r = charger()
    r.tutoriel.propose = false
    sauver(r)
    const html = vueAccueil(charger())
    expect(html).not.toContain('Non merci')
    expect(html).toContain('data-a="tuto-lancer" data-cle="tutoriel"')
  })
  it('les règles en bref ont le bouton « Tutoriel » depuis l’accueil, pas pendant un combat', () => {
    expect(vueRegles('fr', true)).toContain('data-a="tuto-lancer"')
    expect(vueRegles('en', true)).toContain('Tutorial')
    expect(vueRegles('fr')).not.toContain('tuto-lancer')
  })
  it('la proposition est dans les deux langues', () => {
    expect(vuePropose('en')).toContain('Learn to play')
    expect(vuePropose('en')).toContain('No thanks')
  })
  it('l’écran de fin mène aux cartes combinées, à la campagne, au personnage, au meneur, puis au premier combat', () => {
    const html = vueFinTutoriel('fr')
    for (const a of ['data-a="regles"', 'data-id="campagne"', 'data-id="creer"', 'data-id="importer"', 'data-id="meneur"', 'data-a="tuto-lancer-combat"']) expect(html, a).toContain(a)
    expect(html).toContain('Lancer mon premier combat')
    expect(vueFinTutoriel('en')).toContain('Start my first combat')
  })
  it('la fin du combat du tutoriel ne reporte rien sur les fiches et mène à l’écran de fin', () => {
    const { p } = toutPasser()
    const html = vueCombat({ ...vue(etat(p)), partie: p })
    expect(html).toContain('data-a="tuto-fin"')
    expect(html).not.toContain('data-a="rejouer"')
    expect(html).not.toContain('reportés')
  })
})

describe('7. la sauvegarde', () => {
  const ecrire = (plus: object) => { contenu = JSON.stringify(plus) }

  it('un nouveau joueur se voit proposer le tutoriel, même après une écriture sans rien d’autre', () => {
    expect(charger().tutoriel).toEqual({ propose: true, etape: null, partie: null })
    sauver(charger())
    expect(charger().tutoriel.propose).toBe(true)
  })
  it('un refus est gardé pour de bon', () => {
    const r = charger()
    r.tutoriel.propose = false
    sauver(r)
    expect(charger().tutoriel.propose).toBe(false)
  })
  it('un joueur existant n’est pas sollicité : combat, départ, campagne ou fiche modifiée', () => {
    const base = charger()
    const partie = partieTutoriel()
    const campagne = nouvelleCampagne(base.fiches.slice(0, 2), 3)
    const modifiee = { ...base.fiches[0], nom: 'Odile' }
    ecrire({ partie }); expect(charger().tutoriel.propose).toBe(false)
    ecrire({ depart: { fiches: base.fiches, monstres: ['gobelin'] } }); expect(charger().tutoriel.propose).toBe(false)
    ecrire({ campagne }); expect(charger().tutoriel.propose).toBe(false)
    ecrire({ fiches: [modifiee, ...base.fiches.slice(1)] }); expect(charger().tutoriel.propose).toBe(false)
    ecrire({ fiches: base.fiches.slice(1) }); expect(charger().tutoriel.propose).toBe(false)
    // Des fiches de départ intactes ne comptent pas comme « a déjà joué ».
    ecrire({ fiches: base.fiches }); expect(charger().tutoriel.propose).toBe(true)
  })
  it('une proposition enregistrée n’éclipse pas un joueur qui a joué depuis', () => {
    ecrire({ tutoriel: { propose: true, etape: null, partie: null }, partie: partieTutoriel() })
    expect(charger().tutoriel.propose).toBe(false)
  })
  it('recharger la page reprend à la même leçon, avec le même combat', () => {
    const r = charger()
    let p = partieTutoriel()
    p = agir(p, { type: 'base', heros: 'guerrier', cible: 'm0' })
    r.tutoriel = { propose: false, etape: 3, partie: p }
    sauver(r)
    const relu = charger().tutoriel
    expect(relu.etape).toBe(3)
    expect(relu.partie).toEqual(p)
  })
  it('l’écran de fin se reprend aussi', () => {
    const r = charger()
    r.tutoriel = { propose: false, etape: LECONS.length, partie: null }
    sauver(r)
    expect(charger().tutoriel).toEqual({ propose: false, etape: LECONS.length, partie: null })
  })
  it('le tutoriel n’abîme ni le groupe, ni les fiches, ni la campagne, ni le combat enregistré', () => {
    const avant = charger()
    const campagne = nouvelleCampagne(avant.fiches.slice(0, 2), 3)
    const r = { ...avant, campagne, partie: partieTutoriel() }
    sauver(r)
    const milieu = charger()
    milieu.tutoriel = { propose: false, etape: 4, partie: agir(partieTutoriel(), { type: 'base', heros: 'guerrier', cible: 'm0' }) }
    sauver(milieu)
    const apres = charger()
    expect(apres.fiches).toEqual(avant.fiches)
    expect(apres.groupe).toEqual(avant.groupe)
    expect(apres.campagne).toEqual(milieu.campagne)
    expect(apres.partie).toEqual(r.partie)
    expect(apres.depart).toEqual(milieu.depart)
  })
  it.each([
    ['une étape hors des leçons', { propose: false, etape: 99, partie: null }],
    ['une étape négative', { propose: false, etape: -1, partie: null }],
    ['une étape décimale', { propose: false, etape: 1.5, partie: null }],
    ['une étape en texte', { propose: false, etape: '3', partie: null }],
    ['un combat absent', { propose: false, etape: 3 }],
    ['un combat sans héros', { propose: false, etape: 3, partie: { heros: [], monstres: [{}] } }],
    ['un combat sans monstres', { propose: false, etape: 3, partie: { heros: [{ id: 'guerrier' }, { id: 'magicien' }], monstres: [] } }],
    ['d’autres héros que ceux du tutoriel', { propose: false, etape: 3, partie: { heros: [{ id: 'clerc' }], monstres: [{}] } }],
    ['un combat qui n’est pas un objet', { propose: false, etape: 3, partie: 'abîmé' }],
    ['un héros nul', { propose: false, etape: 3, partie: { heros: [null, { id: 'guerrier' }, { id: 'magicien' }], monstres: [{ id: 'm0' }] } }],
    ['un monstre nul', { propose: false, etape: 3, partie: { heros: [{ id: 'guerrier' }, { id: 'magicien' }], monstres: [null] } }],
  ])('une sauvegarde abîmée ferme le tutoriel sans rien perdre d’autre : %s', (_, tutoriel) => {
    const base = charger()
    ecrire({ ...base, tutoriel, langue: 'en', rapide: true })
    const r = charger()
    expect(r.tutoriel.etape).toBeNull()
    expect(r.tutoriel.partie).toBeNull()
    expect(r.tutoriel.propose).toBe(false)
    expect(r.fiches).toEqual(base.fiches)
    expect(r).toMatchObject({ langue: 'en', rapide: true })
  })
  it('un tutoriel qui n’est pas un objet est ignoré', () => {
    for (const tutoriel of [3, 'x', [], null, true]) {
      ecrire({ tutoriel })
      expect(charger().tutoriel).toEqual({ propose: true, etape: null, partie: null })
    }
  })
  it('un combat de tutoriel d’une ancienne version est remis à niveau, comme un combat enregistré', () => {
    const ancien = JSON.parse(JSON.stringify(partieTutoriel()))
    for (const h of ancien.heros) { delete h.concentrationNiveau; delete h.inflexible; delete h.presences; delete h.temporaires; delete h.traits; delete h.resistances; delete h.equipement; delete h.consommes }
    delete ancien.terrain
    for (const m of ancien.monstres) { delete m.volontes; delete m.brule; delete m.usages }
    ecrire({ tutoriel: { propose: false, etape: 2, partie: ancien } })
    const relu = charger().tutoriel
    expect(relu.etape).toBe(2)
    expect(relu.partie).toEqual(partieTutoriel())
  })
})

describe('l’indice', () => {
  it('montre la carte, puis sa cible, ou « Jouer » quand la carte n’a pas de cible', () => {
    const e = { partie: partieTutoriel(), actif: 'guerrier', choisie: null as string | null, effort: [] }
    const uid = e.partie.heros[0].main[0].uid
    const sans = { type: 'carte', heros: 'guerrier', uid } as const
    expect(cleDeAction(sans, e)).toBe(`carte-${uid}`)
    expect(cleDeAction(sans, { ...e, choisie: uid })).toBe('jouer')
    expect(cleDeAction({ ...sans, cible: 'm0' }, { ...e, choisie: uid })).toBe('fig-m0')
  })
})

it('la consigne nomme la touche choisie par le joueur', () => {
  const e = { partie: partieTutoriel(), actif: 'guerrier', choisie: null, effort: [] }
  reglerTouches({ fin: 'g' })
  expect(toucheDe('fin', e, 'fr')).toBe('G')
  reglerTouches({})
  expect(toucheDe('fin', e, 'fr')).toBe('T')
})

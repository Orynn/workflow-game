// Le multijoueur sans réseau : une salle et plusieurs postes reliés en mémoire.
import { afterEach, describe, expect, it } from 'vitest'
import { carteVide, enregistrerCartesMaison, type DefCarte } from '../src/moteur/cartes-maison'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { enregistrerMonstresMaison, monstreVide } from '../src/moteur/monstres-maison'
import type { Classe, Fiche, Message, Partie } from '../src/moteur/types'
import { paire, type Canal } from '../src/reseau/canal'
import { empreinte, lireAction, lireAnnonce, lireDemande, ouvrirDepart, PROTOCOLE } from '../src/reseau/messages'
import { Poste } from '../src/reseau/poste'
import { Salle, type Rencontre } from '../src/reseau/salle'

/** Laisse passer tous les messages en route. */
const calme = async () => { for (let i = 0; i < 200; i++) await Promise.resolve() }
const jeton = (nom: string) => `jeton-secret-de-${nom}`

interface Essai { poste: Poste; canal: Canal; refus: Message[]; fins: string[]; journal: number }

function entrer(salle: Salle, nom: string, perdre?: (texte: string) => boolean): Essai {
  const [a, b] = paire()
  if (perdre) {
    const envoyer = a.envoyer
    a.envoyer = (texte) => { if (!perdre(texte)) envoyer(texte) }
  }
  salle.brancher(a)
  const e = { canal: b, refus: [] as Message[], fins: [] as string[], journal: 0 } as Essai
  e.poste = new Poste(b, nom, jeton(nom), {
    refus: (m) => e.refus.push(m),
    fin: (r) => e.fins.push(r),
    action: (avant, apres) => { e.journal += apres.journal.length - avant.journal.length },
  })
  return e
}

const camp = (fiches: Fiche[], cartesMaison: DefCarte[] = []) => ({ fiches, cartesMaison, monstresMaison: [], rencontresMaison: [] })
const venir = (e: Essai, ...classes: Classe[]) => {
  const fiches = classes.map((c) => nouvelleFiche(c))
  e.poste.choisirHeros(fiches.map((f) => f.id), camp(fiches))
}
const RENCONTRE: Rencontre = { monstres: ['gobelin', 'gobelin', 'loup'], terrain: { danger: { monstres: { avant: 'feu' } }, dangerMobile: true, piege: 'avant' }, graine: 42 }

/** Une table de trois : l'hôte (guerrier), Léa (clerc), Max (magicien). */
async function table(r: Rencontre = RENCONTRE, perdre?: (t: string) => boolean) {
  const salle = new Salle()
  const hote = entrer(salle, 'Hôte')
  await calme()
  const lea = entrer(salle, 'Léa', perdre)
  const max = entrer(salle, 'Max')
  await calme()
  venir(hote, 'guerrier')
  venir(lea, 'clerc')
  venir(max, 'magicien')
  await calme()
  expect(salle.lancer(r)).toBeNull()
  await calme()
  return { salle, hote, lea, max, tous: [hote, lea, max] }
}

const memes = (postes: Essai[]) => {
  const [a, ...reste] = postes.map((e) => empreinte(e.poste.partie!))
  for (const x of reste) expect(x).toBe(a)
}
const fini = (p: Partie) => p.phase === 'victoire' || p.phase === 'defaite'

/** Joue jusqu'au bout : chaque action part du poste de son joueur. */
async function jouerTout(postes: Essai[], apres?: (tour: number) => Promise<void> | void) {
  for (let tour = 0; tour < 1500; tour++) {
    const p = postes[0].poste.partie!
    if (fini(p)) return
    if (p.attenteMeneur?.length) {
      const qui = postes.find((e) => e.poste.salon!.toi === e.poste.salon!.meneur)!
      qui.poste.jouer({ type: 'meneur', monstre: p.attenteMeneur[0], auto: true })
    } else {
      const a = choisir(p)
      if (a.type === 'fin') for (const e of postes) e.poste.finirManche()
      else if (a.type === 'laisser') for (const e of postes) e.poste.jouer(a)
      else postes.find((e) => e.poste.mesHeros().includes((a as { heros: string }).heros))!.poste.jouer(a)
    }
    await calme()
    await apres?.(tour)
  }
  throw new Error('Combat sans fin.')
}

afterEach(() => {
  enregistrerCartesMaison([])
  enregistrerMonstresMaison([])
})

describe('salle', () => {
  it('montre les joueurs, leurs héros et l’hôte, jamais les jetons', async () => {
    const salle = new Salle()
    const hote = entrer(salle, 'Hôte')
    const recus: string[] = []
    const lea = entrer(salle, 'Léa')
    const ecoute = lea.canal.surTexte!
    lea.canal.surTexte = (t) => { recus.push(t); ecoute(t) }
    venir(lea, 'clerc')
    await calme()
    const s = hote.poste.salon!
    expect(s.hote).toBe(s.toi)
    expect(s.joueurs.map((j) => [j.nom, j.heros.map((h) => h.classe)])).toEqual([['Hôte', []], ['Léa', ['clerc']]])
    expect(recus.length).toBeGreaterThan(0)
    expect(recus.join()).not.toContain('jeton-secret')
  })

  it('refuse un autre protocole, une salle pleine et un joueur exclu', async () => {
    const salle = new Salle()
    entrer(salle, 'Hôte')
    const [a, b] = paire()
    salle.brancher(a)
    const recus: string[] = []
    b.surTexte = (t) => recus.push(t)
    b.envoyer(JSON.stringify({ t: 'bonjour', protocole: PROTOCOLE + 1, nom: 'X', jeton: jeton('vieux') }))
    await calme()
    expect(recus.map((t) => JSON.parse(t))).toEqual([{ t: 'ferme', raison: 'protocole' }])
    const autres = ['A', 'B', 'C', 'D'].map((n) => entrer(salle, n))
    await calme()
    const trop = entrer(salle, 'E')
    await calme()
    expect(trop.fins).toEqual(['pleine'])
    salle.exclure(autres[0].poste.salon!.toi)
    await calme()
    expect(autres[0].fins).toEqual(['exclu'])
    const retour = entrer(salle, 'A')
    await calme()
    expect(retour.fins).toEqual(['exclu'])
  })

  it('ne lance ni sans héros, ni avec plus de quatre', async () => {
    const salle = new Salle()
    const hote = entrer(salle, 'Hôte')
    const lea = entrer(salle, 'Léa')
    await calme()
    expect(salle.lancer(RENCONTRE)).toBe('impossible')
    venir(hote, 'guerrier', 'moine')
    venir(lea, 'clerc', 'barde', 'druide')
    await calme()
    expect(salle.lancer(RENCONTRE)).toBe('trop-de-heros')
    lea.poste.choisirHeros([], camp([]))
    await calme()
    expect(hote.poste.salon!.joueurs[1].heros).toEqual([])
    expect(salle.lancer(RENCONTRE)).toBeNull()
    expect(salle.lancer(RENCONTRE)).toBe('en-cours')
  })
})

describe('combat à plusieurs', () => {
  it.each([1, 7, 42, 99])('tous les postes finissent avec la même partie (graine %i)', async (graine) => {
    const t = await table({ ...RENCONTRE, graine })
    memes(t.tous)
    await jouerTout(t.tous, () => memes(t.tous))
    memes(t.tous)
    // Chaque poste a reçu tout le journal, action par action : l'interface peut tout animer.
    const total = t.lea.poste.partie!.journal.length
    const depart = total - t.lea.journal
    expect(depart).toBeGreaterThanOrEqual(0)
    expect(t.max.journal).toBe(t.lea.journal)
    expect(t.lea.poste.partie!.journal).toEqual(t.max.poste.partie!.journal)
  })

  it('un joueur ne joue que ses héros', async () => {
    const { hote, lea } = await table()
    const [sien] = lea.poste.mesHeros()
    const [autre] = hote.poste.mesHeros()
    lea.poste.jouer({ type: 'esquive', heros: autre })
    await calme()
    expect(lea.refus.map((m) => m.cle)).toEqual(['reseau.pas.a.toi'])
    expect(lea.poste.partie!.heros.find((h) => h.id === autre)!.action).toBe(true)
    lea.poste.jouer({ type: 'esquive', heros: sien })
    await calme()
    expect(hote.poste.partie!.heros.find((h) => h.id === sien)!.action).toBe(false)
    // Le refus du moteur revient au seul joueur concerné.
    lea.poste.jouer({ type: 'esquive', heros: sien })
    lea.poste.jouer({ type: 'fin' })
    await calme()
    expect(lea.refus.slice(1).map((m) => m.cle)).toEqual(['refus.action', 'reseau.pas.a.toi'])
    expect(hote.refus).toEqual([])
  })

  it('la manche finit quand tous sont prêts ; jouer de nouveau retire son accord', async () => {
    const { hote, lea, max } = await table()
    lea.poste.finirManche()
    max.poste.finirManche()
    await calme()
    expect(hote.poste.salon!.prets).toHaveLength(2)
    expect(hote.poste.salon!.attendus).toEqual([hote.poste.salon!.toi])
    lea.poste.jouer({ type: 'esquive', heros: lea.poste.mesHeros()[0] })
    hote.poste.finirManche()
    await calme()
    expect(hote.poste.partie!.phase).toBe('heros')
    expect(hote.poste.partie!.manche).toBe(1)
    expect(hote.poste.salon!.attendus).toEqual([lea.poste.salon!.toi])
    lea.poste.finirManche()
    await calme()
    expect(hote.poste.partie!.journal.length).toBeGreaterThan(1)
    expect(hote.poste.salon!.prets).toEqual([])
  })

  it('seul l’hôte peut finir la manche sans attendre', async () => {
    const { salle, hote, lea } = await table()
    lea.poste.finirManche(true, true)
    await calme()
    expect(hote.poste.salon!.n).toBe(0)
    hote.poste.finirManche(true, true)
    await calme()
    expect(hote.poste.salon!.n).toBeGreaterThan(0)
    expect(salle.enCours()).toBe(true)
  })

  it('une réponse à un coup déjà résolu est refusée', async () => {
    for (let graine = 1; graine < 60; graine++) {
      const t = await table({ ...RENCONTRE, graine })
      for (const e of t.tous) e.poste.finirManche()
      await calme()
      if (t.hote.poste.partie!.phase !== 'reaction') continue
      const o = t.hote.poste.partie!.attente!.options[0]
      const qui = t.tous.find((e) => e.poste.mesHeros().includes(o.heros))!
      const autre = t.tous.find((e) => !t.hote.poste.partie!.attente!.options.some((x) => e.poste.mesHeros().includes(x.heros)))!
      autre.poste.jouer({ type: 'laisser' })
      await calme()
      expect(autre.refus.at(-1)!.cle).toBe('reseau.pas.a.toi')
      const n = t.hote.poste.salon!.n
      // Deux clics de suite : le second ne vaut pas pour le coup suivant.
      qui.poste.jouer({ type: 'reagir', heros: o.heros, uid: o.uid })
      qui.poste.jouer({ type: 'laisser' })
      await calme()
      expect(qui.refus.at(-1)!.cle).toBe('reseau.trop.tard')
      expect(t.hote.poste.salon!.n).toBe(n + 1)
      return
    }
    throw new Error('Aucune réaction trouvée.')
  })

  it('les réactions automatiques de chacun se jouent chez tous', async () => {
    const t = await table()
    for (const e of t.tous) e.poste.reglerAuto(e.poste.mesHeros())
    // Un héros d'un autre joueur ne se règle pas.
    t.lea.poste.reglerAuto([...t.lea.poste.mesHeros(), ...t.hote.poste.mesHeros()])
    await calme()
    await jouerTout(t.tous, () => expect(t.hote.poste.partie!.phase).not.toBe('reaction'))
    memes(t.tous)
  })

  it('un joueur mène les monstres ; sans lui, l’hôte prend sa place', async () => {
    const salle = new Salle()
    const hote = entrer(salle, 'Hôte')
    const lea = entrer(salle, 'Léa')
    venir(hote, 'guerrier', 'clerc')
    venir(lea, 'magicien')
    await calme()
    salle.choisirMeneur(lea.poste.salon!.toi)
    expect(salle.lancer(RENCONTRE)).toBeNull()
    await calme()
    const p = hote.poste.partie!
    // Le meneur ne vient pas avec ses héros.
    expect(p.heros).toHaveLength(2)
    expect(p.attenteMeneur).toHaveLength(3)
    hote.poste.jouer({ type: 'meneur', monstre: p.attenteMeneur![0], auto: true })
    await calme()
    expect(hote.refus.at(-1)!.cle).toBe('reseau.pas.a.toi')
    lea.poste.jouer({ type: 'meneur', monstre: p.attenteMeneur![0], auto: true })
    await calme()
    expect(hote.poste.partie!.attenteMeneur).toHaveLength(2)
    lea.canal.fermer()
    await calme()
    hote.poste.jouer({ type: 'meneur', monstre: p.attenteMeneur![1], auto: true })
    await calme()
    expect(hote.poste.partie!.attenteMeneur).toHaveLength(1)
  })
})

describe('coupures', () => {
  it('l’hôte joue les héros d’un absent, qui les retrouve en revenant', async () => {
    const t = await table()
    const [clerc] = t.lea.poste.mesHeros()
    t.lea.canal.fermer()
    await calme()
    expect(t.lea.fins).toEqual(['coupure'])
    expect(t.hote.poste.mesHeros()).toContain(clerc)
    expect(t.hote.poste.salon!.joueurs[1].present).toBe(false)
    t.hote.poste.jouer({ type: 'esquive', heros: clerc })
    t.hote.poste.finirManche()
    t.max.poste.finirManche()
    await calme()
    expect(t.hote.poste.salon!.n).toBeGreaterThan(1)
    const inconnu = entrer(t.salle, 'Inconnu')
    const retour = entrer(t.salle, 'Léa')
    await calme()
    expect(inconnu.fins).toEqual(['commencee'])
    memes([t.hote, t.max, retour])
    expect(retour.poste.mesHeros()).toEqual([clerc])
    expect(t.hote.poste.mesHeros()).not.toContain(clerc)
    await jouerTout([t.hote, retour, t.max])
    memes([t.hote, retour, t.max])
  })

  it('un départ ne bloque pas une manche que les autres ont finie', async () => {
    const t = await table()
    t.hote.poste.finirManche()
    t.max.poste.finirManche()
    await calme()
    expect(t.hote.poste.salon!.n).toBe(0)
    t.lea.canal.fermer()
    await calme()
    expect(t.hote.poste.salon!.n).toBeGreaterThan(0)
  })

  it('un message perdu se rattrape', async () => {
    let i = 0
    let perdus = 0
    const t = await table({ ...RENCONTRE, monstres: ['ogre', 'ogre', 'gobelin', 'gobelin'] }, (texte) => {
      const perd = /"t":"(depart|suite)"/.test(texte) && i++ % 3 === 0
      if (perd) perdus++
      return perd
    })
    // Le salon qui suit un départ perdu suffit à le redemander.
    expect(perdus).toBeGreaterThan(0)
    await jouerTout(t.tous)
    memes(t.tous)
    expect(perdus).toBeGreaterThan(5)
    expect(t.lea.fins).toEqual([])
  })

  it('un nouveau venu après la fin du combat ne le reçoit pas', async () => {
    const t = await table()
    await jouerTout(t.tous)
    const zoe = entrer(t.salle, 'Zoé')
    await calme()
    expect(zoe.poste.partie).toBeNull()
    expect(zoe.poste.salon!.combat).toBe(0)
    venir(zoe, 'moine')
    t.max.canal.fermer()
    await calme()
    expect(t.salle.lancer({ ...RENCONTRE, graine: 5 })).toBeNull()
    await calme()
    memes([t.hote, t.lea, zoe])
    expect(zoe.poste.salon!.joueurs.map((j) => j.nom)).toEqual(['Hôte', 'Léa', 'Zoé'])
  })
})

describe('contenu maison', () => {
  it('deux cartes de même identifiant, chez deux joueurs, restent deux cartes', async () => {
    const salle = new Salle()
    const hote = entrer(salle, 'Hôte')
    const lea = entrer(salle, 'Léa')
    await calme()
    const coup = { ...carteVide('maison-carte-1'), nom: 'Coup de tabouret' }
    const chant = { ...carteVide('maison-carte-1'), nom: 'Chant doux', modele: 'soin' as const }
    const g = { ...nouvelleFiche('guerrier'), cartesMaison: ['maison-carte-1'] }
    // Le même héros des deux côtés : chacun garde le sien.
    hote.poste.choisirHeros([g.id], camp([g], [coup]))
    lea.poste.choisirHeros([g.id], camp([g], [chant]))
    await calme()
    const ogre = { ...monstreVide('maison-1'), nom: 'Tonton', attaques: [{ ...monstreVide().attaques[0], nom: 'Baffe', degats: 3 }] }
    enregistrerMonstresMaison([ogre])
    expect(salle.lancer({ monstres: ['maison-1'], terrain: {}, graine: 3, monstresMaison: [ogre] })).toBeNull()
    await calme()
    memes([hote, lea])
    const maison = (e: Essai) => {
      const h = e.poste.partie!.heros.find((x) => e.poste.mesHeros().includes(x.id))!
      return [...h.main, ...h.pioche].filter((c) => c.carte.startsWith('maison-carte-')).map((c) => c.carte)
    }
    expect(maison(hote)).toEqual(['maison-carte-1'])
    expect(maison(lea)).toEqual(['maison-carte-2'])
    expect(lea.poste.salon!.heros.find((h) => h.joueur === lea.poste.salon!.toi)!.fiche).toBe(g.id)
    expect(lea.poste.partie!.monstres[0].nom).toBe('Tonton')
  })
})

describe('messages relus', () => {
  it('écarte ce qui est abîmé, sans lever d’erreur', () => {
    for (const x of ['', '{', 'null', '[]', '12', '{"t":"action"}', '{"t":"bonjour","jeton":"court"}', '{"t":"__proto__"}', undefined, 3]) {
      expect(lireDemande(x)).toBeNull()
      expect(lireAnnonce(x)).toBeNull()
    }
    expect(lireAction({ type: 'carte', heros: 'a', uid: 'b', cible: { x: 1 }, emplacement: '3', effort: ['c', 4], autre: 1 })).toEqual({ type: 'carte', heros: 'a', uid: 'b', effort: ['c'] })
    expect(lireAction({ type: 'meneur', monstre: 'm0', attaque: -1 })).toBeNull()
    expect(lireAnnonce(JSON.stringify({ t: 'refus', raison: { cle: '<b>', params: {} } }))).toBeNull()
    expect(ouvrirDepart({ graine: 1, fiches: [{ classe: 'guerrier' }], monstres: ['inconnu'] })).toBeNull()
    expect(ouvrirDepart({ graine: 1, fiches: [{ classe: '__proto__' }], monstres: ['gobelin'] })).toBeNull()
  })

  it('un poste qui n’a pas la même partie s’arrête et le dit', async () => {
    const salle = new Salle()
    const [a, b] = paire()
    const envoyer = a.envoyer
    a.envoyer = (t) => envoyer(t.replace(/"graine":42/, '"graine":43'))
    const hote = entrer(salle, 'Hôte')
    await calme()
    salle.brancher(a)
    const fins: string[] = []
    new Poste(b, 'Autre', jeton('autre'), { fin: (r) => fins.push(r) })
    venir(hote, 'guerrier')
    await calme()
    salle.lancer(RENCONTRE)
    await calme()
    expect(fins).toEqual(['divergence'])
    expect(salle.enCours()).toBe(true)
  })
})

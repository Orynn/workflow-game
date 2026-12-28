// Les canaux sûrs par-dessus les messages d'une page claude.ai.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Creations } from '../src/moteur/partage'
import type { Classe } from '../src/moteur/types'
import type { Canal } from '../src/reseau/canal'
import { paire } from '../src/reseau/canal'
import { empreinte } from '../src/reseau/messages'
import { Poste } from '../src/reseau/poste'
import { Salle } from '../src/reseau/salle'
import { ABSENCE, attendreHote, decouper, hoteDe, partiesOuvertes, Table } from '../src/reseau/table'
import { FauxServeur } from './faux-hall'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })
const passer = (ms: number) => vi.advanceTimersByTimeAsync(ms)

async function relier(s: FauxServeur) {
  const a = s.page()
  const b = s.page()
  const [pa, pb] = [await a.join('p'), await b.join('p')]
  const recus: Canal[] = []
  const pannes: string[] = []
  const chezHote: string[] = []
  const ta = new Table(pa, (c) => { c.surTexte = (x) => chezHote.push(x); recus.push(c) }, (p) => pannes.push(`hôte ${p}`))
  const tb = new Table(pb, null, (p) => pannes.push(`invité ${p}`))
  return { a, b, ta, tb, recus, chezHote, pannes, versHote: () => tb.ouvrir(a.peer) }
}

describe('découpage', () => {
  it('chaque morceau tient dans un message, et le tout se recolle', () => {
    for (const texte of ['', 'a', '"'.repeat(9000), '\\"é'.repeat(4000), JSON.stringify({ a: JSON.stringify({ b: '"x"'.repeat(3000) }) })]) {
      const m = decouper(texte)
      expect(m.join('')).toBe(texte)
      for (const x of m) expect(JSON.stringify(x).length).toBeLessThanOrEqual(3400)
    }
  })
})

describe('canaux dans une pièce', () => {
  it('les textes arrivent entiers et dans l’ordre, malgré un message sur trois perdu', async () => {
    const s = new FauxServeur()
    // Des pertes au hasard, toujours les mêmes.
    let i = 7
    s.perdre = () => (i = (i * 16807) % 2147483647) % 3 === 0
    const t = await relier(s)
    const c = t.versHote()
    const chezInvite: string[] = []
    c.surTexte = (x) => chezInvite.push(x)
    const envois = Array.from({ length: 30 }, (_, n) => JSON.stringify({ n, nom: 'Éloïse 🐉', long: '"'.repeat(n * 400) }))
    for (const x of envois) c.envoyer(x)
    await passer(2000)
    expect(t.recus.length).toBe(1)
    t.recus[0].envoyer('{"bonjour":1}')
    await passer(400_000)
    expect(s.perdus).toBeGreaterThan(20)
    expect(s.plusGros).toBeLessThanOrEqual(4096)
    expect(chezInvite).toEqual(['{"bonjour":1}'])
    expect(t.chezHote.length).toBe(30)
    expect(t.chezHote.every((x, n) => JSON.stringify(JSON.parse(x)) === envois[n])).toBe(true)
    // Tout est confirmé : plus rien ne part, sauf le battement de l'invité.
    const avant = s.envoyes
    await passer(20_000)
    expect(s.envoyes - avant).toBeLessThanOrEqual(2)
  })

  it('un rechargement bref ne coupe pas ; une vraie absence, si', async () => {
    const t = await relier(new FauxServeur())
    const c = t.versHote()
    let coupe = 0
    c.surFermeture = () => coupe++
    c.envoyer('{}')
    await passer(100)
    t.a.partir()
    await passer(ABSENCE - 100)
    expect(coupe).toBe(0)
    await passer(200)
    expect(coupe).toBe(1)
  })

  it('l’invité apprend que l’hôte a oublié sa connexion pendant que son téléphone dormait', async () => {
    const t = await relier(new FauxServeur())
    const c = t.versHote()
    let coupe = 0
    c.surFermeture = () => coupe++
    c.envoyer('{}')
    await passer(100)
    ;(t.recus[0] as Canal & { finir(): void }).finir()
    await passer(9000)
    expect(coupe).toBe(0)
    await passer(1500)
    expect(coupe).toBe(1)
  })

  it('quitter prévient l’autre tout de suite, après les derniers mots', async () => {
    const t = await relier(new FauxServeur())
    const c = t.versHote()
    const mots: string[] = []
    c.surTexte = (x) => mots.push(x)
    c.surFermeture = () => mots.push('fermé')
    c.envoyer('{}')
    await passer(100)
    t.recus[0].envoyer('"adieu"')
    t.ta.quitter()
    await passer(100)
    expect(mots).toEqual(['"adieu"', 'fermé'])
  })

  it('une personne qui ne peut que regarder est prévenue', async () => {
    const s = new FauxServeur()
    const t = await relier(s)
    s.interdits.add(t.b.peer)
    t.versHote().envoyer('{}')
    await passer(100)
    expect(t.pannes).toEqual(['invité interdit'])
  })

  it('ne lit pas les messages adressés à un autre ni abîmés', async () => {
    const s = new FauxServeur()
    const t = await relier(s)
    const c = await s.page().join('p')
    for (const x of [null, 3, {}, { a: 'autre', s: 'x', n: 0, d: '{}' }, { a: t.a.peer, s: 4, n: 0, d: '{}' }, { a: t.a.peer, s: 'x', n: -1, d: '{}' }]) void c.emit('jeu', x)
    await passer(100)
    expect(t.recus).toEqual([])
  })
})

describe('trouver une partie', () => {
  const page = (peer: string, presence: Record<string, unknown>, sameTab = false) => ({ peer, isMe: sameTab, sameTab, kind: 'viewer', presence })
  it('liste les parties annoncées, sans la sienne ni ce qui est abîmé', () => {
    const x = { code: 'abcd2345', nom: 'Zoé', joueurs: 2 }
    expect(partiesOuvertes([page('1', { partie: x }), page('2', { partie: x }), page('3', { partie: { ...x, code: '<b>' } }), page('4', { partie: 3 }), page('5', {}), page('6', { partie: { ...x, code: 'zzzz2345' } }, true)]))
      .toEqual([{ ...x, enCours: false }])
  })
  it('attend l’hôte, puis renonce', async () => {
    const s = new FauxServeur()
    const a = await s.page().join('p')
    const b = await s.page().join('p')
    const trouve = attendreHote(b)
    await passer(1000)
    await a.presence({ hote: true })
    await passer(10)
    expect((await trouve)?.presence.hote).toBe(true)
    expect(hoteDe(a.peers())).toBeUndefined()
    const seul = attendreHote(await s.page().join('vide'), 500)
    await passer(600)
    expect(await seul).toBeNull()
  })
})

describe('une partie entière', () => {
  it('se joue avec des pertes, et l’hôte peut recharger sa page', async () => {
    const s = new FauxServeur()
    let i = 0
    s.perdre = () => ++i % 5 === 0
    const camp = (c: Classe): [string[], Creations] => { const f = nouvelleFiche(c); return [[f.id], { fiches: [f], cartesMaison: [], monstresMaison: [], rencontresMaison: [] }] }
    const heberger = async (salle: Salle) => {
      const page = s.page()
      const piece = await page.join('p')
      await piece.presence({ hote: true })
      const table = new Table(piece, (c) => salle.brancher(c), () => {})
      const [x, y] = paire()
      salle.brancher(x)
      return { page, table, poste: new Poste(y, 'Hôte', 'jeton-secret-de-hote') }
    }
    const rejoindre = async () => {
      const piece = await s.page().join('p')
      const h = attendreHote(piece)
      await passer(50)
      return new Poste(new Table(piece, null, () => {}).ouvrir((await h)!.peer), 'Léa', 'jeton-secret-de-lea')
    }
    const salle = new Salle()
    const hote = await heberger(salle)
    await passer(10)
    const lea = await rejoindre()
    lea.choisirHeros(...camp('clerc'))
    hote.poste.choisirHeros(...camp('guerrier'))
    await passer(5000)
    expect(salle.niveaux()).toHaveLength(2)
    expect(salle.lancer({ monstres: ['ogre', 'gobelin'], terrain: {}, graine: 9 })).toBeNull()
    await passer(5000)
    lea.jouer({ type: 'esquive', heros: lea.mesHeros()[0] })
    lea.finirManche()
    await passer(5000)
    expect(empreinte(lea.partie!)).toBe(empreinte(hote.poste.partie!))
    expect(hote.poste.salon!.prets).toHaveLength(1)

    // La page de l'hôte se recharge : la salle gardée reprend, et Léa revient avec son jeton.
    const garde = salle.garder()
    hote.page.partir()
    await passer(ABSENCE + 1000)
    const neuve = Salle.reprendre(garde)!
    const retour = await heberger(neuve)
    await passer(10)
    const lea2 = await rejoindre()
    await passer(8000)
    expect(empreinte(retour.poste.partie!)).toBe(empreinte(hote.poste.partie!))
    expect(empreinte(lea2.partie!)).toBe(empreinte(hote.poste.partie!))
    expect(lea2.mesHeros()).toEqual(lea.mesHeros())
    retour.poste.finirManche()
    await passer(5000)
    expect(lea2.salon!.n).toBeGreaterThan(1)
    expect(empreinte(lea2.partie!)).toBe(empreinte(retour.poste.partie!))
    neuve.arreter()
    await passer(5000)
    expect(lea2.partie).toBeNull()
    expect(retour.poste.partie).toBeNull()
  })

  it('une salle illisible ne se reprend pas', () => {
    for (const x of ['', '{}', 'null', '{"joueurs":[]}']) expect(Salle.reprendre(x)).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { ARMES, LAMES } from '../src/moteur/armes'
import { CARTES } from '../src/moteur/cartes'
import { MONSTRES } from '../src/moteur/monstres'
import { OBJETS } from '../src/moteur/objets'
import { SORTS_SRD } from '../src/moteur/sorts'
import { SRD } from '../src/import/srd'
import { ARTICLES, ARTICLES_EN, articleDe, chercher, dansLeJeu, mettreEnPage, recherche, trouver, vueCompte, vueResultats, vueSrd } from '../src/ui/srd'

const lire = (id: string) => ARTICLES.find((a) => a.id === id)!
const de = (srd: string) => lire(articleDe(srd)!)
const plat = (s: string) => s.replace(/\u00a0/g, ' ')
const partie = (p: string) => ARTICLES.filter((a) => a.partie === p)

describe('texte du SRD', () => {
  it('contient tout le SRD, chaque article sous un identifiant unique', () => {
    expect(new Set(ARTICLES.map((a) => a.id)).size).toBe(ARTICLES.length)
    expect(partie('Sorts')).toHaveLength(339)
    expect(partie('Monstres')).toHaveLength(330)
    expect(partie('Objets magiques')).toHaveLength(258)
    expect(partie('Classes').filter((a) => !a.groupe)).toHaveLength(12)
    expect(partie('Origines').filter((a) => a.groupe === 'Espèces')).toHaveLength(9)
    expect(partie('Origines').filter((a) => a.groupe === 'Historiques')).toHaveLength(4)
    for (const etat of ['À terre', 'Agrippé', 'Assourdi', 'Aveuglé', 'Charmé', 'Effrayé', 'Empoisonné', 'Entravé', 'Épuisement', 'Étourdi', 'Inconscient', 'Invisible', 'Neutralisé', 'Paralysé', 'Pétrifié']) {
      expect(partie('Glossaire').find((a) => a.nom === etat)?.sous, etat).toBe('État')
    }
    for (const a of ARTICLES) expect(a.texte.length, a.id).toBeGreaterThan(20)
  })

  it('relie chaque sort au bon article : même niveau, même temps d’incantation, mêmes classes', () => {
    const CLASSES: Record<string, string> = { Barde: 'B', Clerc: 'C', Druide: 'D', Ensorceleur: 'S', Magicien: 'M', Occultiste: 'O', Paladin: 'P', Rôdeur: 'R' }
    const lettres = new Map<string, Set<string>>()
    for (const [srd, s] of Object.entries(SORTS_SRD)) {
      const texte = plat(de(srd).texte)
      const tete = texte.split('\n')[0]
      expect(Number(tete.match(/du (\d)/)?.[1] ?? 0), srd).toBe(s.niveau)
      const temps = texte.match(/Temps d’incantation ?:\*\* ?(.*)/)![1]
      const attendu = { action: /^action/i, bonus: /^action Bonus/i, reaction: /^réaction/i, long: /minute|heure/ }[s.temps]
      expect(temps, srd).toMatch(attendu)
      expect(/Durée ?:\*\* ?Concentration/i.test(texte), srd).toBe(!!s.concentration)
      const classes = tete.match(/\((.*)\)/)![1].split(', ').filter((c) => CLASSES[c])
      expect(classes.length, `${srd} : ${tete}`).toBe(s.listes.length)
      for (const c of classes) lettres.set(c, new Set([...(lettres.get(c) ?? s.listes)].filter((l) => s.listes.includes(l))))
    }
    // Chaque classe garde une seule lettre commune à tous ses sorts.
    expect([...lettres.values()].map((l) => l.size)).toEqual(Array(8).fill(1))
  })

  it('relie chaque monstre au bon article : mêmes CA, PV et puissance', () => {
    for (const m of MONSTRES) {
      // Variante du SRD anglais, signalée dans le profil de la vase grise sans article à elle.
      if (m.srd === 'Psychic Gray Ooze') continue
      const a = de(m.srd)
      expect(plat(a.texte), m.srd).toMatch(new RegExp(`\\*\\*CA\\*\\* ${m.ca}\\b`))
      expect(plat(a.texte), m.srd).toMatch(new RegExp(`\\*\\*Pv\\*\\* ${m.pv}\\b`))
      expect(a.sous, m.srd).toBe(`FP ${m.fp}`)
    }
  })

  it('relie les objets et les cartes du jeu à un article', () => {
    const magiques = new Set(SRD.objetsMagiques)
    const sans = [...Object.values(OBJETS).flatMap((o) => o.srd), ...Object.values(LAMES).map((l) => l.srd)].filter((n) => magiques.has(n) && !articleDe(n))
    // Absent du PDF officiel, en français comme en anglais.
    expect(sans).toEqual(['Restorative Ointment'])
    for (const c of Object.values(CARTES)) if (c.srd && SORTS_SRD[c.srd]) expect(articleDe(c.srd), c.nom).toBeDefined()
    expect(de('Frost Brand').nom).toBe('Fer gelé')
    expect(dansLeJeu(de('Flame Tongue')).join()).toContain('Langue de feu')
    expect(dansLeJeu(de('Fireball')).join()).toContain('Jouable')
    expect(dansLeJeu(de('Alarm')).join()).toContain('trop long')
    expect(dansLeJeu(de('Goblin Warrior'))).toHaveLength(2)
  })

  it('garde la table des armes, avec les noms de bottes et les dégâts', () => {
    const table = lire('equipement-armes-table').texte.split('\n').filter((l) => l.startsWith('|')).map((l) => l.slice(1, -1).split('|'))
    expect(table.filter((r) => r[1]).length).toBe(1 + Object.keys(ARMES).length)
    expect(table.every((r) => r.length === 6)).toBe(true)
  })
})

describe('extraction du PDF', () => {
  const lignes = (id: string) => plat(lire(id).texte).split('\n')
  it('sépare les tableaux qui se suivent et leurs cellules', () => {
    const sac = lignes('objets-magiques-sac-a-malices')
    for (const [titre, dernier] of [['gris', 'Cervidé géant'], ['rouille', 'Ours brun'], ['brun', 'Tigre']]) {
      const i = sac.indexOf(`### Sac à malices ${titre}`)
      expect(sac.slice(i + 1, i + 10).map((l) => l.split('|')[1])).toEqual(['1d8', '1', '2', '3', '4', '5', '6', '7', '8'])
      expect(sac[i + 9]).toBe(`|8|${dernier}|`)
    }
    expect(lignes('regles-combat').some((l) => l.startsWith('|Supérieur|+5 à la CA'))).toBe(true)
    expect(lignes('classes-magicien')).toContain('^5|9|Emplacements par niveau de sort')
  })

  it('ne range pas la suite du texte dans un encadré, et garde les puces et formules entières', () => {
    const paladin = lignes('classes-paladin')
    const i = paladin.findIndex((l) => l.startsWith('Vous pouvez utiliser deux fois le Conduit divin'))
    expect(paladin.slice(0, i).at(-1)).toMatch(/^> /)
    expect(lignes('glossaire-terrain-difficile')).toContain('- Mobilier adapté à votre catégorie de taille ou aux créatures de taille supérieure')
    expect(lignes('regles-tests-d20')).toContain('**CA de base** = 10 + modificateur de Dextérité de la créature')
    expect(lignes('glossaire-etat').filter((l) => l.startsWith('- '))).toHaveLength(15)
  })
})

describe('mise en page', () => {
  it('ne laisse aucune balise du texte à l’écran, dans aucun article', () => {
    for (const [langue, a] of [...ARTICLES.map((x) => ['fr', x] as const), ...ARTICLES_EN.map((x) => ['en', x] as const)]) {
      const html = mettreEnPage(a.texte, a.id, a.nom, langue)
      const texte = html.replace(/<[^>]*>/g, '')
      expect(texte, a.id).not.toMatch(/\*\*|\||\^|^#|^>|&gt;|undefined/)
      for (const b of ['table', 'tr', 'ul', 'li', 'p', 'strong', 'em', 'button', 'h3', 'h4']) expect((html.match(new RegExp(`<${b}[ >]`, 'g')) ?? []).length, `${a.id} ${b}`).toBe((html.match(new RegExp(`</${b}>`, 'g')) ?? []).length)
      for (const t of html.match(/<table>.*?<\/table>/g) ?? []) {
        const larges = new Set((t.match(/<tr>.*?<\/tr>/g) ?? []).map((r) => [...r.matchAll(/<t[hd](?: scope="\w+")?(?: colspan="(\d+)")?>/g)].reduce((n, c) => n + Number(c[1] ?? 1), 0)))
        expect(larges.size, `${a.id} : colonnes`).toBe(1)
      }
    }
  })

  it('distingue les encadrés, les titres de colonnes groupées et les renvois répétés', () => {
    expect(mettreEnPage('avant\n> ### Note\n> aparté\nsuite')).toBe('<p>avant</p><aside><h4>Note</h4><p>aparté</p></aside><p>suite</p>')
    expect(mettreEnPage('^1|2|Sorts\n|N|1|2|\n|a|b|c|')).toContain('<thead><tr><td colspan="1"></td><th scope="colgroup" colspan="2">Sorts</th></tr><tr>')
    recherche.pile = ['regles-incantation']
    const rangs = [...vueSrd().matchAll(/data-rang="(\d+)"/g)].map((m) => m[1])
    expect(rangs.length).toBeGreaterThan(2)
    expect(new Set(rangs).size).toBe(rangs.length)
    recherche.pile = []
  })

  it('échappe le texte et en fait des titres, puces, tableaux et renvois', () => {
    expect(mettreEnPage('<b>x</b>')).not.toContain('<b>')
    expect(mettreEnPage('## A\n- un\n- deux\n|T|U|\n|1|2|\nfin')).toBe('<h3>A</h3><ul class="puces"><li>un</li><li>deux</li></ul><div class="tableau" role="region" aria-label="A" tabindex="0"><table><thead><tr><th scope="col">T</th><th scope="col">U</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></div><p>fin</p>')
    expect(mettreEnPage('Lancez *boule de feu*.')).toContain('data-id="sorts-boule-de-feu"')
    expect(mettreEnPage('Deux **zombis**.')).toContain('data-id="monstres-zombi"')
    expect(mettreEnPage('*boule de feu*', 'sorts-boule-de-feu')).not.toContain('<button')
  })
})

describe('recherche', () => {
  it('ignore accents, majuscules et ligatures, et place le nom exact en tête', () => {
    expect(chercher('BOULE DE FEU')[0].id).toBe('sorts-boule-de-feu')
    expect(chercher('a terre')[0].id).toBe('glossaire-a-terre')
    expect(chercher('mauvais oeil')[0].id).toBe('sorts-mauvais-oeil')
    expect(chercher('fireball')[0].id).toBe('sorts-boule-de-feu')
    expect(chercher('vouivre', 'Monstres')[0].nom).toBe('Vouivre')
    expect(chercher('vouivre', 'Sorts').every((a) => a.partie === 'Sorts')).toBe(true)
    expect(chercher('xyzzy')).toEqual([])
    expect(chercher('')).toHaveLength(ARTICLES.length)
  })

  it('montre la recherche, puis l’article ouvert avec ce qu’en fait le jeu', () => {
    Object.assign(recherche, { texte: 'gobelin', partie: 'Monstres', tout: false, pile: [] })
    expect(vueSrd()).toContain('data-id="monstres-combattant-gobelin"')
    recherche.pile = ['monstres-combattant-gobelin']
    expect(vueSrd()).toContain('Retour à la recherche')
    expect(vueSrd()).toContain('Dans le jeu')
    recherche.pile = ['sorts-boule-de-feu', 'glossaire-a-terre']
    expect(vueSrd()).toContain('Retour : <span lang="fr">Boule de feu</span>')
    expect(vueSrd()).toContain('Creative Commons')
    Object.assign(recherche, { texte: '', partie: '', pile: [] })
  })
})

describe('SRD en anglais', () => {
  const anglais = new Map(ARTICLES_EN.map((a) => [a.id, a]))
  const enAnglais = (srd: string) => anglais.get(articleDe(srd)!)!
  const chiffres = (t: string) => [...plat(t).matchAll(/\d+d\d+/g)].map((m) => m[0]).sort()

  it('traduit chaque article, sous le même identifiant', () => {
    expect(ARTICLES_EN.map((a) => a.id)).toEqual(ARTICLES.map((a) => a.id))
    for (const a of ARTICLES_EN) expect(a.texte.length, a.id).toBeGreaterThan(20)
  })

  it('relie chaque sort au bon texte : nom, niveau, temps et concentration', () => {
    for (const [srd, s] of Object.entries(SORTS_SRD)) {
      const { nom, texte } = enAnglais(srd)
      expect(nom.replace(/’/g, "'")).toBe(srd.replace(/’/g, "'"))
      expect(Number(texte.split('\n')[0].match(/Level (\d)/)?.[1] ?? 0), srd).toBe(s.niveau)
      expect(texte.match(/\*\*Casting Time:\*\* ?(.*)/)![1], srd).toMatch({ action: /^Action/, bonus: /^Bonus Action/, reaction: /^Reaction/, long: /minute|hour/i }[s.temps])
      expect(/\*\*Duration:\*\* ?Concentration/.test(texte), srd).toBe(!!s.concentration)
    }
  })

  it('relie chaque monstre au bon texte : CA, PV et puissance', () => {
    for (const m of MONSTRES) {
      if (m.srd === 'Psychic Gray Ooze') continue
      const a = enAnglais(m.srd)
      expect(plat(a.texte), m.srd).toMatch(new RegExp(`\\*\\*AC\\*\\* ${m.ca}\\b`))
      expect(plat(a.texte), m.srd).toMatch(new RegExp(`\\*\\*HP\\*\\* ${m.pv}\\b`))
      expect(a.sous, m.srd).toBe(`CR ${m.fp}`)
    }
  })

  it('relie les autres articles : mêmes dés, même étiquette, même prix', () => {
    const ETIQUETTES: Record<string, string> = { État: 'Condition', Attitude: 'Attitude', Danger: 'Hazard', Action: 'Action', 'Zone d’effet': 'Area of Effect' }
    const ecarts: string[] = []
    for (const a of ARTICLES) {
      const b = anglais.get(a.id)!
      if (a.partie === 'Glossaire') expect(b.sous, a.id).toBe(a.sous && ETIQUETTES[a.sous])
      if (a.partie === 'Équipement' && a.sous) expect(b.sous!.replace(',', '').replace('GP', 'po').replace('SP', 'pa').replace('CP', 'pc').replace('Varies', 'variable'), a.id).toBe(a.sous.replace(/\s(?=\d)/g, '').replace(/\u00a0/g, ' '))
      if (chiffres(a.texte).join() !== chiffres(b.texte).join()) ecarts.push(a.id)
    }
    // Le texte français répète un dé que l'anglais ne répète pas.
    expect(ecarts).toEqual(['monstres-golem-de-chair'])
  })

  it('cherche dans la langue choisie, puis dans l’autre si rien n’est trouvé, et le dit', () => {
    Object.assign(recherche, { texte: 'boule de feu', partie: '', tout: false, pile: [], langue: 'fr', lecture: null })
    expect(trouver().langue).toBe('fr')
    expect(vueCompte()).not.toContain('anglais')
    recherche.texte = 'heavily obscured'
    expect(trouver()).toMatchObject({ langue: 'en' })
    expect(trouver().articles[0].nom).toBe('Heavily Obscured')
    expect(vueCompte()).toMatch(/^Rien en français\. \d+ articles? en anglais/)
    expect(vueResultats()).toContain('data-langue="en"')
    Object.assign(recherche, { texte: 'boule de feu', langue: 'en' })
    expect(trouver().langue).toBe('fr')
    expect(vueCompte()).toMatch(/^Nothing in English\. \d+ articles? in French:$/)
    recherche.texte = 'xyzzy'
    expect(trouver().articles).toEqual([])
    expect(vueCompte()).toContain('Nothing matches, in English or in French')
    Object.assign(recherche, { texte: '', langue: 'fr' })
  })

  it('montre l’article dans la langue lue, avec sa mention et ses renvois', () => {
    Object.assign(recherche, { pile: ['sorts-boule-de-feu'], langue: 'en', lecture: null })
    const html = vueSrd()
    expect(html).toContain('>Fireball</h2>')
    expect(html).toContain('In French: <span lang="fr">Boule de feu</span>')
    expect(html).toContain('This work includes material from the System Reference Document 5.2.1')
    expect(html).toMatch(/data-id="en" lang="en" aria-pressed="true"/)
    recherche.lecture = 'fr'
    expect(vueSrd()).toContain('>Boule de feu</h2>')
    Object.assign(recherche, { pile: [], langue: 'fr', lecture: null })
    expect(mettreEnPage('Cast *Fireball* on a **Zombie**.', undefined, '', 'en')).toContain('data-id="sorts-boule-de-feu"')
    expect(mettreEnPage('Cast *Fireball*.')).not.toContain('<button')
  })
})

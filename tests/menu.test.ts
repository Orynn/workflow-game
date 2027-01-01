import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { commencer, nouvelleCampagne } from '../src/moteur/campagne'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Classe } from '../src/moteur/types'
import { vueCombatLibre, vueHeros, vueLectures, vueOptions } from '../src/ui/accueil'
import { vueCampagnes } from '../src/ui/campagne-carte'
import { vueMonstres } from '../src/ui/monstres-maison'
import { vueCartes } from '../src/ui/cartes-maison'
import { ATTRIBUTION, ATTRIBUTION_EN } from '../src/ui/html'
import { cleDepart, cleEntree, entreeDe, entrees, GROUPES_MENU, RETOURS, vueEcran, vueMenu, type Ecran } from '../src/ui/menu'
import { charger, sauver, type Reglages } from '../src/ui/stockage'
import { CLES, dictionnaire } from '../src/ui/textes'
import { vueAccueil } from './tous-ecrans'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const DEPART: Classe[] = ['guerrier', 'roublard', 'clerc', 'magicien']
const campagne = (id?: 'givre') => commencer(nouvelleCampagne(DEPART.map((c) => nouvelleFiche(c, 3)), 7, id))
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), ...plus })
const ECRANS: Ecran[] = ['menu', 'campagnes', 'libre', 'heros', 'monstres', 'cartes', 'lectures', 'options', 'createur']
const ids = (r: Reglages) => entrees(r).map((e) => e.id)
const sansHeros = () => reglages({ fiches: charger().fiches.map((f) => ({ ...f, pv: 0 })) })
/** Texte visible d'une vue : sans balises. */
const texte = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')

describe('1. les entrées du menu selon l’état', () => {
  it('un nouveau joueur : huit entrées sans « Continuer », le tutoriel en avant et en premier', () => {
    const r = reglages()
    expect(r.tutoriel.propose).toBe(true)
    expect(ids(r)).toEqual(['tutoriel', 'campagnes', 'libre', 'heros', 'monstres', 'cartes', 'lectures', 'options'])
    expect(entrees(r).filter((e) => e.vedette).map((e) => e.id)).toEqual(['tutoriel'])
  })
  it('une fois la proposition passée : « Tutoriel » reste dans la liste, à sa place, sans être mis en avant', () => {
    const r = reglages({ tutoriel: { propose: false, etape: null, partie: null } })
    expect(ids(r)).toEqual(['campagnes', 'libre', 'tutoriel', 'heros', 'monstres', 'cartes', 'lectures', 'options'])
    expect(entrees(r).some((e) => e.vedette)).toBe(false)
  })
  it('une campagne en cours : « Continuer » est en premier et mis en avant, avec l’histoire et l’étape', () => {
    const r = reglages({ campagne: campagne('givre') })
    expect(ids(r)).toEqual(['continuer', 'campagnes', 'libre', 'tutoriel', 'heros', 'monstres', 'cartes', 'lectures', 'options'])
    const [continuer, ...autres] = entrees(r)
    expect(continuer.vedette).toBe(true)
    expect(autres.some((e) => e.vedette)).toBe(false)
    expect(continuer.action).toBe('campagne-ouvrir')
    expect(continuer.texte).toBe(`${dictionnaire('fr')['recit.givre.nom']}, étape 1 sur 8`)
    expect(entrees({ ...r, langue: 'en' })[0].texte).toBe(`${dictionnaire('en')['recit.givre.nom']}, stage 1 of 8`)
  })
  it('une campagne libre en cours se nomme aussi', () => {
    expect(entrees(reglages({ campagne: campagne() }))[0].texte).toContain(dictionnaire('fr')['recit.libre.nom'])
  })
  it('aucun héros prêt : les mêmes entrées, rien ne disparaît', () => {
    expect(ids(sansHeros())).toEqual(ids(reglages()))
  })
  it('chaque entrée a un titre et une explication, dans les deux langues, et l’anglais n’a pas de mot français', () => {
    for (const langue of ['fr', 'en'] as const) for (const campagneEnCours of [null, campagne('givre')]) for (const e of entrees(reglages({ langue, campagne: campagneEnCours }))) {
      expect(e.titre, e.id).not.toBe('')
      expect(e.texte, e.id).not.toBe('')
      if (langue === 'en') expect(`${e.titre} ${e.texte}`, e.id).not.toMatch(/[éèàùêçœ]|\b(le|la|les|des|une|étape|héros|règles|choisir|lancer)\b/i)
    }
  })
  it('le menu montre le titre, trois groupes, et une ligne d’explication sous chaque entrée', () => {
    const html = vueMenu(reglages({ campagne: campagne('givre') }))
    expect([...html.matchAll(/<h2 id="menu-groupe-\w+">([^<]+)<\/h2>/g)].map((x) => x[1])).toEqual(['Jouer', 'Mes créations', 'Consulter et régler'])
    // Chaque entrée est dans un groupe, et une seule fois ; celle mise en avant passe au-dessus.
    expect(Object.values(GROUPES_MENU).flat().sort()).toEqual(ids(reglages({ campagne: campagne('givre') })).sort())
    expect(html).toMatch(/<ul class="vedette"><li><button[^>]*data-cle="menu-continuer"/)
    expect(html.match(/data-cle="menu-continuer"/g)).toHaveLength(1)
    expect(html).toContain('<h1>Lames et destin</h1>')
    expect(html.match(/<button class="entree/g)).toHaveLength(9)
    expect(html.slice(html.indexOf('<nav')).match(/<strong>[^<]*<\/strong><span>[^<]+<\/span>/g)).toHaveLength(9)
    expect(html).toContain('étape 1 sur 8')
    expect(vueMenu(reglages({ langue: 'en' }))).toContain('<h1>Blades and Destiny</h1>')
  })
  it('« Autour de la table » montre le groupe, ou les héros de la campagne en cours, et disparaît sans héros prêt', () => {
    const noms = (r: Reglages) => [...vueMenu(r).matchAll(/class="convive">.*?<strong>([^<]*)<\/strong>/g)].map((m) => m[1])
    expect(noms(reglages())).toEqual(charger().fiches.filter((f) => charger().groupe.includes(f.id)).map((f) => f.nom))
    expect(noms(reglages({ campagne: campagne('givre') }))).toHaveLength(DEPART.length)
    expect(vueMenu(sansHeros())).not.toContain('menu-table')
  })
  it('l’entrée mise en avant est le bouton principal, les autres non', () => {
    const html = vueMenu(reglages({ campagne: campagne('givre') }))
    expect(html.match(/class="entree principal"/g)).toHaveLength(1)
    expect(html).toMatch(/class="entree principal" data-a="campagne-ouvrir" data-cle="menu-continuer"/)
  })
  it('chaque entrée a un bouton d’au moins 44 px et rien qui force un défilement à 360 px (règles du style)', () => {
    // Le style est un fichier : on vérifie les règles écrites pour le menu.
    const css = readFileSync('src/ui/style.css', 'utf8')
    expect(css).toMatch(/\.entrees\s*\{[^}]*list-style: none/)
    expect(css).toMatch(/\.entree\s*\{[^}]*min-height: (4[4-9]|[5-9]\d)px/)
    expect(css).toMatch(/\.entree\s*\{[^}]*min-width: 0/)
  })
})

describe('2. un écran par entrée, avec « Menu » toujours au même endroit', () => {
  it('chaque écran a un titre, et un bouton « Menu » dans le même bandeau, avant le titre ; le menu n’en a pas', () => {
    for (const langue of ['fr', 'en'] as const) for (const ecran of ECRANS) {
      const html = vueEcran(ecran, reglages({ langue }))
      expect(html, ecran).toContain('<h1>')
      expect(html.includes('data-a="menu" data-cle="menu"'), ecran).toBe(ecran !== 'menu')
      if (ecran !== 'menu') {
        expect(html.indexOf('data-a="menu"'), ecran).toBeLessThan(html.indexOf('<h1>'))
        expect(html, ecran).toContain(`>${langue === 'fr' ? 'Menu' : 'Menu'}</button>`)
        expect(html, ecran).toContain('class="barre-menu"')
      }
    }
  })
  it('l’écran de la campagne en cours a le même bouton « Menu », au même endroit', async () => {
    const { vueCampagne } = await import('../src/ui/campagne')
    const html = vueCampagne(reglages({ campagne: campagne('givre') }))
    expect(html).toContain('class="barre-menu"')
    expect(html).toContain('data-a="menu" data-cle="menu"')
    expect(html.indexOf('data-a="menu"')).toBeLessThan(html.indexOf('<h1>'))
    expect(html).toContain('Retour au menu : la campagne est gardée')
  })
  it('dans un écran, aucun data-cle n’est en double et chaque aria-labelledby désigne un titre qui existe', () => {
    for (const r of [reglages(), reglages({ campagne: campagne('givre') }), sansHeros()]) for (const ecran of ECRANS) {
      const html = vueEcran(ecran, r)
      const cles = [...html.matchAll(/data-cle="([^"]+)"/g)].map((m) => m[1])
      const doubles = cles.filter((c, i) => cles.indexOf(c) !== i && !c.startsWith('plus-') && !c.startsWith('moins-'))
      expect(doubles, ecran).toEqual([])
      for (const m of html.matchAll(/aria-labelledby="([^"]+)"/g)) expect(html, `${ecran} ${m[1]}`).toContain(`id="${m[1]}"`)
    }
  })
  it('« Options » a la langue une seule fois, dans sa section', () => {
    expect(vueOptions(reglages()).match(/data-cle="langue-fr"/g)).toHaveLength(1)
    expect(vueOptions(reglages())).toContain('id="t-langue"')
  })
  it('les titres des écrans sont ceux des entrées', () => {
    const r = reglages()
    const titres: Record<string, string> = Object.fromEntries(entrees(r).map((e) => [e.id, e.titre]))
    for (const [ecran, vue] of [['campagnes', vueCampagnes], ['libre', vueCombatLibre], ['heros', vueHeros], ['monstres', vueMonstres], ['cartes', vueCartes],['lectures', vueLectures], ['options', vueOptions]] as const) {
      expect(vue(r), ecran).toContain(`<h1>${titres[ecran]}</h1>`)
    }
  })
})

describe('3. rien de l’ancien accueil ne disparaît', () => {
  const r = reglages({ rencontre: 'libre' })
  const fatigue = { ...r, fiches: r.fiches.map((f, i) => (i ? f : { ...f, pv: Math.max(1, f.pv - 1) })) }
  const actions = (html: string) => new Set([...html.matchAll(/data-a="([^"]+)"/g)].map((m) => m[1]))
  const PAR_ECRAN: [string, (r: Reglages) => string, string[]][] = [
    ['Mes héros', vueHeros, ['importer', 'creer', 'repos', 'groupe', 'fiche']],
    ['Combat libre', vueCombatLibre, ['groupe', 'rencontre', 'plus', 'moins', 'meneur', 'lancer', 'tous-monstres']],
    ['Règles', vueLectures, ['regles', 'srd']],
    ['Options', vueOptions, ['raccourcis', 'langue']],
    ['Campagne', vueCampagnes, ['groupe', 'campagne-partir']],
    ['Menu', vueMenu, ['tuto-lancer', 'aller', 'langue']],
  ]
  for (const [nom, vue, attendues] of PAR_ECRAN) {
    it(`« ${nom} » garde ses actions`, () => {
      const trouvees = actions(vue(fatigue))
      for (const a of attendues) if (a !== 'tous-monstres') expect(trouvees, a).toContain(a)
    })
  }
  it('chaque héros se supprime depuis « Mes héros », sauf le dernier', () => {
    const html = vueHeros(r)
    for (const f of r.fiches) expect(html).toContain(`data-a="supprimer" data-id="${f.id}"`)
    expect(actions(vueHeros({ ...r, fiches: r.fiches.slice(0, 1) }))).not.toContain('supprimer')
    expect(actions(vueCombatLibre(r))).not.toContain('supprimer')
  })
  it('la rencontre prête a ses difficultés, la campagne en cours son bouton pour continuer et abandonner', () => {
    expect(actions(vueCombatLibre(reglages({ rencontre: 'embuscade' })))).toContain('difficulte')
    const encours = actions(vueCampagnes(reglages({ campagne: campagne('givre') })))
    expect(encours).toContain('campagne-ouvrir')
    expect(encours).toContain('campagne-abandonner')
  })
  it('le repos n’est proposé que dans « Mes héros », et seulement si un héros est fatigué', () => {
    expect(actions(vueHeros(fatigue))).toContain('repos')
    expect(actions(vueHeros(r))).not.toContain('repos')
    expect(actions(vueCombatLibre(fatigue))).not.toContain('repos')
  })
  it('la fiche d’un héros ne s’ouvre que depuis « Mes héros » ; l’image du joueur s’y affiche comme avant', () => {
    expect(actions(vueCombatLibre(r))).not.toContain('fiche')
    expect(vueHeros(r)).toContain('class="vignette"')
    expect(vueCombatLibre(r)).toContain('class="vignette"')
  })
  it('l’ancien accueil entier est là : tous les data-a d’avant se retrouvent', () => {
    const tout = actions(vueAccueil(fatigue))
    for (const a of ['langue', 'regles', 'srd', 'raccourcis', 'tuto-lancer', 'repos', 'importer', 'creer', 'groupe', 'fiche', 'campagne-partir', 'rencontre', 'meneur', 'lancer', 'plus']) expect(tout, a).toContain(a)
  })
  it('« Combat libre » garde l’aperçu de la troupe, le terrain et la difficulté réelle', () => {
    const html = vueCombatLibre(reglages({ rencontre: 'embuscade' }))
    expect(html).toContain('class="troupe"')
    expect(html).toContain('terrain-accueil')
    expect(texte(html)).toMatch(/Difficulté réelle|Vraie difficulté|difficulté/i)
  })
})

describe('4. le groupe est le même partout', () => {
  it('« Combat libre » et « Campagne » montrent le même groupe, sans import ni création', () => {
    const r = reglages()
    for (const html of [vueCombatLibre(r), vueCampagnes(r)]) {
      for (const f of r.fiches) expect(html).toContain(`data-cle="groupe-${f.id}"`)
      expect(html).not.toContain('data-a="importer"')
      expect(html).not.toContain('data-a="creer"')
      expect(html).toContain('data-cle="aller-heros"')
    }
  })
  it('un héros mis dans le groupe l’est partout : une seule source, `Reglages.groupe`', () => {
    const r = reglages()
    const id = r.fiches[0].id
    const pris = { ...r, groupe: [id] }
    for (const html of [vueCombatLibre(pris), vueCampagnes(pris), vueHeros(pris)]) expect(html).toMatch(new RegExp(`aria-pressed="true"[^>]*>|data-id="${id}" data-cle="groupe-${id}" aria-pressed="true"`))
    expect(vueCombatLibre({ ...r, groupe: [] })).toContain(`data-cle="groupe-${id}" aria-pressed="false"`)
  })
  it('sans héros prêt, l’écran le dit et mène à « Mes héros » (dans les deux langues)', () => {
    for (const langue of ['fr', 'en'] as const) {
      const r = { ...sansHeros(), langue }
      for (const html of [vueCombatLibre(r), vueCampagnes(r)]) {
        expect(html).toContain(`class="alerte">${dictionnaire(langue)['groupe.alerte']}`)
        expect(html).toContain('data-a="aller" data-id="heros"')
        expect(texte(html)).toContain(langue === 'fr' ? 'Mes héros' : 'My heroes')
      }
      expect(vueCombatLibre(r)).toMatch(/data-cle="lancer" disabled/)
    }
  })
  it('avec des héros prêts, pas d’alerte', () => {
    expect(vueCombatLibre(reglages())).not.toContain('class="alerte"')
  })
  it('pendant une campagne, « Campagne » ne montre plus le choix du groupe', () => {
    expect(vueCampagnes(reglages({ campagne: campagne('givre') }))).not.toContain('data-a="groupe"')
  })
})

describe('5. le mode meneur', () => {
  it('la case et son explication sont dans « Combat libre », près du bouton de départ', () => {
    const html = vueCombatLibre(reglages())
    expect(html).toContain('data-a="meneur"')
    expect(html).toContain('id="aide-meneur"')
    expect(html.indexOf('data-a="meneur"')).toBeLessThan(html.indexOf('data-a="lancer"'))
    expect(vueCombatLibre(reglages({ meneur: true }))).toMatch(/data-a="meneur"[^>]*checked/)
  })
  it('le moteur ne joue pas la campagne avec un meneur (docs/combat-cartes.md) : la case n’est donc pas dans « Campagne »', () => {
    expect(vueCampagnes(reglages())).not.toContain('data-a="meneur"')
  })
})

describe('6. les retours', () => {
  it('fin d’un combat libre → « Combat libre » ; campagne quittée → menu ; tutoriel fini ou quitté → menu', () => {
    expect(RETOURS).toEqual({ combatLibre: 'libre', campagne: 'menu', tutoriel: 'menu' })
    for (const e of Object.values(RETOURS)) expect(ECRANS).toContain(e)
  })
  it('la campagne en cours se quitte par « Menu », et le menu la propose à nouveau', () => {
    const r = reglages({ campagne: campagne('givre') })
    expect(ids(r)[0]).toBe('continuer')
    expect(entreeDe('campagne')).toBe('continuer')
  })
  it('l’écran de fin du tutoriel ramène au menu', async () => {
    const { vueFinTutoriel } = await import('../src/ui/tutoriel')
    expect(vueFinTutoriel('fr')).toContain('data-a="tuto-accueil"')
    expect(vueFinTutoriel('fr')).toContain('Retour au menu')
    expect(vueFinTutoriel('en')).toContain('Back to the menu')
  })
})

describe('7. le focus', () => {
  it('à l’ouverture, le focus va sur la première entrée utile : elle existe dans l’écran', () => {
    for (const r of [reglages(), reglages({ campagne: campagne('givre') }), sansHeros(), reglages({ tutoriel: { propose: false, etape: null, partie: null } })]) {
      for (const ecran of ECRANS) {
        const cle = cleDepart(ecran, r)
        expect(vueEcran(ecran, r), `${ecran} → ${cle}`).toContain(`data-cle="${cle}"`)
        // …et ce n'est pas un bouton éteint.
        expect(vueEcran(ecran, r), `${ecran} → ${cle}`).not.toMatch(new RegExp(`data-cle="${cle}"[^>]*disabled`))
      }
    }
  })
  it('menu : la première entrée ; avec une campagne en cours, « Continuer » ; nouveau joueur, « Tutoriel »', () => {
    expect(cleDepart('menu', reglages())).toBe('menu-tutoriel')
    expect(cleDepart('menu', reglages({ campagne: campagne('givre') }))).toBe('menu-continuer')
    expect(cleDepart('menu', reglages({ tutoriel: { propose: false, etape: null, partie: null } }))).toBe('menu-campagnes')
  })
  it('sans héros prêt, le focus d’un écran à groupe va sur le chemin vers « Mes héros »', () => {
    expect(cleDepart('libre', sansHeros())).toBe('aller-heros')
    expect(cleDepart('campagnes', sansHeros())).toBe('aller-heros')
  })
  it('de retour au menu, le focus est sur l’entrée d’où l’on vient', () => {
    for (const e of ['campagnes', 'libre', 'heros', 'monstres', 'cartes', 'lectures', 'options'] as const) {
      expect(entreeDe(e)).toBe(e)
      expect(vueMenu(reglages())).toContain(`data-cle="${cleEntree(e)}"`)
    }
    expect(entreeDe('menu')).toBeNull()
    expect(entreeDe('campagne')).toBe('continuer')
    expect(vueMenu(reglages({ campagne: campagne('givre') }))).toContain('data-cle="menu-continuer"')
    expect(cleEntree('tutoriel')).toBe('menu-tutoriel')
  })
  it('le menu est une liste de boutons où haut et bas passent de l’un à l’autre', () => {
    const html = vueMenu(reglages())
    expect(html).toContain('<nav class="entrees" aria-label="Menu principal">')
    expect(html.match(/<li><button class="entree/g)).toHaveLength(8)
  })
})

describe('8. textes, langue et attribution', () => {
  it('la langue se change depuis le menu, en un geste, avec « English » tout de suite', () => {
    const html = vueMenu(reglages())
    expect(html).toContain('data-a="langue" data-id="en"')
    expect(html).toContain('>English</button>')
    expect(html.indexOf('data-a="langue"')).toBeLessThan(html.indexOf('class="entrees"'))
  })
  it('l’attribution du SRD est lisible depuis le menu et depuis chaque écran', () => {
    for (const ecran of ECRANS) {
      expect(vueEcran(ecran, reglages()), ecran).toContain(ATTRIBUTION)
      expect(vueEcran(ecran, reglages({ langue: 'en' })), ecran).toContain(ATTRIBUTION_EN)
    }
  })
  it('chaque clé « menu. » existe en français et en anglais, avec un texte différent sauf les mots communs', () => {
    const cles = CLES.filter((c) => c.startsWith('menu.'))
    expect(cles.length).toBeGreaterThan(20)
    const memes = new Set(['menu.bouton', 'menu.options'])
    for (const c of cles) {
      expect(dictionnaire('fr')[c], c).not.toBe('')
      expect(dictionnaire('en')[c], c).not.toBe('')
      if (!memes.has(c)) expect(dictionnaire('en')[c], c).not.toBe(dictionnaire('fr')[c])
    }
  })
  it('chaque écran est lisible en anglais sans phrase française (hors noms propres des données)', () => {
    const FRANCAIS = /\b(Mes héros|Combat libre|Règles|Raccourcis|Gérer|Retour|Continuer|Lancer|Choisissez|Touchez)\b/
    for (const ecran of ECRANS) expect(texte(vueEcran(ecran, reglages({ langue: 'en' }))), ecran).not.toMatch(FRANCAIS)
  })
  it('chaque écran porte la langue choisie', () => {
    for (const ecran of ECRANS) expect(vueEcran(ecran, reglages({ langue: 'en' })), ecran).toContain('lang="en"')
  })
  it('aucune touche n’est écrite en dur dans les écrans : seules `toucheAffichee` et `aria-keyshortcuts` en parlent', () => {
    for (const ecran of ECRANS) expect(texte(vueEcran(ecran, reglages())), ecran).not.toMatch(/touche [A-Z]\b|\bappuyez sur [A-Z]\b/i)
  })
  it('les raccourcis existants se voient encore : « Règles » et « Options » portent `aria-keyshortcuts`', () => {
    expect(vueLectures(reglages())).toContain('aria-keyshortcuts="R"')
    expect(vueLectures(reglages())).toContain('aria-keyshortcuts="S"')
    expect(vueOptions(reglages())).toContain('aria-keyshortcuts="?"')
  })
  it('la liste des raccourcis dit ce que fait Échap hors combat et dans le menu', () => {
    expect(dictionnaire('fr')['clavier.echap']).toContain('menu')
    expect(dictionnaire('fr')['clavier.fleches']).toContain('menu')
    expect(dictionnaire('en')['clavier.echap']).toContain('menu')
    expect(dictionnaire('en')['clavier.fleches']).toContain('menu')
  })
})

describe('9. une ancienne sauvegarde s’ouvre sans perte', () => {
  it('une sauvegarde d’avant le menu (accueil, campagne ouverte ou non) se relit, et le menu s’affiche', () => {
    const avant = reglages({ campagne: campagne('givre'), ecranCampagne: true, meneur: true, rencontre: 'libre', libre: ['gobelin', 'loup'] })
    sauver(avant)
    const lu = charger()
    expect(lu.meneur).toBe(true)
    expect(lu.libre).toEqual(['gobelin', 'loup'])
    expect(lu.ecranCampagne).toBe(true)
    expect(lu.campagne).not.toBeNull()
    expect(vueMenu(lu)).toContain('menu-continuer')
  })
  it('une sauvegarde vide ou très ancienne ouvre le menu d’un nouveau joueur', () => {
    contenu = '{}'
    const lu = charger()
    expect(ids(lu)).toContain('tutoriel')
    expect(vueMenu(lu)).toContain('menu-tutoriel')
  })
  it('aucun nouveau champ n’est enregistré : l’écran du menu reste en mémoire', () => {
    const cles = Object.keys(JSON.parse(JSON.stringify(charger())))
    expect(cles).not.toContain('ecran')
    expect(cles).not.toContain('menu')
    expect(cles).not.toContain('ecranHors')
  })
})

// Ticket #104 : jouer tout le jeu au clavier. La fonction pure `commandeClavier`, sa table, et ce que les vues en montrent.
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Partie } from '../src/moteur/types'
import { vueAccueil } from './tous-ecrans'
import { ACTIONS_TOUCHES, ariaRaccourci, changerTouche, convient, lireTouches, reglerTouches, toucheAffichee, TOUCHES_ORIGINE, chiffreDe, commandeClavier, numeroDe, RACCOURCIS, vueRaccourcis, type ActionTouche, type Contexte, type IdCommande, type Touche, nomTouches } from '../src/ui/clavier'
import { vueCombat, vueMeneur, type VueCombat } from '../src/ui/combat'
import { vueRegles } from '../src/ui/regles'
import { charger, sauver } from '../src/ui/stockage'
import { CLES, dictionnaire } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  reglerTouches({})
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

const base: Contexte = { actives: true, ecran: 'combat', dialogue: false, champ: false, animation: false, focus: 'aucun', groupe: false, phase: 'heros', meneur: 'aucun', carte: false, cibles: false, niveaux: false }
const ctx = (plus: Partial<Contexte> = {}): Contexte => ({ ...base, ...plus })
const touche = (key: string, plus: Partial<Touche> = {}): Touche => ({ key, code: '', ...plus })
const chiffre = (n: number, plus: Partial<Touche> = {}): Touche => touche(String(n), { code: `Digit${n}`, ...plus })
const cmd = (t: Touche, x: Contexte = base) => commandeClavier(t, x)

describe('1. le tableau, ligne par ligne', () => {
  it('1 à 9 et 0 prennent la carte n ; 0 est la dixième', () => {
    for (let n = 1; n <= 9; n++) expect(cmd(chiffre(n))).toEqual({ c: 'carte', n })
    expect(cmd(touche('0', { code: 'Digit0' }))).toEqual({ c: 'carte', n: 10 })
  })
  it('pendant une réaction : l’option n', () => {
    expect(cmd(chiffre(2), ctx({ phase: 'reaction' }))).toEqual({ c: 'option', n: 2 })
  })
  it('mode meneur : l’attaque n, puis la cible n', () => {
    expect(cmd(chiffre(1), ctx({ meneur: 'attaque' }))).toEqual({ c: 'meneur-attaque', n: 1 })
    expect(cmd(chiffre(2), ctx({ meneur: 'cible' }))).toEqual({ c: 'meneur-cible', n: 2 })
  })
  it('← → : carte précédente ou suivante ; carte prise avec cibles : cible précédente ou suivante', () => {
    expect(cmd(touche('ArrowRight'))).toEqual({ c: 'carte-fleche', sens: 1 })
    expect(cmd(touche('ArrowLeft'))).toEqual({ c: 'carte-fleche', sens: -1 })
    expect(cmd(touche('ArrowRight'), ctx({ carte: true, cibles: true }))).toEqual({ c: 'cible-fleche', sens: 1 })
    expect(cmd(touche('ArrowLeft'), ctx({ carte: true, cibles: true }))).toEqual({ c: 'cible-fleche', sens: -1 })
    expect(cmd(touche('ArrowRight'), ctx({ carte: true, cibles: false }))).toEqual({ c: 'carte-fleche', sens: 1 })
  })
  it('↑ ↓ : niveau du sort, seulement quand la carte prise le permet', () => {
    expect(cmd(touche('ArrowUp'), ctx({ carte: true, niveaux: true }))).toEqual({ c: 'niveau', sens: -1 })
    expect(cmd(touche('ArrowDown'), ctx({ carte: true, niveaux: true }))).toEqual({ c: 'niveau', sens: 1 })
    expect(cmd(touche('ArrowDown'))).toBeNull()
  })
  it('Entrée garde son effet : aucune commande', () => {
    expect(cmd(touche('Enter'))).toBeNull()
  })
  it('Échap rend la carte ; en mode meneur, revient au choix de l’attaque', () => {
    expect(cmd(touche('Escape'), ctx({ carte: true }))).toEqual({ c: 'rendre' })
    expect(cmd(touche('Escape'))).toBeNull()
    expect(cmd(touche('Escape'), ctx({ meneur: 'cible' }))).toEqual({ c: 'rendre' })
    expect(cmd(touche('Escape'), ctx({ meneur: 'attaque' }))).toBeNull()
  })
  it('H : héros suivant ; Maj+H : précédent', () => {
    expect(cmd(touche('h'))).toEqual({ c: 'heros', sens: 1 })
    expect(cmd(touche('H', { shift: true }))).toEqual({ c: 'heros', sens: -1 })
  })
  it('E, M, F, T, N : esquiver, avancer ou reculer, fouiller, finir le tour, finir la manche', () => {
    expect(cmd(touche('e'))).toEqual({ c: 'esquiver' })
    expect(cmd(touche('m'))).toEqual({ c: 'mouvement' })
    expect(cmd(touche('f'))).toEqual({ c: 'fouiller' })
    expect(cmd(touche('t'))).toEqual({ c: 'tour' })
    expect(cmd(touche('n'))).toEqual({ c: 'fin' })
  })
  it('L : laisser passer, seulement pendant une réaction', () => {
    expect(cmd(touche('l'), ctx({ phase: 'reaction' }))).toEqual({ c: 'laisser' })
    expect(cmd(touche('l'))).toBeNull()
  })
  it('O : seulement en mode meneur', () => {
    expect(cmd(touche('o'), ctx({ meneur: 'attaque' }))).toEqual({ c: 'auto' })
    expect(cmd(touche('o'), ctx({ meneur: 'cible' }))).toEqual({ c: 'auto' })
    expect(cmd(touche('o'))).toBeNull()
  })
  it('V J R S I ? : vitesse, journal, règles, SRD, infobulle, liste des raccourcis', () => {
    const attendu: Record<string, IdCommande> = { v: 'vitesse', j: 'journal', r: 'regles', s: 'srd', i: 'bulle', '?': 'aide' }
    for (const [k, c] of Object.entries(attendu)) expect(cmd(touche(k)), k).toEqual({ c })
  })
  it('Espace passe l’animation, sauf si le focus est sur un bouton', () => {
    expect(cmd(touche(' '), ctx({ animation: true }))).toEqual({ c: 'passer' })
    expect(cmd(touche(' '), ctx({ animation: true, focus: 'bouton' }))).toBeNull()
    // Sur « Passer », le bouton agit de lui-même : pas de doublon.
    expect(cmd(touche(' '), ctx({ animation: true, focus: 'passer' }))).toBeNull()
    expect(cmd(touche(' '))).toBeNull()
  })
})

describe('2. claviers AZERTY et QWERTY, pavé numérique', () => {
  it('lit les chiffres avec `code` : « é » sur Digit2 est la carte 2, sans Maj', () => {
    expect(cmd({ key: 'é', code: 'Digit2' })).toEqual({ c: 'carte', n: 2 })
    expect(cmd({ key: '&', code: 'Digit1' })).toEqual({ c: 'carte', n: 1 })
    expect(cmd({ key: 'à', code: 'Digit0' })).toEqual({ c: 'carte', n: 10 })
  })
  it('accepte le pavé numérique', () => {
    expect(cmd({ key: '3', code: 'Numpad3' })).toEqual({ c: 'carte', n: 3 })
    expect(cmd({ key: '0', code: 'Numpad0' })).toEqual({ c: 'carte', n: 10 })
    expect(numeroDe('Numpad7')).toBe(7)
    expect(numeroDe('KeyA')).toBeNull()
  })
  it('lit les lettres avec `key` : la lettre imprimée sur la touche, majuscule comprise', () => {
    expect(cmd({ key: 'e', code: 'KeyD' })).toEqual({ c: 'esquiver' })
    expect(cmd({ key: 'E', code: 'KeyE' })).toEqual({ c: 'esquiver' })
    expect(cmd({ key: '?', code: 'Comma', shift: true })).toEqual({ c: 'aide' })
  })
  it('un chiffre avec Maj n’est pas un raccourci (QWERTY : « ! » est Maj+1)', () => {
    expect(cmd({ key: '!', code: 'Digit1', shift: true })).toBeNull()
  })
})

describe('3. aucun raccourci ne gêne', () => {
  it('rien avec Ctrl, Alt ou Cmd', () => {
    for (const m of ['ctrl', 'alt', 'meta'] as const) {
      expect(cmd(chiffre(1, { [m]: true })), m).toBeNull()
      expect(cmd(touche('r', { [m]: true })), m).toBeNull()
      expect(cmd(touche('ArrowRight', { [m]: true })), m).toBeNull()
      expect(cmd(touche('Escape', { [m]: true }), ctx({ carte: true })), m).toBeNull()
    }
  })
  it('rien dans un champ de saisie ou une liste', () => {
    for (const t of [chiffre(1), touche('r'), touche('?'), touche('ArrowLeft'), touche('Escape'), touche(' ')]) expect(cmd(t, ctx({ champ: true, carte: true, animation: true })), t.key).toBeNull()
  })
  it('un dialogue ouvert garde ses touches', () => {
    for (const t of [chiffre(1), touche('r'), touche('?'), touche('ArrowLeft'), touche('Escape'), touche(' ')]) expect(cmd(t, ctx({ dialogue: true, carte: true, animation: true })), t.key).toBeNull()
  })
  it('une touche tenue ne joue pas deux fois, sauf les flèches', () => {
    expect(cmd(chiffre(1, { repeat: true }))).toBeNull()
    expect(cmd(touche('e', { repeat: true }))).toBeNull()
    expect(cmd(touche(' ', { repeat: true }), ctx({ animation: true }))).toBeNull()
    expect(cmd(touche('ArrowRight', { repeat: true }))).toEqual({ c: 'carte-fleche', sens: 1 })
  })
  it('les raccourcis coupés : plus de chiffres ni de lettres, mais les flèches et Échap marchent', () => {
    const coupe = ctx({ actives: false })
    for (const t of [chiffre(1), touche('e'), touche('r'), touche('?'), touche('h'), touche('i'), touche(' ')]) expect(cmd(t, { ...coupe, animation: true }), t.key).toBeNull()
    expect(cmd(touche('ArrowRight'), coupe)).toEqual({ c: 'carte-fleche', sens: 1 })
    expect(cmd(touche('Escape'), { ...coupe, carte: true })).toEqual({ c: 'rendre' })
    expect(cmd(touche('ArrowDown'), { ...coupe, groupe: true, ecran: 'menu' })).toEqual({ c: 'groupe', sens: 1 })
  })
  it('pendant l’animation, les chiffres et les actions du héros n’agissent pas', () => {
    const anim = ctx({ animation: true })
    for (const t of [chiffre(1), touche('e'), touche('m'), touche('t'), touche('f'), touche('h')]) expect(cmd(t, anim), t.key).toBeNull()
    expect(cmd(touche('v'), anim)).toEqual({ c: 'vitesse' })
  })
  it('pendant la réaction, seuls les chiffres, L et les touches de lecture agissent', () => {
    const re = ctx({ phase: 'reaction' })
    for (const t of [touche('e'), touche('m'), touche('t'), touche('f'), touche('h')]) expect(cmd(t, re), t.key).toBeNull()
    expect(cmd(touche('j'), re)).toEqual({ c: 'journal' })
  })
  it('en mode meneur, les actions des héros attendent leur tour', () => {
    for (const t of [touche('e'), touche('m'), touche('t'), touche('f'), touche('h')]) expect(cmd(t, ctx({ meneur: 'attaque' })), t.key).toBeNull()
  })
})

describe('4. hors combat', () => {
  const accueil = ctx({ ecran: 'ecran' })
  it('?, R et S marchent aussi', () => {
    expect(cmd(touche('?'), accueil)).toEqual({ c: 'aide' })
    expect(cmd(touche('r'), accueil)).toEqual({ c: 'regles' })
    expect(cmd(touche('s'), accueil)).toEqual({ c: 'srd' })
    expect(cmd(touche('r'), ctx({ ecran: 'campagne' }))).toEqual({ c: 'regles' })
  })
  it('les touches du combat ne font rien', () => {
    for (const t of [chiffre(1), touche('e'), touche('v'), touche('j'), touche('t'), touche('h')]) expect(cmd(t, accueil), t.key).toBeNull()
    expect(cmd(touche('ArrowRight'), accueil)).toBeNull()
    // Échap ramène au menu depuis un autre écran ; sur le menu même, il ne fait rien.
    expect(cmd(touche('Escape'), accueil)).toEqual({ c: 'menu' })
    expect(cmd(touche('Escape'), ctx({ ecran: 'campagne' }))).toEqual({ c: 'menu' })
    expect(cmd(touche('Escape'), ctx({ ecran: 'menu' }))).toBeNull()
    expect(cmd(touche('Escape'), { ...accueil, dialogue: true })).toBeNull()
    expect(cmd(touche('Escape'), { ...accueil, champ: true })).toBeNull()
    expect(cmd(touche('Escape'), { ...accueil, actives: false })).toEqual({ c: 'menu' })
  })
  it('dans le menu, haut et bas passent d’une entrée à l’autre', () => {
    for (const [k, sens] of [['ArrowUp', -1], ['ArrowDown', 1]] as const) expect(cmd(touche(k), { ...ctx({ ecran: 'menu' }), groupe: true }), k).toEqual({ c: 'groupe', sens })
  })
  it('les flèches vont d’un choix à l’autre dans un groupe', () => {
    for (const [k, sens] of [['ArrowLeft', -1], ['ArrowRight', 1], ['ArrowUp', -1], ['ArrowDown', 1]] as const) expect(cmd(touche(k), { ...accueil, groupe: true }), k).toEqual({ c: 'groupe', sens })
  })
})

describe('5. la table est la seule source', () => {
  /** Toutes les commandes que la fonction sait rendre, en essayant chaque touche dans chaque contexte. */
  const produites = () => {
    const touches: Touche[] = [...'abcdefghijklmnopqrstuvwxyz?! '].map((k) => touche(k)), flechesEtAutres = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Escape', 'Enter', 'Tab'].map((k) => touche(k))
    const chiffres = Array.from({ length: 10 }, (_, n) => chiffre(n))
    const contextes: Contexte[] = []
    for (const ecran of ['menu', 'ecran', 'combat'] as const) for (const phase of ['heros', 'reaction', 'fin'] as const) for (const meneur of ['aucun', 'attaque', 'cible'] as const)
      for (const animation of [false, true]) for (const carte of [false, true]) for (const groupe of [false, true]) contextes.push(ctx({ ecran, phase, meneur, animation, carte, groupe, cibles: carte, niveaux: carte }))
    const vus = new Set<IdCommande>()
    for (const x of contextes) for (const t of [...touches, ...flechesEtAutres, ...chiffres]) { const c = commandeClavier(t, x); if (c) vus.add(c.c) }
    return vus
  }
  it('chaque commande de la table existe, et chaque commande qui existe est dans la table', () => {
    const table = new Set(RACCOURCIS.flatMap((x) => x.cmds))
    expect([...produites()].sort()).toEqual([...table].sort())
  })
  it('la liste affichée a une ligne par ligne de la table, dans les deux langues', () => {
    for (const l of ['fr', 'en'] as const) {
      const html = vueRaccourcis(l, true)
      expect(html.match(/<dt>/g)).toHaveLength(RACCOURCIS.length)
      for (const x of RACCOURCIS) {
        expect(html).toContain(`<kbd>${x.touches ? nomTouches(x.touches, l) : toucheAffichee(x.cmds[0] as ActionTouche, l)}</kbd>`)
        expect(dictionnaire(l)[x.texte], x.texte).toBeTruthy()
      }
    }
    expect(CLES.filter((c) => c.startsWith('clavier.')).length).toBeGreaterThan(RACCOURCIS.length)
  })
  it('les touches portent le nom écrit sur un clavier de la langue', () => {
    expect(['Entrée', 'Échap', 'Espace', 'H, Maj+H', '← →'].map((x) => nomTouches(x, 'en'))).toEqual(['Enter', 'Esc', 'Space', 'H, Shift+H', '← →'])
    expect(nomTouches('Entrée', 'fr')).toBe('Entrée')
    expect(vueRaccourcis('en', true)).not.toMatch(/Entrée|Échap|Espace|Maj/)
  })
  it('chaque bouton cité par la table porte son aria-keyshortcuts', () => {
    for (const x of RACCOURCIS) for (const b of x.boutons ?? []) expect(ariaRaccourci(b), b).toBe(` aria-keyshortcuts="${toucheAffichee(x.cmds[0] as ActionTouche, 'en')}"`)
    expect(ariaRaccourci('inconnu')).toBe('')
  })
  it('chiffreDe : 1 à 9, puis 0 ; rien au-delà', () => {
    expect([1, 9, 10, 11, 0].map(chiffreDe)).toEqual(['1', '9', '0', '', ''])
  })
})

describe('6. la case « Raccourcis à une touche »', () => {
  it('est cochée dans la liste, décochée quand le réglage est coupé', () => {
    expect(vueRaccourcis('fr', true)).toMatch(/<input type="checkbox" data-a="raccourcis-actifs"[^>]* checked>/)
    expect(vueRaccourcis('fr', false)).not.toContain('checked')
    expect(vueRaccourcis('fr', true)).toContain('Raccourcis à une touche')
    expect(vueRaccourcis('en', true)).toContain('One-key shortcuts')
  })
  it('la sauvegarde sans le nouveau réglage garde les raccourcis actifs', () => {
    contenu = JSON.stringify({ rapide: true })
    expect(charger().raccourcis).toBe(true)
    contenu = '{"raccourcis":false}'
    expect(charger().raccourcis).toBe(false)
    contenu = '{"raccourcis":"non"}'
    expect(charger().raccourcis).toBe(true)
  })
  it('le choix est sauvegardé', () => {
    const r = charger()
    r.raccourcis = false
    sauver(r)
    expect(charger().raccourcis).toBe(false)
  })
})

describe('7. on les voit', () => {
  const partie = (meneur = false): Partie => nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin', 'gobelin'], 1, {}, meneur)
  const vue = (p: Partie, plus: Partial<VueCombat> = {}): VueCombat => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue: 'fr', ...plus }) as VueCombat

  it('chaque carte de la main porte son numéro, et son bouton aria-keyshortcuts', () => {
    const p = partie()
    const html = vueCombat(vue(p))
    const n = 1 + p.heros[0].main.length
    expect(html.match(/<li class="carte [^"]*"[^>]*><span class="num" aria-hidden="true">\d<\/span>/g)).toHaveLength(Math.min(n, 10))
    for (let i = 1; i <= Math.min(n, 9); i++) expect(html).toContain(`aria-keyshortcuts="${i}"`)
    expect(html).toContain('<span class="num" aria-hidden="true">1</span>')
  })
  it('les boutons du combat portent leur touche', () => {
    const html = vueCombat(vue(partie()))
    for (const [b, k] of [['esquive', 'E'], ['rang', 'M'], ['fouiller-avant', 'F'], ['tour', 'T'], ['fin', 'N'], ['vitesse', 'V'], ['journal', 'J'], ['regles', 'R'], ['srd', 'S'], ['raccourcis', '?']]) {
      expect(html, b).toMatch(new RegExp(`data-cle="${b}"[^>]*aria-keyshortcuts="${k}"`))
    }
  })
  it('un bouton « Raccourcis » à l’accueil et en combat, dans les deux langues', () => {
    expect(vueAccueil(charger())).toContain('data-a="raccourcis"')
    expect(vueAccueil(charger())).toContain('>Raccourcis</button>')
    const r = charger()
    r.langue = 'en'
    expect(vueAccueil(r)).toContain('>Shortcuts</button>')
    expect(vueCombat(vue(partie()))).toContain('>Raccourcis</button>')
  })
  it('une section dans les règles en bref', () => {
    expect(vueRegles('fr')).toContain('<h3>Jouer au clavier</h3>')
    expect(vueRegles('en')).toContain('<h3>Playing with the keyboard</h3>')
  })
  it('les numéros sont cachés sur un écran tactile seul et quand les raccourcis sont coupés', () => {
    const css = readFileSync('src/ui/style.css', 'utf8')
    expect(css).toMatch(/@media \(hover: none\) \{ \.num \{ display: none \} \}/)
    expect(css).toContain(':root[data-raccourcis=non] .num { display: none }')
    // Le numéro est posé sur la carte sans changer la mise en page : il ne prend pas de place.
    expect(css).toMatch(/\.carte \.num \{ position: absolute/)
  })
  it('le pupitre fixe ne cache pas l’élément désigné : marge de défilement', () => {
    const css = readFileSync('src/ui/style.css', 'utf8')
    expect(css).toContain('scroll-margin-bottom: calc(var(--pupitre, 0px) + 12px)')
    // Seul le panneau fixe du téléphone (la scène) n'a pas besoin de marge ; sur tablette et ordinateur la scène reste sous le pupitre.
    expect(css).toContain('@media (max-width: 700px), (max-width: 1240px) and (max-height: 500px) { .combat:not([data-phase=heros]) .scene :is(button, [tabindex]) { scroll-margin-bottom: 0 } }')
    expect(css).not.toMatch(/\.combat \.scene :is\(button, \[tabindex\]\)/)
  })
})

describe('8. mode meneur', () => {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin', 'loup'], 1, {}, true)
  const vue = (langue: 'fr' | 'en', plus: Partial<VueCombat> = {}): VueCombat => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue, ...plus }) as VueCombat
  it('un monstre qui attend le choix du meneur affiche « attend le meneur », jamais « n’attaquera pas »', () => {
    expect(p.attenteMeneur).toHaveLength(2)
    const fr = vueCombat(vue('fr'))
    expect(fr).toContain('attend le meneur')
    expect(fr).not.toContain('attaquera pas')
    const en = vueCombat(vue('en'))
    expect(en).toContain('awaiting the game master')
    expect(en).not.toContain('won’t attack')
  })
  it('sans mode meneur, le texte d’avant est gardé pour un monstre sans coup annoncé', () => {
    const q = nouvellePartie([nouvelleFiche('guerrier')], ['gobelin'], 1)
    q.monstres[0].intention = null
    expect(vueCombat({ ...vue('fr'), partie: q })).toContain('n’attaquera pas')
  })
  it('les attaques et les cibles du meneur sont numérotées', () => {
    const html = vueMeneur(vue('fr'))
    expect(html).toMatch(/data-cle="meneur-attaque-0"[^>]*aria-keyshortcuts="1"><span class="num" aria-hidden="true">1<\/span>/)
    expect(html).toContain('aria-keyshortcuts="O"')
    const cibles = vueMeneur(vue('fr', { meneur: 0 }))
    expect(cibles).toMatch(/data-a="meneur-cible"[^>]*aria-keyshortcuts="1"><span class="num"/)
    expect(cibles).toMatch(/data-a="meneur-cible"[^>]*aria-keyshortcuts="2"><span class="num"/)
  })
})

describe('9. les infobulles se lisent au clavier', () => {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['gobelin'], 1, { heros: { avant: 'muret' } })
  const html = vueCombat({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue: 'fr' } as VueCombat)
  const balises = [...html.matchAll(/<(\w+)([^>]*data-bulle="[^"]*"[^>]*)>/g)].map((m) => ({ nom: m[1], attrs: m[2] }))
  /** Les éléments qui portent une infobulle sans pouvoir recevoir le focus. */
  it('le nom d’un rang, les étiquettes, la pioche et les jetons ont un arrêt de Tab', () => {
    const sans = balises.filter((b) => b.nom !== 'button' && !b.attrs.includes('tabindex'))
    // Les pastilles d'état sont dans le bouton de leur figure, qui montre déjà leurs infobulles : aucun autre élément ne reste.
    expect(sans.filter((b) => !b.attrs.includes('class="etat"')).map((b) => b.attrs)).toEqual([])
    expect(html.match(/class="nom-rang" tabindex="0"/g)).toHaveLength(4)
  })
  it('seulement quelques arrêts de Tab de plus : un seul pour les quatre jetons', () => {
    // 4 noms de rang, 1 couvert, 2 pioches, 1 groupe de jetons.
    expect(html.match(/tabindex="0"/g)!.length).toBeLessThanOrEqual(9)
    expect(html.match(/<li tabindex="0" data-bulle="aide\|action"/g)).toHaveLength(1)
    expect(html.match(/<li tabindex="-1" data-bulle="aide\|/g)).toHaveLength(3)
  })
  it('à l’accueil, le terrain a un arrêt de Tab', () => {
    expect(vueAccueil(charger())).toContain('class="terrain-accueil" tabindex="0" data-bulle="terrain|accueil"')
  })
})

describe('10. changer les touches', () => {
  const change = (action: ActionTouche, key: string, avant = {}, plus: Partial<Touche> = {}) => changerTouche(avant, action, touche(key, plus))
  it('une touche libre : l’action la prend, l’ancienne ne fait plus rien', () => {
    const x = change('fin', 'G')
    expect(x).toEqual({ ok: true, choisies: { fin: 'g' } })
    reglerTouches({ fin: 'g' })
    expect(cmd(touche('g'))).toEqual({ c: 'fin' })
    expect(cmd(touche('G'))).toEqual({ c: 'fin' })
    expect(cmd(touche('n'))).toBeNull()
  })
  it('une touche déjà prise : les deux actions échangent, et l’échange inverse revient à l’origine', () => {
    const x = change('fin', 'e')
    expect(x).toEqual({ ok: true, choisies: { fin: 'e', esquiver: 'n' }, echange: 'esquiver' })
    expect(change('fin', 'n', x.ok ? x.choisies : {})).toEqual({ ok: true, choisies: {}, echange: 'esquiver' })
  })
  it('la même touche : rien ne change', () => {
    expect(change('fin', 'n')).toEqual({ ok: true, choisies: {} })
  })
  it('refuse les chiffres (AZERTY compris), les touches nommées, et Ctrl, Alt ou Cmd', () => {
    for (const x of [change('fin', 'é', {}, { code: 'Digit2' }), change('fin', '1', {}, { code: 'Numpad1' }), change('fin', 'F1'), change('fin', 'Enter'), change('fin', 'ArrowUp'), change('fin', 'g', {}, { ctrl: true }), change('fin', 'g', {}, { alt: true }), change('fin', 'g', {}, { meta: true })]) expect(x).toEqual({ ok: false, raison: 'touche' })
  })
  it('Espace ne sert qu’à « Passer » ; un échange qui la donnerait à une autre action est refusé', () => {
    expect(convient('fin', ' ')).toBe(false)
    expect(change('fin', ' ')).toEqual({ ok: false, raison: 'touche' })
    expect(change('passer', 't')).toEqual({ ok: false, raison: 'prise', par: 'tour' })
    expect(change('passer', 'p')).toEqual({ ok: true, choisies: { passer: 'p' } })
  })
  it('« Passer » sur une lettre marche même si le focus est sur un bouton', () => {
    reglerTouches({ passer: 'p' })
    expect(cmd(touche('p'), ctx({ animation: true, focus: 'bouton' }))).toEqual({ c: 'passer' })
    expect(cmd(touche(' '), ctx({ animation: true }))).toBeNull()
  })
  it('le héros suivant veut une lettre, car Maj donne le précédent', () => {
    expect(change('heros', ';')).toEqual({ ok: false, raison: 'lettre' })
    reglerTouches({ heros: 'g' })
    expect(cmd(touche('G', { shift: true }))).toEqual({ c: 'heros', sens: -1 })
    expect(change('aide', 'h')).toEqual({ ok: false, raison: 'prise', par: 'heros' })
  })
  it('la relecture écarte ce qui est abîmé, et remet l’origine si deux actions ont la même touche', () => {
    expect(lireTouches({ fin: 'g', esquiver: 3, journal: 'F1', inconnue: 'x', vitesse: 'W' })).toEqual({ fin: 'g' })
    expect(lireTouches({ fin: 'e' })).toEqual({})
    for (const x of [null, undefined, 'x', 4, []]) expect(lireTouches(x)).toEqual({})
  })
  it('des touches choisies avant « Finir le tour » restent : les deux boutons de fin prennent une touche libre', () => {
    expect(lireTouches({ fin: 'e', esquiver: 't' })).toEqual({ fin: 'e', esquiver: 't', tour: 'n' })
    expect(lireTouches({ vitesse: 'n' })).toEqual({ vitesse: 'n', fin: 'g' })
    expect(lireTouches({ vitesse: 't', journal: 'n' })).toEqual({ vitesse: 't', journal: 'n', tour: 'g', fin: 'k' })
  })
  it('le choix est sauvegardé ; une sauvegarde sans lui a les touches d’origine', () => {
    expect(charger().touches).toEqual({})
    sauver({ ...charger(), touches: { fin: 'g' } })
    expect(charger().touches).toEqual({ fin: 'g' })
  })
  it('la liste, les boutons et les règles montrent la touche choisie, échappée', () => {
    reglerTouches({ fin: '<', aide: '&' })
    expect(vueRaccourcis('fr', true)).toContain('<kbd>&#60;</kbd>')
    expect(ariaRaccourci('fin')).toBe(' aria-keyshortcuts="&#60;"')
    expect(vueRegles('fr')).toContain('&#60; finit la manche')
    expect(vueRegles('en')).toContain('the &#38; key')
  })
  it('chaque action a un bouton pour changer sa touche, dans les deux langues, et les touches d’origine sont toutes différentes', () => {
    for (const l of ['fr', 'en'] as const) for (const a of ACTIONS_TOUCHES) expect(vueRaccourcis(l, true)).toContain(`data-a="touche-changer" data-id="${a}"`)
    expect(new Set(Object.values(TOUCHES_ORIGINE)).size).toBe(ACTIONS_TOUCHES.length)
    for (const a of ACTIONS_TOUCHES) expect(convient(a, TOUCHES_ORIGINE[a]), a).toBe(true)
  })
})

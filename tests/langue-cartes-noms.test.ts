// Ticket #68 : noms, textes et listes de la fiche des cartes, armes, objets, espèces et dons dans la langue choisie.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import CARTES_EN from '../src/donnees/cartes-en.json'
import EQUIPEMENT_EN from '../src/donnees/equipement-en.json'
import { ARMES, LAMES } from '../src/moteur/armes'
import { CARTES } from '../src/moteur/cartes'
import { CLASSES_BOTTES } from '../src/moteur/classes'
import { cartesObjet, OBJETS } from '../src/moteur/objets'
import { DONS, ESPECES } from '../src/moteur/origines'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { decrire } from '../src/moteur/sorts'
import { bulle } from '../src/ui/bulles'
import { BASE, longueurCarte, SEUIL_COURT, vuePupitre, vueReaction } from '../src/ui/combat'
import { vueFiche } from '../src/ui/fiche'
import { carteTraduite, nomCarte, nomCarteEn, NOMS_CARTES_EN } from '../src/ui/noms'
import { dansLeJeu, ARTICLES } from '../src/ui/srd'
import { decrireEn, descriptionBase, descriptionLame, descriptionObjet, texteCarte, texteCarteEn, texteDon, texteEspece } from '../src/ui/textes-cartes'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Classe, Fiche } from '../src/moteur/types'
import { reglages, vue } from './langue-cartes.rendu'
import { cadresSrd, empreinte, fiches, reaction, tout } from './langue-cartes-noms.rendu'

/** Mots et lettres du français : aucun ne doit rester dans un texte anglais. */
const FRANCAIS = /[àâäçéèêëîïôöùûüœ]|\b(le|la|les|une?|des|du|de|et|ou|au|aux|sur|avec|sans|dans|pour|qui|que|est|ne|pas|dégâts|attaque|attaques|manche|manches|héros|ennemi|ennemis|sauvegarde|sauvegardes|carte|cartes|touche|jusqu|moitié|prochaine|coup)\b/i
const sansFrancais = (s: string) => expect(s).not.toMatch(FRANCAIS)
const cartes = Object.values(CARTES)
const texte = (html: string) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const fiche = (classe: Classe, plus: Partial<Fiche> = {}): Fiche => ({ ...nouvelleFiche(classe, 11), ...plus })
const ids = (o: object) => Object.keys(o).sort()

describe('noms, textes et listes de la fiche des cartes et objets : langue', () => {
  it('7. en français, le rendu est identique à la copie de référence (fiches, cadre SRD, fenêtre « Réagir ? »)', () => {
    const ref = JSON.parse(readFileSync(new URL('./langue-cartes-noms.reference.json', import.meta.url), 'utf8')) as Record<string, string>
    const maintenant = tout()
    expect(Object.keys(maintenant).sort()).toEqual(Object.keys(ref).sort())
    expect(Object.entries(maintenant).filter(([k, v]) => v !== ref[k]).map(([k]) => k)).toEqual([])
    // Une vue sans langue donne le français.
    expect(empreinte(reaction(undefined))).toBe(ref.reaction)
  }, 60000)

  it('tables : aucun identifiant ne manque ni ne dépasse', () => {
    const sansNom = cartes.filter((c) => !c.srd && !c.inne).map((c) => c.id)
    expect(ids(CARTES_EN.noms)).toEqual(sansNom.sort())
    const ecrits = cartes.filter((c) => !c.inne && c.texte !== decrire(c)).map((c) => c.id)
    expect(ids(CARTES_EN.textes)).toEqual(ecrits.sort())
    expect(ids(EQUIPEMENT_EN.objets)).toEqual(Object.entries(OBJETS).filter(([, o]) => o.note || o.laisse).map(([id]) => id).sort())
    for (const [id, x] of Object.entries(EQUIPEMENT_EN.objets)) {
      expect(!!(x as { note?: string }).note, `note ${id}`).toBe(!!OBJETS[id].note)
      expect(!!(x as { laisse?: string }).laisse, `laisse ${id}`).toBe(!!OBJETS[id].laisse)
    }
    expect(ids(EQUIPEMENT_EN.lames)).toEqual(Object.entries(LAMES).filter(([, l]) => l.note).map(([id]) => id).sort())
    expect(ids(EQUIPEMENT_EN.especes)).toEqual(ids(ESPECES))
    expect(ids(EQUIPEMENT_EN.dons)).toEqual(ids(DONS))
  })

  it('1. chaque carte a un nom anglais, sans mot français ; un sort a son nom du SRD', () => {
    for (const c of cartes) {
      expect(nomCarteEn(c), c.id).toBeTruthy()
      expect(carteTraduite(c, 'en'), c.id).toBe(true)
      sansFrancais(nomCarte(c, 'en'))
      expect(nomCarte(c, 'fr')).toBe(c.nom)
      if (c.srd) expect(nomCarte(c, 'en')).toBe(c.srd)
    }
  })

  it('2. chaque carte a un texte anglais sans mot français ; en français, le texte du moteur', () => {
    for (const c of cartes) {
      const en = texteCarteEn(c)
      expect(en, c.id).toBeTruthy()
      sansFrancais(texteCarte(c, 'en'))
      expect(texteCarte(c, 'fr')).toBe(c.texte)
      expect(texteCarte(c, 'en'), c.id).toMatch(/\.$/)
    }
    // Les textes des sorts sont recomposés à partir des champs de la carte.
    const recomposee = cartes.find((c) => c.id.startsWith('s-'))!
    expect(texteCarte(recomposee, 'en')).toBe(decrireEn(recomposee))
    expect(texteCarte(recomposee, 'en')).not.toBe(recomposee.texte)
    expect(texteCarte(CARTES['frappe-lourde'], 'en')).toBe('Two-handed melee attack, stronger than the basic attack.')
    expect(nomCarte(CARTES['frappe-lourde'], 'en')).toBe('Heavy Strike')
  })

  it('2b. sorts mineurs et sorts à emplacement supérieur : texte recomposé, niveau gardé dans le nom', () => {
    const mineur = cartes.find((c) => c.srd && !c.emplacement && c.sauvegarde)!
    expect(texteCarte(mineur, 'en')).toMatch(/saving throw or/)
    const haut = cartes.find((c) => c.inne && / \(niveau \d+\)$/.test(c.nom))!
    expect(nomCarte(haut, 'en')).toMatch(/^[A-Z][\w ’'-]+ \(level \d+\)$/)
    expect(nomCarte(haut, 'fr')).toMatch(/\(niveau \d+\)$/)
    // Un sort d'objet ou d'espèce reprend le texte du sort, sans « Free from level … ».
    const projectile = CARTES['o-magic-missile']
    expect(texteCarte(projectile, 'en')).toBe('Three bolts of force that always hit.')
  })

  it('3. fiche : les sorts ont leur texte, les listes ont leurs descriptions, sans mot français', () => {
    const pages = fiches('en')
    expect(Object.keys(pages).length).toBeGreaterThan(150)
    for (const [k, html] of Object.entries(pages)) {
      // Le nom d'un héros d'exemple est dans un attribut, retiré avec les balises.
      sansFrancais(texte(html).replace(/Sheet: \S+/, ''))
      expect(html, k).not.toContain('undefined')
    }
    for (const id of Object.keys(OBJETS)) { sansFrancais(descriptionObjet(id, 'en')); expect(descriptionObjet(id, 'en')).toMatch(/\.$/) }
    for (const id of Object.keys(LAMES)) { sansFrancais(descriptionLame(id, CARTES, 'en')); expect(descriptionLame(id, CARTES, 'en'), id).toMatch(/\.$/) }
    for (const classe of ['guerrier', 'magicien', 'barbare', 'roublard'] as Classe[]) for (const arme of Object.keys(ARMES)) sansFrancais(descriptionBase({ classe, arme }, 'en'))
    for (const id of Object.keys(ESPECES)) sansFrancais(texteEspece(id, 'en'))
    for (const id of Object.keys(DONS)) sansFrancais(texteDon(id, 'en'))
    // Les sorts de la fiche ont leur texte.
    const sorts = texte(vueFiche(fiche('magicien'), {}, 'en'))
    expect(sorts).toContain('Fireball')
    expect(sorts).toContain('Four enemies of the same rank: Dexterity saving throw, half damage if it succeeds.')
  })

  it('3b. exemple du ticket : Cloak of Protection et sa description', () => {
    const html = vueFiche(fiche('magicien', { objets: ['cloak-of-protection'] }), {}, 'en')
    expect(html).toContain('<strong>Cloak of Protection</strong>')
    expect(html).toContain('+1 AC, to count on the sheet. +1 to saving throws.')
    expect(vueFiche(fiche('magicien', { objets: ['cloak-of-protection'] }), {}, 'fr')).toContain('+1 à la CA, à compter dans la fiche. +1 aux sauvegardes.')
  })

  it('3c. objets : sans effet, laissés de côté, avec note, à plusieurs cartes, parchemins', () => {
    const sans = Object.keys(OBJETS).find((id) => OBJETS[id].genre === 'sans')!
    expect(descriptionObjet(sans, 'en')).toBe('No effect in combat.')
    expect(descriptionObjet(sans, 'fr')).toBe('Sans effet en combat.')
    const laisse = Object.keys(OBJETS).find((id) => OBJETS[id].laisse)!
    expect(descriptionObjet(laisse, 'en')).toMatch(/^No effect in the game\. /)
    const note = Object.keys(OBJETS).find((id) => OBJETS[id].note && !OBJETS[id].laisse)!
    expect(descriptionObjet(note, 'en')).toContain((EQUIPEMENT_EN.objets as unknown as Record<string, { note: string }>)[note].note.replace(/\.$/, ''))
    const plusieurs = Object.keys(OBJETS).find((id) => cartesObjet(id).length > 1 && cartesObjet(id).some((c) => c.copies > 1))!
    const liste = descriptionObjet(plusieurs, 'en')
    expect(liste).toMatch(/Cards: .* \(\d\)/)
    for (const c of cartesObjet(plusieurs)) expect(liste).toContain(nomCarte(c, 'en'))
    const parchemin = Object.keys(OBJETS).find((id) => OBJETS[id].genre === 'parchemin')!
    expect(descriptionObjet(parchemin, 'en')).toMatch(/^Cards: /)
    const potion = Object.keys(OBJETS).find((id) => OBJETS[id].genre === 'potion' && cartesObjet(id).length === 1)!
    expect(descriptionObjet(potion, 'en')).toContain(texteCarte(cartesObjet(potion)[0], 'en').replace(/\.$/, ''))
  })

  it('3d. armes magiques limitées à certaines armes, héros sans arme, arme de classe', () => {
    const limitee = Object.keys(LAMES).find((id) => LAMES[id].armes)!
    expect(descriptionLame(limitee, CARTES, 'en')).toContain(`Only: ${ARMES[LAMES[limitee].armes![0]].srd.toLowerCase()}`)
    const sansArme = vueFiche(fiche('guerrier', { lame: Object.keys(LAMES).find((id) => !LAMES[id].armes)! }), {}, 'en')
    expect(sansArme).not.toContain('it is the basic attack')
    expect(descriptionBase({ classe: 'guerrier', arme: 'epee-longue' }, 'en')).toMatch(/^Longsword: it is the basic attack\. Melee attack\./)
    expect(descriptionBase({ classe: 'magicien', arme: 'epee-longue' }, 'en')).toBe('Longsword: a weapon attack card in the deck.')
    expect(CLASSES_BOTTES).toContain('guerrier')
  })

  it('4. les 20 cartes d’arme magique et les cartes d’objet suivent la langue', () => {
    const lames = cartes.filter((c) => c.id.startsWith('x-') && Object.values(LAMES).some((l) => l.cartes?.includes(c.id)))
    expect(lames.length).toBeGreaterThanOrEqual(1)
    const objets = cartes.filter((c) => c.id.startsWith('x-'))
    expect(objets.length).toBeGreaterThan(200)
    for (const c of objets) { sansFrancais(nomCarte(c, 'en')); sansFrancais(texteCarte(c, 'en')) }
  })

  it('5. lang : une carte traduite perd son lang="fr" ; ce qui reste du moteur le garde', () => {
    const v = vue('en', 'magicien', 11, 'depart')
    const main = vuePupitre(v)
    expect(main).not.toContain('lang="fr"')
    expect(main).toContain('<strong lang="en">Heavy Strike</strong>')
    expect(main).toContain('<span class="texte" lang="en">Two-handed melee attack, stronger than the basic attack.</span>')
    const h = v.partie.heros[0]
    const b = bulle(`carte|${h.id}|x-frappe-lourde`, v, reglages('en'))!
    expect(b).toContain('<strong class="titre-bulle" lang="en">Heavy Strike</strong>')
    expect(b).not.toContain('<span lang="fr">')
    // Le refus du moteur est traduit.
    h.emplacements = h.emplacements.map(() => 0)
    const refuse = bulle(`carte|${h.id}|x-${Object.values(CARTES).find((c) => c.srd && c.emplacement === 1 && !c.concentration)!.id}`, v, reglages('en'))!
    expect(refuse).toMatch(/<span class="alerte-bulle" lang="en">No spell slot of level 1 left\.<\/span>/)
    expect(vuePupitre(vue('en', 'magicien', 11, 'sans-emplacement'))).toContain('data-refus=')
    // Une carte sans traduction reste en français, sous lang="fr".
    const sape = CARTES.sape
    const nom = NOMS_CARTES_EN.sape
    const en = CARTES_EN.textes as Record<string, string>
    const t = en.sape
    delete NOMS_CARTES_EN.sape
    delete en.sape
    try {
      expect(carteTraduite(sape, 'en')).toBe(false)
      const html = vuePupitre(vue('en', 'guerrier', 11, 'depart'))
      expect(html).toContain('<strong lang="en"><span lang="fr">Sape</span></strong>')
      expect(html).toContain('<span class="texte" lang="en"><span lang="fr">Attaque de mêlée. Si elle touche, la prochaine attaque de la cible a un désavantage.</span></span>')
    } finally { NOMS_CARTES_EN.sape = nom; en.sape = t }
  })

  it('6. data-court se calcule sur le texte affiché, avec un seuil par langue', () => {
    expect(SEUIL_COURT.fr).toBe(105)
    expect(typeof SEUIL_COURT.en).toBe('number')
    // Un texte anglais très long déclenche `data-court` en anglais, pas en français, et inversement.
    const textes = CARTES_EN.textes as Record<string, string>
    const court = textes['frappe-lourde']
    const v = vue('en', 'guerrier', 11, 'depart')
    v.partie.heros[0].main = [{ uid: 'k', carte: 'frappe-lourde' }]
    const main = (langue: 'fr' | 'en') => vuePupitre({ ...v, langue }).split('<ul class="main">')[1]
    expect(main('en')).not.toContain('data-court')
    textes['frappe-lourde'] = 'x'.repeat(200)
    try {
      expect(main('en')).toContain('data-court')
      expect(main('fr')).not.toContain('data-court')
    } finally { textes['frappe-lourde'] = court }
    // Le suffixe « Once per combat. » compte un peu moins que « Une fois par combat. ».
    const unique = cartes.find((c) => c.unique && !c.srd)!
    expect(longueurCarte(unique, 'en')).toBe(nomCarte(unique, 'en').length + texteCarte(unique, 'en').length + 17)
    expect(longueurCarte(unique, 'fr')).toBe(unique.nom.length + unique.texte.length + 22)
  })

  it('repli français sous lang="fr" : ligne de statut et fiche, sans fuite des bornes', () => {
    const textes = CARTES_EN.textes as Record<string, string>
    const [nom, texteGuide] = [NOMS_CARTES_EN.sape, textes['eclair-guidant']]
    delete NOMS_CARTES_EN.sape
    delete textes['eclair-guidant']
    try {
      const v = vue('en', 'clerc', 5, 'depart')
      v.partie.heros[0].concentration = 'sape'
      expect(vuePupitre(v)).toContain('Concentrating on <span lang="fr">Sape</span>')
      const f = vueFiche(fiche('clerc'), {}, 'en')
      expect(f).toContain(`<small><span lang="fr">${CARTES['eclair-guidant'].texte}</span></small>`)
      for (const html of [vuePupitre(v), f]) expect(html).not.toMatch(/[]/)
    } finally { NOMS_CARTES_EN.sape = nom; textes['eclair-guidant'] = texteGuide }
  })

  it('les noms d’armes sont uniques : l’attaque de base armée retrouve son arme par son nom', () => {
    const noms = Object.values(ARMES).map((a) => a.nom)
    expect(new Set(noms).size).toBe(noms.length)
  })

  it('la ligne de statut du pupitre dit la concentration dans la langue', () => {
    const v = vue('en', 'clerc', 5, 'concentre')
    expect(vuePupitre(v)).toContain('Concentrating on Bless')
    expect(vuePupitre({ ...v, langue: 'fr' })).toContain('Concentré sur Bénédiction')
  })

  it('échappement : fenêtre « Réagir ? », infobulle, fiche et cadre SRD', () => {
    const c = CARTES.bouclier
    const textes = CARTES_EN.textes as Record<string, string>
    const [nomEn, texteEn, srd] = [NOMS_CARTES_EN.parade, textes.parade, c.srd]
    NOMS_CARTES_EN.parade = 'A<b>&"x'
    textes.parade = 'T<i>'
    try {
      const p = nouvellePartie([nouvelleFiche('guerrier')], ['gobelin-archer'], 1)
      const h = p.heros[0]
      Object.assign(h, { pioche: [], defausse: [], main: [{ uid: 'b0', carte: 'parade' }] })
      p.monstres[0].intention = { attaque: 0, cible: 'guerrier' }
      p.destin.monstres = [15]
      const q = agir(p, { type: 'fin' })
      const html = vueReaction({ partie: q, actif: h.id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue: 'en' })
      expect(html).toContain('A&#60;b&#62;')
      expect(html).not.toContain('A<b>')
      expect(html).toContain('T&#60;i&#62;')
      expect(html).not.toContain('T<i>')
    } finally { NOMS_CARTES_EN.parade = nomEn; textes.parade = texteEn }
    // Le nom du SRD (ici modifié) passe par `esc` dans le titre de l'infobulle, la fiche et le cadre du SRD.
    c.srd = 'A<b>&"x'
    try {
      const v = vue('en', 'magicien', 5, 'depart')
      const b = bulle(`carte|${v.partie.heros[0].id}|x-bouclier`, v, reglages('en'))!
      expect(b).toContain('A&#60;b&#62;&#38;&#34;x')
      expect(b).not.toContain('A<b>')
    } finally { c.srd = srd }
    // Dans la fiche, le texte écrit à la main d'un sort passe aussi par `esc`.
    const texteGuide = textes['eclair-guidant']
    textes['eclair-guidant'] = 'T<i>'
    try {
      const f = vueFiche(fiche('clerc'), {}, 'en')
      expect(f).toContain('<small>T&#60;i&#62;</small>')
      expect(f).not.toContain('T<i>')
    } finally { textes['eclair-guidant'] = texteGuide }
  })

  it('échappement : un nom ou un texte avec « < » est échappé, en français et en anglais', () => {
    const c = CARTES['frappe-lourde']
    const [nomFr, texteFr] = [c.nom, c.texte]
    const [nomEn, texteEn] = [NOMS_CARTES_EN['frappe-lourde'], (CARTES_EN.textes as Record<string, string>)['frappe-lourde']]
    c.nom = 'A<b>&"x'
    c.texte = 'T<i>'
    NOMS_CARTES_EN['frappe-lourde'] = 'A<b>&"x'
    ;(CARTES_EN.textes as Record<string, string>)['frappe-lourde'] = 'T<i>'
    try {
      for (const langue of ['fr', 'en'] as const) {
        const html = vuePupitre(vue(langue, 'guerrier', 5, 'depart'))
        expect(html).toContain('A&#60;b&#62;&#38;&#34;x')
        expect(html).toContain('T&#60;i&#62;')
        expect(html).not.toContain('A<b>')
        expect(html).not.toContain('T<i>')
      }
    } finally {
      c.nom = nomFr; c.texte = texteFr
      NOMS_CARTES_EN['frappe-lourde'] = nomEn
      ;(CARTES_EN.textes as Record<string, string>)['frappe-lourde'] = texteEn
    }
  })

  it('changement de langue entre deux combats : le rendu ne garde rien de l’autre langue', () => {
    const rendu = (l: 'fr' | 'en') => vuePupitre(vue(l, 'guerrier', 11, 'depart'))
    const [a, b, c] = [rendu('en'), rendu('fr'), rendu('en')]
    expect(c).toBe(a)
    expect(b).toContain('<strong>Frappe lourde</strong>')
    expect(a).not.toContain('Frappe lourde')
    expect(b).not.toContain('Heavy Strike')
  })

  it('cadre « Dans le jeu » du SRD : nom et texte de la carte, des objets et des armes magiques', () => {
    const [fr, en] = [cadresSrd('fr'), cadresSrd('en')]
    expect(Object.keys(en)).toEqual(Object.keys(fr))
    for (const [k, v] of Object.entries(en)) {
      expect(v, k).not.toMatch(/Carte «|Jouable|« /)
      sansFrancais(v.replace(/^Playable.*$/m, ''))
    }
    const boule = ARTICLES.find((a) => a.srd?.includes('Fireball') && a.partie === 'Sorts')!
    expect(dansLeJeu(boule, 'en')[0]).toContain(`Card “Fireball”: ${texteCarte(CARTES['boule-feu'], 'en')}`)
    expect(dansLeJeu(boule, 'fr')[0]).toContain('Carte « Boule de feu » : Quatre ennemis du même rang')
    const lame = ARTICLES.find((a) => a.srd?.includes('Flame Tongue'))!
    expect(dansLeJeu(lame, 'en').join()).toContain('“Flame Tongue”: ')
  })

  it('sort venu d’une feuille importée et absent de la liste de la classe', () => {
    // La boule de feu n'est pas dans la liste du clerc : elle s'ajoute au niveau de sorts de la feuille.
    const f = fiche('clerc', { sorts: ['boule-feu'] })
    const html = vueFiche(f, {}, 'en')
    expect(html).toContain('<strong>Fireball</strong><small>Four enemies of the same rank: Dexterity saving throw, half damage if it succeeds.</small>')
    expect(html).not.toContain('Boule de feu')
    expect(vueFiche(f, {}, 'fr')).toContain('<strong>Boule de feu</strong><small>Quatre ennemis du même rang')
  })

  it('carte de base armée, de concentration et d’origine : nom et texte anglais', () => {
    const f = fiche('barbare', { arme: 'grande-hache' })
    expect(nomCarte({ ...CARTES['base-barbare'], nom: ARMES['grande-hache'].nom }, 'en')).toBe('Greataxe')
    expect(f.arme).toBe('grande-hache')
    expect(nomCarte(CARTES['o-souffle'], 'en')).toBe('Breath Weapon')
    expect(nomCarte(CARTES[BASE] ?? CARTES['base-guerrier'], 'en')).toBeTruthy()
  })
})

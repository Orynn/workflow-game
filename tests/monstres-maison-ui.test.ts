// Ticket #102 : les monstres maison à l'écran, dans la sauvegarde, dans les deux langues.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { PROFILS, RENCONTRES } from '../src/moteur/monstres'
import {
  attaqueVide, enregistrerMonstresMaison, monstreVide, utiliseParPartie, validerMonstre, type DefMonstre,
} from '../src/moteur/monstres-maison'
import { filtre, trouver, vueCombatLibre, vueTrouves } from '../src/ui/accueil'
import { bulle } from '../src/ui/bulles'
import { vueCombat } from '../src/ui/combat'
import { marquerFr, DEBUT_FR } from '../src/ui/html'
import { vueEcran, vueMenu } from '../src/ui/menu'
import { descriptionDe, nomAttaque, nomCombattant, nomMonstre, nomTraduit } from '../src/ui/noms'
import { defDeSaisie, vueEditeurMonstre, vueMonstres } from '../src/ui/monstres-maison'
import { ARTICLES, articleDe, dansLeJeu } from '../src/ui/srd'
import { texteEvenement } from '../src/ui/textes-journal'
import { charger, sauver, type Reglages } from '../src/ui/stockage'
import { CLES, dictionnaire } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})
afterEach(() => {
  enregistrerMonstresMaison([])
  filtre.texte = filtre.type = filtre.force = ''
})

const rat = (): DefMonstre => ({ ...monstreVide('maison-1'), nom: 'Rat des égouts', type: 'bete', ca: 12, pv: 18, fp: '1/2', attaques: [{ ...attaqueVide(), nom: 'Morsure', bonus: 4, degats: 5 }] })
const cracheur = (): DefMonstre => ({
  ...monstreVide('maison-2'), nom: 'Cracheur de braises', type: 'dragon', rang: 'arriere', fp: '2', vulnerabilites: ['froid'],
  attaques: [{ ...attaqueVide(), nom: 'Souffle de braise', genre: 'souffle', degats: 9, type: 'feu', sauvegarde: { carac: 'dex', dd: 13 } }],
})
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), ...plus })
/** Écrit une sauvegarde, puis la relit comme au démarrage. */
const relire = (brut: object) => { contenu = JSON.stringify(brut); return charger() }

describe('sauvegarde', () => {
  it('aller-retour : les monstres reviennent, jouables, et libre les garde', () => {
    const r = reglages({ monstresMaison: [rat(), cracheur()], libre: ['maison-1', 'maison-1', 'gobelin'] })
    enregistrerMonstresMaison(r.monstresMaison)
    sauver(r)
    enregistrerMonstresMaison([])
    expect(PROFILS['maison-1']).toBeUndefined()
    const lu = charger()
    expect(lu.monstresMaison).toEqual([rat(), cracheur()])
    expect(PROFILS['maison-1'].maison).toBe(true)
    expect(lu.libre).toEqual(['maison-1', 'maison-1', 'gobelin'])
  })
  it('un monstre supprimé sort de libre ; la liste vide revient aux gobelins et au loup', () => {
    expect(relire({ monstresMaison: [rat()], libre: ['maison-1', 'maison-9', 'loup'] }).libre).toEqual(['maison-1', 'loup'])
    expect(relire({ monstresMaison: [], libre: ['maison-1'] }).libre).toEqual(['gobelin', 'gobelin', 'loup'])
  })
  it('un combat enregistré ou un départ qui nomment un monstre inconnu sont écartés, sans erreur', () => {
    enregistrerMonstresMaison([rat()])
    const fiches = [nouvelleFiche('guerrier', 3)]
    const partie = nouvellePartie(fiches, ['maison-1', 'loup'], 5)
    const depart = { fiches, monstres: ['maison-1', 'loup'] }
    const ici = relire({ monstresMaison: [rat()], partie, depart })
    expect(ici.partie).not.toBeNull()
    expect(ici.depart).not.toBeNull()
    const la = relire({ monstresMaison: [], partie, depart })
    expect(la.partie).toBeNull()
    expect(la.depart).toBeNull()
  })
  it('une sauvegarde abîmée : entrées écartées, bornes, doublons, aucun plantage', () => {
    for (const brut of ['pas du json', '[]', '{"monstresMaison": 4}', '{"monstresMaison": [null, 1, "x"]}']) {
      contenu = brut
      expect(charger().monstresMaison).toEqual([])
    }
    const r = relire({ monstresMaison: [{ ...rat(), pv: 99999 }, { ...rat(), nom: 'Autre' }, { id: 'x' }, cracheur()] })
    expect(r.monstresMaison.map((m) => [m.id, m.pv])).toEqual([['maison-1', 1000], ['maison-2', 10]])
  })
  it('sans monstre maison, la sauvegarde garde une liste vide et PROFILS ne contient que le SRD', () => {
    expect(charger().monstresMaison).toEqual([])
    expect(Object.values(PROFILS).some((m) => m.maison)).toBe(false)
  })
  it('un monstre utilisé par le combat en cours ne peut ni changer ni disparaître', () => {
    enregistrerMonstresMaison([rat()])
    const partie = nouvellePartie([nouvelleFiche('guerrier')], ['maison-1'], 1)
    expect(utiliseParPartie(partie, 'maison-1')).toBe(true)
    expect(utiliseParPartie(partie, 'maison-2')).toBe(false)
    expect(utiliseParPartie(null, 'maison-1')).toBe(false)
  })
})

describe('liste, recherche et filtres', () => {
  it('sans monstre maison, « Combat libre » n’a ni mention ni bouton Modifier ; le bouton Créer est là', () => {
    const html = vueCombatLibre(reglages({ rencontre: 'libre' }))
    expect(html).not.toContain('mention-maison')
    expect(html).not.toContain('monstre-modifier')
    expect(html).toContain('data-a="monstre-creer"')
    expect(html).toContain('Créer un monstre')
  })
  it('un monstre maison a la mention, le bouton Modifier, et se met dans la rencontre comme les autres', () => {
    const r = reglages({ rencontre: 'libre', libre: ['maison-1', 'maison-1', 'maison-1'], monstresMaison: [rat()] })
    enregistrerMonstresMaison([rat()])
    filtre.texte = 'rat des'
    const html = vueTrouves(r)
    expect(html).toContain('Rat des égouts')
    expect(html).toContain('<small class="mention-maison">maison</small>')
    expect(html).toContain('data-a="monstre-modifier" data-id="maison-1"')
    expect(html).toContain('<output>3</output>')
    expect(vueCombatLibre(r)).toContain('3 × Rat des égouts')
  })
  it('se cherche, se filtre par type et par puissance, et se compte', () => {
    enregistrerMonstresMaison([rat(), cracheur()])
    expect(trouver({ texte: 'EGOUTS', type: '', force: '' }).map((m) => m.id)).toEqual(['maison-1'])
    expect(trouver({ texte: '', type: 'dragon', force: '0 à 1/2' }).map((m) => m.id)).not.toContain('maison-2')
    expect(trouver({ texte: 'braises', type: 'dragon', force: '1 à 4' }).map((m) => m.id)).toEqual(['maison-2'])
    expect(trouver({ texte: 'rat', type: 'bete', force: '0 à 1/2' }).map((m) => m.id)).toContain('maison-1')
    const avant = trouver({ texte: '', type: 'dragon', force: '' }).length
    enregistrerMonstresMaison([rat()])
    expect(trouver({ texte: '', type: 'dragon', force: '' })).toHaveLength(avant - 1)
  })
})

describe('menu et écran « Mes monstres »', () => {
  it('l’entrée est après « Mes héros » ; l’écran dit quoi faire quand il n’y a rien', () => {
    const html = vueMenu(reglages())
    expect(html.indexOf('Mes monstres')).toBeGreaterThan(html.indexOf('Mes héros'))
    expect(html.indexOf('Mes monstres')).toBeLessThan(html.indexOf('Règles'))
    const vide = vueMonstres(reglages())
    expect(vide).toContain('Vous n’avez encore inventé aucun monstre')
    expect(vide).toContain('data-a="monstre-creer"')
    expect(vueEcran('monstres', reglages())).toBe(vide)
  })
  it('la liste montre créer, modifier, image et supprimer pour chaque monstre', () => {
    const r = reglages({ monstresMaison: [rat()] })
    enregistrerMonstresMaison([rat()])
    const html = vueMonstres(r)
    for (const a of ['monstre-modifier', 'monstre-supprimer', 'image-ouvrir']) expect(html).toContain(`data-a="${a}"`)
    expect(html).toContain('1 sur 30 monstres maison')
    const plein = Array.from({ length: 30 }, (_, i) => ({ ...rat(), id: `maison-${i + 1}`, nom: `Rat ${i}` }))
    const rPlein = reglages({ monstresMaison: plein })
    enregistrerMonstresMaison(plein)
    expect(vueMonstres(rPlein)).toMatch(/data-a="monstre-creer"[^>]*disabled/)
  })
  it('en anglais, la mention et les boutons sont anglais, le nom reste tel quel', () => {
    const r = reglages({ monstresMaison: [rat()], langue: 'en' })
    enregistrerMonstresMaison([rat()])
    const html = vueMonstres(r)
    expect(html).toContain('Rat des égouts')
    expect(html).toContain('>custom<')
    expect(html).toContain('Edit')
    expect(html).not.toContain('>maison<')
  })
})

describe('l’éditeur', () => {
  const FRANCAIS = /\b(Nom|Icône|Classe d’armure|Points de vie|Rang|Puissance|Enregistrer|Annuler|Attaque|Mêlée|Souffle|Dégâts|Résistances|Vulnérabilités|Immunités|Ajouter|Retirer|Avant|Arrière|facultative?|corrigez|Écrivez)\b/
  /** Le texte du joueur est le seul morceau français permis : on le retire avant de chercher des mots français. */
  const sansSaisie = (html: string, d: DefMonstre) => html.replaceAll(d.nom, '').replaceAll(d.description, '').replaceAll(d.attaques.map((a) => a.nom).join(), '').replaceAll(/value="[^"]*"/g, '')
  it('en français : les libellés, les champs et les cases', () => {
    const html = vueEditeurMonstre(cracheur(), [], 'fr', true)
    for (const x of ['Nouveau monstre', 'id="form-monstre"', 'name="nom"', 'name="ca"', 'name="pv"', 'name="fp"', 'name="rang"', 'name="icone"', 'name="a0-genre"', 'name="a0-dd"', 'name="a0-carac"', 'name="a0-seul"', 'name="a0-toutOuRien"', 'name="vulnerabilites" value="froid" checked', 'Enregistrer', 'Annuler', '1/2 (100 XP)', 'Ajouter une attaque']) expect(html, x).toContain(x)
    expect(html).not.toContain('name="a0-bonus"')
    expect(html).toContain('Souffle de braise')
    expect(vueEditeurMonstre(rat(), [], 'fr')).toContain('name="a0-bonus"')
  })
  it('en anglais : libellés anglais, le texte du joueur inchangé et sans marque française', () => {
    for (const d of [rat(), { ...cracheur(), description: 'Il crache des braises.' }]) {
      const html = vueEditeurMonstre(d, [], 'en', true)
      expect(html).toContain(d.nom)
      expect(html).toContain(d.attaques[0].nom)
      expect(html).not.toContain(DEBUT_FR)
      expect(html).not.toContain('lang="fr"')
      expect(FRANCAIS.exec(sansSaisie(html, d))?.[0], d.nom).toBeUndefined()
      expect(html).toContain('New monster')
      expect(html).toContain('Save')
    }
  })
  it('le texte saisi est protégé : rien ne s’exécute', () => {
    const html = vueEditeurMonstre({ ...rat(), nom: '"><img src=x onerror=alert(1)>' }, [], 'fr')
    expect(html).not.toContain('<img src=x')
  })
  it('un formulaire invalide : aria-invalid et un message lié au champ, une seule erreur par champ faux', () => {
    const d = { ...rat(), nom: '', pv: NaN, attaques: [{ ...attaqueVide(), nom: 'Coup', bonus: 99 }] }
    const erreurs = validerMonstre(d, [])
    expect(erreurs.map((e) => e.champ)).toEqual(['nom', 'pv', 'attaque0.bonus'])
    const html = vueEditeurMonstre(d, erreurs, 'fr')
    for (const id of ['m-nom', 'm-pv', 'm-attaque0-bonus']) {
      const champ = new RegExp(`id="${id.replace('attaque0', 'a0')}"[^>]*`).exec(html) ?? new RegExp(`id="${id}"[^>]*`).exec(html)
      expect(champ, id).toBeTruthy()
    }
    expect(html).toContain('aria-invalid="true" aria-describedby="err-m-nom"')
    expect(html).toContain('id="err-m-nom"')
    expect(html).toContain('aria-invalid="true" aria-describedby="err-m-pv"')
    expect(html).toContain('id="err-m-attaque0-bonus"')
    expect(html).toContain('Écrivez un nom.')
    expect(html).toContain('role="alert"')
    expect(vueEditeurMonstre(rat(), [], 'fr')).not.toContain('aria-invalid')
  })
  it('chaque message d’erreur existe dans les deux langues', () => {
    const cles = ['nom.vide', 'nom.long', 'nom.pris', 'type', 'icone', 'ca', 'pv', 'rang', 'fp', 'description', 'sauvegardes', 'attaques', 'attaque.nom.vide', 'attaque.nom.long', 'attaque.genre', 'attaque.coups', 'attaque.bonus', 'attaque.degats', 'attaque.type', 'attaque.carac', 'attaque.dd', 'degats']
    for (const c of cles) for (const l of ['fr', 'en'] as const) expect(dictionnaire(l)[`maison.err.${c}` as (typeof CLES)[number]], c).toBeTruthy()
  })
  it('un type de dégâts dans deux listes : ses cases sont signalées', () => {
    const d = { ...rat(), resistances: ['feu' as const], immunites: ['feu' as const] }
    const html = vueEditeurMonstre(d, validerMonstre(d, []), 'fr')
    expect(html.match(/value="feu" checked aria-invalid="true"/g)).toHaveLength(2)
  })
  it('de 1 à 3 attaques : les boutons suivent', () => {
    expect(vueEditeurMonstre(rat(), [], 'fr')).not.toContain('monstre-attaque-moins')
    const trois = { ...rat(), attaques: [attaqueVide(), attaqueVide(), attaqueVide()] }
    const html = vueEditeurMonstre(trois, [], 'fr')
    expect(html).not.toContain('monstre-attaque-plus')
    expect(html.match(/monstre-attaque-moins/g)).toHaveLength(3)
  })
  it('la saisie se lit : champs vides ou non numériques refusés, sauvegardes facultatives', () => {
    const f = new FormData()
    for (const [k, v] of Object.entries({ nom: ' Cracheur ', type: 'dragon', icone: 'goblin', ca: '13', pv: '', rang: 'arriere', fp: '2', description: '', sauvegardes: '', 'a0-nom': 'Souffle', 'a0-genre': 'souffle', 'a0-coups': '1', 'a0-degats': '9', 'a0-type': 'feu', 'a0-carac': 'dex', 'a0-dd': '13', 'a0-seul': 'on' })) f.set(k, v)
    f.append('vulnerabilites', 'froid')
    const d = defDeSaisie(f, 'maison-4')
    expect(d).toMatchObject({ id: 'maison-4', ca: 13, sauvegardes: 0, rang: 'arriere', vulnerabilites: ['froid'] })
    expect(d.pv).toBeNaN()
    expect(d.attaques[0]).toMatchObject({ genre: 'souffle', sauvegarde: { carac: 'dex', dd: 13 }, seul: true })
    expect(validerMonstre(d, []).map((e) => e.champ)).toEqual(['pv'])
    f.set('a0-carac', '')
    expect(validerMonstre(defDeSaisie(f, 'maison-4'), []).map((e) => e.champ)).toEqual(['pv', 'attaque0.carac'])
  })
  it('les clés `maison.*` et `menu.monstres*` sont dans les deux langues', () => {
    const cles = CLES.filter((c) => c.startsWith('maison.') || c.startsWith('menu.monstres'))
    expect(cles.length).toBeGreaterThan(60)
    for (const c of cles) { expect(dictionnaire('fr')[c], c).toBeTruthy(); expect(dictionnaire('en')[c], c).toBeTruthy() }
  })
})

describe('noms, bulles, SRD', () => {
  beforeEach(() => enregistrerMonstresMaison([rat(), { ...cracheur(), description: 'Il crache.' }]))
  it('le nom, les attaques et la description restent tels quels dans les deux langues, sans marque française', () => {
    const p = PROFILS['maison-1']
    expect(nomMonstre(p, 'fr')).toBe('Rat des égouts')
    expect(nomMonstre(p, 'en')).toBe('Rat des égouts')
    expect(nomAttaque(p.attaques[0], p, 'en')).toBe('Morsure')
    expect(nomAttaque(p.attaques[0], p, 'en')).not.toBe(marquerFr('Morsure') + 'x')
    expect(descriptionDe(PROFILS['maison-2'], 'en')).toBe('Il crache.')
    expect(descriptionDe(p, 'en')).toBe('Beast of power 1/2. Fights up close.')
    const partie = nouvellePartie([nouvelleFiche('guerrier')], ['maison-1', 'maison-1'], 1)
    expect(nomCombattant(partie.monstres[1], 'en')).toBe('Rat des égouts 2')
    expect(nomTraduit(partie.monstres[1], 'en')).toBe(true)
  })
  it('l’infobulle montre « maison » (« custom » en anglais), sans lien SRD', () => {
    const r = reglages({ monstresMaison: [rat()] })
    enregistrerMonstresMaison([rat()])
    const fr = bulle('profil|maison-1', null, r)!
    expect(fr).toContain('Rat des égouts')
    expect(fr).toContain('(maison)')
    const en = bulle('profil|maison-1', null, { ...r, langue: 'en' })!
    expect(en).toContain('Rat des égouts')
    expect(en).toContain('(custom)')
    expect(en).toContain('Morsure')
    expect(en).not.toContain('lang="fr"')
    expect(en).not.toMatch(/srd|href/i)
  })
  it('le combat joue et montre un monstre maison dans les deux langues', () => {
    const partie = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], ['maison-1', 'maison-2'], 3)
    for (const langue of ['fr', 'en'] as const) {
      const html = vueCombat({ partie, actif: partie.heros[0].id, choisie: null, effort: [], emplacement: undefined, scene: null, message: '', examine: partie.monstres[0].id, rapide: false, auto: [], langue, campagne: false })
      expect(html).toContain('Rat des égouts')
    }
  })
  it('le lecteur de SRD n’en parle pas, même avec le nom d’un monstre du SRD', () => {
    const article = ARTICLES.find((a) => a.id === articleDe('Goblin Warrior'))!
    const avant = dansLeJeu(article, 'fr')
    enregistrerMonstresMaison([{ ...rat(), nom: 'Goblin Warrior' }])
    expect(PROFILS['maison-1'].srd).toBe('Goblin Warrior')
    expect(dansLeJeu(article, 'fr')).toEqual(avant)
    expect(dansLeJeu(article, 'en')).toEqual(dansLeJeu(article, 'en'))
  })
})

describe('jamais dans la campagne ni dans les rencontres prêtes', () => {
  it('les rencontres prêtes ne nomment aucun monstre maison', () => {
    enregistrerMonstresMaison([rat()])
    for (const r of RENCONTRES) for (const p of r.paliers) expect(JSON.stringify(p), r.id).not.toContain('maison-')
  })
})

describe('texte saisi : échappé à l’écran, jamais marqué français', () => {
  const piege = (): DefMonstre => ({ ...rat(), nom: 'Rat <u>x</u>', description: 'Décrit <b>gras</b> & co', attaques: [{ ...attaqueVide(), nom: '<i>Coup</i>', bonus: 4, degats: 5 }] })
  const vue = (partie: ReturnType<typeof nouvellePartie>, langue: 'fr' | 'en') => vueCombat({ partie, actif: partie.heros[0].id, choisie: null, effort: [], emplacement: undefined, scene: null, message: '', examine: partie.monstres[0].id, rapide: false, auto: [], langue, campagne: false })
  it('l’examen d’un monstre échappe nom, description et attaques, et n’offre pas le lien SRD', () => {
    enregistrerMonstresMaison([piege()])
    const partie = nouvellePartie([nouvelleFiche('guerrier')], ['maison-1'], 1)
    for (const langue of ['fr', 'en'] as const) {
      const html = vue(partie, langue)
      for (const brut of ['<u>x', '<b>gras', '<i>Coup']) expect(html).not.toContain(brut)
      expect(html).toContain('&#60;b&#62;gras')
      expect(html).toContain('&#60;i&#62;Coup')
      expect(html).not.toContain('data-a="srd-nom"')
    }
  })
  it('la troupe de la rencontre libre échappe le nom', () => {
    const r = reglages({ rencontre: 'libre', libre: ['maison-1'], monstresMaison: [piege()] })
    enregistrerMonstresMaison([piege()])
    expect(vueCombatLibre(r)).not.toContain('<u>')
  })
  it('le journal anglais garde le nom d’attaque tel quel, sans marque française', () => {
    enregistrerMonstresMaison([rat()])
    let p = nouvellePartie([nouvelleFiche('guerrier', 5), nouvelleFiche('clerc', 5)], ['maison-1', 'maison-1'], 4)
    for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p))
    const lignes = p.journal.map((e) => texteEvenement(e, p, 'en')).filter((x) => x.includes('Morsure'))
    expect(lignes.length).toBeGreaterThan(0)
    for (const x of lignes) expect(x).not.toContain(DEBUT_FR)
  })
  it('passer de souffle à mêlée garde un bonus de 0, pas une erreur', () => {
    const f = new FormData()
    for (const [k, v] of Object.entries({ nom: 'A', type: 'bete', icone: 'goblin', ca: '10', pv: '5', rang: 'avant', fp: '1', description: '', sauvegardes: '', 'a0-nom': 'Coup', 'a0-genre': 'melee', 'a0-coups': '1', 'a0-degats': '3', 'a0-type': 'arme' })) f.set(k, v)
    const d = defDeSaisie(f, 'maison-1')
    expect(d.attaques[0].bonus).toBe(0)
    expect(validerMonstre(d, [])).toEqual([])
  })
  it('le message d’erreur est hors de l’étiquette du champ', () => {
    const d = { ...rat(), nom: '' }
    const html = vueEditeurMonstre(d, validerMonstre(d, []), 'fr')
    expect(html).toMatch(/<label for="m-nom">Nom<input[^>]*><\/label><small class="erreur-champ" id="err-m-nom">/)
  })
})

// Ticket #134 : les rencontres maison, c'est-à-dire la troupe de « Rencontre libre » gardée sous un nom.
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agir, nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { MONSTRES_MAX, PROFILS, difficulte } from '../src/moteur/monstres'
import { attaqueVide, enregistrerMonstresMaison, monstreVide, type DefMonstre } from '../src/moteur/monstres-maison'
import { BORNES, compterParDifficulte, rencontresDeDifficulte, departDeRencontre, lireRencontresMaison, nouvelIdentifiant, remplacerRencontre, renommerRencontre, resumer, terrainDeRencontre, tirerRencontre, validerRencontre, type RencontreMaison } from '../src/moteur/rencontres-maison'
import { choixHasard, difficulteDuMenu, filtre, rencontresVisibles, resumeTroupe, vueCombatLibre, vueConfirmerRemplacer, vueFormulaireRencontre, vueFormulaireRenommer } from '../src/ui/accueil'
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

const connu = (id: string) => Object.hasOwn(PROFILS, id)
const rencontre = (n: number, nom = `Rencontre ${n}`, monstres = ['gobelin']): RencontreMaison => ({ id: `maison-rencontre-${n}`, nom, monstres })
const ogreMaison = (): DefMonstre => ({ ...monstreVide('maison-1'), nom: 'Ogre (copie)', attaques: [{ ...attaqueVide(), nom: 'Massue', degats: 9 }] })
/** `charger()` enregistre les monstres de la sauvegarde : on les enregistre après avoir construit les réglages. */
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), rencontre: 'libre', ...plus })

describe('validerRencontre', () => {
  it('accepte un nom et une troupe corrects', () => {
    expect(validerRencontre('Le pont des gobelins', ['ogre', 'gobelin', 'gobelin'], [])).toBeUndefined()
  })
  it('refuse un nom vide ou fait d’espaces', () => {
    expect(validerRencontre('', ['gobelin'], [])).toEqual({ champ: 'nom', cle: 'rencontreMaison.err.nom.vide' })
    expect(validerRencontre('   ', ['gobelin'], [])).toEqual({ champ: 'nom', cle: 'rencontreMaison.err.nom.vide' })
  })
  it('accepte 40 caractères, refuse 41', () => {
    expect(validerRencontre('A'.repeat(40), ['gobelin'], [])).toBeUndefined()
    expect(validerRencontre('A'.repeat(41), ['gobelin'], [])).toEqual({ champ: 'nom', cle: 'rencontreMaison.err.nom.long' })
  })
  it('refuse un nom pris, sans tenir compte des accents ni des majuscules', () => {
    const autres = [rencontre(1, 'Éléphant du Pont')]
    for (const nom of ['éléphant du pont', 'ELEPHANT DU PONT', ' elephant  du pont ']) expect(validerRencontre(nom, ['gobelin'], autres)).toEqual({ champ: 'nom', cle: 'rencontreMaison.err.nom.pris' })
    expect(validerRencontre('Éléphant du Gué', ['gobelin'], autres)).toBeUndefined()
  })
  it('refuse une troupe vide', () => {
    expect(validerRencontre('Rien', [], [])).toEqual({ champ: 'troupe', cle: 'rencontreMaison.err.troupe.vide' })
  })
  it('refuse la 21e rencontre avec une raison lisible, et accepte la 20e', () => {
    const dix_neuf = Array.from({ length: 19 }, (_, i) => rencontre(i + 1))
    expect(validerRencontre('La 20e', ['gobelin'], dix_neuf)).toBeUndefined()
    const vingt = [...dix_neuf, rencontre(20)]
    expect(validerRencontre('La 21e', ['gobelin'], vingt)).toEqual({ champ: 'troupe', cle: 'rencontreMaison.err.plein' })
  })
})

describe('nouvelIdentifiant', () => {
  it('prend le premier numéro libre', () => {
    expect(nouvelIdentifiant([])).toBe('maison-rencontre-1')
    expect(nouvelIdentifiant([rencontre(1), rencontre(3)])).toBe('maison-rencontre-2')
  })
})

describe('lireRencontresMaison', () => {
  it('une liste qui n’est pas un tableau donne une liste vide', () => {
    for (const brut of [undefined, null, 'x', 12, {}, { 0: rencontre(1) }]) expect(lireRencontresMaison(brut, connu)).toEqual([])
  })
  it('écarte les entrées abîmées et celles sans nom', () => {
    const brut = [null, 3, 'a', [], { id: 'maison-rencontre-1', monstres: ['gobelin'] }, { nom: '  ', monstres: ['gobelin'] }, { nom: 4, monstres: ['gobelin'] }, { nom: 'Bonne', monstres: 'gobelin' }, rencontre(2, 'Valide')]
    expect(lireRencontresMaison(brut, connu).map((x) => x.nom)).toEqual(['Valide'])
  })
  it('retire les noms en double, sans tenir compte des accents ni des majuscules', () => {
    const lues = lireRencontresMaison([rencontre(1, 'Pont'), rencontre(2, 'PONT'), rencontre(3, 'pont '), rencontre(4, 'Gué')], connu)
    expect(lues.map((x) => x.nom)).toEqual(['Pont', 'Gué'])
  })
  it('garde 20 rencontres au plus', () => {
    const lues = lireRencontresMaison(Array.from({ length: 30 }, (_, i) => rencontre(i + 1)), connu)
    expect(lues).toHaveLength(BORNES.total)
  })
  it('ramène la troupe à 8 monstres, dans l’ordre', () => {
    const troupe = ['gobelin', 'loup', 'ogre', 'gobelin', 'loup', 'ogre', 'gobelin', 'loup', 'ogre', 'ogre']
    expect(lireRencontresMaison([rencontre(1, 'Foule', troupe)], connu)[0].monstres).toEqual(troupe.slice(0, MONSTRES_MAX))
  })
  it('retire les identifiants inconnus ; une rencontre sans aucun monstre connu est écartée', () => {
    const lues = lireRencontresMaison([rencontre(1, 'Mêlée', ['gobelin', 'zzz', 4 as unknown as string, 'ogre']), rencontre(2, 'Fantômes', ['zzz', 'maison-9']), rencontre(3, 'Vide', [])], connu)
    expect(lues).toEqual([{ id: 'maison-rencontre-1', nom: 'Mêlée', monstres: ['gobelin', 'ogre'] }])
  })
  it('donne un identifiant neuf à une entrée sans identifiant valide ou en double', () => {
    const lues = lireRencontresMaison([{ nom: 'A', monstres: ['gobelin'] }, { id: 'maison-rencontre-1', nom: 'B', monstres: ['gobelin'] }, { id: 'maison-rencontre-1', nom: 'C', monstres: ['gobelin'] }], connu)
    expect(new Set(lues.map((x) => x.id)).size).toBe(3)
    expect(lues.every((x) => /^maison-rencontre-\d+$/.test(x.id))).toBe(true)
  })
  it('coupe un nom trop long à 40 caractères et ne touche pas à `<`, `&` ni aux guillemets', () => {
    expect(lireRencontresMaison([rencontre(1, 'B'.repeat(60))], connu)[0].nom).toHaveLength(40)
    expect(lireRencontresMaison([rencontre(2, '<b>"R&D"</b>')], connu)[0].nom).toBe('<b>"R&D"</b>')
  })
})

describe('resumer', () => {
  it('compte par identifiant, dans l’ordre de première apparition', () => {
    expect(resumer(['gobelin', 'ogre', 'gobelin', 'loup', 'ogre', 'gobelin'])).toEqual([{ id: 'gobelin', n: 3 }, { id: 'ogre', n: 2 }, { id: 'loup', n: 1 }])
    expect(resumer([])).toEqual([])
  })
  it('« 1 × Ogre, 2 × Gobelin » dans la langue choisie', () => {
    expect(resumeTroupe(['ogre', 'gobelin', 'gobelin'], 'fr')).toBe('1 × Ogre, 2 × Gobelin')
    expect(resumeTroupe(['ogre', 'gobelin', 'gobelin'], 'en')).toBe('1 × Ogre, 2 × Goblin')
  })
})

describe('la sauvegarde', () => {
  it('une ancienne sauvegarde, sans la clé, s’ouvre avec une liste vide', () => {
    contenu = JSON.stringify({ libre: ['gobelin', 'ogre'], rencontre: 'libre' })
    const r = charger()
    expect(r.rencontresMaison).toEqual([])
    expect(r.libre).toEqual(['gobelin', 'ogre'])
  })
  it('une sauvegarde sans rien donne la liste vide', () => {
    expect(charger().rencontresMaison).toEqual([])
  })
  it('aller-retour : ce qui est enregistré se relit tel quel', () => {
    const r = reglages({ rencontresMaison: [rencontre(1, 'Le pont des gobelins', ['ogre', 'gobelin', 'gobelin']), rencontre(2, 'Loups', ['loup', 'loup'])] })
    sauver(r)
    expect(charger().rencontresMaison).toEqual(r.rencontresMaison)
  })
  it('une liste abîmée dans la sauvegarde est relue avec prudence', () => {
    contenu = JSON.stringify({ rencontresMaison: 'pas une liste' })
    expect(charger().rencontresMaison).toEqual([])
    contenu = JSON.stringify({ rencontresMaison: [null, { nom: 'Ok', monstres: ['gobelin', 'inconnu'] }, { monstres: ['gobelin'] }] })
    expect(charger().rencontresMaison).toEqual([{ id: 'maison-rencontre-1', nom: 'Ok', monstres: ['gobelin'] }])
  })
  it('une rencontre qui cite un monstre maison le retrouve à la relecture', () => {
    contenu = JSON.stringify({ monstresMaison: [ogreMaison()], rencontresMaison: [rencontre(1, 'Avec copie', ['maison-1', 'gobelin'])] })
    expect(charger().rencontresMaison[0].monstres).toEqual(['maison-1', 'gobelin'])
  })
  it('un monstre maison supprimé sort de la rencontre ; une rencontre vidée disparaît', () => {
    contenu = JSON.stringify({ monstresMaison: [ogreMaison()], rencontresMaison: [rencontre(1, 'Mixte', ['maison-1', 'gobelin']), rencontre(2, 'Seul', ['maison-1'])] })
    const r = charger()
    expect(rencontresVisibles(r)).toHaveLength(2)
    enregistrerMonstresMaison([])
    expect(rencontresVisibles(r)).toEqual([{ id: 'maison-rencontre-1', nom: 'Mixte', monstres: ['gobelin'] }])
    expect(vueCombatLibre(r)).not.toContain('Seul')
  })
})

describe('à l’écran, en français et en anglais', () => {
  it('sans rencontre : la phrase claire et le bouton, sous « Créer un monstre »', () => {
    const fr = vueCombatLibre(reglages({ langue: 'fr' }))
    expect(fr).toContain('Mes rencontres')
    expect(fr).toContain('Aucune rencontre enregistrée')
    expect(fr).toMatch(/data-a="rencontre-enregistrer"[^>]*>Enregistrer cette rencontre</)
    expect(fr.indexOf('monstre-creer-libre')).toBeLessThan(fr.indexOf('Mes rencontres'))
    expect(fr).not.toContain('data-a="rencontre-charger"')
    const en = vueCombatLibre(reglages({ langue: 'en' }))
    expect(en).toContain('My encounters')
    expect(en).toContain('No saved encounter yet')
    expect(en).toMatch(/data-a="rencontre-enregistrer"[^>]*>Save this encounter</)
  })
  it('les rencontres prêtes n’ont pas le bouton ni la zone', () => {
    const v = vueCombatLibre(reglages({ rencontre: 'embuscade', rencontresMaison: [rencontre(1, 'Pont', ['ogre'])] }))
    expect(v).not.toContain('rencontre-enregistrer')
    expect(v).not.toContain('Mes rencontres')
  })
  it('le bouton est grisé quand la troupe est vide, et dit pourquoi', () => {
    const v = vueCombatLibre(reglages({ libre: [] }))
    expect(v).toMatch(/<button[^>]*data-a="rencontre-enregistrer"[^>]*disabled aria-describedby="rencontre-raison"/)
    expect(v).toContain('id="rencontre-raison"')
    expect(vueCombatLibre(reglages({ libre: ['gobelin'] }))).not.toMatch(/data-a="rencontre-enregistrer"[^>]*disabled/)
  })
  it('une ligne : le nom, le résumé et deux boutons dont l’aria-label cite le nom', () => {
    const r = [rencontre(1, 'Le pont des gobelins', ['ogre', 'gobelin', 'gobelin'])]
    const fr = vueCombatLibre(reglages({ rencontresMaison: r, langue: 'fr' }))
    expect(fr).toContain('<strong>Le pont des gobelins</strong>')
    expect(fr).toContain('1 × Ogre, 2 × Gobelin')
    expect(fr).toMatch(/data-a="rencontre-charger" data-id="maison-rencontre-1"[^>]*aria-label="Charger la rencontre Le pont des gobelins">Charger</)
    expect(fr).toMatch(/data-a="rencontre-supprimer" data-id="maison-rencontre-1"[^>]*aria-label="Supprimer la rencontre Le pont des gobelins">Supprimer</)
    const en = vueCombatLibre(reglages({ rencontresMaison: r, langue: 'en' }))
    expect(en).toContain('<strong>Le pont des gobelins</strong>')
    expect(en).toContain('1 × Ogre, 2 × Goblin')
    expect(en).toMatch(/aria-label="Load the encounter Le pont des gobelins">Load</)
    expect(en).toMatch(/aria-label="Delete the encounter Le pont des gobelins">Delete</)
  })
  it('un nom avec `<`, `&` et guillemets est montré tel quel, jamais interprété', () => {
    const nom = '<img src=x onerror=alert(1)> & "g"'
    const v = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1, nom)] }))
    expect(v).not.toContain('<img src=x')
    expect(v).toContain('&#60;img src=x onerror=alert(1)&#62; &#38; &#34;g&#34;')
    // Le nom entre dans l'aria-label sans casser l'attribut.
    expect(v).toMatch(/aria-label="Charger la rencontre &#60;img src=x onerror=alert\(1\)&#62; &#38; &#34;g&#34;">Charger</)
  })
  it('un monstre maison est nommé tel quel dans le résumé, dans les deux langues', () => {
    const def = ogreMaison()
    const r = reglages({ monstresMaison: [def], rencontresMaison: [rencontre(1, 'Copie', ['maison-1', 'maison-1'])], langue: 'fr' })
    enregistrerMonstresMaison([def])
    expect(vueCombatLibre(r)).toContain('2 × Ogre (copie)')
    expect(vueCombatLibre({ ...r, langue: 'en' })).toContain('2 × Ogre (copie)')
  })
  it('« Camp plein » à 20 rencontres : bouton grisé avec la raison', () => {
    const vingt = Array.from({ length: 20 }, (_, i) => rencontre(i + 1))
    const v = vueCombatLibre(reglages({ rencontresMaison: vingt, langue: 'fr' }))
    expect(v).toContain('Camp plein')
    expect(v).toMatch(/data-a="rencontre-enregistrer"[^>]*disabled aria-describedby="rencontre-etat"/)
    expect(vueCombatLibre(reglages({ rencontresMaison: vingt, langue: 'en' }))).toContain('Camp full')
  })
  it('la boîte : un seul champ, le nom ; l’erreur est liée au champ', () => {
    const v = vueFormulaireRencontre('', ['ogre', 'gobelin'], undefined, undefined, 'fr')
    expect(v).toContain('id="form-rencontre"')
    expect(v.match(/<input /g)).toHaveLength(1)
    expect(v).not.toContain('aria-invalid')
    // Le champ prend le style des champs de l'éditeur de monstre (44 px de haut, bordure, 360 px).
    expect(v).toContain('class="editeur-monstre"')
    expect(v).toMatch(/<div class="champs"><div class="champ-boite large"><label for="r-nom">/)
    expect(v).not.toMatch(/lang="fr"[^>]*>[^<]*<h2[^>]*>[^<]*<\/h2>\s*<p[^>]*lang=/)
    const faux = vueFormulaireRencontre('Pont', ['ogre'], undefined, { champ: 'nom', cle: 'rencontreMaison.err.nom.pris' }, 'en')
    expect(faux).toMatch(/<input id="r-nom"[^>]*value="Pont" autocomplete="off" aria-invalid="true" aria-describedby="err-r-nom"/)
    expect(faux).toContain('id="err-r-nom"')
    expect(faux).toContain('already has this name')
  })
  it('la boîte écrit le nom saisi échappé', () => {
    const v = vueFormulaireRencontre('"><script>x</script>', ['ogre'], undefined, undefined, 'fr')
    expect(v).not.toContain('<script>')
    expect(v).toContain('value="&#34;&#62;&#60;script&#62;x&#60;/script&#62;"')
  })
})

describe('les textes', () => {
  it('chaque clé existe en français et en anglais', () => {
    const cles = CLES.filter((k) => k.startsWith('rencontreMaison.'))
    expect(cles.length).toBeGreaterThan(20)
    for (const k of cles) {
      expect(dictionnaire('fr')[k], k).toBeTruthy()
      expect(dictionnaire('en')[k], k).toBeTruthy()
    }
  })
})

describe('« Jouer » (ticket #150)', () => {
  const avecTerrain = { ...rencontre(2, 'Couloir en feu', ['gobelin']), terrain: { monstres: { arriere: 'tonneaux' as const } } } as RencontreMaison
  const liste = [rencontre(1, 'Embuscade du camp', ['ogre', 'gobelin', 'gobelin']), avecTerrain, { ...rencontre(3, 'Vide', ['loup']), terrain: {} } as RencontreMaison]

  it('departDeRencontre : troupe exacte, terrain gardé (`{}` compris), sinon absent', () => {
    expect(departDeRencontre(liste, 'maison-rencontre-1')).toEqual({ monstres: ['ogre', 'gobelin', 'gobelin'] })
    expect(departDeRencontre(liste, 'maison-rencontre-1')).not.toHaveProperty('terrain')
    expect(departDeRencontre(liste, 'maison-rencontre-2')?.terrain).toEqual({ monstres: { arriere: 'tonneaux' } })
    expect(departDeRencontre(liste, 'maison-rencontre-2')?.terrain).not.toBe(avecTerrain.terrain)
    expect(departDeRencontre(liste, 'maison-rencontre-3')?.terrain).toEqual({})
  })
  it('id inconnu : rien ; huit monstres au plus ; la liste ne change pas', () => {
    expect(departDeRencontre(liste, 'maison-rencontre-9')).toBeUndefined()
    const dix = [rencontre(4, 'Foule', Array(10).fill('gobelin'))]
    expect(departDeRencontre(dix, 'maison-rencontre-4')!.monstres).toHaveLength(MONSTRES_MAX)
    expect(dix[0].monstres).toHaveLength(10)
  })
  it('la vue : bouton juste après « Charger », aria-label avec le nom, dans les deux langues', () => {
    const fr = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1, 'Pont', ['ogre'])], langue: 'fr' }))
    expect(fr).toMatch(/Charger<\/button><button[^>]*data-a="rencontre-jouer" data-id="maison-rencontre-1"[^>]*aria-label="Jouer la rencontre Pont[^"]*"[^>]*>Jouer</)
    const en = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1, 'Pont', ['ogre'])], langue: 'en' }))
    expect(en).toContain('aria-label="Play the encounter Pont')
  })
  it('grisé sans groupe prêt, avec sa raison ; actif avec un groupe', () => {
    const sans = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1)], groupe: [], langue: 'fr' }))
    expect(sans).toMatch(/data-a="rencontre-jouer"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-jouer"/)
    expect(sans).toContain('id="rencontre-raison-jouer"')
    const fiche = nouvelleFiche('guerrier', 3)
    const avec = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1)], fiches: [fiche], groupe: [fiche.id] }))
    expect(avec).not.toMatch(/data-a="rencontre-jouer"[^>]*disabled/)
    expect(avec).not.toContain('rencontre-raison-jouer')
  })
  it('le nom est échappé', () => {
    const v = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1, '<i>"Q"&', ['ogre'])] }))
    expect(v).not.toContain('<i>')
  })
  it('le code : « Combat libre » intact, groupe vide sans effet', () => {
    const main = readFileSync('src/ui/main.ts', 'utf8')
    const bloc = main.slice(main.indexOf("'rencontre-jouer'"), main.indexOf("'rencontre-copier'"))
    expect(bloc).toContain('groupePret(r).length')
    expect(bloc).toContain('demarrer(')
    expect(bloc).not.toContain('r.libre')
    expect(bloc).not.toContain('r.terrainLibre')
    expect(bloc).not.toContain('r.rencontre')
  })
})
describe('un combat avec une troupe chargée', () => {
  it('se joue jusqu’au bout, avec le même résultat pour la même graine', () => {
    const troupe = lireRencontresMaison([rencontre(1, 'Pont', ['ogre', 'gobelin', 'gobelin'])], connu)[0].monstres
    const jouer = () => {
      let p = nouvellePartie([nouvelleFiche('guerrier', 3), nouvelleFiche('clerc', 3)], troupe, 7)
      for (let i = 0; (p.phase === 'heros' || p.phase === 'reaction') && i < 3000; i++) p = agir(p, choisir(p))
      return p
    }
    expect(['victoire', 'defaite']).toContain(jouer().phase)
    expect(JSON.stringify(jouer())).toBe(JSON.stringify(jouer()))
  })
})

describe('le terrain d’une rencontre (ticket #143)', () => {
  const tonneaux = { monstres: { arriere: 'tonneaux' } }
  const feu = { danger: { monstres: { avant: 'feu' } }, dangerMobile: true as const }
  const lire = (terrain: unknown) => lireRencontresMaison([{ id: 'maison-rencontre-1', nom: 'A', monstres: ['gobelin'], terrain }], connu)[0]

  it('terrainDeRencontre : le terrain en « Je choisis », rien en « Au hasard »', () => {
    expect(terrainDeRencontre({ mode: 'choisi', terrain: tonneaux })).toEqual(tonneaux)
    expect(terrainDeRencontre({ mode: 'choisi', terrain: {} })).toEqual({})
    expect(terrainDeRencontre({ mode: 'hasard', terrain: tonneaux })).toBeUndefined()
  })
  it('lecture : sans clé, abîmé, piège retiré, `{}` gardé', () => {
    expect(lire(undefined)).not.toHaveProperty('terrain')
    for (const faux of [null, 'x', 3, [], true]) expect(lire(faux)).not.toHaveProperty('terrain')
    expect(lire({})?.terrain).toEqual({})
    expect(lire({ ...tonneaux, piege: 'avant', piegeMonstres: 'arriere', inconnu: 1 })?.terrain).toEqual(tonneaux)
    expect(lire({ dangerMobile: true })?.terrain).toEqual({})
    expect(lire(feu)?.terrain).toEqual(feu)
  })
  it('boîte et ligne : la phrase du terrain en français et en anglais', () => {
    expect(vueFormulaireRencontre('', ['ogre'], tonneaux, undefined, 'fr')).toContain('Terrain : ')
    expect(vueFormulaireRencontre('', ['ogre'], tonneaux, undefined, 'fr')).not.toContain('n’est pas gardé')
    expect(vueFormulaireRencontre('', ['ogre'], undefined, undefined, 'fr')).toContain('tiré au hasard à chaque combat')
    expect(vueFormulaireRencontre('', ['ogre'], {}, undefined, 'en')).toContain('Terrain: everyone is in the open.')
    expect(vueFormulaireRencontre('', ['ogre'], {}, undefined, 'en')).not.toContain('Terrain: Terrain')
    expect(vueFormulaireRencontre('', ['ogre'], {}, undefined, 'fr')).not.toContain('Terrain : Terrain')
    expect(vueCombatLibre(reglages({ rencontresMaison: [{ ...rencontre(1), terrain: {} }], langue: 'fr' }))).not.toContain('Terrain : Terrain')
    expect(vueCombatLibre(reglages({ rencontresMaison: [{ ...rencontre(1), terrain: {} }], langue: 'fr' }))).toContain('Terrain : tout le monde est à découvert.')
    expect(vueFormulaireRencontre('', ['ogre'], undefined, undefined, 'en')).toContain('drawn at random')
    const avec = { ...rencontre(1, 'Embuscade'), terrain: tonneaux }
    expect(vueCombatLibre(reglages({ rencontresMaison: [avec], langue: 'fr' }))).toContain('class="terrain-rencontre"')
    expect(vueCombatLibre(reglages({ rencontresMaison: [rencontre(1)], langue: 'fr' }))).not.toContain('class="terrain-rencontre"')
  })
  it('la sauvegarde garde le terrain, et une ancienne sauvegarde s’ouvre sans', () => {
    sauver(reglages({ rencontresMaison: [{ ...rencontre(1), terrain: feu }, rencontre(2)] }))
    const lu = charger().rencontresMaison
    expect(lu[0].terrain).toEqual(feu)
    expect(lu[1]).not.toHaveProperty('terrain')
  })
  it('le code enregistre et charge le terrain', () => {
    const main = readFileSync('src/ui/main.ts', 'utf8')
    expect(main).toContain('terrainDeRencontre(r.terrainLibre)')
    expect(main).toContain("{ mode: 'choisi', terrain: structuredClone(choisie.terrain) }")
    expect(main).toContain("{ ...r.terrainLibre, mode: 'hasard' }")
  })
})

describe('renommer et mettre à jour (ticket #145)', () => {
  const liste = [rencontre(1, 'Embuscade au camp', ['ogre']), { ...rencontre(2, 'Couloir en feu', ['gobelin']), terrain: { monstres: { arriere: 'tonneaux' } } }, rencontre(3, 'Pont')] as RencontreMaison[]
  /** Comme la commande : la rencontre elle-même ne compte pas dans l'unicité. */
  const verifier = (id: string, nom: string) => validerRencontre(nom, liste.find((x) => x.id === id)!.monstres, liste.filter((x) => x.id !== id))

  it('renommerRencontre garde l’id, la place, la troupe et le terrain', () => {
    const apres = renommerRencontre(liste, 'maison-rencontre-2', ' Couloir du feu ')
    expect(apres.map((x) => x.id)).toEqual(liste.map((x) => x.id))
    expect(apres[1]).toEqual({ ...liste[1], nom: 'Couloir du feu' })
    expect(apres[0]).toBe(liste[0])
    expect(liste[1].nom).toBe('Couloir en feu')
  })
  it('id inconnu : rien ne change', () => {
    expect(renommerRencontre(liste, 'maison-rencontre-9', 'X')).toEqual(liste)
    expect(remplacerRencontre(liste, 'maison-rencontre-9', ['ogre'], {})).toEqual(liste)
  })
  it('remplacerRencontre : terrain posé, gardé à `{}`, ou retiré', () => {
    const posé = remplacerRencontre(liste, 'maison-rencontre-1', ['ogre', 'ogre'], { monstres: { avant: 'feu' } })
    expect(posé[0]).toEqual({ id: 'maison-rencontre-1', nom: 'Embuscade au camp', monstres: ['ogre', 'ogre'], terrain: { monstres: { avant: 'feu' } } })
    expect(remplacerRencontre(liste, 'maison-rencontre-1', ['loup'], {})[0].terrain).toEqual({})
    const retiré = remplacerRencontre(liste, 'maison-rencontre-2', ['loup'], undefined)
    expect(retiré[1]).toEqual({ id: 'maison-rencontre-2', nom: 'Couloir en feu', monstres: ['loup'] })
    expect(retiré[1]).not.toHaveProperty('terrain')
    expect(retiré.map((x) => x.id)).toEqual(liste.map((x) => x.id))
  })
  it('remplacerRencontre copie la troupe et le terrain', () => {
    const troupe = ['loup']
    const terrain = { monstres: { arriere: 'tonneaux' as const } }
    const apres = remplacerRencontre(liste, 'maison-rencontre-1', troupe, terrain)
    troupe.push('ogre')
    terrain.monstres.arriere = 'tonneaux'
    expect(apres[0].monstres).toEqual(['loup'])
    expect(apres[0].terrain).not.toBe(terrain)
  })
  it('noms : gardé, casse seule, pris par une autre, 40 et 41 caractères, vide', () => {
    expect(verifier('maison-rencontre-1', 'Embuscade au camp')).toBeUndefined()
    expect(verifier('maison-rencontre-1', 'embuscade au camp')).toBeUndefined()
    expect(verifier('maison-rencontre-1', 'COULOIR EN FEU')).toEqual({ champ: 'nom', cle: 'rencontreMaison.err.nom.pris' })
    expect(verifier('maison-rencontre-1', 'A'.repeat(40))).toBeUndefined()
    expect(verifier('maison-rencontre-1', 'A'.repeat(41))).toEqual({ champ: 'nom', cle: 'rencontreMaison.err.nom.long' })
    expect(verifier('maison-rencontre-1', '  ')).toEqual({ champ: 'nom', cle: 'rencontreMaison.err.nom.vide' })
  })
  it('à 20 rencontres, renommer reste permis (jamais l’erreur « plein »)', () => {
    const vingt = Array.from({ length: 20 }, (_, i) => rencontre(i + 1))
    expect(validerRencontre('Nouveau', vingt[0].monstres, vingt.slice(1))).toBeUndefined()
    expect(renommerRencontre(vingt, 'maison-rencontre-20', 'Dernière')).toHaveLength(20)
  })
  it('la ligne a quatre boutons avec aria-label, dans les deux langues', () => {
    const fr = vueCombatLibre(reglages({ rencontresMaison: liste, langue: 'fr', libre: ['ogre'] }))
    expect(fr).toMatch(/data-a="rencontre-renommer" data-id="maison-rencontre-1" data-cle="rencontre-renommer-maison-rencontre-1" aria-label="Renommer la rencontre Embuscade au camp">Renommer</)
    expect(fr).toMatch(/data-a="rencontre-remplacer" data-id="maison-rencontre-1" data-cle="rencontre-remplacer-maison-rencontre-1" aria-label="Mettre à jour la rencontre Embuscade au camp" >Mettre à jour</)
    expect(fr.match(/data-a="rencontre-(charger|renommer|remplacer|supprimer)"/g)).toHaveLength(12)
    const en = vueCombatLibre(reglages({ rencontresMaison: liste, langue: 'en', libre: ['ogre'] }))
    expect(en).toContain('aria-label="Rename the encounter Embuscade au camp">Rename<')
    expect(en).toContain('aria-label="Update the encounter Embuscade au camp" >Update<')
  })
  it('« Mettre à jour » est grisé sans troupe, avec sa raison ; « Renommer » reste actif', () => {
    const v = vueCombatLibre(reglages({ rencontresMaison: liste, libre: [] }))
    expect(v).toMatch(/data-a="rencontre-remplacer"[^>]*disabled aria-describedby="rencontre-raison-maj"/)
    expect(v).toContain('id="rencontre-raison-maj"')
    expect(v).not.toMatch(/data-a="rencontre-renommer"[^>]*disabled/)
    expect(vueCombatLibre(reglages({ rencontresMaison: liste, libre: ['ogre'] }))).not.toMatch(/data-a="rencontre-remplacer"[^>]*disabled/)
  })
  it('la boîte « Renommer » : un champ rempli, erreur liée, nom échappé', () => {
    const v = vueFormulaireRenommer('Embuscade au camp', undefined, 'fr')
    expect(v).toContain('id="form-renommer"')
    expect(v.match(/<input /g)).toHaveLength(1)
    expect(v).toContain('value="Embuscade au camp"')
    expect(v).not.toContain('aria-invalid')
    const faux = vueFormulaireRenommer('<b>"&', { champ: 'nom', cle: 'rencontreMaison.err.nom.pris' }, 'en')
    expect(faux).toContain('value="&#60;b&#62;&#34;&#38;"')
    expect(faux).toMatch(/aria-invalid="true" aria-describedby="err-r-nom"/)
    expect(faux).toContain('id="err-r-nom"')
  })
  it('la boîte « Mettre à jour » : avant, après, terrain, langue, échappement', () => {
    const cible = { ...liste[1], nom: '<i>"Q"&' }
    const fr = vueConfirmerRemplacer(cible, ['ogre', 'ogre'], undefined, 'fr')
    expect(fr).toContain('Mettre à jour « &#60;i&#62;&#34;Q&#34;&#38; » ?')
    expect(fr).not.toContain('<i>')
    expect(fr.indexOf('Avant')).toBeLessThan(fr.indexOf('Après'))
    expect(fr).toContain('1 × Gobelin')
    expect(fr).toContain('2 × Ogre')
    expect(fr).toContain('tiré au hasard à chaque combat')
    expect(fr).toContain('data-a="rencontre-remplacer-valider" data-id="maison-rencontre-2"')
    expect(fr).toContain('data-a="fermer"')
    const en = vueConfirmerRemplacer(cible, ['ogre'], {}, 'en')
    expect(en).toContain('Before')
    expect(en).toContain('Terrain: everyone is in the open.')
  })
  it('le code : double validation et rencontre disparue sont gardés, « Combat libre » intact', () => {
    const main = readFileSync('src/ui/main.ts', 'utf8')
    const bloc = main.slice(main.indexOf("'rencontre-remplacer-valider'"), main.indexOf("'rencontre-supprimer'"))
    expect(bloc).toContain('editeurRencontre = null')
    expect(bloc).toContain('gardees.some((x) => x.id === id)')
    expect(bloc).not.toContain('r.libre')
    expect(bloc).not.toContain('r.terrainLibre')
    expect(bloc).not.toContain('r.groupe')
  })
  it('la sauvegarde garde les modifications ; une ancienne s’ouvre sans perte', () => {
    sauver(reglages({ rencontresMaison: remplacerRencontre(renommerRencontre(liste, 'maison-rencontre-1', 'Embuscade du camp'), 'maison-rencontre-2', ['ogre'], undefined) }))
    const lu = charger().rencontresMaison
    expect(lu.map((x) => x.nom)).toEqual(['Embuscade du camp', 'Couloir en feu', 'Pont'])
    expect(lu[1]).toEqual({ id: 'maison-rencontre-2', nom: 'Couloir en feu', monstres: ['ogre'] })
    contenu = JSON.stringify({ rencontresMaison: [{ id: 'maison-rencontre-1', nom: 'Vieille', monstres: ['gobelin'] }] })
    expect(charger().rencontresMaison).toEqual([{ id: 'maison-rencontre-1', nom: 'Vieille', monstres: ['gobelin'] }])
  })
})

describe('« Au hasard » (ticket #156)', () => {
  const trois = [rencontre(1, 'A'), rencontre(2, 'B'), rencontre(3, 'C')]
  it('tirerRencontre : liste vide, une seule, deux qui alternent', () => {
    expect(tirerRencontre([], null, 0.5)).toBeUndefined()
    expect(tirerRencontre([rencontre(1)], 'maison-rencontre-1', 0.7)).toBe('maison-rencontre-1')
    const deux = [rencontre(1), rencontre(2)]
    for (const a of [0, 0.3, 0.5, 0.999]) {
      expect(tirerRencontre(deux, 'maison-rencontre-1', a)).toBe('maison-rencontre-2')
      expect(tirerRencontre(deux, 'maison-rencontre-2', a)).toBe('maison-rencontre-1')
    }
  })
  it('tirerRencontre : bornes de alea, dernière inconnue, première et dernière', () => {
    expect(tirerRencontre(trois, null, 0)).toBe('maison-rencontre-1')
    expect(tirerRencontre(trois, null, 0.999)).toBe('maison-rencontre-3')
    expect(tirerRencontre(trois, 'maison-rencontre-9', 0.5)).toBe('maison-rencontre-2')
    expect(tirerRencontre(trois, 'maison-rencontre-1', 0)).toBe('maison-rencontre-2')
    expect(tirerRencontre(trois, 'maison-rencontre-3', 0.999)).toBe('maison-rencontre-2')
    expect(tirerRencontre(trois, null, 1)).toBe('maison-rencontre-3')
  })
  it('tirerRencontre : répartition égale, jamais la dernière', () => {
    const compte: Record<string, number> = {}
    for (let i = 0; i < 1000; i++) {
      const id = tirerRencontre(trois, null, i / 1000)!
      compte[id] = (compte[id] ?? 0) + 1
    }
    expect(Object.values(compte).every((n) => n >= 333 && n <= 334)).toBe(true)
    for (let i = 0; i < 1000; i++) expect(tirerRencontre(trois, 'maison-rencontre-2', i / 1000)).not.toBe('maison-rencontre-2')
  })
  it('la vue : bouton après « Enregistrer », dans les deux langues, sans nom dedans', () => {
    const fr = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1, '<i>&')], langue: 'fr' }))
    expect(fr).toMatch(/data-a="rencontre-enregistrer"[\s\S]*data-a="rencontre-hasard" data-cle="rencontre-hasard"[^>]*>Au hasard</)
    expect(fr).not.toContain('<i>')
    expect(vueCombatLibre(reglages({ rencontresMaison: [rencontre(1)], langue: 'en' }))).toMatch(/data-a="rencontre-hasard"[^>]*>Random</)
  })
  it('absent sans rencontre', () => {
    expect(vueCombatLibre(reglages({ rencontresMaison: [] }))).not.toContain('rencontre-hasard')
  })
  it('grisé sans groupe prêt, avec la raison de « Jouer » ; actif avec un groupe', () => {
    const sans = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1)], groupe: [] }))
    expect(sans).toMatch(/data-a="rencontre-hasard"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-jouer"/)
    const fiche = nouvelleFiche('guerrier', 3)
    expect(vueCombatLibre(reglages({ rencontresMaison: [rencontre(1)], fiches: [fiche], groupe: [fiche.id] }))).not.toMatch(/data-a="rencontre-hasard"[^>]*disabled/)
  })
  it('le code : mémoire hors réglages, groupe vide sans effet, « Combat libre » intact', () => {
    const main = readFileSync('src/ui/main.ts', 'utf8')
    const bloc = main.slice(main.indexOf("'rencontre-hasard'"), main.indexOf("'rencontre-copier'"))
    expect(bloc).toContain('groupePret(r).length')
    expect(bloc).toContain('tirerRencontre(')
    expect(bloc).toContain('demarrer(')
    for (const x of ['r.libre', 'r.terrainLibre', 'r.rencontresMaison', 'sauver(']) expect(bloc).not.toContain(x)
    expect(main).toContain('let derniereAuHasard: string | null = null')
    expect(readFileSync('src/ui/stockage.ts', 'utf8')).not.toContain('derniereAuHasard')
  })
})

describe('Difficulté des rencontres maison (ticket #161)', () => {
  const groupe = (niveau: number, n = 4) => {
    const fiches = Array.from({ length: n }, () => nouvelleFiche('guerrier', niveau))
    return { fiches, groupe: fiches.map((f) => f.id) }
  }
  const ogres = rencontre(1, 'Le grand ogre', ['ogre', 'ogre'])
  it('la même rencontre change d’étiquette avec le groupe, dans les deux langues', () => {
    const fort = vueCombatLibre(reglages({ rencontresMaison: [ogres], ...groupe(20) }))
    const faible = vueCombatLibre(reglages({ rencontresMaison: [ogres], ...groupe(1, 1) }))
    expect(fort).toContain('<small class="difficulte-rencontre">Difficulté pour ce groupe : faible</small>')
    expect(faible).toContain('Difficulté pour ce groupe : extrême')
    expect(vueCombatLibre(reglages({ rencontresMaison: [ogres], langue: 'en', ...groupe(20) }))).toContain('Difficulty for this party: low')
  })
  it('pas de ligne sans héros prêt ni avec un seul héros à 0 PV', () => {
    expect(vueCombatLibre(reglages({ rencontresMaison: [ogres], groupe: [] }))).not.toContain('difficulte-rencontre')
    const g = groupe(3, 1)
    g.fiches[0].pv = 0
    expect(vueCombatLibre(reglages({ rencontresMaison: [ogres], ...g }))).not.toContain('difficulte-rencontre')
  })
  it('compte chaque monstre de la troupe, doublons compris', () => {
    const huit = rencontre(1, 'Horde', new Array(8).fill('ogre'))
    const un = rencontre(2, 'Seul', ['gobelin'])
    const html = vueCombatLibre(reglages({ rencontresMaison: [huit, un], ...groupe(1, 1) }))
    expect(html).toMatch(/Horde[\s\S]*extrême[\s\S]*Seul[\s\S]*faible/)
  })
  it('le nom avec < et & reste échappé, et rien n’est modifié', () => {
    const r = reglages({ rencontresMaison: [rencontre(1, 'A<b>&B')], ...groupe(3) })
    const avant = JSON.stringify(r)
    const html = vueCombatLibre(r)
    expect(html).not.toContain('<b>')
    expect(JSON.stringify(r)).toBe(avant)
  })
  it('clés présentes dans les deux langues', () => {
    expect(CLES).toContain('rencontreMaison.difficulte')
  })
})

describe('Difficulté du tirage « Au hasard » (ticket #166)', () => {
  const groupe = (niveau: number, n = 4) => {
    const fiches = Array.from({ length: n }, () => nouvelleFiche('guerrier', niveau))
    return { fiches, groupe: fiches.map((f) => f.id) }
  }
  const faible = rencontre(1, 'Petit', ['gobelin'])
  const extreme = rencontre(2, 'Horde', new Array(8).fill('ogre'))
  const liste = [faible, extreme, rencontre(3, 'Autre petit', ['gobelin'])]
  const niv1 = [1]
  afterEach(() => { choixHasard.difficulte = 'toutes' })

  it('rencontresDeDifficulte : « toutes » rend le même objet, chaque niveau garde l’ordre', () => {
    expect(rencontresDeDifficulte(liste, niv1, 'toutes')).toBe(liste)
    expect(rencontresDeDifficulte(liste, niv1, 'faible').map((x) => x.id)).toEqual([faible.id, liste[2].id])
    expect(rencontresDeDifficulte(liste, niv1, 'extrême').map((x) => x.id)).toEqual([extreme.id])
    expect(rencontresDeDifficulte(liste, niv1, 'élevée')).toEqual([])
  })
  it('niveaux vides : liste entière pour « toutes », rien pour un niveau', () => {
    expect(rencontresDeDifficulte(liste, [], 'toutes')).toBe(liste)
    expect(rencontresDeDifficulte(liste, [], 'faible')).toEqual([])
  })
  it('compterParDifficulte : la somme fait le total', () => {
    const n = compterParDifficulte(liste, niv1)
    expect(n.faible + n.modérée + n.élevée + n.extrême).toBe(liste.length)
    expect(n.faible).toBe(2)
  })
  it('accord avec l’étiquette de la ligne', () => {
    for (const niveau of [1, 5, 20]) {
      for (const x of liste) {
        const d = difficulte([niveau], x.monstres)
        expect(rencontresDeDifficulte(liste, [niveau], d)).toContain(x)
        expect(vueCombatLibre(reglages({ rencontresMaison: [x], ...groupe(niveau, 1) }))).toContain(`Difficulté pour ce groupe : ${d}`)
      }
    }
  })
  it('tirerRencontre sur la liste filtrée : une seule peut revenir, la dernière hors niveau est ignorée', () => {
    const un = rencontresDeDifficulte(liste, niv1, 'extrême')
    expect(tirerRencontre(un, extreme.id, 0.4)).toBe(extreme.id)
    const deux = rencontresDeDifficulte(liste, niv1, 'faible')
    expect(tirerRencontre(deux, faible.id, 0.1)).toBe(liste[2].id)
    expect(tirerRencontre(deux, extreme.id, 0)).toBe(faible.id)
  })
  it('la vue : menu, nombres, option choisie, deux langues', () => {
    const r = reglages({ rencontresMaison: liste, ...groupe(1, 1) })
    const fr = vueCombatLibre(r)
    expect(fr).toContain('Difficulté du tirage')
    expect(fr).toContain('Toutes les difficultés (3)')
    expect(fr).toContain('faible (2)')
    expect(fr).toContain('extrême (1)')
    expect(fr).toContain('élevée (0)')
    expect(fr).toMatch(/<option value="toutes" selected>/)
    choixHasard.difficulte = 'extrême'
    expect(vueCombatLibre(r)).toMatch(/<option value="extrême" selected>/)
    choixHasard.difficulte = 'toutes'
    const en = vueCombatLibre({ ...r, langue: 'en' })
    expect(en).toContain('Difficulty of the draw')
    expect(en).toContain('All difficulties (3)')
    expect(en).toContain('low (2)')
  })
  it('absent sans groupe, sans rencontre ; les nombres suivent le groupe', () => {
    expect(vueCombatLibre(reglages({ rencontresMaison: liste, groupe: [] }))).not.toContain('data-hasard')
    expect(vueCombatLibre(reglages({ rencontresMaison: [], ...groupe(3) }))).not.toContain('data-hasard')
    expect(vueCombatLibre(reglages({ rencontresMaison: liste, ...groupe(1, 1) }))).toContain('extrême (1)')
    expect(vueCombatLibre(reglages({ rencontresMaison: liste, ...groupe(20) }))).toContain('extrême (0)')
  })
  it('niveau vide : bouton grisé et phrase liée', () => {
    choixHasard.difficulte = 'élevée'
    const html = vueCombatLibre(reglages({ rencontresMaison: liste, ...groupe(1, 1) }))
    expect(html).toMatch(/data-a="rencontre-hasard"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-raison-hasard"/)
    expect(html).toContain('id="rencontre-raison-hasard">Aucune de vos rencontres n’est de difficulté « élevée » pour ce groupe.')
    choixHasard.difficulte = 'faible'
    expect(vueCombatLibre(reglages({ rencontresMaison: liste, ...groupe(1, 1) }))).not.toContain('rencontre-raison-hasard')
  })
  it('le nom avec < et & reste échappé ; réglages inchangés', () => {
    const r = reglages({ rencontresMaison: [rencontre(1, 'A<b>&B')], ...groupe(3) })
    const avant = JSON.stringify(r)
    expect(vueCombatLibre(r)).not.toContain('<b>')
    expect(JSON.stringify(r)).toBe(avant)
    expect(avant).not.toContain('choixHasard')
    expect(avant).not.toContain('difficulteHasard')
  })
  it('difficulteDuMenu : valeur inconnue → toutes', () => {
    expect(difficulteDuMenu('x')).toBe('toutes')
    expect(difficulteDuMenu('modérée')).toBe('modérée')
  })
  it('clés et garde-fous de main.ts', () => {
    for (const c of ['difficulte', 'toutes', 'option', 'aucune']) expect(CLES).toContain(`rencontreMaison.hasard.${c}`)
    const main = readFileSync('src/ui/main.ts', 'utf8')
    const bloc = main.slice(main.indexOf("'rencontre-hasard'"), main.indexOf("'rencontre-copier'"))
    expect(bloc).toContain('tirerRencontre(rencontresDeDifficulte(liste, niveaux, choixHasard.difficulte)')
    expect(bloc).toContain('departDeRencontre(liste')
    expect(readFileSync('src/ui/stockage.ts', 'utf8')).not.toContain('choixHasard')
  })
})

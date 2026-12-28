import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { groupePret, monstresChoisis, vueFiche } from '../src/ui/accueil'
import { vueAccueil } from './tous-ecrans'
import { vueCombat, vueFinManche } from '../src/ui/combat'
import { charger, sauver } from '../src/ui/stockage'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})

describe('fin de manche', () => {
  const partie = () => nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc'), nouvelleFiche('magicien')], ['ogre'], 1)
  it('demande confirmation tant qu’une action reste, en nommant les héros', () => {
    const p = partie()
    expect(vueFinManche(p)).toContain('Brunehaut, Anselme et Mélusine n’ont pas utilisé leur action')
    p.heros[0].action = p.heros[1].action = false
    expect(vueFinManche(p)).toContain('Mélusine n’a pas utilisé son action')
  })
  it('ne demande rien pour une action bonus, un déplacement ou un héros à terre', () => {
    const p = partie()
    p.heros[0].action = p.heros[1].action = false
    p.heros[2].pv = 0
    expect(p.heros[0]).toMatchObject({ bonus: true, mouvement: true, reaction: true })
    expect(vueFinManche(p)).toBeNull()
  })
})

describe('sauvegarde', () => {
  it.each(['pas du json', 'null', '{"partie":{"heros":[],"monstres":[]}}', '{"fiches":3,"groupe":["x"],"libre":["toString","dragon"],"difficulte":"facile"}'])('revient aux valeurs par défaut : %s', (texte) => {
    contenu = texte
    const r = charger()
    expect(r).toMatchObject({ partie: null, groupe: ['guerrier', 'clerc', 'magicien'], difficulte: 'modérée', libre: ['gobelin', 'gobelin', 'loup'] })
    expect(vueAccueil(r)).toContain('Lancer le combat')
  })
  it('relit ce qui a été écrit', () => {
    const r = charger()
    r.partie = nouvellePartie(groupePret(r), monstresChoisis(r), 5)
    r.fiches[0].nom = 'Odile'
    // Un joueur qui a un combat ou des fiches modifiées n'a plus la proposition du tutoriel.
    r.tutoriel.propose = false
    sauver(r)
    expect(charger()).toEqual(r)
  })
  it('garde deux personnages de la même classe, chacun avec ses réglages', () => {
    const r = charger()
    const [a, b] = ['p-1', 'p-2'].map((id) => ({ ...nouvelleFiche('clerc'), id }))
    Object.assign(r, { fiches: [a, b], groupe: ['p-1', 'p-2'], auto: ['p-2'], multi: { nom: 'Zoé', heros: ['p-2'] } })
    r.partie = nouvellePartie(groupePret(r), monstresChoisis(r), 5)
    r.tutoriel.propose = false
    sauver(r)
    expect(charger()).toEqual(r)
    expect(charger().partie!.heros.map((h) => h.id)).toEqual(['p-1', 'p-2'])
  })
  it('reprend un combat enregistré avant l’import de feuilles', () => {
    const r = charger()
    r.partie = nouvellePartie(groupePret(r), monstresChoisis(r), 5)
    r.depart = { fiches: r.fiches, monstres: monstresChoisis(r) }
    r.tutoriel.propose = false
    const ancien = JSON.parse(JSON.stringify(r))
    for (const x of [...ancien.fiches, ...ancien.partie.heros, ...ancien.depart.fiches]) delete x.attaque
    for (const x of ancien.partie.heros) { delete x.concentrationNiveau; delete x.inflexible }
    for (const x of ancien.partie.monstres) { delete x.volontes; delete x.brule }
    contenu = JSON.stringify(ancien)
    expect(charger()).toEqual(r)
  })
  it('fonctionne quand le stockage est interdit', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('interdit') }, setItem: () => { throw new Error('interdit') } })
    expect(() => sauver(charger())).not.toThrow()
  })
})

describe('affichage', () => {
  it('échappe les noms saisis', () => {
    const fiche = { ...nouvelleFiche('clerc'), nom: '<img src=x>' }
    const partie = nouvellePartie([fiche], ['loup'], 1)
    const vue = vueCombat({ partie, actif: 'clerc', choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] })
    for (const html of [vue, vueFiche(fiche)]) expect(html).not.toContain('<img')
  })
  it('montre ce qui a été lu, ce qui manque et ce qui est laissé, sans exécuter le texte de la feuille', () => {
    const html = vueFiche(nouvelleFiche('clerc'), { nouvelle: true, lecture: { fichier: '<b>.pdf', manquants: ['ca'], adaptations: ['Niveau ramené'], controles: [{ nom: 'Objets', connus: ['Mace'], absents: ['<u>'] }], douteux: ['PV <s>'], ignores: ['Armes : <i>'] } })
    for (const texte of ['&#60;b&#62;.pdf', 'Niveau ramené', 'Armes : &#60;i&#62;', 'Ajouter le personnage']) expect(html).toContain(texte)
    expect(html.match(/Non trouvé, à vérifier/g)).toHaveLength(1)
  })
  it('laisse le jeu ramener lui-même les saisies dans les bornes', () => {
    expect(vueFiche(nouvelleFiche('magicien'))).toContain('novalidate')
    expect(vueFiche(nouvelleFiche('magicien'))).toContain('name="e2"')
    expect(vueFiche(nouvelleFiche('guerrier'))).not.toContain('name="e1"')
    expect(vueFiche(nouvelleFiche('clerc', 20)).match(/name="e\d"/g)).toHaveLength(9)
  })
  it('laisse choisir le niveau d’un sort qui y gagne, et le compte dans les dégâts annoncés', () => {
    const p = nouvellePartie([nouvelleFiche('magicien', 5)], ['troll'], 1)
    p.heros[0].main = [{ uid: 'a', carte: 'projectile' }, { uid: 'b', carte: 'bouclier' }]
    const vue = (choisie: string | null, emplacement?: number) => vueCombat({ partie: p, actif: 'magicien', choisie, effort: [], emplacement, scene: null, message: '', examine: null, rapide: false, auto: [] })
    expect(vue('a').match(/data-a="niveau-sort"/g)).toHaveLength(3)
    expect(vue('a')).toContain('10 PV')
    expect(vue('a', 3)).toContain('17 PV')
    expect(vue(null)).not.toContain('niveau-sort')
  })
  it.each(['endormi', 'effraye', 'fascine', 'paralyse'] as const)('annonce qu’un monstre %s n’agira pas', (etat) => {
    const p = nouvellePartie([nouvelleFiche('clerc', 9)], ['ogre'], 1)
    p.monstres[0].etats[etat] = { jusqua: null }
    expect(vueCombat({ partie: p, actif: 'clerc', choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [] })).toContain('n’agira pas')
  })
  it('décrit les pouvoirs d’un monstre légendaire', () => {
    const p = nouvellePartie([nouvelleFiche('clerc', 17)], ['liche', 'golem-fer'], 1)
    const examen = (id: string) => vueCombat({ partie: p, actif: 'clerc', choisie: null, effort: [], scene: null, message: '', examine: id, rapide: false, auto: [] })
    for (const texte of ['Coups légendaires', 'évite encore', 'Résiste (moitié)']) expect(examen('m0')).toContain(texte)
    expect(examen('m1')).toContain('Avantage aux sauvegardes contre les sorts')
  })
})

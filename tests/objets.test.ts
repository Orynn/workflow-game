import { describe, expect, it } from 'vitest'
import { ARMES, ARMURES, caArmure, decrireBase, lamePossible, LAMES } from '../src/moteur/armes'
import { BASES, baseDe, CARTES, paquetDe } from '../src/moteur/cartes'
import { agir, apercu, bonusAttaque, carteDe, ddSorts, nouvellePartie, reporter } from '../src/moteur/combat'
import { CLASSES, NIVEAU_MAX, normaliser, nouvelleFiche, suivreConseils } from '../src/moteur/fiches'
import { choisir } from '../src/moteur/ia'
import { decrireLame, decrireObjet, HARMONIES_MAX, harmonies, OBJETS } from '../src/moteur/objets'
import type { Classe, Fiche, Partie } from '../src/moteur/types'
import { equipementLu } from '../src/import/equipement'
import { SRD } from '../src/import/srd'

function partie(f: Partial<Fiche> & { classe: Classe }, niveau = 5, main: string[] = [], monstres = ['ogre', 'ogre']): Partie {
  const p = nouvellePartie([{ ...nouvelleFiche(f.classe, niveau), ...f }, { ...nouvelleFiche('guerrier', niveau), id: 'ami' }], monstres, 1)
  p.heros[0].main = main.map((carte, i) => ({ uid: `t${i}`, carte }))
  p.heros[1].main = []
  p.heros[0].rang = 'avant'
  p.heros.forEach((h) => { h.pv = h.pvMax = 400 })
  p.monstres.forEach((m) => { m.pv = m.pvMax = 900; m.intention = null })
  return p
}
const jouer = (p: Partie, uid = 't0', cible?: string): Partie => agir(p, { type: 'carte', heros: p.heros[0].id, uid, cible })
const base = (p: Partie, cible = 'm0'): Partie => agir(p, { type: 'base', heros: p.heros[0].id, cible })
const forcer = (p: Partie, heros: number[], monstres: number[] = Array(20).fill(1)) => { p.destin = { heros: [...heros].reverse(), monstres: [...monstres].reverse() }; return p }
const perdu = (p: Partie, i = 0) => p.monstres[i].pvMax - p.monstres[i].pv
/** PV perdus par le premier monstre, au niveau 4, après une attaque de base qui touche. */
const coup = (f: Partial<Fiche> & { classe: Classe }, tirage = 15, monstre = 'ogre') => perdu(base(forcer(partie(f, 4, [], [monstre, monstre]), [tirage])))

describe('objets du SRD', () => {
  it('chaque objet magique du SRD a une place dans le jeu, et rien d’autre ne s’y ajoute', () => {
    const cle = (s: string) => s.toLowerCase().replace(/’/g, '\'')
    const nous = new Set([...Object.values(OBJETS).flatMap((o) => o.srd), ...Object.values(LAMES).map((l) => l.srd)].map(cle))
    expect(SRD.objetsMagiques.filter((n) => !nous.has(cle(n)))).toEqual([])
    const srd = new Set([...SRD.objets, ...SRD.objetsMagiques, ...SRD.armes].map(cle))
    expect([...nous].filter((n) => !srd.has(n) && !n.startsWith('spell scroll'))).toEqual([])
  })
  it('a les 38 armes et les 12 armures', () => {
    expect(Object.keys(ARMES)).toHaveLength(38)
    expect(Object.keys(ARMURES)).toHaveLength(12)
    for (const x of [...Object.values(ARMES), ...Object.values(ARMURES)]) expect(SRD.armes).toContain(x.srd)
  })
  it('chaque objet dit ce qu’il fait : une carte, un effet, ou pourquoi il n’en a pas', () => {
    for (const id of Object.keys(OBJETS)) expect(decrireObjet(id), id).toMatch(/^\S.{8,}\.$/)
    for (const [id, l] of Object.entries(LAMES)) {
      expect(decrireLame(id, CARTES), id).toMatch(/^\S.{8,}\.$/)
      for (const c of l.cartes ?? []) expect(CARTES[c], c).toBeDefined()
      for (const a of l.armes ?? []) expect(ARMES[a], a).toBeDefined()
    }
  })
  it('tient le compte annoncé dans la documentation', () => {
    const magiques = new Set(SRD.objetsMagiques.map((s) => s.toLowerCase()))
    const tous = [...Object.values(OBJETS).filter((o) => o.genre !== 'parchemin'), ...Object.values(LAMES).map((l) => ({ ...l, srd: [l.srd], genre: 'lame', laisse: undefined }))]
      .flatMap((o) => o.srd.filter((s) => magiques.has(s.toLowerCase())).map(() => (o.genre === 'sans' ? 'sans' : o.laisse ? 'laisse' : o.simplifie ? 'simplifie' : 'jouable')))
    const compte = (x: string) => tous.filter((t) => t === x).length
    expect({ jouable: compte('jouable'), simplifie: compte('simplifie'), sans: compte('sans'), laisse: compte('laisse') }).toEqual({ jouable: 211, simplifie: 65, sans: 68, laisse: 17 })
    expect(SRD.objetsMagiques).toHaveLength(211 + 65 + 68 + 17 + 10)
  })
  it('un parchemin existe pour chaque sort de combat', () => {
    const p = Object.values(OBJETS).filter((o) => o.genre === 'parchemin')
    expect(p.length).toBeGreaterThan(190)
    expect(CARTES['x-parchemin-boule-feu']).toMatchObject({ emplacement: 0, dd: 15, inne: 'Fireball' })
  })
})

describe('fiche', () => {
  const garde = (x: object) => normaliser({ ...nouvelleFiche('guerrier'), ...x } as Fiche)
  it('écarte ce qui n’existe pas et une magie que l’arme ne peut pas porter', () => {
    const f = garde({ arme: 'toString', lame: 'x', armure: 'constructor', objets: ['potion-of-healing', '__proto__', 3] })
    expect([f.arme, f.lame, f.armure, f.objets]).toEqual([undefined, undefined, undefined, ['potion-of-healing']])
    expect(garde({ arme: 'maillet', lame: 'vorpale' }).lame).toBeUndefined()
    expect(garde({ arme: 'espadon', lame: 'vorpale' }).lame).toBe('vorpale')
    expect(lamePossible('serment')).toBe(false)
  })
  it(`n’harmonise que ${HARMONIES_MAX} objets, arme comprise`, () => {
    const f = garde({ arme: 'espadon', lame: 'langue-feu', objets: ['ring-of-protection', 'cloak-of-protection', 'boots-of-speed', 'potion-of-healing', 'potion-of-healing', 'ring-of-protection'] })
    expect(f.objets).toEqual(['ring-of-protection', 'cloak-of-protection', 'potion-of-healing', 'potion-of-healing'])
    expect(harmonies(f)).toBe(3)
  })
  it('calcule la CA d’une armure', () => {
    expect([caArmure('cuir', 4, false), caArmure('demi-plate', 4, false), caArmure('harnois', 4, true)]).toEqual([15, 17, 20])
  })
})

describe('armes', () => {
  it('sans arme choisie, rien ne change', () => {
    for (const c of CLASSES) expect(baseDe({ classe: c })).toBe(BASES[c])
  })
  it('l’arme remplace l’attaque de base des combattants et ajoute des cartes aux lanceurs', () => {
    expect(baseDe({ classe: 'guerrier', arme: 'espadon' })).toMatchObject({ nom: 'Espadon', attaque: { des: 7 } })
    expect(baseDe({ classe: 'magicien', arme: 'dague' }).nom).not.toBe('Dague')
    expect(paquetDe({ classe: 'magicien', niveau: 1, arme: 'dague' }).filter((c) => c.id === 'a-dague')).toHaveLength(1)
    expect(paquetDe({ classe: 'roublard', niveau: 1, arme: 'dague' }).map((c) => c.id)).toContain('v-dague')
    expect(decrireBase({ classe: 'guerrier', arme: 'espadon' })).toContain('attaque de base')
  })
  it('une arme polyvalente se tient à deux mains sans bouclier', () => {
    expect(baseDe({ classe: 'guerrier', arme: 'epee-longue' }).attaque!.des).toBe(5.5)
    expect(baseDe({ classe: 'guerrier', arme: 'epee-longue', bouclier: true }).attaque!.des).toBe(4.5)
  })
  it('bottes : seulement pour les classes qui les maîtrisent', () => {
    const p = base(forcer(partie({ classe: 'guerrier', arme: 'maillet' }), [15]))
    expect(p.monstres[0].etats.aTerre).toBeDefined()
    expect(base(forcer(partie({ classe: 'guerrier', arme: 'masse' }), [15])).monstres[0].etats.gene).toBeDefined()
    expect(base(forcer(partie({ classe: 'moine', arme: 'masse' }), [15])).monstres[0].etats.gene).toBeUndefined()
  })
  it('une arme magique ajoute son bonus et ses dés', () => {
    const f = { classe: 'guerrier', arme: 'espadon' } as const
    expect(coup({ ...f, lame: 'arme-2' }) - coup(f)).toBe(2)
    expect(coup({ ...f, lame: 'langue-feu' }) - coup(f)).toBe(7)
    expect(coup({ ...f, lame: 'tue-geant' }) - coup(f)).toBe(1 + 7)
    expect(coup({ ...f, lame: 'tue-geant' }, 15, 'squelette') - coup(f, 15, 'squelette')).toBe(1)
  })
  it('l’aperçu annonce ce que la touche fait vraiment', () => {
    for (const lame of Object.keys(LAMES)) {
      const arme = LAMES[lame].armes?.[0] ?? 'epee-longue'
      const p = forcer(partie({ classe: 'guerrier', arme, lame }, 4), [15])
      const h = p.heros[0]
      expect(perdu(base(p)), lame).toBe(apercu(p, h, baseDe(h), p.monstres[0]).degats)
    }
  })
  it('l’épée vorpale décapite sur un 20, sauf un être légendaire', () => {
    const f = { classe: 'guerrier', arme: 'espadon', lame: 'vorpale' } as const
    expect(coup(f, 20)).toBe(900)
    expect(coup(f, 20, 'dragon-rouge-adulte')).toBeLessThan(200)
  })
})

describe('objets en combat', () => {
  it('une potion se boit en action bonus, et la fiche la perd après le combat', () => {
    const fiche = { ...nouvelleFiche('guerrier', 5), objets: ['potion-of-healing', 'potion-of-healing'] }
    const p = partie(fiche, 5, ['x-potion-of-healing'])
    p.heros[0].pv = 100
    const q = jouer(p, 't0', p.heros[0].id)
    expect(q.heros[0].pv).toBeGreaterThan(105)
    expect([q.heros[0].action, q.heros[0].bonus]).toEqual([true, false])
    expect(reporter(q, [fiche])[0].objets).toEqual(['potion-of-healing'])
    expect(paquetDe(fiche).find((c) => c.id === 'x-potion-of-healing')!.copies).toBe(2)
  })
  it('une potion de résistance divise les dégâts de son énergie', () => {
    const p = jouer(partie({ classe: 'guerrier' }, 5, ['x-potion-of-fire-resistance']))
    expect(p.heros[0].resistances).toContain('feu')
  })
  it('une potion de force monte la Force, sans la baisser', () => {
    expect(jouer(partie({ classe: 'guerrier' }, 5, ['x-potion-of-fire-giant-strength'])).heros[0].mods.for).toBe(7)
    const fort = partie({ classe: 'guerrier' }, 5, ['x-potion-of-hill-giant-strength'])
    fort.heros[0].mods.for = 6
    expect(jouer(fort).heros[0].mods.for).toBe(6)
  })
  it('un poison attend la prochaine touche d’arme', () => {
    const f = { classe: 'guerrier', arme: 'espadon' } as const
    const p = jouer(partie(f, 4, ['x-serpent-venom']))
    expect(p.heros[0].etats.enduit).toBeDefined()
    const q = base(forcer(p, [15], [1]))
    expect(perdu(q)).toBe(coup(f) + 10)
    expect(q.heros[0].etats.enduit).toBeUndefined()
  })
  it('un objet impose son DD, puis le héros retrouve le sien', () => {
    const p = partie({ classe: 'guerrier' }, 5, ['x-wand-of-fireballs'])
    const avant = ddSorts(p.heros[0])
    const q = jouer(p, 't0', 'm0')
    expect(q.journal.find((e) => e.genre === 'sauvegarde')!.destin!.contre).toBe(15)
    expect(ddSorts(q.heros[0])).toBe(avant)
    expect(q.heros[0]).not.toHaveProperty('fixe')
  })
  it('les bonus permanents comptent', () => {
    const nu = partie({ classe: 'magicien' }).heros[0]
    const h = partie({ classe: 'magicien', objets: ['n2-wand-of-the-war-mage'] }).heros[0]
    expect(bonusAttaque(h, 'sort') - bonusAttaque(nu, 'sort')).toBe(2)
    expect(partie({ classe: 'magicien', objets: ['gauntlets-of-ogre-power'] }).heros[0].mods.for).toBe(4)
  })
})

describe('corrections de la relecture', () => {
  it('l’antidote se boit, et libère de l’empoisonnement', () => {
    const p = partie({ classe: 'guerrier' }, 5, ['x-antitoxin'])
    p.heros[0].etats.empoisonne = { jusqua: null }
    const q = jouer(p)
    expect([q.heros[0].etats.empoisonne, !!q.heros[0].etats.antidote]).toEqual([undefined, true])
  })
  it('la cible de l’Arc du serment subit plus, comme l’aperçu le dit', () => {
    const f = { classe: 'rodeur', arme: 'arc-long', lame: 'serment' } as const
    const p = jouer(partie(f, 4, ['x-serment']), 't0', 'm0')
    const prevu = apercu(p, p.heros[0], baseDe(p.heros[0]), p.monstres[0]).degats
    expect(prevu).toBe(apercu(partie(f, 4), partie(f, 4).heros[0], baseDe(f), partie(f, 4).monstres[0]).degats + 10)
    expect(perdu(base(forcer(p, [10, 15])))).toBe(prevu)
  })
  it('la Mante de résistance aux sorts donne l’avantage contre un sort', () => {
    const p = partie({ classe: 'guerrier', objets: ['mantle-of-spell-resistance'] }, 17, [], ['liche'])
    const i = 1
    p.monstres[0].intention = { attaque: i, cible: p.heros[0].id }
    const e = agir(p, { type: 'fin' }).journal.find((x) => x.genre === 'sauvegarde' && x.cible === p.heros[0].id)
    expect(e!.destin!.tirees).toHaveLength(2)
  })
  it('un parchemin qui se maintient sert une fois, et part avec la concentration', () => {
    const id = Object.keys(CARTES).find((x) => x.startsWith('x-parchemin-') && CARTES[x].srd === undefined && CARTES[x].inne === 'Sunbeam')!
    const fiche = { ...nouvelleFiche('magicien', 11), objets: [CARTES[id].objet!] }
    let p = jouer(partie(fiche, 11, [id, 's-haste']), 't0', 'm0')
    expect(p.heros[0].consommes).toHaveLength(1)
    p.heros[0].action = true
    p = jouer(p, 't0', 'm0')
    expect(p.heros[0].consommes).toHaveLength(1)
    p.heros[0].action = true
    p = jouer(p, 't1', p.heros[0].id)
    expect(p.heros[0].main.map((c) => c.uid)).not.toContain('t0')
    expect(reporter(p, [fiche])[0].objets).toEqual([])
  })
  it('un poison paralysant use une Volonté légendaire', () => {
    const p = partie({ classe: 'guerrier', arme: 'espadon' }, 5, ['x-essence-of-ether'], ['dragon-rouge-adulte'])
    const v = p.monstres[0].volontes
    const q = base(forcer(jouer(p), [19, 19]))
    expect([q.monstres[0].etats.endormi, q.monstres[0].volontes]).toEqual([undefined, v - 1])
  })
  it('un parchemin hors de la liste de la classe ne donne pas de carte', () => {
    const objets = ['parchemin-boule-feu']
    expect(paquetDe({ classe: 'guerrier', niveau: 5, objets }).map((c) => c.id)).not.toContain('x-parchemin-boule-feu')
    expect(paquetDe({ classe: 'magicien', niveau: 5, objets }).map((c) => c.id)).toContain('x-parchemin-boule-feu')
  })
  it('une seule armure, un seul bouclier et une seule sorte de munitions', () => {
    expect(normaliser({ ...nouvelleFiche('guerrier'), objets: ['n1-armor', 'n3-armor', 'dwarven-plate', 'n1-shield', 'n2-shield', 'n1-ammunition', 'n3-ammunition', 'ammunition-of-slaying'] }).objets).toEqual(['n1-armor', 'n1-shield', 'n1-ammunition', 'ammunition-of-slaying'])
  })
  it('une seule créature appelée à la fois', () => {
    let p = jouer(partie({ classe: 'guerrier' }, 5, ['x-bag-of-tricks-gray', 'x-horn-of-valhalla-silver']), 't0', 'm0')
    p.heros[0].action = true
    p = jouer(p, 't1', 'm0')
    expect(p.heros[0].presences.map((x) => x.carte)).toEqual(['x-horn-of-valhalla-silver'])
  })
  it('un objet de CA n’empêche pas la fiche de suivre le niveau', () => {
    const f = { ...nouvelleFiche('guerrier', 3), objets: ['ring-of-protection'] }
    f.ca++
    const attendu = nouvelleFiche('guerrier', 8)
    expect(suivreConseils(f, { ...f, niveau: 8 })).toMatchObject({ mods: attendu.mods, ca: attendu.ca + 1 })
  })
  it('un bonus de sort ne s’ajoute pas à une fiole d’acide', () => {
    const h = partie({ classe: 'magicien' }, 10).heros[0]
    expect(carteDe(h, CARTES['x-acid']).sauvegarde!.des).toBe(CARTES['x-acid'].sauvegarde!.des)
  })
  it('un bouclier animé laisse les deux mains à l’arme', () => {
    const f = { classe: 'guerrier', arme: 'epee-longue', bouclier: true } as const
    expect([baseDe(f), baseDe({ ...f, objets: ['animated-shield'] })].map((c) => c.attaque!.des)).toEqual([4.5, 5.5])
  })
})

describe('parties entières', () => {
  it('chaque objet du jeu passe dans un combat sans l’arrêter', () => {
    const ids = Object.keys(OBJETS).filter((id) => OBJETS[id].genre !== 'sans' && OBJETS[id].genre !== 'parchemin')
    const groupes: string[][] = []
    for (let i = 0; i < ids.length; i += 4) groupes.push(ids.slice(i, i + 4))
    const lames = Object.keys(LAMES)
    groupes.forEach((objets, i) => {
      const classe = CLASSES[i % CLASSES.length]
      const lame = lames[i % lames.length]
      const niveau = 1 + (i * 7) % NIVEAU_MAX
      const fiches = [objets.slice(0, 2), objets.slice(2)].map((l, j) => normaliser({ ...nouvelleFiche(classe, niveau), id: `h${j}`, arme: LAMES[lame].armes?.[0] ?? 'epee-courte', lame, objets: l }))
      let p = nouvellePartie(fiches, niveau < 5 ? ['gobelin', 'gobelin'] : ['ogre', 'troll'], i + 1)
      for (let n = 0; n < 600 && p.phase !== 'victoire' && p.phase !== 'defaite'; n++) p = agir(p, choisir(p))
      expect(['victoire', 'defaite'], objets.join()).toContain(p.phase)
    })
  })
})

describe('import de l’équipement', () => {
  const lire = (armes: string[], objets: string[], ca = 18, dex = 2) => equipementLu(armes, objets.map((nom) => ({ nom, nombre: 2 })), ca, dex, 'magicien')
  it('lit une arme magique, une armure magique et un bouclier', () => {
    expect(lire(['Flame Tongue Greatsword', 'Dagger'], ['Adamantine Breastplate', 'Shield, +1']).equipe).toEqual({ arme: 'espadon', lame: 'langue-feu', armure: 'cuirasse', bouclier: true, objets: ['adamantine-armor', 'n1-shield'] })
    expect(lire(['Crossbow, Light'], []).equipe).toEqual({ arme: 'arbalete-legere' })
    expect(lire(['Mace of Terror'], ['Half Plate']).equipe).toEqual({ arme: 'masse', lame: 'terreur', armure: 'demi-plate' })
    expect(lire(['Épée longue'], ['Cotte de mailles', 'Bouclier']).equipe).toEqual({ arme: 'epee-longue', armure: 'cotte-mailles', bouclier: true })
  })
  it('entre deux armures, prend celle qui explique la CA', () => {
    expect(lire([], ['Leather', 'Chain Mail'], 16).equipe.armure).toBe('cotte-mailles')
    expect(lire([], ['Leather', 'Chain Mail'], 13).equipe.armure).toBe('cuir')
  })
  it('des bottes en cuir ne sont pas une armure, des flèches ne sont pas une arme', () => {
    expect(lire(['+1 Arrows'], ['Leather Boots', 'Plate of food']).equipe).toEqual({})
  })
  it('ne prend pas une quantité pour un bonus', () => {
    expect(lire(['Handaxe (2)', 'Dagger (3)'], ['Studded Leather 2']).equipe).toEqual({ arme: 'hachette', armure: 'cuir-cloute' })
  })
  it('reconnaît d’autres écritures', () => {
    expect(lire(['Longsword of Sharpness'], ['Demi-plate', 'Vial of Acid', 'Ioun Stone of Protection']).equipe).toEqual({ arme: 'epee-longue', lame: 'acuite', armure: 'demi-plate', objets: ['acid', 'acid', 'ioun-stone-protection'] })
    expect(lire(['Vorpal Longsword'], []).equipe.lame).toBe('vorpale')
  })
  it('compte les potions et lit le sort d’un parchemin', () => {
    const r = lire([], ['Potion of Healing', 'Spell Scroll (Fireball)', 'Spell Scroll, 1st Level'])
    expect(r.equipe.objets).toEqual(['potion-of-healing', 'potion-of-healing', 'parchemin-boule-feu', 'parchemin-boule-feu'])
    expect(r.parchemins).toEqual(['Spell Scroll, 1st Level'])
  })
  it('signale les objets harmonisés en trop', () => {
    expect(lire([], ['Ring of Protection', 'Cloak of Protection', 'Boots of Speed', 'Bracers of Defense']).enTrop).toHaveLength(1)
  })
})

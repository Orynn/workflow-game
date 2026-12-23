// Écrit src/donnees/srd.json : les noms et valeurs du SRD 5.2.1 (CC BY 4.0) qui servent à vérifier les feuilles importées.
// Usage : npm run srd -- <dossier « data » de 5etools>
// 5etools contient aussi des livres qui ne sont pas sous licence libre : seules les entrées marquées `srd52` sont gardées,
// sous le nom que leur donne le SRD, et sans leurs textes.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dossier = process.argv[2]
if (!dossier) throw new Error('Indiquez le dossier « data » de 5etools.')
const lire = (fichier, cle) => JSON.parse(readFileSync(join(dossier, fichier), 'utf8'))[cle] ?? []
const nomSrd = (e) => (typeof e.srd52 === 'string' ? e.srd52 : e.name)
const libres = (fichier, cle) => lire(fichier, cle).filter((e) => e.srd52)
const tri = (l) => [...new Set(l)].sort((a, b) => (a < b ? -1 : 1))
const CARACS = { str: 'for', dex: 'dex', con: 'con', int: 'int', wis: 'sag', cha: 'cha' }
const PROGRESSIONS = { full: 'complet', artificer: 'demi', '1/2': 'demi', pact: 'pacte' }

const classes = readdirSync(join(dossier, 'class')).filter((f) => /^class-.*\.json$/.test(f)).flatMap((f) => {
  const sousClasses = libres(`class/${f}`, 'subclass').flatMap((s) => [s.name, s.shortName])
  return libres(`class/${f}`, 'class').map((c) => {
    if (c.casterProgression && !PROGRESSIONS[c.casterProgression]) throw new Error(`Progression inconnue : ${c.name}, ${c.casterProgression}`)
    return { nom: nomSrd(c), de: c.hd.faces, sauvegardes: c.proficiency.map((p) => CARACS[p]), sorts: PROGRESSIONS[c.casterProgression] ?? null, sousClasses: tri(sousClasses) }
  })
})

const especes = libres('races.json', 'race').map((e) => ({
  nom: nomSrd(e),
  // « Elf; High Elf Lineage » : on garde « High Elf ». Les drakéides se distinguent par une couleur.
  lignees: tri((e._versions ?? []).flatMap((v) => (v.name ? [v.name.replace(/^.*; /, '').replace(/ (Lineage|Ancestry|Legacy)$/, '')] : v._implementations.map((i) => i._variables.color)))),
}))

const sortsLibres = readdirSync(join(dossier, 'spells')).filter((f) => /^spells-.*\.json$/.test(f)).flatMap((f) => libres(`spells/${f}`, 'spell'))
const LISTES = { Bard: 'B', Cleric: 'C', Druid: 'D', Wizard: 'M', Paladin: 'P', Ranger: 'R', Sorcerer: 'S', Warlock: 'W' }
const TEMPS = { action: 'action', bonus: 'bonus', reaction: 'reaction' }
const sources = JSON.parse(readFileSync(join(dossier, 'spells/sources.json'), 'utf8'))
const sorts = Object.fromEntries(sortsLibres.map((s) => [nomSrd(s), {
  niveau: s.level,
  listes: tri(sources[s.source][s.name].class.map((c) => LISTES[c.name]).filter(Boolean)).join(''),
  temps: TEMPS[s.time[0].unit] ?? 'long',
  ...(s.duration.some((d) => d.concentration) && { concentration: true }),
}]).sort(([a], [b]) => (a < b ? -1 : 1)))

const bases = libres('items-base.json', 'baseitem')
// Marqué par 5etools, mais ce nom propre n'a pas pu être retrouvé dans le SRD.
const EXCLUS = ['Lolth\'s Sting']
const objets = libres('items.json', 'item').filter((o) => !EXCLUS.includes(o.name))
// Un groupe garde parfois le nom propre que le SRD retire à ses objets (« X's Feather Token, Bird »).
const renommes = [...sortsLibres, ...objets].filter((e) => typeof e.srd52 === 'string')
const retires = new Set(renommes.map((o) => o.name.match(/^\S+'s /)?.[0]).filter(Boolean))
const sansNomPropre = (n) => { const p = [...retires].find((x) => n.startsWith(x)); return p ? n.slice(p.length) : n }
const variantes = lire('magicvariants.json', 'magicvariant').filter((v) => v.inherits.srd52)

const monstres = libres('bestiary/bestiary-xmm.json', 'monster')

// Équipement du SRD que 5etools ne marque pas, ou qu'il nomme autrement que les feuilles.
const OUBLIES = ['Arcane Focus', 'Crossbow Bolts', 'Druidic Focus', 'Holy Symbol', 'Map', 'Spellbook', 'String']

const srd = {
  source: 'System Reference Document 5.2.1, Wizards of the Coast LLC, CC BY 4.0. Fichier généré par scripts/srd.mjs.',
  classes,
  especes,
  historiques: tri(libres('backgrounds.json', 'background').map(nomSrd)),
  dons: tri(libres('feats.json', 'feat').map(nomSrd)),
  sorts,
  armes: tri(bases.filter((b) => b.weapon || b.armor || /^(S|A)\b/.test(b.type)).map(nomSrd)),
  objets: tri([...bases, ...objets].map(nomSrd).concat(OUBLIES, libres('items.json', 'itemGroup').map((g) => sansNomPropre(nomSrd(g))), variantes.map((v) => v.name.replace(' (*)', '')))),
  /** Objets magiques, un nom par variante. */
  objetsMagiques: tri([...objets.filter((o) => o.rarity && !['none', 'unknown'].includes(o.rarity)), ...variantes].map((o) => (o.inherits ? o.name.replace(' (*)', '') : nomSrd(o)))),
  /** Monstres : classe d'armure, points de vie et facteur de puissance, pour vérifier leurs profils. */
  monstres: Object.fromEntries(monstres.map((m) => [nomSrd(m), { ca: m.ac[0].ac ?? m.ac[0], pv: m.hp.average, fp: m.cr.cr ?? m.cr }]).sort(([a], [b]) => (a < b ? -1 : 1))),
  /** Sorts et objets dont le SRD retire un nom propre en tête (« X's Tiny Hut »). */
  renommes: tri(renommes.filter((e) => e.name.replace(/^\S+'s /, '') === e.srd52).map((e) => e.srd52)),
  /** Ajouts magiques qui se combinent avec une arme ou une armure : « +1 », « Flame Tongue », « of Sharpness ». */
  magie: tri(variantes.map((v) => (v.inherits.namePrefix ?? v.inherits.nameSuffix).trim())),
}
for (const [cle, l] of Object.entries(srd)) if (cle !== 'source' && !Object.keys(l).length) throw new Error(`Rien trouvé pour ${cle}`)
writeFileSync(new URL('../src/donnees/srd.json', import.meta.url), `${JSON.stringify(srd, null, 1)}\n`)
console.log(Object.entries(srd).filter(([k]) => k !== 'source').map(([k, l]) => `${k} : ${Object.keys(l).length}`).join(', '))

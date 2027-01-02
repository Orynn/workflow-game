// Convertit les monstres du SRD 5.2.1 (données de 5etools, entrées marquées « srd52 ») en profils du jeu.
// Usage : npm run monstres. Lit scripts/srd-monstres.json (les seules entrées du SRD, gardées dans le dépôt) et écrit src/donnees/monstres.json.
// Ce que le jeu ne sait pas jouer est relevé dans « simplifie », jamais perdu en silence.
import { readFileSync, writeFileSync } from 'node:fs'
import { ATTAQUES, LEGENDAIRES, NOMS, PROPRES, RAISONS_SANS_USAGE } from './monstres-noms.mjs'

/** Actions légendaires que le jeu ne joue pas, par monstre, avec la raison. */
const MANQUES = {}

/** États des actions légendaires que le texte du SRD décrit sans les nommer : 1d6 de moins aux jets d'attaque et un niveau d'épuisement (−2 aux jets) donnent « maudit », −2 à la CA « armure rongée ». */
const ETATS_LEGENDAIRES = {
  'Giggling Magic': { surTouche: { etat: 'maudit', duree: 1 } }, 'Weight of Years': { surTouche: { etat: 'maudit', duree: null } }, 'Noxious Miasma': { surTouche: { etat: 'armureRongee', duree: 1, valeur: 2 } },
  'Toxic Ink': { surTouche: { etat: 'aveugle', duree: 1 }, aussi: { etat: 'empoisonne', duree: 1 } },
}

const srd = JSON.parse(readFileSync(new URL('./srd-monstres.json', import.meta.url), 'utf8'))
const tous = srd.monster
const nomSrd = (m) => (typeof m.srd52 === 'string' ? m.srd52 : m.name)

/** Déjà écrits à la main dans monstres.ts, avec leurs rencontres. */
const ECRITS = ['Goblin Warrior', 'Goblin Boss', 'Wolf', 'Skeleton', 'Zombie', 'Ghoul', 'Ogre', 'White Dragon Wyrmling', 'Manticore', 'Ghast', 'Wight', 'Mummy', 'Wraith', 'Vampire Spawn', 'Vampire', 'Mummy Lord', 'Lich', 'Troll', 'Hill Giant', 'Stone Giant', 'Frost Giant', 'Fire Giant', 'Stone Golem', 'Iron Golem', 'Young White Dragon', 'Young Red Dragon', 'Adult White Dragon', 'Adult Red Dragon', 'Ancient White Dragon', 'Ancient Red Dragon', 'Hezrou', 'Glabrezu', 'Marilith', 'Balor']

const TYPES = { aberration: 'aberration', beast: 'bete', celestial: 'celeste', construct: 'artificiel', dragon: 'dragon', elemental: 'elementaire', fey: 'fee', fiend: 'fielon', giant: 'geant', humanoid: 'humanoide', monstrosity: 'monstruosite', ooze: 'vase', plant: 'plante', undead: 'mort-vivant' }
const DEGATS = { acid: 'acide', bludgeoning: 'contondant', cold: 'froid', fire: 'feu', force: 'force', lightning: 'foudre', necrotic: 'necrotique', piercing: 'arme', slashing: 'arme', poison: 'poison', psychic: 'psychique', radiant: 'radiant', thunder: 'tonnerre' }
const PHYSIQUES = ['arme', 'contondant']
const ETATS_IMMUNISES = { blinded: ['aveugle'], charmed: ['fascine', 'domine'], frightened: ['effraye'], grappled: [], paralyzed: ['paralyse'], petrified: [], poisoned: ['empoisonne'], prone: ['aTerre'], restrained: ['entrave'], stunned: ['etourdi'], unconscious: ['endormi'], exhaustion: [], deafened: [], incapacitated: [] }
const CARACS = { str: 'for', dex: 'dex', con: 'con', int: 'int', wis: 'sag', cha: 'cha' }
const XP = { 0: 10, '1/8': 25, '1/4': 50, '1/2': 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000, 21: 33000, 22: 41000, 23: 50000, 24: 62000, 30: 155000 }

/** États que les monstres infligent, du plus grave au plus léger, et leur forme dans le jeu. Un héros ne perd jamais son tour. */
const INFLIGES = [
  [/\b(Paralyzed|Petrified|Unconscious|Stunned|Incapacitated)\b/, 'entrave'], [/\bRestrained\b/, 'entrave'], [/\bBlinded\b/, 'aveugle'], [/\bPoisoned\b/, 'empoisonne'], [/\bFrightened\b/, 'effraye'],
  [/next attack roll made against the target.*Advantage/, 'vise'], [/\bGrappled\b/, 'entrave'], [/\bCharmed\b/, 'charme'], [/\bProne\b/, 'aTerre'], [/cursed/, 'maudit'],
  // Diminuer : « soustrait à ses jets de dégâts » est l'état affaibli ; « une action ou une action bonus, pas les deux » (avec « plus de réaction »), l'état ralenti.
  [/from its damage rolls/, 'affaibli'], [/not both/, 'ralenti'], [/Disadvantage on (?:the )?(?:its )?(?:next )?(?:attack|ability|D20|Strength)|can't take Reactions/, 'gene'],
]
/** Sans usage dans ce jeu : déplacement, exploration, apparence, règles de résurrection. */
const SANS_USAGE = /^(Amphibious|Spider Climb|Water Breathing|Diabolical Restoration|Demonic Restoration|Hellish Restoration|Undead Restoration|Fiendish Restoration|Elemental Restoration|Exalted Restoration|Celestial Restoration|Eldritch Restoration|Hold Breath|Web Walker|Illumination|Amorphous|Siege Monster|Incorporeal Movement|Immutable Form|Ice Walk|Standing Leap|Running Leap|Wishes|Tunneler|Mimicry|Inscrutable|Ethereal Sight|Earth Glide|Divine Awareness|Air Form|Water Form|Abduct|Treasure Sense|Transparent|Training|Telepathic Bond|Succubus Form|Incubus Form|Spirit Jar|Speak with Beasts and Plants|Soul Bag|Shielded Mind|Shark Telepathy|Sense Magic|Probing Telepathy|Ooze Cube|Magic Rope|Limited Amphibiousness|Jumper|Iron Scent|Freeze|Compression|Bound|Beast of Burden|Swarm|Flyby|Agile|Shape-Shift|Leap|Teleport|Ethereal Jaunt|Ethereal Stride|Tree Stride|Reel|Swoop|Charge|Aquatic Charge|Bubble Dash|Destroy Metal|Heart Sight|Ignited Illumination|Sunlight Sensitivity|Sunlight Weakness|Light Sensitivity|Vampire Weakness|Vampiric Connection|Misty Escape|Water Susceptibility|Create Specter|Hasten|Spell Storing|Prowl|False Appearance)$/

const brut = (e) => (typeof e === 'string' ? e : Array.isArray(e) ? e.map(brut).join(' ') : e && typeof e === 'object' ? `${e.name ? `${e.name}. ` : ''}${brut(e.entries ?? e.items ?? e.entry ?? '')}` : '')
/** « {@condition Prone|XPHB} » : seul le mot reste. Les balises qui portent une règle gardent un repère. */
const clair = (e) => brut(e).replace(/damage of the type chosen/g, 'Fire damage').replace(/\{@actSave (\w+)\}/g, 'SAVE:$1').replace(/\{@actSaveFail( \d)?\}/g, 'FAIL:').replace(/\{@actSaveSuccess\}/g, 'OK:').replace(/\{@actSaveSuccessOrFail\}/g, 'BOTH:').replace(/\{@atkr ([^}]*)\}/g, 'ATK:$1').replace(/\{@hit (\d+)\}/g, '+$1').replace(/\{@h\}/g, 'HIT: ')
  .replace(/\{@\w+ ([^|}]*)[^}]*\}/g, '$1')
/** Élan pris juste avant le coup : sans déplacement libre, il n'existe pas ici. */
const COURSE = /moved \d+\+ feet/
/** Suites d'un coup que le jeu ne joue pas. */
const SUITES = [[/Hit Points? maximum/, 'Hit Point maximum'], [/regains? Hit Points equal/, 'Drain'], [/can't regain/, 'No healing'], [/Exhaustion/, 'Exhaustion'], [/swallow/i, 'Swallow'], [/penalty to/, 'Corrosion'], [/\d\)?[^.]*(?:damage|Hit Points) at the (?:start|end) of each/, 'Ongoing damage'], [/becomes? an? Were/, 'Lycanthropy'], [/is possessed/, 'Possession'], [/\d+ Hit Points or fewer/, 'Unconscious'], [COURSE, 'Charge'], [/instead if/, 'Advantage']]
const nomCourt = (s) => s.replace(/\s*[{(].*$/, '').trim()

// ---------- Tenir et user : dégâts qui durent, prises, avalement ----------

/** « takes 10 (3d6) Acid damage at the start of each of its turns », ou « loses 5 (1d10) Hit Points at the start… ». */
const DUREE = /(?:takes?|loses?) ((?:\d+ \([^)]*\) (?:\w+ damage|Hit Points)(?:,? plus )?)+) at the (start|end) of each of/
/** Dégâts à chaque tour de celui qui tient, avec leur énergie (absente pour des PV perdus) et le moment. */
function durablesDe(texte) {
  const m = texte.match(DUREE)
  if (!m) return undefined
  const durables = [...m[1].matchAll(/(\d+) \(([^)]*)\) (?:(\w+) damage|Hit Points)/g)].map((x) => ({ des: valeur(x[1], x[2]), ...(x[3] && { degats: DEGATS[x[3].toLowerCase()] }) }))
  return { durables, ...(m[2] === 'end' && { quand: 'fin' }) }
}
/**
 * Ce que le coup fait durer : le héros agrippé ou englouti (`etreinte`, avec le DD pour s'en libérer et les dégâts à chaque tour), ou rongé sans être tenu (`durable` :
 * poison, plaie infernale). `tient` : le monstre a une capacité qui demande un héros déjà agrippé (Swallow, Pummel), donc l'agrippement compte même sans dégâts.
 * `jet` : la sauvegarde écrite dans le texte ; `initiale` : elle n'a pas encore été faite par le jeu (une attaque qui la porte dans sa phrase).
 */
function priseDe(texte, { tient = false, jet, initiale = false } = {}) {
  const dur = durablesDe(texte)
  const attache = /attaches to the target/.test(texte)
  const libere = attache ? 0 : Number(texte.match(/escape (\d+)/)?.[1] ?? texte.match(/try to escape[^.]*?make a (\d+) Strength/)?.[1] ?? NaN)
  const tenu = attache || /Grappled|engulfed/.test(texte)
  // « Peut tenir une seule créature » : tant qu'il tient un héros, il n'en agrippe pas d'autre.
  const unSeul = /only one creature|can't take this action|can't make \w+ attacks|can only/.test(texte)
  if (tenu && !Number.isNaN(libere) && (dur || tient)) return { genre: 'etreinte', libere, ...dur, ...(unSeul && { unSeul: true }) }
  if (dur && !tenu) {
    const sauvegarde = jet && /repeats the save at the end of each of its turns/.test(texte) ? { carac: CARACS[jet[1]], dd: Number(jet[2]) } : undefined
    return { genre: 'durable', ...dur, ...(sauvegarde && { sauvegarde }), ...(initiale && jet && { epreuve: { carac: CARACS[jet[1]], dd: Number(jet[2]) } }), ...(/after a spell restores Hit Points/.test(texte) && { finSoin: true }) }
  }
  return undefined
}
/** Capacités qui demandent un héros déjà tenu par ce monstre. */
const tientUn = (m) => [...(m.action ?? []), ...(m.bonus ?? [])].some((a) => /^(?:Swallow|Pummel)\b/.test(a.name)) || (m.legendary ?? []).some((a) => /Charmed or Grappled/.test(clair(a.entries)))
/**
 * Vie drainée : « Hit Point maximum decreases by an amount equal to the Acid damage taken » (et, pour le vampire, « the vampire regains Hit Points equal to that amount »).
 * Les maladies qui jouent sur les repos longs ou « toutes les 24 heures » ne sont pas reconnues : elles restent notées.
 */
const DRAIN = /Hit Points? maximum decreases by an amount equal to (?:the |that )(?:\w+ )?damage/
function drainDe(texte) {
  if (!DRAIN.test(texte)) return undefined
  return { ...(/regains? Hit Points equal to that amount/.test(texte) && { rend: true }) }
}
/** Soins bloqués : « can't regain Hit Points » tant que dure l'état du coup (empoisonné, maudit), sinon jusqu'à la fin du combat. */
const sansSoinDe = (texte) => /can't regain Hit Points(?! unless)/.test(texte)
/** Un nom de capacité ne retire de `simplifie` que ce que le jeu joue : les suites déjà prises en charge par `prise`, `drain` et `sansSoin` ne sont pas notées. */
const noterSuites = (texte, omis, prise, faible) => {
  const drain = DRAIN.test(texte)
  for (const [motif, x] of SUITES) if (motif.test(texte) && !(prise && (x === 'Ongoing damage' || x === 'Swallow')) && !(faible && x === 'Unconscious') && !(drain && (x === 'Hit Point maximum' || x === 'Drain')) && !(x === 'No healing' && sansSoinDe(texte)) && !(x === 'Lycanthropy' && lycanthropieDe(texte)) && !(x === 'Corrosion' && rongeArmureDe(texte))) omis.add(x)
}

// ---------- Auras et regards : peur, babillage, autorité ----------

/**
 * Une aura ou un regard qui demande une sauvegarde au début du tour d'un héros : « Wisdom Saving Throw: DC 21, any enemy that starts its turn in the aura. Failure: The target has the Frightened condition… ».
 * `peur` : l'état effrayé ; `babil` (Gibbering) : le héros est entravé (il ne perd jamais son tour). `unique` : « The target is immune to … for 24 hours » (une réussite protège pour le combat).
 */
function auraDe(nom, texte, reaction) {
  const jet = texte.match(/SAVE:(\w+) (\d+)/)
  const pieds = Number(texte.match(/(\d+)-foot Emanation/)?.[1] ?? texte.match(/within (\d+) feet/)?.[1])
  const peur = /Frightened condition/.test(texte)
  if (!jet || Number.isNaN(pieds) || !(peur || nom === 'Gibbering')) return undefined
  return {
    nom: traduire(nom), genre: peur ? 'peur' : 'babil', pieds, carac: CARACS[jet[1]], dd: Number(jet[2]),
    ...(reaction && { reaction: true }), ...(/can see the (?:devil|hag's true form)/.test(texte) && { vue: true }), ...(/is immune to [^.]* for 24 hours/.test(texte) && { unique: true }),
  }
}
/** « the hobgoblin and its allies have Advantage on attack rolls and saving throws » dans une Emanation : l'aura d'autorité. */
const autoriteDe = (texte) => {
  const pieds = texte.match(/(\d+)-foot Emanation (?:\[Area of Effect\] )?originating from the \w+, the \w+ and its allies have Advantage on attack rolls and saving throws, provided the \w+ doesn't have the Incapacitated condition/)?.[1]
  return pieds ? { pieds: Number(pieds) } : undefined
}

// ---------- Diminuer : lycanthropie, corrosion ----------

/** « If the target is a Humanoid, it is subjected to the following effect. SAVE:con 12. FAIL: The target is cursed. » : la sauvegarde qui évite la lycanthropie. */
function lycanthropieDe(texte) {
  const m = texte.match(/If the target is a Humanoid, it is subjected to the following effect\. SAVE:(\w+) (\d+)\. FAIL: The target is cursed\./)
  return m ? { carac: CARACS[m[1]], dd: Number(m[2]) } : undefined
}
/** « Nonmagical armor worn by the target takes a -1 penalty to the AC it offers » : la CA de l'armure baisse de 1 à chaque touche. */
const rongeArmureDe = (texte) => /Nonmagical armor worn by the target takes a -1 penalty to the AC it offers/.test(texte)
/** Les effets d'un coup que le jeu joue (état, prise, vie drainée, soins bloqués, lycanthropie, corrosion) : un coup sans aucun n'est pas un choix de plus. */
const aUnEffet = (a) => !!(a.surTouche || a.prise || a.drain || a.sansSoin || a.lycanthropie || a.rongeArmure || a.si?.some((s) => s.quand === 'elan'))
/** « If the target has 20 Hit Points or fewer, it drops to 0 Hit Points » : l'effet remplace les dégâts d'un héros qui a ce nombre de PV ou moins. */
function siFaibleDe(texte) {
  const m = texte.match(/If the (?:target|creature) has (\d+) Hit Points? or fewer, it (dies|drops to 0 Hit Points|has the Unconscious)/)
  return m ? { pv: Number(m[1]), effet: m[2] === 'has the Unconscious' ? 'entrave' : 'chute' } : undefined
}
/** Swallow : l'avalement d'un héros déjà agrippé, un seul à la fois, avec ce que le SRD fait subir à l'avalé et ce qui le recrache. */
function avalement(nom, texte, tient) {
  const unTour = /At the end of the \w+'s next turn, the swallowed target takes (\d+) \(([^)]*)\) (\w+) damage/.exec(texte)
  const dur = durablesDe(texte) ?? (unTour && { durables: [{ des: valeur(unTour[1], unTour[2]), degats: DEGATS[unTour[3].toLowerCase()] }], quand: 'fin', unTour: true })
  if (!dur) return undefined
  const jet = texte.match(/SAVE:(\w+) (\d+)/)
  const recrache = texte.match(/takes (\d+) damage or more on a single turn from [^,]*, the \w+ must succeed on a (?:DC )?(\d+) Constitution/)
  const piercing = jet ? degats(texte.split('FAIL:')[1] ?? '', true) : { des: 0, plus: 0 }
  return {
    srd: nom, nom: traduire(nom), icone: 'fangs', type: 'souffle', nombre: 1, bonus: 0, des: piercing.des + piercing.plus, plus: 0, ...(piercing.element && { element: piercing.element }),
    ...(jet && { sauvegarde: { carac: CARACS[jet[1]], dd: Number(jet[2]) } }), seul: true, proche: true, tenu: true,
    prise: { genre: 'avalement', ...dur, ...(recrache && { recrache: { seuil: Number(recrache[1]), dd: Number(recrache[2]) } }), ...(/can't use Bite/.test(texte) && { sansMorsure: true }) },
  }
}

const moyenne = (des) => { const m = des.match(/(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?/); return m ? { des: (Number(m[1]) * (Number(m[2]) + 1)) / 2, plus: m[4] ? Number(m[4]) * (m[3] === '-' ? -1 : 1) : 0 } : undefined }
/** « 13 (1d10 + 8) Slashing damage plus 5 (2d4) Fire damage » : dés, bonus, et la part qui n'est pas physique. */
function degats(texte, sansDurables = false) {
  const r = { des: 0, plus: 0 }
  const elements = {}
  for (const m of texte.matchAll(/(\d+)(?: \(([^)]*d[^)]*)\))? (Acid|Bludgeoning|Cold|Fire|Force|Lightning|Necrotic|Piercing|Slashing|Poison|Psychic|Radiant|Thunder)(?:, [A-Z][a-z]+)*(?:,? or [A-Z][a-z]+)? damage/g)) {
    const avant = texte.slice(Math.max(0, m.index - 60), m.index)
    // Les dégâts d'une prise (« at the start of each of its turns ») sont joués par `prise`, pas comme un coup de plus.
    if (sansDurables && /at the (?:start|end) of each of/.test(texte.slice(m.index, m.index + 200).split(/\. /)[0])) continue
    // Ni les dégâts d'une situation à part, ni ceux des tours suivants.
    if (/\bor $|takes an extra $/.test(avant) || /start of each|at the end of each|takes an extra|instead/.test(texte.slice(m.index, m.index + 120).split('.')[0]) && r.des + r.plus) continue
    const x = m[2] ? moyenne(m[2]) : { des: Number(m[1]), plus: 0 }
    r.des += x.des
    r.plus += x.plus
    const type = DEGATS[m[3].toLowerCase()]
    if (!PHYSIQUES.includes(type)) elements[type] = (elements[type] ?? 0) + x.des
  }
  const total = Object.values(elements).reduce((a, b) => a + b, 0)
  const principal = Object.entries(elements).sort((a, b) => b[1] - a[1])[0]?.[0]
  return { ...r, ...(principal && { element: total >= r.des ? { degats: principal } : { des: total, degats: principal } }) }
}

/** Premier état grave que le texte inflige à la cible. */
function etatInflige(texte) {
  // Ce qui n'arrive qu'à une cible tombée à 0 PV ne compte pas.
  const phrases = texte.split(/(?<=\.) /)
  const mourant = (x) => /reduces? (?:the target|it|a creature) to 0|drops to 0/.test(x ?? '')
  // Une course préalable n'existe pas ici ; la lycanthropie ne change rien avant 0 PV.
  texte = phrases.filter((x, i) => !mourant(x) && !(mourant(phrases[i - 1]) && /^While/.test(x)) && !COURSE.test(x) && !/\d+ Hit Points or fewer/.test(x) && !(/is cursed\.$/.test(x) && mourant(phrases[i + 1]))).join(' ')
  const trouve = INFLIGES.find(([motif]) => motif.test(texte))
  if (!trouve) return undefined
  if (trouve[1] === 'charme') return { etat: 'gene', duree: null, charme: true }
  const etat = trouve[1]
  // Affaibli : « soustrait 2 (1d4) à ses jets de dégâts », jusqu'à la fin du combat (le SRD dit une minute), avec une sauvegarde retentée à la fin de chacun de ses tours.
  const retire = etat === 'affaibli' && texte.match(/subtracts (\d+) \([^)]*\) from its damage rolls/)
  const repete = etat === 'affaibli' && /repeats the save at the end of each of its turns/.test(texte)
  return { etat, ...(/\bCharmed\b/.test(texte) && { charme: true }), ...(retire && { valeur: Number(retire[1]) }), ...(repete && { repete: true }), duree: ['aTerre', 'gene', 'maudit', 'affaibli'].includes(etat) ? null : /repeats the save|1 minute|1 hour|24 hours|until (?:the grapple|it|the web|the rope|the aboleth|this)|10 minutes/.test(texte) ? 2 : 1 }
}

const ICONES = { melee: 'claw-slashes', distance: 'high-shot', souffle: 'dragon-breath', Bite: 'fangs', Bites: 'fangs', Claw: 'claw-slashes', Slam: 'fist', Fist: 'fist', Tail: 'spiked-tail', Longbow: 'bow-arrow', Shortbow: 'bow-arrow', Sting: 'scorpion-tail', Hooves: 'horseshoe', Gore: 'bull-horns', Beak: 'eagle-head' }
const EPEES = /sword|Scimitar|Rapier|Dagger|Blade|Glaive|Sickle/i
const MASSES = /Mace|Club|Cudgel|Hammer|Morningstar|Staff|warhammer/i
const RAYONS = /Ray|Bolt|Flame|Fire|Arcane|Wisp|Light/i
function icone(nom, type, element) {
  if (ICONES[nom]) return ICONES[nom]
  if (/Bow$|bow$/.test(nom)) return /Crossbow/.test(nom) ? 'crossbow' : 'bow-arrow'
  if (EPEES.test(nom)) return 'crossed-swords'
  if (MASSES.test(nom)) return 'flanged-mace'
  if (/axe/i.test(nom)) return 'battle-axe'
  if (/Spear|Javelin|Pike|Harpoon|Lance/.test(nom)) return 'thrown-spear'
  if (/Tentacle|Constrict|Vine|Tendril|Chain|Rope/.test(nom)) return 'curled-tentacle'
  if (/Gaze|Glare|Visage/.test(nom)) return 'evil-eyes'
  if (/Moan|Roar|Song|Screech|Bellow|Cacophony|Mockery|Command/.test(nom)) return 'sonic-screech'
  if (/Web/.test(nom)) return 'spider-web'
  if (element === 'psychique') return 'psychic-waves'
  if (RAYONS.test(nom) && type !== 'souffle') return element === 'feu' ? 'fire-ray' : 'bolt-spell-cast'
  return ICONES[type]
}
const traduire = (nom) => { if (nom === 'Burst') return 'Explosion'; if (!ATTAQUES[nom] && LEGENDAIRES[nom]) return LEGENDAIRES[nom]; if (!ATTAQUES[nom]) throw new Error(`Attaque sans nom français : ${nom}`); return ATTAQUES[nom] }

/** Moyenne d'un nombre du SRD : « 11 (2d8 + 2) » ou « 2 ». */
const valeur = (total, des) => { const x = des && moyenne(des); return x ? x.des + x.plus : Number(total) }
/** Un clause de dégâts, puis son autre valeur quand une condition est remplie : « 8 (1d8 + 4) Piercing damage, or 6 (1d4 + 4) Piercing damage if the swarm is Bloodied ». */
const ALTERNATIVE = /(\d+)(?: \(([^)]*d[^)]*)\))? [A-Z][a-z]+ damage[,—]* ?or (\d+)(?: \(([^)]*d[^)]*)\))? [A-Z][a-z]+ damage if (?:the )?(\w+) (?:is (Bloodied|Grappled)|moved \d+\+ feet|had Advantage)/

/**
 * Ce que le SRD change selon une condition, joué par `si` (élan, monstre blessé, cible blessée, cible entravée) ou `siAvantage`.
 * Ce qui n'est pas reconnu reste noté dans `omis`.
 */
function conditionsDe(touche, omis) {
  const si = []
  let siAvantage
  // Élan : des dégâts en plus, ou « 9 dégâts, ou 11 si le monstre a couru 20+ pieds », et la chute. Les héros sont de taille moyenne ou petite : la condition de taille du SRD est toujours remplie.
  const course = touche.split(/(?<=\.) /).find((x) => COURSE.test(x))
  if (course) {
    const plus = course.match(/takes an extra (\d+)(?: \(([^)]*d[^)]*)\))? (\w+) damage/)
    const alt = course.match(ALTERNATIVE)
    const des = plus ? valeur(plus[1], plus[2]) : alt && /moved/.test(course) ? valeur(alt[3], alt[4]) - valeur(alt[1], alt[2]) : 0
    const chute = /\bProne\b/.test(course)
    // Un coup de plus après la chute (« can make one Bite attack against it », l'allosaure) : le numéro de l'attaque est trouvé plus loin (`suiteSrd`).
    const suite = course.match(/can make one (\w+) attack against it/)?.[1]
    if (des > 0 || chute) si.push({ quand: 'elan', des: Math.round(des * 100) / 100, ...(chute && { chute: true }), ...(suite && { suiteSrd: suite }) })
  }
  const alt = touche.match(ALTERNATIVE)
  if (alt && !/moved/.test(alt[0])) {
    const delta = Math.round((valeur(alt[3], alt[4]) - valeur(alt[1], alt[2])) * 100) / 100
    if (/Advantage/.test(alt[0])) siAvantage = delta
    else if (alt[6] === 'Bloodied') si.push({ quand: alt[5] === 'swarm' ? 'blesse' : 'cibleBlessee', des: delta })
    else si.push({ quand: 'cibleEntravee', des: delta })
  }
  if (/ is Bloodied/.test(touche) && !si.some((s) => s.quand === 'blesse' || s.quand === 'cibleBlessee')) omis.add('Bloodied')
  return { ...(si.length && { si }), ...(siAvantage && { siAvantage }) }
}

/** Type de coup d'une attaque : le premier type physique de ses dégâts (Slashing, Piercing, Bludgeoning). */
const COUP_SRD = { slashing: 'tranchant', piercing: 'perforant', bludgeoning: 'contondant' }
const coupDe = (touche) => COUP_SRD[touche.match(/\d+(?: \([^)]*\))? (Slashing|Piercing|Bludgeoning)\b/)?.[1]?.toLowerCase()]

/** Une attaque avec jet : au corps à corps, à distance, ou les deux. */
function jetDAttaque(nom, texte, omis, tient = false) {
  const m = texte.match(/ATK:([\w,]+) \+(\d+)/)
  if (!m) return undefined
  const touche = texte.split('HIT:')[1] ?? ''
  const formes = m[1].split(',').map((x) => (x.trim() === 'r' ? 'distance' : 'melee'))
  const prise = priseDe(touche, { tient, jet: touche.match(/SAVE:(\w+) (\d+)/), initiale: true })
  noterSuites(touche, omis, prise)
  // « Grappled instead of dealing damage » : le coup agrippe au lieu de blesser.
  const d = /instead of dealing damage/.test(touche) ? { des: 0, plus: 0 } : degats(touche, !!prise?.durables)
  const conditions = conditionsDe(touche, omis)
  const e0 = etatInflige(touche.split(/(?<=\.) /).filter((x) => !COURSE.test(x)).join(' ').replace(/If the target is an? [^.]*?(?=,)/g, ''))
  // Agrippé ou englouti : l'état est celui de la prise, pas une simple entrave de deux manches.
  const e = prise?.genre === 'etreinte' && e0?.etat === 'entrave' ? undefined : e0
  const drain = drainDe(touche)
  const lycanthropie = lycanthropieDe(touche)
  const coup = coupDe(touche)
  return formes.map((type) => ({ srd: nom, nom: traduire(nom), icone: icone(nom, type, d.element?.degats), type, nombre: 1, bonus: Number(m[2]), ...(coup && { coup }), ...d, ...conditions, ...(e && { surTouche: e }), ...(prise && { prise }), ...(drain && { drain }), ...(sansSoinDe(touche) && { sansSoin: true }), ...(lycanthropie && { lycanthropie }), ...(rongeArmureDe(touche) && { rongeArmure: true }) }))
}

/** Un pouvoir qui demande une sauvegarde : sur un rang, ou sur un seul héros. */
function pouvoir(nom, texte, entete, omis, tient = false) {
  const m = texte.match(/SAVE:(\w+) (\d+)/)
  if (!m) return undefined
  const cible = texte.slice(m.index, texte.indexOf('FAIL:'))
  const echec = texte.split('FAIL:').slice(1).join(' ').split('BOTH:')[0]
  const [rate, reussi = ''] = echec.split('OK:')
  // « La cible a 0 PV », « déjà agrippée » : le jeu s'en passe, sauf quand la cible doit être à 0 PV.
  if (/that has 0 Hit Points/.test(cible)) return undefined
  const prise = priseDe(rate, { tient, jet: m })
  const d = degats(rate.split(/\. (?:While|Until|Otherwise)/)[0].concat(/Otherwise, the target takes/.test(rate) ? ` ${rate.split('Otherwise,')[1]}` : ''), !!prise?.durables)
  const faible = siFaibleDe(rate)
  const e0 = etatInflige(rate)
  // Agrippé ou englouti : l'état est celui de la prise, pas une simple entrave de deux manches.
  const e = prise?.genre === 'etreinte' && e0?.etat === 'entrave' ? undefined : e0
  const drain = drainDe(rate)
  if (!d.des && !e && !prise && !faible && !drain) return undefined
  // Le nuage du dretch : empoisonné, et « tant qu'il est empoisonné, une action ou une action bonus, pas les deux » : ralenti en plus.
  const aussi = e && e.etat !== 'ralenti' && /not both/.test(rate) ? { etat: 'ralenti', duree: e.duree } : undefined
  const recharge = entete.match(/@recharge ?(\d)?/)
  const parJour = entete.match(/(\d)\/Day/)
  noterSuites(echec, omis, prise, faible)
  const proche = /within (?:5|10|15) feet|Grappled by|in the (?:elemental|cube)'s space/.test(cible)
  const zone = /\beach (creature|enemy|Humanoid)|Area of Effect/.test(cible) && !/Grappled by/.test(cible)
  return {
    srd: nom, nom: traduire(nom), icone: icone(nom, 'souffle', d.element?.degats), type: 'souffle', nombre: 1, bonus: 0, des: d.des + d.plus, plus: 0, ...(d.element && { element: d.element }),
    sauvegarde: { carac: CARACS[m[1]], dd: Number(m[2]) }, ...((!zone || prise?.genre === 'etreinte') && { seul: true }), ...(proche && { proche: true }), ...(d.des && !/Half damage/.test(reussi) && { toutOuRien: true }), ...(e && { surTouche: e }), ...(aussi && { aussi }), ...(prise && { prise }), ...(faible && { siFaible: faible }), ...(drain && { drain }), ...(sansSoinDe(rate) && { sansSoin: true }),
    ...(recharge && { recharge: (7 - Number(recharge[1] ?? 6)) / 6 }), ...(parJour && { fois: Number(parJour[1]) }),
    // Un effet sans dégâts ne se répète pas à chaque tour.
    ...(!d.des && !recharge && !parJour && { recharge: 1 / 3 }),
  }
}

// ---------- Sorts des monstres ----------

const D = (n, f) => (n * (f + 1)) / 2
const jds = (carac, des, degats, plus = {}) => ({ carac, des, degats, ...plus })
/** Sorts que les monstres lancent dans ce jeu, au niveau donné. */
const SORTS = {
  Fireball: (n) => ({ nom: 'Boule de feu', icone: 'fireball', ...jds('dex', D(5 + n, 6), 'feu') }), 'Lightning Bolt': (n) => ({ nom: 'Éclair', icone: 'lightning-arc', ...jds('dex', D(5 + n, 6), 'foudre') }),
  'Cone of Cold': (n) => ({ nom: 'Cône de froid', icone: 'ice-spear', ...jds('con', D(3 + n, 8), 'froid') }), 'Ice Storm': (n) => ({ nom: 'Tempête de grêle', icone: 'snowing', ...jds('dex', D(n - 2, 10) + D(4, 6), 'froid', { part: D(4, 6) }) }),
  Shatter: (n) => ({ nom: 'Fracas', icone: 'shatter', ...jds('con', D(1 + n, 8), 'tonnerre') }), 'Flame Strike': (n) => ({ nom: 'Colonne de flamme', icone: 'fire-wave', ...jds('dex', D(n, 6) * 2, 'feu') }),
  'Insect Plague': (n) => ({ nom: 'Fléau d’insectes', icone: 'bee', ...jds('con', D(n - 1, 10)) }), Harm: () => ({ nom: 'Contamination', icone: 'death-zone', ...jds('con', D(14, 6), 'necrotique', { seul: true }) }),
  'Finger of Death': () => ({ nom: 'Doigt de mort', icone: 'death-zone', ...jds('con', D(7, 8) + 30, 'necrotique', { seul: true }) }), 'Chain Lightning': () => ({ nom: 'Chaîne d’éclairs', icone: 'lightning-tree', ...jds('dex', D(10, 8), 'foudre') }),
  'Power Word Kill': () => ({ nom: 'Mot de pouvoir mortel', icone: 'death-skull', des: D(12, 12), degats: 'psychique', seul: true }), 'Phantasmal Killer': () => ({ nom: 'Assassin imaginaire', icone: 'psychic-waves', ...jds('sag', D(4, 10), 'psychique', { seul: true, etat: 'effraye' }) }),
  'Vitriolic Sphere': (n) => ({ nom: 'Sphère de vitriol', icone: 'acid-blob', ...jds('dex', D(2 + 2 * n, 4), 'acide') }), 'Mind Spike': (n) => ({ nom: 'Pointe mentale', icone: 'psychic-waves', ...jds('sag', D(1 + n, 8), 'psychique', { seul: true }) }),
  'Scorching Ray': (n) => ({ nom: 'Rayon ardent', icone: 'fire-ray', attaque: 1 + n, des: D(2, 6), degats: 'feu' }), 'Guiding Bolt': (n) => ({ nom: 'Rayon guide', icone: 'bolt-spell-cast', attaque: 1, des: D(3 + n, 6), degats: 'radiant', etat: 'vise' }),
  'Melf\'s Acid Arrow': (n) => ({ nom: 'Flèche acide', icone: 'acid-blob', attaque: 1, des: D(2 + n, 4) + D(n, 4), degats: 'acide' }), 'Ray of Sickness': (n) => ({ nom: 'Rayon empoisonné', icone: 'poison-cloud', attaque: 1, des: D(1 + n, 8), degats: 'poison', etat: 'empoisonne' }),
  'Ice Knife': (n) => ({ nom: 'Couteau de glace', icone: 'ice-spear', ...jds('dex', D(1 + n, 6), 'froid') }), 'Magic Missile': (n) => ({ nom: 'Projectile magique', icone: 'bolt-spell-cast', des: (2 + n) * 3.5, degats: 'force', seul: true }),
  Thunderwave: (n) => ({ nom: 'Vague tonnante', icone: 'sonic-boom', ...jds('con', D(1 + n, 8), 'tonnerre') }), Moonbeam: (n) => ({ nom: 'Rayon de lune', icone: 'moon', ...jds('con', D(n, 10), 'radiant', { seul: true }) }),
  'Wall of Fire': (n) => ({ nom: 'Mur de feu', icone: 'fire-wave', ...jds('dex', D(1 + n, 8), 'feu') }), 'Spirit Guardians': (n) => ({ nom: 'Esprits gardiens', icone: 'ghost', ...jds('sag', D(n, 8), 'necrotique') }),
  'Wall of Ice': (n) => ({ nom: 'Mur de glace', icone: 'ice-spear', ...jds('dex', D(4 + n, 6) , 'froid') }), Web: () => ({ nom: 'Toile d’araignée', icone: 'spider-web', carac: 'dex', etat: 'entrave' }), 'Faerie Fire': () => ({ nom: 'Lueurs féeriques', icone: 'moon', carac: 'dex', etat: 'vise' }),
  'Spiritual Weapon': (n) => ({ nom: 'Arme spirituelle', icone: 'spinning-sword', attaque: 1, des: D(n - 1, 8) + 3, degats: 'force' }),
  'Hold Person': () => ({ nom: 'Immobilisation de personne', icone: 'imprisoned', carac: 'sag', etat: 'entrave', duree: 2, seul: true }), 'Hold Monster': () => ({ nom: 'Immobilisation de monstre', icone: 'imprisoned', carac: 'sag', etat: 'entrave', duree: 2, seul: true }),
  Fear: () => ({ nom: 'Terreur', icone: 'evil-eyes', carac: 'sag', etat: 'effraye', duree: 2 }), Command: () => ({ nom: 'Injonction', icone: 'sonic-screech', carac: 'sag', etat: 'aTerre', seul: true }), 'Hypnotic Pattern': () => ({ nom: 'Motif hypnotique', icone: 'psychic-waves', carac: 'sag', etat: 'entrave', charme: true }),
  Confusion: () => ({ nom: 'Confusion', icone: 'psychic-waves', carac: 'sag', etat: 'effraye', duree: 2 }), Entangle: () => ({ nom: 'Enchevêtrement', icone: 'curled-tentacle', carac: 'for', etat: 'entrave' }), Sleep: () => ({ nom: 'Sommeil', icone: 'night-sleep', carac: 'sag', etat: 'entrave' }),
  'Power Word Stun': () => ({ nom: 'Mot de pouvoir étourdissant', icone: 'psychic-waves', carac: 'con', etat: 'entrave', duree: 2, seul: true }), 'Charm Person': () => ({ nom: 'Charme-personne', icone: 'evil-eyes', carac: 'sag', etat: 'gene', charme: true, seul: true }), 'Charm Monster': () => ({ nom: 'Charme-monstre', icone: 'evil-eyes', carac: 'sag', etat: 'gene', charme: true, seul: true }),
  'Dominate Person': () => ({ nom: 'Domination', icone: 'evil-eyes', carac: 'sag', etat: 'entrave', duree: 2, charme: true, seul: true }), Telekinesis: () => ({ nom: 'Télékinésie', icone: 'psychic-waves', carac: 'for', etat: 'entrave', seul: true }),
  Bless: () => ({ nom: 'Bénédiction', icone: 'prayer', soutien: 'beni', actionBonus: true }), 'Misty Step': () => ({ nom: 'Pas brumeux', icone: 'teleport', rang: 'change', actionBonus: true }),
  Darkness: () => ({ nom: 'Ténèbres', icone: 'moon-bats', zone: 'voile' }), 'Fog Cloud': () => ({ nom: 'Nappe de brouillard', icone: 'fog', zone: 'voile' }),
  // Sorts de protection : joués par le moteur seulement s'ils servent (voir `protectionUtile` dans combat.ts). `protege`, `leve` et `dissipe` sont décrits dans types.ts.
  Sanctuary: () => ({ nom: 'Sanctuaire', icone: 'angel-wings', protege: 'sanctuaire' }), 'Mirror Image': () => ({ nom: 'Image miroir', icone: 'backup', protege: 'mirage' }), 'Mind Blank': () => ({ nom: 'Esprit impénétrable', icone: 'brain', protege: 'esprit' }),
  // Les états levés sont ceux que les cartes du jeu lèvent (`sorts.ts`).
  'Lesser Restoration': () => ({ nom: 'Restauration partielle', icone: 'bandaged', leve: { etats: ['aveugle', 'paralyse', 'empoisonne', 'entrave'] } }), 'Greater Restoration': () => ({ nom: 'Restauration suprême', icone: 'health-potion', leve: { etats: ['aveugle', 'paralyse', 'empoisonne', 'entrave', 'effraye', 'gene', 'aTerre'] } }),
  'Dispel Magic': () => ({ nom: 'Dissipation de la magie', icone: 'cancel', dissipe: true }),
  'Dispel Evil and Good': () => ({ nom: 'Dissipation du Mal et du Bien', icone: 'sun-priest', leve: { etats: ['effraye', 'fascine', 'domine'] } }), 'Calm Emotions': () => ({ nom: 'Apaisement des émotions', icone: 'peace-dove', leve: { etats: ['effraye', 'fascine'], tous: true } }),
  'Cure Wounds': (n) => ({ nom: 'Soins', icone: 'healing', soin: D(2 * n, 8) + 4 }), 'Healing Word': (n) => ({ nom: 'Mot de guérison', icone: 'healing', soin: D(2 * n, 4) + 3 }),
}
const NIVEAUX = srd.spell.reduce((t, s) => ({ ...t, [s.name]: s.level }), {})
/** Sorts de combat que les monstres du jeu ne lancent pas : relevés comme simplifiés. Les autres ne servent pas dans un combat. */
const SORTS_OMIS = ['Shield', 'Invisibility', 'Greater Invisibility', 'Banishment', 'Slow']
// Shapechange et Major Image ne sont plus ici : ils sont retirés avec leur raison (RAISONS_SANS_USAGE, monstres-noms.mjs).
/**
 * Sorts retirés de `simplifie` parce qu'ils ne servent à rien dans un combat contre des héros : la raison de chacun (voir docs/combat-cartes.md).
 * « Animate Dead » n'est pas ici pour un monstre converti : seuls la liche et le seigneur momie le lancent, et leurs phases (monstres.ts) le jouent.
 */
const SORTS_SANS_USAGE = {
  Fly: 'le combat se joue sur deux rangs, avant et arrière : voler ne change ni la portée ni les cibles',
  'Gaseous Form': 'le lanceur y perd ses attaques, et les héros n’ont rien à lui faire de plus à la vapeur',
  'Wind Walk': 'sort de déplacement sur de longues distances, sans effet sur un combat à deux rangs',
  'Dimension Door': 'téléportation sur une longue distance : le jeu a déjà le changement de rang du Pas brumeux',
  'Control Water': 'agit sur une étendue d’eau : le terrain d’un combat n’en a pas',
  Resurrection: 'dure une heure à lancer : impossible en plein combat',
  'Create Undead': 'dure une minute à lancer et ne s’emploie que la nuit : impossible en plein combat',
  'Protection from Evil and Good': 'protège contre les aberrations, célestes, élémentaires, fées, fiélons et morts-vivants : les héros sont humanoïdes, aucune de leurs attaques n’est visée',
  'Magic Circle': 'même protection, contre les mêmes types de créatures : aucune attaque de héros n’est visée',
  'Animate Dead': 'joué par les phases de la liche et du seigneur momie, sans que le sort soit lancé comme une attaque',
}

function sortsDe(m, omis, p) {
  const r = []
  // « même caractéristique que Spellcasting » : le DD est celui du bloc principal.
  const principal = (m.spellcasting ?? []).map((s) => clair(s.headerEntries)).find((t) => /save (?:DC )?\d+|DC \d+/.test(t)) ?? ''
  for (const s of m.spellcasting ?? []) {
    const propre = clair(s.headerEntries)
    const texte = /\d/.test(propre) ? propre : principal
    // Sans DD écrit : 8 + caractéristique d'incantation + maîtrise.
    const fp = Number(typeof m.cr === 'string' ? m.cr : m.cr.cr) || 0
    const dd = Number(texte.match(/save (?:DC )?(\d+)/)?.[1] ?? 8 + Math.floor((m[s.ability] - 10) / 2) + Math.max(2, Math.ceil(fp / 4) + 1))
    const bonus = Number(texte.match(/\+(\d+) to hit/)?.[1] ?? dd - 8)
    const listes = [...(s.will ?? []).map((x) => [x, undefined]), ...Object.entries(s.daily ?? {}).flatMap(([n, l]) => l.map((x) => [x, Number(n[0])])), ...Object.entries(s.restLong ?? {}).flatMap(([n, l]) => l.map((x) => [x, Number(n[0])])), ...Object.entries(s.recharge ?? {}).flatMap(([n, l]) => l.map((x) => [x, undefined, (7 - Number(n)) / 6]))]
    // Un bloc « 3/Day » nommé (Divine Aid) compte ses usages pour tous ses sorts ensemble ; « 1/Day Each » (1e) les compte sort par sort.
    const reserve = !/^Spellcasting/.test(s.name) && Object.keys(s.daily ?? {}).some((n) => !n.endsWith('e')) && listes.length > 1 ? nomCourt(s.name) : undefined
    for (const [entree, parJour, recharge] of listes) {
      // « Recharge after a Short or Long Rest » : une fois par combat.
      const fois = parJour ?? (/Recharge after a/.test(s.name) ? 1 : undefined)
      const ecrit = clair(typeof entree === 'string' ? entree : entree.entry)
      const nom = ecrit.replace(/ \(.*/, '')
      const niveau = Number(ecrit.match(/level (\d) version/)?.[1] ?? NIVEAUX[nom])
      // Contresort : une réaction du monstre, pas une attaque ; le DD et les usages sont ceux du bloc.
      if (nom === 'Counterspell') { p.contresort = { dd, ...(fois && { fois }) }; continue }
      if (!SORTS[nom]) { if (SORTS_OMIS.includes(nom)) omis.add(nom); continue }
      if (!dd) throw new Error(`DD introuvable : ${m.name}, ${texte}`)
      r.push({ ...formeSort(nom, niveau, dd, bonus, fois, recharge, s.displayAs === 'bonus'), ...(reserve && { reserve }) })
    }
  }
  return r
}

/** Un sort de la table `SORTS`, sous la forme d'une attaque de monstre. */
function formeSort(nom, niveau, dd, bonus, fois, recharge, enBonus = false) {
  const x = SORTS[nom](niveau)
  const commun = { srd: nom, nom: x.nom, icone: x.icone, magie: true, niveau, ...(fois && { fois }) }
  // Bénédiction, Pas brumeux, ténèbres et nuage : un effet sans dégâts, joué par le moteur (en action bonus : les deux premiers, et le bloc « bonus » du SRD).
  if (x.soutien || x.rang || x.zone) return { ...commun, type: 'soutien', nombre: 1, bonus: 0, des: 0, plus: 0, ...(x.soutien && { soutien: x.soutien }), ...(x.rang && { rang: x.rang }), ...(x.zone && { zone: x.zone }), ...((x.actionBonus || enBonus) && { actionBonus: true }), ...(recharge && { recharge }) }
  if (x.soin) return { ...commun, type: 'soutien', nombre: 1, bonus: 0, des: x.soin, plus: 0 }
  // Sorts de protection : un effet sans dégâts, joué par le moteur seulement s'il sert.
  if (x.protege || x.leve || x.dissipe) return { ...commun, type: 'soutien', nombre: 1, bonus: 0, des: 0, plus: 0, ...(x.protege && { protege: x.protege }), ...(x.leve && { leve: x.leve }), ...(x.dissipe && { dissipe: true }), ...(enBonus && { actionBonus: true }), ...(recharge && { recharge }) }
  if (x.attaque) return { ...commun, type: 'distance', nombre: x.attaque, bonus, des: x.des, plus: 0, element: { degats: x.degats }, ...(x.etat && { surTouche: { etat: x.etat, duree: 1 } }) }
  return { ...commun, type: 'souffle', nombre: 1, bonus: 0, des: x.des ?? 0, plus: 0, ...(x.degats && { element: { ...(x.part && { des: x.part }), degats: x.degats } }), ...(x.carac && { sauvegarde: { carac: x.carac, dd } }), ...(x.seul && { seul: true }), ...(x.etat && { surTouche: { etat: x.etat, duree: ['aTerre', 'gene'].includes(x.etat) ? null : (x.duree ?? 1), ...(x.charme && { charme: true }) } }), ...(recharge ? { recharge } : !x.des && !fois && { recharge: 1 / 3 }) }
}

/** DD et bonus d'attaque du premier bloc d'incantation (même calcul que `sortsDe`). */
function incantation(m) {
  const s = (m.spellcasting ?? [])[0]
  if (!s) return undefined
  const texte = clair(s.headerEntries)
  const fp = Number(typeof m.cr === 'string' ? m.cr : m.cr.cr) || 0
  const dd = Number(texte.match(/save (?:DC )?(\d+)/)?.[1] ?? 8 + Math.floor((m[s.ability] - 10) / 2) + Math.max(2, Math.ceil(fp / 4) + 1))
  return { dd, bonus: Number(texte.match(/\+(\d+) to hit/)?.[1] ?? dd - 8) }
}

/**
 * Actions légendaires du SRD que le jeu sait jouer : une attaque du monstre, un sort de la table `SORTS`, un soin.
 * Renvoie `actions` et, pour chaque action sans équivalent, sa raison.
 */
function actionsLegendaires(m, attaques, simples) {
  const actions = []
  const manques = []
  for (const x of m.legendary) {
    const srdNom = nomCourt(x.name)
    const texte = clair(x.entries)
    const unParTour = /can't take this action again/.test(texte)
    const fr = LEGENDAIRES[srdNom]
    const nom = fr ?? srdNom
    const sort = texte.match(/cast ([A-Z][\w' ]*?)(?: \(level (\d) version\))?(?: on itself)?[.,]/)
    const attaque = texte.match(/makes? (?:one|two) ([\w ]+?) attack/)
    const soin = texte.match(/regains (\d+) \(/)
    const garde = (a) => actions.push({ nom, srd: srdNom, ...a, ...((unParTour || a.sort?.magie) && { unParTour: true }) })
    // Bouclier scintillant : des PV temporaires et de la CA en plus pour le monstre ou un allié, jusqu'à la fin de son prochain tour.
    const bouclier = srdNom === 'Shimmering Shield' && texte.match(/gains (\d+) \(\d+d\d+\) Temporary Hit Points, and its AC increases by (\d+) until the end of the \w+'s next turn/)
    if (bouclier && fr) garde({ bouclier: { pv: Number(bouclier[1]), ca: Number(bouclier[2]) } })
    // « Utilise Vol de souvenirs et regagne 5 PV » : l'attaque nommée, sur un héros tenu, puis le soin.
    else if (soin && /Charmed or Grappled/.test(texte) && fr) {
      const { poids: _, ensuite: __, ...a } = attaques.find((x) => x.srd === texte.match(/uses ([A-Z][\w ]+?) and/)[1])
      garde({ sort: { ...a, tenu: true, poids: 1 }, soin: { des: Number(soin[1]), plus: 0 }, sans: 'charmeOuAgrippe' })
    } else if (fr && /cast Invisibility on itself/.test(texte)) garde({ etat: 'invisible' })
    else if (sort && SORTS[sort[1]] && incantation(m) && fr) {
      const { dd, bonus } = incantation(m)
      const niveau = Number(sort[2] ?? NIVEAUX[sort[1]])
      garde({ sort: formeSort(sort[1], niveau, dd, bonus) })
    } else if (sort) manques.push(`${srdNom} : le sort ${sort[1]} n'est pas joué par le jeu`)
    else if (attaque && fr) {
      const noms = attaque[1].split(' or ')
      const unique = noms.map((n) => attaques.findIndex((a) => a.srd === n && a.nombre === 1)).find((i) => i >= 0)
      const simple = noms.map((n) => simples.find((a) => a.srd === n)).find(Boolean)
      if (unique !== undefined) garde({ attaque: unique })
      else if (simple) garde({ sort: { ...simple, poids: 1 } })
      else manques.push(`${srdNom} : l'attaque ${attaque[1]} n'existe pas dans le jeu`)
    } else if (fr && /^The \w+ uses [A-Z][\w' -]+\.$/.test(texte) && attaques.some((a) => a.srd === texte.match(/uses ([^.]+)\./)[1])) garde({ attaque: attaques.findIndex((a) => a.srd === texte.match(/uses ([^.]+)\./)[1]) })
    else if (fr && /SAVE:/.test(texte)) garde({ sort: { ...pouvoir(srdNom, texte.slice(texte.indexOf('SAVE:')), '', new Set()) ?? { nom: fr, icone: icone(srdNom, 'souffle'), type: 'souffle', nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: CARACS[texte.match(/SAVE:(\w+)/)[1]], dd: Number(texte.match(/SAVE:\w+ (\d+)/)[1]) }, seul: true }, ...ETATS_LEGENDAIRES[srdNom], poids: 1 } })
    // L'onde de choc de la tarrasque : tout un rang à terre, sans sauvegarde.
    else if (fr && /shock wave/.test(texte)) garde({ sort: { nom: fr, icone: 'earth-crack', type: 'souffle', nombre: 1, bonus: 0, des: 0, plus: 0, surTouche: { etat: 'aTerre', duree: null }, poids: 1 } })
    else manques.push(`${srdNom} : ${fr ? 'effet' : 'action'} sans équivalent dans le jeu (${/SAVE:/.test(texte) ? 'sauvegarde avec effet propre' : /teleport|moves|fly/i.test(texte) ? 'déplacement' : 'effet propre'})`)
  }
  return { actions, manques }
}

// ---------- Attaques multiples ----------

const NOMBRES = { one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, once: 1, twice: 2 }
const NB = '(one|two|three|four|five|six)'
const degatsDe = (a) => (a.des + a.plus) * a.nombre

/** Réunit plusieurs attaques d'un même tour : leur nombre, et la moyenne de leurs chiffres. */
function reunir(liste) {
  const n = liste.reduce((s, a) => s + a.nombre, 0)
  const moy = (f) => Math.round((liste.reduce((s, a) => s + f(a) * a.nombre, 0) / n) * 100) / 100
  const elements = {}
  for (const a of liste) if (a.element) elements[a.element.degats] = (elements[a.element.degats] ?? 0) + (a.element.des ?? a.des) * a.nombre
  const principal = Object.entries(elements).sort((a, b) => b[1] - a[1])[0]?.[0]
  const part = Object.values(elements).reduce((a, b) => a + b, 0) / n
  const noms = [...new Set(liste.map((a) => a.nom))]
  const { element: _, surTouche: __, si: ___, siAvantage: ____, prise: _____, drain: ______, sansSoin: _______, lycanthropie: ________, rongeArmure: _________, aussi: __________, ...premiere } = liste[0]
  const etat = liste.map((a) => a.surTouche).find(Boolean)
  const aussi = liste.map((a) => a.aussi).find(Boolean)
  const lycanthropie = liste.map((a) => a.lycanthropie).find(Boolean)
  const rongeArmure = liste.some((a) => a.rongeArmure)
  const prise = liste.map((a) => a.prise).find(Boolean)
  const drain = liste.map((a) => a.drain).find(Boolean)
  const sansSoin = liste.some((a) => a.sansSoin)
  // Conditions du SRD : l'élan ne sert qu'au premier coup, il garde donc sa valeur ; les autres se moyennent sur les coups.
  const quands = [...new Set(liste.flatMap((a) => (a.si ?? []).map((s) => s.quand)))]
  const si = quands.map((quand) => {
    const ceux = liste.flatMap((a) => (a.si ?? []).filter((s) => s.quand === quand).map((s) => ({ ...s, nombre: a.nombre })))
    return quand === 'elan' ? ceux[0] : { quand, des: Math.round((ceux.reduce((s, x) => s + x.des * x.nombre, 0) / n) * 100) / 100 }
  }).map(({ nombre: _n, ...s }) => s)
  const siAvantage = Math.round(moy((a) => a.siAvantage ?? 0) * 100) / 100
  return { ...premiere, compose: liste.map((a) => a.srd), nom: noms.map((x, i) => (i ? x[0].toLowerCase() + x.slice(1) : x)).reduce((a, b, i) => a + (i === noms.length - 1 ? ' et ' : ', ') + b), nombre: n, bonus: Math.round(moy((a) => a.bonus)), des: moy((a) => a.des), plus: moy((a) => a.plus), ...(principal && { element: part >= moy((a) => a.des) ? { degats: principal } : { des: Math.round(part * 100) / 100, degats: principal } }), ...(etat && { surTouche: etat }), ...(aussi && { aussi }), ...(prise && { prise }), ...(drain && { drain }), ...(sansSoin && { sansSoin }), ...(lycanthropie && { lycanthropie }), ...(rongeArmure && { rongeArmure }), ...(si.length && { si }), ...(siAvantage && { siAvantage }) }
}

/** Attaques de remplacement données dans la phrase d'après : « It can replace one attack with a Tail attack ». */
const suivantes = (texte, phrase) => [...(texte.split(phrase)[1] ?? '').matchAll(/^\. It can replace (?:one|any) attacks? with (?:an?|one) ([A-Z][\w' ]*?) attack/g)].map((x) => x[1])

function attaquesMultiples(texte, attaques, tetes) {
  const formes = (nom, type) => attaques.filter((a) => a.srd === nom && (!type || a.type === type))
  const noms = [...new Set(attaques.map((a) => a.srd))].sort((a, b) => b.length - a.length)
  const r = []
  for (const phrase of texte.split(/\. |, or it makes | or it makes /)) {
    const option = phrase.replace(/(?:,? and |^).{0,30}can (?:replace|use).*$/, '')
    if (/as many Bite attacks/.test(option)) { r.push({ ...formes('Bite')[0], nombre: tetes }); continue }
    let m = option.match(new RegExp(`${NB} (?:other )?attacks, using (.*?) in any combination`))
    const melange = m && noms.filter((n) => m[2].split(/, or |, and |, | or | and /).includes(n))
    const listees = [...option.replace(m?.[0] ?? '', '').matchAll(new RegExp(`${NB} ([A-Z][\\w' ]*?)(?: or ([A-Z][\\w' ]*?))? attacks?`, 'g'))].map((x) => [NOMBRES[x[1]], [x[2], x[3]].filter(Boolean)])
    if (m) listees.push([NOMBRES[m[1]], melange])
    if (!listees.length) continue
    // Une combinaison par portée : tout en mêlée, ou tout à distance.
    for (const type of ['melee', 'distance']) {
      const choix = listees.map(([n, l]) => l.flatMap((x) => formes(x, type)).sort((a, b) => degatsDe(b) - degatsDe(a)).slice(0, 1).map((a) => ({ ...a, nombre: n }))[0])
      if (choix.every(Boolean)) {
        r.push(reunir(choix))
        // Une attaque à effet qui peut en remplacer une autre donne une seconde combinaison.
        const remplace = [...phrase.matchAll(/replace (?:one|any) attacks? with (?:an?|one) ([A-Z][\w' ]*?) attack/g)].map((x) => x[1])
        const autres = [...new Set([...(melange ?? []), ...remplace, ...suivantes(texte, phrase)])].flatMap((x) => formes(x, type)).filter((a) => aUnEffet(a) && !choix.some((c) => c.srd === a.srd))
        for (const a of autres) {
          const i = choix.findLastIndex((c) => c.nombre > 1)
          r.push(i < 0 ? reunir([...choix.slice(0, -1), { ...a, nombre: 1 }]) : reunir([...choix.map((c, j) => (j === i ? { ...c, nombre: c.nombre - 1 } : c)), { ...a, nombre: 1 }]))
        }
      }
      else if (type === 'melee' && choix.some(Boolean)) r.push(reunir(listees.map(([n, l], i) => choix[i] ?? { ...l.flatMap((x) => formes(x))[0], nombre: n }).filter((x) => x.srd)))
    }
  }
  return r
}

// ---------- Un monstre ----------

function dommages(liste) {
  const l = (liste ?? []).flatMap((x) => (typeof x === 'string' ? [x] : x.cond || x.special ? [] : (x.immune ?? x.resist ?? x.vulnerable ?? [])))
  const types = l.filter((x) => DEGATS[x])
  const physiques = ['bludgeoning', 'piercing', 'slashing'].filter((x) => types.includes(x))
  return [...new Set([...types.filter((x) => !physiques.includes(x)).map((x) => DEGATS[x]), ...(physiques.includes('bludgeoning') ? ['contondant'] : []), ...(physiques.includes('piercing') && physiques.includes('slashing') ? ['arme'] : [])])]
}

function profil(m) {
  const srd = nomSrd(m)
  if (!NOMS[srd]) throw new Error(`Monstre sans nom français : ${srd}`)
  const omis = new Set()
  const tient = tientUn(m)
  const cr = typeof m.cr === 'string' ? m.cr : m.cr.cr
  const mod = (c) => Math.floor((m[c] - 10) / 2)
  const sauvegardes = Object.fromEntries(Object.entries(CARACS).map(([en, fr]) => [fr, m.save?.[en] ? Number(m.save[en]) : mod(en)]))
  const p = {
    id: srd.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-'), srd, nom: NOMS[srd].nom, icone: NOMS[srd].icone, ca: typeof m.ac[0] === 'number' ? m.ac[0] : m.ac[0].ac, pv: m.hp.average, xp: XP[cr], fp: cr, rang: 'avant', ...(!['T', 'S', 'M'].includes(m.size[0]) && { grand: true }),
    type: TYPES[typeof m.type === 'string' ? m.type : m.type.type ?? 'fey'] ?? TYPES[m.type.type?.choose?.[0]], sauvegardes, immunites: dommages(m.immune), resistances: dommages(m.resist), vulnerabilites: dommages(m.vulnerable),
    immunitesEtats: [...new Set((m.conditionImmune ?? []).flatMap((x) => (typeof x === 'string' ? ETATS_IMMUNISES[x] : [])))],
  }
  let dechainement
  for (const t of m.trait ?? []) {
    const nom = nomCourt(t.name)
    const texte = clair(t.entries)
    if (/Magic Resistance$/.test(nom)) p.resistanceMagie = true
    else if (nom === 'Legendary Resistance') p.volontes = Number(t.name.match(/(\d)\/Day/)[1])
    else if (nom === 'Pack Tactics') p.trait = 'meute'
    else if (nom === 'Undead Fortitude') p.trait = 'robuste'
    else if (nom === 'Regeneration' ) p.regeneration = Number(texte.match(/regains (\d+)/)[1])
    else if (nom === 'Invisibility') p.invisible = 'toujours'
    // Esquive : une sauvegarde de Dextérité réussie ne coûte rien, une ratée la moitié.
    else if (nom === 'Evasion' && /takes no damage if it succeeds on the save and only half damage if it fails/.test(texte)) p.esquive = true
    // Absorption : le coup de cet élément soigne le monstre ; il remplace l'immunité ou la résistance au même élément.
    else if (/^(Acid|Lightning|Fire) Absorption$/.test(nom) && /regains a number of Hit Points equal to the \w+ damage dealt/.test(texte)) {
      const type = DEGATS[nom.split(' ')[0].toLowerCase()]
      p.absorbe = [...(p.absorbe ?? []), type]
      for (const k of ['immunites', 'resistances', 'vulnerabilites']) p[k] = p[k].filter((x) => x !== type)
    }
    else if (['Fire Aura', 'Heat Aura', 'Barbed Hide', 'Corrosive Form'].includes(nom) && /\d+ \(\d+d\d+\)|\d+ \w+ damage/.test(texte)) {
      const d = degats(texte)
      p.epines = { des: d.des + d.plus, ...(d.element && { degats: d.element.degats }) }
      if (!d.element) p.epines.degats = 'arme'
      // Le pouding noir ronge aussi les armes : −1 pour toucher à chaque touche, jusqu'à −4 dans le jeu (le SRD détruit l'arme à −5).
      if (nom === 'Corrosive Form' && /nonmagical weapon takes a cumulative -1 penalty to attack rolls/i.test(texte)) p.rongeArmes = true
    }
    else if (nom === 'Corrosive Form' && /nonmagical weapon takes a cumulative -1 penalty to attack rolls/i.test(texte)) p.rongeArmes = true
    else if (/^Death (Burst|Throes)$/.test(nom)) { const d = pouvoir('Burst', texte, '', omis); delete d.srd; p.explosion = { ...d, icone: 'crowned-explosion', poids: 1 } }
    else if (/^(Bloodied Fury|Blood Frenzy|Bloodied Frenzy)$/.test(nom)) p.fureur = /doesn't have all its Hit Points/.test(texte) ? 'cible' : 'soi'
    else if (nom === 'Berserk') p.berserk = true
    // Carapace réfléchissante : Projectile magique et les sorts à jet d'attaque à distance ; 1d6, un 6 retourne le sort contre le lanceur.
    else if (nom === 'Reflective Carapace' && /On a 1-5, the \w+ is unaffected\. On a 6, the \w+ is unaffected and reflects the spell, turning the caster into the target/.test(texte)) p.carapace = true
    // Auras, regards et autorité : joués au début du tour des héros (voir `auras` dans combat.ts).
    else if (['Fear Aura', 'Vile Appearance', 'Gibbering'].includes(nom) && auraDe(nom, texte)) p.auras = [...(p.auras ?? []), auraDe(nom, texte)]
    else if (nom === 'Aura of Authority' && autoriteDe(texte)) p.autorite = autoriteDe(texte)
    // Forme floue : désavantage contre toute attaque, sauf si le monstre est neutralisé (Incapacitated).
    else if (nom === 'Blurred Form' && /Attack rolls against the \w+ are made with Disadvantage unless the \w+ has the Incapacitated condition/.test(texte)) p.flou = true
    // Aversion au feu : désavantage (attaques et jets de caractéristique) jusqu'à la fin de son prochain tour.
    else if (nom === 'Aversion to Fire' && /takes Fire damage, it has Disadvantage on attack rolls and ability checks until the end of its next turn/.test(texte)) p.aversionFeu = true
    // Colle : agrippé (DD de libération), jet de libération avec désavantage ; le jeu n'a que des héros de taille moyenne (« Huge or smaller »).
    else if (/^Adhesive/.test(nom) && /Grappled condition \(escape (?:DC )?(\d+)\)\. Ability checks made to escape this grapple have Disadvantage/.test(texte)) p.colle = { dd: Number(texte.match(/escape (?:DC )?(\d+)/)[1]) }
    // Têtes de l'hydre : autant de morsures, une tête perdue à 25 dégâts d'un seul tour, deux repoussées par tête morte (voir `blesserMonstre` et `finTourMonstre` dans combat.ts).
    else if (nom === 'Multiple Heads' && /has five heads\. Whenever the \w+ takes 25 damage or more on a single turn, one of its heads dies\. The \w+ dies if all its heads are dead\..*grows two heads for each of its heads that died since its last turn, unless it has taken Fire damage since its last turn\. The \w+ regains 20 Hit Points when it grows new heads/.test(texte)) p.tetes = 5
    // Têtes réactives : une réaction de plus par tête au-delà de la première, pour les attaques d'opportunité seulement.
    else if (nom === 'Reactive Heads' && /For each head the \w+ has beyond one, it gets an extra Reaction that can be used only for Opportunity Attacks?\./.test(texte)) continue
    else if (Object.hasOwn(RAISONS_SANS_USAGE, nom)) continue
    else if (nom === 'Rampage' && /^Immediately after dealing damage to a creature (?:that was|that is) already Bloodied.*makes one (\w+) attack\.?$/.test(texte)) dechainement = texte.match(/makes one (\w+) attack/)[1]
    else if (!SANS_USAGE.test(nom)) omis.add(nom)
  }
  const simples = []
  const pouvoirs = []
  let multiple
  let antennes
  for (const [genre, l] of [['action', m.action], ['bonus', m.bonus]]) for (const a of l ?? []) {
    const nom = nomCourt(a.name)
    const texte = clair(a.entries)
    if (nom === 'Multiattack') { multiple = texte; continue }
    // Antennes du rouilleur : un objet de métal non magique, armure ou arme, d'une créature au contact ; sauvegarde de Dextérité, −1 à la CA de l'armure ou aux jets d'attaque de l'arme.
    const ant = nom === 'Antennae' && texte.match(/targets one nonmagical metal object.{0,4}armor or a weapon.*SAVE:dex (?:DC )?(\d+).*takes a -1 penalty to the AC it offers \(armor\) or to its attack rolls \(weapon\)/)
    if (ant) { antennes = { dd: Number(ant[1]) }; continue }
    // Arbres animés (1 fois par jour : une fois par combat) : des monstres du même profil, sans cette capacité. Le jeu les joue au début du tour du monstre, sans lui coûter son attaque.
    const arbres = nom === 'Animate Trees' && texte.match(/animates up to (one|two|three|four) trees? it can see/)
    if (arbres) { p.arbres = { profil: p.id, nombre: { one: 1, two: 2, three: 3, four: 4 }[arbres[1]] }; continue }
    // Vol de vie : un héros à 0 PV que le monstre voit, sauvegarde de Constitution ; raté, il meurt et le monstre regagne des PV.
    const vol = nom === 'Consume Life' && genre === 'bonus' && texte.match(/SAVE:con (?:DC )?(\d+),[^.]*that has 0 Hit Points\. FAIL: The target dies, and the \w+ regains \d+ \((\d+)d(\d+)\) Hit Points/)
    if (vol) { p.consomme = { dd: Number(vol[1]), des: Number(vol[2]), faces: Number(vol[3]) }; continue }
    // Disparition : invisible tant que la concentration dure, jusqu'à une attaque ou au vol de vie.
    if (nom === 'Vanish' && genre === 'bonus' && /Invisible condition until the \w+'s Concentration ends on this effect, which ends early immediately after the \w+ makes an attack roll or uses Consume Life/.test(texte)) { p.disparition = true; continue }
    // Fuite agile : se cacher (action bonus, DD 15 de l'action Se cacher). Se désengager et foncer ne servent pas : le jeu n'a pas de déplacement libre.
    if (genre === 'bonus' && /^(Nimble Escape|Cunning Action)$/.test(nom) && /\bHide\b/.test(texte)) { p.cache = { dd: 15, bonus: m.skill?.stealth ? Number(m.skill.stealth) : mod('dex') }; continue }
    // Discrétion de l'ombre : l'action Se cacher (DD 15) en action bonus, seulement dans la pénombre ou les ténèbres (un rang voilé dans le jeu).
    if (genre === 'bonus' && nom === 'Shadow Stealth' && /takes the Hide action/.test(texte)) { p.cache = { dd: 15, bonus: m.skill?.stealth ? Number(m.skill.stealth) : mod('dex'), tenebres: true }; continue }
    // Aura de ténèbres (1 fois par jour) : les Ténèbres du jeu, une fois par combat. Le monstre y voit s'il a la vision aveugle (la mante obscure, « Blindsight 60 ft. » dans le SRD), pas les héros.
    if (nom === 'Darkness Aura' && /Magical Darkness fills a 15-foot Emanation (?:\[Area of Effect\] )?originating from the \w+\. This effect lasts while the \w+ maintains Concentration/.test(texte)) {
      const voit = ['Darkmantle'].includes(srd)
      pouvoirs.push({ ...formeSort('Darkness', 2, 0, 0, 1), srd: nom, nom: traduire(nom), ...(voit && { voitTout: true }) })
      continue
    }
    // Avalement : un héros déjà agrippé, un seul à la fois.
    if (nom === 'Swallow') { const s = avalement(nom, texte); if (s) pouvoirs.push(s); else omis.add(nom); continue }
    // Déchaînement (1 fois par jour : une fois par combat) : un coup de plus de l'attaque nommée.
    if (nom === 'Rampage' && /^Immediately after dealing damage to a creature (?:that was|that is) already Bloodied.*makes one (\w+) attack\.?$/.test(texte)) { dechainement = texte.match(/makes one (\w+) attack/)[1]; continue }
    // Le requin et le piranha mordent mieux une proie blessée ; les autres avantages de ce genre ne sont pas joués.
    if (/with Advantage if the target doesn't have all its Hit Points/.test(texte)) p.fureur = 'cible'
    // « Avantage si la cible est agrippée par lui » : un héros agrippé est entravé, et le jeu donne déjà l'avantage contre un héros entravé.
    else if (/ATK:[^.]*with Advantage if(?! the target is Grappled)/.test(texte)) omis.add('Advantage')
    const jets = jetDAttaque(nom, texte, omis, tient)
    if (jets && /damage if the \w+ had Advantage on the attack roll/.test(texte) && !jets.some((j) => j.siAvantage)) omis.add('Advantage')
    const x = jets ? undefined : ATTAQUES[nom] ? pouvoir(nom, texte, a.name, omis, tient) : undefined
    if (/First Roar/.test(texte)) for (const rugit of texte.split(/(?:First|Second|Third) Roar\. /).slice(1)) pouvoirs.push({ ...pouvoir(nom, rugit, '', omis), recharge: undefined, fois: 1 })
    else if (jets) simples.push(...jets)
    else if (x) pouvoirs.push(x)
    else if (nom === 'Charm' && /Dominate Person/.test(texte)) pouvoirs.push({ srd: 'Dominate Person', ...SORTS['Dominate Person'](8), type: 'souffle', magie: true, niveau: 8, nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: 'sag', dd: 15 }, seul: true, surTouche: { etat: 'entrave', duree: 2, charme: true }, recharge: 1 / 3, carac: undefined, etat: undefined, duree: undefined })
    else if (nom === 'Spellcasting' || SANS_USAGE.test(nom) || Object.hasOwn(RAISONS_SANS_USAGE, nom)) continue
    else omis.add(nom)
  }
  for (const r of m.reaction ?? []) {
    const parade = nomCourt(r.name) === 'Parry' && clair(r.entries).match(/adds (\d) to its AC/)
    // Riposte : la même parade, et si le coup rate, un coup de l'attaque nommée contre l'attaquant (valeurs de cette attaque).
    const riposte = nomCourt(r.name) === 'Riposte' && clair(r.entries).match(/adds (\d) to its AC.*On a miss, the \w+ makes one (\w+) attack/)
    const coup = riposte && simples.find((a) => a.srd === riposte[2] && a.type === 'melee')
    const corrosion = nomCourt(r.name) === 'Mind Corrosion' && clair(r.entries).match(/The triggering creature takes (\d+) \(([^)]*)\) Psychic damage/)
    // Division : un coup tranchant ou de foudre, ou le passage à la moitié des PV, partage le monstre debout (10 PV ou plus) en deux.
    // Chaque moitié est d'une taille de moins : grande, puis moyenne, puis petite, qui ne se divise plus (deux fois au plus).
    const division = nomCourt(r.name) === 'Split' && clair(r.entries).match(/is Large or Medium and has (\d+)\+ Hit Points, it becomes Bloodied or is subjected to Lightning or Slashing damage/)
    // Redirection : le chef échange sa place avec un allié Petit ou Moyen voisin, qui devient la cible.
    const redirige = nomCourt(r.name) === 'Redirect Attack' && /makes an attack roll against it\..*chooses a Small or Medium ally within 5 feet of itself\. The \w+ and that ally swap places, and the ally becomes the target of the attack instead/.test(clair(r.entries))
    // Déviation : un tir qui touche et fait des dégâts contondants, perforants ou tranchants ; la réduction tombée à 0, une sauvegarde de Dextérité renvoie de la force.
    const devie = nomCourt(r.name) === 'Deflect Missile' && clair(r.entries).match(/hit by a ranged attack roll and takes Bludgeoning, Piercing, or Slashing damage from it\..*reduces the damage it takes from the attack by (\d+) \(1d10 \+ \d+\), and if that damage is reduced to 0.*SAVE:dex DC (\d+), one creature the \w+ can see within 60 feet\. FAIL: (\d+) \(1d10 \+ \d+\) Force damage/)
    // Poursuite : un héros finit son déplacement ; le monstre se téléporte près de lui (à l'avant, s'il est à l'arrière).
    const poursuite = nomCourt(r.name) === 'Pursuit' && /Another creature the \w+ can see ends its move within \d+ feet of the \w+\..*destination space must be within 10 feet of the triggering creature/.test(clair(r.entries))
    // Éclair d'ingéniosité : +2 à un jet de sauvegarde de lui-même ou d'un allié, 2 fois par jour (deux fois par combat).
    const ingenieux = nomCourt(r.name) === 'Burst of Ingenuity' && clair(r.entries).match(/The \w+ or another creature within 30 feet makes an ability check or a saving throw\..*adds (\d+) to the roll/)
    if (poursuite) { p.poursuite = true; continue }
    // Antennes réflexes : un jet d'attaque le touche, il utilise Antennae.
    if (nomCourt(r.name) === 'Reflexive Antennae' && /An attack roll hits the \w+ \w+\..*The \w+ \w+ uses Antennae\.$/.test(clair(r.entries))) { p.antennesReflexes = true; continue }
    if (ingenieux) { p.ingeniosite = { bonus: Number(ingenieux[1]), fois: Number(r.name.match(/\((\d)\/Day\)/)?.[1] ?? 1) }; continue }
    const regard = nomCourt(r.name) === 'Unnerving Gaze' && auraDe('Unnerving Gaze', clair(r.entries), true)
    if (regard) p.auras = [...(p.auras ?? []), regard]
    else if (redirige) p.redirige = true
    // Protection : +5 à la CA du porteur de l'amulette, quand un jet d'attaque le touche.
    else if (nomCourt(r.name) === 'Protection' && /attack roll hits the wearer of the \w+'s amulet while the wearer is within 5 feet of the \w+\..*gains a \+5 bonus to AC, including against the triggering attack/.test(clair(r.entries))) p.protection = true
    else if (devie) p.detourne = { reduit: Number(devie[1]), dd: Number(devie[2]), force: Number(devie[3]), recharge: (7 - Number(r.name.match(/@recharge (\d)/)?.[1] ?? 6)) / 6 }
    else if (Object.hasOwn(RAISONS_SANS_USAGE, nomCourt(r.name))) continue
    else if (corrosion) p.corrosionMentale = valeur(corrosion[1], corrosion[2])
    else if (division) p.divise = { seuil: Number(division[1]), types: ['tranchant', 'foudre'], fois: 2 }
    else if (parade) p.parade = Number(parade[1])
    else if (coup) Object.assign(p, { parade: Number(riposte[1]), riposte: { nom: coup.nom, bonus: coup.bonus, des: coup.des, plus: coup.plus } })
    else omis.add(nomCourt(r.name))
  }
  const groupees = multiple ? attaquesMultiples(multiple, simples, 5) : []
  if (multiple && !groupees.length) omis.add('Multiattack')
  const sorts = sortsDe(m, omis, p)
  // Une attaque déjà comprise dans une attaque multiple au moins aussi forte ne sert plus seule.
  // De deux attaques multiples pareilles, la plus forte reste.
  const meilleures = groupees.filter((g) => !groupees.some((x) => x !== g && x.type === g.type && x.nom === g.nom && x.nombre > g.nombre))
  const seules = simples.filter((a) => !groupees.some((g) => g.type === a.type && degatsDe(g) >= degatsDe(a)))
  let attaques = [...meilleures, ...seules]
  const meilleure = (type) => Math.max(0, ...attaques.filter((a) => a.type === type).map(degatsDe))
  // Au contact, une attaque nettement plus faible que la meilleure n'est pas un choix.
  attaques = attaques.filter((a) => a.type !== 'melee' || degatsDe(a) >= meilleure('melee') * 0.6 || aUnEffet(a))
  // Un monstre qui sait se rendre invisible commence le combat ainsi ; son premier coup le révèle.
  for (const x of ['Invisibility', 'Greater Invisibility']) if (omis.delete(x)) p.invisible = 'debut'
  if (omis.delete('Shield')) Object.assign(p, { parade: 5, bouclier: true })
  for (const a of simples) if (aUnEffet(a) && !attaques.some((x) => (x.compose ?? [x.srd]).includes(a.srd))) omis.add(a.srd)
  // Les sorts d'effet (bénédiction, pas brumeux, ténèbres, nuage, puis les sorts de protection) viennent en dernier : les numéros d'attaque d'un combat enregistré ne bougent pas.
  const effet = (a) => (a.protege || a.leve || a.dissipe ? 2 : a.soutien || a.rang || a.zone ? 1 : 0)
  const fortes = [...pouvoirs, ...sorts.toSorted((a, b) => effet(a) - effet(b))]
  const max = Math.max(1, ...attaques.map(degatsDe))
  p.attaques = [
    ...attaques.sort((a, b) => Number(a.type !== 'melee') - Number(b.type !== 'melee') || degatsDe(b) - degatsDe(a)).map((a) => ({ ...a, poids: degatsDe(a) >= max * 0.8 ? 3 : 1 })),
    ...fortes.map((a) => ({ ...a, poids: a.type === 'souffle' && (a.recharge || a.fois) && a.des ? 4 : a.des && a.type !== 'soutien' && a.des * a.nombre < max * 0.6 ? 1 : 2 })),
  ]
  // Élan suivi d'un coup (l'allosaure : Claws puis Bite) : le numéro de l'attaque qui suit. Introuvable, la capacité reste notée.
  for (const a of p.attaques) for (const s of a.si ?? []) if (s.suiteSrd) {
    const i = p.attaques.findIndex((x) => x.srd === s.suiteSrd && x.type === 'melee')
    if (i >= 0) s.suite = i
    else omis.add('Charge')
    delete s.suiteSrd
  }
  // « Attaque et utilise X » : l'attaque est suivie du pouvoir dans la même manche (`puis`). Le pouvoir ne part jamais seul (`ensuite`).
  // Sans aucun des pouvoirs nommés dans la liste du monstre, la capacité reste notée.
  if (multiple && / and (?:uses|it uses|can use|casts)\b/.test(multiple.replace(/uses (?:Spellcasting to cast )?(?:Teleport|Shape-Shift)/g, ''))) {
    const nommes = (multiple.match(/ and (?:uses|it uses|can use|casts) ([^.]*)/)?.[1] ?? '').replace(/\b(?:either|if available|twice)\b/g, '').split(/,? or |, /).map((x) => x.trim()).filter(Boolean)
    const SYNONYMES = { Charm: 'Dominate Person' }
    const suite = p.attaques.flatMap((a, i) => (a.type === 'souffle' && nommes.some((n) => (SYNONYMES[n] ?? n) === a.srd) ? [i] : []))
    const principales = p.attaques.filter((a) => a.compose && a.type !== 'souffle')
    // Le pouvoir qui ne vaut que contre un héros déjà tenu (Swallow) passe en premier : sinon un autre pouvoir toujours prêt le précède.
    suite.sort((i, j) => Number(!!p.attaques[j].tenu) - Number(!!p.attaques[i].tenu))
    if (suite.length && principales.length) {
      for (const a of principales) a.puis = suite
      for (const i of suite) p.attaques[i].ensuite = true
    } else omis.add('Multiattack')
  }
  // Rouilleur : « une morsure et Antennae deux fois ». Les antennes ne partent que derrière la morsure, deux fois.
  if (antennes && /makes one Bite attack and uses Antennae twice/.test(multiple ?? '')) {
    const morsure = p.attaques.find((a) => a.srd === 'Bite' && a.type === 'melee')
    if (morsure) {
      p.attaques.push({ srd: 'Antennae', nom: traduire('Antennae'), icone: 'spotted-bug', type: 'souffle', nombre: 1, bonus: 0, des: 0, plus: 0, sauvegarde: { carac: 'dex', dd: antennes.dd }, seul: true, proche: true, antennes: true, ensuite: true, poids: 1 })
      morsure.puis = [p.attaques.length - 1]
      morsure.suiteFois = 2
      omis.delete('Multiattack')
    } else omis.add('Multiattack')
  } else if (antennes) omis.add('Antennae')
  // Possession : le fantôme entre dans le corps du héros, qui reste entravé ; les règles sont dans `posseder` (combat.ts), pas dans un état posé par le coup.
  for (const a of p.attaques) if (a.srd === 'Possession' && a.type === 'souffle' && a.sauvegarde?.carac === 'cha' && a.recharge) {
    a.possession = true
    delete a.surTouche
    omis.delete('Possession')
  }
  // Déchaînement : un coup de plus de l'attaque nommée.
  if (dechainement) {
    const a = p.attaques.find((x) => x.srd === dechainement || x.compose?.includes(dechainement))
    if (a) a.dechainement = true
    else omis.add('Rampage')
  }
  // La mimique : son pseudopode agrippe (sans entraver), avec désavantage pour se libérer ; sa morsure n'agrippe pas, elle profite seulement d'un héros agrippé.
  if (srd === 'Mimic') for (const a of p.attaques) {
    if (a.surTouche?.etat === 'entrave') delete a.surTouche
    if (a.srd === 'Pseudopod') a.prise = { genre: 'etreinte', libere: p.colle.dd, agrippe: true, desavLibere: true }
  }
  // Élan : joué dès qu'une attaque qui reste dans la liste le porte.
  if (omis.has('Charge') && p.attaques.some((a) => a.si?.some((s) => s.quand === 'elan'))) omis.delete('Charge')
  // Un monstre dont le meilleur coup part de loin se tient à l'arrière.
  const loin = Math.max(meilleure('distance'), ...sorts.filter((s) => s.type !== 'soutien' && s.des).map((s) => s.des))
  if (loin && loin >= meilleure('melee') && !m.legendary && !m.legendaryActions && (p.pv < 160 || sorts.length) && p.trait !== 'meute') p.rang = 'arriere'
  if (m.legendary?.length) {
    p.coups = m.legendaryActions ?? 3
    // L'aboleth : ses tentacules agrippent sans entraver, et Vol de souvenirs demande un héros agrippé.
    if (srd === 'Aboleth') {
      for (const a of [...p.attaques, ...simples]) if (a.prise) a.prise.agrippe = true
      for (const a of p.attaques) if (a.srd === 'Consume Memories') a.tenu = true
    }
    for (const a of p.attaques) if (PROPRES[srd]?.[a.srd]) a.nom = PROPRES[srd][a.srd]
    for (const a of simples) if (PROPRES[srd]?.[a.srd]) a.nom = PROPRES[srd][a.srd]
    const { actions, manques } = actionsLegendaires(m, p.attaques, simples)
    if (manques.length) { omis.add('Legendary Actions'); MANQUES[srd] = manques }
    // Les actions jouées sont gardées ; sans aucune, le monstre répète son attaque principale.
    if (actions.length) {
      for (const x of actions) if (x.sort) for (const k of ['srd', 'compose', 'charme', 'carac', 'degats', 'etat', 'duree', 'soin', 'attaque', 'part', 'fois', 'recharge']) delete x.sort[k]
      p.actions = actions
    }
  }
  for (const a of p.attaques) if (PROPRES[srd]?.[a.srd]) a.nom = PROPRES[srd][a.srd]
  for (const a of p.attaques) for (const k of ['srd', 'compose', 'charme', 'carac', 'degats', 'etat', 'duree', 'soin', 'attaque', 'part']) delete a[k]
  if (p.coups || p.volontes) p.legendaire = { volontes: p.volontes ?? 0, coups: p.coups ?? 0, ...(p.actions && { actions: p.actions }) }
  delete p.actions
  delete p.volontes
  delete p.coups
  // « Slashing or Piercing only » : l'immunité, la résistance ou la vulnérabilité ne vise que l'un des deux coups, jamais l'ensemble des armes.
  const COUPS = { slashing: 'tranchant', piercing: 'perforant' }
  for (const [cle, liste] of [['immunites', m.immune], ['resistances', m.resist], ['vulnerabilites', m.vulnerable]]) {
    const l = (liste ?? []).filter((x) => typeof x === 'string')
    if (l.includes('slashing') !== l.includes('piercing')) p.coups = { ...p.coups, [cle]: l.filter((x) => COUPS[x]).map((x) => COUPS[x]) }
  }
  // Une capacité retirée avec sa raison n'est jamais notée, même quand elle vient d'une suite de coup (Hit Point maximum, Drain).
  for (const x of [...omis]) if (Object.hasOwn(RAISONS_SANS_USAGE, x)) omis.delete(x)
  if (omis.size) p.simplifie = [...omis]
  for (const k of ['resistances']) if (!p[k].length) delete p[k]
  return p
}

const profils = tous.filter((m) => !ECRITS.includes(nomSrd(m))).map(profil).sort((a, b) => (a.srd < b.srd ? -1 : 1))
const arrondi = (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)
writeFileSync(new URL('../src/donnees/monstres.json', import.meta.url), `[\n${profils.map((p) => JSON.stringify(p, arrondi)).join(',\n')}\n]\n`)
const omissions = {}
for (const p of profils) for (const x of p.simplifie ?? []) omissions[x] = (omissions[x] ?? 0) + 1
console.log(`${profils.length} monstres, dont ${profils.filter((p) => p.simplifie).length} simplifiés et ${profils.filter((p) => !p.attaques.length).length} sans attaque`)
for (const [k, l] of Object.entries(MANQUES)) console.log(`Actions légendaires non jouées, ${k} : ${l.join(' ; ')}`)
console.log(Object.entries(omissions).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '))

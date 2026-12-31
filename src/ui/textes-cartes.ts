/**
 * Textes de règle des cartes, des objets, des armes, des espèces et des dons dans la langue choisie.
 * Le français est celui du moteur, repris tel quel. L'anglais est recomposé à partir des champs de la carte (sorts et cartes dont le texte
 * est tiré de leurs effets) ou lu dans une table par identifiant (textes écrits à la main). Une carte sans traduction garde son texte français.
 */
import CARTES_EN from '../donnees/cartes-en.json'
import EQUIPEMENT_EN from '../donnees/equipement-en.json'
import { ARMES, BOTTES, LAMES, PORTEES, type Botte } from '../moteur/armes'
import { CARTES } from '../moteur/cartes'
import { CLASSES_BOTTES, INFOS } from '../moteur/classes'
import { cartesObjet, decrireLame, decrireObjet, OBJETS } from '../moteur/objets'
import { decrireBase } from '../moteur/armes'
import { DONS, ESPECES } from '../moteur/origines'
import { carteDuSort, decrire } from '../moteur/sorts'
import type { Carac, Carte, Effet, Etat, Fiche, TypeDegats, TypeMonstre } from '../moteur/types'
import { marquerFr } from './html'
import { CARACS_EN, nomCarte } from './noms'
import type { Langue } from './textes'

const TEXTES = CARTES_EN.textes as Record<string, string>
const EQUIPEMENT = EQUIPEMENT_EN as {
  objets: Record<string, { note?: string; laisse?: string }>
  lames: Record<string, string>
  especes: Record<string, string>
  dons: Record<string, string>
}

const majuscule = (s: string) => s[0].toUpperCase() + s.slice(1)
const enListe = (l: string[]) => l.reduce((a, b, i) => a + (i === l.length - 1 ? ' and ' : ', ') + b)
const sansPoint = (s: string) => s.replace(/\.$/, '')

// ---------- Sorts et cartes tirés de leurs effets ----------

const DEGATS: Record<TypeDegats, string> = {
  arme: 'physical damage', contondant: 'bludgeoning damage', feu: 'fire damage', froid: 'cold damage', force: 'force damage', radiant: 'radiant damage', acide: 'acid damage', poison: 'poison damage',
  tonnerre: 'thunder damage', foudre: 'lightning damage', necrotique: 'necrotic damage', psychique: 'psychic damage', elementaire: 'damage of the fitting element',
}

const PHRASES: Partial<Record<Etat, string>> = {
  amorce: 'primed for a combo', gene: 'disadvantage on its attack', vise: 'exposed', aTerre: 'prone', empoisonne: 'poisoned', entrave: 'restrained', endormi: 'asleep', effraye: 'fleeing until hurt', fascine: 'charmed until hurt', paralyse: 'paralyzed',
  aveugle: 'blinded', interdit: 'loses its turn', etourdi: 'stunned', banni: 'out of the fight', domine: 'forced to strike its own side', confus: 'confused', souleve: 'cannot melee', ralenti: 'slowed (1 attack, −2 AC)',
  maudit: 'cursed (−2 to attacks and saving throws)', affaibli: 'weakened (less damage)', illumine: 'illuminated (advantage against it)', marque: 'extra damage on each of your hits', ronge: 'damage each round',
  arme: 'extra damage on each weapon hit', armeMagique: 'bonus to weapon attacks and damage', essaim: 'extra damage on each attack that hits', chatiment: 'extra damage on the next weapon hit', armure: 'better AC if it is low',
  hate: '+2 AC and one more weapon attack', vol: 'out of melee reach while an ally holds the ground', mirage: 'three images each take a hit', sanctuaire: 'not targeted while it does not attack', epines: 'burns whoever hits it in melee',
  peau: 'each hit does 2 less damage', resistance: 'half damage from melee and ranged hits', isole: 'half damage from breath attacks', lien: 'half damage, you take the other half', sursis: 'stays at 1 HP instead of falling, once',
  heroisme: 'temporary HP each round', auraVie: 'heroes at 0 HP get back up each round', espoir: 'stronger healing and advantage on saving throws', rempart: 'disadvantage on attacks by supernatural beings',
  libre: 'neither restrained nor paralyzed', esquive: 'disadvantage on attacks against it', invisible: 'invisible', silence: 'casts no more spells', globe: 'level 1 to 5 spells no longer reach it',
  antimagie: 'no spell reaches you, and you cast none', esprit: 'no charm or psychic damage', tenu: 'no more opportunity attacks', enduit: 'the weapon is coated for the next hit', antidote: 'advantage against poisoning',
  beni: '+2 to attacks and saving throws', foi: '+2 AC', abri: '+2 AC', avantage: 'advantage on the next attack',
}

const TYPES_MONSTRES: Record<TypeMonstre, string> = {
  aberration: 'aberrations', artificiel: 'constructs', bete: 'beasts', celeste: 'celestials', dragon: 'dragons', elementaire: 'elementals', fee: 'fey', fielon: 'fiends', geant: 'giants', humanoide: 'humanoids',
  monstruosite: 'monstrosities', 'mort-vivant': 'undead', plante: 'plants', vase: 'oozes',
}

function cibles(c: Carte): string {
  if (c.cible === 'aucune') return c.zone === 'tous' ? 'All enemies' : 'Enemies in melee contact'
  if (c.zone === 'voisins') return 'Three neighboring enemies'
  if (c.cibles && c.cibles > 1) return `${c.cibles} enemies${c.zone === 'rang' ? ' of the same rank' : ''}`
  return ''
}

/** Texte anglais d'une carte, tiré de ses effets : la même structure de phrases que `decrire` du moteur. */
export function decrireEn(c: Carte): string {
  const phrases: string[] = []
  const etats = (l: Effet[]) => {
    const noms = l.map((x) => (x.etat === 'ronge' && x.duree === 1 ? 'damage next round' : PHRASES[x.etat]!)).reduce((a, b, i, t) => a + (i === t.length - 1 ? ' and ' : ', ') + b)
    if (l.some((x) => x.repete)) return `${noms} (saving throw each turn)`
    const durees = l.filter((x) => x.etat !== 'aTerre' && x.etat !== 'ronge').map((x) => x.duree)
    return durees.includes(1) ? `${noms} (2 rounds)` : durees.includes(0) && !c.repete && !c.maintien ? `${noms} (this round)` : noms
  }
  const qui = cibles(c)
  const debut = qui ? `${qui}: ` : ''
  if (c.attaque) phrases.push(`${c.portee === 'melee' ? 'Melee attack' : c.portee === 'souple' ? 'Weapon attack' : c.attaque.genre === 'arme' ? 'Shot' : 'Spell attack'}${c.attaque.nombre > 1 ? ` ×${Math.floor(c.attaque.nombre)}` : ''}${c.attaque.des ? `, ${DEGATS[c.attaque.degats]}` : ''}${c.attaque.surTouche ? `, then ${etats(c.attaque.surTouche)}` : ''}${c.attaque.enchaine ? '; also hits a neighbor' : ''}${c.attaque.draine ? '; you regain half of it' : ''}`)
  if (c.sauvegarde) {
    const { carac, des, degats, moitie, effets } = c.sauvegarde
    const issue = [...(des ? [DEGATS[degats]] : []), ...(effets ? [etats(effets)] : [])].join('; ')
    phrases.push(majuscule(`${debut}${CARACS_EN[carac]} saving throw or ${issue}${moitie ? ' (half if it succeeds)' : ''}`))
  }
  if (c.auto) phrases.push(`${majuscule(DEGATS[c.auto.degats])}, no roll`)
  if (c.impose) phrases.push(majuscule(`${debut}${etats(c.impose)}, no saving throw`))
  if (c.soin) phrases.push(c.soin.temporaire ? 'You gain temporary HP' : `${c.soin.tous ? 'All heroes regain' : 'One hero regains'} ${c.soin.des >= 999 ? 'all their HP' : c.soin.des === 1 ? '1 HP' : 'HP'}${c.soin.max ? ', and their maximum increases' : ''}`)
  if (c.effets?.[0].etat === 'enduit') {
    const { valeur = 0, degats, epreuve, suite } = c.effets[0]
    const issues = [...(valeur ? [`${Math.floor(valeur as number)} ${DEGATS[degats!]}`] : []), ...(suite ? [etats(suite)] : [])].join('; ')
    phrases.push(`The next weapon hit also deals: ${epreuve ? `${CARACS_EN[epreuve.carac]} saving throw or ` : ''}${issues}${epreuve?.moitie ? ' (half if it succeeds)' : ''}`)
  } else if (c.effets?.length) phrases.push(`${c.effetsTous ? 'Standing heroes' : c.cible === 'soi' ? 'You' : 'One hero'}: ${etats(c.effets)}${c.effets.some((x) => x.suite) ? `, then ${c.effets.flatMap((x) => (x.suite ? [etats(x.suite)] : [])).join(', ')}` : ''}`)
  if (c.purge) phrases.push(c.purge.length > 1 ? 'Frees a hero from restraints and ailments' : c.purge[0] === 'maudit' ? 'A hero is no longer cursed' : 'A hero is no longer poisoned')
  if (c.reaction?.contresort) phrases.push('When an enemy casts a spell, it must succeed on a Constitution saving throw or the spell fails')
  if (c.reaction?.riposte && c.reaction.riposte !== 'arme' && c.reaction.riposte.carac) phrases.push(`After a hit taken, the attacker makes a ${CARACS_EN[c.reaction.riposte.carac]} saving throw: ${DEGATS[c.reaction.riposte.degats]}, half if it succeeds`)
  if (c.special === 'pas-brumeux') phrases.push('Changes rank without an opportunity attack')
  if (c.special === 'ranimer') phrases.push('Brings back to 1 HP a hero who died during this combat')
  if (c.special === 'stabiliser') phrases.push('A hero at 0 HP is stable')
  if (c.special === 'arret-temps') phrases.push('You regain your action and bonus action, and draw 3 cards')
  if (c.seulement) phrases.push(`${majuscule(c.seulement.map((x) => TYPES_MONSTRES[x]).join(', '))} only`)
  if (c.sauf) phrases.push(`No effect on: ${c.sauf.map((x) => TYPES_MONSTRES[x]).join(', ')}`)
  if (c.effetSoi) phrases.push(`You: ${etats(c.effetSoi)}`)
  if (c.seuil) phrases.push(`No effect above ${c.seuil} HP`)
  if ([...(c.impose ?? []), ...(c.sauvegarde?.effets ?? [])].some((x) => x.etat === 'banni')) phrases.push('Returns if it is the last one')
  if (c.repete) phrases.push('Repeats each round')
  if (c.maintien) phrases.push('Replays without a spell slot')
  return `${phrases.map((x) => (x.startsWith('You') ? x.replace('against it', 'against you') : x)).join('. ')}.`
}

// ---------- Armes ----------

const COUPS_EN = { tranchant: 'Slashing', perforant: 'Piercing', contondant: 'Bludgeoning' } as const
const PORTEES_EN: Record<keyof typeof PORTEES, string> = { melee: 'Melee attack.', souple: 'Melee at the front, throw from the back.', distance: 'Ranged attack.' }
const BOTTES_EN: Record<Botte, string> = {
  enchaine: 'If it hits, also hits a neighbor.', erafle: 'A missed attack still deals half damage.', vive: 'Also gives a light attack that costs nothing.',
  repousse: 'If it hits, the target makes no more opportunity attacks this round.', ralentit: 'If it hits, the target makes no more opportunity attacks this round.',
  sape: 'If it hits, the target’s next attack has disadvantage.', renverse: 'If it hits, Constitution saving throw or the target is prone.', expose: 'If it hits, the next attack against the target has advantage.',
}

/** Texte de l'attaque de base armée : la portée de l'arme et sa botte. `undefined` si la carte n'est pas celle-là. */
function texteBaseArmee(c: Carte): string | undefined {
  if (!c.id.startsWith('base-') || !c.classe) return undefined
  const a = Object.values(ARMES).find((x) => x.nom === c.nom)
  if (!a) return undefined
  const botte = CLASSES_BOTTES.includes(c.classe)
  if (c.texte !== [PORTEES[a.portee], botte ? BOTTES[a.botte].texte : ''].filter(Boolean).join(' ')) return undefined
  return [PORTEES_EN[a.portee], botte ? BOTTES_EN[a.botte] : ''].filter(Boolean).join(' ')
}

/** Texte anglais d'une carte, ou `undefined` si aucun ne lui correspond. */
export function texteCarteEn(c: Carte): string | undefined {
  // Une carte maison garde la description du joueur ; sans description, la phrase du moteur est recomposée en anglais comme celle d'un sort.
  if (c.maison && c.texte !== decrire(c)) return c.texte
  const armee = texteBaseArmee(c)
  if (armee) return armee
  if (TEXTES[c.id] !== undefined) return TEXTES[c.id]
  if (c.inne) {
    const base = CARTES[carteDuSort(c.inne) ?? '']
    const texte = base && texteCarteEn(base)
    return texte ? texte.replace(/ Free .*/, '') : undefined
  }
  // Le texte français vient de `decrire` : on le recompose en anglais. Un texte écrit à la main sans traduction reste français.
  return c.texte === decrire(c) ? decrireEn(c) : undefined
}

/** Texte d'une carte dans la langue ; sans traduction, le texte français. */
export const texteCarte = (c: Carte, l: Langue): string => (l === 'fr' ? c.texte : (texteCarteEn(c) ?? c.texte))
/** Le texte de la carte est anglais : en anglais, il ne porte pas `lang="fr"`. */
export const texteTraduit = (c: Carte, l: Langue) => l === 'en' && texteCarteEn(c) !== undefined
/** Comme `texteCarte`, mais un texte français au milieu d'une phrase anglaise est borné par `marquerFr`. */
export const texteCarteMarque = (c: Carte, l: Langue) => (texteTraduit(c, l) || l === 'fr' ? texteCarte(c, l) : marquerFr(c.texte))

// ---------- Objets, armes magiques, armes, espèces et dons ----------

const DEGATS_OBJET: Record<TypeDegats, string> = {
  arme: 'weapon hits', contondant: 'bludgeoning hits', feu: 'fire', froid: 'cold', force: 'force', radiant: 'radiant', acide: 'acid', poison: 'poison', tonnerre: 'thunder', foudre: 'lightning',
  necrotique: 'necrotic', psychique: 'psychic', elementaire: 'the elements',
}
const CONTRES: Record<string, string> = { dragon: 'dragons', geant: 'giants', fielon: 'fiends', 'mort-vivant': 'the undead', artificiel: 'constructs' }
const nombreDe = (c: Carte) => `${nomCarte(c, 'en')}${c.copies > 1 ? ` (${c.copies})` : ''}`

/** Ce que fait un objet dans le jeu, tiré de ses effets (anglais). */
function decrireObjetEn(id: string): string {
  const o = OBJETS[id]
  if (o.genre === 'sans') return 'No effect in combat.'
  const en = EQUIPEMENT.objets[id]
  if (o.laisse) return `No effect in the game. ${sansPoint(en?.laisse ?? o.laisse)}.`
  const cartes = cartesObjet(id)
  const p: string[] = []
  if (o.ca) p.push(`+${o.ca} AC, to count on the sheet`)
  for (const [c, n] of Object.entries(o.gain ?? {})) p.push(`+${n} to the ${CARACS_EN[c as Carac]} modifier, to count on the sheet`)
  for (const [c, n] of Object.entries(o.caracs ?? {})) p.push(`${CARACS_EN[c as Carac]} of at least +${n}`)
  if (o.sauvegardes) p.push(`+${o.sauvegardes} to saving throws`)
  if (o.sort) p.push(`+${o.sort} to spell attacks${o.dd ? ' and DC' : ''}`)
  if (o.tir) p.push(o.tir.toucher ? `+${o.tir.toucher} to ranged attacks and damage` : `+${o.tir.degats} to ranged damage`)
  if (o.resistances) p.push(`Half damage from ${enListe(o.resistances.map((x) => DEGATS_OBJET[x]))}`)
  if (o.immunise) p.push(`No damage from ${enListe(o.immunise.map((x) => DEGATS_OBJET[x]))}`)
  if (o.insensible) p.push(o.insensible.includes('empoisonne') ? 'Never poisoned' : 'Neither restrained nor paralyzed')
  if (o.note) p.push(sansPoint(en?.note ?? o.note))
  if (cartes.length === 1 && (cartes[0].nom === o.nom || o.genre === 'potion')) p.push(sansPoint(texteCarte(cartes[0], 'en')))
  else if (cartes.length) p.push(`Cards: ${enListe(cartes.map(nombreDe))}`)
  return `${p.join('. ')}.`
}

/** Ce que fait une arme magique, tiré de ses effets (anglais). */
function decrireLameEn(id: string, cartes: Record<string, Carte>): string {
  const l = LAMES[id]
  const p: string[] = []
  if (l.toucher) p.push(`+${l.toucher} to weapon attacks and damage`)
  if (l.element) p.push(`Damage changed: ${DEGATS_OBJET[l.element]}`)
  for (const x of l.plus ?? []) p.push(`+${Math.floor(x.valeur)} damage on each hit${x.contre ? ` against ${enListe(x.contre.map((c) => CONTRES[c]))}` : ''}`)
  if (l.vingt) p.push(l.vingt.mort ? `A 20 ${l.vingt.mort.dd ? `kills an enemy under ${l.vingt.mort.seuil} HP if it fails a saving throw` : 'beheads the enemy, except a legendary being'}` : `A 20 adds ${Math.floor(l.vingt.valeur)} damage`)
  if (l.acheve) p.push(`Destroys ${enListe(l.acheve.contre.map((c) => CONTRES[c]))} at ${l.acheve.seuil} HP or less${l.acheve.dd ? ', unless the saving throw succeeds' : ''}`)
  if (l.note) p.push(sansPoint(EQUIPEMENT.lames[id] ?? l.note))
  if (l.cartes) p.push(`Cards: ${enListe(l.cartes.map((c) => nombreDe(cartes[c])))}`)
  if (l.armes) p.push(`Only: ${enListe(l.armes.map((a) => ARMES[a].srd.toLowerCase()))}`)
  return `${p.join('. ')}.`
}

/** Ce que l'arme portée change pour ce personnage (anglais). */
function decrireBaseEn(f: Pick<Fiche, 'classe' | 'arme' | 'bouclier'>): string {
  const a = ARMES[f.arme!]
  if (!INFOS[f.classe].armes) return `${a.srd}: a weapon attack card in the deck.`
  const botte = CLASSES_BOTTES.includes(f.classe) ? ` ${BOTTES_EN[a.botte]}` : ''
  return `${a.srd}: it is the basic attack. ${PORTEES_EN[a.portee]} ${COUPS_EN[a.coup]} blow.${botte}${a.legere && !(botte && a.botte === 'vive') ? ' Also gives a light attack, as a bonus action.' : ''}`
}

/** Ce que fait un objet dans le jeu : le texte du moteur en français, sa version anglaise sinon. */
export const descriptionObjet = (id: string, l: Langue) => (l === 'fr' ? decrireObjet(id) : decrireObjetEn(id))
/** Ce que fait une arme magique : le texte du moteur en français, sa version anglaise sinon. */
export const descriptionLame = (id: string, cartes: Record<string, Carte>, l: Langue) => (l === 'fr' ? decrireLame(id, cartes) : decrireLameEn(id, cartes))
/** Ce que l'arme portée change pour ce personnage. */
export const descriptionBase = (f: Pick<Fiche, 'classe' | 'arme' | 'bouclier'>, l: Langue) => (l === 'fr' ? decrireBase(f) : decrireBaseEn(f))
/** Texte d'une espèce et d'un don. */
export const texteEspece = (id: string, l: Langue) => (l === 'fr' ? ESPECES[id].texte : EQUIPEMENT.especes[id])
export const texteDon = (id: string, l: Langue) => (l === 'fr' ? DONS[id].texte : EQUIPEMENT.dons[id])

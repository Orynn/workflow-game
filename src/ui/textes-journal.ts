/**
 * Le journal du combat et les raisons de refus dans la langue choisie.
 * Le moteur écrit le français (`texte`) et une clé avec ses paramètres (`cle`, `params`, voir `moteur/messages.ts`) ;
 * ici, la table anglaise de ces clés et le moyen de retrouver le texte d'un événement ou d'un message dans la langue.
 */
import { CARTES } from '../moteur/cartes'
import { texteFrancais } from '../moteur/combat'
import { formater } from '../moteur/messages'
import { PROFILS } from '../moteur/monstres'
import type { Etat, Evenement, Message, Partie } from '../moteur/types'
import { marquerFr } from './html'
import { ETATS_EN, nomAttaque, nomCarteMarque, nomCombattant } from './noms'
import { t, type Langue } from './textes'

/** Ce qu'il faut de la partie pour retrouver un nom. */
type Noms = Pick<Partie, 'heros' | 'monstres'>

/** Mots des phrases (`W(…)`) en anglais. */
export const MOTS_EN: Record<string, string> = {
  critique: 'critical hit', touche: 'hit', effleure: 'graze', rate: 'miss',
  frenesie: 'frenzy', tueur: 'colossus slayer', sournoise: 'sneak attack',
  robustesse: 'Undead Fortitude', recrachage: 'regurgitation', rageImplacable: 'Relentless Rage', concentration: 'concentration', destruction: 'destruction', volDeVie: 'life drain', enduite: 'coated weapon',
  lavant: 'the front', larriere: 'the back', puanteur: 'stench',
  redirection: 'Redirect Attack', deviation: 'Deflect Missile', carapace: 'Reflective Carapace',
  tourbillon: 'Whirlwind of Sand', poursuite: 'Pursuit', ingeniosite: 'Burst of Ingenuity',
}

export const JOURNAL_EN: Record<string, string> = {
  // Journal
  'journal.manche': 'Round {n}',
  'journal.chance': 'Lucky: {c} rerolls a 1.',
  'journal.sauvegarde.reussie': '{c} resists ({contre}).',
  'journal.sauvegarde.manquee': '{c} fails to resist ({contre}).',
  'journal.evasion': 'Ring of Evasion: {c} succeeds anyway.',
  'journal.inflexible': 'Indomitable: {c} tries again, with +{n}.',
  'journal.volonte.encore': 'Legendary Resistance: {c} shrugs off the effect ({n} left).',
  'journal.volonte.derniere': 'Legendary Resistance: {c} shrugs off the effect (that was the last).',
  'journal.libre': '{c} moves freely.',
  'journal.protege': '{c} is protected from it by an item.',
  'journal.poison': '{c} is immune to poison.',
  'journal.insensible': '{c} is unaffected by this effect.',
  'journal.etat': '{c}: {e}.',
  'journal.amorce.faille': '{c} has an opening in its defense.',
  'journal.amorce.brasier': '{c} is set ablaze.',
  'journal.amorce.sacre': '{c} bears a holy mark.',
  'journal.amorce.desequilibre': '{c} is thrown off balance.',
  'journal.amorce.resonance': '{c} vibrates in resonance.',
  'journal.amorce.spores': '{c} is covered in spores.',
  'journal.combo': 'Combo! {c} finishes with {k}: {n} extra damage dice, and {c2} draws a card.',
  'journal.combo.plein': 'Combo! {c} finishes with {k}: {n} extra damage dice ({c2} already has a full hand).',
  'journal.relais.faille': 'The opening in {c}’s defense is relayed by {c2}.',
  'journal.relais.brasier': 'The blaze on {c} is relayed by {c2}.',
  'journal.relais.sacre': 'The holy mark on {c} is relayed by {c2}.',
  'journal.combo.soutien': 'Support combo! {c} plays {k}: {n} extra dice, and {c2} draws a card.',
  'journal.combo.soutien.plein': 'Support combo! {c} plays {k}: {n} extra dice ({c2} already has a full hand).',
  'journal.combo.triple': 'Three-hero combo! {c} finishes with {k}: {n} extra damage dice, and {c2} and {c3} each draw a card.',
  'journal.combo.triple.plein': 'Three-hero combo! {c} finishes with {k}: {n} extra damage dice (full hand, no draw: {p}).',
  'journal.concentration': '{c} loses concentration on {k}.',
  'journal.revient': '{c} comes back into the fight.',
  'journal.victoire': 'Victory: no enemy left standing.',
  'journal.defaite': 'Defeat: no hero left standing.',
  'journal.immunise': '{c} is immune.',
  'journal.absorbe': '{c} absorbs the blow and regains {n} HP.',
  'journal.cache': '{c} hides.',
  'journal.cache.rate': '{c} tries to hide but fails.',
  'journal.degats': '{c} loses {n} HP.',
  'journal.vaincu': '{c} is defeated.',
  'journal.explose': '{c} explodes.',
  'journal.lien': 'Warding Bond: {c} takes half the blow.',
  'journal.temporaires.perdus': '{c} loses {n} temporary HP.',
  'journal.echappe': '{c} cheats death.',
  'journal.inconscient': '{c} falls unconscious.',
  'journal.soin': '{c} regains {n} HP.',
  'journal.devie': '{c} deflects the blow.',
  'journal.redirige': '{c} swaps places with {c2} ({a}): {c2} takes the blow from {c3}.',
  'journal.devie.tir': '{c} deflects the missile from {c2} ({a}): {n} less damage.',
  'journal.devie.force': '{c} redirects the missile’s force at {c2} ({a}): {n} damage.',
  'journal.devie.evite': '{c2} avoids the force redirected by {c} ({a}).',
  'journal.carapace': '{c} is protected by its {a}: {k} from {c2} does nothing.',
  'journal.carapace.renvoi': '{c} reflects {k} from {c2} with its {a}: {c2} takes {n} damage.',
  'journal.attaque': '{c}, {k} on {c2}: {w}.',
  'journal.attaque.plus': '{c}, {k} on {c2}: {w}, {plus}.',
  'journal.contact': '{c} is hurt on contact with {c2}.',
  'journal.joue': '{c} plays {k}.',
  'journal.temporaires.a': '{c} has {n} temporary HP.',
  'journal.tourne': '{c} turns toward {c2}.',
  'journal.esprit': '{c}’s mind stays closed.',
  'journal.sort.hors': 'The spell does not reach {c}.',
  'journal.coup.part': '{c}, {a}: the blow goes to {c2}.',
  'journal.ne.peut.agir': '{c} cannot act.',
  'journal.ne.peut.atteindre': '{c} cannot reach anyone.',
  'journal.erre': '{c} wanders without striking.',
  'journal.trop.lent': '{c} is too slow to strike again.',
  'journal.silence': '{c}, silenced, cannot cast {a}.',
  'journal.soigne': '{c}, {a}: {c2} regains {n} HP.',
  'journal.vise.heros': '{c}: {a} on {c2}.',
  'journal.vise.rang': '{c}: {a} on the {r} rank.',
  'journal.attaque.rate': '{a} does not reach {c}.',
  'journal.monstre': '{c}, {a} on {c2}: {w}.',
  'journal.monstre.opportunite': '{c}, opportunity attack, {a} on {c2}: {w}.',
  'journal.monstre.legendaire': '{c}, legendary action, {a} on {c2}: {w}.',
  'journal.legendaire.action': '{c}, legendary action: {x}.',
  'journal.legendaire.soin': '{c}, legendary action: {x}, regains {n} HP.',
  'journal.image': 'The blow destroys an image of {c}.',
  'journal.reaction.auto': 'Automatic reaction from {c}: {k}.',
  'journal.reaction': '{c} reacts: {k}.',
  'journal.sort.echoue': '{a}: {c}’s spell fails.',
  'journal.beni': '{c} casts {a}: {c2} gain +2 to attack rolls and saving throws.',
  'journal.protege.monstre': '{c} casts {a} on {c2}.',
  'journal.leve': '{c} casts {a}: {c2} is freed ({e}).',
  'journal.dissipe': '{c} casts {a}: {c2} loses a spell effect ({e}).',
  'journal.sort.bonus': '{c} casts {a} (bonus action).',
  'journal.voile': '{c} casts {a}: the monsters’ {r} rank is hard to see, attacks there have disadvantage.',
  'journal.voile.fin': '{c}: {a} fades.',
  'journal.concentration.monstre': '{c} loses concentration on {a}.',
  'journal.contresort': '{c} casts {a} against {k} from {c2}.',
  'journal.contresort.echec': '{c}’s {k} has no effect: the action is lost, but the spell slot is kept.',
  'journal.coup.devient': 'The blow becomes: {w}.',
  'journal.reduits': 'Damage reduced to {n}.',
  'journal.pare': 'Blow fully parried.',
  'journal.rappel': 'Spell Recall: {c} keeps the spell slot.',
  'journal.piege.heros': 'Trap! {c} falls into a hidden pit and takes {n} damage. The trap is spent.',
  'journal.piege.heros.rien': 'Trap! {c} falls into a hidden pit but is unharmed. The trap is spent.',
  'journal.piege.monstre': 'Trap! {c} falls into a hidden pit. The trap is spent.',
  'journal.passe.avant': '{c} moves to the front.',
  'journal.elan': '{c} charges {c2} at a run.',
  'journal.enchaine': '{c} follows up with {a}.',
  'journal.dechaine': '{c} goes on a rampage: one more blow on {c2}.',
  'journal.furieux': '{c} goes berserk: it strikes anyone.',
  'journal.etreint': '{c2} grapples {c}: restrained.',
  'journal.agrippe': '{c2} grapples {c}, who cannot get away without an effort.',
  'journal.avale': '{c2} swallows {c}, who is restrained and safe from other blows.',
  'journal.durable': '{c2} gnaws at {c}: damage every round.',
  'journal.durable.degats': '{c} takes {n} damage from {c2}.',
  'journal.durable.resiste': '{c} resists the damage from {c2}.',
  'journal.durable.fin': 'The lasting damage on {c} stops.',
  'journal.pvmax.perdus': '{c}’s maximum HP drops by {n}: {max}.',
  'journal.draine': '{c} regains {n} HP, feeding on its victim’s life.',
  'journal.soin.bloque': 'The healing does nothing for {c}: healing is blocked.',
  'journal.etat.fin': '{c}: {e} ends.',
  'journal.aura.peur': '{c2} frightens {c} ({a}).',
  'journal.aura.babil': '{c2} bewilders {c} ({a}): {c} is restrained until the end of the round.',
  'journal.aura.epargne': '{c} no longer fears {c2} ({a}): it has no more effect on them for this combat.',
  'journal.charme.fin': '{c2}’s charm on {c} ends.',
  'journal.puanteur.epargne': '{c} no longer smells the stench of {c2}: it has no more effect on them for this combat.',
  'journal.lycanthropie': '{c} is cursed by the lycanthropy of {c2}: −2 to attacks and saving throws until the campaign’s next long rest, or until the free combat ends.',
  'journal.lycanthropie.epargne': '{c} resists the curse of {c2} and has nothing more to fear from its lycanthropy during this combat.',
  'journal.armure.rongee': '{c}’s armor is eaten away by {c2}: AC −{n}, now {ca}, until the end of the combat.',
  'journal.armure.rongee.max': '{c}’s armor cannot be eaten away any further: AC {ca}.',
  'journal.arme.rongee': '{c}’s weapon corrodes against {c2}: −{n} to hit until the end of the combat.',
  'journal.antennes.perdues': '{c}: {a} find no metal to corrode.',
  'journal.antennes.reflexes': 'Reflexive Antennae: hit, {c} targets {c2}.',
  'journal.tete.perdue': 'One of {c}’s heads dies: {n} left.',
  'journal.tete.derniere': '{c}’s last head dies: it falls.',
  'journal.tetes.feu': 'Burned by fire, {c} grows no heads back.',
  'journal.tetes.repoussent': '{c} grows {n} {n#head|heads} back, {t} in all, and regains {pv} HP.',
  'journal.possession.debut': '{c} vanishes into {c2}’s body: {c2} is restrained, and their body will strike a friend.',
  'journal.possession.resiste': '{c} fends off the Possession of {c2}: immune to it until the end of the combat.',
  'journal.possession.immunise': '{c} is already protected from the Possession of {c2}.',
  'journal.possession.sort': '{c} leaves {c2}’s body and reappears in front: {c2} is free, and immune to the Possession until the end of the combat.',
  'journal.possession.tombe': '{c2} drops to 0 HP: {c} is driven out of their body and reappears in front.',
  'journal.possession.seul': 'No one left to strike: {c} leaves {c2}’s body and reappears in front.',
  'journal.arme.rongee.max': '{c}’s weapon is as corroded as it gets: −{n} to hit until the end of the combat, and it is not destroyed.',
  'journal.corrosion.mentale': '{c} reacts: {c2} suffers mind corrosion, {n} psychic damage.',
  'journal.plaie.close': 'Healing closes the wound on {c}: the damage stops.',
  'journal.libere.tente': '{c} tries to break free from {c2}.',
  'journal.libere': '{c} breaks free from {c2}.',
  'journal.lache': '{c2} can no longer hold {c}: free at last.',
  'journal.recrache': '{c2} spits out {c}, who falls prone.',
  'journal.sort.cadavre': '{c} climbs out of {c2}’s body, prone.',
  'journal.recrache.seuil': '{c2} has suffered too much from what is in its belly.',
  'journal.faible.chute': '{c} is too weak: {a} drops them to 0 HP.',
  'journal.faible.entrave': '{c} is too weak: {a} leaves them helpless, restrained.',
  'journal.riposte': '{c} ripostes against {c2}.',
  'journal.passe.arriere': '{c} moves to the back.',
  'journal.fouille.trouve': '{c} searches {w}: a hidden pit! It is disarmed, nobody is hurt.',
  'journal.fouille.rien': '{c} searches {w}: nothing found.',
  'journal.zone.degats': '{z}: {c} takes {n} damage.',
  'journal.zone.resiste': '{z}: {c} resists.',
  'journal.zone.passe.heros.avant': '{z}: the zone moves to the party’s front.',
  'journal.zone.passe.heros.arriere': '{z}: the zone moves to the party’s back.',
  'journal.zone.passe.monstres.avant': '{z}: the zone moves to the monsters’ front.',
  'journal.zone.passe.monstres.arriere': '{z}: the zone moves to the monsters’ back.',
  'journal.releve': '{c} gets up and loses their movement.',
  'journal.regenere': '{c} regenerates {n} HP.',
  'journal.phase.furie': '{c} flies into a fury.',
  'journal.phase.phylactere': '{c} draws on its phylactery.',
  'journal.phase.brume': '{c} takes its mist form.',
  'journal.phase.releve': '{c} raises the dead.',
  'journal.phase.sarcophages': 'Sarcophagi open around {c}.',
  'journal.phase.blizzard': '{c} unleashes a blizzard.',
  'journal.phase.fureur': '{c} flies into a blazing rage.',
  'journal.phase.givre': '{c} covers itself in frost.',
  'journal.phase.danse': '{c} begins its dance of blades.',
  'journal.phase.embrasement': '{c} bursts into flames.',
  'journal.phase.forge': '{c} rekindles its forge heart.',
  'journal.phase.chaudron': '{c} stirs the cauldron, and frogs leap out of it.',
  'journal.invoque': '{n} {n#reinforcement arrives|reinforcements arrive}: {liste}.',
  'journal.invoque.aucun': 'There is no room left: no reinforcement arrives.',
  'journal.divise': '{c} splits: {a} HP for {c}, {b} HP for {d}, which will act next round.',
  'journal.membre': 'Loathsome Limbs: {c} took one slashing blow too many, a limb is severed and becomes {d}, which will act next round.',
  'journal.membre.plein': 'There is no room left: {c}’s limb is not severed.',
  'journal.specter': 'Create Specter: {c} sees the spirit of {c2} rise as {d}, which will act next round.',
  'journal.specter.plein': 'There is no room left: the spirit of {c2} does not rise for {c}.',
  'journal.arbres': 'Animate Trees: {c} awakens {n} {n#tree|trees}: {liste}.',
  'journal.arbres.tombent': '{c} falls: its trees collapse ({liste}).',
  'journal.consomme.tente': 'Consume Life: {c} tries to drink the life of {c2}.',
  'journal.consomme':'Consume Life: {c} drinks the life of {c2}, who dies, and regains {n} HP.',
  'journal.aversion': 'Aversion to Fire: {c} is burned, and will attack with disadvantage until the end of its next turn.',
  'journal.tourbillon': '{c} reacts ({a}) to the blow from {c2}: its AC rises by {n} against that blow, then it changes rank.',
  'journal.tourbillon.aveugle': '{c} blinds {c2} ({a}) until the end of its next turn.',
  'journal.poursuite': '{c} teleports to the front to get closer to {c2} ({a}).',
  'journal.ingeniosite': '{c} adds +{n} to the saving throw of {c2} ({a}).',
  'journal.bouclier': '{c} shields {c2} ({x}): {n} temporary HP and +{ca} AC until the end of its next turn.',
  'journal.protection':'Protection: {c} steps in, {c2} gains +{n} to AC against this blow and until the end of the round.',
  'journal.cri': 'War Cry: {c} gains {n} temporary HP and advantage on its attacks until the start of its next turn.',
  'journal.disparait': 'Vanish: {c} turns invisible while it concentrates.',
  'journal.disparition.fin': '{c} becomes visible again.',
  'journal.divise.plein': 'There is no room left: {c} does not split.',
  'journal.mourant.releve': '{c} gets up with 1 HP.',
  'journal.mourant.meurt': '{c} dies.',
  'journal.mourant.stable': '{c} is stable.',
  'journal.mourant.lutte': '{c} struggles ({succes} {succes#success|successes}, {echecs} {echecs#failure|failures}).',

  // Raisons de refus
  'refus.inconscient': '{c} is unconscious.',
  'refus.reaction': 'A reaction is played when a blow lands.',
  'refus.antimagie': 'The antimagic field smothers spells.',
  'refus.sans.sorts': 'No enemy casts spells.',
  'refus.sans.niveau': 'No enemy casts a spell of level 1 to 5.',
  'refus.sans.esprit': 'No enemy attacks the mind.',
  'refus.action': 'Action already used this round.',
  'refus.bonus': 'Bonus action already used this round.',
  'refus.emplacement': 'No spell slot of level {n} left.',
  'refus.fougue': 'The action is still available.',
  'refus.visee': 'Movement already used.',
  'refus.cacher': 'You must be in the back to hide.',
  'refus.recharge.niveau': 'No slot of level {n} to recover.',
  'refus.recharge.pleins': 'No slot to recover: they are all full.',
  'refus.soin.moitie': 'No hero below half their HP.',
  'refus.personne.blesse': 'Nobody is hurt.',
  'refus.pv.pleins': '{c} already has full HP.',
  'refus.profite': '{c} already benefits from it.',
  'refus.renvoi': 'No undead to turn.',
  'refus.seuil': 'No enemy with {n} HP or less.',
  'refus.dernier': 'Pointless against the last enemy: it would come back at once.',
  'refus.melee': 'You must be in the front to strike in melee.',
  'refus.ranimer': 'No hero is dead.',
  'refus.stabiliser': 'No hero to stabilize.',
  'refus.purge': 'Nobody needs freeing.',
  'refus.cible.aucune': 'No possible target.',
  'refus.termine': 'The combat is over.',
  'refus.reaction.impossible': 'This reaction is not possible.',
  'refus.reaction.attente': 'A reaction is pending.',
  'refus.coup.aucun': 'No blow pending.',
  'refus.meneur.attente': 'The game master has not chosen yet.',
  'refus.meneur.monstre': 'This monster is not waiting for the game master.',
  'refus.meneur.attaque': 'This attack is not possible.',
  'refus.meneur.cible': 'This target is not possible.',
  'refus.heros.inconnu': 'Unknown hero.',
  'refus.deplacement': 'Movement already used this round.',
  'refus.rang.inconnu': 'Unknown rank.',
  'refus.carte.absente': 'This card is not in hand.',
  'refus.hors.portee': 'Target out of reach.',
  'refus.sanctuaire': 'A sanctuary protects {c}: target another monster, or wait until it attacks.',
  'refus.emplacement.indisponible': 'This spell slot is not available.',
  'refus.effort.non': 'This card does not accept effort.',
  'refus.effort.max': 'No more than {n} effort cards.',
  'refus.effort.double': 'Effort card used twice.',
  'refus.effort.invalide': 'Invalid effort card.',
  'refus.cible.figure': 'This target is out of reach.',
}

/** Une valeur de message en anglais. Un nom sans traduction reste français, borné par `marquerFr`. */
function valeurEn(p: Noms, v: string | number): string | number {
  if (typeof v === 'number') return v
  const genre = /^([ckeazrwl]):(.*)$/s.exec(v)
  if (!genre) return v
  const [, g, reste] = genre
  if (g === 'c') {
    // Plusieurs combattants à la suite : `c:m8,m9`.
    return reste.split(',').map((id) => {
      const c = [...p.heros, ...p.monstres].find((x) => x.id === id)
      return c ? nomCombattant(c, 'en') : id
    }).join(', ')
  }
  if (g === 'k') {
    const i = reste.indexOf('|')
    const id = reste.slice(0, i)
    const nom = reste.slice(i + 1)
    const carte = CARTES[id]
    // L'attaque de base armée prend le nom de l'arme : le nom du SRD de la carte de base ne vaut plus.
    return nomCarteMarque({ id, nom, srd: carte?.nom === nom ? carte.srd : undefined, inne: carte?.nom === nom ? carte.inne : undefined }, 'en')
  }
  if (g === 'a') {
    const i = reste.indexOf('|')
    const id = reste.slice(0, i)
    return nomAttaque({ nom: reste.slice(i + 1) }, { id, maison: PROFILS[id]?.maison }, 'en')
  }
  if (g === 'l') {
    const i = reste.indexOf('|')
    const nom = reste.slice(i + 1)
    return PROFILS[reste.slice(0, i)]?.legendaire?.actions?.find((x) => x.nom === nom)?.srd ?? marquerFr(nom)
  }
  if (g === 'e') return ETATS_EN[reste.split('@')[0] as Etat]
  if (g === 'z') return t('en', `combat.zone.etiquette.${reste}` as never)
  if (g === 'r') return t('en', reste === 'avant' ? 'combat.rang.avant.bas' : 'combat.rang.arriere.bas')
  return MOTS_EN[reste]
}

/** Texte d'un message du moteur dans la langue. */
export function texteMessage(m: Message, p: Noms, langue: Langue): string {
  if (langue === 'fr') return texteFrancais(p, m)
  return formater(JOURNAL_EN[m.cle], Object.fromEntries(Object.entries(m.params ?? {}).map(([k, v]) => [k, valeurEn(p, v)])), 'en')
}

/**
 * Texte d'un événement du journal dans la langue. Sans clé (combat enregistré avant les messages), c'est le texte français :
 * en anglais il est borné par `marquerFr`, pour que l'écran le marque `lang="fr"` (voir `balisesFr`).
 */
export function texteEvenement(e: Pick<Evenement, 'texte' | 'cle' | 'params'>, p: Noms, langue: Langue): string {
  if (langue === 'fr') return e.texte
  return e.cle && Object.hasOwn(JOURNAL_EN, e.cle) ? texteMessage({ cle: e.cle, params: e.params }, p, 'en') : marquerFr(e.texte)
}

/**
 * Message à afficher : un message du moteur (traduit), ou un texte déjà écrit, resté français (`message` en `string`).
 * En anglais, un texte français porte les bornes de `marquerFr`.
 */
export function texteRefus(m: Message | string | null | undefined, p: Noms, langue: Langue): string {
  if (!m) return ''
  if (typeof m === 'string') return langue === 'en' ? marquerFr(m) : m
  return texteMessage(m, p, langue)
}

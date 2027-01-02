// Ticket #71 : le journal, les refus et les autres messages du jeu suivent la langue ; un combat entier en anglais ne montre plus de français.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FeuilleIllisible, interpreter, type Champs } from '../src/import/feuille'
import { GABARITS_IMPORT, msg as msgImport } from '../src/import/messages'
import { lirePdf } from '../src/import/pdf'
import { motifRefus, motifRefusCarte, nouvellePartie, texteFrancais } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { A, C, E, formater, GABARITS, K, MOTS, marquesDe, msg, R, W, Z } from '../src/moteur/messages'
import { baseDe, CARTES } from '../src/moteur/cartes'
import { PROFILS } from '../src/moteur/monstres'
import type { Evenement, Message, Partie } from '../src/moteur/types'
import { vueCombat, vuePupitre, type VueCombat } from '../src/ui/combat'
import { vueJournal } from '../src/ui/dialogues'
import { esc } from '../src/ui/html'
import { vueErreurImport, vueFiche } from '../src/ui/fiche'
import { JOURNAL_EN, MOTS_EN, texteEvenement, texteMessage, texteRefus } from '../src/ui/textes-journal'
import { IMPORT_EN, texteImport } from '../src/ui/textes-import'
import { ORSOLA, pdfExemple } from './pdf-exemple'
import { essais, jouer, scenarios, tout } from './langue-journal.rendu'

/** Mots et lettres du français : aucun ne doit rester dans un texte anglais (même contrôle qu'au ticket #68). */
const FRANCAIS = /[àâäçéèêëîïôöùûüœ]|\b(le|la|les|une?|des|du|de|et|ou|au|aux|sur|avec|sans|dans|pour|qui|que|est|ne|pas|dégâts|attaque|attaques|manche|manches|héros|ennemi|ennemis|sauvegarde|sauvegardes|carte|cartes|touche|jusqu|moitié|prochaine|coup)\b/i
const sansFrancais = (s: string, d = '') => expect(s, d).not.toMatch(FRANCAIS)
const texte = (html: string) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, ' ')

const REFERENCE: { journaux: { nom: string; lignes: string[] }[]; refus: string[] } = JSON.parse(readFileSync(new URL('./langue-journal.reference.json', import.meta.url), 'utf8'))
const jeu = tout()

const partie = (monstres = ['gobelin', 'gobelin', 'gobelin-archer', 'ogre']) => nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc'), nouvelleFiche('magicien')], monstres, 1)
const vue = (p: Partie, langue: 'fr' | 'en', plus: Partial<VueCombat> = {}): VueCombat => ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto: [], langue, ...plus })

describe('1. rendu français inchangé (copie faite avant le ticket)', () => {
  it('le journal de chaque combat, mot pour mot', () => {
    expect(jeu.journaux.length).toBe(REFERENCE.journaux.length)
    for (const [i, j] of jeu.journaux.entries()) expect(j, j.nom).toEqual(REFERENCE.journaux[i])
  })
  it('les raisons de refus, mot pour mot', () => {
    expect(jeu.refus).toEqual(REFERENCE.refus)
  })
  it('le journal est assez fourni pour compter', () => {
    expect(REFERENCE.journaux.reduce((s, j) => s + j.lignes.length, 0)).toBeGreaterThan(800)
    expect(REFERENCE.refus.length).toBeGreaterThan(30)
  })
})

describe('2. tables des messages', () => {
  const cles = Object.keys(GABARITS)
  it('la table anglaise a les mêmes clés que la table française, avec les mêmes marques', () => {
    expect(Object.keys(JOURNAL_EN).sort()).toEqual([...cles].sort())
    for (const k of cles) expect(marquesDe(JOURNAL_EN[k]), k).toEqual(marquesDe(GABARITS[k]))
  })
  it('aucun gabarit anglais ne contient de français', () => {
    for (const [k, v] of Object.entries(JOURNAL_EN)) sansFrancais(v.replace(/\{[^}]*\}/g, ''), k)
    for (const [k, v] of Object.entries(MOTS_EN)) sansFrancais(v, k)
  })
  it('chaque clé de la table est utilisée par le moteur ou l’écran, et chaque clé utilisée existe', () => {
    const lire = (dossier: string, sauf: string) => readdirSync(new URL(dossier, import.meta.url)).filter((f) => f.endsWith('.ts') && f !== sauf).map((f) => readFileSync(new URL(`${dossier}${f}`, import.meta.url), 'utf8')).join('\n')
    const source = `${lire('../src/moteur/', 'messages.ts')}\n${lire('../src/ui/', 'textes-journal.ts')}`
    const utilisees = new Set([...source.matchAll(/'((?:journal|refus)\.[\w.]+)'/g)].map((m) => m[1]))
    // La zone mobile compose sa clé : camp puis rang.
    expect(source).toContain('`journal.zone.passe.${bouge.camp}.${bouge.vers}`')
    for (const camp of ['heros', 'monstres']) for (const rang of ['avant', 'arriere']) utilisees.add(`journal.zone.passe.${camp}.${rang}`)
    // Le début d'une phase compose sa clé : `journal.phase.` puis l'identifiant de la phase (une par phase des profils).
    expect(source).toContain('`journal.phase.${f.id}`')
    for (const pr of Object.values(PROFILS)) for (const f of pr.phases ?? []) utilisees.add(`journal.phase.${f.id}`)
    expect([...utilisees].filter((k) => !cles.includes(k)), 'clé utilisée mais absente de la table').toEqual([])
    expect(cles.filter((k) => !utilisees.has(k)), 'clé de la table jamais utilisée').toEqual([])
  })
  it('les mots du moteur sont tous traduits', () => {
    expect(Object.keys(MOTS_EN).sort()).toEqual(Object.keys(MOTS).sort())
  })
  it('formater : pluriel selon la langue, valeur absente laissée visible', () => {
    expect(formater('{n} {n#échec|échecs}', { n: 0 }, 'fr')).toBe('0 échec')
    expect(formater('{n} {n#échec|échecs}', { n: 1 }, 'fr')).toBe('1 échec')
    expect(formater('{n} {n#échec|échecs}', { n: 2 }, 'fr')).toBe('2 échecs')
    expect(formater('{n} {n#failure|failures}', { n: 0 }, 'en')).toBe('0 failures')
    expect(formater('{n} {n#failure|failures}', { n: 1 }, 'en')).toBe('1 failure')
    expect(formater('{a} {b}', { a: 'x' })).toBe('x {b}')
  })
})

describe('3. chaque clé : français comme avant, anglais sans français', () => {
  const p = partie()
  const [h, h2] = p.heros
  const [g1, g2, , ogre] = p.monstres
  const sort = CARTES['boule-feu']
  const arme = baseDe(h)
  const att = (m: typeof g1) => A(m, { nom: 'Épée courte' })
  const effraye = E(g1, 'effraye')
  // [clé, paramètres, texte français d'avant le ticket, texte anglais]
  const lignes: [string, Record<string, string | number> | undefined, string, string][] = [
    ['journal.manche', { n: 2 }, 'Manche 2', 'Round 2'],
    ['journal.chance', { c: C(h) }, 'Chance : Brunehaut remplace un 1.', 'Lucky: Brunhild rerolls a 1.'],
    ['journal.sauvegarde.reussie', { c: C(g1), contre: E(g1, 'entrave') }, 'Gobelin 1 résiste (entravé).', 'Goblin 1 resists (restrained).'],
    ['journal.sauvegarde.manquee', { c: C(h), contre: K(sort) }, 'Brunehaut ne résiste pas (Boule de feu).', 'Brunhild fails to resist (Fireball).'],
    ['journal.evasion', { c: C(h) }, 'Anneau d’évasion : Brunehaut réussit quand même.', 'Ring of Evasion: Brunhild succeeds anyway.'],
    ['journal.inflexible', { c: C(h), n: 9 }, 'Inflexible : Brunehaut retente, avec +9.', 'Indomitable: Brunhild tries again, with +9.'],
    ['journal.volonte.encore', { c: C(ogre), n: 2 }, 'Volonté légendaire : Ogre refuse l’effet (encore 2).', 'Legendary Resistance: Ogre shrugs off the effect (2 left).'],
    ['journal.volonte.derniere', { c: C(ogre) }, 'Volonté légendaire : Ogre refuse l’effet (c’était la dernière).', 'Legendary Resistance: Ogre shrugs off the effect (that was the last).'],
    ['journal.libre', { c: C(h) }, 'Brunehaut est libre de ses mouvements.', 'Brunhild moves freely.'],
    ['journal.protege', { c: C(h) }, 'Brunehaut en est protégé par un objet.', 'Brunhild is protected from it by an item.'],
    ['journal.poison', { c: C(h) }, 'Brunehaut est immunisé contre le poison.', 'Brunhild is immune to poison.'],
    ['journal.insensible', { c: C(g1) }, 'Gobelin 1 est insensible à cet effet.', 'Goblin 1 is unaffected by this effect.'],
    ['journal.etat', { c: C(h), e: E(h, 'effraye') }, 'Brunehaut : effrayé.', 'Brunhild: frightened.'],
    ['journal.etat', { c: C(g1), e: effraye }, 'Gobelin 1 : en fuite.', 'Goblin 1: frightened.'],
    ['journal.amorce.faille', { c: C(g1) }, 'Gobelin 1 a une faille ouverte.', 'Goblin 1 has an opening in its defense.'],
    ['journal.amorce.brasier', { c: C(g1) }, 'Gobelin 1 est embrasé.', 'Goblin 1 is set ablaze.'],
    ['journal.amorce.sacre', { c: C(g1) }, 'Gobelin 1 porte une marque sacrée.', 'Goblin 1 bears a holy mark.'],
    ['journal.amorce.desequilibre', { c: C(g1) }, 'Gobelin 1 est déséquilibré.', 'Goblin 1 is thrown off balance.'],
    ['journal.amorce.resonance', { c: C(g1) }, 'Gobelin 1 vibre en résonance.', 'Goblin 1 vibrates in resonance.'],
    ['journal.amorce.spores', { c: C(g1) }, 'Gobelin 1 est couvert de spores.', 'Goblin 1 is covered in spores.'],
    ['journal.combo', { c: C(h), k: K(arme), c2: C(g1), n: 2 }, 'Combo ! Brunehaut conclut avec Épée longue : 2 dés de dégâts en plus, et Gobelin 1 pioche une carte.', 'Combo! Brunhild finishes with Longsword: 2 extra damage dice, and Goblin 1 draws a card.'],
    ['journal.combo.plein', { c: C(h), k: K(arme), c2: C(g1), n: 2 }, 'Combo ! Brunehaut conclut avec Épée longue : 2 dés de dégâts en plus (Gobelin 1 a déjà sa main pleine).', 'Combo! Brunhild finishes with Longsword: 2 extra damage dice (Goblin 1 already has a full hand).'],
    ['journal.combo.soutien', { c: C(h), k: K(arme), c2: C(g1), n: 2 }, 'Combo de soutien ! Brunehaut joue Épée longue : 2 dés en plus, et Gobelin 1 pioche une carte.', 'Support combo! Brunhild plays Longsword: 2 extra dice, and Goblin 1 draws a card.'],
    ['journal.combo.soutien.plein', { c: C(h), k: K(arme), c2: C(g1), n: 2 }, 'Combo de soutien ! Brunehaut joue Épée longue : 2 dés en plus (Gobelin 1 a déjà sa main pleine).', 'Support combo! Brunhild plays Longsword: 2 extra dice (Goblin 1 already has a full hand).'],
    ['journal.combo.triple', { c: C(h), k: K(arme), c2: C(g1), c3: C(g2), n: 4 }, 'Combo à trois ! Brunehaut conclut avec Épée longue : 4 dés de dégâts en plus, et Gobelin 1 et Gobelin 2 piochent une carte.', 'Three-hero combo! Brunhild finishes with Longsword: 4 extra damage dice, and Goblin 1 and Goblin 2 each draw a card.'],
    ['journal.combo.triple.plein', { c: C(h), k: K(arme), c2: C(g1), c3: C(g2), n: 4, p: 'c:' + g1.id + ',' + g2.id }, 'Combo à trois ! Brunehaut conclut avec Épée longue : 4 dés de dégâts en plus (main pleine, pas de pioche : Gobelin 1, Gobelin 2).', 'Three-hero combo! Brunhild finishes with Longsword: 4 extra damage dice (full hand, no draw: Goblin 1, Goblin 2).'],
    ['journal.relais.faille', { c: C(g1), c2: C(h) }, 'La faille ouverte sur Gobelin 1 est relayée par Brunehaut.', 'The opening in Goblin 1’s defense is relayed by Brunhild.'],
    ['journal.relais.brasier', { c: C(g1), c2: C(h) }, 'Le brasier sur Gobelin 1 est relayé par Brunehaut.', 'The blaze on Goblin 1 is relayed by Brunhild.'],
    ['journal.relais.sacre', { c: C(g1), c2: C(h) }, 'La marque sacrée sur Gobelin 1 est relayée par Brunehaut.', 'The holy mark on Goblin 1 is relayed by Brunhild.'],
    ['journal.concentration', { c: C(h2), k: K(sort) }, 'Anselme perd sa concentration sur Boule de feu.', 'Anselm loses concentration on Fireball.'],
    ['journal.revient', { c: C(g2) }, 'Gobelin 2 revient dans le combat.', 'Goblin 2 comes back into the fight.'],
    ['journal.victoire', undefined, 'Victoire : plus un ennemi debout.', 'Victory: no enemy left standing.'],
    ['journal.defaite', undefined, 'Défaite : plus un héros debout.', 'Defeat: no hero left standing.'],
    ['journal.immunise', { c: C(ogre) }, 'Ogre est immunisé.', 'Ogre is immune.'],
    ['journal.absorbe', { c: C(ogre), n: 12 }, 'Ogre absorbe le coup et regagne 12 PV.', 'Ogre absorbs the blow and regains 12 HP.'],
    ['journal.cache', { c: C(ogre) }, 'Ogre se cache.', 'Ogre hides.'],
    ['journal.cache.rate', { c: C(ogre) }, 'Ogre tente de se cacher, sans y arriver.', 'Ogre tries to hide but fails.'],
    ['journal.degats', { c: C(g2), n: 4 }, 'Gobelin 2 perd 4 PV.', 'Goblin 2 loses 4 HP.'],
    ['journal.degats', { c: C(g2), n: 1 }, 'Gobelin 2 perd 1 PV.', 'Goblin 2 loses 1 HP.'],
    ['journal.vaincu', { c: C(g1) }, 'Gobelin 1 est vaincu.', 'Goblin 1 is defeated.'],
    ['journal.explose', { c: C(g1) }, 'Gobelin 1 explose.', 'Goblin 1 explodes.'],
    ['journal.lien', { c: C(h2) }, 'Lien de protection : Anselme prend la moitié du coup.', 'Warding Bond: Anselm takes half the blow.'],
    ['journal.temporaires.perdus', { c: C(h), n: 3 }, 'Brunehaut perd 3 PV temporaires.', 'Brunhild loses 3 temporary HP.'],
    ['journal.echappe', { c: C(h) }, 'Brunehaut échappe à la mort.', 'Brunhild cheats death.'],
    ['journal.inconscient', { c: C(h) }, 'Brunehaut tombe inconscient.', 'Brunhild falls unconscious.'],
    ['journal.soin', { c: C(h), n: 7 }, 'Brunehaut récupère 7 PV.', 'Brunhild regains 7 HP.'],
    ['journal.devie', { c: C(g1) }, 'Gobelin 1 dévie le coup.', 'Goblin 1 deflects the blow.'],
    ['journal.redirige', { c: C(g1), c2: C(ogre), c3: C(h), a: W('redirection') }, 'Gobelin 1 échange sa place avec Ogre (Redirection) : Ogre reçoit le coup de Brunehaut.', 'Goblin 1 swaps places with Ogre (Redirect Attack): Ogre takes the blow from Brunhild.'],
    ['journal.devie.tir', { c: C(g1), c2: C(h), a: W('deviation'), n: 11 }, 'Gobelin 1 détourne le tir de Brunehaut (Déviation de projectile) : 11 dégâts en moins.', 'Goblin 1 deflects the missile from Brunhild (Deflect Missile): 11 less damage.'],
    ['journal.devie.force', { c: C(g1), c2: C(h), a: W('deviation'), n: 11 }, 'Gobelin 1 renvoie la force du tir sur Brunehaut (Déviation de projectile) : 11 dégâts.', 'Goblin 1 redirects the missile’s force at Brunhild (Deflect Missile): 11 damage.'],
    ['journal.devie.evite', { c: C(g1), c2: C(h), a: W('deviation') }, 'Brunehaut évite la force renvoyée par Gobelin 1 (Déviation de projectile).', 'Brunhild avoids the force redirected by Goblin 1 (Deflect Missile).'],
    ['journal.carapace', { c: C(g1), c2: C(h), k: K(CARTES.projectile), a: W('carapace') }, 'Gobelin 1 est protégé par sa Carapace réfléchissante : Projectile magique de Brunehaut ne fait rien.', 'Goblin 1 is protected by its Reflective Carapace: Magic Missile from Brunhild does nothing.'],
    ['journal.carapace.renvoi', { c: C(g1), c2: C(h), k: K(CARTES.projectile), a: W('carapace'), n: 9 }, 'Gobelin 1 renvoie Projectile magique de Brunehaut par sa Carapace réfléchissante : Brunehaut subit 9 dégâts.', 'Goblin 1 reflects Magic Missile from Brunhild with its Reflective Carapace: Brunhild takes 9 damage.'],
    ['journal.divise', { c: C(g1), a: 20, b: 19, d: C(ogre) }, 'Gobelin 1 se divise : 20 PV pour Gobelin 1, 19 PV pour Ogre, qui agira à la manche suivante.', 'Goblin 1 splits: 20 HP for Goblin 1, 19 HP for Ogre, which will act next round.'],
    ['journal.divise.plein', { c: C(g1) }, 'Il n’y a plus de place : Gobelin 1 ne se divise pas.', 'There is no room left: Goblin 1 does not split.'],
    ['journal.membre', { c: C(g1), d: C(ogre) }, 'Membres détachés : Gobelin 1 a subi un coup tranchant de trop, un membre se détache et devient Ogre, qui agira à la manche suivante.', 'Loathsome Limbs: Goblin 1 took one slashing blow too many, a limb is severed and becomes Ogre, which will act next round.'],
    ['journal.membre.plein', { c: C(g1) }, 'Il n’y a plus de place : le membre de Gobelin 1 ne se détache pas.', 'There is no room left: Goblin 1’s limb is not severed.'],
    ['journal.specter', { c: C(g1), c2: C(h), d: C(ogre) }, 'Création de spectre : Gobelin 1 voit l’esprit de Brunehaut se lever en Ogre, qui agira à la manche suivante.', 'Create Specter: Goblin 1 sees the spirit of Brunhild rise as Ogre, which will act next round.'],
    ['journal.specter.plein', { c: C(g1), c2: C(h) }, 'Il n’y a plus de place : l’esprit de Brunehaut ne se lève pas pour Gobelin 1.', 'There is no room left: the spirit of Brunhild does not rise for Goblin 1.'],
    ['journal.arbres', { c: C(g1), n: 1, liste: C(ogre) }, 'Animation des arbres : Gobelin 1 réveille 1 arbre : Ogre.', 'Animate Trees: Goblin 1 awakens 1 tree: Ogre.'],
    ['journal.arbres', { c: C(g1), n: 2, liste: `${C(ogre)},${ogre.id}` }, 'Animation des arbres : Gobelin 1 réveille 2 arbres : Ogre, Ogre.', 'Animate Trees: Goblin 1 awakens 2 trees: Ogre, Ogre.'],
    ['journal.consomme', { c: C(g1), c2: C(h), n: 10 }, 'Vol de vie : Gobelin 1 boit la vie de Brunehaut, qui meurt, et regagne 10 PV.', 'Consume Life: Goblin 1 drinks the life of Brunhild, who dies, and regains 10 HP.'],
    ['journal.consomme.tente', { c: C(g1), c2: C(h) }, 'Vol de vie : Gobelin 1 tente de boire la vie de Brunehaut.', 'Consume Life: Goblin 1 tries to drink the life of Brunhild.'],
    ['journal.arbres.tombent', { c: C(g1), liste: `${C(ogre)},${ogre.id}` }, 'Gobelin 1 tombe : ses arbres s’effondrent (Ogre, Ogre).', 'Goblin 1 falls: its trees collapse (Ogre, Ogre).'],
    ['journal.aversion', { c: C(g1) }, 'Aversion au feu : Gobelin 1 brûle, et attaquera avec désavantage jusqu’à la fin de son prochain tour.', 'Aversion to Fire: Goblin 1 is burned, and will attack with disadvantage until the end of its next turn.'],
    ['journal.tourbillon', { c: C(g1), c2: C(h), a: W('tourbillon'), n: 2 }, 'Gobelin 1 réagit (Tourbillon de sable) au coup de Brunehaut : sa CA monte de 2 contre ce coup, puis il change de rang.', 'Goblin 1 reacts (Whirlwind of Sand) to the blow from Brunhild: its AC rises by 2 against that blow, then it changes rank.'],
    ['journal.tourbillon.aveugle', { c: C(g1), c2: C(h), a: W('tourbillon') }, 'Gobelin 1 aveugle Brunehaut (Tourbillon de sable) jusqu’à la fin de son prochain tour.', 'Goblin 1 blinds Brunhild (Whirlwind of Sand) until the end of its next turn.'],
    ['journal.poursuite', { c: C(g1), c2: C(h), a: W('poursuite') }, 'Gobelin 1 se téléporte à l’avant pour se rapprocher de Brunehaut (Poursuite).', 'Goblin 1 teleports to the front to get closer to Brunhild (Pursuit).'],
    ['journal.ingeniosite', { c: C(g1), c2: C(ogre), a: W('ingeniosite'), n: 2 }, 'Gobelin 1 ajoute +2 à la sauvegarde de Ogre (Éclair d’ingéniosité).', 'Goblin 1 adds +2 to the saving throw of Ogre (Burst of Ingenuity).'],
    ['journal.bouclier', { c: C(ogre), x: 'l:unicorn|Bouclier scintillant', c2: C(g1), n: 10, ca: 2 }, 'Ogre protège Gobelin 1 (Bouclier scintillant) : 10 PV temporaires et +2 à la CA jusqu’à la fin de son prochain tour.', 'Ogre shields Goblin 1 (Shimmering Shield): 10 temporary HP and +2 AC until the end of its next turn.'],
    ['journal.protection', { c: C(g1), c2: C(ogre), n: 5 }, 'Protection : Gobelin 1 s’interpose, Ogre gagne +5 à la CA contre ce coup et jusqu’à la fin de la manche.', 'Protection: Goblin 1 steps in, Ogre gains +5 to AC against this blow and until the end of the round.'],
    ['journal.cri', { c: C(g1), n: 16 }, 'Cri de guerre : Gobelin 1 gagne 16 PV temporaires et l’avantage à ses attaques jusqu’au début de son prochain tour.', 'War Cry: Goblin 1 gains 16 temporary HP and advantage on its attacks until the start of its next turn.'],
    ['journal.disparait', { c: C(g1) }, 'Disparition : Gobelin 1 devient invisible tant qu’il se concentre.', 'Vanish: Goblin 1 turns invisible while it concentrates.'],
    ['journal.disparition.fin', { c: C(g1) }, 'Gobelin 1 redevient visible.', 'Goblin 1 becomes visible again.'],
    ['journal.attaque', { c: C(h), k: K(arme), c2: C(g1), w: W('touche') }, 'Brunehaut, Épée longue sur Gobelin 1 : touche.', 'Brunhild, Longsword on Goblin 1: hit.'],
    ['journal.attaque.plus', { c: C(h), k: K(sort), c2: C(ogre), w: W('critique'), plus: W('sournoise') }, 'Brunehaut, Boule de feu sur Ogre : coup critique, attaque sournoise.', 'Brunhild, Fireball on Ogre: critical hit, sneak attack.'],
    ['journal.attaque.plus', { c: C(h), k: K(arme), c2: C(ogre), w: W('effleure'), plus: W('frenesie') }, 'Brunehaut, Épée longue sur Ogre : effleure, frénésie.', 'Brunhild, Longsword on Ogre: graze, frenzy.'],
    ['journal.contact', { c: C(h), c2: C(g1) }, 'Brunehaut se blesse au contact de Gobelin 1.', 'Brunhild is hurt on contact with Goblin 1.'],
    ['journal.joue', { c: C(h2), k: K(sort) }, 'Anselme joue Boule de feu.', 'Anselm plays Fireball.'],
    ['journal.temporaires.a', { c: C(h), n: 5 }, 'Brunehaut a 5 PV temporaires.', 'Brunhild has 5 temporary HP.'],
    ['journal.tourne', { c: C(g1), c2: C(h) }, 'Gobelin 1 se tourne vers Brunehaut.', 'Goblin 1 turns toward Brunhild.'],
    ['journal.esprit', { c: C(h) }, 'L’esprit de Brunehaut reste fermé.', 'Brunhild’s mind stays closed.'],
    ['journal.sort.hors', { c: C(h) }, 'Le sort n’atteint pas Brunehaut.', 'The spell does not reach Brunhild.'],
    ['journal.coup.part', { c: C(g1), a: att(g1), c2: C(h2) }, 'Gobelin 1, Épée courte : le coup part sur Anselme.', 'Goblin 1, Shortsword: the blow goes to Anselm.'],
    ['journal.ne.peut.agir', { c: C(g1) }, 'Gobelin 1 ne peut pas agir.', 'Goblin 1 cannot act.'],
    ['journal.ne.peut.atteindre', { c: C(g1) }, 'Gobelin 1 ne peut atteindre personne.', 'Goblin 1 cannot reach anyone.'],
    ['journal.erre', { c: C(g1) }, 'Gobelin 1 erre sans frapper.', 'Goblin 1 wanders without striking.'],
    ['journal.trop.lent', { c: C(g1) }, 'Gobelin 1 est trop lent pour frapper encore.', 'Goblin 1 is too slow to strike again.'],
    ['journal.silence', { c: C(g1), a: att(g1) }, 'Gobelin 1, réduit au silence, ne peut pas lancer Épée courte.', 'Goblin 1, silenced, cannot cast Shortsword.'],
    ['journal.soigne', { c: C(g1), a: att(g1), c2: C(g2), n: 5 }, 'Gobelin 1, Épée courte : Gobelin 2 récupère 5 PV.', 'Goblin 1, Shortsword: Goblin 2 regains 5 HP.'],
    ['journal.vise.heros', { c: C(g1), a: att(g1), c2: C(h) }, 'Gobelin 1 : Épée courte sur Brunehaut.', 'Goblin 1: Shortsword on Brunhild.'],
    ['journal.vise.rang', { c: C(ogre), a: A(ogre, { nom: 'Massue' }), r: R('avant') }, 'Ogre : Massue sur le rang avant.', 'Ogre: Greatclub on the front rank.'],
    ['journal.vise.rang', { c: C(ogre), a: A(ogre, { nom: 'Massue' }), r: R('arriere') }, 'Ogre : Massue sur le rang arrière.', 'Ogre: Greatclub on the back rank.'],
    ['journal.attaque.rate', { a: att(g1), c: C(h) }, 'Épée courte n’atteint pas Brunehaut.', 'Shortsword does not reach Brunhild.'],
    ['journal.monstre', { c: C(g1), a: att(g1), c2: C(h), w: W('rate') }, 'Gobelin 1, Épée courte sur Brunehaut : raté.', 'Goblin 1, Shortsword on Brunhild: miss.'],
    ['journal.monstre.opportunite', { c: C(g1), a: att(g1), c2: C(h), w: W('touche') }, 'Gobelin 1, attaque d’opportunité, Épée courte sur Brunehaut : touche.', 'Goblin 1, opportunity attack, Shortsword on Brunhild: hit.'],
    ['journal.monstre.legendaire', { c: C(ogre), a: A(ogre, { nom: 'Massue' }), c2: C(h), w: W('critique') }, 'Ogre, action légendaire, Massue sur Brunehaut : coup critique.', 'Ogre, legendary action, Greatclub on Brunhild: critical hit.'],
    ['journal.legendaire.action', { c: C(ogre), x: 'l:dragon-rouge-adulte|Bond' }, 'Ogre, action légendaire : Bond.', 'Ogre, legendary action: Pounce.'],
    ['journal.legendaire.soin', { c: C(ogre), x: 'l:aboleth|Drain psychique', n: 5 }, 'Ogre, action légendaire : Drain psychique, regagne 5 PV.', 'Ogre, legendary action: Psychic Drain, regains 5 HP.'],
    ['journal.image', { c: C(h2) }, 'Le coup détruit une image de Anselme.', 'The blow destroys an image of Anselm.'],
    ['journal.reaction.auto', { c: C(h), k: K(CARTES.interposer ?? sort) }, `Réaction automatique de Brunehaut : ${(CARTES.interposer ?? sort).nom}.`, `Automatic reaction from Brunhild: ${(CARTES.interposer ? 'Interpose' : 'Fireball')}.`],
    ['journal.reaction', { c: C(h), k: K(sort) }, 'Brunehaut réagit : Boule de feu.', 'Brunhild reacts: Fireball.'],
    ['journal.sort.echoue', { a: att(g1), c: C(g1) }, 'Épée courte : le sort de Gobelin 1 échoue.', 'Shortsword: Goblin 1’s spell fails.'],
    ['journal.beni', { c: C(ogre), a: att(g1), c2: `c:${ogre.id},${g1.id}` }, 'Ogre lance Épée courte : Ogre, Gobelin 1 reçoivent +2 aux attaques et aux sauvegardes.', 'Ogre casts Shortsword: Ogre, Goblin 1 gain +2 to attack rolls and saving throws.'],
    ['journal.protege.monstre', { c: C(ogre), a: att(g1), c2: C(g1) }, 'Ogre lance Épée courte sur Gobelin 1.', 'Ogre casts Shortsword on Goblin 1.'],
    ['journal.leve', { c: C(ogre), a: att(g1), c2: C(g1), e: E(g1, 'entrave') }, 'Ogre lance Épée courte : Gobelin 1 s’en libère (entravé).', 'Ogre casts Shortsword: Goblin 1 is freed (restrained).'],
    ['journal.dissipe', { c: C(ogre), a: att(g1), c2: C(h), e: E(h, 'beni') }, 'Ogre lance Épée courte : Brunehaut perd un effet de sort (béni).', 'Ogre casts Shortsword: Brunhild loses a spell effect (blessed).'],
    ['journal.sort.bonus', { c: C(ogre), a: att(g1) }, 'Ogre lance Épée courte (action bonus).', 'Ogre casts Shortsword (bonus action).'],
    ['journal.voile', { c: C(ogre), a: att(g1), r: R('avant') }, 'Ogre lance Épée courte : le rang avant des monstres devient difficile à voir, les attaques y ont un désavantage.', 'Ogre casts Shortsword: the monsters’ front rank is hard to see, attacks there have disadvantage.'],
    ['journal.voile.fin', { c: C(ogre), a: att(g1) }, 'Ogre : Épée courte se dissipe.', 'Ogre: Shortsword fades.'],
    ['journal.concentration.monstre', { c: C(ogre), a: att(g1) }, 'Ogre perd sa concentration sur Épée courte.', 'Ogre loses concentration on Shortsword.'],
    ['journal.contresort', { c: C(ogre), a: att(g1), k: K(CARTES.projectile), c2: C(g1) }, 'Ogre lance Épée courte contre Projectile magique de Gobelin 1.', 'Ogre casts Shortsword against Magic Missile from Goblin 1.'],
    ['journal.contresort.echec', { c: C(g1), k: K(CARTES.projectile) }, 'Projectile magique de Gobelin 1 n’a aucun effet : l’action est perdue, mais l’emplacement est gardé.', 'Goblin 1’s Magic Missile has no effect: the action is lost, but the spell slot is kept.'],
    ['journal.coup.devient', { w: W('rate') }, 'Le coup devient : raté.', 'The blow becomes: miss.'],
    ['journal.reduits', { n: 3 }, 'Dégâts réduits à 3.', 'Damage reduced to 3.'],
    ['journal.pare', undefined, 'Coup entièrement paré.', 'Blow fully parried.'],
    ['journal.rappel', { c: C(h2) }, 'Rappel de sort : Anselme garde son emplacement.', 'Spell Recall: Anselm keeps the spell slot.'],
    ['journal.piege.heros', { c: C(h), n: 7 }, 'Piège ! Brunehaut tombe dans une fosse cachée et subit 7 dégâts. Le piège est utilisé.', 'Trap! Brunhild falls into a hidden pit and takes 7 damage. The trap is spent.'],
    ['journal.piege.heros.rien', { c: C(h) }, 'Piège ! Brunehaut tombe dans une fosse cachée mais n’a rien. Le piège est utilisé.', 'Trap! Brunhild falls into a hidden pit but is unharmed. The trap is spent.'],
    ['journal.piege.monstre', { c: C(g2) }, 'Piège ! Gobelin 2 tombe dans une fosse cachée. Le piège est utilisé.', 'Trap! Goblin 2 falls into a hidden pit. The trap is spent.'],
    ['journal.passe.avant', { c: C(g1) }, 'Gobelin 1 passe à l’avant.', 'Goblin 1 moves to the front.'],
    ['journal.elan', { c: C(g1), c2: C(h) }, 'Gobelin 1 fonce sur Brunehaut, avec son élan.', 'Goblin 1 charges Brunhild at a run.'],
    ['journal.enchaine', { c: C(g1), a: att(g1) }, 'Gobelin 1 enchaîne avec Épée courte.', 'Goblin 1 follows up with Shortsword.'],
    ['journal.dechaine', { c: C(g1), c2: C(h) }, 'Gobelin 1 se déchaîne : un coup de plus sur Brunehaut.', 'Goblin 1 goes on a rampage: one more blow on Brunhild.'],
    ['journal.furieux', { c: C(g1) }, 'Gobelin 1 devient fou furieux : il frappe n’importe qui.', 'Goblin 1 goes berserk: it strikes anyone.'],
    ['journal.passe.arriere', { c: C(h) }, 'Brunehaut passe à l’arrière.', 'Brunhild moves to the back.'],
    ['journal.fouille.trouve', { c: C(h), w: W('lavant') }, 'Brunehaut fouille l’avant : une fosse cachée ! Elle est désamorcée, personne n’est blessé.', 'Brunhild searches the front: a hidden pit! It is disarmed, nobody is hurt.'],
    ['journal.fouille.rien', { c: C(h), w: W('larriere') }, 'Brunehaut fouille l’arrière : rien trouvé.', 'Brunhild searches the back: nothing found.'],
    ['journal.zone.degats', { z: Z('feu'), c: C(h), n: 4 }, 'Rang en feu : Brunehaut subit 4 dégâts.', 'Burning rank: Brunhild takes 4 damage.'],
    ['journal.zone.degats', { z: Z('ronces'), c: C(g1), n: 2 }, 'Rang de ronces : Gobelin 1 subit 2 dégâts.', 'Brambles rank: Goblin 1 takes 2 damage.'],
    ['journal.zone.resiste', { z: Z('braises'), c: C(h) }, 'Rang de braises : Brunehaut y résiste.', 'Embers rank: Brunhild resists.'],
    ['journal.zone.passe.heros.avant', { z: Z('feu') }, 'Rang en feu : la zone passe à l’avant du groupe.', 'Burning rank: the zone moves to the party’s front.'],
    ['journal.zone.passe.heros.arriere', { z: Z('feu') }, 'Rang en feu : la zone passe à l’arrière du groupe.', 'Burning rank: the zone moves to the party’s back.'],
    ['journal.zone.passe.monstres.avant', { z: Z('ronces') }, 'Rang de ronces : la zone passe à l’avant des monstres.', 'Brambles rank: the zone moves to the monsters’ front.'],
    ['journal.zone.passe.monstres.arriere', { z: Z('braises') }, 'Rang de braises : la zone passe à l’arrière des monstres.', 'Embers rank: the zone moves to the monsters’ back.'],
    ['journal.releve', { c: C(h) }, 'Brunehaut se relève et perd son déplacement.', 'Brunhild gets up and loses their movement.'],
    ['journal.regenere', { c: C(ogre), n: 10 }, 'Ogre régénère 10 PV.', 'Ogre regenerates 10 HP.'],
    ['journal.phase.furie', { c: C(ogre) }, 'Ogre entre en furie.', 'Ogre flies into a fury.'],
    ['journal.phase.phylactere', { c: C(ogre) }, 'Ogre puise dans son phylactère.', 'Ogre draws on its phylactery.'],
    ['journal.phase.releve', { c: C(ogre) }, 'Ogre relève les morts.', 'Ogre raises the dead.'],
    ['journal.phase.sarcophages', { c: C(ogre) }, 'Des sarcophages s’ouvrent autour de Ogre.', 'Sarcophagi open around Ogre.'],
    ['journal.phase.blizzard', { c: C(ogre) }, 'Ogre déchaîne un blizzard.', 'Ogre unleashes a blizzard.'],
    ['journal.phase.fureur', { c: C(ogre) }, 'Ogre entre dans une fureur ardente.', 'Ogre flies into a blazing rage.'],
    ['journal.phase.givre', { c: C(ogre) }, 'Ogre se couvre de givre.', 'Ogre covers itself in frost.'],
    ['journal.phase.danse', { c: C(ogre) }, 'Ogre entame la danse des lames.', 'Ogre begins its dance of blades.'],
    ['journal.phase.embrasement', { c: C(ogre) }, 'Ogre s’embrase.', 'Ogre bursts into flames.'],
    ['journal.phase.forge', { c: C(ogre) }, 'Ogre rallume son cœur de forge.', 'Ogre rekindles its forge heart.'],
    ['journal.invoque', { n: 1, liste: C(ogre) }, '1 renfort arrive : Ogre.', '1 reinforcement arrives: Ogre.'],
    ['journal.invoque', { n: 2, liste: `${C(ogre)},${ogre.id}` }, '2 renforts arrivent : Ogre, Ogre.', '2 reinforcements arrive: Ogre, Ogre.'],
    ['journal.invoque.aucun', undefined, 'Il n’y a plus de place : aucun renfort n’arrive.', 'There is no room left: no reinforcement arrives.'],
    ['journal.phase.brume', { c: C(ogre) }, 'Ogre prend sa forme de brume.', 'Ogre takes its mist form.'],
    ['journal.phase.chaudron', { c: C(ogre) }, 'Ogre agite son chaudron : des grenouilles en jaillissent.', 'Ogre stirs the cauldron, and frogs leap out of it.'],
    ['journal.mourant.releve', { c: C(h) }, 'Brunehaut se relève avec 1 PV.', 'Brunhild gets up with 1 HP.'],
    ['journal.mourant.meurt', { c: C(h) }, 'Brunehaut meurt.', 'Brunhild dies.'],
    ['journal.mourant.stable', { c: C(h) }, 'Brunehaut est stable.', 'Brunhild is stable.'],
    ['journal.mourant.lutte', { c: C(h), succes: 1, echecs: 1 }, 'Brunehaut lutte (1 succès, 1 échec).', 'Brunhild struggles (1 success, 1 failure).'],
    ['journal.mourant.lutte', { c: C(h), succes: 2, echecs: 2 }, 'Brunehaut lutte (2 succès, 2 échecs).', 'Brunhild struggles (2 successes, 2 failures).'],
    ['journal.mourant.lutte', { c: C(h), succes: 0, echecs: 0 }, 'Brunehaut lutte (0 succès, 0 échec).', 'Brunhild struggles (0 successes, 0 failures).'],
    ['refus.inconscient', { c: C(h) }, 'Brunehaut est inconscient.', 'Brunhild is unconscious.'],
    ['refus.reaction', undefined, 'Une réaction se joue quand un coup porte.', 'A reaction is played when a blow lands.'],
    ['refus.antimagie', undefined, 'Le champ antimagie étouffe ses sorts.', 'The antimagic field smothers spells.'],
    ['refus.sans.sorts', undefined, 'Aucun ennemi ne lance de sorts.', 'No enemy casts spells.'],
    ['refus.sans.niveau', undefined, 'Aucun ennemi ne lance de sort de niveau 1 à 5.', 'No enemy casts a spell of level 1 to 5.'],
    ['refus.sans.esprit', undefined, 'Aucun ennemi n’attaque l’esprit.', 'No enemy attacks the mind.'],
    ['refus.action', undefined, 'Action déjà utilisée cette manche.', 'Action already used this round.'],
    ['refus.bonus', undefined, 'Action bonus déjà utilisée cette manche.', 'Bonus action already used this round.'],
    ['refus.emplacement', { n: 3 }, 'Plus d’emplacement de sort de niveau 3.', 'No spell slot of level 3 left.'],
    ['refus.fougue', undefined, 'L’action est encore disponible.', 'The action is still available.'],
    ['refus.visee', undefined, 'Le déplacement est déjà utilisé.', 'Movement already used.'],
    ['refus.cacher', undefined, 'Il faut être à l’arrière pour se cacher.', 'You must be in the back to hide.'],
    ['refus.recharge.niveau', { n: 2 }, 'Aucun emplacement de niveau 2 à récupérer.', 'No slot of level 2 to recover.'],
    ['refus.recharge.pleins', undefined, 'Aucun emplacement à récupérer : ils sont pleins.', 'No slot to recover: they are all full.'],
    ['refus.soin.moitie', undefined, 'Aucun héros sous la moitié de ses PV.', 'No hero below half their HP.'],
    ['refus.personne.blesse', undefined, 'Personne n’est blessé.', 'Nobody is hurt.'],
    ['refus.pv.pleins', { c: C(h) }, 'Brunehaut a déjà tous ses PV.', 'Brunhild already has full HP.'],
    ['refus.profite', { c: C(h) }, 'Brunehaut en profite déjà.', 'Brunhild already benefits from it.'],
    ['refus.renvoi', undefined, 'Aucun mort-vivant à repousser.', 'No undead to turn.'],
    ['refus.seuil', { n: 100 }, 'Aucun ennemi à 100 PV ou moins.', 'No enemy with 100 HP or less.'],
    ['refus.dernier', undefined, 'Inutile contre le dernier ennemi : il reviendrait aussitôt.', 'Pointless against the last enemy: it would come back at once.'],
    ['refus.melee', undefined, 'Il faut être à l’avant pour frapper en mêlée.', 'You must be in the front to strike in melee.'],
    ['refus.ranimer', undefined, 'Aucun héros n’est mort.', 'No hero is dead.'],
    ['refus.stabiliser', undefined, 'Aucun héros à stabiliser.', 'No hero to stabilize.'],
    ['refus.purge', undefined, 'Personne n’a besoin d’être libéré.', 'Nobody needs freeing.'],
    ['refus.cible.aucune', undefined, 'Aucune cible possible.', 'No possible target.'],
    ['refus.termine', undefined, 'Le combat est terminé.', 'The combat is over.'],
    ['refus.reaction.impossible', undefined, 'Cette réaction n’est pas possible.', 'This reaction is not possible.'],
    ['refus.reaction.attente', undefined, 'Une réaction est en attente.', 'A reaction is pending.'],
    ['refus.coup.aucun', undefined, 'Aucun coup en attente.', 'No blow pending.'],
    ['refus.heros.inconnu', undefined, 'Héros inconnu.', 'Unknown hero.'],
    ['refus.deplacement', undefined, 'Déplacement déjà utilisé cette manche.', 'Movement already used this round.'],
    ['refus.rang.inconnu', undefined, 'Rang inconnu.', 'Unknown rank.'],
    ['refus.carte.absente', undefined, 'Cette carte n’est pas dans la main.', 'This card is not in hand.'],
    ['refus.hors.portee', undefined, 'Cible hors d’atteinte.', 'Target out of reach.'],
    ['refus.sanctuaire', { c: C(g1) }, 'Un sanctuaire protège Gobelin 1 : visez un autre monstre, ou attendez qu’il attaque.', 'A sanctuary protects Goblin 1: target another monster, or wait until it attacks.'],
    ['refus.emplacement.indisponible', undefined, 'Cet emplacement de sort n’est pas disponible.', 'This spell slot is not available.'],
    ['refus.effort.non', undefined, 'Cette carte n’accepte pas d’effort.', 'This card does not accept effort.'],
    ['refus.effort.max', { n: 2 }, 'Pas plus de 2 cartes d’effort.', 'No more than 2 effort cards.'],
    ['refus.effort.double', undefined, 'Carte d’effort en double.', 'Effort card used twice.'],
    ['refus.effort.invalide', undefined, 'Carte d’effort invalide.', 'Invalid effort card.'],
    ['refus.cible.figure', undefined, 'Cette cible est hors d’atteinte.', 'This target is out of reach.'],
    ['refus.meneur.attente', undefined, 'Le meneur n’a pas encore choisi.', 'The game master has not chosen yet.'],
    ['refus.meneur.monstre', undefined, 'Ce monstre n’attend pas le choix du meneur.', 'This monster is not waiting for the game master.'],
    ['refus.meneur.attaque', undefined, 'Cette attaque n’est pas possible.', 'This attack is not possible.'],
    ['refus.meneur.cible', undefined, 'Cette cible n’est pas possible.', 'This target is not possible.'],
    // Ticket #199 : tenir et user.
    ['journal.etreint', { c: C(h), c2: C(g1) }, 'Gobelin 1 agrippe Brunehaut : entravé.', 'Goblin 1 grapples Brunhild: restrained.'],
    ['journal.agrippe', { c: C(h), c2: C(g1) }, 'Gobelin 1 agrippe Brunehaut : il ne peut plus lui échapper sans effort.', 'Goblin 1 grapples Brunhild, who cannot get away without an effort.'],
    ['journal.avale', { c: C(h), c2: C(g1) }, 'Gobelin 1 avale Brunehaut, qui est entravé et à l’abri des autres coups.', 'Goblin 1 swallows Brunhild, who is restrained and safe from other blows.'],
    ['journal.durable', { c: C(h), c2: C(g1) }, 'Gobelin 1 ronge Brunehaut : des dégâts à chaque manche.', 'Goblin 1 gnaws at Brunhild: damage every round.'],
    ['journal.durable.degats', { c: C(h), c2: C(g1), n: 5 }, 'Brunehaut subit 5 dégâts de Gobelin 1.', 'Brunhild takes 5 damage from Goblin 1.'],
    ['journal.durable.resiste', { c: C(h), c2: C(g1), n: 0 }, 'Brunehaut résiste aux dégâts de Gobelin 1.', 'Brunhild resists the damage from Goblin 1.'],
    ['journal.durable.fin', { c: C(h) }, 'Les dégâts qui durent sur Brunehaut cessent.', 'The lasting damage on Brunhild stops.'],
    ['journal.plaie.close', { c: C(h) }, 'Le soin referme la plaie de Brunehaut : ses dégâts cessent.', 'Healing closes the wound on Brunhild: the damage stops.'],
    ['journal.pvmax.perdus', { c: C(h), n: 6, max: 24 }, 'Les PV maximum de Brunehaut baissent de 6 : 24.', 'Brunhild’s maximum HP drops by 6: 24.'],
    ['journal.draine', { c: C(g1), n: 6 }, 'Gobelin 1 regagne 6 PV : il a bu la vie de sa victime.', 'Goblin 1 regains 6 HP, feeding on its victim’s life.'],
    ['journal.soin.bloque', { c: C(h) }, 'Le soin ne rend rien à Brunehaut : ses soins sont bloqués.', 'The healing does nothing for Brunhild: healing is blocked.'],
    ['journal.libere.tente', { c: C(h), c2: C(g1) }, 'Brunehaut tente de se libérer de Gobelin 1.', 'Brunhild tries to break free from Goblin 1.'],
    ['journal.libere', { c: C(h), c2: C(g1) }, 'Brunehaut se libère de Gobelin 1.', 'Brunhild breaks free from Goblin 1.'],
    ['journal.lache', { c: C(h), c2: C(g1) }, 'Gobelin 1 ne peut plus tenir Brunehaut : il est libre.', 'Goblin 1 can no longer hold Brunhild: free at last.'],
    ['journal.recrache', { c: C(h), c2: C(g1) }, 'Gobelin 1 recrache Brunehaut, qui tombe à terre.', 'Goblin 1 spits out Brunhild, who falls prone.'],
    ['journal.sort.cadavre', { c: C(h), c2: C(g1) }, 'Brunehaut sort du corps de Gobelin 1, à terre.', 'Brunhild climbs out of Goblin 1’s body, prone.'],
    ['journal.recrache.seuil', { c2: C(g1) }, 'Gobelin 1 a trop souffert de ce qui est dans son ventre.', 'Goblin 1 has suffered too much from what is in its belly.'],
    ['journal.faible.chute', { c: C(h), a: att(g1) }, 'Brunehaut est trop faible : Épée courte le fait tomber à 0 PV.', 'Brunhild is too weak: Shortsword drops them to 0 HP.'],
    ['journal.faible.entrave', { c: C(h), a: att(g1) }, 'Brunehaut est trop faible : Épée courte le laisse inerte, entravé.', 'Brunhild is too weak: Shortsword leaves them helpless, restrained.'],
    ['journal.riposte', { c: C(g1), c2: C(h) }, 'Gobelin 1 riposte contre Brunehaut.', 'Goblin 1 ripostes against Brunhild.'],
    ['journal.etat.fin', { c: C(h), e: E(h, 'ralenti') }, 'Brunehaut : ralenti prend fin.', 'Brunhild: slowed ends.'],
    ['journal.aura.peur', { c: C(h), c2: C(g1), a: 'a:chain-devil|Regard troublant' }, 'Gobelin 1 effraie Brunehaut (Regard troublant).', 'Goblin 1 frightens Brunhild (Unnerving Gaze).'],
    ['journal.aura.babil', { c: C(h), c2: C(g1), a: 'a:gibbering-mouther|Babillage' }, 'Gobelin 1 égare Brunehaut (Babillage) : Brunehaut est entravé jusqu’à la fin de la manche.', 'Goblin 1 bewilders Brunhild (Gibbering): Brunhild is restrained until the end of the round.'],
    ['journal.aura.epargne', { c: C(h), c2: C(g1), a: 'a:pit-fiend|Aura de terreur' }, 'Brunehaut ne craint plus Gobelin 1 (Aura de terreur) : cela n’aura plus d’effet sur lui pendant ce combat.', 'Brunhild no longer fears Goblin 1 (Fear Aura): it has no more effect on them for this combat.'],
    ['journal.charme.fin', { c: C(h), c2: C(g1) }, 'Le charme de Gobelin 1 sur Brunehaut prend fin.', 'Goblin 1’s charm on Brunhild ends.'],
    ['journal.puanteur.epargne',{ c: C(h), c2: C(g1) }, 'Brunehaut ne sent plus la puanteur de Gobelin 1 : elle n’aura plus d’effet sur lui pendant ce combat.', 'Brunhild no longer smells the stench of Goblin 1: it has no more effect on them for this combat.'],
    ['journal.lycanthropie', { c: C(h), c2: C(g1) }, 'Brunehaut est maudit par la lycanthropie de Gobelin 1 : −2 aux attaques et aux sauvegardes jusqu’au prochain repos long de la campagne, ou jusqu’à la fin du combat libre.', 'Brunhild is cursed by the lycanthropy of Goblin 1: −2 to attacks and saving throws until the campaign’s next long rest, or until the free combat ends.'],
    ['journal.lycanthropie.epargne', { c: C(h), c2: C(g1) }, 'Brunehaut résiste à la malédiction de Gobelin 1 et n’a plus rien à craindre de sa lycanthropie pendant ce combat.', 'Brunhild resists the curse of Goblin 1 and has nothing more to fear from its lycanthropy during this combat.'],
    ['journal.armure.rongee', { c: C(h), c2: C(g1), n: 2, ca: 14 }, 'L’armure de Brunehaut est rongée par Gobelin 1 : CA −2, soit 14, jusqu’à la fin du combat.', 'Brunhild’s armor is eaten away by Goblin 1: AC −2, now 14, until the end of the combat.'],
    ['journal.armure.rongee.max', { c: C(h), ca: 10 }, 'L’armure de Brunehaut ne peut pas être plus rongée : CA 10.', 'Brunhild’s armor cannot be eaten away any further: AC 10.'],
    ['journal.arme.rongee', { c: C(h), c2: C(g1), n: 1 }, 'L’arme de Brunehaut se ronge contre Gobelin 1 : −1 pour toucher jusqu’à la fin du combat.', 'Brunhild’s weapon corrodes against Goblin 1: −1 to hit until the end of the combat.'],
    ['journal.arme.rongee.max', { c: C(h), c2: C(g1), n: 4 }, 'L’arme de Brunehaut est rongée au plus : −4 pour toucher jusqu’à la fin du combat, elle ne se détruit pas.', 'Brunhild’s weapon is as corroded as it gets: −4 to hit until the end of the combat, and it is not destroyed.'],
    ['journal.antennes.perdues', { c: C(g1), a: 'a:rust-monster|Antennes' }, 'Gobelin 1 : Antennes ne trouvent aucun métal à ronger.', 'Goblin 1: Antennae find no metal to corrode.'],
    ['journal.antennes.reflexes', { c: C(g1), c2: C(h) }, 'Antennes réflexes : touché, Gobelin 1 vise Brunehaut.', 'Reflexive Antennae: hit, Goblin 1 targets Brunhild.'],
    ['journal.tete.perdue', { c: C(g1), n: 4 }, 'Une tête de Gobelin 1 meurt : il lui en reste 4.', 'One of Goblin 1’s heads dies: 4 left.'],
    ['journal.tete.derniere', { c: C(g1) }, 'La dernière tête de Gobelin 1 meurt : il tombe.', 'Goblin 1’s last head dies: it falls.'],
    ['journal.tetes.feu', { c: C(g1) }, 'Brûlé par le feu, Gobelin 1 ne repousse aucune tête.', 'Burned by fire, Goblin 1 grows no heads back.'],
    ['journal.tetes.repoussent', { c: C(g1), n: 2, t: 5, pv: 20 }, 'Gobelin 1 repousse 2 têtes, soit 5 en tout, et regagne 20 PV.', 'Goblin 1 grows 2 heads back, 5 in all, and regains 20 HP.'],
    ['journal.possession.debut', { c: C(g1), c2: C(h) }, 'Gobelin 1 disparaît dans le corps de Brunehaut : il est entravé, et son corps frappera un ami.', 'Goblin 1 vanishes into Brunhild’s body: Brunhild is restrained, and their body will strike a friend.'],
    ['journal.possession.resiste', { c: C(h), c2: C(g1) }, 'Brunehaut repousse la Possession de Gobelin 1 : il en est protégé jusqu’à la fin du combat.', 'Brunhild fends off the Possession of Goblin 1: immune to it until the end of the combat.'],
    ['journal.possession.immunise', { c: C(h), c2: C(g1) }, 'Brunehaut est déjà protégé de la Possession de Gobelin 1.', 'Brunhild is already protected from the Possession of Goblin 1.'],
    ['journal.possession.sort', { c: C(g1), c2: C(h) }, 'Gobelin 1 quitte le corps de Brunehaut et réapparaît à l’avant : Brunehaut est libre, et protégé de la Possession jusqu’à la fin du combat.', 'Goblin 1 leaves Brunhild’s body and reappears in front: Brunhild is free, and immune to the Possession until the end of the combat.'],
    ['journal.possession.tombe', { c: C(g1), c2: C(h) }, 'Brunehaut tombe à 0 PV : Gobelin 1 est chassé de son corps et réapparaît à l’avant.', 'Brunhild drops to 0 HP: Goblin 1 is driven out of their body and reappears in front.'],
    ['journal.possession.seul', { c: C(g1), c2: C(h) }, 'Plus personne à frapper : Gobelin 1 quitte le corps de Brunehaut et réapparaît à l’avant.', 'No one left to strike: Goblin 1 leaves Brunhild’s body and reappears in front.'],
    ['journal.corrosion.mentale', { c: C(g1), c2: C(h), n: 3 }, 'Gobelin 1 réagit : Brunehaut subit la corrosion mentale, 3 dégâts psychiques.', 'Goblin 1 reacts: Brunhild suffers mind corrosion, 3 psychic damage.'],
  ]
  it('la liste couvre toutes les clés', () => {
    expect([...new Set(lignes.map((l) => l[0]))].sort()).toEqual(Object.keys(GABARITS).sort())
  })
  it.each(lignes)('%s %j', (cle, params, fr, en) => {
    const m = msg(cle, params)
    expect(texteFrancais(p, m)).toBe(fr)
    expect(texteMessage(m, p, 'fr')).toBe(fr)
    const anglais = texteMessage(m, p, 'en')
    expect(anglais).toBe(en)
    sansFrancais(anglais.replace(/\u0001|\u0002/g, ''), cle)
  })
})

describe('4. cas limites', () => {
  it('un événement porte la clé, les paramètres et le texte français de la table', () => {
    for (const p of jeu.parties) for (const e of p.journal) {
      expect(e.cle, e.texte).toBeTruthy()
      expect(e.texte).toBe(texteFrancais(p, { cle: e.cle!, params: e.params }))
      expect(Object.hasOwn(JOURNAL_EN, e.cle!), e.cle).toBe(true)
    }
  })
  it('un événement sans auteur ni cible (« Manche N », fin du combat) se traduit', () => {
    const p = jeu.parties[0]
    const manche = p.journal.find((e) => e.genre === 'manche')!
    expect(manche.auteur ?? manche.cible).toBeUndefined()
    expect(texteEvenement(manche, p, 'en')).toBe('Round 1')
    expect(texteEvenement(manche, p, 'fr')).toBe('Manche 1')
    expect(texteEvenement(p.journal.at(-1)!, p, 'en')).toMatch(/^(Victory|Defeat)/)
  })
  it('un monstre en plusieurs exemplaires garde son numéro', () => {
    const p = partie()
    expect(texteMessage(msg('journal.vaincu', { c: C(p.monstres[1]) }), p, 'en')).toBe('Goblin 2 is defeated.')
    expect(texteMessage(msg('journal.vaincu', { c: C(p.monstres[1]) }), p, 'fr')).toBe('Gobelin 2 est vaincu.')
  })
  it('un nom de héros choisi par le joueur ne change jamais, et il est échappé', () => {
    const f = { ...nouvelleFiche('guerrier'), nom: 'L’<b>Os' }
    const p = nouvellePartie([f], ['gobelin'], 3)
    const noter = (q: Partie, cle: string, params: Record<string, string | number>) => q.journal.push({ genre: 'info', texte: texteFrancais(q, { cle, params }), cle, params, pvs: {} } as Evenement)
    noter(p, 'journal.degats', { c: C(p.heros[0]), n: 3 })
    expect(vueJournal(p, 'fr')).toContain('<li>L’&#60;b&#62;Os perd 3 PV.</li>')
    expect(vueJournal(p, 'en')).toContain('<li lang="en">L’&#60;b&#62;Os loses 3 HP.</li>')
    for (const langue of ['fr', 'en'] as const) expect(vueJournal(p, langue)).not.toContain('<b>')
    const q = nouvellePartie([{ ...nouvelleFiche('clerc'), nom: 'D\'Arc & "Fils"' }], ['gobelin'], 3)
    noter(q, 'journal.soin', { c: C(q.heros[0]), n: 2 })
    expect(vueJournal(q, 'en')).toContain('D&#39;Arc &#38; &#34;Fils&#34; regains 2 HP.')
    expect(vueJournal(q, 'fr')).toContain('D&#39;Arc &#38; &#34;Fils&#34; récupère 2 PV.')
  })
  it('un héros d’exemple prend son nom anglais, un monstre aussi', () => {
    const p = partie()
    expect(texteMessage(msg('journal.degats', { c: C(p.heros[0]), n: 3 }), p, 'en')).toBe('Brunhild loses 3 HP.')
    expect(texteMessage(msg('journal.degats', { c: C(p.heros[0]), n: 3 }), p, 'fr')).toBe('Brunehaut perd 3 PV.')
  })
  it('l’état effrayé dépend du camp en français, pas en anglais', () => {
    const p = partie()
    const [h] = p.heros
    const [m] = p.monstres
    expect(texteFrancais(p, msg('journal.etat', { c: C(h), e: E(h, 'effraye') }))).toBe('Brunehaut : effrayé.')
    expect(texteFrancais(p, msg('journal.etat', { c: C(m), e: E(m, 'effraye') }))).toBe('Gobelin 1 : en fuite.')
    for (const x of [h, m]) expect(texteMessage(msg('journal.etat', { c: C(x), e: E(x, 'effraye') }), p, 'en')).toMatch(/: frightened\.$/)
  })
  it('un rang, une zone et une carte se traduisent par leur identifiant', () => {
    const p = partie()
    const [h] = p.heros
    expect(texteMessage(msg('journal.zone.degats', { z: Z('ronces'), c: C(h), n: 1 }), p, 'en')).toBe('Brambles rank: Brunhild takes 1 damage.')
    expect(texteMessage(msg('journal.joue', { c: C(h), k: K(baseDe(h)) }), p, 'en')).toBe('Brunhild plays Longsword.')
  })
  it('un identifiant de combattant inconnu ne casse rien', () => {
    expect(texteMessage(msg('journal.vaincu', { c: 'c:nul' }), partie(), 'en')).toBe('nul is defeated.')
  })
  it('un refus se lit dans les deux langues, une carte à emplacement, une réaction, un effort aussi', () => {
    const p = partie()
    const h = p.heros[2]
    h.emplacements = h.emplacements.map(() => 0)
    h.action = true
    const sortCarte = h.main.map((c) => CARTES[c.carte]).find((c) => c.emplacement > 0 && !c.attaque?.genre?.startsWith('arme'))!
    const m = motifRefusCarte(p, h, sortCarte)!
    expect(m.cle).toBe('refus.emplacement')
    expect(texteMessage(m, p, 'fr')).toMatch(/^Plus d’emplacement de sort de niveau \d\.$/)
    expect(texteMessage(m, p, 'en')).toMatch(/^No spell slot of level \d left\.$/)
    const reaction = Object.values(CARTES).find((c) => c.type === 'reaction')!
    expect(texteMessage(motifRefusCarte(p, p.heros[0], reaction)!, p, 'en')).toBe('A reaction is played when a blow lands.')
    const uid = p.heros[0].main[0].uid
    expect(texteMessage(motifRefus(p, { type: 'base', heros: p.heros[0].id, cible: p.monstres[0].id, effort: [uid, uid, uid] })!, p, 'en')).toMatch(/^(No more than 2 effort cards|This card does not accept effort|Target out of reach)\.$/)
  })
  it('un héros inconscient, un combat terminé', () => {
    const p = partie()
    p.heros[0].pv = 0
    expect(texteMessage(motifRefus(p, { type: 'esquive', heros: p.heros[0].id })!, p, 'en')).toBe('Brunhild is unconscious.')
    expect(texteMessage(motifRefus(p, { type: 'esquive', heros: p.heros[0].id })!, p, 'fr')).toBe('Brunehaut est inconscient.')
    p.phase = 'victoire'
    expect(texteMessage(motifRefus(p, { type: 'fin' })!, p, 'en')).toBe('The combat is over.')
  })
  it('texteRefus : un message, un texte déjà écrit (français), ou rien', () => {
    const p = partie()
    expect(texteRefus(undefined, p, 'en')).toBe('')
    expect(texteRefus('', p, 'en')).toBe('')
    expect(texteRefus('Il manque une cible.', p, 'fr')).toBe('Il manque une cible.')
    expect(texteRefus('Il manque une cible.', p, 'en')).toMatch(/Il manque une cible\./)
    expect(texteRefus({ cle: 'refus.action' }, p, 'en')).toBe('Action already used this round.')
  })
})

describe('5. contrôle final : des combats entiers en anglais ne contiennent plus de français', () => {
  const noms = scenarios().map((s) => s.nom)
  it('joue plusieurs combats (graines, rencontres prêtes et libres, terrains)', () => {
    expect(jeu.parties.length).toBeGreaterThanOrEqual(15)
    expect(new Set(noms.map((n) => n.split(' ')[0])).size).toBeGreaterThan(3)
    expect(new Set(scenarios().map((s) => s.graine)).size).toBe(scenarios().length)
    expect(jeu.parties.some((p) => p.phase === 'victoire')).toBe(true)
    expect(jeu.parties.some((p) => Object.keys(p.terrain ?? {}).length > 0)).toBe(true)
  })
  it('le journal ouvert en anglais, ligne par ligne', () => {
    for (const p of jeu.parties) {
      const html = vueJournal(p, 'en')
      expect(html).not.toContain('lang="fr"')
      sansFrancais(texte(html).replace(/\u0001|\u0002/g, ''))
      for (const e of p.journal) sansFrancais(texteEvenement(e, p, 'en').replace(/\u0001|\u0002/g, ''), e.texte)
      expect(html.match(/<li/g)!.length).toBe(p.journal.length)
    }
  })
  it('chaque action refusée, à chaque instant de chaque combat, a une raison anglaise', () => {
    const vus = new Set<string>()
    for (const s of scenarios()) {
      jouer(s, (p) => {
        for (const a of essais(p)) {
          const m = motifRefus(p, a)
          if (!m) continue
          const en = texteMessage(m, p, 'en')
          vus.add(m.cle)
          sansFrancais(en.replace(/\u0001|\u0002/g, ''), m.cle)
          expect(en).not.toMatch(/\{\w+/)
        }
        for (const h of p.heros) for (const c of h.main) {
          const m = motifRefusCarte(p, h, CARTES[c.carte])
          if (m) { sansFrancais(texteMessage(m, p, 'en'), m.cle); vus.add(m.cle) }
        }
      })
    }
    expect(vus.size).toBeGreaterThanOrEqual(20)
  })
  it('l’écran de combat entier, à chaque étape, sans français (scène, statut, cartes bloquées, infobulles)', () => {
    const s = scenarios()[3]
    jouer(s, (p) => {
      if (p.phase !== 'heros') return
      const e = p.journal.at(-1)
      const html = vueCombat(vue(p, 'en', { scene: e ?? null, message: motifRefus(p, { type: 'rang', heros: 'nul' }) ?? '' }))
      sansFrancais(texte(html).replace(/Sheet: \S+/, '').replace(/\u0001|\u0002/g, ''))
      expect(html).not.toMatch(/data-refus="[^"]*(déjà|Aucun|Plus d)/)
    })
  })
  it('la scène du milieu : le texte de l’événement, en anglais', () => {
    const p = jeu.parties[0]
    const e = p.journal.find((x) => x.genre === 'attaque')!
    const en = vueCombat(vue(p, 'en', { scene: e }))
    expect(en).toContain(`<p lang="en">${esc(texteEvenement(e, p, 'en'))}</p>`)
    expect(vueCombat(vue(p, 'fr', { scene: e }))).toContain(`<p>${esc(e.texte)}</p>`)
  })
  it('le texte de la scène de repos : un refus du moteur, traduit', () => {
    const p = partie()
    const m = vueCombat(vue(p, 'en', { message: msg('refus.cible.figure') }))
    expect(m).toContain('<p role="status" lang="en">This target is out of reach.</p>')
    expect(vueCombat(vue(p, 'fr', { message: msg('refus.cible.figure') }))).toContain('<p role="status">Cette cible est hors d’atteinte.</p>')
  })
  it('une carte refusée : data-refus et infobulle suivent la langue', () => {
    const p = partie()
    p.heros[0].action = false
    const en = vuePupitre(vue(p, 'en'))
    expect(en).toContain('data-refus="Action already used this round."')
    expect(vuePupitre(vue(p, 'fr'))).toContain('data-refus="Action déjà utilisée cette manche."')
  })
})

describe('6. changement de langue en plein combat', () => {
  it('le journal d’un combat en cours se relit dans l’autre langue, sans rien recommencer', () => {
    const p = jeu.parties[1]
    const avant = JSON.stringify(p.journal)
    const [fr, en, fr2] = [vueJournal(p, 'fr'), vueJournal(p, 'en'), vueJournal(p, 'fr')]
    expect(fr).toBe(fr2)
    expect(fr).not.toBe(en)
    expect(fr).toContain('Manche 1')
    expect(en).toContain('Round 1')
    expect(fr).not.toContain('lang=')
    expect(JSON.stringify(p.journal)).toBe(avant)
  })
  it('un message affiché se relit lui aussi', () => {
    const p = partie()
    const m = { cle: 'refus.action' }
    expect(vuePupitre(vue(p, 'fr', { message: m }))).toContain('Action déjà utilisée cette manche.')
    expect(vuePupitre(vue(p, 'en', { message: m }))).toContain('Action already used this round.')
  })
  it('le détail du destin suit la langue', () => {
    const p = jeu.parties[0]
    const e = p.journal.find((x) => x.destin && x.destin.tirees.length === 2) ?? p.journal.find((x) => x.destin)!
    const { tirees, total, contre } = e.destin!
    expect(vueJournal(p, 'fr')).toContain(`Destin ${tirees.join(' et ')}, total ${total} contre ${contre}.`)
    expect(vueJournal(p, 'en')).toContain(`Fate ${tirees.join(' and ')}, total ${total} against ${contre}.`)
  })
})

describe('7. sauvegardes enregistrées avant le ticket', () => {
  it('un journal sans clés s’affiche en français, sous lang="fr" en anglais, sans erreur', () => {
    const p = JSON.parse(JSON.stringify(jeu.parties[0])) as Partie
    for (const e of p.journal) { delete e.cle; delete e.params }
    expect(vueJournal(p, 'fr')).toBe(vueJournal(jeu.parties[0], 'fr'))
    const en = vueJournal(p, 'en')
    expect(en).toContain('<span lang="fr">Manche 1</span>')
    expect(en.match(/<span lang="fr">/g)!.length).toBe(p.journal.length)
    expect(() => vueCombat(vue(p, 'en', { scene: p.journal[1] }))).not.toThrow()
    expect(vueCombat(vue(p, 'en', { scene: p.journal[1] }))).toContain('<span lang="fr">')
    expect(texteEvenement(p.journal[1], p, 'fr')).toBe(p.journal[1].texte)
  })
  it('une clé inconnue (combat d’une version plus récente) retombe sur le français', () => {
    const p = partie()
    const e = { genre: 'info', texte: 'Texte français.', cle: 'journal.future', pvs: {} } as Evenement
    expect(texteEvenement(e, p, 'en')).toMatch(/Texte français\./)
    expect(texteEvenement(e, p, 'fr')).toBe('Texte français.')
  })
  it('cle et params sont facultatifs et se relisent tels quels dans une sauvegarde', () => {
    const p = jeu.parties[2]
    const relu = JSON.parse(JSON.stringify(p)) as Partie
    expect(vueJournal(relu, 'en')).toBe(vueJournal(p, 'en'))
    expect(relu.journal.every((e: Evenement) => typeof e.texte === 'string' && typeof e.cle === 'string')).toBe(true)
  })
})

describe('8. lecture d’une feuille', () => {
  const champs = (plus: Champs = {}): Champs => ({ ...ORSOLA, ...plus })
  const feuilles: Champs[] = [
    champs(),
    champs({ RACE: 'Dragonborn', FeaturesTraits1: '=== FEATS ===\n* Savage Attacker • PHB-2024 201\n* Nez fin • X 2' }),
    champs({ spellName0: 'Sacred Flame', spellName1: 'Cure Wounds', spellName2: 'Bane', spellName3: 'Heat Metal', spellPrepared0: 'O', spellPrepared1: 'O', spellPrepared2: 'P', spellPrepared3: 'P' }),
    champs({ spellName4: 'Spirit Guardians', spellName5: 'Cure Wounds', spellPrepared5: 'O' }),
    champs({ 'CLASS  LEVEL': 'Fighter 1 / Rogue 2', MaxHP: '5', ProfBonus: '+5', AC: '35', STRmod: '+9', CurrentHP: '0' }),
    champs({ 'CLASS  LEVEL': 'Artificer 3 / Wizard 1', CharacterName: 'Un nom vraiment beaucoup trop long', MaxHP: '1200' }),
    champs({ 'CLASS  LEVEL': 'Cleric 24', MaxHP: '200', CurrentHP: '100' }),
    champs({ 'CLASS  LEVEL': 'Cleric 24', CurrentHP: '' }),
    champs({ 'CLASS  LEVEL': 'Wizard 9', spellName0: 'Knock', spellName1: 'Fireball', spellName2: 'Augury' }),
    champs({ 'CLASS  LEVEL': 'Barbarian 3', spellName0: 'Fireball', 'Eq Name1': 'Shield', 'Eq Name2': 'Plate Armor', 'Eq Name3': 'Ring of Evasion', 'Eq Name4': 'Cloak of Protection', 'Eq Name5': 'Amulet of Health', 'Eq Name6': 'Longsword', 'Wpn Name 4': 'Handaxe', BACKGROUND: 'Pirate', RACE: 'Zzz' }),
    champs({ CurrentHP: '35', 'PLAYER NAME': 'x', WISprof: 'x', INTprof: 'x', CHAprof: '' }),
    champs({ 'CLASS  LEVEL': 'Cleric 3', 'WISprof': '', STRprof: 'x', DEXprof: 'x', CHAprof: '', CONprof: 'x', INTprof: 'x' }),
  ]
  it('chaque remarque est écrite en français comme avant, et se traduit en anglais sans français', () => {
    const cles = new Set<string>()
    for (const f of feuilles) {
      const { lecture } = interpreter(f, 'x.pdf')
      expect(lecture.messages, 'messages').toBeTruthy()
      for (const genre of ['adaptations', 'douteux', 'ignores'] as const) {
        expect(lecture.messages![genre].length).toBe(lecture[genre].length)
        for (const [i, m] of lecture.messages![genre].entries()) {
          cles.add(m.cle)
          expect(texteImport(m, 'fr')).toBe(lecture[genre][i])
          const en = texteImport(m, 'en')
          expect(en).not.toMatch(/\{\w+/)
          // Les noms lus sur la feuille restent tels quels : seul le texte du jeu est contrôlé.
          sansFrancais(en.replace(/“[^”]*”|« [^»]* »/g, '').replace(/: [^.]*\./, ': .'), m.cle)
        }
      }
    }
    expect(cles.size).toBeGreaterThanOrEqual(20)
  })
  it('la table anglaise et la table française ont les mêmes clés et les mêmes marques', () => {
    expect(Object.keys(IMPORT_EN).sort()).toEqual(Object.keys(GABARITS_IMPORT).sort())
    for (const k of Object.keys(GABARITS_IMPORT)) expect(marquesDe(IMPORT_EN[k]), k).toEqual(marquesDe(GABARITS_IMPORT[k]))
  })
  it('chaque clé de l’import est utilisée', () => {
    const source = ['feuille.ts', 'pdf.ts'].map((f) => readFileSync(new URL(`../src/import/${f}`, import.meta.url), 'utf8')).join('\n')
    const utilisees = new Set([...source.matchAll(/'((?:import|illisible)\.[\w.]+)'/g)].map((m) => m[1]))
    expect(Object.keys(GABARITS_IMPORT).filter((k) => !utilisees.has(k))).toEqual([])
    expect([...utilisees].filter((k) => !(k in GABARITS_IMPORT))).toEqual([])
  })
  it('l’écran d’examen traduit ses remarques et ses intitulés', () => {
    const { fiche, lecture } = interpreter(feuilles[1], 'x.pdf')
    const fr = vueFiche(fiche, { nouvelle: true, lecture }, 'fr')
    const en = vueFiche(fiche, { nouvelle: true, lecture }, 'en')
    expect(fr).toContain('Lignée non précisée')
    expect(en).toContain('Lineage not specified')
    expect(fr).toContain('<li>Classe : ')
    expect(en).toContain('<li>Class : ')
    expect(en).not.toContain('Lignée')
    expect(en).not.toMatch(/Équipement repris|Hors du SRD/)
  })
  it('les cinq motifs de feuille illisible', async () => {
    const motifs: [string, Blob | (() => never), string, string][] = [
      ['illisible.pasPdf', new Blob(['bonjour']), 'pas un PDF', 'this is not a PDF'],
      ['illisible.sansChamp', pdfExemple({ CharacterName: '' }), 'pas de champ rempli', 'no filled-in field'],
      ['illisible.abime', new Blob(['%PDF-1.4\n1 0 obj']), 'abîmé', 'damaged or incomplete'],
      ['illisible.gros', new Blob([new Uint8Array(30 * 1024 * 1024 + 1)]), 'dépasse 30 Mo', 'larger than 30 MB'],
    ]
    for (const [cle, fichier, fr, en] of motifs) {
      const e = await lirePdf(fichier as Blob).catch((x) => x)
      expect(e).toBeInstanceOf(FeuilleIllisible)
      expect(e.motif).toEqual({ cle })
      expect(e.message).toContain(fr)
      expect(texteImport(e.motif, 'fr')).toBe(e.message)
      expect(texteImport(e.motif, 'en')).toContain(en)
      sansFrancais(texteImport(e.motif, 'en'))
    }
    expect(new FeuilleIllisible('illisible.motDePasse').message).toBe('ce PDF est protégé par un mot de passe.')
    expect(texteImport(msgImport('illisible.motDePasse'), 'en')).toBe('this PDF is password-protected.')
  })
  it('une feuille qui n’en est pas une : motif traduit, message français inchangé', () => {
    let e: unknown
    try { interpreter({ adresse: '3 rue du Port', ville: 'Brest' }, 'x.pdf') } catch (x) { e = x }
    expect(e).toBeInstanceOf(FeuilleIllisible)
    expect((e as FeuilleIllisible).message).toBe('aucune valeur connue n’a été trouvée. Ce n’est peut-être pas une feuille de personnage, ou ses champs ont des noms que le jeu ne connaît pas.')
    const html = vueErreurImport('x.pdf', (e as FeuilleIllisible).motif, 'en')
    expect(html).toContain('no known value was found')
    sansFrancais(texte(html).replace('x.pdf', ''))
    expect(vueErreurImport('x.pdf', (e as FeuilleIllisible).motif, 'fr')).toContain('aucune valeur connue')
  })
})

describe('9. plus de texte français écrit à la main dans l’écran', () => {
  it('aucun texte à accents ni « sur … au plus » dans les chaînes de main.ts', () => {
    const source = readFileSync(new URL('../src/ui/main.ts', import.meta.url), 'utf8')
      .split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n')
    const chaines = [...source.matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g)].map((m) => m[2])
    // Une clé de dictionnaire (`fiche.sur`) n'est pas un texte.
    expect(chaines.filter((c) => !/^[\w.|-]+$/.test(c)).filter((c) => /[àâçéèêëîïôùûüœ]/i.test(c) || /\b(sur|au plus|déjà|Aucun|Cette)\b/.test(c))).toEqual([])
  })
})

describe('10. réglages communs', () => {
  it('Message est un type de données simple, relisible en JSON', () => {
    const m: Message = msg('journal.degats', { c: C({ id: 'a' }), n: 2 })
    expect(JSON.parse(JSON.stringify(m))).toEqual(m)
  })
})

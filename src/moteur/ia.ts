import { baseDe, CARTES, combosDe } from './cartes'
import { accepteEffort, apercu, bonusSoutien, attaquesDe, carteDe, ciblesDeZone, ciblesPossibles, debout, enMelee, MAIN_MAX, niveauxPossibles, profilDe, refus, refusCarte } from './combat'
import { INFOS } from './classes'
import type { Action, Carte, Combo, Heros, Monstre, Partie } from './types'

/** Une amorce ou un relais vaut un peu plus quand un autre héros debout a la conclusion de son combo en main. */
const PRIME_AMORCE = 4
/** Dés en plus (valeur moyenne) de la meilleure conclusion du combo dans la main d'un héros debout hors `exclus` ; 0 si personne n'en a. */
const conclusionEnMain = (p: Partie, exclus: string[], combo: Combo): number =>
  Math.max(0, ...p.heros.filter((x) => !exclus.includes(x.id) && debout(x)).flatMap((x) => x.main.map((c) => {
    const k = CARTES[c.carte].conclusion
    return k && combosDe(k).includes(combo) ? carteDe(x, CARTES[c.carte]).conclusion!.des : 0
  })))
function primeAmorce(p: Partie, h: Heros, carte: Carte, cible: Monstre): number {
  const combo = carte.attaque?.surTouche?.find((e) => e.etat === 'amorce')?.combo
  // Inutile de réamorcer une cible qui porte déjà ce combo.
  if (!combo || cible.etats.amorce?.combo === combo) return 0
  return conclusionEnMain(p, [h.id], combo) ? PRIME_AMORCE : 0
}
/** Un soutien vaut un peu plus quand un ennemi porte l'amorce de son combo, posée par un autre héros debout : il rend plus et fait piocher l'auteur. */
const primeSoutien = (p: Partie, h: Heros, carte: Carte): number => (carte.soutien && bonusSoutien(p, h, carteDe(h, carte)) ? PRIME_AMORCE : 0)
/**
 * Un relais vaut le doublement de la conclusion d'un troisième héros debout (la cible porte l'amorce du combo, posée par un autre héros, pas encore relayée).
 * Moins, l'IA jouerait d'abord la conclusion, qui rapporte plus tout de suite, et le relais ne servirait plus à rien.
 */
function primeRelais(p: Partie, h: Heros, carte: Carte, cible: Monstre): number {
  const amorce = cible.etats.amorce
  if (!carte.relais || !amorce || amorce.combo !== carte.relais.combo || amorce.relais || !amorce.auteur || amorce.auteur === h.id) return 0
  // Un auteur à terre : le relais ne relaiera rien.
  if (!p.heros.some((x) => x.id === amorce.auteur && debout(x))) return 0
  return conclusionEnMain(p, [h.id, amorce.auteur], carte.relais.combo) * 2
}

/** Valeur approchée d'une carte contre une cible : dégâts attendus, avec une prime si elle achève. */
function valeur(p: Partie, h: Heros, carte: Carte, cible?: string, emplacement?: number): number {
  const m = p.monstres.find((x) => x.id === cible)
  if (cible && !m) return 0
  const cibles = ciblesDeZone(p, carteDe(h, carte, emplacement), m)
  return cibles.reduce((s, x) => {
    const a = apercu(p, h, carte, x, 0, emplacement)
    // Un monstre qui absorbe l'élément de la carte se soigne : à éviter.
    const attendu = (Math.min(a.nombre * (a.degats * a.touche + a.moitie * a.effleure), x.pv)) - a.soigne * a.touche
    const controle = carte.sauvegarde?.effets && !Object.keys(x.etats).length && !carte.sauvegarde.effets.some((e) => profilDe(x).immunitesEtats.includes(e.etat)) ? Math.max(5, ...attaquesDe(x).slice(0, 1).map((y) => y.nombre * (y.des + y.plus) * 0.8)) * a.touche : 0
    return s + attendu + controle + (a.degats >= x.pv ? 4 * a.touche : 0) + (primeAmorce(p, h, carte, x) + primeRelais(p, h, carte, x)) * a.touche
  }, 0) - (emplacement || carte.emplacement) * 1.5
}

/** Joueur automatique honnête mais simple : sert aux tests et à l'équilibrage. */
export function choisir(p: Partie): Action {
  if (p.phase === 'reaction') {
    const x = p.attente!
    const o = x.options[0]
    return x.degats >= Math.max(4, p.heros.find((h) => h.id === x.cible)!.pvMax * 0.06) ? { type: 'reagir', heros: o.heros, uid: o.uid } : { type: 'laisser' }
  }
  let mieux: { a: Action; v: number } | null = null
  const proposer = (a: Action, v: number) => {
    if (v > (mieux?.v ?? 0) && !refus(p, a)) mieux = { a, v }
  }
  for (const h of p.heros.filter(debout)) {
    if (INFOS[h.classe].armes && INFOS[h.classe].rang === 'avant' && h.rang === 'arriere' && h.mouvement) proposer({ type: 'rang', heros: h.id }, 50)
    for (const c of h.main) {
      const carte = CARTES[c.carte]
      if (refusCarte(p, h, carte)) continue
      const jouer = (cible?: string, emplacement?: number): Action => ({ type: 'carte', heros: h.id, uid: c.uid, ...(cible && { cible }), ...(emplacement !== undefined && { emplacement }) })
      const niveaux = carte.surclasse ? niveauxPossibles(h, carte) : [undefined]
      if (carte.special === 'foulee' || carte.special === 'pas-brumeux') continue
      if (carte.soin?.temporaire && !carte.attaque) proposer(jouer(), (h.temporaires ? 0 : 4) + primeSoutien(p, h, carte))
      else if (carte.soin?.tous) {
        const blesses = p.heros.filter((x) => !x.mort && !x.etats.sansSoin && x.pv < x.pvMax / 2)
        proposer(jouer(), blesses.length * 12 + blesses.filter((x) => x.pv === 0).length * 18)
      } else if (carte.soin && carte.cible !== 'ennemi') {
        // Un soin ne rend rien à un héros aux soins bloqués : l'ordinateur ne le lui joue pas.
        const cibles = (carte.cible === 'soi' ? [h] : p.heros.filter((x) => !x.mort)).filter((x) => !x.etats.sansSoin)
        for (const x of cibles) proposer(jouer(carte.cible === 'soi' ? undefined : x.id), (x.pv === 0 ? 30 : x.pv < x.pvMax / 2 ? 9 : 0) + primeSoutien(p, h, carte))
      } else if (carte.special === 'benediction') proposer(jouer(), h.concentration ? 0 : 8)
      else if (carte.special === 'aura') proposer(jouer(), h.concentration ? 0 : 40)
      else if (carte.special === 'visee' || carte.special === 'cacher' || carte.special === 'chance' || ['avantage', 'temeraire', 'inspire', 'geant', 'intensifie', 'surcharge'].includes(carte.effets?.[0].etat ?? '')) proposer(jouer(carte.cible === 'allie' ? h.id : undefined), h.action && !h.etats[carte.effets?.[0].etat ?? 'avantage'] ? 20 : 0)
      else if (carte.special === 'fougue' || carte.special === 'recharge') proposer(jouer(), 6)
      else if (carte.id === 'renvoi') proposer(jouer(), 4 * p.monstres.filter((m) => debout(m) && profilDe(m).type === 'mort-vivant').length)
      else if (carte.effets && carte.cible === 'allie') proposer(jouer(enMelee(p.heros)[0].id), h.concentration ? 0 : 3)
      else if (carte.special === 'ranimer') { for (const x of p.heros) proposer(jouer(x.id), 25) }
      else if (carte.special === 'stabiliser') { for (const x of p.heros) proposer(jouer(x.id), 10) }
      else if (carte.special === 'arret-temps') proposer(jouer(), 30)
      else if (carte.effetsTous || (carte.effets && carte.cible === 'soi')) proposer(jouer(), carte.concentration && h.concentration || carte.effets!.some((e) => h.etats[e.etat]) ? 0 : 7)
      else if (carte.purge) { for (const x of p.heros) proposer(jouer(x.id), 5) }
      else if (carte.impose && !carte.auto) { if (!carte.concentration || !h.concentration) for (const t of ciblesPossibles(p, h, carte)) proposer(jouer(t), Object.keys(p.monstres.find((m) => m.id === t)!.etats).length ? 0 : 7) }
      else if (carte.cible === 'aucune' && carte.sauvegarde) {
        if (!carte.concentration || !h.concentration) for (const n of niveaux) proposer(jouer(undefined, n), valeur(p, h, carte, undefined, n) * (carte.concentration ? 2 : 1))
      }
      else if (carte.cible === 'ennemi' && accepteEffort(carte) || carte.auto) {
        if (carte.concentration && h.concentration && h.concentration !== carte.id) continue
        for (const t of ciblesPossibles(p, h, carte)) for (const n of niveaux) proposer(jouer(t, n), valeur(p, h, carte, t, n))
      }
    }
    if (h.action) for (const t of ciblesPossibles(p, h, baseDe(h))) proposer({ type: 'base', heros: h.id, cible: t }, valeur(p, h, baseDe(h), t))
  }
  if (mieux) return (mieux as { a: Action }).a
  // Main pleine de cartes injouables : les défausser en effort, sinon plus rien n'est pioché.
  for (const h of p.heros.filter((x) => debout(x) && x.action && x.main.length >= MAIN_MAX)) for (const cible of ciblesPossibles(p, h, baseDe(h))) {
    const a: Action = { type: 'base', heros: h.id, cible, effort: h.main.slice(0, 2).map((c) => c.uid) }
    if (!refus(p, a)) return a
  }
  return { type: 'fin' }
}

import { BASES, CARTES } from './cartes'
import { accepteEffort, apercu, ciblesDeZone, ciblesPossibles, debout, enMelee, profilDe, refus, refusCarte } from './combat'
import type { Action, Carte, Heros, Partie } from './types'

/** Valeur approchée d'une carte contre une cible : dégâts attendus, avec une prime si elle achève. */
function valeur(p: Partie, h: Heros, carte: Carte, cible: string): number {
  const m = p.monstres.find((x) => x.id === cible)
  if (!m) return 0
  const cibles = carte.zone ? ciblesDeZone(p, m) : [m]
  return cibles.reduce((s, x) => {
    const a = apercu(p, h, carte, x)
    const attendu = (Math.min(a.nombre * (a.degats * a.touche + a.moitie * a.effleure), x.pv))
    const controle = carte.sauvegarde?.effets && !Object.keys(x.etats).length && !carte.sauvegarde.effets.some((e) => profilDe(x).immunitesEtats.includes(e.etat)) ? 5 * a.touche : 0
    return s + attendu + controle + (a.degats >= x.pv ? 4 * a.touche : 0)
  }, 0) - carte.emplacement * 1.5
}

/** Joueur automatique honnête mais simple : sert aux tests et à l'équilibrage. */
export function choisir(p: Partie): Action {
  if (p.phase === 'reaction') {
    const x = p.attente!
    const o = x.options[0]
    return x.degats >= 4 ? { type: 'reagir', heros: o.heros, uid: o.uid } : { type: 'laisser' }
  }
  let mieux: { a: Action; v: number } | null = null
  const proposer = (a: Action, v: number) => {
    if (v > (mieux?.v ?? 0) && !refus(p, a)) mieux = { a, v }
  }
  for (const h of p.heros.filter(debout)) {
    if (h.classe === 'guerrier' && h.rang === 'arriere' && h.mouvement) proposer({ type: 'rang', heros: h.id }, 50)
    for (const c of h.main) {
      const carte = CARTES[c.carte]
      if (refusCarte(p, h, carte)) continue
      const jouer = (cible?: string): Action => ({ type: 'carte', heros: h.id, uid: c.uid, ...(cible && { cible }) })
      if (carte.soin) {
        const cibles = carte.cible === 'soi' ? [h] : p.heros.filter((x) => !x.mort)
        for (const x of cibles) proposer(jouer(carte.cible === 'soi' ? undefined : x.id), x.pv === 0 ? 30 : x.pv < x.pvMax / 2 ? 9 : 0)
      } else if (carte.special === 'benediction') proposer(jouer(), h.concentration ? 0 : 8)
      else if (carte.special === 'visee' || carte.special === 'cacher') proposer(jouer(), h.action ? 20 : 0)
      else if (carte.special === 'fougue' || carte.special === 'recharge') proposer(jouer(), 6)
      else if (carte.id === 'renvoi') proposer(jouer(), 4 * p.monstres.filter((m) => debout(m) && profilDe(m).type === 'mort-vivant').length)
      else if (carte.effets && carte.cible === 'allie') proposer(jouer(enMelee(p.heros)[0].id), h.concentration ? 0 : 3)
      else if (carte.cible === 'ennemi' && accepteEffort(carte) || carte.auto) {
        if (carte.concentration && h.concentration) continue
        for (const t of ciblesPossibles(p, h, carte)) proposer(jouer(t), valeur(p, h, carte, t))
      }
    }
    if (h.action) for (const t of ciblesPossibles(p, h, BASES[h.classe])) proposer({ type: 'base', heros: h.id, cible: t }, valeur(p, h, BASES[h.classe], t))
  }
  return (mieux as { a: Action } | null)?.a ?? { type: 'fin' }
}

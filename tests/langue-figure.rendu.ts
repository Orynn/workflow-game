// Rendu des figures du combat (texte sous la figure et aria-label) pour les tests de langue.
import { nouvellePartie } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import { MONSTRES, PROFILS } from '../src/moteur/monstres'
import type { AttaqueMonstre, Etat, Evenement, Partie } from '../src/moteur/types'
import { vueCombat, type VueCombat } from '../src/ui/combat'

export type L = 'fr' | 'en' | undefined

export function partie(monstres: string[] = ['gobelin']): Partie {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('clerc')], monstres, 1)
  p.manche = 2
  p.phase = 'heros'
  return p
}

export const vue = (langue: L, p: Partie, o: { scene?: Evenement | null } = {}): VueCombat =>
  ({ partie: p, actif: p.heros[0].id, choisie: null, effort: [], scene: o.scene ?? null, message: '', examine: null, rapide: false, auto: [], langue }) as VueCombat

/** Le bouton d'une figure, par identifiant. */
export function figureDe(langue: L, p: Partie, id: string, o: { scene?: Evenement | null } = {}): string {
  const h = vueCombat(vue(langue, p, o))
  return h.match(new RegExp(`<button class="figure[^"]*" data-a="figure" data-id="${id}"[\\s\\S]*?</button>`))![0]
}

/** Annonce un monstre : attaque `a`, cible le premier héros. */
export function annonce(p: Partie, a = 0, etats: Partial<Record<Etat, unknown>> = {}, cible = p.heros[0].id) {
  const m = p.monstres[0]
  m.intention = { attaque: a, cible }
  for (const [e, v] of Object.entries(etats)) (m.etats as Record<string, unknown>)[e] = v ?? { jusqua: null }
  return m
}

/** Premier monstre qui a une attaque répondant au critère : son identifiant et l'indice de l'attaque. */
export function attaque(pred: (a: AttaqueMonstre) => boolean): { id: string; i: number } {
  for (const m of MONSTRES) {
    const i = m.attaques.findIndex(pred)
    if (i >= 0) return { id: m.id, i }
  }
  throw new Error('attaque introuvable')
}

/** Cas du héros : mort, stable, inconscient à 0, 1 et 2 échecs, debout. */
export function casHeros(): Record<string, (p: Partie) => void> {
  const tombe = (succes: number, echecs: number) => (p: Partie) => {
    const h = p.heros[0]
    h.pv = 0
    h.succes = succes
    h.echecs = echecs
  }
  return {
    'heros-mort': (p) => { p.heros[0].pv = 0; p.heros[0].mort = true },
    'heros-stable': tombe(3, 1),
    'heros-0-0': tombe(0, 0),
    'heros-1-1': tombe(1, 1),
    'heros-2-2': tombe(2, 2),
    'heros-0-1': tombe(0, 1),
    'heros-debout': () => {},
  }
}

export interface CasMonstre { monstres: string[]; prepare: (p: Partie) => void; phase?: Partie['phase']; scene?: boolean }
const SCENE = { genre: 'info', texte: 'x', pvs: {} } as Evenement

export function casMonstres(): Record<string, CasMonstre> {
  const c: Record<string, CasMonstre> = {}
  const cas = (nom: string, monstres: string[], prepare: (p: Partie) => void, extra: Partial<CasMonstre> = {}) => { c[nom] = { monstres, prepare, ...extra } }
  cas('simple', ['gobelin'], (p) => { annonce(p) })
  cas('sans-intention', ['gobelin'], (p) => { p.monstres[0].intention = null })
  cas('zero-pv', ['gobelin'], (p) => { annonce(p); p.monstres[0].pv = 0 })
  for (const e of ['endormi', 'effraye', 'fascine', 'paralyse', 'interdit', 'etourdi', 'banni'] as Etat[]) cas(`agit-pas-${e}`, ['gobelin'], (p) => { annonce(p, 0, { [e]: { jusqua: null } }) })
  cas('souleve', ['gobelin'], (p) => { annonce(p, 0, { souleve: { jusqua: null } }) })
  const magie = attaque((a) => !!a.magie)
  cas('silence', [magie.id], (p) => { annonce(p, magie.i, { silence: { jusqua: null } }) })
  cas('domine', ['gobelin'], (p) => { annonce(p, 0, { domine: { jusqua: null } }) })
  const rangEntier = attaque((a) => a.type === 'souffle' && !a.seul)
  const seul = attaque((a) => a.type === 'souffle' && !!a.seul && a.des > 0)
  const nul = attaque((a) => a.type === 'souffle' && a.des + a.plus <= 0)
  cas('souffle-rang', [rangEntier.id], (p) => { annonce(p, rangEntier.i) })
  cas('souffle-rang-arriere', [rangEntier.id], (p) => { p.heros[0].rang = 'arriere'; annonce(p, rangEntier.i) })
  cas('souffle-seul', [seul.id], (p) => { annonce(p, seul.i) })
  cas('zero-degat', [nul.id], (p) => { annonce(p, nul.i) })
  cas('multiple', ['vampirien'], (p) => { annonce(p) })
  cas('ralenti', ['vampirien'], (p) => { annonce(p, 0, { ralenti: { jusqua: null } }) })
  cas('confus', ['gobelin'], (p) => { annonce(p, 0, { confus: { jusqua: null } }) })
  cas('legendaire-un', ['gobelin'], (p) => { annonce(p); PROFILS.gobelin.legendaire = { volontes: 1, coups: 1 } }, {})
  cas('legendaire-plusieurs', ['vampire'], (p) => { annonce(p) })
  cas('hors-phase', ['gobelin'], (p) => { annonce(p); p.phase = 'defaite' })
  cas('sans-scene-ni-phase', ['gobelin'], (p) => { p.monstres[0].intention = null })
  cas('scene', ['gobelin'], (p) => { annonce(p); p.phase = 'defaite' }, { scene: true })
  cas('nom-echappe', ['gobelin'], (p) => { p.heros[0].nom = 'A<b>&Co'; annonce(p) })
  return c
}

/** Prépare le cas, rend la figure du monstre m0, puis remet les profils modifiés. */
export function rendreMonstre(langue: L, cas: CasMonstre): string {
  const legende = PROFILS.gobelin.legendaire
  const p = partie(cas.monstres)
  try {
    cas.prepare(p)
    if (cas.phase) p.phase = cas.phase
    return figureDe(langue, p, p.monstres[0].id, { scene: cas.scene ? SCENE : null })
  } finally {
    PROFILS.gobelin.legendaire = legende
  }
}

export function rendu(langue: L): Record<string, string> {
  const s: Record<string, string> = {}
  for (const [k, f] of Object.entries(casHeros())) {
    const p = partie()
    f(p)
    s[k] = figureDe(langue, p, p.heros[0].id)
  }
  for (const [k, cas] of Object.entries(casMonstres())) s[`monstre-${k}`] = rendreMonstre(langue, cas)
  // Figure ciblable : une attaque sur un héros allié ou un monstre, selon la carte choisie.
  return s
}

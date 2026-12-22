import { BASES, CARTES, cartesDe } from './cartes'
import { emplacementsMax, INFOS, MAITRISE } from './fiches'
import { alea, distribution, melanger, VINGT, type Mode } from './hasard'
import { PROFILS } from './monstres'
import type { Action, Attaque, AttaqueMonstre, Attente, Carac, Carte, Combattant, Coup, Effet, Etat, Evenement, Fiche, Heros, Monstre, Partie, Resultat, TypeDegats } from './types'

export const MAIN_MAX = 7
export const EFFORT = 3
export const EFFORT_MAX = 2
const MARGE_EFFLEURE = 5

export const NOMS_ETATS: Record<Etat, string> = {
  gene: 'gêné', vise: 'exposé', aTerre: 'à terre', empoisonne: 'empoisonné', entrave: 'entravé', endormi: 'endormi', effraye: 'en fuite',
  esquive: 'sur ses gardes', avantage: 'en position', bouclier: 'bouclier +5', beni: 'béni', foi: 'foi +2',
}

// ---------- Lecture de l'état ----------

export const debout = (c: Combattant) => c.pv > 0
export const profilDe = (m: Monstre) => PROFILS[m.profil]
export const bonusAttaque = (h: Heros) => h.mods[INFOS[h.classe].attaque] + MAITRISE
export const ddSorts = (h: Heros) => 8 + bonusAttaque(h)
export const caActuelle = (c: Combattant) => c.ca + (c.etats.foi ? 2 : 0) + (c.etats.bouclier ? 5 : 0)
const agitPas = (m: Monstre) => !!(m.etats.endormi || m.etats.effraye)

export const herosDe = (p: Partie, id: string) => p.heros.find((h) => h.id === id)
export const monstreDe = (p: Partie, id: string) => p.monstres.find((m) => m.id === id)

/** Combattants debout atteignables en mêlée : l'avant, ou l'arrière si l'avant est vide. */
export function enMelee<T extends Combattant>(camp: T[]): T[] {
  const vivants = camp.filter(debout)
  const avant = vivants.filter((c) => c.rang === 'avant')
  return avant.length ? avant : vivants
}

export function emplacementUtilise(h: Heros, niveau: 0 | 1 | 2): -1 | 0 | 1 | null {
  if (niveau === 0) return -1
  if (niveau === 1 && h.emplacements[0] > 0) return 0
  return h.emplacements[1] > 0 ? 1 : null
}

const estMelee = (h: Heros, c: Carte) => c.portee === 'melee' || (c.portee === 'souple' && h.rang === 'avant')

function sauvegardeDe(c: Heros | Monstre, carac: Carac): number {
  if (c.camp === 'monstres') return profilDe(c).sauvegardes[carac]
  return c.mods[carac] + (INFOS[c.classe].sauvegardes.includes(carac) ? MAITRISE : 0) + (c.etats.beni ? 2 : 0)
}

export function resultatPour(naturel: number, total: number, ca: number, critique = 20): Resultat {
  if (naturel === 1) return 'rate'
  if (naturel >= critique) return 'critique'
  return total >= ca ? 'touche' : total >= ca - MARGE_EFFLEURE ? 'effleure' : 'rate'
}

interface Contexte { mode: Mode; pour: string[]; contre: string[]; bonus: number; critique: number; melee: boolean }

const modeDe = (pour: string[], contre: string[]): Mode => (pour.length && !contre.length ? 1 : contre.length && !pour.length ? -1 : 0)

/** Avantages et désavantages communs aux deux camps. */
function contexteCommun(att: Combattant, def: Combattant, melee: boolean, ennemisDevant: boolean) {
  const pour: string[] = []
  const contre: string[] = []
  if (att.etats.avantage) pour.push('en position')
  if (def.etats.vise) pour.push('cible exposée')
  if (def.etats.entrave) pour.push('cible entravée')
  if (def.etats.endormi) pour.push('cible endormie')
  if (def.etats.aTerre) (melee ? pour : contre).push('cible à terre')
  if (att.etats.gene) contre.push('gêné')
  if (att.etats.empoisonne) contre.push('empoisonné')
  if (att.etats.entrave) contre.push('entravé')
  if (def.etats.esquive) contre.push('cible sur ses gardes')
  if (!melee && att.rang === 'avant' && ennemisDevant) contre.push('tir au contact')
  return { pour, contre }
}

function contexteHeros(p: Partie, h: Heros, a: Attaque, melee: boolean, cible: Monstre): Contexte {
  const ennemisDevant = p.monstres.some((m) => debout(m) && m.rang === 'avant' && !agitPas(m))
  const { pour, contre } = contexteCommun(h, cible, melee, ennemisDevant)
  return {
    pour, contre, melee, mode: modeDe(pour, contre),
    bonus: bonusAttaque(h) + (h.etats.beni ? 2 : 0),
    critique: h.classe === 'guerrier' && h.niveau >= 3 && a.genre === 'arme' ? 19 : 20,
  }
}

/** Dés d'attaque sournoise ajoutés si le coup touche. */
function sournoise(p: Partie, h: Heros, a: Attaque, mode: Mode): number {
  if (h.classe !== 'roublard' || a.genre !== 'arme' || h.sournoise || mode < 0) return 0
  const diversion = p.heros.some((x) => x.id !== h.id && debout(x) && x.rang === 'avant')
  return mode > 0 || diversion ? Math.ceil(h.niveau / 2) * 3.5 : 0
}

function degatsSelon(r: Resultat, des: number, plus: number): number {
  if (r === 'rate') return 0
  if (r === 'critique') return Math.max(0, Math.floor(des * 2 + plus))
  const plein = Math.max(0, Math.floor(des + plus))
  return r === 'touche' ? plein : Math.floor(plein / 2)
}

function selonType(m: Monstre, montant: number, type: TypeDegats): number {
  const pr = profilDe(m)
  return pr.immunites.includes(type) ? 0 : pr.vulnerabilites.includes(type) ? montant * 2 : montant
}

const effetsPossibles = (m: Monstre, effets: Effet[]) => effets.filter((e) => !profilDe(m).immunitesEtats.includes(e.etat))

export interface Apercu {
  /** Chances de chaque issue, de 0 à 1. */
  touche: number
  effleure: number
  critique: number
  /** Dégâts d'un coup qui touche (critique d'office sur une cible endormie en mêlée). */
  degats: number
  /** Dégâts d'un coup qui effleure, ou d'une sauvegarde réussie. */
  moitie: number
  /** Nombre d'attaques, chacune avec ces chances. */
  nombre: number
  pour: string[]
  contre: string[]
  /** Caractéristique que la cible rate sa sauvegarde, pour un sort à sauvegarde. */
  sauvegarde?: Carac
}

/** Chances exactes d'une carte contre une cible, d'après les cartes du destin restantes. */
export function apercu(p: Partie, h: Heros, carte: Carte, cible: Monstre, effort = 0): Apercu {
  const vide = { touche: 0, effleure: 0, critique: 0, degats: 0, moitie: 0, nombre: 1, pour: [] as string[], contre: [] as string[] }
  if (carte.auto) return { ...vide, touche: 1, degats: selonType(cible, Math.floor(carte.auto.des), carte.auto.degats) }
  if (carte.sauvegarde) {
    const s = carte.sauvegarde
    const dd = ddSorts(h) + effort * EFFORT
    if (s.effets && !effetsPossibles(cible, s.effets).length) return { ...vide, contre: ['cible insensible'], sauvegarde: s.carac }
    let echec = 0
    for (const [v, pr] of distribution(p.destin.monstres, 0)) if (v + sauvegardeDe(cible, s.carac) < dd) echec += pr
    return { ...vide, touche: echec, effleure: s.moitie ? 1 - echec : 0, degats: selonType(cible, Math.floor(s.des), s.degats), moitie: s.moitie ? selonType(cible, Math.floor(Math.floor(s.des) / 2), s.degats) : 0, sauvegarde: s.carac }
  }
  if (!carte.attaque) return vide
  const a = carte.attaque
  const c = contexteHeros(p, h, a, estMelee(h, carte), cible)
  const r = { ...vide, nombre: a.nombre, pour: c.pour, contre: c.contre }
  const critiqueOffice = c.melee && !!cible.etats.endormi
  for (const [v, pr] of distribution(p.destin.heros, c.mode)) {
    let res = resultatPour(v, v + c.bonus + effort * EFFORT, caActuelle(cible), c.critique)
    if (res === 'touche' && critiqueOffice) res = 'critique'
    if (res === 'critique') r.critique += pr
    if (res === 'touche' || res === 'critique') r.touche += pr
    if (res === 'effleure') r.effleure += pr
  }
  const plus = a.mod ? h.mods[INFOS[h.classe].attaque] : 0
  r.degats = selonType(cible, degatsSelon(critiqueOffice ? 'critique' : 'touche', a.des + sournoise(p, h, a, c.mode), plus), a.degats)
  r.moitie = selonType(cible, degatsSelon('effleure', a.des, plus), a.degats)
  return r
}

export const ZONE_MAX = 3

/** Monstres touchés par un sort de zone : la cible puis ses plus proches voisins du même rang. */
export function ciblesDeZone(p: Partie, cible: Monstre): Monstre[] {
  const rang = p.monstres.filter((m) => debout(m) && m.rang === cible.rang)
  const i = rang.indexOf(cible)
  return [...rang].sort((a, b) => Math.abs(rang.indexOf(a) - i) - Math.abs(rang.indexOf(b) - i)).slice(0, ZONE_MAX)
}

export function ciblesPossibles(p: Partie, h: Heros, carte: Carte): string[] {
  if (carte.cible === 'ennemi') {
    if (carte.special === 'defi') return p.monstres.filter((m) => debout(m) && m.intention && m.intention.cible !== h.id && (profilDe(m).attaques[m.intention.attaque].type === 'distance' || h.rang === 'avant' || enMelee(p.heros).includes(h))).map((m) => m.id)
    if (estMelee(h, carte)) return h.rang === 'avant' ? enMelee(p.monstres).map((m) => m.id) : []
    return p.monstres.filter(debout).map((m) => m.id)
  }
  if (carte.cible === 'allie') {
    if (carte.soin) return p.heros.filter((x) => !x.mort && x.pv < x.pvMax).map((x) => x.id)
    return p.heros.filter(debout).map((x) => x.id)
  }
  return []
}

/** Raison pour laquelle une carte ne peut pas être jouée maintenant, sans regarder la cible. */
export function refusCarte(p: Partie, h: Heros, carte: Carte): string | null {
  if (!debout(h)) return `${h.nom} est inconscient.`
  if (carte.type === 'reaction') return 'Une réaction se joue quand un coup porte.'
  if (carte.type === 'action' && !h.action) return 'Action déjà utilisée cette manche.'
  if (carte.type === 'bonus' && !h.bonus) return 'Action bonus déjà utilisée cette manche.'
  if (emplacementUtilise(h, carte.emplacement) === null) return `Plus d’emplacement de sort de niveau ${carte.emplacement}.`
  if (carte.special === 'fougue' && h.action) return 'L’action est encore disponible.'
  if (carte.special === 'visee' && !h.mouvement) return 'Le déplacement est déjà utilisé.'
  if (carte.special === 'cacher' && h.rang !== 'arriere') return 'Il faut être à l’arrière pour se cacher.'
  if (carte.special === 'recharge' && h.emplacements[0] >= emplacementsMax(h.classe, h.niveau)[0]) return 'Les emplacements de niveau 1 sont pleins.'
  if (carte.id === 'second-souffle' && h.pv >= h.pvMax) return `${h.nom} a déjà tous ses PV.`
  if (carte.id === 'renvoi' && !p.monstres.some((m) => debout(m) && profilDe(m).type === 'mort-vivant')) return 'Aucun mort-vivant à repousser.'
  if ((carte.cible === 'ennemi' || carte.cible === 'allie') && !ciblesPossibles(p, h, carte).length) {
    if (carte.portee === 'melee') return 'Il faut être à l’avant pour frapper en mêlée.'
    return carte.soin ? 'Personne n’est blessé.' : 'Aucune cible possible.'
  }
  return null
}

export const accepteEffort = (c: Carte) => !!(c.attaque || c.sauvegarde)

export function refus(p: Partie, a: Action): string | null {
  if (p.phase === 'victoire' || p.phase === 'defaite') return 'Le combat est terminé.'
  if (p.phase === 'reaction') {
    if (a.type === 'laisser') return null
    if (a.type === 'reagir') return p.attente!.options.some((o) => o.heros === a.heros && o.uid === a.uid) ? null : 'Cette réaction n’est pas possible.'
    return 'Une réaction est en attente.'
  }
  if (a.type === 'fin') return null
  if (a.type === 'laisser' || a.type === 'reagir') return 'Aucun coup en attente.'
  const h = herosDe(p, a.heros)
  if (!h) return 'Héros inconnu.'
  if (!debout(h)) return `${h.nom} est inconscient.`
  if (a.type === 'esquive') return h.action ? null : 'Action déjà utilisée cette manche.'
  if (a.type === 'rang') return h.mouvement ? null : 'Déplacement déjà utilisé cette manche.'

  const enJeu = a.type === 'carte' ? h.main.find((c) => c.uid === a.uid) : null
  if (a.type === 'carte' && !enJeu) return 'Cette carte n’est pas dans la main.'
  const carte = a.type === 'carte' ? CARTES[enJeu!.carte] : BASES[h.classe]
  const raison = refusCarte(p, h, carte)
  if (raison) return raison
  if (carte.cible === 'ennemi' || carte.cible === 'allie') {
    if (!a.cible || !ciblesPossibles(p, h, carte).includes(a.cible)) return 'Cible hors d’atteinte.'
  }
  const effort = a.effort ?? []
  if (effort.length) {
    if (!accepteEffort(carte)) return 'Cette carte n’accepte pas d’effort.'
    if (effort.length > EFFORT_MAX) return `Pas plus de ${EFFORT_MAX} cartes d’effort.`
    if (new Set(effort).size !== effort.length) return 'Carte d’effort en double.'
    if (effort.some((u) => (a.type === 'carte' && u === a.uid) || !h.main.some((c) => c.uid === u))) return 'Carte d’effort invalide.'
  }
  return null
}

// ---------- Modification de l'état (toujours sur une copie) ----------

function noter(p: Partie, e: Omit<Evenement, 'pvs'>) {
  p.journal.push({ ...e, pvs: Object.fromEntries([...p.heros, ...p.monstres].map((c) => [c.id, c.pv])) })
}

function tirer(p: Partie, camp: 'heros' | 'monstres', mode: Mode = 0): { tirees: number[]; gardee: number } {
  const une = () => {
    if (!p.destin[camp].length) p.destin[camp] = melanger(p, VINGT)
    return p.destin[camp].pop()!
  }
  const tirees = mode === 0 ? [une()] : [une(), une()]
  return { tirees, gardee: mode < 0 ? Math.min(...tirees) : Math.max(...tirees) }
}

function sauver(p: Partie, c: Heros | Monstre, carac: Carac, dd: number, contre: string): boolean {
  const t = tirer(p, c.camp)
  const bonus = sauvegardeDe(c, carac)
  const reussie = t.gardee + bonus >= dd
  noter(p, {
    genre: 'sauvegarde', cible: c.id, resultat: reussie ? 'reussie' : 'manquee', texte: `${c.nom} ${reussie ? 'résiste' : 'ne résiste pas'} (${contre}).`,
    destin: { ...t, bonus, total: t.gardee + bonus, contre: dd, camp: c.camp },
  })
  return reussie
}

function poserEtat(p: Partie, c: Heros | Monstre, e: Effet, dd: number, source?: string) {
  if (!debout(c)) return
  if (c.camp === 'monstres' && profilDe(c).immunitesEtats.includes(e.etat)) {
    noter(p, { genre: 'info', cible: c.id, texte: `${c.nom} est insensible à cet effet.` })
    return
  }
  if (e.sauvegarde && sauver(p, c, e.sauvegarde, dd, NOMS_ETATS[e.etat])) return
  c.etats[e.etat] = { jusqua: e.duree === null ? null : p.manche + e.duree, ...(source && { source }), ...(e.repete && { sauvegarde: { carac: e.repete, dd } }) }
  noter(p, { genre: 'etat', cible: c.id, texte: `${c.nom} : ${NOMS_ETATS[e.etat]}.` })
}

function finConcentration(p: Partie, h: Heros) {
  if (!h.concentration) return
  noter(p, { genre: 'info', auteur: h.id, texte: `${h.nom} perd sa concentration sur ${CARTES[h.concentration].nom}.` })
  h.concentration = null
  for (const c of [...p.heros, ...p.monstres]) {
    for (const e of Object.keys(c.etats) as Etat[]) if (c.etats[e]!.source === h.id) delete c.etats[e]
  }
}

function verifierFin(p: Partie): boolean {
  if (p.phase === 'victoire' || p.phase === 'defaite') return true
  const issue = !p.monstres.some(debout) ? 'victoire' : !p.heros.some(debout) ? 'defaite' : null
  if (!issue) return false
  p.phase = issue
  p.file = []
  p.attente = null
  noter(p, { genre: 'fin', texte: issue === 'victoire' ? 'Victoire : plus un ennemi debout.' : 'Défaite : plus un héros debout.' })
  return true
}

function blesserMonstre(p: Partie, m: Monstre, brut: number, type: TypeDegats, critique = false) {
  const montant = selonType(m, brut, type)
  if (montant <= 0) {
    if (brut > 0) noter(p, { genre: 'info', cible: m.id, texte: `${m.nom} est immunisé.` })
    return
  }
  m.pv = Math.max(0, m.pv - montant)
  noter(p, { genre: 'degats', cible: m.id, montant, texte: `${m.nom} perd ${montant} PV.` })
  delete m.etats.endormi
  delete m.etats.effraye
  if (m.pv === 0 && profilDe(m).trait === 'robuste' && !critique && type !== 'radiant' && sauver(p, m, 'con', 5 + montant, 'robustesse')) m.pv = 1
  if (m.pv === 0) {
    m.etats = {}
    m.intention = null
    noter(p, { genre: 'chute', cible: m.id, texte: `${m.nom} est vaincu.` })
  }
}

function blesserHeros(p: Partie, h: Heros, montant: number) {
  if (montant <= 0) return
  h.pv = Math.max(0, h.pv - montant)
  noter(p, { genre: 'degats', cible: h.id, montant, texte: `${h.nom} perd ${montant} PV.` })
  if (h.pv === 0) {
    finConcentration(p, h)
    h.etats = {}
    h.succes = 0
    h.echecs = 0
    noter(p, { genre: 'chute', cible: h.id, texte: `${h.nom} tombe inconscient.` })
  } else if (h.concentration && !sauver(p, h, 'con', Math.max(10, Math.floor(montant / 2)), 'concentration')) finConcentration(p, h)
}

function soigner(p: Partie, h: Heros, montant: number) {
  const gain = Math.min(montant, h.pvMax - h.pv)
  h.pv += gain
  h.succes = 0
  h.echecs = 0
  noter(p, { genre: 'soin', cible: h.id, montant: gain, texte: `${h.nom} récupère ${gain} PV.` })
}

function piocher(p: Partie, h: Heros, n: number) {
  for (let i = 0; i < n && h.main.length < MAIN_MAX; i++) {
    if (!h.pioche.length) {
      h.pioche = melanger(p, h.defausse)
      h.defausse = []
    }
    const c = h.pioche.pop()
    if (!c) return
    h.main.push(c)
  }
}

/** L'ennemi debout le plus entamé, visé quand un effet choisit seul sa cible. */
const plusBlesse = (l: Monstre[]) => [...l].sort((a, b) => a.pv - b.pv)[0] as Monstre | undefined

function attaquer(p: Partie, h: Heros, carte: Carte, cibleId: string, effort: number) {
  const a = carte.attaque!
  const melee = estMelee(h, carte)
  let cible = monstreDe(p, cibleId)!
  for (let i = 0; i < a.nombre; i++) {
    if (!debout(cible)) {
      const autre = plusBlesse(p.monstres.filter(debout))
      if (!autre) return
      cible = autre
    }
    const c = contexteHeros(p, h, a, melee, cible)
    const t = tirer(p, 'heros', c.mode)
    const bonus = c.bonus + effort * EFFORT
    const ca = caActuelle(cible)
    let r = resultatPour(t.gardee, t.gardee + bonus, ca, c.critique)
    if (r === 'touche' && melee && cible.etats.endormi) r = 'critique'
    const net = r === 'touche' || r === 'critique'
    const extra = net ? sournoise(p, h, a, c.mode) : 0
    if (extra) h.sournoise = true
    delete h.etats.avantage
    delete h.etats.gene
    delete cible.etats.vise
    noter(p, {
      genre: 'attaque', auteur: h.id, cible: cible.id, resultat: r, texte: `${h.nom}, ${carte.nom} sur ${cible.nom} : ${TEXTES[r]}${extra ? ', attaque sournoise' : ''}.`,
      destin: { ...t, bonus, total: t.gardee + bonus, contre: ca, camp: 'heros' },
    })
    blesserMonstre(p, cible, degatsSelon(r, a.des + extra, a.mod ? h.mods[INFOS[h.classe].attaque] : 0), a.degats, r === 'critique')
    if (net) {
      for (const e of a.surTouche ?? []) poserEtat(p, cible, e, ddSorts(h))
      if (a.enchaine) {
        const voisin = plusBlesse(p.monstres.filter((m) => debout(m) && m.id !== cible.id && m.rang === cible.rang))
        if (voisin) blesserMonstre(p, voisin, Math.floor(a.enchaine), a.degats)
      }
    }
  }
}

const TEXTES: Record<Resultat, string> = { critique: 'coup critique', touche: 'touche', effleure: 'effleure', rate: 'raté' }

function sauvegardeDeZone(p: Partie, h: Heros, carte: Carte, cibleId: string | undefined, effort: number) {
  const s = carte.sauvegarde!
  const dd = ddSorts(h) + effort * EFFORT
  const cible = cibleId ? monstreDe(p, cibleId) : undefined
  const cibles = s.seulement ? p.monstres.filter((m) => debout(m) && profilDe(m).type === s.seulement) : carte.zone ? ciblesDeZone(p, cible!) : [cible!]
  for (const m of cibles) {
    const effets = effetsPossibles(m, s.effets ?? [])
    if (s.effets && !effets.length) {
      noter(p, { genre: 'info', cible: m.id, texte: `${m.nom} est insensible à cet effet.` })
      continue
    }
    const reussie = sauver(p, m, s.carac, dd, carte.nom)
    const plein = Math.floor(s.des)
    blesserMonstre(p, m, reussie ? (s.moitie ? Math.floor(plein / 2) : 0) : plein, s.degats)
    if (!reussie) for (const e of effets) poserEtat(p, m, e, dd, carte.concentration ? h.id : undefined)
  }
}

function jouer(p: Partie, h: Heros, carte: Carte, cible: string | undefined, effort: number) {
  if (carte.concentration) {
    finConcentration(p, h)
    h.concentration = carte.id
  }
  if (!carte.attaque) noter(p, { genre: 'info', auteur: h.id, cible, texte: `${h.nom} joue ${carte.nom}.` })
  if (carte.attaque) attaquer(p, h, carte, cible!, effort)
  if (carte.sauvegarde) sauvegardeDeZone(p, h, carte, cible, effort)
  if (carte.auto) blesserMonstre(p, monstreDe(p, cible!)!, Math.floor(carte.auto.des), carte.auto.degats)
  if (carte.soin) {
    const plus = carte.soin.plus === 'niveau' ? h.niveau : h.mods[INFOS[h.classe].attaque]
    soigner(p, carte.cible === 'soi' ? h : herosDe(p, cible!)!, Math.max(1, Math.floor(carte.soin.des + plus)))
  }
  if (carte.effets) for (const e of carte.effets) poserEtat(p, herosDe(p, cible!)!, e, 0, carte.concentration ? h.id : undefined)
  switch (carte.special) {
    case 'fougue': h.action = true; break
    case 'recharge': h.emplacements[0]++; piocher(p, h, 1); break
    case 'visee': h.mouvement = false; poserEtat(p, h, { etat: 'avantage', duree: 0 }, 0); break
    case 'cacher': poserEtat(p, h, { etat: 'avantage', duree: 0 }, 0); poserEtat(p, h, { etat: 'esquive', duree: 0 }, 0); break
    case 'foulee': h.rang = h.rang === 'avant' ? 'arriere' : 'avant'; piocher(p, h, 1); break
    case 'benediction': for (const x of p.heros.filter(debout)) poserEtat(p, x, { etat: 'beni', duree: null }, 0, h.id); break
    case 'defi': {
      const m = monstreDe(p, cible!)!
      m.intention!.cible = h.id
      noter(p, { genre: 'etat', auteur: h.id, cible: m.id, texte: `${m.nom} se tourne vers ${h.nom}.` })
    }
  }
}

// ---------- Tour des monstres ----------

function annoncer(p: Partie, m: Monstre) {
  const attaques = profilDe(m).attaques
  m.epuisees = m.epuisees.filter((i) => alea(p) >= attaques[i].recharge!)
  const choix = attaques.flatMap((a, i) => (m.epuisees.includes(i) ? [] : Array<number>(a.poids).fill(i)))
  const attaque = choix[Math.floor(alea(p) * choix.length)]
  const cibles = attaques[attaque].type === 'melee' ? enMelee(p.heros) : p.heros.filter(debout)
  m.intention = { attaque, cible: cibles[Math.floor(alea(p) * cibles.length)].id }
}

function contexteMonstre(p: Partie, m: Monstre, a: AttaqueMonstre, h: Heros) {
  const melee = a.type === 'melee'
  const { pour, contre } = contexteCommun(m, h, melee, p.heros.some((x) => debout(x) && x.rang === 'avant'))
  if (profilDe(m).trait === 'meute' && p.monstres.some((x) => x !== m && debout(x) && x.rang === 'avant' && !agitPas(x))) pour.push('meute')
  return { mode: modeDe(pour, contre), pour, contre }
}

/** Avantage ou désavantage actuel d'un monstre contre sa cible annoncée. */
export function modeIntention(p: Partie, m: Monstre): Mode {
  const h = m.intention && herosDe(p, m.intention.cible)
  const a = m.intention && profilDe(m).attaques[m.intention.attaque]
  return h && a && a.type !== 'souffle' ? contexteMonstre(p, m, a, h).mode : 0
}

/** Cible que le monstre frappera vraiment, si la cible annoncée n'est plus atteignable. */
export function cibleReelle(p: Partie, m: Monstre): Heros | undefined {
  if (!m.intention) return undefined
  const a = profilDe(m).attaques[m.intention.attaque]
  const possibles = a.type === 'melee' ? enMelee(p.heros) : p.heros.filter(debout)
  return possibles.find((h) => h.id === m.intention!.cible) ?? possibles[0]
}

function finTourMonstre(p: Partie, m: Monstre) {
  if (!debout(m)) return
  delete m.etats.aTerre
  for (const e of Object.keys(m.etats) as Etat[]) {
    const s = m.etats[e]!.sauvegarde
    if (s && sauver(p, m, s.carac, s.dd, NOMS_ETATS[e])) delete m.etats[e]
  }
}

function degatsMonstre(a: AttaqueMonstre, r: Resultat, avantage: boolean) {
  return degatsSelon(r, a.des + (avantage ? (a.siAvantage ?? 0) : 0), a.plus)
}

function optionsReaction(p: Partie, cible: Heros, naturel: number, total: number, resultat: Resultat, degats: number): Attente['options'] {
  if (degats <= 0) return []
  return p.heros.filter((h) => debout(h) && h.reaction).flatMap((h) =>
    h.main.filter((c) => {
      const carte = CARTES[c.carte]
      const r = carte.reaction
      if (!r || (r.pour === 'soi') !== (h.id === cible.id) || emplacementUtilise(h, carte.emplacement) === null) return false
      // Une carte de CA n'est proposée que si elle change l'issue.
      return !r.ca || resultatPour(naturel, total, caActuelle(cible) + r.ca) !== resultat
    }).map((c) => ({ heros: h.id, uid: c.uid })),
  )
}

function conclureCoup(p: Partie, x: Attente) {
  const m = monstreDe(p, x.coup.monstre)!
  const h = herosDe(p, x.cible)!
  const a = profilDe(m).attaques[x.coup.attaque]
  blesserHeros(p, h, x.degats)
  if (a.surTouche && debout(h) && x.degats > 0 && (x.resultat === 'touche' || x.resultat === 'critique')) {
    const s = a.surTouche
    poserEtat(p, h, { etat: s.etat, duree: s.duree, sauvegarde: s.sauvegarde?.carac }, s.sauvegarde?.dd ?? 0)
  }
  if (verifierFin(p)) return
  if (x.coup.dernier && !x.coup.opportunite) finTourMonstre(p, m)
}

/** Résout les coups en attente jusqu'à la fin ou jusqu'à une réaction possible. */
function derouler(p: Partie, opportunite: boolean) {
  while (p.file.length) {
    const coup = p.file.shift()!
    const m = monstreDe(p, coup.monstre)!
    if (!debout(m)) continue
    if (!coup.opportunite && agitPas(m)) {
      if (coup.premier) noter(p, { genre: 'info', auteur: m.id, texte: `${m.nom} ne peut pas agir.` })
      if (coup.dernier) finTourMonstre(p, m)
      continue
    }
    const a = profilDe(m).attaques[coup.attaque]
    const h = coup.opportunite ? herosDe(p, coup.cible) : cibleReelle(p, m)
    if (!h) continue
    if (a.type === 'souffle') {
      m.epuisees.push(coup.attaque)
      noter(p, { genre: 'info', auteur: m.id, cible: h.id, texte: `${m.nom} : ${a.nom} sur le rang ${h.rang === 'avant' ? 'avant' : 'arrière'}.` })
      for (const x of p.heros.filter((y) => debout(y) && y.rang === h.rang)) {
        const ok = sauver(p, x, a.sauvegarde!.carac, a.sauvegarde!.dd, a.nom)
        blesserHeros(p, x, Math.floor(ok ? a.des / 2 : a.des))
      }
      if (verifierFin(p)) return
      finTourMonstre(p, m)
      continue
    }
    const c = contexteMonstre(p, m, a, h)
    const t = tirer(p, 'monstres', c.mode)
    const total = t.gardee + a.bonus
    const ca = caActuelle(h)
    const resultat = resultatPour(t.gardee, total, ca)
    delete m.etats.gene
    noter(p, {
      genre: 'attaque', auteur: m.id, cible: h.id, resultat, texte: `${m.nom}${coup.opportunite ? ', attaque d’opportunité' : ''}, ${a.nom} sur ${h.nom} : ${TEXTES[resultat]}.`,
      destin: { ...t, bonus: a.bonus, total, contre: ca, camp: 'monstres' },
    })
    const degats = degatsMonstre(a, resultat, c.mode > 0)
    const options = optionsReaction(p, h, t.gardee, total, resultat, degats)
    const attente: Attente = { coup, cible: h.id, naturel: t.gardee, total, avantage: c.mode > 0, resultat, degats, options }
    if (options.length) {
      p.attente = attente
      p.phase = 'reaction'
      return
    }
    conclureCoup(p, attente)
    if (p.phase !== 'heros') return
  }
  if (!opportunite) debutManche(p)
}

/** Issue du coup en attente si ce héros joue cette carte de réaction. */
export function issueReaction(p: Partie, x: Attente, h: Heros, carte: Carte): { resultat: Resultat; degats: number } {
  const r = carte.reaction!
  let { resultat, degats } = x
  if (r.ca) {
    resultat = resultatPour(x.naturel, x.total, caActuelle(herosDe(p, x.cible)!) + r.ca)
    degats = degatsMonstre(profilDe(monstreDe(p, x.coup.monstre)!).attaques[x.coup.attaque], resultat, x.avantage)
  }
  if (r.reduction) {
    const plus = r.plus === 'maitrise' ? MAITRISE : r.plus ? h.mods[r.plus] : 0
    degats = Math.max(0, degats - Math.max(0, Math.floor(r.reduction + plus)))
  }
  return { resultat, degats }
}

function reagir(p: Partie, a: Extract<Action, { type: 'reagir' | 'laisser' }>) {
  const x = p.attente!
  p.attente = null
  p.phase = 'heros'
  if (a.type === 'reagir') {
    const h = herosDe(p, a.heros)!
    const cible = herosDe(p, x.cible)!
    const enJeu = h.main.find((c) => c.uid === a.uid)!
    const carte = CARTES[enJeu.carte]
    const r = carte.reaction!
    Object.assign(x, issueReaction(p, x, h, carte))
    h.reaction = false
    retirer(h, enJeu.uid, carte)
    noter(p, { genre: 'info', auteur: h.id, cible: cible.id, texte: a.auto ? `Réaction automatique de ${h.nom} : ${carte.nom}.` : `${h.nom} réagit : ${carte.nom}.` })
    if (r.ca) {
      if (r.persiste) poserEtat(p, cible, { etat: 'bouclier', duree: 0 }, 0)
      noter(p, { genre: 'info', cible: cible.id, texte: `Le coup devient : ${TEXTES[x.resultat]}.` })
    }
    if (r.reduction) noter(p, { genre: 'info', cible: cible.id, texte: x.degats ? `Dégâts réduits à ${x.degats}.` : 'Coup entièrement paré.' })
  }
  conclureCoup(p, x)
  if (p.phase === 'heros') derouler(p, x.coup.opportunite)
}

/** Retire une carte de la main et dépense son emplacement. */
function retirer(h: Heros, uid: string, carte: Carte) {
  const i = h.main.findIndex((c) => c.uid === uid)
  const [c] = h.main.splice(i, 1)
  if (!carte.unique) h.defausse.push(c)
  const e = emplacementUtilise(h, carte.emplacement)
  if (e === 0 || e === 1) h.emplacements[e]--
}

// ---------- Manches ----------

function debutManche(p: Partie) {
  p.manche++
  p.phase = 'heros'
  noter(p, { genre: 'manche', texte: `Manche ${p.manche}` })
  for (const c of [...p.heros, ...p.monstres]) {
    for (const e of Object.keys(c.etats) as Etat[]) {
      const j = c.etats[e]!.jusqua
      if (j !== null && j < p.manche) delete c.etats[e]
    }
  }
  for (const h of p.heros) {
    if (!debout(h)) destinee(p, h)
    // Un héros inconscient garde ses actions : il peut agir si un soin le relève pendant la manche.
    h.action = h.bonus = h.reaction = h.mouvement = !h.mort
    h.sournoise = false
    if (!debout(h)) continue
    if (h.etats.aTerre) {
      delete h.etats.aTerre
      h.mouvement = false
      noter(p, { genre: 'info', cible: h.id, texte: `${h.nom} se relève et perd son déplacement.` })
    }
    piocher(p, h, p.manche === 1 ? 6 : 2)
  }
  for (const h of p.heros) {
    if (h.concentration !== 'arme-spirituelle' || !debout(h)) continue
    const cible = plusBlesse(p.monstres.filter(debout))
    if (cible) attaquer(p, h, CARTES['arme-spirituelle'], cible.id, 0)
    if (verifierFin(p)) return
  }
  for (const m of p.monstres) {
    m.opportunite = true
    if (debout(m)) annoncer(p, m)
  }
}

/** Un héros à 0 PV tire une carte du destin entre la vie et la mort. */
function destinee(p: Partie, h: Heros) {
  if (h.mort || h.succes >= 3) return
  const t = tirer(p, 'heros')
  const v = t.gardee
  if (v === 20) h.pv = 1
  else if (v >= 10) h.succes++
  else h.echecs += v === 1 ? 2 : 1
  if (h.echecs >= 3) h.mort = true
  const suite = v === 20 ? 'se relève avec 1 PV' : h.mort ? 'meurt' : h.succes >= 3 ? 'est stable' : `lutte (${h.succes} succès, ${h.echecs} échec${h.echecs > 1 ? 's' : ''})`
  if (v === 20) h.succes = h.echecs = 0
  noter(p, { genre: 'sauvegarde', cible: h.id, resultat: v >= 10 ? 'reussie' : 'manquee', texte: `${h.nom} ${suite}.`, destin: { ...t, bonus: 0, total: v, contre: 10, camp: 'heros' } })
}

export function nouvellePartie(fiches: Fiche[], monstres: string[], graine: number): Partie {
  if (!fiches.some((f) => f.pv > 0)) throw new Error('Aucun héros en état de combattre.')
  if (!monstres.length) throw new Error('Aucun monstre dans la rencontre.')
  const p: Partie = { graine: graine | 0, manche: 0, phase: 'heros', heros: [], monstres: [], destin: { heros: [], monstres: [] }, file: [], attente: null, journal: [] }
  p.heros = fiches.filter((f) => f.pv > 0).map((f) => {
    let n = 0
    const paquet = cartesDe(f.classe, f.niveau).flatMap((c) => Array.from({ length: c.copies }, () => ({ uid: `${f.id}-${n++}`, carte: c.id })))
    return {
      camp: 'heros', id: f.id, classe: f.classe, nom: f.nom, niveau: f.niveau, pv: f.pv, pvMax: f.pvMax, ca: f.ca, mods: { ...f.mods }, rang: INFOS[f.classe].rang, etats: {},
      emplacements: [...f.emplacements], main: [], pioche: melanger(p, paquet), defausse: [], action: true, bonus: true, reaction: true, mouvement: true,
      sournoise: false, concentration: null, succes: 0, echecs: 0, mort: false,
    }
  })
  const total: Record<string, number> = {}
  const vus: Record<string, number> = {}
  for (const id of monstres) total[id] = (total[id] ?? 0) + 1
  p.monstres = monstres.map((id, i) => {
    const pr = PROFILS[id]
    vus[id] = (vus[id] ?? 0) + 1
    return { camp: 'monstres', id: `m${i}`, profil: id, nom: total[id] > 1 ? `${pr.nom} ${vus[id]}` : pr.nom, pv: pr.pv, pvMax: pr.pv, ca: pr.ca, rang: pr.rang, etats: {}, intention: null, epuisees: [], opportunite: true }
  })
  p.destin = { heros: melanger(p, VINGT), monstres: melanger(p, VINGT) }
  debutManche(p)
  return p
}

/** Applique une action et renvoie le nouvel état. Lève une erreur si elle est interdite. */
export function agir(avant: Partie, a: Action): Partie {
  const raison = refus(avant, a)
  if (raison) throw new Error(raison)
  const p = structuredClone(avant)
  if (a.type === 'reagir' || a.type === 'laisser') {
    reagir(p, a)
    return p
  }
  if (a.type === 'fin') {
    p.file = p.monstres.filter((m) => debout(m) && m.intention).flatMap((m): Coup[] => {
      const n = profilDe(m).attaques[m.intention!.attaque].nombre
      return Array.from({ length: n }, (_, i) => ({ monstre: m.id, attaque: m.intention!.attaque, cible: m.intention!.cible, premier: i === 0, dernier: i === n - 1, opportunite: false }))
    })
    derouler(p, false)
    return p
  }
  const h = herosDe(p, a.heros)!
  if (a.type === 'esquive') {
    h.action = false
    poserEtat(p, h, { etat: 'esquive', duree: 0 }, 0)
  } else if (a.type === 'rang') {
    h.mouvement = false
    const recule = h.rang === 'avant'
    h.rang = recule ? 'arriere' : 'avant'
    noter(p, { genre: 'info', auteur: h.id, texte: `${h.nom} passe à l’${recule ? 'arrière' : 'avant'}.` })
    const m = recule ? menace(p) : undefined
    if (m) {
      m.opportunite = false
      p.file = [{ monstre: m.id, attaque: profilDe(m).attaques.findIndex((x) => x.type === 'melee'), cible: h.id, premier: true, dernier: true, opportunite: true }]
      derouler(p, true)
    }
  } else {
    const carte = a.type === 'carte' ? CARTES[h.main.find((c) => c.uid === a.uid)!.carte] : BASES[h.classe]
    if (carte.type === 'action') h.action = false
    if (carte.type === 'bonus') h.bonus = false
    if (a.type === 'carte') retirer(h, a.uid, carte)
    for (const u of a.effort ?? []) h.defausse.push(...h.main.splice(h.main.findIndex((c) => c.uid === u), 1))
    jouer(p, h, carte, a.cible, a.effort?.length ?? 0)
    verifierFin(p)
  }
  return p
}

/** Monstre qui frapperait un héros quittant l'avant. */
export const menace = (p: Partie) => p.monstres.find((m) => debout(m) && m.rang === 'avant' && m.opportunite && !agitPas(m) && profilDe(m).attaques.some((x) => x.type === 'melee'))

/** Reporte PV et emplacements restants sur les fiches. */
export function reporter(p: Partie, fiches: Fiche[]): Fiche[] {
  return fiches.map((f) => {
    const h = herosDe(p, f.id)
    return h ? { ...f, pv: h.pv, emplacements: [...h.emplacements] } : f
  })
}

export const texteAttaque = (a: AttaqueMonstre) => `${a.nombre > 1 ? `${a.nombre} × ` : ''}${Math.floor(a.des + a.plus)}`

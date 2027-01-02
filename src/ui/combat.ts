import { baseDe, CARTES, comboDe } from '../moteur/cartes'
import { tetesDe, accepteEffort, aElan, agitPas, apercu, attaqueDuCoup, attaquesDe, auContact, blesse, bonusAttaque, caActuelle, choixDuMeneur, cibleReelle, ciblesDeZone, ciblesPossibles, ddSorts, debout, emplacementUtilise, EFFORT, EFFORT_MAX, menace, modeContre, modeIntention, motifRefusCarte, niveauxPossibles, NOMS_ETATS, phasesCommencees, profilDe, refusCarte, suiteDe, texteAttaque, typeDe, voileSur } from '../moteur/combat'
import { INFOS } from '../moteur/fiches'
import { PROFILS } from '../moteur/monstres'
import { BORNES as BORNES_RENCONTRES } from '../moteur/rencontres-maison'
import { BONUS_COUVERT, couvertDe, zoneDe, type Couvert, type Zone } from '../moteur/terrain'
import type { AttaqueMonstre, Carte, ConditionAttaque, Etat, Evenement, Heros, Message, Monstre, Partie, PriseMonstre, ProfilMonstre, Rang, TypeDegats } from '../moteur/types'
import { balisesFr, esc, icone, imageDe, pourcentDe, signe, visage } from './html'
import { boutonImage } from './zone-image'
import { DEGATS_EN, descriptionDe, ETATS_EN, nomAttaque, nomCarac, nomCarte, nomCarteMarque, nomCombattant, nomEtatDe, nomMonstre, nomPhase, nomTraduit, protege } from './noms'
import { ariaRaccourci as aks, reperes } from './clavier'
import { attrLang, nb, t, type Cle, type Langue } from './textes'
import { texteCarte, texteCarteMarque, texteTraduit } from './textes-cartes'
import { texteEvenement, texteMessage, texteRefus } from './textes-journal'

export const BASE = 'base'

/** Longueur (nom + texte affichés) au-delà de laquelle la vignette d'une carte se réduit (`data-court`), pour que le texte tienne : un seuil par langue. */
export const SEUIL_COURT: Record<Langue, number> = { fr: 105, en: 105 }
/** Place que prend le suffixe « Une fois par combat. » / « Once per combat. » dans le calcul. */
const SUFFIXE_UNIQUE: Record<Langue, number> = { fr: 22, en: 17 }
/** Longueur du nom et du texte affichés d'une carte, avec son suffixe « une fois par combat » : `data-court` la compare à `SEUIL_COURT`. */
export const longueurCarte = (c: Carte, langue: Langue) => nomCarte(c, langue).length + texteCarte(c, langue).length + (c.unique ? SUFFIXE_UNIQUE[langue] : 0)

export interface VueCombat {
  partie: Partie
  actif: string
  /** uid de la carte choisie, ou BASE. */
  choisie: string | null
  effort: string[]
  /** Niveau d'emplacement choisi pour le sort ; absent : le plus petit qui convient. */
  emplacement?: number
  /** Événement rejoué en ce moment ; null quand le joueur a la main. */
  scene: Evenement | null
  /** Raison d'un refus ou remarque du jeu : un message du moteur (traduit à l'affichage) ou un texte français déjà écrit. Vide : rien. */
  message: Message | string
  examine: string | null
  rapide: boolean
  /** Animations réduites (case « Animations réduites » d'Options) : `false`. Absent : animations pleines. */
  animations?: boolean
  /** Héros dont les réactions sont automatiques. */
  auto: string[]
  /** Héros dont le joueur a fini le tour, pendant cette manche. Gardé ici : les règles laissent les héros jouer dans l'ordre voulu. */
  finis?: { manche: number; ids: string[] }
  /** Langue des éléments fixes du combat (barre du haut, fenêtres) ; absente : français. */
  langue?: Langue
  /** Combat d'une campagne : pas de « Rejouer », « Continuer » rend la main à la campagne, et « Abandonner » compte comme une défaite. */
  campagne?: boolean
  /** Combat du tutoriel : rien n'est reporté sur les fiches, et la fin mène à l'écran de fin du tutoriel. */
  tutoriel?: boolean
  /** Mode meneur : l'attaque choisie pour le monstre en cours, en attendant sa cible. Gardée ici, pas dans la partie. */
  meneur?: number | null
  /** Écran de fin d'un combat libre : « Garder cette rencontre » est proposé (`oui`), grisé car le camp est plein (`plein`), ou absent. */
  garder?: 'oui' | 'plein'
  /** Le nom de la rencontre qui vient d'être gardée : le bouton a disparu, le message d'état le dit. */
  gardee?: string
}

/** Ruban des cartes en français : le moteur et les anciens tests s'en servent. Pour l'affichage, voir `typeCarte`. */
export const TYPES = { action: 'Action', bonus: 'Action bonus', reaction: 'Réaction', libre: 'Libre' }

/** Type d'une carte (action, action bonus…) dans la langue. */
export const typeCarte = (type: keyof typeof TYPES, langue: Langue) => t(langue, `carte.type.${type}` as Cle)

export function carteChoisie(v: VueCombat): Carte | null {
  const h = v.partie.heros.find((x) => x.id === v.actif)
  if (!h || !v.choisie) return null
  if (v.choisie === BASE) return baseDe(h)
  const c = h.main.find((x) => x.uid === v.choisie)
  return c ? CARTES[c.carte] : null
}

const etats = (c: Heros | Monstre, langue: Langue) => (Object.keys(c.etats) as Etat[]).map((e) => `<span class="etat" data-bulle="etat|${c.id}|${e}"${attrLang(langue)}>${nomEtatDe(c, e, langue)}</span>`).join('')

const barre = (pv: number, max: number) => `<span class="barre"><i style="width:${(pv / max) * 100}%"></i></span>`

/** Les motifs d'avantage et de désavantage donnés par le moteur (en français), avec la clé de leur phrase. */
export const MOTIFS: Record<string, Cle> = {
  'en position': 'combat.motif.position',
  'cible exposée': 'combat.motif.exposee',
  'cible entravée': 'combat.motif.entravee',
  'cible agrippée': 'combat.motif.agrippee',
  'cible endormie': 'combat.motif.endormie',
  'cible paralysée': 'combat.motif.paralysee',
  'cible aveuglée': 'combat.motif.aveuglee',
  'cible dans le voile': 'combat.motif.voileCible',
  'attaquant dans le voile': 'combat.motif.voileAttaquant',
  'cible illuminée': 'combat.motif.illuminee',
  'cible étourdie': 'combat.motif.etourdie',
  invisible: 'combat.motif.invisible',
  'cible à terre': 'combat.motif.aTerre',
  téméraire: 'combat.motif.temeraire',
  'sorcellerie innée': 'combat.motif.sorcellerie',
  'proie marquée': 'combat.motif.proie',
  'maîtrise élémentaire': 'combat.motif.maitrise',
  gêné: 'combat.motif.gene',
  affaibli: 'combat.motif.affaibli',
  empoisonné: 'combat.motif.empoisonne',
  entravé: 'combat.motif.entrave',
  aveuglé: 'combat.motif.aveugle',
  effrayé: 'combat.motif.effraye',
  'cible invisible': 'combat.motif.cibleInvisible',
  'aura sacrée': 'combat.motif.aura',
  'cible sur ses gardes': 'combat.motif.gardes',
  'tir au contact': 'combat.motif.contact',
  'trop de PV': 'combat.motif.troppv',
  'cible insensible': 'combat.motif.insensible',
  'volonté légendaire': 'combat.motif.volonte',
  'résiste à la magie': 'combat.motif.resiste',
  'aura d’autorité': 'combat.motif.autorite',
  'forme floue': 'combat.motif.flou',
  'cri de guerre': 'combat.motif.cri',
  'aversion au feu': 'combat.motif.aversion',
}

/** Un motif du moteur dans la langue ; un motif inconnu reste en français, marqué `lang="fr"` en anglais. */
export function motifDe(texte: string, l: Langue): string {
  if (l === 'fr') return texte
  const cle = Object.hasOwn(MOTIFS, texte) ? MOTIFS[texte] : undefined
  return cle ? t(l, cle) : `<span lang="fr">${esc(texte)}</span>`
}

/** Le pourcentage est une pastille au coin de la carte : les deux-points qui le suivent ne se voient plus, mais se lisent. */
const sansDeuxPoints = (s: string) => s.replace(/^\s?: /, (x) => `<span class="sr">${x}</span>`)

/** Nom d'un combattant en HTML. Un nom saisi par le joueur ne change pas : en anglais, il garde `lang="fr"`. Un nom traduit n'en a pas. */
const nomHtml = (c: Heros | Monstre, l: Langue) => {
  const nom = esc(nomCombattant(c, l))
  return l === 'en' && !nomTraduit(c, l) ? `<span lang="fr">${nom}</span>` : nom
}

/** Dégâts que les monstres annoncent contre un héros, avant le tirage : la somme de ce que montrent leurs cartes. Un souffle compte pour tout le rang. */
export function menaceSur(p: Partie, h: Heros): number {
  let n = 0
  for (const m of p.monstres) {
    if (!debout(m) || !m.intention || agitPas(m) || m.etats.domine || m.furieux) continue
    const a = attaquesDe(m)[m.intention.attaque]
    const vise = cibleReelle(p, m)
    if (!vise || a.type === 'soutien' || (m.etats.souleve && auContact(a)) || (a.magie && m.etats.silence)) continue
    if (a.type === 'souffle' && !a.seul ? vise.rang === h.rang : vise.id === h.id) n += Math.floor(a.des + a.plus) * (m.etats.ralenti ? 1 : a.nombre)
  }
  return n
}

/** « Menace : 30 dégâts » sur la carte d'un héros. */
const menaceHtml = (n: number, l: Langue) => `<span class="menace" data-vise="${n > 0}"${attrLang(l)}>${n ? t(l, 'combat.figure.menace', { n }) : t(l, 'combat.figure.sansMenace')}</span>`

/** Le petit visage du héros visé, au coin de la carte d'un monstre. */
const visageVise = (h: Heros, v: VueCombat) => `<span class="vise" aria-hidden="true">${visage('heros', h.id, INFOS[h.classe].icone, !!v.tutoriel)}</span>`

function figure(v: VueCombat, c: Heros | Monstre, cibles: string[], carte: Carte | null): string {
  const p = v.partie
  const pv = v.scene?.pvs[c.id] ?? c.pv
  const heros = c.camp === 'heros'
  const cible = cibles.includes(c.id)
  const s = v.scene
  const effet = s?.cible === c.id && s.montant ? `<span class="chiffre ${s.genre}">${s.genre === 'soin' ? '+' : '−'}${s.montant}</span>` : ''
  const l = v.langue ?? 'fr'
  const lg = attrLang(l)
  let bas = ''
  const hote = !heros && pv > 0 && c.etats.banni ? p.heros.find((h) => h.etats.possede?.monstre === c.id) : undefined
  if (heros) bas = c.mort ? `<span class="annonce"${lg}>${t(l, 'combat.figure.mort')}</span>` : pv === 0 ? `<span class="annonce"${lg}>${c.succes >= 3 ? t(l, 'combat.figure.stable') : t(l, 'combat.figure.inconscient', { succes: nb(l, c.succes, 'bulle.heros.succes'), echecs: nb(l, c.echecs, 'bulle.heros.echec') })}</span>` : v.scene || p.phase !== 'heros' || p.attenteMeneur?.length ? '' : menaceHtml(menaceSur(p, c), l)
  else if (carte && (cible && (accepteEffort(carte) || carte.auto) || carte.cible === 'aucune' && carte.zone && ciblesDeZone(p, carte).includes(c as Monstre))) {
    const a = apercu(p, p.heros.find((h) => h.id === v.actif)!, carte, c as Monstre, v.effort.length, v.emplacement)
    const motifs = [...a.pour.map((x) => t(l, 'combat.chances.avantage', { motif: motifDe(x, l) })), ...a.contre.map((x) => t(l, 'combat.chances.desavantage', { motif: motifDe(x, l) }))].join(', ')
    const pct = (x: number) => pourcentDe(l, x)
    bas = `<span class="chances"><span${lg}><b>${pct(a.touche)}</b>${a.degats ? sansDeuxPoints(t(l, 'combat.chances.degats', { pv: a.degats })) : ''}${a.absorbe ? sansDeuxPoints(t(l, 'combat.chances.soigne', { pv: a.soigne })) : ''}</span>${a.effleure > 0.005 && a.moitie ? `<small${lg}>${t(l, 'combat.chances.effleure', { pct: pct(a.effleure), pv: a.moitie })}</small>` : ''}${a.nombre > 1 ? `<small${lg}>${nb(l, a.nombre, 'combat.chances.attaques')}${Math.abs(a.suite - a.touche) > 0.005 ? t(l, 'combat.chances.suite', { pct: pct(a.suite) }) : ''}</small>` : ''}${motifs ? `<small${lg}>${motifs}</small>` : ''}${a.couvert ? `<small${lg}>${t(l, 'combat.chances.couvert', { ca: a.couvert })}</small>` : ''}${a.combo ? `<small${lg}>${t(l, 'combat.chances.combo', { n: Math.round(a.combo / 3.5) })}</small>` : ''}</span>`
  } else if (hote) {
    // Un fantôme caché dans un héros n'annonce rien lui-même, mais le corps possédé frappera à son tour.
    bas = `<span class="annonce"${lg}>${t(l, 'combat.figure.possede', { nom: nomHtml(hote, l) })}</span>`
  } else if (!heros && pv > 0 && c.intention && (v.scene || p.phase === 'heros' || p.phase === 'reaction')) {
    const a = attaquesDe(c)[c.intention.attaque]
    const h = cibleReelle(p, c)
    const coups = profilDe(c).legendaire?.coups
    const mode = modeIntention(p, c)
    const fuit = agitPas(c) || (c.etats.souleve && auContact(a)) || (a.magie && c.etats.silence)
    const nomA = balisesFr(protege(profilDe(c), nomAttaque(a, profilDe(c), l)), l)
    const attaque = a.des + a.plus > 0 ? texteAttaque(c.etats.ralenti ? { ...a, nombre: 1 } : a) : nomA
    const cibleTexte = a.type === 'souffle' && !a.seul ? t(l, h?.rang === 'avant' ? 'combat.figure.surRang.avant' : 'combat.figure.surRang.arriere') : h ? nomHtml(h, l) : ''
    // Un seul héros de cette classe : son visage suffit, son nom reste pour les lecteurs d'écran.
    const seul = !!h && !(a.type === 'souffle' && !a.seul) && a.type !== 'soutien'
    const discret = seul && p.heros.filter((x) => x.classe === h.classe).length === 1
    const phrase = a.type === 'soutien' ? t(l, 'combat.figure.intentionSoutien', { attaque: nomA }) : t(l, 'combat.figure.intention', { attaque: `<span class="coup">${attaque}</span>${discret ? '<span class="sr">' : ''}`, cible: `${cibleTexte}${discret ? '</span>' : ''}` })
    // Les coups plus forts du SRD : l'élan du premier coup de mêlée, et le pouvoir qui suit dans la même manche.
    const elan = aElan(c, a) ? a.si!.find((s) => s.quand === 'elan')! : undefined
    const apres = suiteDe(p, c, a)
    const nomApres = apres === undefined ? '' : balisesFr(protege(profilDe(c), nomAttaque(attaquesDe(c)[apres], profilDe(c), l)), l)
    const suite = `${mode ? t(l, mode > 0 ? 'combat.figure.avantage' : 'combat.figure.desavantage') : ''}${a.prise ? t(l, `combat.figure.prise.${a.prise.genre === 'etreinte' ? 'etreinte' : a.prise.genre === 'avalement' ? 'avalement' : 'durable'}`) : ''}${a.lycanthropie ? t(l, 'combat.figure.lycanthropie') : ''}${a.rongeArmure ? t(l, 'combat.figure.rongeArmure') : ''}${elan ? t(l, 'combat.figure.elan.court', { effets: [...(elan.des ? [signeDe(elan.des)] : []), ...(elan.chute ? [t(l, 'monstre.attaque.elan.chute')] : [])].join(', ') }) : ''}${nomApres ? t(l, 'combat.figure.puis', { pouvoir: nomApres }) : ''}${c.etats.confus ? t(l, 'combat.figure.confus') : ''}${coups ? nb(l, coups, 'combat.figure.legendaire', { n: coups }) : ''}`
    bas = fuit ? `<span class="annonce"${lg}>${t(l, 'combat.figure.nAgiraPas')}</span>` : c.etats.domine ? `<span class="annonce"${lg}>${t(l, 'combat.figure.frappeLesSiens')}</span>` : (c as Monstre).furieux ? `<span class="annonce"${lg}>${t(l, 'combat.figure.furieux')}</span>` : `<span class="annonce">${icone(a.icone)}<span${lg}>${phrase}${suite}</span>${seul ? visageVise(h, v) : ''}</span>`
  } else if (!heros && pv > 0 && !v.scene && p.phase === 'heros') bas = `<span class="annonce"${lg}>${t(l, p.attenteMeneur?.includes(c.id) ? 'combat.figure.attendMeneur' : 'combat.figure.nAttaqueraPas')}</span>`
  const nomIcone = heros ? INFOS[c.classe].icone : profilDe(c).icone
  // Phase en cours d'un boss : la dernière commencée, comptée à partir de 2 (la phase 1 est le début du combat).
  const phase = heros ? undefined : phasesCommencees(c).at(-1)
  const etiquettePhase = phase ? t(l, 'monstre.phase.etiquette', { n: (c as Monstre).phase! + 1, nom: nomPhase(phase, l) }) : ''
  const invoque = !heros && (c as Monstre).arrivee !== undefined
  const divise = !heros && !!(c as Monstre).divisions
  const ariaPhase = (phase ? t(l, 'combat.figure.ariaPhase', { n: (c as Monstre).phase! + 1, nom: nomPhase(phase, l) }) : '') + (divise ? t(l, 'combat.figure.ariaDivise') : invoque ? t(l, 'combat.figure.ariaInvoque') : '')
  return `<button class="figure ${heros ? c.classe : 'monstre'}" data-a="figure" data-id="${c.id}" data-cle="fig-${c.id}" data-bulle="figure|${c.id}" data-cible="${cible}" data-tombe="${pv === 0}" data-actif="${heros && c.id === v.actif}" data-frappe="${s?.auteur === c.id}" data-touche="${s?.cible === c.id && s.genre === 'degats'}"${s?.cible === c.id && s.genre === 'soin' ? ' data-soigne="true"' : ''}${s?.cible === c.id && s.genre === 'chute' ? ' data-chute="true"' : ''} aria-label="${esc(`${t(l, 'combat.figure.aria', { nom: nomCombattant(c, l), pv, max: c.pvMax, ca: caActuelle(c) })}${ariaPhase}${cible ? t(l, 'combat.figure.ariaCible') : ''}`)}">
    <span class="dessin">${pv === 0 ? icone('death-skull') : visage(heros ? 'heros' : 'monstre', heros ? c.id : (c as Monstre).profil, nomIcone, heros && !!v.tutoriel)}<span class="ca">${icone('round-shield')}<b>${caActuelle(c)}</b></span>${effet}</span>
    <span class="infos"><strong${nomTraduit(c, l) ? lg : ''}>${esc(nomCombattant(c, l))}</strong>${etiquettePhase ? `<span class="phase"${lg}>${esc(etiquettePhase)}</span>` : ''}${!heros && tetesDe(c as Monstre) !== undefined ? `<span class="phase"${lg}>${t(l, 'monstre.tetes.etiquette', { n: tetesDe(c as Monstre)! })}</span>` : ''}${divise || invoque ? `<span class="phase invoque"${lg}>${t(l, divise ? 'monstre.divise.etiquette' : 'monstre.invoque.etiquette')}</span>` : ''}<span class="vie">${barre(pv, c.pvMax)}<span class="pv">${pv}/${c.pvMax}${c.temporaires ? ` +${c.temporaires}` : ''}</span></span>${bas}<span class="etats">${etats(c, l)}</span></span>
  </button>`
}

/** Nom d'un couvert dans la langue : le moteur garde le français, l'anglais passe par `textes.ts`. */
export const nomCouvert = (c: Couvert, l: Langue) => t(l, `combat.couvert.nom.${c.id}` as Cle)

const nomZone = (z: Zone, l: Langue) => t(l, `combat.zone.nom.${z.id}` as Cle)

/** Dégâts d'une zone en notation de dés : « 1d6 feu ». En français, le même texte que `textDegatsZone`. */
export const degatsZone = (z: Zone, l: Langue) => `${z.des}d${z.faces} ${z.degats === 'arme' ? t(l, 'combat.zone.degats.perforants') : z.degats === 'feu' ? t(l, 'combat.zone.degats.feu') : z.degats}`

/** Nom du sort qui voile un rang (Ténèbres, Nappe de brouillard), dans la langue. */
export const nomVoile = (p: Partie, voile: NonNullable<Partie['voile']>, l: Langue) => nomAttaque(voile, profilDe(p.monstres.find((m) => m.id === voile.source)!), l)

/** Le rang en bas de casse, pour une phrase : « avant », « front ». */
export const rangBas = (r: Rang, l: Langue) => t(l, r === 'avant' ? 'combat.rang.avant.bas' : 'combat.rang.arriere.bas')

function rang(v: VueCombat, camp: 'heros' | 'monstres', r: Rang, cibles: string[], carte: Carte | null): string {
  const l = v.langue ?? 'fr'
  const a = attrLang(l)
  // Pendant la scène, un renfort n'apparaît qu'à l'événement qui l'invoque : avant, la scène ne connaît pas ses PV.
  const occupants = (v.partie[camp] as (Heros | Monstre)[]).filter((c) => c.rang === r && (!v.scene || c.id in v.scene.pvs || !('arrivee' in c && c.arrivee !== undefined)))
  const couvert = couvertDe(v.partie, { camp, rang: r })
  const etiquette = couvert ? `<span class="couvert" tabindex="0" data-bulle="couvert|${camp}|${r}"${a}>${icone('round-shield')}${esc(t(l, 'combat.couvert.etiquette', { nom: nomCouvert(couvert, l), bonus: BONUS_COUVERT }))}</span>` : ''
  const zone = zoneDe(v.partie, { camp, rang: r })
  const etiquetteZone = zone ? `<span class="zone" tabindex="0" data-bulle="zone|${camp}|${r}"${a}>${icone(zone.icone)}${esc(t(l, 'combat.zone.etiquette', { nom: t(l, `combat.zone.etiquette.${zone.id}` as Cle), degats: degatsZone(zone, l) }))}</span>` : ''
  // Ténèbres ou nuage : la zone d'un monstre, sur un rang des monstres seulement.
  const voile = camp === 'monstres' ? voileSur(v.partie, r) : undefined
  const etiquetteVoile = voile ? `<span class="zone voile" tabindex="0" data-bulle="voile|${camp}|${r}"${a}>${icone('fog')}${balisesFr(esc(t(l, 'combat.voile.etiquette', { nom: nomVoile(v.partie, voile, l) })), l)}</span>` : ''
  // Pas de `lang` sur le groupe : il contient les figures, qui restent en français.
  const aria = `${t(l, camp === 'heros' ? 'combat.camp.heros' : 'combat.camp.monstres')}, ${rangBas(r, l)}${couvert ? t(l, 'combat.couvert.aria', { nom: nomCouvert(couvert, l).toLowerCase(), bonus: BONUS_COUVERT }) : ''}${zone ? t(l, 'combat.zone.aria', { nom: nomZone(zone, l).toLowerCase(), degats: degatsZone(zone, l) }) : ''}${voile ? t(l, 'combat.voile.aria', { nom: nomVoile(v.partie, voile, l).toLowerCase() }) : ''}`
  return `<div class="rang ${camp} ${r}" data-couvert="${!!couvert}" data-danger="${!!zone}" role="group" aria-label="${aria}"><span class="nom-rang" tabindex="0" data-bulle="aide|${r}|${camp}"${a}>${t(l, r === 'avant' ? 'combat.rang.avant' : 'combat.rang.arriere')}</span>${etiquette}${etiquetteZone}${etiquetteVoile}<div style="--n:${Math.max(1, occupants.length)};--p:${occupants.length > 5 ? Math.ceil(occupants.length / 2) : Math.max(1, occupants.length)}">${occupants.map((c) => figure(v, c, cibles, carte)).join('')}</div></div>`
}

/** Le joueur a-t-il fini le tour de ce héros, dans la manche en cours ? */
export const tourFini = (v: VueCombat, id: string) => v.finis?.manche === v.partie.manche && v.finis.ids.includes(id)

/** Le prochain héros debout dont le tour n'est pas fini, après le héros actif ; `null` s'il n'en reste pas : la manche peut finir. */
export function herosSuivant(v: VueCombat): string | null {
  const { heros } = v.partie
  const i = heros.findIndex((h) => h.id === v.actif)
  return [...heros.slice(i + 1), ...heros.slice(0, i)].find((h) => debout(h) && !tourFini(v, h.id))?.id ?? null
}

/** Demande avant de finir la manche s'il reste une action à un héros debout. Une action bonus, un déplacement ou une réaction ne comptent pas. */
export function vueFinManche(p: Partie, langue: Langue = 'fr'): string | null {
  const noms = p.heros.filter((h) => debout(h) && h.action).map((h) => esc(nomCombattant(h, langue)))
  if (!noms.length) return null
  const liste = noms.length > 1 ? t(langue, 'combat.fin.liste', { debut: noms.slice(0, -1).join(', '), dernier: noms.at(-1)! }) : noms[0]
  const l = attrLang(langue)
  return `<h2 id="titre-dialogue"${l}>${t(langue, 'combat.fin.titre')}</h2><p${l}>${nb(langue, noms.length, 'combat.fin', { liste })}</p><div class="actions"><button class="secondaire" data-a="fermer"${l}>${t(langue, 'combat.fin.continuer')}</button><button class="principal" data-a="fin-confirmee"${l}>${t(langue, 'combat.fin.finir')}</button></div>`
}

/** Les 20 cartes du destin : pleines si elles restent dans la pioche. */
function destin(nom: string, pioche: number[], camp: string, langue: Langue) {
  const reste = pioche.length || 20
  const hautes = pioche.length ? pioche.filter((x) => x > 10).length : 10
  return `<div class="pioche" tabindex="0" data-cle="destin-${camp}" data-bulle="aide|destin-${camp}"><span class="pile ${camp}" aria-hidden="true">${icone('perspective-dice-six-faces-random')}</span><span${attrLang(langue)}>${t(langue, 'combat.destin.reste', { nom, reste, hautes })}</span><span class="crans" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i data-reste="${!pioche.length || pioche.includes(i + 1)}"></i>`).join('')}</span></div>`
}

export const DEGATS: Record<TypeDegats, string> = { arme: 'armes', contondant: 'contondant', feu: 'feu', froid: 'froid', force: 'force', radiant: 'radiant', acide: 'acide', poison: 'poison', tonnerre: 'tonnerre', foudre: 'foudre', necrotique: 'nécrotique', psychique: 'psychique', elementaire: 'élément adapté' }

/** Nom d'un type de dégâts dans la langue. */
export const nomDegats = (x: TypeDegats, l: Langue) => (l === 'fr' ? DEGATS[x] : DEGATS_EN[x])

/**
 * Une attaque en une ligne : dégâts, façon de l'éviter, portée et suites, dans la langue. Le nom vient de `nomAttaque` :
 * sans nom anglais, il reste français entre les bornes de `marquerFr` (à passer par `balisesFr`).
 */
export function detailAttaque(a: AttaqueMonstre, pr: ProfilMonstre, l: Langue = 'fr', m?: Monstre): string {
  const nom = nomAttaque(a, pr, l)
  const fois = a.fois ? t(l, 'monstre.attaque.fois', { n: a.fois }) : ''
  if (a.protege || a.leve || a.dissipe) {
    const etats = a.leve?.etats.map((e) => (l === 'en' ? ETATS_EN[e] : NOMS_ETATS[e])).join(', ')
    const effet = a.dissipe ? t(l, 'monstre.effet.dissipe') : a.leve ? t(l, a.leve.tous ? 'monstre.effet.leve.tous' : 'monstre.effet.leve', { etats: etats! }) : t(l, `monstre.effet.${a.protege === 'sanctuaire' ? 'sanctuaire' : a.protege === 'mirage' ? 'mirage' : 'esprit'}` as Cle)
    return t(l, 'monstre.attaque.effet', { nom, bonus: a.actionBonus ? t(l, 'monstre.attaque.actionBonus') : '', effet, fois: fois ? `, ${fois}` : '' })
  }
  if (a.soutien || a.rang || a.zone) return t(l, 'monstre.attaque.effet', { nom, bonus: a.actionBonus ? t(l, 'monstre.attaque.actionBonus') : '', effet: t(l, a.soutien ? 'monstre.effet.beni' : a.rang ? 'monstre.effet.rang' : 'monstre.effet.voile'), fois: fois ? `, ${fois}` : '' })
  if (a.type === 'soutien') return t(l, 'monstre.attaque.soutien', { nom, degats: texteAttaque(a), fois: fois ? `, ${fois}` : '' })
  const effet = a.surTouche && (l === 'en' ? ETATS_EN[a.surTouche.etat] : a.surTouche.etat === 'effraye' ? 'effrayé' : NOMS_ETATS[a.surTouche.etat])
  return t(l, 'monstre.attaque.forme', { nom, sort: a.magie ? t(l, 'monstre.attaque.sort') : '', liste: [
    ...(a.des + a.plus > 0 ? [t(l, 'monstre.attaque.degats', { texte: texteAttaque(a) })] : []),
    a.type !== 'souffle' ? t(l, 'monstre.attaque.toucher', { bonus: signe(a.bonus) }) : a.sauvegarde ? t(l, 'monstre.attaque.sauvegarde', { carac: l === 'fr' && a.sauvegarde.carac === 'int' ? `d’${nomCarac('int', l)}` : l === 'fr' ? `de ${nomCarac(a.sauvegarde.carac, l)}` : nomCarac(a.sauvegarde.carac, l), dd: a.sauvegarde.dd }) : t(l, 'monstre.attaque.sansSauvegarde'),
    a.type === 'melee' ? t(l, 'monstre.attaque.melee') : a.type === 'distance' ? t(l, 'monstre.attaque.distance') : `${t(l, a.seul ? 'monstre.attaque.heros' : 'monstre.attaque.rang')}${a.proche ? t(l, 'monstre.attaque.proche') : ''}`,
    ...(effet ? [effet] : []), ...(a.aussi ? [l === 'en' ? ETATS_EN[a.aussi.etat] : NOMS_ETATS[a.aussi.etat]] : []), ...(fois ? [fois] : []),
    ...conditionsTexte(a, pr, l, m),
  ].join(', ') })
}

const signeDe = (x: number) => signe(x < 0 ? -Math.floor(-x) : Math.floor(x))
/** Ce que l'élan ajoute au premier coup de mêlée : « +3 dégâts, à terre ». */
export const effetsElan = (s: ConditionAttaque, l: Langue) => [...(s.des ? [t(l, 'monstre.attaque.elan.degats', { n: signeDe(s.des) })] : []), ...(s.chute ? [t(l, 'monstre.attaque.elan.chute')] : []), ...(s.suite !== undefined ? [t(l, 'monstre.attaque.elan.suite')] : [])].join(', ')

/** « 10 acide + 10 feu » : les dégâts d'une prise ; sans énergie, des PV perdus. */
export const listeDurables = (d: NonNullable<PriseMonstre['durables']>, l: Langue) =>
  d.map((x) => `${Math.floor(x.des)} ${x.degats ? nomDegats(x.degats, l) : l === 'fr' ? 'PV' : 'HP'}`).join(' + ')

/** Ce que le coup fait durer : agripper, avaler, ronger, avec ses dégâts, sa fin et ce qui la provoque. */
function priseTexte(a: AttaqueMonstre, l: Langue): string[] {
  const x = a.prise
  if (!x) return []
  const quand = t(l, x.quand === 'fin' ? 'monstre.attaque.prise.finTour' : 'monstre.attaque.prise.debut')
  const degats = x.durables ? t(l, 'monstre.attaque.prise.degats', { liste: listeDurables(x.durables, l), quand, un: x.unTour ? t(l, 'monstre.attaque.prise.unTour') : '' }) : ''
  if (x.genre === 'etreinte') return [t(l, x.libere ? (x.agrippe ? 'monstre.attaque.prise.agrippe' : 'monstre.attaque.prise.etreinte') : 'monstre.attaque.prise.etreinte.action', { dd: x.libere ?? 0, degats }) + (x.desavLibere ? t(l, 'monstre.attaque.prise.desavantage') : ''), ...(x.unSeul ? [t(l, 'monstre.attaque.unSeul')] : [])]
  if (x.genre === 'avalement') return [t(l, 'monstre.attaque.prise.avalement', { degats, recrache: x.recrache ? t(l, 'monstre.attaque.prise.recrache', { seuil: x.recrache.seuil, dd: x.recrache.dd }) : '' })]
  const fin = x.sauvegarde ? t(l, 'monstre.attaque.prise.finSauvegarde', { carac: nomCarac(x.sauvegarde.carac, l), dd: x.sauvegarde.dd }) : x.finSoin ? t(l, 'monstre.attaque.prise.finSoin') : ''
  const epreuve = x.epreuve ? t(l, 'monstre.attaque.prise.epreuve', { carac: nomCarac(x.epreuve.carac, l), dd: x.epreuve.dd }) : ''
  return [t(l, 'monstre.attaque.prise.durable', { liste: listeDurables(x.durables ?? [], l), quand, fin }) + epreuve]
}

/** Les coups plus forts du SRD, dits au joueur : élan, monstre ou héros blessé, héros entravé, enchaînement, déchaînement. */
function conditionsTexte(a: AttaqueMonstre, pr: ProfilMonstre, l: Langue, m?: Monstre): string[] {
  const n = signeDe
  const r: string[] = []
  for (const s of a.si ?? []) {
    if (s.quand === 'elan') r.push(t(l, 'monstre.attaque.elan', { effets: effetsElan(s, l), pris: m?.elanPris ? t(l, 'monstre.attaque.elan.pris') : '' }))
    // Un monstre blessé en combat a déjà ses dégâts du moment dans `a.des` : la ligne le dit, pour ne pas laisser croire à une double baisse.
    else if (s.quand === 'blesse') r.push(t(l, m && blesse(m) ? 'monstre.attaque.blesse.compte' : 'monstre.attaque.blesse', { n: n(s.des) }))
    else r.push(t(l, s.quand === 'cibleBlessee' ? 'monstre.attaque.cibleBlessee' : 'monstre.attaque.cibleEntravee', { n: n(s.des) }))
  }
  r.push(...priseTexte(a, l))
  const e = a.surTouche
  if (e?.etat === 'affaibli' && e.valeur) r.push(t(l, 'monstre.attaque.affaibli', { n: Math.floor(e.valeur) }))
  if (e?.repete && a.sauvegarde) r.push(t(l, 'monstre.attaque.repete', { carac: nomCarac(a.sauvegarde.carac, l), dd: a.sauvegarde.dd }))
  if (a.lycanthropie) r.push(t(l, 'monstre.attaque.lycanthropie', { carac: nomCarac(a.lycanthropie.carac, l), dd: a.lycanthropie.dd }))
  if (a.rongeArmure) r.push(t(l, 'monstre.attaque.rongeArmure'))
  if (a.antennes && a.sauvegarde) r.push(t(l, 'monstre.attaque.antennes', { carac: nomCarac(a.sauvegarde.carac, l), dd: a.sauvegarde.dd }))
  if (a.possession && a.sauvegarde) r.push(t(l, 'monstre.attaque.possession', { carac: nomCarac(a.sauvegarde.carac, l), dd: a.sauvegarde.dd }))
  if (a.tenu) r.push(t(l, 'monstre.attaque.tenu'))
  if (a.siEntrave) r.push(t(l, 'monstre.attaque.siEntrave'))
  if (a.drain) r.push(t(l, a.drain.rend ? 'monstre.attaque.drain.rend' : 'monstre.attaque.drain'))
  if (a.sansSoin) r.push(t(l, a.surTouche ? 'monstre.attaque.sansSoin' : 'monstre.attaque.sansSoin.combat'))
  if (a.siFaible) r.push(t(l, a.siFaible.effet === 'chute' ? 'monstre.attaque.siFaible.chute' : 'monstre.attaque.siFaible.entrave', { pv: a.siFaible.pv }))
  if (a.puis?.length) r.push(t(l, 'monstre.attaque.puis', { liste: a.puis.map((i) => nomAttaque(pr.attaques[i], pr, l)).join(t(l, 'monstre.attaque.ou')) }) + (a.suiteFois && a.suiteFois > 1 ? ` (${t(l, 'monstre.attaque.suiteFois')})` : ''))
  if (a.ensuite) r.push(t(l, 'monstre.attaque.ensuite'))
  if (a.dechainement) r.push(t(l, 'monstre.attaque.dechainement'))
  return r
}

/** Ce qu'il faut savoir d'un monstre avant de choisir ses cartes, dans la langue. */
export function particularites(pr: ProfilMonstre, reste = pr.legendaire?.volontes ?? 0, l: Langue = 'fr'): string[] {
  const { immunites, resistances = [], vulnerabilites, regeneration, resistanceMagie, legendaire, parade, bouclier, epines, explosion, fureur, trait } = pr
  const types = (cle: Cle, liste: TypeDegats[]) => (liste.length ? [t(l, cle, { liste: liste.map((x) => nomDegats(x, l)).join(', ') })] : [])
  return [
    ...(legendaire?.coups ? [t(l, 'monstre.part.coups', { n: legendaire.coups })] : []),
    ...(legendaire?.coups && legendaire.actions?.length ? [t(l, 'monstre.part.actions', { liste: legendaire.actions.map((x) => (l === 'fr' ? x.nom : x.srd)).join(', ') })] : []),
    ...(legendaire?.volontes ? [reste ? nb(l, reste, 'monstre.part.volontes') : t(l, 'bulle.legendaire.epuisee')] : []),
    ...(regeneration ? [t(l, 'monstre.part.regeneration', { n: regeneration })] : []),
    ...(trait === 'meute' ? [t(l, 'monstre.part.meute')] : []),
    ...(trait === 'robuste' ? [t(l, 'monstre.part.robuste')] : []),
    ...(fureur ? [t(l, fureur === 'soi' ? 'monstre.part.fureur.soi' : 'monstre.part.fureur.cible')] : []),
    ...(pr.berserk ? [t(l, 'monstre.part.berserk')] : []),
    ...(parade ? [t(l, bouclier ? 'monstre.part.parade.bouclier' : 'monstre.part.parade.melee', { n: parade })] : []),
    ...(pr.reactif ? [t(l, 'monstre.part.reactif')] : []),
    ...(pr.riposte ? [t(l, 'monstre.part.riposte', { nom: nomAttaque({ nom: pr.riposte.nom }, pr, l), bonus: signe(pr.riposte.bonus), degats: Math.floor(pr.riposte.des + pr.riposte.plus) })] : []),
    ...(epines ? [t(l, 'monstre.part.epines', { n: Math.floor(epines.des), type: nomDegats(epines.degats, l) })] : []),
    ...(pr.puanteur ? [t(l, pr.puanteur.unique ? 'monstre.part.puanteur.unique' : 'monstre.part.puanteur', { carac: nomCarac(pr.puanteur.carac, l), dd: pr.puanteur.dd })] : []),
    ...(pr.auras ?? []).map((a) => t(l, a.genre === 'peur' ? 'monstre.part.aura.peur' : 'monstre.part.aura.babil', {
      nom: nomAttaque(a, pr, l), carac: nomCarac(a.carac, l), dd: a.dd,
      portee: a.vue ? t(l, 'monstre.part.aura.portee.vue') : '',
      reaction: a.reaction ? t(l, 'monstre.part.aura.reaction') : '', unique: a.unique ? t(l, 'monstre.part.aura.unique') : '',
    })),
    ...(pr.autorite ? [t(l, 'monstre.part.autorite')] : []),
    ...(pr.rongeArmes ? [t(l, 'monstre.part.rongeArmes')] : []),
    ...(pr.tetes ? [t(l, 'monstre.part.tetes', { n: pr.tetes }), t(l, 'monstre.part.tetesReactives')] : []),
    ...(pr.antennesReflexes ? [t(l, 'monstre.part.antennesReflexes')] : []),
    ...(pr.corrosionMentale ? [t(l, 'monstre.part.corrosionMentale', { n: Math.floor(pr.corrosionMentale) })] : []),
    ...(pr.redirige ? [t(l, 'monstre.part.redirige')] : []),
    ...(pr.detourne ? [t(l, 'monstre.part.detourne', { n: Math.floor(pr.detourne.reduit), dd: pr.detourne.dd, force: Math.floor(pr.detourne.force), recharge: `${7 - Math.round(pr.detourne.recharge * 6)}-6` })] : []),
    ...(pr.carapace ? [t(l, 'monstre.part.carapace')] : []),
    ...(pr.tourbillon ? [t(l, 'monstre.part.tourbillon', { n: pr.tourbillon.ca })] : []),
    ...(pr.poursuite ? [t(l, 'monstre.part.poursuite')] : []),
    ...(pr.ingeniosite ? [t(l, 'monstre.part.ingeniosite', { n: pr.ingeniosite.bonus, fois: pr.ingeniosite.fois })] : []),
    ...(legendaire?.actions ?? []).filter((x) => x.bouclier).map((x) => t(l, 'monstre.part.bouclier', { nom: l === 'fr' ? x.nom : x.srd, pv: x.bouclier!.pv, ca: x.bouclier!.ca })),
    ...(explosion ? [t(l, 'monstre.part.explosion', { n: Math.floor(explosion.des), dd: explosion.sauvegarde!.dd })] : []),
    ...(pr.phases ?? []).map((f, i) => t(l, f.invoque ? 'monstre.part.phase.invoque' : 'monstre.part.phase', { n: i + 2, nom: nomPhase(f, l), pct: Math.round(f.sous * 100), ...(f.invoque && { nombre: f.invoque.nombre, monstre: nomMonstre(PROFILS[f.invoque.profil], l) }) })),
    ...(resistanceMagie ? [t(l, 'monstre.part.magie')] : []),
    ...(pr.cache ? [t(l, pr.cache.tenebres ? 'monstre.part.cache.tenebres' : 'monstre.part.cache', { bonus: signe(pr.cache.bonus), dd: pr.cache.dd })] : []),
    ...(pr.esquive ? [t(l, 'monstre.part.esquive')] : []),
    ...(pr.contresort ? [t(l, 'monstre.part.contresort', { dd: pr.contresort.dd, fois: pr.contresort.fois ? t(l, 'monstre.part.contresort.fois', { n: pr.contresort.fois }) : '' })] : []),
    ...(pr.membre ? [t(l, 'monstre.part.membre', { seuil: pr.membre.seuil, fois: pr.membre.fois, monstre: nomMonstre(PROFILS[pr.membre.profil], l) })] : []),
    ...(pr.leve ? [t(l, 'monstre.part.leve', { max: pr.leve.max, monstre: nomMonstre(PROFILS[pr.leve.profil], l) })] : []),
    ...(pr.arbres ? [t(l, 'monstre.part.arbres', { n: pr.arbres.nombre })] : []),
    ...(pr.consomme ? [t(l, 'monstre.part.consomme', { dd: pr.consomme.dd, des: pr.consomme.des, faces: pr.consomme.faces })] : []),
    ...(pr.disparition ? [t(l, 'monstre.part.disparition')] : []),
    ...(pr.flou ? [t(l, 'monstre.part.flou')] : []),
    ...(pr.aversionFeu ? [t(l, 'monstre.part.aversion')] : []),
    ...(pr.cri ? [t(l, 'monstre.part.cri', { des: pr.cri.des, plus: pr.cri.plus, recharge: `${7 - Math.round(pr.cri.recharge * 6)}-6` })] : []),
    ...(pr.protection ? [t(l, 'monstre.part.protection')] : []),
    ...(pr.colle ? [t(l, 'monstre.part.colle', { dd: pr.colle.dd })] : []),
    ...(pr.divise ? [t(l, 'monstre.part.divise', { seuil: pr.divise.seuil, fois: pr.divise.fois, coups: pr.divise.types.map((x) => (x === 'foudre' ? nomDegats(x, l) : t(l, `coup.${x}` as Cle))).join(t(l, 'monstre.attaque.ou')) })] : []),
    ...(['immunise', 'resiste', 'vulnerable'] as const).flatMap((k) => {
      const liste = pr.coups?.[k === 'immunise' ? 'immunites' : k === 'resiste' ? 'resistances' : 'vulnerabilites'] ?? []
      return liste.length ? [t(l, `monstre.part.coups.${k}` as Cle, { liste: liste.map((x) => t(l, `coup.${x}` as Cle)).join(', ') })] : []
    }),
    ...types('monstre.part.absorbe', pr.absorbe ?? []),
    ...types('monstre.part.immunise', immunites), ...types('monstre.part.resiste', resistances), ...types('monstre.part.vulnerable', vulnerabilites),
  ]
}

/** Le bouton « Garder cette rencontre » de l'écran de fin ; grisé, avec sa raison liée, quand le camp est plein. */
function garder(v: VueCombat, langue: Langue): string {
  if (v.gardee !== undefined || !v.garder) return ''
  const plein = v.garder === 'plein'
  return `<button class="secondaire" data-a="rencontre-garder" data-cle="rencontre-garder"${plein ? ' disabled aria-describedby="fin-plein"' : ''}>${t(langue, 'rencontreMaison.garder.fin')}</button>${plein ? `<p class="aide-groupe" id="fin-plein">${t(langue, 'rencontreMaison.complet', { max: BORNES_RENCONTRES.total })}</p>` : ''}`
}

/** Écran de fin du combat (victoire ou défaite), dans la langue de la vue ; le nom d'un héros n'est jamais traduit. */
export function vueFin(v: VueCombat): string {
  const p = v.partie
  const langue = v.langue ?? 'fr'
  const l = attrLang(langue)
  const gagne = p.phase === 'victoire'
  const morts = p.heros.filter((h) => h.mort).map((h) => nomCombattant(h, langue))
  const resume = gagne ? nb(langue, p.manche, 'combat.fin.duree') : t(langue, 'combat.fin.perdu')
  // Le combat d'un tutoriel ne touche à aucune fiche : rien n'est reporté.
  const reportes = v.tutoriel ? '' : ` ${t(langue, v.campagne ? 'campagne.combat.reportes' : 'combat.fin.reportes')}`
  return `<div class="scene fin"${l}><h2>${t(langue, gagne ? 'combat.fin.victoire' : 'combat.fin.defaite')}</h2><p>${resume}${reportes}${morts.length ? ` ${t(langue, 'combat.fin.morts', { noms: esc(morts.join(', ')) })}` : ''}</p>
      ${v.tutoriel
    ? `<button class="principal" data-a="${gagne ? 'tuto-fin' : 'tuto-lancer'}" data-cle="quitter-fin">${t(langue, gagne ? 'tutoriel.fin.continuer' : 'tutoriel.fin.recommencer')}</button></div>`
    : v.campagne
    ? `<button class="principal" data-a="campagne-suite" data-cle="quitter-fin">${t(langue, 'campagne.combat.suite')}</button></div>`
    : `<button class="principal" data-a="quitter" data-cle="quitter-fin">${t(langue, 'combat.fin.retour')}</button>${garder(v, langue)}<button class="secondaire" data-a="rejouer" data-cle="rejouer">${t(langue, 'combat.fin.rejouer')}</button>${v.garder || v.gardee !== undefined ? `<p class="aide-groupe" id="fin-gardee" role="status">${v.gardee !== undefined ? esc(t(langue, 'rencontreMaison.gardee', { nom: v.gardee })) : ''}</p>` : ''}</div>`}`
}

/** Fenêtre « Réagir ? », dans la langue de la vue ; les noms de cartes, de monstres et d'attaques restent en français. */
export function vueReaction(v: VueCombat): string {
  const p = v.partie
  const langue = v.langue ?? 'fr'
  const l = attrLang(langue)
  const x = p.attente!
  const m = p.monstres.find((y) => y.id === x.coup.monstre)!
  const h = p.heros.find((y) => y.id === x.cible)!
  const vues = new Set<string>()
  const options = x.options.filter((o) => {
    const k = o.heros + p.heros.find((y) => y.id === o.heros)!.main.find((c) => c.uid === o.uid)!.carte
    return !vues.has(k) && vues.add(k)
  })
  const a = attaqueDuCoup(m, x.coup)
  const monstre = esc(nomCombattant(m, langue))
  let annonce = ''
  if (x.sort) {
    const attaque = `<strong>${balisesFr(protege(profilDe(m), nomAttaque(a, profilDe(m), langue)), langue)}</strong>`
    if (a.type === 'soutien') annonce = t(langue, 'combat.reagir.sort.soutien', { monstre, attaque })
    else {
      const cible = a.type === 'souffle' && !a.seul ? t(langue, h.rang === 'avant' ? 'combat.reagir.rang.avant' : 'combat.reagir.rang.arriere') : esc(nomCombattant(h, langue))
      annonce = a.des + a.plus > 0
        ? t(langue, 'combat.reagir.sort.cible.degats', { monstre, attaque, cible, degats: t(langue, 'combat.reagir.degats', { n: texteAttaque(a) }) })
        : t(langue, 'combat.reagir.sort.cible', { monstre, attaque, cible })
    }
  } else {
    const cle = x.resultat === 'effleure' ? 'combat.reagir.effleure' : x.resultat === 'critique' ? 'combat.reagir.critique' : 'combat.reagir.touche'
    annonce = t(langue, cle, { monstre, heros: esc(nomCombattant(h, langue)), degats: t(langue, 'combat.reagir.degats', { n: x.degats }), pv: h.pv })
  }
  return `<div class="scene reagir"><h2${l}>${t(langue, 'combat.reagir.titre')}</h2><p${l}>${annonce}</p>
      ${options.map((o, i) => {
        const qui = p.heros.find((y) => y.id === o.heros)!
        const c = CARTES[qui.main.find((y) => y.uid === o.uid)!.carte]
        return `<button class="option ${qui.classe}" data-a="reagir" data-id="${o.heros}" data-uid="${o.uid}" data-cle="reagir-${o.uid}" data-bulle="carte|${o.heros}|${o.uid}"${reperes(i + 1).aria}>${reperes(i + 1).numero}${icone(c.icone)}<span><strong${l}>${balisesFr(esc(nomCarteMarque(c, langue)), langue)}</strong> (${esc(nomCombattant(qui, langue))})<small${l}>${balisesFr(esc(texteCarteMarque(c, langue)), langue)}${c.emplacement ? ` <span${l}>${t(langue, 'combat.reagir.emplacement', { n: emplacementUtilise(qui, c)! + 1 })}</span>` : ''}</small></span></button>`
      }).join('')}
      <button class="secondaire" data-a="laisser" data-cle="laisser"${aks('laisser')}${l}>${t(langue, x.sort ? 'combat.reagir.laisser' : 'combat.reagir.encaisser')}</button>
      ${[...new Set(x.options.map((o) => o.heros))].filter((id) => !v.auto.includes(id)).map((id) => `<button class="lien" data-bulle="aide|auto" data-a="auto" data-id="${id}" data-cle="auto-${id}"${l}>${t(langue, 'combat.reagir.auto', { nom: esc(nomCombattant(p.heros.find((y) => y.id === id)!, langue)) })}</button>`).join('')}</div>`
}

function scene(v: VueCombat): string {
  const p = v.partie
  const langue = v.langue ?? 'fr'
  const l = attrLang(langue)
  if (v.scene) {
    const e = v.scene
    const d = e.destin
    const calcul = d ? t(langue, 'combat.scene.calcul', { carte: d.gardee, signe: d.bonus < 0 ? '−' : '+', bonus: Math.abs(d.bonus), total: d.total, contre: d.contre }) : ''
    return `<div class="scene" data-res="${e.resultat ?? ''}">
      ${d ? `<div class="tirage">${d.tirees.map((x, i) => `<span class="carte-destin" data-perdue="${d.tirees.length > 1 && i !== d.tirees.indexOf(d.gardee)}">${x}</span>`).join('')}</div>
        <p class="verdict"${l}>${e.resultat ? t(langue, `combat.scene.verdict.${e.resultat}`) : ''}</p><p class="calcul"${l}>${calcul}</p>` : ''}
      <p${e.cle ? l : ''}>${balisesFr(esc(texteEvenement(e, p, langue)), langue)}</p><button class="secondaire" data-a="passer" data-cle="passer"${aks('passer')}${l}>${t(langue, 'combat.scene.passer')}</button></div>`
  }
  if (p.phase === 'reaction') return vueReaction(v)
  if (p.phase === 'victoire' || p.phase === 'defaite') return vueFin(v)
  const m = v.examine && p.monstres.find((x) => x.id === v.examine)
  if (m) {
    const pr = profilDe(m)
    return `<div class="scene examen"><h2${l}>${imageDe('monstre', m.profil)}${esc(nomCombattant(m, langue))}</h2><p${l}>${protege(pr, descriptionDe(pr, langue))}</p><ul>${attaquesDe(m).map((a) => `<li${l}>${balisesFr(protege(pr, detailAttaque(a, pr, langue, m)), langue)}</li>`).join('')}${particularites(pr, m.volontes, langue).map((x) => `<li${l}>${x}</li>`).join('')}</ul>${pr.maison ? '' : lireSrd(pr.srd, t(langue, 'monstre.srd'), l)}${boutonImage('monstre', pr.id, nomMonstre(pr, langue), langue)}<button class="secondaire fermer-examen" data-a="figure" data-id="${m.id}" data-cle="fermer-examen"${l}>${t(langue, 'regles.fermer')}</button></div>`
  }
  const carte = carteChoisie(v)
  const invite = carte ? (carte.cible === 'ennemi' ? 'ennemi' : carte.cible === 'allie' ? 'allie' : 'confirmer') : p.attenteMeneur?.length ? 'meneur' : 'depart'
  const message = texteRefus(v.message, p, langue)
  const texte = message ? balisesFr(esc(message), langue) : t(langue, `combat.scene.invite.${invite}`)
  return `<div class="scene repos"><span class="carte-destin dos" aria-hidden="true">?</span><p class="manche"${l}>${t(langue, 'combat.scene.manche', { n: p.manche })}</p><p role="status"${l}>${texte}</p>${carte?.srd ? lireSrd(carte.srd, t(langue, 'carte.srd'), attrLang(langue)) : ''}</div>`
}

const lireSrd = (nom: string, texte: string, lang = '') => `<button class="lien" data-a="srd-nom" data-nom="${esc(nom)}" data-cle="srd-nom"${lang}>${texte}</button>`

function carteHtml(v: VueCombat, h: Heros, uid: string, c: Carte, langue: Langue, rang: number): string {
  const p = v.partie
  const l = attrLang(langue)
  const motif = motifRefusCarte(p, h, c)
  const refus = motif && texteMessage(motif, p, langue)
  const choisie = v.choisie === uid
  const selection = carteChoisie(v)
  const sacrifiee = v.effort.includes(uid)
  const offre = uid !== BASE && !choisie && selection && accepteEffort(selection)
  const cout = !c.emplacement ? '' : c.maintien && h.concentration === c.id ? t(langue, 'carte.cout.encours') : t(langue, 'carte.cout.sort', { n: c.emplacement })
  // Le nom et le texte de la carte suivent la langue ; leurs suffixes sont chacun dans leur `<span lang="en">`.
  // « Blindness/Deafness » est trop long pour une carte étroite : l'anglais peut passer à la ligne après la barre.
  const nom = esc(nomCarteMarque(c, langue))
  const nomCoupable = balisesFr(langue === 'en' ? nom.replaceAll('/', '/<wbr>') : nom, langue)
  const suffixe = (cle: Cle) => (langue === 'fr' ? ` ${t(langue, cle)}` : ` <span${l}>${t(langue, cle)}</span>`)
  const { numero, aria } = reperes(rang)
  return `<li class="carte ${h.classe}" data-choisie="${choisie}" data-effort="${sacrifiee}" data-bloquee="${!!refus}">${numero}
    <button class="face" data-a="carte" data-uid="${uid}" data-cle="carte-${uid}" data-bulle="carte|${h.id}|${uid}" aria-pressed="${choisie}"${aria} ${refus ? `data-refus="${esc(refus)}"` : ''}>
      <span class="ruban"><span${l}>${typeCarte(typeDe(h, c), langue)}</span><span${l}>${cout}</span>${comboDe(c) ? `<span class="repere-combo"${l}>${t(langue, 'carte.combo')}</span>` : ''}</span>
      <span class="vignette"${longueurCarte(c, langue) > SEUIL_COURT[langue] ? ' data-court' : ''}>${icone(c.icone)}</span>
      <strong${l}>${nomCoupable}</strong>
      <span class="texte"${l}>${balisesFr(esc(texteCarteMarque(c, langue)), langue)}${c.concentration ? suffixe('carte.concentration') : ''}${c.unique ? suffixe('carte.unique') : ''}</span>
    </button>
    ${choisie && c.cible !== 'ennemi' && c.cible !== 'allie' ? `<button class="pose principal" data-a="jouer" data-cle="jouer"${l}>${t(langue, 'combat.pupitre.jouer')}</button>` : ''}
    ${offre ? `<button class="pose" data-a="effort" data-uid="${uid}" data-cle="effort-${uid}" data-bulle="aide|effort|${uid}" aria-pressed="${sacrifiee}" ${sacrifiee || v.effort.length < EFFORT_MAX ? '' : 'disabled'}${l}>${t(langue, sacrifiee ? 'combat.pupitre.sacrifiee' : 'combat.pupitre.sacrifier', { n: EFFORT })}</button>` : ''}
  </li>`
}

const ICONES_JETON: Record<string, string> = { action: 'pointy-sword', bonus: 'sprint', mouvement: 'run', reaction: 'round-shield' }

const jeton = (nom: string, reste: boolean, aide: string, langue: Langue) => `<li tabindex="${aide === 'action' ? 0 : -1}" data-bulle="aide|${aide}" data-reste="${reste}"${attrLang(langue)}>${icone(ICONES_JETON[aide])}<span class="nom">${nom}</span><span class="sr"> ${t(langue, reste ? 'combat.pupitre.jeton.libre' : 'combat.pupitre.jeton.utilise')}</span></li>`

/** Choix de l'emplacement à dépenser, quand le sort choisi peut être lancé à plusieurs niveaux. */
function choixNiveau(v: VueCombat, h: Heros, carte: Carte | null, langue: Langue): string {
  const niveaux = carte && !refusCarte(v.partie, h, carte) ? niveauxPossibles(h, carte) : []
  if (niveaux.length < 2) return ''
  const pris = v.emplacement ?? emplacementUtilise(h, carte!)! + 1
  const l = attrLang(langue)
  return `<div class="niveaux" role="group" aria-label="${t(langue, 'combat.pupitre.niveaux.titre')}"${l}><span>${t(langue, 'combat.pupitre.niveaux.lancer')}</span>${niveaux.map((n) => `<button data-a="niveau-sort" data-niveau="${n}" data-cle="niveau-${n}" aria-pressed="${n === pris}" aria-label="${n ? nb(langue, h.emplacements[n - 1], 'combat.pupitre.niveaux', { niveau: n }) : t(langue, 'combat.pupitre.niveaux.sans')}"${l}>${n ? `${n}<small>×${h.emplacements[n - 1]}</small>` : t(langue, 'combat.pupitre.niveaux.gratuit')}</button>`).join('')}</div>`
}

const sortsRestants = (e: number[], langue: Langue) => {
  const haut = e.findLastIndex((n) => n > 0)
  return haut < 0 ? t(langue, 'combat.pupitre.sorts.aucun') : t(langue, 'combat.pupitre.sorts.liste', { liste: e.slice(0, haut + 1).map((n, i) => t(langue, 'combat.pupitre.sorts.niv', { niveau: i + 1, k: n })).join(', ') })
}

/** Le bas de l'écran de combat : héros, jetons, boutons, statut et main. Le nom et le texte des cartes, et les messages du moteur, suivent la langue. */
export function vuePupitre(v: VueCombat): string {
  const p = v.partie
  const langue = v.langue ?? 'fr'
  const l = attrLang(langue)
  const h = p.heros.find((x) => x.id === v.actif)!
  const i = INFOS[h.classe]
  const selection = carteChoisie(v)
  // Sur petit écran le texte des cartes est masqué : on affiche celui de la carte choisie.
  const message = texteRefus(v.message, p, langue)
  const detail = message || (selection ? texteCarte(selection, langue) : '')
  const risque = h.rang === 'avant' && menace(p)
  return `<section class="pupitre ${h.classe}" aria-label="${t(langue, 'combat.pupitre.main', { nom: esc(nomCombattant(h, langue)) })}">
    <div class="commandes"><div class="heros-onglets" role="group" aria-label="${t(langue, 'combat.pupitre.heros')}"${l}>${p.heros.map((x) => `<button class="${x.classe}" data-a="actif" data-id="${x.id}" data-cle="onglet-${x.id}" data-bulle="onglet|${x.id}" aria-pressed="${x.id === h.id}">${esc(nomCombattant(x, langue))}<small>${t(langue, !debout(x) ? 'combat.pupitre.etat.hors' : tourFini(v, x.id) ? 'combat.pupitre.etat.fini' : x.action ? 'combat.pupitre.etat.action' : x.bonus ? 'combat.pupitre.etat.bonus' : 'combat.pupitre.etat.joue')}</small></button>`).join('')}</div>
      <ul class="jetons" data-cle="jetons">${jeton(t(langue, 'combat.pupitre.jeton.action'), h.action, 'action', langue)}${jeton(t(langue, 'combat.pupitre.jeton.bonus'), h.bonus, 'bonus', langue)}${jeton(t(langue, 'combat.pupitre.jeton.deplacement'), h.mouvement, 'mouvement', langue)}${jeton(t(langue, 'combat.pupitre.jeton.reaction'), h.reaction, 'reaction', langue)}</ul>
      <div class="boutons"><button class="secondaire" data-a="esquive" data-cle="esquive" data-bulle="aide|esquive" aria-disabled="${!h.action}"${aks('esquive')}${l}>${icone('dodging')}${t(langue, 'combat.pupitre.esquiver')}</button>
      <button class="secondaire" data-a="rang" data-cle="rang" data-bulle="aide|rang" aria-disabled="${!h.mouvement}"${aks('rang')}${l}>${icone('run')}${t(langue, h.rang === 'avant' ? 'combat.pupitre.reculer' : 'combat.pupitre.avancer')}${risque && h.mouvement ? `<small>${t(langue, 'combat.pupitre.expose')}</small>` : ''}</button>
      ${(['avant', 'arriere'] as const).map((r) => `<button class="secondaire" data-a="fouiller" data-id="${r}" data-cle="fouiller-${r}" data-bulle="aide|fouiller-${r}" aria-disabled="${!h.action}"${aks('fouiller')}${l}>${icone('torch')}${t(langue, r === 'avant' ? 'combat.pupitre.fouiller.avant' : 'combat.pupitre.fouiller.arriere')}</button>`).join('')}</div>
      <button class="secondaire fin" data-a="fin" data-cle="fin" data-bulle="aide|fin"${aks('fin')}${l}>${t(langue, 'combat.fin.finir')}</button>
      <button class="${h.action && debout(h) ? 'secondaire' : 'principal'} tour" data-a="tour" data-cle="tour" data-bulle="aide|tour"${aks('tour')}${l}>${t(langue, 'combat.pupitre.tour')}<span class="sr"> (${esc(nomCombattant(h, langue))})</span></button></div>
    <div class="etat-heros">${[...h.main, ...h.pioche, ...h.defausse].some((c) => CARTES[c.carte].reaction) ? `<button class="secondaire bascule" data-a="auto" data-id="${h.id}" data-cle="auto" data-bulle="aide|auto" aria-pressed="${v.auto.includes(h.id)}"${l}>${t(langue, v.auto.includes(h.id) ? 'combat.pupitre.auto.oui' : 'combat.pupitre.auto.non')}</button>` : ''}${choixNiveau(v, h, selection, langue) || `<p${l}>${t(langue, 'combat.pupitre.statut', { attaque: signe(bonusAttaque(h) + (h.etats.beni ? 2 : 0)), dd: ddSorts(h) })}${i.progression ? `. ${sortsRestants(h.emplacements, langue)}` : ''}${h.concentration ? `. ${t(langue, 'combat.pupitre.concentre', { carte: balisesFr(esc(nomCarteMarque(CARTES[h.concentration], langue)), langue) })}` : ''}. ${t(langue, 'combat.pupitre.pioche', { pioche: h.pioche.length, defausse: h.defausse.length })}</p>`}</div>
    ${detail ? `<p class="detail"${message || !selection ? l : texteTraduit(selection, langue) ? l : langue === 'en' ? ' lang="fr"' : ''}>${balisesFr(esc(detail), langue)}</p>` : ''}
    <ul class="main">${debout(h) ? carteHtml(v, h, BASE, baseDe(h), langue, 1) + h.main.map((c, i) => carteHtml(v, h, c.uid, CARTES[c.carte], langue, i + 2)).join('') : `<li class="vide"${l}>${t(langue, 'combat.pupitre.terre', { nom: esc(nomCombattant(h, langue)) })}</li>`}</ul>
  </section>`
}

/** Bandeau du meneur : le monstre dont c'est le tour de choisir, ses attaques, puis les cibles de celle qu'il a prise. Vide s'il n'y a rien à choisir. */
export function vueMeneur(v: VueCombat): string {
  const p = v.partie
  const m = v.scene || p.phase !== 'heros' ? undefined : p.monstres.find((x) => x.id === p.attenteMeneur?.[0])
  if (!m) return ''
  const langue = v.langue ?? 'fr'
  const l = attrLang(langue)
  const pr = profilDe(m)
  const choix = choixDuMeneur(p, m)
  const attaques = attaquesDe(m)
  const prise = choix.find((o) => o.attaque === v.meneur)
  const libelleMode = (mode: number) => (mode ? t(langue, mode > 0 ? 'meneur.avantage' : 'meneur.desavantage') : '')
  const lignes = choix.map(({ attaque, cibles }, rang) => {
    const a = attaques[attaque]
    const modes = cibles.map((c) => modeContre(p, m, attaque, c))
    // Un avantage n'est « connu » que s'il vaut pour toutes les cibles possibles.
    const mode = modes.length && modes.every((x) => x === modes[0]) ? modes[0] : 0
    const degats = a.type === 'soutien' ? t(langue, 'meneur.soutien') : a.des + a.plus > 0 ? t(langue, 'meneur.degats', { n: texteAttaque(a) }) : t(langue, 'meneur.sansDegats')
    const nom = balisesFr(protege(pr, nomAttaque(a, pr, langue)), langue)
    // Le meneur voit venir l'élan et le pouvoir qui suit, comme le joueur.
    const elan = aElan(m, a) ? a.si!.find((s) => s.quand === 'elan')! : undefined
    const apres = suiteDe(p, m, a)
    const plus = `${a.prise ? t(langue, `combat.figure.prise.${a.prise.genre === 'etreinte' ? 'etreinte' : a.prise.genre === 'avalement' ? 'avalement' : 'durable'}`) : ''}${elan ? t(langue, 'combat.figure.elan', { effets: effetsElan(elan, langue) }) : ''}${apres !== undefined ? t(langue, 'combat.figure.puis', { pouvoir: balisesFr(protege(pr, nomAttaque(attaques[apres], pr, langue)), langue) }) : ''}`
    return `<li><button class="option" data-a="meneur-attaque" data-id="${attaque}" data-cle="meneur-attaque-${attaque}" aria-pressed="${attaque === v.meneur}"${reperes(rang + 1).aria}>${reperes(rang + 1).numero}${icone(a.icone)}<span${l}><strong>${nom}</strong> : ${degats}${plus}${mode ? `<small>${libelleMode(mode)}</small>` : ''}</span></button></li>`
  })
  const cibles = prise?.cibles.length
    ? `<div class="meneur-cibles" role="group" aria-label="${esc(t(langue, 'meneur.cibles', { attaque: nomAttaque(attaques[prise.attaque], pr, langue) }))}"${l}>${prise.cibles.map((id, rang) => {
        const h = p.heros.find((x) => x.id === id)!
        const mode = libelleMode(modeContre(p, m, prise.attaque, id))
        return `<button class="secondaire" data-a="meneur-cible" data-id="${id}" data-cle="meneur-cible-${id}"${reperes(rang + 1).aria}>${reperes(rang + 1).numero}${nomHtml(h, langue)}${mode ? ` <small>${mode}</small>` : ''}</button>`
      }).join('')}</div>`
    : ''
  const n = p.attenteMeneur!.length
  return `<section class="meneur" role="group" aria-labelledby="titre-meneur" data-bulle="aide|meneur"${l}>
    <h2 id="titre-meneur" tabindex="-1">${imageDe('monstre', m.profil)}${t(langue, 'meneur.titre', { nom: nomHtml(m, langue) })}</h2>
    <p class="meneur-etat">${t(langue, 'meneur.rang', { n })} · ${t(langue, 'meneur.pv', { pv: m.pv, max: m.pvMax })}</p>
    <ul class="meneur-attaques" aria-label="${t(langue, 'meneur.attaques')}">${lignes.join('')}</ul>
    ${cibles}
    <div class="meneur-actions"><button class="secondaire" data-a="meneur-auto" data-cle="meneur-auto"${aks('meneur-auto')}>${t(langue, 'meneur.auto')}</button><button class="secondaire" data-a="meneur-tous" data-cle="meneur-tous">${t(langue, 'meneur.tous')}</button></div>
  </section>`
}

export function vueCombat(v: VueCombat): string {
  const p = v.partie
  const carte = v.scene || p.phase !== 'heros' ? null : carteChoisie(v)
  const h = p.heros.find((x) => x.id === v.actif)!
  const cibles = carte && !refusCarte(p, h, carte) ? ciblesPossibles(p, h, carte) : []
  // Le camp où l'on choisit une cible : ses autres cartes s'effacent un peu.
  const vise = !cibles.length ? '' : carte!.cible === 'allie' ? 'heros' : 'monstres'
  // Les deux rangs des héros se partagent la largeur selon leur nombre.
  const part = (r: Rang) => `${p.heros.filter((x) => x.rang === r).length + 0.7}fr`
  const places = `--avant:${part('avant')};--arriere:${part('arriere')}`
  const joue = !v.scene && p.phase === 'heros' && !p.attenteMeneur?.length
  const langue = v.langue ?? 'fr'
  const l = attrLang(langue)
  return `<main class="combat" data-phase="${v.scene ? 'scene' : p.phase}"${v.animations === false ? ' data-animation="reduite"' : ''}${v.rapide ? ' data-rapide="true"' : ''}>
    <header class="barre-haut">${destin(t(langue, 'combat.destin.groupe'), p.destin.heros, 'heros', langue)}${destin(t(langue, 'combat.destin.monstres'), p.destin.monstres, 'monstres', langue)}
      <div class="outils"><button class="lien" data-a="vitesse" data-cle="vitesse" data-bulle="aide|vitesse" aria-pressed="${v.rapide}"${aks('vitesse')}${l}>${t(langue, v.rapide ? 'combat.vitesse.rapide' : 'combat.vitesse.normale')}</button><button class="lien" data-a="journal" data-cle="journal"${aks('journal')}${l}>${t(langue, 'combat.journal')}</button><button class="lien" data-a="regles" data-cle="regles"${aks('regles')}${l}>${t(langue, 'combat.regles')}</button><button class="lien" data-a="srd" data-cle="srd"${aks('srd')}${l}>${t(langue, 'combat.srd')}</button><button class="lien" data-a="raccourcis" data-cle="raccourcis"${aks('raccourcis')}${l}>${t(langue, 'combat.raccourcis')}</button><button class="lien" data-a="abandonner" data-cle="abandonner"${l}>${t(langue, v.campagne ? 'campagne.combat.abandonner' : 'combat.quitter')}</button></div></header>
    ${vueMeneur(v)}<div class="plateau" data-cle="plateau" data-vise="${vise}" style="${places}">
      ${rang(v, 'heros', 'arriere', cibles, carte)}${rang(v, 'heros', 'avant', cibles, carte)}
      ${scene(v)}
      ${rang(v, 'monstres', 'avant', cibles, carte)}${rang(v, 'monstres', 'arriere', cibles, carte)}
    </div>
    <div ${joue ? '' : 'inert'}>${vuePupitre(v)}</div>
  </main>`
}

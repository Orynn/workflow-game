// Infobulles : ce que montre le survol à la souris, ou le focus au clavier, d'un élément marqué `data-bulle`.
// La clé dit de quoi il s'agit ; le contenu n'est calculé qu'au moment de l'afficher.
import { baseDe, CARTES, sortsConseilles } from '../moteur/cartes'
import { attaquesDe, bonusAttaque, caActuelle, cibleReelle, ddSorts, debout, emplacementUtilise, EFFORT, EFFORT_MAX, mesures, motifRefus, motifRefusCarte, profilDe, typeDe, voileSur } from '../moteur/combat'
import { CARACS, INFOS } from '../moteur/fiches'
import { composer, PROFILS, type Difficulte } from '../moteur/monstres'
import { ARMES, ARMURES } from '../moteur/armes'
import { OBJETS } from '../moteur/objets'
import { BONUS_COUVERT, couvertDe, zoneDe, type Camp } from '../moteur/terrain'
import { DONS, donsDe, ESPECES, HISTORIQUES } from '../moteur/origines'
import type { Carte, Etat, EtatActif, Fiche, Heros, Message, Monstre, Partie, ProfilMonstre, Rang, TypeDegats } from '../moteur/types'
import { rencontreParId } from '../moteur/recits'
import { niveauxDuGroupe, rencontreTraduite } from './accueil'
import { BASE, DEGATS, degatsZone, detailAttaque, listeDurables, nomCouvert, nomVoile, particularites, rangBas, typeCarte, type VueCombat } from './combat'
import { esc, signe } from './html'
import { texteCarteMarque } from './textes-cartes'
import { texteMessage } from './textes-journal'
import { carteTraduite, DEGATS_EN, nomCarac, nomCarte, nomCarteMarque, nomClasse, nomEtatDe, nomCombattant, nomEspece, nomHeros, nomMonstre, nomSousClasse, nomSrd, nomTraduit, nomType } from './noms'
import type { Reglages } from './stockage'
import { attrLang, nb, t, type Cle, type Langue } from './textes'

/** « 3 dégâts (feu) » : la valeur arrondie et le type de dégâts, sauf pour l'arme. */
const pv = (l: Langue, v: number, e: EtatActif) => t(l, 'bulle.etat.degats', { n: Math.floor(v), type: e.degats && e.degats !== 'arme' ? ` (${l === 'fr' ? DEGATS[e.degats] : DEGATS_EN[e.degats]})` : '' })

/** Clé de l'effet d'un état, avec ses valeurs : l'état, ou sa variante (héros, valeur absente, type d'arme…). */
function effetEtat(c: Heros | Monstre, etat: Etat, e: EtatActif): [string, Record<string, number>] | [string] {
  const v = e.valeur ?? 0
  const heros = c.camp === 'heros'
  if (etat === 'effraye' && heros) return ['effraye.heros']
  if (etat === 'aTerre' && heros) return ['aTerre.heros']
  if ((etat === 'ralenti' || etat === 'affaibli') && heros) return [`${etat}.heros`, { n: v }]
  if (etat === 'maudit' && heros && (c as Heros).lycanthropie) return ['maudit.lycanthropie']
  if (etat === 'armureRongee') return [e.jusqua === null ? etat : 'armureRongee.bref', { n: Math.min(v, Math.max(0, c.ca - 10)) }]
  if (etat === 'peau' && e.degats === 'arme') return ['peau.arme']
  if (etat === 'amorce' && e.combo) return [`amorce.${e.combo}`]
  if ((etat === 'geant' || etat === 'enduit') && !v) return [`${etat}.vide`]
  if (etat === 'enduit' && e.epreuve) return ['enduit.epreuve', { n: v }]
  return [etat, { n: v }]
}

const majuscule = (s: string) => s[0].toUpperCase() + s.slice(1)

/** Un héros agrippé, avalé ou rongé : ce qui le tient, ce qu'il subit et comment s'en défaire. */
function expliquerPrise(etat: Etat, e: EtatActif, l: Langue): string {
  const durables = e.durables?.length ? t(l, 'bulle.etat.durables', { liste: listeDurables(e.durables, l), quand: t(l, e.quand === 'fin' ? 'bulle.etat.durables.fin' : 'bulle.etat.durables.debut'), un: e.unTour ? t(l, 'bulle.etat.durables.un') : '' }) : ''
  if (etat === 'etreint') return t(l, e.agrippe ? 'bulle.etat.agrippe' : 'bulle.etat.etreint', { libere: t(l, e.libere ? 'bulle.etat.libere.dd' : 'bulle.etat.libere.action', { dd: e.libere ?? 0 }) + (e.desavantage ? t(l, 'bulle.etat.libere.desavantage') : ''), suite: durables })
  if (etat === 'avale') return t(l, 'bulle.etat.avale', { suite: durables + (e.recrache ? t(l, 'bulle.etat.recrache', { seuil: e.recrache.seuil, dd: e.recrache.dd }) : '') })
  const fin = (e.sauvegarde ? t(l, 'bulle.etat.ronge.sauvegarde', { carac: nomCarac(e.sauvegarde.carac, l), dd: e.sauvegarde.dd }) : '') + (e.finSoin ? t(l, 'bulle.etat.ronge.soin') : '')
  return t(l, 'bulle.etat.ronge.durables', { liste: listeDurables(e.durables ?? [], l), quand: t(l, e.quand === 'fin' ? 'bulle.etat.durables.fin' : 'bulle.etat.durables.debut'), fin: fin || t(l, 'bulle.etat.ronge.jusque') })
}

/** Effet d'un état, puis ce qui y met fin, dans la langue (le nom du lanceur reste tel quel). */
export function expliquerEtat(p: Partie, c: Heros | Monstre, etat: Etat, l: Langue = 'fr'): string {
  const e = c.etats[etat]!
  if (etat === 'etreint' || etat === 'avale' || (etat === 'ronge' && e.durables)) {
    const reste = e.jusqua === null ? 0 : e.jusqua - p.manche + 1
    return [expliquerPrise(etat, e, l), ...(reste > 0 ? [reste === 1 ? t(l, 'bulle.etat.manche') : t(l, 'bulle.etat.reste', { n: reste })] : [])].join(' ')
  }
  const [id, valeurs = {}] = effetEtat(c, etat, e)
  const v = valeurs.n ?? 0
  const degats = pv(l, v, e)
  // `{n}` est arrondi comme avant, sauf pour « +{n} » des armes magique et sacrée et pour le nombre d'images du mirage, qui gardent la valeur.
  const n = ['armeMagique', 'sacree', 'mirage'].includes(id) ? v : Math.floor(v)
  const effet = id === 'mirage' ? nb(l, v, 'bulle.etat.mirage', { n }) : t(l, `bulle.etat.${id}` as Cle, { n, degats })
  const lanceur = e.source && p.heros.find((h) => h.id === e.source)
  const reste = e.jusqua === null ? 0 : e.jusqua - p.manche + 1
  return [
    effet,
    ...(e.fragile ? [t(l, c.camp === 'heros' ? 'bulle.etat.fin.heros' : 'bulle.etat.fin.monstre')] : []),
    ...(reste > 0 ? [reste === 1 ? t(l, 'bulle.etat.manche') : t(l, 'bulle.etat.reste', { n: reste })] : []),
    ...(e.sauvegarde && (c.camp === 'monstres' || etat === 'ralenti' || etat === 'affaibli') ? [t(l, 'bulle.etat.sauvegarde', { carac: nomCarac(e.sauvegarde.carac, l), dd: e.sauvegarde.dd })] : []),
    ...(etat === 'amorce' && e.relais ? [t(l, 'bulle.etat.amorce.relais', { nom: nomCombattant(p.heros.find((x) => x.id === e.relais) ?? c, l) })] : []),
    ...(lanceur ? [t(l, 'bulle.etat.concentration', { nom: nomCombattant(lanceur, l) })] : []),
  ].join(' ')
}

/** `lignes` : du texte ; un couple donne un intitulé et sa valeur. */
interface Bulle {
  titre: string
  /** Le titre est un nom français (celui d'une carte) : en anglais, il porte `lang="fr"` et non `lang="en"`. */
  titreFr?: boolean
  sous?: string
  /** Le sous-titre est un nom de combattant (français) : il ne porte pas `lang="en"`. */
  sousFr?: boolean
  alerte?: string | null
  lignes: (string | [string, string])[]
}

/** Bornes d'un morceau français (nom ou texte de carte) au milieu d'une ligne traduite : `html` en fait un `<span lang="fr">` en anglais, et les retire en français. */
const [DEBUT_FR, FIN_FR] = ['', '']

/** `langue` : posée sur chaque élément pour marquer un texte traduit (le combat garde `<html lang="fr">`) ; omise, rien n'est ajouté. */
const html = ({ titre, titreFr, sous, sousFr, alerte, lignes }: Bulle, langue: Langue = 'fr') => {
  const a = attrLang(langue)
  const marques = (x: string) => (langue === 'en' ? x.replaceAll(DEBUT_FR, '<span lang="fr">').replaceAll(FIN_FR, '</span>') : x.replaceAll(DEBUT_FR, '').replaceAll(FIN_FR, ''))
  return `<strong class="titre-bulle"${titreFr && langue === 'en' ? ' lang="fr"' : a}>${esc(titre)}</strong>${sous ? `<span class="sous"${sousFr ? '' : a}>${esc(sous)}</span>` : ''}${alerte ? `<span class="alerte-bulle"${a}>${esc(alerte)}</span>` : ''}${lignes.map((l) => `<span class="ligne"${a}>${typeof l === 'string' ? marques(esc(l)) : `<b>${esc(l[0])}</b> ${marques(esc(l[1]))}`}</span>`).join('')}`
}

/** Raison d'un refus du moteur, dans la langue de la bulle. */
const alerteDe = (m: Message | null, p: Partie, l: Langue) => (m ? texteMessage(m, p, l) : null)

const etatsDe = (p: Partie, c: Heros | Monstre, l: Langue = 'fr') => (Object.keys(c.etats) as Etat[]).map((e): [string, string] => [t(l, 'bulle.heros.etat', { nom: majuscule(nomEtatDe(c, e, l)) }), expliquerEtat(p, c, e, l)])

function bulleCarte(p: Partie, h: Heros, c: Carte, niveau: number | undefined, l: Langue): Bulle {
  const m = mesures(h, c, niveau, p)
  const element = (x: TypeDegats | undefined) => (x && x !== 'arme' ? ` (${l === 'fr' ? DEGATS[x] : DEGATS_EN[x]})` : '')
  const cout = emplacementUtilise(h, c, niveau)
  const portee = c.portee === 'melee' ? 'melee' : c.portee === 'souple' ? 'souple' : c.portee === 'distance' ? 'distance' : ''
  const ligne = (cle: Cle, valeur: string): [string, string] => [t(l, cle), valeur]
  return {
    titre: nomCarte(c, l), titreFr: !carteTraduite(c, l),
    sous: `${typeCarte(typeDe(h, c), l)}${portee ? `, ${t(l, `bulle.carte.sous.${portee}` as Cle)}` : ''}${c.srd ? `, ${c.emplacement ? t(l, 'bulle.carte.sous.niveau', { n: c.emplacement }) : t(l, 'bulle.carte.sous.mineur')}` : ''}`,
    alerte: c.type === 'reaction' ? null : alerteDe(motifRefusCarte(p, h, c), p, l),
    lignes: [
      `${texteCarteMarque(c, l)}${c.unique ? ` ${t(l, 'carte.unique')}` : ''}`,
      ...(m.attaque ? [ligne('bulle.carte.attaque', t(l, 'bulle.carte.attaque.valeur', { toucher: signe(m.attaque.toucher), coups: m.attaque.nombre > 1 ? `${m.attaque.nombre} × ` : '', degats: m.attaque.degats, type: `${element(m.attaque.type)}${m.attaque.coup ? t(l, 'bulle.carte.coup', { coup: t(l, `coup.${m.attaque.coup}` as Cle) }) : ''}` }))] : []),
      ...(m.sauvegarde ? [ligne('bulle.carte.sauvegarde', t(l, 'bulle.carte.sauvegarde.valeur', { carac: nomCarac(m.sauvegarde.carac, l), dd: m.sauvegarde.dd, suite: m.sauvegarde.degats ? t(l, 'bulle.carte.ratee', { degats: m.sauvegarde.degats, type: element(m.sauvegarde.type), moitie: m.sauvegarde.moitie ? t(l, 'bulle.carte.moitie') : '' }) : '' }))] : []),
      ...(m.auto ? [ligne('bulle.carte.auto', `${m.auto.degats}${element(m.auto.type)}`)] : []),
      ...(m.soin ? [ligne(c.soin!.temporaire ? 'bulle.carte.pvTemp' : c.soin!.partage ? 'bulle.carte.pvPartage' : 'bulle.carte.soin', m.soin >= 999 ? t(l, 'bulle.carte.tous') : `${t(l, 'bulle.carte.pv', { n: m.soin })}${m.combo ? ` (${t(l, 'combat.chances.combo', { n: Math.round(m.combo / 3.5) })})` : ''}`)] : []),
      ...(m.epargne ? [ligne('bulle.carte.evite', t(l, 'bulle.carte.evite.valeur', { n: m.epargne }))] : []),
      ...(c.type === 'reaction' ? [t(l, 'bulle.carte.reaction')] : []),
      ...(c.concentration ? [t(l, 'bulle.carte.concentration', { suite: h.concentration && h.concentration !== c.id ? t(l, 'bulle.carte.metFin', { carte: nomCarteMarque(CARTES[h.concentration], l) }) : '' })] : []),
      ...(c.emplacement && cout !== null ? [cout < 0 ? t(l, 'bulle.carte.cout.gratuit') : t(l, 'bulle.carte.cout.emplacement', { n: cout + 1, reste: h.emplacements[cout] })] : []),
    ],
  }
}

function bulleProfil(pr: ProfilMonstre, m?: Monstre, p?: Partie, l: Langue = 'fr'): Bulle {
  const visee = m && p && m.intention ? cibleReelle(p, m) : undefined
  const annoncee = visee && m?.intention?.attaque
  return {
    titre: m ? nomCombattant(m, l) : nomMonstre(pr, l), titreFr: !!m && !nomTraduit(m, l), sous: `${t(l, 'bulle.profil', { type: nomType(pr.type, l), fp: pr.fp, pv: m ? `${m.pv}/${m.pvMax}${m.temporaires ? ` +${m.temporaires}` : ''}` : pr.pv, ca: m ? caActuelle(m) : pr.ca })}${pr.maison ? ` (${t(l, 'maison.mention')})` : ''}`,
    lignes: [
      ...(m && p ? etatsDe(p, m, l) : []),
      ...(m ? attaquesDe(m) : pr.attaques).map((a, i): string | [string, string] => { const d = detailAttaque(a, pr, l, m); return i === annoncee ? [t(l, 'bulle.prochainCoup'), d] : d }),
      ...(pr.attaques.length ? [] : [t(l, 'bulle.sansAttaque')]),
      ...particularites(pr, m?.volontes, l),
      t(l, 'bulle.sauvegardes', { liste: CARACS.map((c) => `${nomCarac(c, l).slice(0, 3)}. ${signe(pr.sauvegardes[c])}`).join(', ') }),
    ],
  }
}

function bulleHeros(p: Partie, h: Heros, l: Langue = 'fr'): Bulle {
  const i = INFOS[h.classe]
  const sorts = h.emplacements.flatMap((n, k) => (n ? [t(l, 'bulle.heros.emplacements.niveau', { n: k + 1, k: n })] : [])).join(', ')
  const dispo = ([[h.action, 'action'], [h.bonus, 'bonus'], [h.mouvement, 'deplacement'], [h.reaction, 'reaction']] as [boolean, string][]).filter(([oui]) => oui).map(([, cle]) => t(l, `bulle.heros.dispo.${cle}` as Cle))
  const valeurs = { classe: nomClasse(h.classe, l), niveau: h.niveau, pv: h.pv, pvMax: h.pvMax, temp: h.temporaires, ca: caActuelle(h) }
  return {
    // Un héros d'exemple prend son nom anglais ; un nom saisi reste tel quel et, en anglais, porte `lang="fr"` comme le nom d'une carte.
    titre: nomCombattant(h, l), titreFr: !nomTraduit(h, l), sous: t(l, h.temporaires ? 'bulle.heros.sous.temporaires' : 'bulle.heros.sous', valeurs),
    alerte: h.mort ? t(l, 'bulle.heros.mort') : !debout(h) ? t(l, 'bulle.heros.inconscient', { succes: nb(l, h.succes, 'bulle.heros.succes'), echecs: nb(l, h.echecs, 'bulle.heros.echec') }) : null,
    lignes: [
      ...etatsDe(p, h, l),
      [t(l, 'bulle.heros.attaque'), t(l, 'bulle.heros.attaque.valeur', { toucher: signe(bonusAttaque(h) + (h.etats.beni ? 2 : 0) - (h.etats.maudit ? 2 : 0)), dd: ddSorts(h) })],
      [t(l, 'bulle.modificateurs'), CARACS.map((c) => `${nomCarac(c, l).slice(0, 3)}. ${signe(h.mods[c])}`).join(', ')],
      ...(i.progression ? [[t(l, 'bulle.heros.emplacements'), sorts || t(l, 'bulle.heros.emplacements.aucun')] as [string, string]] : []),
      ...(h.concentration ? [[t(l, 'bulle.heros.concentration'), nomCarteMarque(CARTES[h.concentration], l)] as [string, string]] : []),
      ...(h.resistances.length ? [[t(l, 'bulle.heros.resistances'), h.resistances.map((x) => (l === 'fr' ? DEGATS[x] : DEGATS_EN[x])).join(', ')] as [string, string]] : []),
      [t(l, 'bulle.heros.disponible'), dispo.join(', ') || t(l, 'bulle.heros.dispo.rien')],
    ],
  }
}

function bulleFiche(f: Fiche, l: Langue = 'fr'): Bulle {
  const i = INFOS[f.classe]
  const sorts = i.progression ? (f.sorts ?? sortsConseilles(f.classe, f.niveau)) : []
  const noms = (liste: string[]) => (liste.length > 8 ? t(l, 'bulle.autres', { liste: liste.slice(0, 8).join(', '), n: liste.length - 8 }) : liste.join(', '))
  const equipement = [f.arme && nomSrd(ARMES[f.arme], l), f.armure && nomSrd(ARMURES[f.armure], l), f.bouclier && t(l, 'bulle.bouclier'), ...(f.objets ?? []).map((id) => nomSrd(OBJETS[id], l))].filter((x) => !!x) as string[]
  return {
    titre: nomHeros(f, l), sous: `${t(l, 'groupe.classeNiveau', { classe: nomClasse(f.classe, l), niveau: f.niveau })}${f.niveau >= 3 ? ` (${nomSousClasse(f.classe, l)})` : ''}. ${t(l, 'groupe.chiffres', { pv: f.pv, pvMax: f.pvMax, ca: f.ca })}`,
    lignes: [
      [t(l, 'bulle.modificateurs'), CARACS.map((c) => `${nomCarac(c, l).slice(0, 3)}. ${signe(f.mods[c])}`).join(', ')],
      ...(f.espece ? [[t(l, 'bulle.espece'), nomEspece(ESPECES[f.espece], l)] as [string, string]] : []), ...(f.historique ? [[t(l, 'bulle.historique'), nomEspece(HISTORIQUES[f.historique], l)] as [string, string]] : []),
      ...(donsDe(f).length ? [[t(l, 'bulle.dons'), donsDe(f).map((d) => nomSrd(DONS[d], l)).join(', ')] as [string, string]] : []),
      ...(equipement.length ? [[t(l, 'bulle.equipement'), noms(equipement)] as [string, string]] : []), ...(sorts.length ? [[t(l, 'bulle.sorts'), noms(sorts.map((s) => nomSrd(CARTES[s], l)))] as [string, string]] : []),
    ],
  }
}

const troupe = (liste: string[], l: Langue = 'fr') => [...new Set(liste)].map((id) => `${liste.filter((x) => x === id).length} × ${nomMonstre(PROFILS[id], l)}`).join(', ')

/** Commandes et repères du combat. */
function bulleAide(nom: string, v: VueCombat, l: Langue): Bulle | null {
  const p = v.partie
  const h = p.heros.find((x) => x.id === v.actif)!
  const reste = (liste: number[]) => (liste.length ? [...liste].sort((a, b) => a - b).join(', ') : t(l, 'bulle.aide.destin.toutes'))
  const pret = (oui: boolean) => (oui ? null : t(l, 'bulle.aide.utilise'))
  const action = t(l, 'bulle.aide.jeton.sous.action')
  switch (nom) {
    case 'esquive': return { titre: t(l, 'combat.pupitre.esquiver'), sous: action, alerte: alerteDe(motifRefus(p, { type: 'esquive', heros: h.id }), p, l), lignes: [t(l, 'bulle.aide.esquive.texte')] }
    case 'rang': return { titre: t(l, h.rang === 'avant' ? 'combat.pupitre.reculer' : 'combat.pupitre.avancer'), sous: t(l, 'bulle.aide.jeton.sous.deplacement'), alerte: alerteDe(motifRefus(p, { type: 'rang', heros: h.id }), p, l), lignes: [t(l, h.rang === 'avant' ? 'bulle.aide.rang.reculer.texte' : 'bulle.aide.rang.avancer.texte')] }
    case 'fouiller-avant': case 'fouiller-arriere': {
      const rang = nom === 'fouiller-avant' ? 'avant' : 'arriere'
      return { titre: t(l, rang === 'avant' ? 'bulle.aide.fouiller.avant' : 'bulle.aide.fouiller.arriere'), sous: action, alerte: alerteDe(motifRefus(p, { type: 'fouiller', heros: h.id, rang }), p, l), lignes: [t(l, 'bulle.aide.fouiller.texte1'), t(l, 'bulle.aide.fouiller.texte2')] }
    }
    case 'tour': return { titre: t(l, 'combat.pupitre.tour'), lignes: [t(l, 'bulle.aide.tour.texte')] }
    case 'fin': {
      const libres = p.heros.filter((x) => debout(x) && x.action).map((x) => nomCombattant(x, l))
      return { titre: t(l, 'combat.fin.finir'), lignes: [t(l, 'bulle.aide.fin.texte'), ...(libres.length ? [t(l, 'bulle.aide.fin.action', { noms: libres.join(', ') })] : [])] }
    }
    case 'action': return { titre: t(l, 'combat.pupitre.jeton.action'), alerte: pret(h.action), lignes: [t(l, 'bulle.aide.action.texte')] }
    case 'bonus': return { titre: t(l, 'bulle.aide.bonus.titre'), alerte: pret(h.bonus), lignes: [t(l, 'bulle.aide.bonus.texte')] }
    case 'mouvement': return { titre: t(l, 'combat.pupitre.jeton.deplacement'), alerte: pret(h.mouvement), lignes: [t(l, 'bulle.aide.mouvement.texte')] }
    case 'reaction': return { titre: t(l, 'combat.pupitre.jeton.reaction'), alerte: pret(h.reaction), lignes: [t(l, 'bulle.aide.reaction.texte')] }
    case 'auto': return { titre: t(l, 'bulle.aide.auto.titre'), lignes: [t(l, 'bulle.aide.auto.texte')] }
    case 'destin-heros': case 'destin-monstres': return { titre: t(l, nom === 'destin-heros' ? 'combat.destin.groupe' : 'combat.destin.monstres'), lignes: [t(l, 'bulle.aide.destin.texte'), [t(l, 'bulle.aide.destin.restent'), reste(nom === 'destin-heros' ? p.destin.heros : p.destin.monstres)]] }
    case 'effort': return { titre: t(l, 'bulle.aide.effort.titre'), lignes: [t(l, 'bulle.aide.effort.texte', { n: EFFORT, max: EFFORT_MAX })] }
    case 'avant': return { titre: t(l, 'bulle.aide.avant.titre'), lignes: [t(l, 'bulle.aide.avant.texte')] }
    case 'arriere': return { titre: t(l, 'bulle.aide.arriere.titre'), lignes: [t(l, 'bulle.aide.arriere.texte')] }
    case 'meneur': return { titre: t(l, 'bulle.aide.meneur.titre'), lignes: [t(l, 'bulle.aide.meneur.texte')] }
    case 'vitesse': return { titre: t(l, 'bulle.aide.vitesse.titre'), lignes: [t(l, 'bulle.aide.vitesse.texte')] }
  }
  return null
}

/** Contenu de l'infobulle d'une clé, ou null s'il n'y a rien à dire. */
export function bulle(cle: string, v: VueCombat | null, r: Reglages): string | null {
  // Une même chose affichée à deux endroits a deux clés : l'infobulle reste près de celle que l'on survole.
  const [genre, id = '', suite = ''] = cle.split('|')
  const b = ((): Bulle | null => {
    // L'accueil et les infobulles `aide|` du combat suivent la langue choisie ; les autres infobulles du combat restent en français.
    const l = r.langue
    if (genre === 'profil' || genre === 'troupe') return PROFILS[id] ? bulleProfil(PROFILS[id], undefined, undefined, l) : null
    if (genre === 'fiche') { const f = r.fiches.find((x) => x.id === id); return f ? bulleFiche(f, l) : null }
    if (genre === 'rencontre' || genre === 'difficulte') {
      const x = rencontreParId(genre === 'rencontre' ? id : r.rencontre)
      if (!x) return null
      return { titre: genre === 'rencontre' ? rencontreTraduite(x.id, niveauxDuGroupe(r), l).nom : t(l, 'bulle.difficulte', { nom: t(l, `difficulte.${id}` as Cle) }), lignes: [[t(l, 'bulle.pourGroupe'), troupe(composer(x, niveauxDuGroupe(r), genre === 'rencontre' ? r.difficulte : (id as Difficulte)), l)]] }
    }
    if (genre === 'paquet') { const c = CARTES[id]; return c ? { titre: nomCarte(c, l), titreFr: !carteTraduite(c, l), sous: typeCarte(c.type, l), lignes: [`${texteCarteMarque(c, l)}${c.unique ? ` ${t(l, 'carte.unique')}` : ''}`] } : null }
    if (genre === 'terrain') return { titre: t(l, 'bulle.terrain.titre'), lignes: [t(l, 'bulle.terrain.couvert'), t(l, 'bulle.terrain.zone'), t(l, 'bulle.terrain.mobile')] }
    if (!v) return null
    const p = v.partie
    const sousRang = (camp: string, rang: Rang, langue: Langue) => t(langue, 'combat.couvert.sous', { camp: t(langue, camp === 'heros' ? 'combat.camp.groupe' : 'combat.camp.monstres'), rang: rangBas(rang, langue) })
    if (genre === 'couvert') {
      const rang = suite === 'avant' ? 'avant' : 'arriere'
      const couvert = couvertDe(p, { camp: id as Camp, rang })
      return couvert ? { titre: nomCouvert(couvert, l), sous: sousRang(id, rang, l), lignes: [t(l, 'combat.couvert.effet', { bonus: BONUS_COUVERT })] } : null
    }
    if (genre === 'zone') {
      const rang = suite === 'avant' ? 'avant' : 'arriere'
      const zone = zoneDe(p, { camp: id as Camp, rang })
      return zone ? { titre: t(l, `combat.zone.etiquette.${zone.id}` as Cle), sous: sousRang(id, rang, l), lignes: [t(l, p.terrain?.dangerMobile ? 'combat.zone.effet.mobile' : 'combat.zone.effet.fixe', { degats: degatsZone(zone, l) })] } : null
    }
    if (genre === 'voile') {
      const rang = suite === 'avant' ? 'avant' : 'arriere'
      const voile = voileSur(p, rang)
      return voile ? { titre: nomVoile(p, voile, l), sous: sousRang(id, rang, l), lignes: [t(l, 'combat.voile.effet', { n: voile.jusqua })] } : null
    }
    if (genre === 'aide') return bulleAide(id, v, l)
    const h = p.heros.find((x) => x.id === id)
    const m = p.monstres.find((x) => x.id === id)
    if (genre === 'figure' || genre === 'onglet') return h ? bulleHeros(p, h, l) : m ? bulleProfil(profilDe(m), m, p, l) : null
    const c = h ?? m
    if (genre === 'etat') return c?.etats[suite as Etat] ? { titre: majuscule(nomEtatDe(c, suite as Etat, l)), sous: nomCombattant(c, l), sousFr: !nomTraduit(c, l), lignes: [expliquerEtat(p, c, suite as Etat, l)] } : null
    if (genre === 'carte' && h) {
      const enJeu = h.main.find((x) => x.uid === suite)
      const carte = suite === BASE ? baseDe(h) : enJeu && CARTES[enJeu.carte]
      return carte ? bulleCarte(p, h, carte, v.choisie === suite ? v.emplacement : undefined, l) : null
    }
    return null
  })()
  // Sont traduites les infobulles `aide|`, `couvert|`, `zone|`, `voile|`, `carte|`, `etat|`, `figure|` et `onglet|` : les autres (`terrain|`, `rencontre|`…) restent françaises, sans attribut.
  return b && html(b, ['aide', 'couvert', 'zone', 'voile', 'carte', 'etat', 'figure', 'onglet', 'paquet'].includes(genre) ? r.langue : 'fr')
}

// ---------- Affichage ----------

const DELAI = 250
const MARGE = 8
const APPUI_LONG = 450

/** Branche les infobulles sur la page. La fonction rendue est à appeler quand la page est redessinée. */
export function brancher(racine: HTMLElement, contenu: (cle: string) => string | null): () => void {
  const boite = Object.assign(document.createElement('div'), { id: 'bulle', role: 'tooltip', hidden: true })
  document.body.append(boite)
  let ancre: HTMLElement | null = null
  let cle = ''
  /** Fermée par un clic ou Échap : elle attend que la souris aille ailleurs. */
  let muette = ''
  let minuteur = 0
  /** Où l'on vient de cliquer : tant que la souris n'a pas bougé, ce qui passe dessous (scène, main refaite) n'ouvre rien. */
  let clic: { x: number; y: number } | null = null

  const fermer = () => {
    clearTimeout(minuteur)
    ancre?.removeAttribute('aria-describedby')
    ancre = null
    cle = ''
    boite.hidden = true
  }
  /** À côté de l'élément, sans le couvrir, et toujours dans la fenêtre. */
  const placer = () => {
    const a = ancre!.getBoundingClientRect()
    const { offsetWidth: l, offsetHeight: h } = boite
    const [L, H] = [document.documentElement.clientWidth, innerHeight]
    const milieu = [a.left + a.width / 2 - l / 2, a.top + a.height / 2 - h / 2]
    const places = [[milieu[0], a.top - h - MARGE], [a.right + MARGE, milieu[1]], [a.left - l - MARGE, milieu[1]], [milieu[0], a.bottom + MARGE]]
    const borne = ([x, y]: number[]) => [Math.max(MARGE, Math.min(x, L - l - MARGE)), Math.max(MARGE, Math.min(y, H - h - MARGE))]
    const couvre = ([x, y]: number[]) => Math.max(0, Math.min(x + l, a.right) - Math.max(x, a.left)) * Math.max(0, Math.min(y + h, a.bottom) - Math.max(y, a.top))
    const [x, y] = places.map(borne).reduce((m, q) => (couvre(q) < couvre(m) ? q : m))
    boite.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
  }
  const montrer = () => {
    const texte = ancre?.isConnected ? contenu(cle) : null
    if (!texte) return fermer()
    boite.innerHTML = texte
    boite.hidden = false
    ancre!.setAttribute('aria-describedby', 'bulle')
    placer()
  }
  const viser = (e: Event, delai: number) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-bulle]')
    const voulue = el?.dataset.bulle ?? ''
    if (voulue !== muette) muette = ''
    if (!el || muette) return fermer()
    if (voulue === cle) { ancre = el; return }
    const ouverte = !boite.hidden
    fermer()
    ancre = el
    cle = voulue
    // D'un élément à son voisin, l'infobulle suit sans attendre.
    minuteur = window.setTimeout(montrer, ouverte ? 60 : delai)
  }
  const taire = () => { muette = cle || muette; fermer() }

  // Au doigt, toucher agit déjà : l'infobulle vient d'un appui long, et le toucher suivant la ferme.
  let appui = 0
  let point = { x: 0, y: 0 }
  /** L'appui long a montré une infobulle : le clic qui suit le doigt levé ne joue pas. */
  let avaler = false
  racine.addEventListener('pointerdown', (e) => {
    clearTimeout(appui)
    avaler = false
    if (e.pointerType !== 'touch') return
    const el = (e.target as Element).closest<HTMLElement>('[data-bulle]')
    if (!el) return
    point = { x: e.clientX, y: e.clientY }
    appui = window.setTimeout(() => {
      if (!el.isConnected) return
      fermer()
      muette = ''
      ancre = el
      cle = el.dataset.bulle!
      montrer()
      avaler = !boite.hidden
    }, APPUI_LONG)
  })
  racine.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !clic || Math.hypot(e.clientX - clic.x, e.clientY - clic.y) <= 8) return
    clic = null
    viser(e, DELAI)
  })
  racine.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - point.x, e.clientY - point.y) > 10) clearTimeout(appui) })
  for (const fin of ['pointerup', 'pointercancel']) document.addEventListener(fin, () => clearTimeout(appui))
  racine.addEventListener('contextmenu', (e) => { if (avaler) e.preventDefault() })
  document.addEventListener('click', (e) => {
    if (!avaler) return
    avaler = false
    e.preventDefault()
    e.stopPropagation()
  }, true)
  racine.addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch' && !clic) viser(e, DELAI) })
  racine.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { muette = ''; clic = null; fermer() } })
  racine.addEventListener('focusin', (e) => { if ((e.target as Element).matches(':focus-visible')) viser(e, DELAI) })
  // Le doigt qui se lève après un appui long déplace le focus : l'infobulle reste ouverte.
  racine.addEventListener('focusout', () => { if (!avaler) fermer() })
  // Touche I : l'infobulle de l'élément désigné (et de ses parents) se montre ou se cache tout de suite.
  document.addEventListener('bulle-basculer', () => {
    const el = document.activeElement instanceof HTMLElement && racine.contains(document.activeElement) ? document.activeElement.closest<HTMLElement>('[data-bulle]') : null
    if (!el) return
    const voulue = el.dataset.bulle!
    const visible = !boite.hidden && ancre === el
    fermer()
    muette = visible ? voulue : ''
    if (visible) return
    ancre = el
    cle = voulue
    montrer()
  })
  document.addEventListener('pointerdown', (e) => { taire(); clic = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY } }, true)
  document.addEventListener('keydown', (e) => { if (['Escape', 'Enter', ' '].includes(e.key)) taire() }, true)
  addEventListener('resize', fermer)
  let haut = 0
  document.addEventListener('scroll', () => {
    if (!ancre || boite.hidden) return
    const { top, left } = ancre.getBoundingClientRect()
    if (Math.abs(top + left - haut) > 2) fermer()
  }, true)
  const memoriser = () => { if (ancre) { const { top, left } = ancre.getBoundingClientRect(); haut = top + left } }
  new MutationObserver(memoriser).observe(boite, { childList: true })

  return () => {
    if (!cle) return
    ancre = racine.querySelector<HTMLElement>(`[data-bulle="${CSS.escape(cle)}"]`)
    if (!ancre) fermer()
    else if (!boite.hidden) montrer()
  }
}

// Infobulles : ce que montre le survol à la souris, ou le focus au clavier, d'un élément marqué `data-bulle`.
// La clé dit de quoi il s'agit ; le contenu n'est calculé qu'au moment de l'afficher.
import { baseDe, CARTES, sortsConseilles } from '../moteur/cartes'
import { bonusAttaque, caActuelle, cibleReelle, ddSorts, debout, emplacementUtilise, EFFORT, EFFORT_MAX, mesures, nomEtat, profilDe, refus, refusCarte, texteAttaque, typeDe } from '../moteur/combat'
import { CARACS, INFOS, NOMS } from '../moteur/fiches'
import { composer, PROFILS, RENCONTRES, type Difficulte } from '../moteur/monstres'
import { ARMES, ARMURES } from '../moteur/armes'
import { OBJETS } from '../moteur/objets'
import { BONUS_COUVERT, couvertDe, zoneDe, type Camp } from '../moteur/terrain'
import { DONS, donsDe, ESPECES, HISTORIQUES } from '../moteur/origines'
import type { AttaqueMonstre, Carte, Etat, EtatActif, Fiche, Heros, Monstre, Partie, ProfilMonstre, Rang, TypeDegats } from '../moteur/types'
import { niveauxDuGroupe, rencontreTraduite } from './accueil'
import { BASE, DEGATS, degatsZone, detailAttaque, nomCouvert, particularites, rangBas, typeCarte, type VueCombat } from './combat'
import { esc, signe } from './html'
import { CARACS_EN, DEGATS_EN, ETATS_EN, nomCarac, nomClasse, nomEspece, nomHeros, nomMonstre, nomSousClasse, nomSrd, nomType } from './noms'
import type { Reglages } from './stockage'
import { attrLang, t, type Cle, type Langue } from './textes'

type Texte = string | ((v: number, e: EtatActif) => string)
const pv = (v: number, e: EtatActif) => `${Math.floor(v)} dégâts${e.degats && e.degats !== 'arme' ? ` (${DEGATS[e.degats]})` : ''}`

/** Effet de chaque état sur celui qui le porte. */
const EXPLICATIONS: Record<Etat, Texte> = {
  gene: 'Désavantage à sa prochaine attaque.', vise: 'La prochaine attaque contre lui a l’avantage.', aTerre: 'Les attaques de mêlée contre lui ont l’avantage, les tirs un désavantage.',
  empoisonne: 'Désavantage à ses attaques.', entrave: 'Désavantage à ses attaques, avantage à celles qui le visent.', aveugle: 'Désavantage à ses attaques, avantage à celles qui le visent.',
  endormi: 'Perd ses tours jusqu’à la prochaine blessure. Les attaques contre lui ont l’avantage ; en mêlée, toucher est toujours un critique.',
  paralyse: 'Ne peut pas agir. Les attaques contre lui ont l’avantage ; en mêlée, toucher est toujours un critique.',
  etourdi: 'Ne peut pas agir. Les attaques contre lui ont l’avantage.', effraye: 'Ne peut pas agir jusqu’à la prochaine blessure.', fascine: 'Ne peut pas agir jusqu’à la prochaine blessure.', interdit: 'Perd son tour.',
  banni: 'Hors du combat. Revient s’il ne reste que lui.', domine: 'Frappe les siens.', confus: 'Une fois sur deux, il ne fait rien ; une fois sur cinq, il frappe les siens.', souleve: 'Aucune attaque de mêlée.',
  ralenti: 'Une seule attaque par tour, −2 à la CA et aux sauvegardes de Dextérité.', maudit: '−2 à ses attaques et à ses sauvegardes.', affaibli: (v) => `Ses coups font ${Math.floor(v)} dégâts de moins.`,
  illumine: 'Les attaques contre lui ont l’avantage.', marque: (v, e) => `${pv(v, e)} de plus à chaque touche de celui qui l’a marqué.`, ronge: (v, e) => `${pv(v, e)} au début de chaque manche.`,
  tenu: 'Aucune attaque d’opportunité.', silence: 'Ne peut lancer aucun sort.',
  esquive: 'Désavantage aux attaques qui le visent.', avantage: 'Avantage à sa prochaine attaque.', invisible: 'Avantage à ses attaques, désavantage à celles qui le visent.', aura: 'Désavantage aux attaques qui le visent, avantage à ses sauvegardes.',
  chance: 'Sa prochaine attaque compte comme un 20.', bouclier: '+5 à la CA.', foi: '+2 à la CA.', abri: '+2 à la CA.', armure: (v) => `CA de ${Math.floor(v)} au moins.`, hate: '+2 à la CA et une attaque d’arme de plus par action.',
  lien: '+1 à la CA. Le lanceur prend la moitié de ses dégâts à sa place.', beni: '+2 à ses attaques et à ses sauvegardes.', inspire: (v) => `+${Math.floor(v)} à sa prochaine attaque ou sauvegarde.`,
  arme: (v, e) => `${pv(v, e)} de plus à chaque touche d’arme.`, armeMagique: (v) => `+${v} pour toucher et aux dégâts d’arme.`, sacree: (v) => `+${v} pour toucher avec son arme.`,
  essaim: (v, e) => `${pv(v, e)} de plus à chaque attaque qui touche.`, chatiment: (v, e) => `${pv(v, e)} de plus à la prochaine touche d’arme.`, geant: (v, e) => (v ? `${pv(v, e)} de plus à la prochaine touche.` : 'La prochaine touche a un effet de plus.'),
  enduit: (v, e) => (v ? `${pv(v, e)}${e.epreuve ? ', selon une sauvegarde,' : ' de plus'} à la prochaine touche d’arme.` : 'La prochaine touche d’arme a un effet de plus.'),
  rage: 'Plus de dégâts d’arme, et moitié des dégâts des armes.', temeraire: 'Avantage à ses attaques d’arme, mais aussi à celles qui le visent.', vol: 'Hors de portée de la mêlée tant qu’un autre héros reste au sol.',
  mirage: (v) => `${v} image${v > 1 ? 's' : ''} : chacune prend un coup à sa place.`, sanctuaire: 'N’est pas pris pour cible tant qu’un autre héros peut l’être.', epines: (v, e) => `Qui le frappe en mêlée subit ${pv(v, e)}.`,
  peau: (v, e) => (e.degats === 'arme' ? 'Les coups d’arme ne le blessent plus.' : `Chaque coup fait ${Math.floor(v)} dégâts de moins.`), resistance: 'Moitié des dégâts de mêlée et de tir.', isole: 'Moitié des dégâts des souffles, sorts et pouvoirs qui ne visent pas la CA.',
  sursis: 'Reste à 1 PV la première fois qu’il devrait tomber.', heroisme: (v) => `${Math.floor(v)} PV temporaires au début de chaque manche.`, auraVie: 'Relève les héros à 0 PV au début de chaque manche.', espoir: 'Soins reçus plus forts de moitié, avantage aux sauvegardes.',
  rempart: 'Désavantage aux attaques des aberrations, célestes, élémentaires, fées, fiélons et morts-vivants.', antidote: 'Avantage aux sauvegardes contre l’empoisonnement.', libre: 'Ne peut être ni entravé ni paralysé.',
  innee: 'Avantage à ses attaques de sort, +1 au DD de ses sorts.', intensifie: '+4 au DD de son prochain sort à sauvegarde.', surcharge: 'Son prochain sort de dégâts, de niveau 5 au plus, fait 70 % de dégâts en plus.',
  globe: 'Les sorts de niveau 1 à 5 ne l’atteignent pas.', antimagie: 'Aucun sort ne l’atteint, et il n’en lance pas.', esprit: 'Ni charme ni dégâts psychiques.',
}

const majuscule = (s: string) => s[0].toUpperCase() + s.slice(1)

/** Effet d'un état, puis ce qui y met fin. */
export function expliquerEtat(p: Partie, c: Heros | Monstre, etat: Etat): string {
  const e = c.etats[etat]!
  const x = EXPLICATIONS[etat]
  const effet = etat === 'effraye' && c.camp === 'heros' ? 'Désavantage à ses attaques.' : etat === 'aTerre' && c.camp === 'heros' ? `${EXPLICATIONS.aTerre} Se relever lui coûtera son déplacement.` : typeof x === 'string' ? x : x(e.valeur ?? 0, e)
  const lanceur = e.source && p.heros.find((h) => h.id === e.source)
  const reste = e.jusqua === null ? 0 : e.jusqua - p.manche + 1
  return [
    effet,
    ...(e.fragile ? [`Prend fin ${c.camp === 'heros' ? 'dès qu’il attaque ou lance un sort offensif' : 'dès qu’il attaque'}.`] : []),
    ...(reste > 0 ? [reste === 1 ? 'Jusqu’à la fin de la manche.' : `Encore ${reste} manches.`] : []),
    ...(e.sauvegarde && c.camp === 'monstres' ? [`Sauvegarde de ${NOMS[e.sauvegarde.carac]} (DD ${e.sauvegarde.dd}) à la fin de chaque tour pour s’en libérer.`] : []),
    ...(lanceur ? [`Tient par la concentration de ${lanceur.nom}.`] : []),
  ].join(' ')
}

/** `lignes` : du texte ; un couple donne un intitulé et sa valeur. */
interface Bulle {
  titre: string
  /** Le titre est un nom français (celui d'une carte) : en anglais, il porte `lang="fr"` et non `lang="en"`. */
  titreFr?: boolean
  sous?: string
  alerte?: string | null
  /** L'alerte vient du moteur, en français (`refusCarte`) : en anglais, elle porte `lang="fr"`. */
  alerteFr?: boolean
  lignes: (string | [string, string])[]
}

/** Bornes d'un morceau français (nom ou texte de carte) au milieu d'une ligne traduite : `html` en fait un `<span lang="fr">` en anglais, et les retire en français. */
const [DEBUT_FR, FIN_FR] = ['', '']
const marquerFr = (s: string) => `${DEBUT_FR}${s}${FIN_FR}`

/** `langue` : posée sur chaque élément pour marquer un texte traduit (le combat garde `<html lang="fr">`) ; omise, rien n'est ajouté. */
const html = ({ titre, titreFr, sous, alerte, alerteFr, lignes }: Bulle, langue: Langue = 'fr') => {
  const a = attrLang(langue)
  const marques = (x: string) => (langue === 'en' ? x.replaceAll(DEBUT_FR, '<span lang="fr">').replaceAll(FIN_FR, '</span>') : x.replaceAll(DEBUT_FR, '').replaceAll(FIN_FR, ''))
  return `<strong class="titre-bulle"${titreFr && langue === 'en' ? ' lang="fr"' : a}>${esc(titre)}</strong>${sous ? `<span class="sous"${a}>${esc(sous)}</span>` : ''}${alerte ? `<span class="alerte-bulle"${alerteFr && langue === 'en' ? ' lang="fr"' : a}>${esc(alerte)}</span>` : ''}${lignes.map((l) => `<span class="ligne"${a}>${typeof l === 'string' ? marques(esc(l)) : `<b>${esc(l[0])}</b> ${marques(esc(l[1]))}`}</span>`).join('')}`
}

const etatsDe = (p: Partie, c: Heros | Monstre) => (Object.keys(c.etats) as Etat[]).map((e): [string, string] => [`${majuscule(nomEtat(c, e))} :`, expliquerEtat(p, c, e)])

function bulleCarte(p: Partie, h: Heros, c: Carte, niveau: number | undefined, l: Langue): Bulle {
  const m = mesures(h, c, niveau)
  const element = (x: TypeDegats | undefined) => (x && x !== 'arme' ? ` (${l === 'fr' ? DEGATS[x] : DEGATS_EN[x]})` : '')
  const cout = emplacementUtilise(h, c, niveau)
  const portee = c.portee === 'melee' ? 'melee' : c.portee === 'souple' ? 'souple' : c.portee === 'distance' ? 'distance' : ''
  const ligne = (cle: Cle, valeur: string): [string, string] => [t(l, cle), valeur]
  return {
    titre: c.nom, titreFr: true,
    sous: `${typeCarte(typeDe(h, c), l)}${portee ? `, ${t(l, `bulle.carte.sous.${portee}` as Cle)}` : ''}${c.srd ? `, ${c.emplacement ? t(l, 'bulle.carte.sous.niveau', { n: c.emplacement }) : t(l, 'bulle.carte.sous.mineur')}` : ''}`,
    alerte: c.type === 'reaction' ? null : refusCarte(p, h, c), alerteFr: true,
    lignes: [
      `${marquerFr(c.texte)}${c.unique ? ` ${t(l, 'carte.unique')}` : ''}`,
      ...(m.attaque ? [ligne('bulle.carte.attaque', t(l, 'bulle.carte.attaque.valeur', { toucher: signe(m.attaque.toucher), coups: m.attaque.nombre > 1 ? `${m.attaque.nombre} × ` : '', degats: m.attaque.degats, type: element(m.attaque.type) }))] : []),
      ...(m.sauvegarde ? [ligne('bulle.carte.sauvegarde', t(l, 'bulle.carte.sauvegarde.valeur', { carac: nomCarac(m.sauvegarde.carac, l), dd: m.sauvegarde.dd, suite: m.sauvegarde.degats ? t(l, 'bulle.carte.ratee', { degats: m.sauvegarde.degats, type: element(m.sauvegarde.type), moitie: m.sauvegarde.moitie ? t(l, 'bulle.carte.moitie') : '' }) : '' }))] : []),
      ...(m.auto ? [ligne('bulle.carte.auto', `${m.auto.degats}${element(m.auto.type)}`)] : []),
      ...(m.soin ? [ligne(c.soin!.temporaire ? 'bulle.carte.pvTemp' : c.soin!.partage ? 'bulle.carte.pvPartage' : 'bulle.carte.soin', m.soin >= 999 ? t(l, 'bulle.carte.tous') : t(l, 'bulle.carte.pv', { n: m.soin }))] : []),
      ...(m.epargne ? [ligne('bulle.carte.evite', t(l, 'bulle.carte.evite.valeur', { n: m.epargne }))] : []),
      ...(c.type === 'reaction' ? [t(l, 'bulle.carte.reaction')] : []),
      ...(c.concentration ? [t(l, 'bulle.carte.concentration', { suite: h.concentration && h.concentration !== c.id ? t(l, 'bulle.carte.metFin', { carte: marquerFr(CARTES[h.concentration].nom) }) : '' })] : []),
      ...(c.emplacement && cout !== null ? [cout < 0 ? t(l, 'bulle.carte.cout.gratuit') : t(l, 'bulle.carte.cout.emplacement', { n: cout + 1, reste: h.emplacements[cout] })] : []),
    ],
  }
}

/**
 * Une attaque de monstre en anglais, pour l'accueil. Les noms des attaques sont français dans les données : l'anglais les décrit
 * par leur type. Le français vit dans `combat.ts` ; les deux se réuniront quand le combat sera traduit.
 */
export function detailAttaqueEn(a: AttaqueMonstre): string {
  if (a.type === 'soutien') return `Support (spell): heals ${texteAttaque(a)} HP to a monster${a.fois ? `, ${a.fois} times per combat` : ''}`
  const nom = a.type === 'melee' ? 'Melee attack' : a.type === 'distance' ? 'Ranged attack' : 'Special power'
  return `${nom}${a.magie ? ' (spell)' : ''}: ${[
    ...(a.des + a.plus > 0 ? [`${texteAttaque(a)} damage`] : []),
    a.type !== 'souffle' ? `${signe(a.bonus)} to hit` : a.sauvegarde ? `${CARACS_EN[a.sauvegarde.carac]} save DC ${a.sauvegarde.dd}` : 'no save',
    a.type === 'melee' ? 'melee' : a.type === 'distance' ? 'ranged' : `${a.seul ? 'one hero' : 'a whole rank'}${a.proche ? ' at close range' : ''}`,
    ...(a.surTouche ? [ETATS_EN[a.surTouche.etat]] : []), ...(a.fois ? [`${a.fois} times per combat`] : []),
  ].join(', ')}`
}

/** Les particularités d'un monstre en anglais, pour l'accueil (voir `particularites` dans `combat.ts`). */
export function particularitesEn(pr: ProfilMonstre): string[] {
  const { immunites, resistances = [], vulnerabilites, regeneration, resistanceMagie, legendaire, parade, bouclier, epines, explosion, fureur, trait } = pr
  const types = (nom: string, l: TypeDegats[]) => (l.length ? [`${nom}: ${l.map((x) => DEGATS_EN[x]).join(', ')}`] : [])
  const reste = legendaire?.volontes ?? 0
  return [
    ...(legendaire?.coups ? [`Legendary strikes: ${legendaire.coups} per round, on any hero in reach`] : []),
    ...(reste ? [`Legendary resistance: avoids ${reste} effect${reste > 1 ? 's' : ''}`] : []),
    ...(regeneration ? [`Regeneration: ${regeneration} HP per round, except after fire or acid`] : []),
    ...(trait === 'meute' ? ['Advantage when another monster holds the front'] : []),
    ...(trait === 'robuste' ? ['Can stay at 1 HP instead of falling'] : []),
    ...(fureur ? [fureur === 'soi' ? 'Advantage once it has lost half its HP' : 'Advantage against a wounded hero'] : []),
    ...(parade ? [`Parry: +${parade} AC against one ${bouclier ? '' : 'melee '}hit per round`] : []),
    ...(epines ? [`Hitting it in melee costs ${Math.floor(epines.des)} HP (${DEGATS_EN[epines.degats]})`] : []),
    ...(explosion ? [`Explodes when it falls: ${Math.floor(explosion.des)} damage to the front, save DC ${explosion.sauvegarde!.dd}`] : []),
    ...(resistanceMagie ? ['Advantage on saving throws against spells'] : []),
    ...types('Immune', immunites), ...types('Resistant (half)', resistances), ...types('Vulnerable (double)', vulnerabilites),
  ]
}

function bulleProfil(pr: ProfilMonstre, m?: Monstre, p?: Partie, l: Langue = 'fr'): Bulle {
  const visee = m && p && m.intention ? cibleReelle(p, m) : undefined
  const annoncee = visee && m?.intention?.attaque
  const fr = l === 'fr'
  return {
    titre: m?.nom ?? nomMonstre(pr, l), sous: t(l, 'bulle.profil', { type: nomType(pr.type, l), fp: pr.fp, pv: m ? `${m.pv}/${m.pvMax}` : pr.pv, ca: m ? caActuelle(m) : pr.ca }),
    lignes: [
      ...(m && p ? etatsDe(p, m) : []),
      ...pr.attaques.map((a, i): string | [string, string] => { const d = fr ? detailAttaque(a) : detailAttaqueEn(a); return i === annoncee ? ['Prochain coup :', d] : d }),
      ...(pr.attaques.length ? [] : [t(l, 'bulle.sansAttaque')]),
      ...(fr ? particularites(pr, m?.volontes) : particularitesEn(pr)),
      t(l, 'bulle.sauvegardes', { liste: CARACS.map((c) => `${nomCarac(c, l).slice(0, 3)}. ${signe(pr.sauvegardes[c])}`).join(', ') }),
    ],
  }
}

function bulleHeros(p: Partie, h: Heros): Bulle {
  const i = INFOS[h.classe]
  const sorts = h.emplacements.flatMap((n, k) => (n ? [`niv. ${k + 1} ×${n}`] : [])).join(', ')
  return {
    titre: h.nom, sous: `${i.nom} de niveau ${h.niveau}. ${h.pv}/${h.pvMax} PV${h.temporaires ? ` et ${h.temporaires} temporaires` : ''}, CA ${caActuelle(h)}`,
    alerte: h.mort ? 'Mort.' : !debout(h) ? `Inconscient : ${h.succes} succès, ${h.echecs} échec${h.echecs > 1 ? 's' : ''}. À trois succès il est stable, à trois échecs il meurt. Un soin le relève.` : null,
    lignes: [
      ...etatsDe(p, h),
      ['Attaque :', `${signe(bonusAttaque(h) + (h.etats.beni ? 2 : 0) - (h.etats.maudit ? 2 : 0))}. DD de ses pouvoirs : ${ddSorts(h)}`],
      ['Modificateurs :', CARACS.map((c) => `${NOMS[c].slice(0, 3)}. ${signe(h.mods[c])}`).join(', ')],
      ...(i.progression ? [['Emplacements :', sorts || 'aucun'] as [string, string]] : []),
      ...(h.concentration ? [['Concentration :', CARTES[h.concentration].nom] as [string, string]] : []),
      ...(h.resistances.length ? [['Moitié des dégâts :', h.resistances.map((t) => DEGATS[t]).join(', ')] as [string, string]] : []),
      ['Encore disponible :', [h.action && 'action', h.bonus && 'action bonus', h.mouvement && 'déplacement', h.reaction && 'réaction'].filter(Boolean).join(', ') || 'rien'],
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
    case 'esquive': return { titre: t(l, 'combat.pupitre.esquiver'), sous: action, alerte: refus(p, { type: 'esquive', heros: h.id }), lignes: [t(l, 'bulle.aide.esquive.texte')] }
    case 'rang': return { titre: t(l, h.rang === 'avant' ? 'combat.pupitre.reculer' : 'combat.pupitre.avancer'), sous: t(l, 'bulle.aide.jeton.sous.deplacement'), alerte: refus(p, { type: 'rang', heros: h.id }), lignes: [t(l, h.rang === 'avant' ? 'bulle.aide.rang.reculer.texte' : 'bulle.aide.rang.avancer.texte')] }
    case 'fouiller-avant': case 'fouiller-arriere': {
      const rang = nom === 'fouiller-avant' ? 'avant' : 'arriere'
      return { titre: t(l, rang === 'avant' ? 'bulle.aide.fouiller.avant' : 'bulle.aide.fouiller.arriere'), sous: action, alerte: refus(p, { type: 'fouiller', heros: h.id, rang }), lignes: [t(l, 'bulle.aide.fouiller.texte1'), t(l, 'bulle.aide.fouiller.texte2')] }
    }
    case 'fin': {
      const libres = p.heros.filter((x) => debout(x) && x.action).map((x) => x.nom)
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
      const x = RENCONTRES.find((y) => y.id === (genre === 'rencontre' ? id : r.rencontre))
      if (!x) return null
      return { titre: genre === 'rencontre' ? rencontreTraduite(x.id, niveauxDuGroupe(r), l).nom : t(l, 'bulle.difficulte', { nom: t(l, `difficulte.${id}` as Cle) }), lignes: [[t(l, 'bulle.pourGroupe'), troupe(composer(x, niveauxDuGroupe(r), genre === 'rencontre' ? r.difficulte : (id as Difficulte)), l)]] }
    }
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
    if (genre === 'aide') return bulleAide(id, v, l)
    const h = p.heros.find((x) => x.id === id)
    const m = p.monstres.find((x) => x.id === id)
    if (genre === 'figure' || genre === 'onglet') return h ? bulleHeros(p, h) : m ? bulleProfil(profilDe(m), m, p) : null
    const c = h ?? m
    if (genre === 'etat') return c?.etats[suite as Etat] ? { titre: majuscule(nomEtat(c, suite as Etat)), sous: c.nom, lignes: [expliquerEtat(p, c, suite as Etat)] } : null
    if (genre === 'carte' && h) {
      const enJeu = h.main.find((x) => x.uid === suite)
      const carte = suite === BASE ? baseDe(h) : enJeu && CARTES[enJeu.carte]
      return carte ? bulleCarte(p, h, carte, v.choisie === suite ? v.emplacement : undefined, l) : null
    }
    return null
  })()
  // Seules les infobulles `aide|`, `couvert|`, `zone|` et `carte|` sont traduites : les autres restent françaises, sans attribut.
  return b && html(b, ['aide', 'couvert', 'zone', 'carte'].includes(genre) ? r.langue : 'fr')
}

// ---------- Affichage ----------

const DELAI = 250
const MARGE = 8

/** Branche les infobulles sur la page. La fonction rendue est à appeler quand la page est redessinée. */
export function brancher(racine: HTMLElement, contenu: (cle: string) => string | null): () => void {
  const boite = Object.assign(document.createElement('div'), { id: 'bulle', role: 'tooltip', hidden: true })
  document.body.append(boite)
  let ancre: HTMLElement | null = null
  let cle = ''
  /** Fermée par un clic ou Échap : elle attend que la souris aille ailleurs. */
  let muette = ''
  let minuteur = 0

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

  // Au doigt, toucher agit déjà : pas d'infobulle qui resterait collée.
  racine.addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') viser(e, DELAI) })
  racine.addEventListener('pointerleave', () => { muette = ''; fermer() })
  racine.addEventListener('focusin', (e) => { if ((e.target as Element).matches(':focus-visible')) viser(e, DELAI) })
  racine.addEventListener('focusout', fermer)
  document.addEventListener('pointerdown', taire, true)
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

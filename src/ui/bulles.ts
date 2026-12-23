// Infobulles : ce que montre le survol à la souris, ou le focus au clavier, d'un élément marqué `data-bulle`.
// La clé dit de quoi il s'agit ; le contenu n'est calculé qu'au moment de l'afficher.
import { baseDe, CARTES, sortsConseilles } from '../moteur/cartes'
import { bonusAttaque, caActuelle, cibleReelle, ddSorts, debout, emplacementUtilise, EFFORT, EFFORT_MAX, mesures, nomEtat, profilDe, refus, refusCarte, typeDe } from '../moteur/combat'
import { CARACS, INFOS, NOMS } from '../moteur/fiches'
import { NOMS_TYPES, palierDe, composer, PROFILS, RENCONTRES, type Difficulte } from '../moteur/monstres'
import { ARMES, ARMURES } from '../moteur/armes'
import { OBJETS } from '../moteur/objets'
import { couvertDe, EFFET_COUVERT, effetZone, zoneDe, type Camp } from '../moteur/terrain'
import { DONS, donsDe, ESPECES, HISTORIQUES } from '../moteur/origines'
import type { Carte, Etat, EtatActif, Fiche, Heros, Monstre, Partie, ProfilMonstre } from '../moteur/types'
import { niveauxDuGroupe } from './accueil'
import { BASE, DEGATS, detailAttaque, particularites, TYPES, type VueCombat } from './combat'
import { esc, signe } from './html'
import type { Reglages } from './stockage'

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
interface Bulle { titre: string; sous?: string; alerte?: string | null; lignes: (string | [string, string])[] }

const html = ({ titre, sous, alerte, lignes }: Bulle) => `<strong class="titre-bulle">${esc(titre)}</strong>${sous ? `<span class="sous">${esc(sous)}</span>` : ''}${alerte ? `<span class="alerte-bulle">${esc(alerte)}</span>` : ''}${lignes.map((l) => `<span class="ligne">${typeof l === 'string' ? esc(l) : `<b>${esc(l[0])}</b> ${esc(l[1])}`}</span>`).join('')}`

const etatsDe = (p: Partie, c: Heros | Monstre) => (Object.keys(c.etats) as Etat[]).map((e): [string, string] => [`${majuscule(nomEtat(c, e))} :`, expliquerEtat(p, c, e)])

function bulleCarte(p: Partie, h: Heros, c: Carte, niveau?: number): Bulle {
  const m = mesures(h, c, niveau)
  const element = (t: Parameters<typeof esc>[0]) => (t && t !== 'arme' ? ` (${DEGATS[t as keyof typeof DEGATS]})` : '')
  const cout = emplacementUtilise(h, c, niveau)
  const portee = c.portee === 'melee' ? 'mêlée, depuis l’avant' : c.portee === 'souple' ? 'mêlée ou distance' : c.portee === 'distance' ? 'distance' : ''
  return {
    titre: c.nom, sous: `${TYPES[typeDe(h, c)]}${portee ? `, ${portee}` : ''}${c.srd ? `, ${c.emplacement ? `sort de niveau ${c.emplacement}` : 'sort mineur'}` : ''}`,
    alerte: c.type === 'reaction' ? null : refusCarte(p, h, c),
    lignes: [
      `${c.texte}${c.unique ? ' Une fois par combat.' : ''}`,
      ...(m.attaque ? [['Attaque :', `${signe(m.attaque.toucher)} pour toucher, ${m.attaque.nombre > 1 ? `${m.attaque.nombre} × ` : ''}${m.attaque.degats} dégâts${element(m.attaque.type)}`] as [string, string]] : []),
      ...(m.sauvegarde ? [['Sauvegarde :', `${NOMS[m.sauvegarde.carac]}, DD ${m.sauvegarde.dd}${m.sauvegarde.degats ? `. Ratée : ${m.sauvegarde.degats} dégâts${element(m.sauvegarde.type)}${m.sauvegarde.moitie ? ', réussie : moitié' : ''}` : ''}`] as [string, string]] : []),
      ...(m.auto ? [['Dégâts sans jet :', `${m.auto.degats}${element(m.auto.type)}`] as [string, string]] : []),
      ...(m.soin ? [[c.soin!.temporaire ? 'PV temporaires :' : c.soin!.partage ? 'PV à répartir :' : 'Soin :', m.soin >= 999 ? 'tous les PV' : `${m.soin} PV`] as [string, string]] : []),
      ...(m.epargne ? [['Dégâts évités :', `jusqu’à ${m.epargne}`] as [string, string]] : []),
      ...(c.type === 'reaction' ? ['Se joue pendant le tour des monstres, quand elle peut servir.'] : []),
      ...(c.concentration ? [`Concentration : un seul sort de ce genre à la fois, et une blessure peut le rompre.${h.concentration && h.concentration !== c.id ? ` Met fin à ${CARTES[h.concentration].nom}.` : ''}`] : []),
      ...(c.emplacement && cout !== null ? [cout < 0 ? 'Ne coûte pas d’emplacement.' : `Coûte un emplacement de niveau ${cout + 1} (reste ${h.emplacements[cout]}).`] : []),
    ],
  }
}

function bulleProfil(pr: ProfilMonstre, m?: Monstre, p?: Partie): Bulle {
  const visee = m && p && m.intention ? cibleReelle(p, m) : undefined
  const annoncee = visee && m?.intention?.attaque
  return {
    titre: m?.nom ?? pr.nom, sous: `${NOMS_TYPES[pr.type]} de puissance ${pr.fp}. ${m ? `${m.pv}/${m.pvMax}` : pr.pv} PV, CA ${m ? caActuelle(m) : pr.ca}`,
    lignes: [
      ...(m && p ? etatsDe(p, m) : []),
      ...pr.attaques.map((a, i): string | [string, string] => (i === annoncee ? ['Prochain coup :', detailAttaque(a)] : detailAttaque(a))),
      ...(pr.attaques.length ? [] : ['N’a pas d’attaque.']),
      ...particularites(pr, m?.volontes),
      `Sauvegardes : ${CARACS.map((c) => `${NOMS[c].slice(0, 3)}. ${signe(pr.sauvegardes[c])}`).join(', ')}`,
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

function bulleFiche(f: Fiche): Bulle {
  const i = INFOS[f.classe]
  const sorts = i.progression ? (f.sorts ?? sortsConseilles(f.classe, f.niveau)) : []
  const noms = (l: string[]) => (l.length > 8 ? `${l.slice(0, 8).join(', ')} et ${l.length - 8} autres` : l.join(', '))
  const equipement = [f.arme && ARMES[f.arme].nom, f.armure && ARMURES[f.armure].nom, f.bouclier && 'Bouclier', ...(f.objets ?? []).map((id) => OBJETS[id].nom)].filter((x) => !!x) as string[]
  return {
    titre: f.nom, sous: `${i.nom} de niveau ${f.niveau}${f.niveau >= 3 ? ` (${i.sousClasse.nom})` : ''}. ${f.pv}/${f.pvMax} PV, CA ${f.ca}`,
    lignes: [
      ['Modificateurs :', CARACS.map((c) => `${NOMS[c].slice(0, 3)}. ${signe(f.mods[c])}`).join(', ')],
      ...(f.espece ? [['Espèce :', ESPECES[f.espece].nom] as [string, string]] : []), ...(f.historique ? [['Historique :', HISTORIQUES[f.historique].nom] as [string, string]] : []),
      ...(donsDe(f).length ? [['Dons :', donsDe(f).map((d) => DONS[d].nom).join(', ')] as [string, string]] : []),
      ...(equipement.length ? [['Équipement :', noms(equipement)] as [string, string]] : []), ...(sorts.length ? [['Sorts :', noms(sorts.map((s) => CARTES[s].nom))] as [string, string]] : []),
    ],
  }
}

const troupe = (l: string[]) => [...new Set(l)].map((id) => `${l.filter((x) => x === id).length} × ${PROFILS[id].nom}`).join(', ')

/** Commandes et repères du combat. */
function bulleAide(nom: string, v: VueCombat): Bulle | null {
  const p = v.partie
  const h = p.heros.find((x) => x.id === v.actif)!
  const reste = (l: number[]) => (l.length ? [...l].sort((a, b) => a - b).join(', ') : 'toutes : le paquet vient d’être mélangé')
  const pret = (oui: boolean) => (oui ? null : 'Déjà utilisé cette manche.')
  switch (nom) {
    case 'esquive': return { titre: 'Esquiver', sous: 'Action', alerte: refus(p, { type: 'esquive', heros: h.id }), lignes: ['Jusqu’à la prochaine manche, les attaques contre ce héros ont un désavantage.'] }
    case 'rang': return { titre: h.rang === 'avant' ? 'Reculer' : 'Avancer', sous: 'Déplacement', alerte: refus(p, { type: 'rang', heros: h.id }), lignes: [h.rang === 'avant' ? 'Passe à l’arrière, hors de portée de la mêlée tant qu’un héros tient l’avant. Un monstre au contact peut frapper au passage.' : 'Passe à l’avant, pour frapper en mêlée et couvrir l’arrière.'] }
    case 'fouiller-avant': case 'fouiller-arriere': {
      const rang = nom === 'fouiller-avant' ? 'avant' : 'arriere'
      return { titre: `Fouiller ${rang === 'avant' ? 'l’avant' : 'l’arrière'}`, sous: 'Action', alerte: refus(p, { type: 'fouiller', heros: h.id, rang }), lignes: ['Carte du destin + modificateur de Sagesse : à 12 ou plus, un piège caché sur ce rang est trouvé et désamorcé.', 'Sinon, « rien trouvé » : on ne sait pas si le piège est ailleurs ou si le jet a échoué. Sans piège, l’action est dépensée pour rien.'] }
    }
    case 'fin': return { titre: 'Finir la manche', lignes: ['Les monstres portent les coups annoncés, puis chaque héros récupère ses actions et pioche 2 cartes.', ...(p.heros.some((x) => debout(x) && x.action) ? [`Action encore disponible : ${p.heros.filter((x) => debout(x) && x.action).map((x) => x.nom).join(', ')}.`] : [])] }
    case 'action': return { titre: 'Action', alerte: pret(h.action), lignes: ['Une par manche : attaquer, lancer la plupart des sorts ou esquiver.'] }
    case 'bonus': return { titre: 'Action bonus', alerte: pret(h.bonus), lignes: ['Une par manche, en plus de l’action, pour les cartes « Action bonus ».'] }
    case 'mouvement': return { titre: 'Déplacement', alerte: pret(h.mouvement), lignes: ['Un par manche : passer de l’avant à l’arrière, ou l’inverse.'] }
    case 'reaction': return { titre: 'Réaction', alerte: pret(h.reaction), lignes: ['Une par manche, pendant le tour des monstres, pour les cartes « Réaction ».'] }
    case 'auto': return { titre: 'Réactions automatiques', lignes: ['Le héros réagit seul quand sa carte épargne assez de PV ou évite une chute. Sinon il garde sa carte.'] }
    case 'destin-heros': case 'destin-monstres': return { titre: nom === 'destin-heros' ? 'Destin du groupe' : 'Destin des monstres', lignes: ['Vingt cartes, de 1 à 20, remplacent le dé. Le paquet est mélangé quand il est vide.', ['Restent :', reste(nom === 'destin-heros' ? p.destin.heros : p.destin.monstres)]] }
    case 'effort': return { titre: 'Sacrifier une carte', lignes: [`Défausse cette carte pour donner +${EFFORT} à l’attaque, ou au DD du sort. ${EFFORT_MAX} cartes au plus.`] }
    case 'avant': return { titre: 'Avant', lignes: ['Frappe en mêlée et la subit. Tirer d’ici face à un ennemi au contact donne un désavantage.'] }
    case 'arriere': return { titre: 'Arrière', lignes: ['Hors de portée de la mêlée tant que quelqu’un du même camp tient l’avant.'] }
    case 'vitesse': return { titre: 'Vitesse des animations', lignes: ['Passe de normale à rapide, et inversement.'] }
  }
  return null
}

/** Contenu de l'infobulle d'une clé, ou null s'il n'y a rien à dire. */
export function bulle(cle: string, v: VueCombat | null, r: Reglages): string | null {
  // Une même chose affichée à deux endroits a deux clés : l'infobulle reste près de celle que l'on survole.
  const [genre, id = '', suite = ''] = cle.split('|')
  const b = ((): Bulle | null => {
    if (genre === 'profil' || genre === 'troupe') return PROFILS[id] ? bulleProfil(PROFILS[id]) : null
    if (genre === 'fiche') { const f = r.fiches.find((x) => x.id === id); return f ? bulleFiche(f) : null }
    if (genre === 'rencontre' || genre === 'difficulte') {
      const x = RENCONTRES.find((y) => y.id === (genre === 'rencontre' ? id : r.rencontre))
      if (!x) return null
      return { titre: genre === 'rencontre' ? palierDe(x, niveauxDuGroupe(r)).nom : `Difficulté ${id}`, lignes: [['Pour ce groupe :', troupe(composer(x, niveauxDuGroupe(r), genre === 'rencontre' ? r.difficulte : (id as Difficulte)))]] }
    }
    if (genre === 'terrain') return { titre: 'Terrain', lignes: [`Couvert : ${EFFET_COUVERT}`, 'Zone dangereuse : à la fin de chaque manche, les combattants d’un rang en feu, de braises ou de ronces perdent quelques PV.', 'Le couvert reste sur son rang. Une zone dangereuse tirée au sort change de rang à chaque manche, de l’avant à l’arrière du même camp, puis inversement.'] }
    if (!v) return null
    const p = v.partie
    if (genre === 'couvert') {
      const rang = suite === 'avant' ? 'avant' : 'arriere'
      const couvert = couvertDe(p, { camp: id as Camp, rang })
      return couvert ? { titre: couvert.nom, sous: `${id === 'heros' ? 'Groupe' : 'Monstres'}, ${rang === 'avant' ? 'avant' : 'arrière'}`, lignes: [EFFET_COUVERT] } : null
    }
    if (genre === 'zone') {
      const rang = suite === 'avant' ? 'avant' : 'arriere'
      const zone = zoneDe(p, { camp: id as Camp, rang })
      return zone ? { titre: zone.etiquette, sous: `${id === 'heros' ? 'Groupe' : 'Monstres'}, ${rang === 'avant' ? 'avant' : 'arrière'}`, lignes: [effetZone(zone, !!p.terrain?.dangerMobile)] } : null
    }
    if (genre === 'aide') return bulleAide(id, v)
    const h = p.heros.find((x) => x.id === id)
    const m = p.monstres.find((x) => x.id === id)
    if (genre === 'figure' || genre === 'onglet') return h ? bulleHeros(p, h) : m ? bulleProfil(profilDe(m), m, p) : null
    const c = h ?? m
    if (genre === 'etat') return c?.etats[suite as Etat] ? { titre: majuscule(nomEtat(c, suite as Etat)), sous: c.nom, lignes: [expliquerEtat(p, c, suite as Etat)] } : null
    if (genre === 'carte' && h) {
      const enJeu = h.main.find((x) => x.uid === suite)
      const carte = suite === BASE ? baseDe(h) : enJeu && CARTES[enJeu.carte]
      return carte ? bulleCarte(p, h, carte, v.choisie === suite ? v.emplacement : undefined) : null
    }
    return null
  })()
  return b && html(b)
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

// Le créateur de héros : un écran en cinq étapes, tout prérempli. `agirCreateur` est une fonction pure (un clic donne un nouvel état) ; le branchement sur la page est dans `main.ts`.
// La fiche et le paquet montrés sont ceux du jeu : ils sortent de `ficheDe`, jamais d'un calcul fait ici.
import { ARMES, ARMURES, caArmure } from '../moteur/armes'
import { BASES, baseDe, CARTES, paquetDe, PERSO_MAX, sortsDeClasse } from '../moteur/cartes'
import { sortsMax } from '../moteur/classes'
import {
  aDeuxMains, armesConseillees, ARMURES_CLASSE, basculerSort, bouclierPossible, caracsPermises, cartesDeClasse, changer, choisirStyle, choixDepart, compteDansCa, departClasse, difference, donDonne, donHumain, DONS_ORIGINE, donsLibres,
  ficheDe, objetPossible, repartitionDe, sortsPris, type Choix,
} from '../moteur/createur'
import { CARACS, CLASSES, INFOS, lanceur, maitrise, NIVEAU_MAX } from '../moteur/fiches'
import { OBJETS } from '../moteur/objets'
import { DONS, ESPECES, HISTORIQUES } from '../moteur/origines'
import type { Carac, Carte, Classe, Fiche } from '../moteur/types'
import { barreMenu, pied } from './accueil'
import { balisesFr, esc, icone, signe } from './html'
import { nomCarac, nomCarteMarque, nomClasse, nomEspece, nomHeros, nomSousClasse, nomSrd } from './noms'
import { nb, t, type Cle, type Langue } from './textes'
import { descriptionBase, descriptionObjet, texteCarteMarque, texteDon, texteEspece } from './textes-cartes'

export const ETAPES = ['classe', 'origine', 'forces', 'equipement', 'paquet'] as const

/** Pourquoi un clic n'a rien changé. */
type Refus = 'sorts' | 'garder' | 'echange' | 'bouclier'
export interface EtatCreateur {
  choix: Choix
  etape: number
  /** La première caractéristique d'un échange. */
  carac: Carac | null
  toutesArmes: boolean
  donsOuverts: boolean
  cherche: string
  vue: 'sorts' | 'classe'
  /** Sur petit écran, le paquet est replié. */
  ouvert: boolean
  /** Ce que le dernier choix a changé dans le paquet. */
  avis: { entrent: string[]; sortent: string[]; base?: true } | null
  refus: Refus | null
}

export const nouveauCreateur = (choix: Choix = choixDepart()): EtatCreateur => ({ choix, etape: 0, carac: null, toutesArmes: false, donsOuverts: false, cherche: '', vue: 'sorts', ouvert: false, avis: null, refus: null })

const famille = (espece: string) => espece.split('-')[0]
const FAMILLES: [string, string][] = [['humain', 'person'], ['elfe', 'bow-arrow'], ['nain', 'dwarf-face'], ['halfelin', 'clover'], ['drakeide', 'dragon-head'], ['gnome', 'pointy-hat'], ['goliath', 'strong'], ['orc', 'orc-head'], ['tieffelin', 'diablo-skull']]
const ICONES_HISTORIQUES: Record<string, string> = { acolyte: 'prayer', criminel: 'hood', sage: 'spell-book', soldat: 'crossed-swords' }

/** L'état après un clic : `q` dit ce que l'on règle, `id` la valeur choisie. Une demande inconnue ou impossible ne change pas les choix. */
export function agirCreateur(e: EtatCreateur, q: string, id = ''): EtatCreateur {
  const c = e.choix
  /** Applique un choix et retient ce qu'il change dans le paquet. */
  const avec = (suite: Choix, plus: Partial<EtatCreateur> = {}): EtatCreateur => {
    const d = difference(c, suite)
    const base = baseDe(ficheDe(c)).nom !== baseDe(ficheDe(suite)).nom
    return { ...e, choix: suite, refus: null, avis: d.entrent.length || d.sortent.length || base ? { ...d, ...(base && { base }) } : null, ...plus }
  }
  const mettre = (plus: Partial<Choix>, ecran: Partial<EtatCreateur> = {}) => avec(changer(c, plus), ecran)
  const refuser = (refus: Refus): EtatCreateur => ({ ...e, refus })
  const carac = CARACS.includes(id as Carac) ? (id as Carac) : null
  switch (q) {
    case 'etape': return ETAPES[Number(id)] ? { ...e, etape: Number(id), carac: null, refus: null, avis: null } : e
    case 'classe': return !CLASSES.includes(id as Classe) || id === c.classe ? e : { ...e, choix: changer(c, departClasse(id as Classe)), avis: null, refus: null, toutesArmes: false, vue: 'sorts' }
    case 'style': return ['0', '1', '2'].includes(id) ? avec(choisirStyle(c, Number(id))) : e
    case 'niveau': {
      const niveau = c.niveau + (id === 'moins' ? -1 : 1)
      if (niveau < 1 || niveau > NIVEAU_MAX) return e
      return mettre({ niveau })
    }
    case 'famille': return famille(c.espece) === id ? e : mettre({ espece: Object.keys(ESPECES).find((x) => famille(x) === id) ?? c.espece })
    case 'espece': return Object.hasOwn(ESPECES, id) ? mettre({ espece: id }) : e
    case 'donHumain': return DONS_ORIGINE.includes(id) ? mettre({ donHumain: id }) : e
    case 'historique': return id === 'mesure' || Object.hasOwn(HISTORIQUES, id) ? (id === c.historique ? e : mettre({ historique: id, bonus: null })) : e
    case 'donMesure': return DONS_ORIGINE.includes(id) ? mettre({ donMesure: id }) : e
    case 'deux': case 'un': {
      if (!carac || !caracsPermises(c.historique).includes(carac)) return e
      const { bonus } = repartitionDe(c)
      // La même des deux côtés : elles échangent leurs places.
      const autre = q === 'deux' ? 'un' : 'deux'
      return mettre({ bonus: { ...bonus, ...(bonus[autre] === carac && { [autre]: bonus[q] }), [q]: carac } })
    }
    case 'don': return donsLibres(c).includes(id) ? mettre({ dons: c.dons.includes(id) ? c.dons.filter((x) => x !== id) : [...c.dons, id] }) : e
    case 'dons-voir': return { ...e, donsOuverts: !e.donsOuverts }
    case 'carac': {
      if (!carac) return e
      if (!e.carac) return { ...e, carac }
      if (e.carac === carac) return { ...e, carac: null }
      const { scores, bonus } = repartitionDe(c)
      // Les bonus restent où ils étaient : seules les deux valeurs changent de place.
      return mettre({ bonus, scores: { ...scores, [carac]: scores[e.carac], [e.carac]: scores[carac] } }, { carac: null })
    }
    case 'forces-conseil': return mettre({ scores: null, bonus: null }, { carac: null })
    case 'arme': return !id || Object.hasOwn(ARMES, id) ? mettre({ arme: id }) : e
    case 'armes-toutes': return { ...e, toutesArmes: !e.toutesArmes }
    case 'armure': return !id ? mettre({ armure: '', bouclier: false }) : ARMURES_CLASSE[c.classe].includes(id) ? mettre({ armure: id }) : e
    case 'bouclier': return !bouclierPossible(c) ? e : aDeuxMains(c) ? refuser('bouclier') : mettre({ bouclier: !c.bouclier })
    case 'objet': return Object.hasOwn(OBJETS, id) && objetPossible(c, id) ? mettre({ objets: [...c.objets, id] }, { cherche: '' }) : e
    case 'objet-oter': return c.objets.includes(id) ? mettre({ objets: c.objets.filter((_, k) => k !== c.objets.lastIndexOf(id)) }) : e
    case 'vue': return id === 'sorts' || id === 'classe' ? { ...e, vue: id, refus: null } : e
    case 'sort': {
      if (!sortsDeClasse(c.classe, c.niveau).some((x) => x.id === id)) return e
      const pris = sortsPris(c)
      return !pris.includes(id) && pris.length >= sortsMax(c.classe, c.niveau) ? refuser('sorts') : avec(basculerSort(c, id))
    }
    case 'sorts-conseil': return mettre({ sorts: null })
    case 'garder': {
      const x = cartesDeClasse(c).gardees.find((y) => y.carte.id === id)
      return !x ? e : x.choix ? avec(x.choix) : refuser('garder')
    }
    case 'prendre': {
      const x = cartesDeClasse(c).avenir.find((y) => y.carte.id === id)
      return !x ? e : x.choix ? avec(x.choix) : refuser(x.prise ? 'garder' : 'echange')
    }
    case 'paquet-voir': return { ...e, ouvert: !e.ouvert }
    default: return e
  }
}

// ---------- Affichage ----------

const sansAccent = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const debutHaut = (s: string) => s.replace(/^./, (x) => x.toUpperCase())
const nomFr = (c: Carte, l: Langue) => balisesFr(esc(nomCarteMarque(c, l)), l)
const texteFr = (c: Carte, l: Langue) => balisesFr(esc(texteCarteMarque(c, l)), l)
const fenetre = (nom: string) => `<span class="cr-vitre">${icone(nom)}</span>`

/** Un bouton de choix. `allume` absent : un bouton simple, sans état. */
const bouton = (q: string, id: string, contenu: string, o: { allume?: boolean; classe?: string; bloque?: boolean; nom?: string } = {}) =>
  `<button type="button"${o.classe ? ` class="${o.classe}"` : ''} data-a="cr" data-q="${q}" data-id="${esc(id)}" data-cle="cr-${q}-${esc(id)}"${o.allume === undefined ? '' : ` aria-pressed="${o.allume}"`}${o.bloque ? ' aria-disabled="true"' : ''}${o.nom ? ` aria-label="${esc(o.nom)}"` : ''}>${contenu}</button>`

/**
 * Un groupe de boutons : un seul arrêt de Tab (le choix en cours, sinon le premier), puis les flèches vont de l'un à l'autre.
 * Sans cela, il faudrait des dizaines de Tab pour traverser une étape.
 */
function groupe(classe: string, nom: string, boutons: string[]): string {
  const ancre = Math.max(0, boutons.findIndex((b) => b.includes('aria-pressed="true"')))
  return `<div class="${classe}" role="group" aria-label="${esc(nom)}">${boutons.map((b, k) => (k === ancre ? b : b.replace('<button ', '<button tabindex="-1" '))).join('')}</div>`
}

function vueClasse(e: EtatCreateur, l: Langue): string {
  const c = e.choix
  const i = INFOS[c.classe]
  const rang = t(l, i.rang === 'avant' ? 'createur.avant' : 'createur.arriere')
  const style = (k: number) => {
    const cle = k ? `createur.style.${c.classe}.${k}` : 'createur.style.0'
    return bouton('style', String(k), `<b>${t(l, cle as Cle)}</b><span>${t(l, `${cle}.texte` as Cle)}</span>`, { allume: c.style === k })
  }
  return `<h2 tabindex="-1">${t(l, 'createur.classe.question')}</h2>
    ${groupe('cr-grille cr-classes', t(l, 'createur.etape.classe'), CLASSES.map((x) => bouton('classe', x, `${fenetre(INFOS[x].icone)}<strong>${esc(nomClasse(x, l))}</strong>`, { allume: x === c.classe, classe: 'cr-carte cr-petit' })))}
    <div class="cr-volet"><p><b>${esc(nomClasse(c.classe, l))}.</b> ${t(l, `createur.phrase.${c.classe}`)} <em>${t(l, lanceur(c.classe) ? 'createur.avecSorts' : 'createur.sansSorts', { rang })}</em></p>
    <h3>${t(l, 'createur.style.titre')}</h3>${groupe('cr-trio', t(l, 'createur.style.titre'), [0, 1, 2].map(style))}</div>
    <p class="cr-feuille">${t(l, 'createur.feuille')} <button type="button" class="lien" data-a="importer" data-cle="cr-importer">${t(l, 'groupe.importer')}</button> <button type="button" class="lien" data-a="creer-main" data-cle="cr-main">${t(l, 'createur.main')}</button></p>`
}

function vueOrigine(e: EtatCreateur, l: Langue): string {
  const c = e.choix
  const espece = ESPECES[c.espece]
  const lignees = Object.keys(ESPECES).filter((x) => famille(x) === famille(c.espece))
  const cartes = (espece.cartes ?? []).map((id) => CARTES[id]).filter((x) => x.niveau <= c.niveau)
  const nomLignee = (id: string) => (l === 'en' ? ESPECES[id].lignee! : debutHaut(ESPECES[id].nom.replace(/^(Drakéide, |Goliath, |Elfe, |Elfe |Tieffelin |Gnome )/, '')))
  // L'espèce se lit ici : le PV par niveau du nain est déjà compté, et le don de l'humain se choisit juste dessous.
  const texte = texteEspece(c.espece, l).replace(/ \([^)]*PV maximum\)| \([^)]*HP[^)]*\)/, '').replace(/ à choisir plus bas| to choose below/, '')
  const puces = (q: string, nom: string, ids: readonly string[], pris: string, texteDe: (id: string) => string) => groupe('cr-puces', nom, ids.map((id) => bouton(q, id, esc(texteDe(id)), { allume: id === pris })))
  const nomDon = (id: string) => nomSrdDon(id, l)
  const mesure = c.historique === 'mesure'
  const { bonus } = repartitionDe(c)
  const historique = (id: string) => {
    const moi = id === c.historique
    const b = moi ? bonus : repartitionDe({ ...c, historique: id, bonus: null }).bonus
    const don = HISTORIQUES[id].don
    return bouton('historique', id, `${fenetre(ICONES_HISTORIQUES[id])}<strong>${esc(nomSrd(HISTORIQUES[id], l))}</strong><small>${t(l, 'createur.bonus', { deux: nomCarac(b.deux, l), un: nomCarac(b.un, l) })}</small><span><b>${t(l, 'createur.don', { nom: esc(nomDon(don)) })}</b> ${esc(texteDuDon(don, l))}</span>`, { allume: moi, classe: 'cr-carte cr-rang' })
  }
  const libres = donsLibres(c)
  const pris = c.dons.filter((d) => libres.includes(d)).length
  return `<h2 tabindex="-1">${t(l, 'createur.origine.question')}</h2>
    <h3>${t(l, 'createur.espece')}</h3>
    ${groupe('cr-grille cr-especes', t(l, 'createur.espece'), FAMILLES.map(([id, ic]) => bouton('famille', id, `${fenetre(ic)}<strong>${t(l, `createur.espece.${id}` as Cle)}</strong>`, { allume: famille(c.espece) === id, classe: 'cr-carte cr-petit' })))}
    <div class="cr-volet"><p><b>${esc(nomEspece(espece, l))}.</b> ${esc(texte)} <em>${cartes.length ? t(l, 'createur.ajoute', { cartes: cartes.map((x) => nomFr(x, l)).join(', ') }) : espece.cartes ? t(l, 'createur.ajoute.rien') : ''}</em></p>
    ${lignees.length > 1 ? puces('espece', t(l, 'createur.lignee'), lignees, c.espece, nomLignee) : ''}
    ${c.espece === 'humain' ? `<p><b>${t(l, 'createur.donHumain')}.</b> ${esc(texteDuDon(donHumain(c), l))}</p>${puces('donHumain', t(l, 'createur.donHumain'), DONS_ORIGINE.filter((d) => d !== donDonne(c)), donHumain(c), nomDon)}` : ''}</div>
    <h3>${t(l, 'createur.historique')}</h3>
    ${groupe('cr-grille cr-larges', t(l, 'createur.historique'), [...Object.keys(HISTORIQUES).map(historique), bouton('historique', 'mesure', `${fenetre('up-card')}<strong>${t(l, 'createur.mesure')}</strong><small>${t(l, 'createur.mesure.bonus')}</small><span>${t(l, 'createur.mesure.texte')}</span>`, { allume: mesure, classe: 'cr-carte cr-rang' })])}
    <div class="cr-volet cr-bonus"><p><b>${t(l, 'createur.deux')}</b></p>${puces('deux', t(l, 'createur.deux'), caracsPermises(c.historique), bonus.deux, (x) => nomCarac(x as Carac, l))}
    <p><b>${t(l, 'createur.un')}</b></p>${puces('un', t(l, 'createur.un'), caracsPermises(c.historique), bonus.un, (x) => nomCarac(x as Carac, l))}
    ${mesure ? `<p><b>${t(l, 'createur.mesure.don')}</b></p><div>${puces('donMesure', t(l, 'createur.mesure.don'), DONS_ORIGINE, c.donMesure, nomDon)}<p class="cr-sous">${esc(texteDuDon(c.donMesure, l))}</p></div>` : ''}</div>
    <p><button type="button" class="lien" data-a="cr" data-q="dons-voir" data-id="" data-cle="cr-dons-voir" aria-expanded="${e.donsOuverts}">${nb(l, pris, 'createur.dons')}</button></p>
    ${e.donsOuverts ? groupe('cr-grille cr-larges', t(l, 'fiche.dons'), libres.map((d) => bouton('don', d, `<strong>${esc(nomDon(d))}</strong><span>${esc(texteDuDon(d, l))}</span>`, { allume: c.dons.includes(d), classe: 'cr-carte' }))) : ''}`
}
/** La CA et le reste sont déjà comptés : la fiche n'est pas à corriger. */
const texteDuDon = (id: string, l: Langue) => texteDon(id, l).replace(/, (à compter dans la fiche|to count on the sheet)/, '')
/** « Initié à la magie » existe en trois versions : en anglais, le nom du SRD est le même, la liste de sorts le précise. */
const LISTES_EN: Record<string, string> = { 'initie-clerc': 'Cleric', 'initie-druide': 'Druid', 'initie-magicien': 'Wizard' }
const nomSrdDon = (id: string, l: Langue) => `${nomSrd(DONS[id], l)}${l === 'en' && LISTES_EN[id] ? ` (${LISTES_EN[id]})` : ''}`

function vueForces(e: EtatCreateur, f: Fiche, l: Langue): string {
  const c = e.choix
  const i = INFOS[c.classe]
  const { scores, bonus } = repartitionDe(c)
  const roles = (x: Carac) => debutHaut([
    x === f.attaque && (i.armes ? 'attaque' : 'attaqueSorts'), x === i.magie && 'sorts', x === 'con' && 'pv', compteDansCa(c, x) && 'ca', i.sauvegardes.includes(x) && 'sauvegarde',
  ].filter((r) => !!r).map((r) => t(l, `createur.role.${r}` as Cle)).join(', ') || t(l, 'createur.role.rien'))
  const force = (x: Carac) => {
    const plus = x === bonus.deux ? 2 : x === bonus.un ? 1 : 0
    return bouton('carac', x, `<strong>${nomCarac(x, l)}</strong><b class="cr-mod">${signe(f.mods[x])}</b><small>${t(l, plus ? 'createur.valeur.bonus' : 'createur.valeur', { n: scores[x], bonus: plus })}</small><span>${roles(x)}</span>`, { allume: e.carac === x, classe: 'cr-carte cr-force' })
  }
  return `<div class="cr-ligne"><h2 tabindex="-1">${t(l, 'createur.forces.question')}</h2><button type="button" class="secondaire" data-a="cr" data-q="forces-conseil" data-id="" data-cle="cr-forces-conseil">${t(l, 'createur.forces.conseil')}</button></div>
    <p role="status">${e.carac ? t(l, 'createur.forces.echange', { carac: nomCarac(e.carac, l) }) : t(l, 'createur.forces.aide')}</p>
    ${groupe('cr-grille cr-forces', t(l, 'createur.etape.forces'), CARACS.map(force))}`
}

/** Les objets trouvés, sous le champ de recherche : refaits seuls pendant la frappe, pour ne pas perdre le curseur. */
export function vueObjetsTrouves(e: EtatCreateur, l: Langue): string {
  const q = sansAccent(e.cherche.trim())
  if (q.length < 2) return ''
  const trouves = Object.entries(OBJETS).filter(([id, o]) => sansAccent(nomSrd(o, l)).includes(q) && objetPossible(e.choix, id)).slice(0, 8)
  if (!trouves.length) return `<p>${t(l, 'createur.objets.aucun')}</p>`
  return groupe('cr-grille cr-larges', t(l, 'createur.objets'), trouves.map(([id, o]) => bouton('objet', id, `<strong>${esc(nomSrd(o, l))}</strong><span>${esc(descriptionObjet(id, l))}</span>`, { classe: 'cr-carte' })))
}

function vueEquipement(e: EtatCreateur, f: Fiche, l: Langue): string {
  const c = e.choix
  const i = INFOS[c.classe]
  const ids = armesConseillees(c.classe)
  // Une arme choisie dans la liste complète reste visible quand la liste se replie.
  const montrees = e.toutesArmes ? Object.keys(ARMES) : c.arme && !ids.includes(c.arme) ? [...ids, c.arme] : ids
  const nombre = (x: number) => (l === 'fr' ? String(x).replace('.', ',') : String(x))
  const arme = (id: string) => {
    const a = ARMES[id]
    const essai = { classe: c.classe, arme: id, bouclier: f.bouclier && !aDeuxMains({ arme: id }) }
    const des = i.armes ? baseDe(essai).attaque!.des : a.des
    // « Nom : c'est l'attaque de base. Mêlée. » est déjà dit au-dessus : on garde la suite.
    const texte = i.armes ? descriptionBase(essai, l).split(/(?<=\.) /).slice(2).join(' ') : t(l, 'createur.arme.lanceur')
    return bouton('arme', id, `${fenetre(a.icone)}<strong>${esc(nomSrd(a, l))}</strong><small>${t(l, 'createur.arme.infos', { portee: t(l, `createur.portee.${a.portee}`), des: nombre(des) })}</small><span>${esc(texte)}</span>`, { allume: c.arme === id, classe: 'cr-carte cr-rang' })
  }
  const base = BASES[c.classe]
  const sienne = bouton('arme', '', `${fenetre(base.icone)}<strong>${t(l, i.armes ? 'createur.arme.classe' : 'createur.arme.sorts')}</strong><small>${nomFr(base, l)}</small><span>${texteFr(base, l)}</span>`, { allume: !c.arme, classe: 'cr-carte cr-rang' })
  const armures = ARMURES_CLASSE[c.classe]
  const avecDefense = Number(!!f.dons?.includes('defense'))
  const caDe = (armure: string, bouclier = c.bouclier) => (armure ? caArmure(armure, f.mods.dex, bouclier && !aDeuxMains(c)) + avecDefense : ficheDe({ ...c, armure: '', bouclier: false, objets: [] }).ca)
  const puce = (q: string, id: string, nom: string, ca: string, allume: boolean, bloque = false) => bouton(q, id, `${esc(nom)} <b>${ca}</b>`, { allume, bloque })
  const comptes = new Map<string, number>()
  for (const id of c.objets) comptes.set(id, (comptes.get(id) ?? 0) + 1)
  return `<div class="cr-ligne"><h2 tabindex="-1">${t(l, 'createur.equipement.question')}</h2><button type="button" class="secondaire" data-a="cr" data-q="armes-toutes" data-id="" data-cle="cr-armes-toutes" aria-pressed="${e.toutesArmes}">${e.toutesArmes ? t(l, 'createur.armes.conseil') : t(l, 'createur.armes.toutes', { n: Object.keys(ARMES).length })}</button></div>
    <h3>${t(l, 'createur.arme')}</h3>
    ${groupe('cr-grille cr-larges', t(l, 'createur.arme'), [sienne, ...montrees.map(arme)])}
    <h3>${t(l, 'createur.armure')}</h3>
    ${armures.length ? groupe('cr-puces', t(l, 'createur.armure'), [
      puce('armure', '', t(l, 'createur.armure.classe'), t(l, 'createur.armure.ca', { n: caDe('') }), !c.armure),
      ...armures.map((id) => puce('armure', id, nomSrd(ARMURES[id], l), t(l, 'createur.armure.ca', { n: caDe(id) }), c.armure === id)),
    ]) : `<p>${t(l, 'createur.armure.sans')}</p>`}
    ${bouclierPossible(c) ? groupe('cr-puces', t(l, 'createur.bouclier'), [puce('bouclier', '', t(l, 'createur.bouclier'), t(l, 'createur.armure.ca', { n: '+2' }), c.bouclier, aDeuxMains(c))]) : ''}
    ${bouclierPossible(c) && aDeuxMains(c) ? `<p>${t(l, 'createur.refus.bouclier')}</p>` : ''}
    <h3>${t(l, 'createur.objets')}</h3>
    ${comptes.size ? groupe('cr-puces', t(l, 'createur.objets.portes'), [...comptes].map(([id, n]) => bouton('objet-oter', id, `${esc(nomSrd(OBJETS[id], l))}${n > 1 ? ` × ${n}` : ''} <b aria-hidden="true">✕</b>`, { nom: t(l, 'retirer.nom', { nom: nomSrd(OBJETS[id], l) }), classe: 'cr-porte' }))) : ''}
    <label class="cr-quete"><span>${t(l, 'createur.objets.chercher')}</span><input type="search" id="cr-cherche" data-cle="cr-cherche" value="${esc(e.cherche)}" autocomplete="off"></label>
    <div id="cr-trouves" aria-live="polite">${vueObjetsTrouves(e, l)}</div>`
}

/** Une carte du jeu à choisir : son type, son dessin, son nom, son texte, et ce qu'un clic ferait. */
function carteAChoisir(q: string, c: Carte, l: Langue, o: { dedans: boolean; etat: string; bloque?: boolean }): string {
  return bouton(q, c.id, `<small>${t(l, `createur.type.${c.type}` as Cle)}${c.copies > 1 ? ` × ${c.copies}` : ''}</small>${fenetre(c.icone)}<strong>${nomFr(c, l)}</strong><span>${texteFr(c, l)}${c.concentration ? t(l, 'fiche.sorts.concentration') : ''}</span><b class="cr-etat">${o.etat}</b>`, { allume: o.dedans, classe: 'cr-carte cr-sort', bloque: o.bloque })
}

function vuePaquet(e: EtatCreateur, l: Langue): string {
  const c = e.choix
  const magie = lanceur(c.classe)
  const enSorts = magie && e.vue === 'sorts'
  const pris = magie ? sortsPris(c) : []
  const max = sortsMax(c.classe, c.niveau)
  let corps = ''
  if (enSorts) {
    const liste = sortsDeClasse(c.classe, c.niveau)
    const plein = pris.length >= max
    corps = `<div class="cr-ligne"><p>${t(l, 'createur.sorts.aide')}</p><button type="button" class="secondaire" data-a="cr" data-q="sorts-conseil" data-id="" data-cle="cr-sorts-conseil">${t(l, 'createur.sorts.conseil')}</button></div>
      ${[...new Set(liste.map((x) => x.emplacement))].map((n) => {
        const titre = n ? t(l, 'createur.sorts.niveau', { n }) : t(l, 'createur.sorts.mineurs')
        return `<h3>${titre}</h3>${groupe('cr-grille cr-jeu', titre, liste.filter((x) => x.emplacement === n).map((x) => {
          const dedans = pris.includes(x.id)
          return carteAChoisir('sort', { ...x, copies: 1 }, l, { dedans, etat: t(l, dedans ? 'createur.etat.dedans' : plein ? 'createur.etat.plein' : 'createur.etat.ajouter'), bloque: !dedans && plein })
        }))}`
      }).join('')}`
  } else {
    const { gardees, avenir } = cartesDeClasse(c)
    corps = `<p>${t(l, 'createur.cartes.aide', { max: PERSO_MAX, retirees: c.retirees.length, prises: c.prises.length })}</p>
      <h3>${t(l, 'createur.cartes.gardees')}</h3>${gardees.length ? groupe('cr-grille cr-jeu', t(l, 'createur.cartes.gardees'), gardees.map((x) => carteAChoisir('garder', x.carte, l, { dedans: x.prise, etat: t(l, !x.prise ? 'createur.etat.cote' : x.choix ? 'createur.etat.dedans' : 'createur.etat.garder'), bloque: !x.choix }))) : `<p>${t(l, 'fiche.paquet.videClasse')}</p>`}
      ${avenir.length ? `<h3>${t(l, 'createur.cartes.avenir')}</h3>${groupe('cr-grille cr-jeu', t(l, 'createur.cartes.avenir'), avenir.map((x) => carteAChoisir('prendre', { ...x.carte, copies: 1 }, l, { dedans: x.prise, etat: x.prise ? t(l, 'createur.etat.dedans') : x.choix ? t(l, 'createur.etat.prendre') : t(l, 'createur.etat.niveau', { n: x.carte.niveau }), bloque: !x.choix })))}` : ''}`
  }
  const vues = magie ? groupe('cr-puces', t(l, 'createur.paquet.vue'), [bouton('vue', 'sorts', `${t(l, 'createur.sorts')} <b>${t(l, 'createur.sorts.compte', { n: pris.length, max })}</b>`, { allume: enSorts }), bouton('vue', 'classe', t(l, 'createur.cartes.classe'), { allume: !enSorts })]) : ''
  return `<div class="cr-ligne"><h2 tabindex="-1">${t(l, 'createur.paquet.question')}</h2>${vues}</div>${corps}`
}

/** Ce que le dernier choix a changé, en une phrase. */
function phraseAvis(e: EtatCreateur, f: Fiche, l: Langue): string {
  if (e.refus) return t(l, `createur.refus.${e.refus}`)
  if (!e.avis) return t(l, 'createur.paquet.aide')
  const noms = (ids: string[]) => ids.slice(0, 2).map((id) => nomFr(CARTES[id], l)).join(', ') + (ids.length > 2 ? t(l, 'createur.avis.autres', { n: ids.length - 2 }) : '')
  const { base, entrent, sortent } = e.avis
  return [base && t(l, 'createur.avis.base', { carte: nomFr(baseDe(f), l) }), entrent.length && t(l, 'createur.avis.entre', { cartes: noms(entrent) }), sortent.length && t(l, 'createur.avis.sort', { cartes: noms(sortent) })].filter(Boolean).join(' ')
}

const taille = (f: Fiche) => paquetDe(f).reduce((s, c) => s + c.copies, 0)

/** L'écran du créateur : la fiche du héros, les étapes, les choix de l'étape, le paquet et la suite. */
export function vueCreateur(e: EtatCreateur, l: Langue): string {
  const c = e.choix
  const f = ficheDe(c)
  const i = INFOS[c.classe]
  const neuves = new Set(e.avis?.entrent)
  const paquet = paquetDe(f).sort((a, b) => Number(neuves.has(b.id)) - Number(neuves.has(a.id)))
  const mini = (x: Carte, sur: string, neuve = false) => `<li class="cr-mini" data-neuve="${neuve}" data-bulle="paquet|${esc(x.id)}"><small>${sur}</small>${fenetre(x.icone)}<strong>${nomFr(x, l)}</strong></li>`
  const etape = ETAPES[e.etape]
  const dernier = e.etape === ETAPES.length - 1
  const corps = { classe: () => vueClasse(e, l), origine: () => vueOrigine(e, l), forces: () => vueForces(e, f, l), equipement: () => vueEquipement(e, f, l), paquet: () => vuePaquet(e, l) }[etape]()
  const niveau = (id: 'moins' | 'plus', texte: string, bloque: boolean) => bouton('niveau', id, texte, { bloque, nom: t(l, `createur.${id}`) })
  return `<main class="accueil ecran createur" lang="${l}">
  <header class="titre">${barreMenu(l, 'menu.bouton', 'menu.bouton.nom', false)}<h1>${t(l, 'createur.titre')}</h1><button type="button" class="secondaire" data-a="cr-hasard" data-cle="cr-hasard">${t(l, 'createur.hasard')}</button></header>
  <section class="cr-heros" aria-label="${t(l, 'createur.heros')}">
    ${fenetre(i.icone)}
    <div class="cr-ident"><label><span class="sr">${t(l, 'createur.nom')}</span><input type="text" id="cr-nom" data-cle="cr-nom" maxlength="20" autocomplete="off" placeholder="${esc(nomHeros({ classe: c.classe, nom: i.exemple }, l))}" value="${esc(c.nom)}"></label>
      <p><strong>${t(l, 'createur.quoi', { classe: esc(nomClasse(c.classe, l)), espece: esc(nomEspece(ESPECES[c.espece], l)) })}</strong></p>
      <p class="cr-plus">${t(l, 'createur.ligne.historique', { nom: c.historique === 'mesure' ? t(l, 'createur.mesure.bas') : esc(nomSrd(HISTORIQUES[c.historique], l)) })}</p>
      <p class="cr-plus">${t(l, 'createur.ligne.sousClasse', { nom: c.niveau >= 3 ? esc(nomSousClasse(c.classe, l)) : t(l, 'createur.sousClasse.plusTard') })}</p></div>
    <div class="cr-niveau" role="group" aria-label="${t(l, 'createur.niveau')}">${niveau('moins', '−', c.niveau <= 1)}<span>${t(l, 'createur.niveau')} <b>${c.niveau}</b></span>${niveau('plus', '+', c.niveau >= NIVEAU_MAX)}</div>
    <dl><div><dt>${t(l, 'createur.pv')}</dt><dd>${f.pvMax}</dd></div><div><dt>${t(l, 'createur.ca')}</dt><dd>${f.ca}</dd></div><div><dt>${t(l, 'createur.attaque')}</dt><dd>${signe(f.mods[f.attaque] + maitrise(c.niveau))}</dd></div></dl>
  </section>
  <nav class="cr-etapes" aria-label="${t(l, 'createur.etapes')}">${ETAPES.map((x, k) => `<button type="button" data-a="cr-etape" data-id="${k}" data-cle="cr-etape-${k}" aria-label="${k + 1}. ${t(l, `createur.etape.${x}`)}"${k === e.etape ? ' aria-current="step"' : ''} data-vu="${k < e.etape}"><b aria-hidden="true">${k + 1}</b><span>${t(l, `createur.etape.${x}`)}</span></button>`).join('')}</nav>
  <div class="cr-choix" data-etape="${e.etape}">${corps}${pied(l)}</div>
  <section class="cr-paquet" data-ouvert="${e.ouvert}" aria-labelledby="t-cr-paquet">
    <div class="cr-ligne"><h2 id="t-cr-paquet">${t(l, 'createur.paquet')} <b>${t(l, 'createur.paquet.taille', { n: taille(f) })}</b></h2><p role="status">${phraseAvis(e, f, l)}</p><button type="button" class="lien" data-a="cr" data-q="paquet-voir" data-id="" data-cle="cr-paquet-voir" aria-expanded="${e.ouvert}">${t(l, e.ouvert ? 'createur.paquet.fermer' : 'createur.paquet.voir')}</button></div>
    <ul>${mini(baseDe(f), t(l, 'createur.paquet.base'))}${paquet.map((x) => mini(x, `${t(l, `createur.type.${x.type}` as Cle)}${x.copies > 1 ? ` × ${x.copies}` : ''}`, neuves.has(x.id))).join('')}</ul>
  </section>
  <div class="cr-actions">${dernier ? `<button type="button" class="principal" data-a="cr-terminer" data-cle="cr-terminer">${t(l, 'createur.ajouter')}</button>` : `<button type="button" class="principal" data-a="cr-etape" data-id="${e.etape + 1}" data-cle="cr-suivant">${t(l, 'createur.suivant', { etape: t(l, `createur.etape.${ETAPES[e.etape + 1]}`) })}</button><button type="button" class="secondaire" data-a="cr-terminer" data-cle="cr-terminer">${t(l, 'createur.terminer')}</button>`}</div>
  </main>`
}

/** La fenêtre de fin : le héros est enregistré. `dansGroupe` : il restait une place dans le groupe. */
export function vueHerosCree(f: Fiche, dansGroupe: boolean, l: Langue): string {
  return `<div class="cr-fin" lang="${l}">${fenetre(INFOS[f.classe].icone)}<h2 id="titre-dialogue">${t(l, dansGroupe ? 'createur.fin.groupe' : 'createur.fin.camp', { nom: esc(nomHeros(f, l)) })}</h2>
    <p><strong>${t(l, 'createur.fin.resume', { classe: esc(nomClasse(f.classe, l)), niveau: f.niveau, pv: f.pvMax, ca: f.ca, n: taille(f) })}</strong></p>${dansGroupe ? '' : `<p>${t(l, 'createur.fin.complet')}</p>`}<p>${t(l, 'createur.fin.fiche')}</p>
    <div class="actions"><button class="principal" data-a="fermer">${t(l, 'createur.fin.voir')}</button><button class="secondaire" data-a="creer">${t(l, 'createur.fin.autre')}</button><button class="secondaire" data-a="fiche" data-id="${f.id}">${t(l, 'createur.fin.ouvrir')}</button></div></div>`
}

import '@fontsource-variable/grenze-gotisch/index.css'
import '@fontsource/alegreya-sans/latin-400.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './style.css'
import { appliquerReflexes } from '../moteur/reflexes'
import { agir, carteDe, choixDuMeneur, ciblesDeZone, debout, motifRefus, motifRefusCarte, nouvellePartie, reporter } from '../moteur/combat'
import { msg } from '../moteur/messages'
import { autoriser, couper, jouer, sonDe } from './sons'
import { FeuilleIllisible, interpreter } from '../import/feuille'
import { CARACS, compterObjet, GROUPE_MAX, normaliser, nouvelleFiche, reposLong, suivreConseils } from '../moteur/fiches'
import type { Difficulte } from '../moteur/monstres'
import { lieuDeZone, reglerTerrain, reglerZone, terrainAuHasard, type Camp, type Terrain } from '../moteur/terrain'
import { caArmure } from '../moteur/armes'
import { OBJETS } from '../moteur/objets'
import type { Action, Carac, Classe, Evenement, Fiche, Partie, Rang } from '../moteur/types'
import { majPaquet, choixListe, rechercheListe, triListe, triDuMenu, rencontresTirables, vueListeRencontres, difficulteDuMenu, groupePret, monstresChoisis, rencontresVisibles, vueFormulaireRencontre, vueFormulaireRenommer, vueConfirmerRemplacer, vueConfirmerOrdre, ordreAffiche, terrainChoisi, vueErreurImport, vueFiche, filtre, vueTrouves, phrasesFichier, type EtatFichier, type OptionsFiche } from './accueil'
import { exporter, fusionner, lirePartage, TAILLE_MAX } from '../moteur/partage'
import { cleDepart, cleEntree, entreeDe, RETOURS, vueEcran, type Ecran } from './menu'
import { BASE, carteChoisie, vueCombat, vueFinManche, type VueCombat } from './combat'
import { confirmation, vueJournal } from './dialogues'
import { baseDe, CARTES, sortsConseilles } from '../moteur/cartes'
import { groupeAdmis, RECITS, troupesDe, type IdCampagne, type IdRecit } from '../moteur/recits'
import { versRecit } from '../moteur/campagnes-maison'
import { abandonnerCombat, acheter, choisirAchat, choisirCarte, choisirChemin, choisirObjet, combatDe, commencer, continuerEvenement, finirCombat, garderHeros, jouerEvenement, nouvelleCampagne, passer, prendreButin, quitterBoutique, rejouerEtape, renoncer, reposCourt, reposLongCampagne, sanctuaire, type Campagne } from '../moteur/campagne'
import { confirmationCampagne, vueCampagne } from './campagne'
import { brancher, bulle } from './bulles'
import { changerTouche, commandeClavier, listeRaccourcis, nomAction, reglerTouches, toucheAffichee, vueRaccourcis, type ActionTouche, type Commande, type Contexte, type Touche } from './clavier'
import { esc } from './html'
import { retirer, traiter } from './cadrage'
import { BORNES, attaqueVide, copierMonstre, defDepuisProfil, enregistrerMonstresMaison, type Laisse, monstreVide, nouvelIdentifiant, utiliseParPartie, validerMonstre, type DefMonstre, type Erreur } from '../moteur/monstres-maison'
import { defDeSaisie, vueEditeurMonstre } from './monstres-maison'
import { BORNES as BORNES_RENCONTRES, copierRencontre, departDeRencontre, departEnRencontre, motsCherches, tirerRencontre, deplacerRencontre, garderOrdre, nouvelIdentifiant as nouvelIdRencontre, remplacerRencontre, renommerRencontre, terrainDeRencontre, validerRencontre } from '../moteur/rencontres-maison'
import { BORNES as BORNES_CARTES, carteVide, copierCarte, CARTES_MAISON_PAR_HEROS, enregistrerCartesMaison, nouvelIdentifiant as nouvelIdCarte, utiliseParPartie as carteUtilisee, validerCarte, type DefCarte } from '../moteur/cartes-maison'
import { defDeSaisie as carteDeSaisie, vueEditeurCarte } from './cartes-maison'
import { BORNES as BORNES_CAMPAGNES, campagneVide, lireCampagnesMaison, monstresDe, nouvelIdentifiant as nouvelIdCampagne, validerCampagne, type CampagneMaison } from '../moteur/campagnes-maison'
import { defDeSaisie as campagneDeSaisie, erreursDe as erreursCampagne, idChamp, vueEditeurCampagne } from './campagnes-maison'
import { cle as cleImage, enlever as enleverImage, charger as chargerImages, copiesDeHeros, copier, heroisUtilises, menage as menageImages, suivre as suivreImages } from './images'
import { descriptionDe, nomAttaque, nomMonstre } from './noms'
import { vueDialogueImage } from './zone-image'
import { MONSTRES_MAX, PROFILS } from '../moteur/monstres'
import { vueRegles } from './regles'
import { recherche } from './srd-etat'
import { charger, FICHES_MAX, sauver, type Reglages } from './stockage'
import { t, type Langue } from './textes'
import { actionPourPasser, admise, LECONS, partieTutoriel, type EtatTuto } from '../moteur/tutoriel'
import { boutonsBulle, consigne, teteBulle, vueFinTutoriel } from './tutoriel'

const racine = document.getElementById('jeu')!
const dialogue = document.getElementById('dialogue') as HTMLDialogElement
const r = charger()
reglerTouches(r.touches)

let vue: VueCombat | null = null
/** L'écran de la campagne remplace les autres écrans tant qu'il est ouvert ; il est enregistré, donc recharger la page redonne le même écran. */
const ecran = {
  get campagne() { return r.ecranCampagne },
  set campagne(v: boolean) { r.ecranCampagne = v && !!r.campagne },
}
/** L'écran hors combat montré quand ni la campagne, ni le tutoriel, ni un combat n'est ouvert. En mémoire seulement : le jeu s'ouvre sur le menu. */
let ecranHors: Ecran = 'menu'

/** Un seul choix de langue pour tout le jeu : le menu, les écrans et le SRD le partagent, et il est enregistré. */
function appliquerLangue(l: Langue, enregistrer = true) {
  r.langue = recherche.langue = l
  // Le SRD ouvert depuis le combat change la langue : la barre du haut la suit au prochain affichage.
  if (vue) vue.langue = l
  recherche.lecture = null
  recherche.tout = false
  if (enregistrer) sauver(r)
}
appliquerLangue(r.langue, false)

const suivreBulle = brancher(racine, (cle) => bulle(cle, vue, r))
/** État final à afficher quand la scène en cours est finie. */
let suite: { partie: Partie; file: Evenement[] } | null = null
let minuteur = 0

function ouvrir(partie: Partie, tutoriel = false): VueCombat {
  // Le tutoriel ne touche ni aux réactions automatiques du joueur ni à sa campagne.
  return { partie, actif: (partie.heros.find(debout) ?? partie.heros[0]).id, choisie: null, effort: [], emplacement: undefined, scene: null, message: '', examine: null, rapide: r.rapide, animations: r.animations, auto: tutoriel ? [] : r.auto, langue: r.langue, campagne: !tutoriel && r.campagne?.moment === 'combat', ...(tutoriel && { tutoriel: true }) }
}

// ---------- Tutoriel ----------

/** La bulle du tutoriel : en dehors de la page affichée, pour que le lecteur d'écran lise ses changements (`role="status"`) et que le focus y reste. */
const bulleTuto = document.createElement('section')
bulleTuto.id = 'tuto'
bulleTuto.hidden = true
bulleTuto.innerHTML = '<div class="tuto-tete"></div><p id="tuto-texte" role="status"></p><p id="tuto-refus" role="status"></p><div class="tuto-actions"></div>'
document.body.prepend(bulleTuto)
/** Une action hors leçon a été refusée : la bulle le rappelle jusqu'à la prochaine commande permise. */
let refusTuto = false
/** Le joueur a demandé un indice à la dernière leçon. */
let indice = false
/** Dernier élément montré : le focus et le défilement ne bougent que quand il change. */
let montreAvant = ''

/** Le tutoriel est ouvert sur une leçon (pas encore sur son écran de fin). */
const enLecon = () => !!vue?.tutoriel && r.tutoriel.etape !== null && r.tutoriel.etape < LECONS.length
const etatTuto = (): EtatTuto => ({ partie: suite?.partie ?? vue!.partie, actif: vue!.actif, choisie: vue!.choisie, effort: vue!.effort })

/** La dernière action vient du clavier : le focus fait alors défiler l'élément dans la partie visible. Un clic ne fait pas défiler. */
let dernierClavier = false

/** Le seul endroit où le jeu pose le focus. Au clavier, l'élément est amené dans la partie visible (`scroll-margin` laisse la place du pupitre). */
function poserFocus(el: HTMLElement | null | undefined) {
  if (!el) return
  if (!el.hasAttribute('tabindex') && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el.tagName)) el.tabIndex = -1
  el.focus({ preventScroll: true })
  // Un titre se met en haut : on lit ce qui le suit.
  if (dernierClavier) el.scrollIntoView({ block: /^H\d$/.test(el.tagName) ? 'start' : 'nearest', inline: 'nearest' })
}

/** Où mettre le focus quand celui d'avant a disparu : le premier élément utile de l'écran. */
const DEPART = ['.reagir .option', '.scene [data-a="passer"]', '.scene.fin button', '.meneur-attaques button', '.main .face', '[data-cle="fin"]', 'main h1']
function focusDeDepart(): HTMLElement | null {
  for (const sel of DEPART) {
    const el = racine.querySelector<HTMLElement>(sel)
    if (el && !el.closest('[inert]')) return el
  }
  return null
}

/**
 * Le seul passage d'un écran hors combat à un autre : affiche, remonte en haut et place le focus.
 * Le focus va sur `cle`, sinon (retour au menu) sur l'entrée d'où l'on vient, sinon sur le premier élément utile du nouvel écran.
 */
function allerA(cible: Ecran, cle?: string) {
  if (vue) return
  const venu = r.tutoriel.etape === LECONS.length ? 'tutoriel' : ecran.campagne ? entreeDe('campagne') : entreeDe(ecranHors)
  // L'écran de fin du tutoriel passe avant tout autre : on le ferme en le quittant.
  if (r.tutoriel.etape === LECONS.length) r.tutoriel = { ...r.tutoriel, etape: null, partie: null }
  if (cible !== ecranHors) etatFichier = undefined
  ecranHors = cible
  ecran.campagne = false
  sauver(r)
  afficher()
  window.scrollTo(0, 0)
  const present = (c: string) => racine.querySelector<HTMLElement>(`[data-cle="${CSS.escape(c)}"]:not(:disabled)`)
  const retour = cible === 'menu' && venu ? present(cleEntree(venu)) : null
  poserFocus((cle && present(cle)) || retour || present(cleDepart(cible, r)) || racine.querySelector<HTMLElement>('main h1'))
}

/** Hauteur du panneau fixe du bas (le pupitre, ou la scène sur petit écran) : le focus ne doit pas passer dessous. */
function majPupitre() {
  const bas = racine.querySelector<HTMLElement>('.pupitre')
  const panneau = racine.querySelector<HTMLElement>('.scene')
  let haut = bas?.offsetHeight ?? 0
  if (panneau && getComputedStyle(panneau).position === 'fixed') haut = Math.max(haut, panneau.offsetHeight)
  racine.style.setProperty('--pupitre', `${haut}px`)
}
addEventListener('resize', majPupitre)

/** Comment retrouver, après un nouveau rendu, l'élément qui avait le focus : son `data-cle`, sinon son infobulle (rang, pioche, jeton, terrain), sinon son titre. */
function retrouver(el: HTMLElement | null): (() => HTMLElement | null) | null {
  if (!el) return null
  const { cle, bulle } = el.dataset
  if (cle) return () => racine.querySelector<HTMLElement>(`[data-cle="${CSS.escape(cle)}"]:not(:disabled)`)
  if (bulle && el.hasAttribute('tabindex')) return () => racine.querySelector<HTMLElement>(`[data-bulle="${CSS.escape(bulle)}"][tabindex]`)
  if (/^H[12]$/.test(el.tagName)) return () => (el.id ? racine.querySelector<HTMLElement>(`#${CSS.escape(el.id)}`) : null) ?? racine.querySelector<HTMLElement>('main h1')
  return null
}

/** La rencontre que « Garder cette rencontre » enregistrerait : la troupe de départ du dernier combat libre, sans monstre disparu ; `null` : rien à garder. */
function rencontreAGarder() {
  return r.depart ? departEnRencontre(r.depart, (id) => Object.hasOwn(PROFILS, id)) : null
}

/** La vue du combat avec l'état de « Garder cette rencontre » : seulement à la fin d'un combat libre qui a un départ. */
function avecGarder(v: VueCombat): VueCombat {
  const fini = v.partie.phase === 'victoire' || v.partie.phase === 'defaite'
  if (!fini || v.campagne || v.tutoriel || !rencontreAGarder()) return v
  return { ...v, garder: rencontresVisibles(r).length >= BORNES_RENCONTRES.total ? 'plein' : 'oui' }
}

function afficher() {
  // Plus de rencontre : le menu « Difficulté » disparaît, son choix revient à « Toutes ».
  if (!rencontresVisibles(r).length) { choixListe.difficulte = 'toutes'; rechercheListe.texte = ''; triListe.tri = 'enregistre' }
  const actif = document.activeElement
  const retrouve = retrouver(racine.contains(actif) ? (actif as HTMLElement) : null)
  const defilement = racine.querySelector('.main')?.scrollLeft ?? 0
  // Téléphone couché : le plateau défile dans sa colonne.
  const hautPlateau = racine.querySelector('.plateau')?.scrollTop ?? 0
  const campagne = !vue && ecran.campagne && !!r.campagne
  const finTuto = !vue && r.tutoriel.etape === LECONS.length
  racine.innerHTML = vue ? vueCombat(avecGarder(vue)) : finTuto ? vueFinTutoriel(r.langue) : campagne ? vueCampagne(r) : vueEcran(ecranHors, r, etatFichier)
  document.title = t(r.langue, 'accueil.titre')
  // Le combat reste en français : la langue de la page suit le choix partout ailleurs (menu, écrans, campagne).
  document.documentElement.lang = vue ? 'fr' : r.langue
  document.documentElement.dataset.raccourcis = r.raccourcis ? 'oui' : 'non'
  const main = racine.querySelector('.main')
  if (main) main.scrollLeft = defilement
  const plateau = racine.querySelector('.plateau')
  if (plateau) plateau.scrollTop = hautPlateau
  majPupitre()
  if (retrouve) {
    // Pendant une animation, le pupitre est inerte : son bouton existe encore mais ne peut plus recevoir le focus.
    const meme = retrouve()
    poserFocus(meme && !meme.closest('[inert]') ? meme : focusDeDepart())
  }
  majTuto()
  suivreBulle()
  programmerMenage()
  majRetour()
}

/** Au doigt, sur un petit écran : amène ces figures dans la partie visible du plateau, au-dessus du panneau du bas. Rien ne bouge si elles y sont déjà. */
function amener(sel: string) {
  if (dernierClavier || !petitEcran.matches || enLecon()) return
  const figures = tous(sel)
  if (!figures.length) return
  const plateau = racine.querySelector<HTMLElement>('.plateau')!
  const colonne = getComputedStyle(plateau).overflowY === 'auto'
  const zone = plateau.getBoundingClientRect()
  const haut = colonne ? zone.top : 0
  const bas = colonne ? zone.bottom : innerHeight - parseFloat(racine.style.getPropertyValue('--pupitre') || '0')
  const cadres = figures.map((f) => f.getBoundingClientRect())
  const premier = Math.min(...cadres.map((x) => x.top)) - 8
  const dernier = Math.max(...cadres.map((x) => x.bottom)) + 8
  if (premier >= haut && dernier <= bas) return
  // Tout tient : le plus petit déplacement. Sinon, la première en haut.
  const ecart = dernier - premier > bas - haut || premier < haut ? premier - haut : dernier - bas
  const doux = r.animations && !matchMedia('(prefers-reduced-motion: reduce)').matches
  ;(colonne ? plateau : window).scrollBy({ top: ecart, behavior: doux ? 'smooth' : 'auto' })
}
const petitEcran = matchMedia('(max-width: 1240px)')

// ---------- Bouton « retour » du téléphone ----------

/** Une entrée d'historique est posée tant qu'il y a quelque chose à fermer : « retour » ferme la fenêtre ou l'écran, au lieu de quitter le jeu. */
let garde = false
/** Un retour demandé par le jeu lui-même, pour enlever cette entrée. */
let retourInterne = false

function majRetour() {
  const besoin = dialogue.open || !!vue || ecran.campagne || r.tutoriel.etape === LECONS.length || ecranHors !== 'menu'
  if (besoin === garde || retourInterne) return
  try {
    if (besoin) history.pushState({ jeu: true }, '')
    else {
      retourInterne = true
      history.back()
    }
    garde = besoin
  } catch { retourInterne = false /* une page intégrée peut refuser l'historique : le jeu garde ses boutons */ }
}

addEventListener('popstate', () => {
  if (retourInterne) {
    retourInterne = false
    return majRetour()
  }
  if (!garde) return
  garde = false
  if (dialogue.open) {
    if (dialogue.querySelector('[data-a="srd-retour"]')) executer('srd-retour')
    else dialogue.close()
  } else if (vue) {
    if (vue.partie.phase === 'victoire' || vue.partie.phase === 'defaite') racine.querySelector<HTMLElement>('[data-cle="quitter-fin"]')?.click()
    else if (vue.examine) executer('figure', { id: vue.examine })
    else if (vue.choisie) lancerRaccourci({ c: 'rendre' })
    else if (vue.tutoriel) executer('tuto-quitter')
    else executer('abandonner')
  } else executer('menu')
  majRetour()
})

/** Met la bulle du tutoriel à jour : sa consigne, l'élément entouré, et (au clavier) le focus sur l'élément utile. */
function majTuto() {
  const fini = !!vue && (suite?.partie ?? vue.partie).phase !== 'heros' && (suite?.partie ?? vue.partie).phase !== 'reaction'
  const actif = enLecon() && !fini
  bulleTuto.hidden = !actif
  if (!actif) {
    document.documentElement.style.removeProperty('--tuto')
    montreAvant = ''
    return
  }
  const l = r.langue
  const c = consigne(r.tutoriel.etape!, etatTuto(), l, { clavier: dernierClavier, indice })
  bulleTuto.lang = l
  bulleTuto.setAttribute('aria-label', t(l, 'tutoriel.aria'))
  // Le texte lu à voix haute ne change que quand la consigne change.
  const texte = bulleTuto.querySelector('#tuto-texte')!
  if (texte.innerHTML !== c.texte) texte.innerHTML = c.texte
  const refus = bulleTuto.querySelector('#tuto-refus')!
  const rappel = refusTuto ? t(l, 'tutoriel.refus') : ''
  if (refus.textContent !== rappel) refus.textContent = rappel
  const tete = bulleTuto.querySelector('.tuto-tete')!
  const entete = teteBulle(c, l)
  if (tete.innerHTML !== entete) tete.innerHTML = entete
  // Les boutons ne sont refaits que s'ils changent : un focus posé sur « Suivant » y reste d'une leçon à l'autre.
  const actions = bulleTuto.querySelector('.tuto-actions')!
  const boutons = boutonsBulle(c, l)
  if (actions.getAttribute('data-html') !== boutons) {
    actions.innerHTML = boutons
    actions.setAttribute('data-html', boutons)
  }
  const el = c.cle ? racine.querySelector<HTMLElement>(`[data-cle="${CSS.escape(c.cle)}"]`) : null
  el?.setAttribute('data-tuto', '')
  // La hauteur de la bulle : la page lui laisse la place, et le défilement garde l'élément montré en dessous.
  mesurerTuto()
  const marque = `${r.tutoriel.etape}|${c.etape}|${c.cle}|${el ? 'oui' : 'non'}`
  if (marque === montreAvant) return
  montreAvant = marque
  if (suite || vue!.scene || dialogue.open) return
  if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  if (!dernierClavier) return
  // Une leçon à lire : le focus va sur « Suivant » (s'il n'est pas déjà dans la bulle) ; sinon sur l'élément à jouer.
  if (c.lire) {
    if (!bulleTuto.contains(document.activeElement)) poserFocus(bulleTuto.querySelector<HTMLElement>('[data-a="tuto-suivant"]'))
  } else if (el) poserFocus(el)
}

/** La page laisse à la bulle la place de sa hauteur, qui change avec la largeur de l'écran. */
function mesurerTuto() {
  document.documentElement.style.setProperty('--tuto', `${bulleTuto.hidden ? 0 : bulleTuto.offsetHeight}px`)
}
addEventListener('resize', () => { if (!bulleTuto.hidden) mesurerTuto() })

// ---------- Déroulé d'une action ----------

const DUREES: Partial<Record<Evenement['genre'], number>> = { attaque: 1300, sauvegarde: 1200, degats: 650, soin: 750, chute: 850, manche: 500, fin: 700 }

function avancer() {
  clearTimeout(minuteur)
  if (!vue || !suite) return
  const e = suite.file.shift()
  if (!e) {
    const { partie } = suite
    suite = null
    const memeHeros = partie.heros.find((h) => h.id === vue!.actif && debout(h))
    vue = { ...vue, partie, scene: null, actif: memeHeros ? vue.actif : (partie.heros.find(debout) ?? partie.heros[0]).id }
    // La scène est finie : dans le tutoriel, la bulle remet le focus sur l'élément de la leçon (voir `majTuto`) ; sinon sur la première chose à faire.
    montreAvant = ''
    afficher()
    if (dernierClavier && !dialogue.open && !enLecon()) poserFocus(focusDeDepart())
    return
  }
  vue.scene = e
  // Un son par événement, jamais pour un événement déjà passé ni au rechargement : seule la file d'une action passe ici.
  if (r.sons) jouer(sonDe(e, suite.partie), r.volume, vue.rapide)
  afficher()
  if (e.cible) amener(`.figure[data-id="${CSS.escape(e.cible)}"]`)
  minuteur = window.setTimeout(avancer, (DUREES[e.genre] ?? 700) / (vue.rapide ? 2.5 : 1))
}

function faire(a: Action) {
  if (!vue || suite) return
  const raison = motifRefus(vue.partie, a)
  if (raison) {
    vue.message = raison
    afficher()
    return
  }
  poursuivre(agir(vue.partie, a), a)
}

/** Le tutoriel : l'action jouée réussit-elle la leçon ? Alors on passe à la suivante. */
function suivreLecon(a: Action, avant: Partie, apres: Partie) {
  const etape = r.tutoriel.etape
  if (etape === null || etape >= LECONS.length) return
  if (!LECONS[etape].reussie(a, avant, apres)) return
  r.tutoriel.etape = etape + 1
  indice = false
}

/** Joue les réactions automatiques, enregistre, puis montre ce qui s'est passé. */
function poursuivre(resolue: Partie, action?: Action) {
  if (!vue) return
  const partie = appliquerReflexes(resolue, vue.tutoriel ? [] : r.auto)
  const avant = vue.partie
  suite = { partie, file: partie.journal.slice(vue.partie.journal.length) }
  // Des renforts invoqués : leurs figures et les noms numérotés sont prêts pour la scène, qui les montre à l'événement de leur arrivée.
  if (partie.monstres.length > vue.partie.monstres.length) {
    const avant = vue.partie.monstres
    vue.partie = { ...vue.partie, monstres: partie.monstres.map((m) => { const x = avant.find((y) => y.id === m.id); return x ? { ...x, nom: m.nom } : m }) }
  }
  Object.assign(vue, { choisie: null, effort: [], emplacement: undefined, message: '', examine: null, meneur: null })
  refusTuto = false
  if (vue.tutoriel) {
    // Le combat du tutoriel est enregistré à part : ni `partie`, ni les fiches du joueur.
    r.tutoriel.partie = partie
    if (action) suivreLecon(action, avant, partie)
  } else {
    r.partie = partie
    // En campagne, les fiches de l'accueil ne bougent pas : la campagne reporte l'issue quand le joueur continue.
    if ((partie.phase === 'victoire' || partie.phase === 'defaite') && !vue.campagne) r.fiches = reporter(partie, r.fiches)
  }
  sauver(r)
  avancer()
}

/** Le dernier tirage « Au hasard » de « Mes rencontres » : en mémoire seulement, jamais dans `Reglages`. */
let derniereAuHasard: string | null = null

/** `terrain` : celui de la rencontre prête, ou celui du combat qu'on rejoue. Absent : tiré au hasard, y compris aucun couvert. */
function demarrer(monstres: string[], terrain?: Terrain, meneur = r.meneur) {
  const graine = crypto.getRandomValues(new Int32Array(1))[0]
  const lieu = terrain ?? terrainAuHasard({ graine })
  const partie = nouvellePartie(groupePret(r), monstres, graine, lieu, meneur)
  r.depart = { fiches: r.fiches, monstres, terrain: lieu, ...(meneur && { meneur: true as const }) }
  r.tutoriel.propose = false
  r.partie = partie
  sauver(r)
  vue = ouvrir(partie)
  afficher()
  window.scrollTo(0, 0)
  // Le bouton « Lancer » a disparu avec l'accueil : le focus va au bandeau du meneur, s'il y en a un, sinon à la première carte.
  poserFocus(racine.querySelector<HTMLElement>('#titre-meneur') ?? focusDeDepart())
}

// ---------- Campagne ----------

/** Enregistre la campagne et montre son écran ; `titre` met le focus sur le titre du nouvel écran, pour un lecteur d'écran. */
function majCampagne(c: Campagne | null, titre = true) {
  r.campagne = c
  ecran.campagne = !!c
  // Plus de campagne (finie, abandonnée) : retour au menu.
  if (!c) return allerA(RETOURS.campagne)
  sauver(r)
  afficher()
  const h = titre ? racine.querySelector<HTMLElement>('main.campagne section:last-of-type h2') : null
  if (titre) window.scrollTo(0, 0)
  if (h) poserFocus(h)
  // Le bouton qui avait le focus a disparu ou s'est éteint (dernier repos) : le focus passe au titre de la page.
  if (!racine.contains(document.activeElement) || (document.activeElement as HTMLButtonElement).disabled) poserFocus(racine.querySelector<HTMLElement>('h1'))
}

/** Lance le combat de l'étape en cours (ou le reprend, si la page a été rechargée avant son début). */
function lancerCombatCampagne() {
  const { fiches, monstres, terrain, graine, meneur } = combatDe(r.campagne!)
  const partie = nouvellePartie(fiches, monstres, graine, terrain, meneur)
  r.tutoriel.propose = false
  r.partie = partie
  ecran.campagne = true
  sauver(r)
  vue = ouvrir(partie)
  afficher()
  window.scrollTo(0, 0)
  poserFocus(racine.querySelector<HTMLElement>('#titre-meneur') ?? focusDeDepart())
}

/** Sort du combat de la campagne : la campagne a reporté l'issue, son écran reprend la main. */
function sortirDuCombat(c: Campagne) {
  clearTimeout(minuteur)
  couper()
  suite = null
  vue = null
  r.partie = null
  majCampagne(c)
}

/** Ouvre le tutoriel sur sa première leçon : son combat est à part, ni les fiches, ni le groupe, ni la campagne, ni le combat enregistré ne bougent. */
function lancerTuto() {
  dialogue.close()
  clearTimeout(minuteur)
  suite = null
  const partie = partieTutoriel()
  r.tutoriel = { propose: false, etape: 0, partie }
  indice = false
  refusTuto = false
  montreAvant = ''
  vue = ouvrir(partie, true)
  sauver(r)
  afficher()
  window.scrollTo(0, 0)
}

/** « Passer cette étape » joue à la place du joueur l'action que la leçon attend, ou passe à la suivante si elle n'est qu'à lire. */
function passerTuto() {
  if (!enLecon()) return
  const lecon = LECONS[r.tutoriel.etape!]
  if (lecon.lire) return directes['tuto-suivant']({})
  // Une animation en cours est finie d'abord : l'action se joue sur l'état d'après.
  if (suite) {
    suite.file = []
    avancer()
  }
  const a = actionPourPasser(lecon, etatTuto())
  if (a) faire(a)
}

/** Ferme le tutoriel, sans rien perdre d'autre : il ne revient pas proposé de lui-même. On arrive sur `vers` (le menu, où le focus revient sur « Tutoriel »). */
function quitterTuto(vers: Ecran = RETOURS.tutoriel, cle?: string) {
  clearTimeout(minuteur)
  couper()
  suite = null
  vue = null
  r.tutoriel = { propose: false, etape: null, partie: null }
  allerA(vers, cle ?? (vers === 'menu' ? cleEntree('tutoriel') : undefined))
}

/** Fin d'un combat libre (ou combat abandonné) : on revient à « Combat libre ». */
function quitter() {
  if (vue?.tutoriel) return quitterTuto()
  clearTimeout(minuteur)
  couper()
  suite = null
  vue = null
  r.partie = null
  allerA(RETOURS.combatLibre)
}

// ---------- Dialogues ----------

/** Le `data-cle` du bouton qui a ouvert la fenêtre : la page a pu être refaite dessous, et le navigateur ne sait alors plus lui rendre le focus. */
let ouvreur: string | undefined

function montrer(html: string) {
  if (!dialogue.open) ouvreur = racine.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.cle : undefined
  dialogue.innerHTML = html
  if (!dialogue.open) dialogue.showModal()
  // Au doigt, un champ de texte qui prend le focus ouvrirait le clavier du téléphone sur la moitié de l'écran.
  if (auDoigt && document.activeElement?.matches('input:not([type=checkbox], [type=radio], [type=file]), textarea')) poserFocus(dialogue.querySelector<HTMLElement>('h2'))
  dialogue.scrollTop = 0
  majRetour()
}
dialogue.addEventListener('close', () => majRetour())
/** Le dernier geste vient d'un doigt. */
let auDoigt = false

// ---------- Commandes ----------

function toucherFigure(id: string) {
  if (!vue) return
  const v = vue
  const carte = carteChoisie(v)
  const cible = racine.querySelector(`.figure[data-id="${id}"]`)?.getAttribute('data-cible') === 'true'
  if (carte && cible) {
    const h = v.actif
    faire(v.choisie === BASE ? { type: 'base', heros: h, cible: id, effort: v.effort } : { type: 'carte', heros: h, uid: v.choisie!, cible: id, effort: v.effort, emplacement: v.emplacement })
    return
  }
  if (v.partie.heros.some((h) => h.id === id)) Object.assign(v, { actif: id, choisie: null, effort: [], emplacement: undefined, examine: null, message: '' })
  else if (carte) v.message = msg('refus.cible.figure')
  else v.examine = v.examine === id ? null : id
  afficher()
  // Sur téléphone, la description est un panneau fixe : la page ne bouge pas.
  const examen = racine.querySelector('.examen')
  if (examen && getComputedStyle(examen).position !== 'fixed') examen.scrollIntoView({ block: 'nearest' })
}

const commandes: Record<string, (d: DOMStringMap) => void> = {
  // Combat libre, groupe, héros
  groupe: ({ id }) => {
    if (r.groupe.includes(id!)) r.groupe = r.groupe.filter((x) => x !== id)
    else if (r.groupe.length < GROUPE_MAX) r.groupe = [...r.groupe, id!]
  },
  repos: () => { r.fiches = r.fiches.map(reposLong) },
  rencontre: ({ id }) => { r.rencontre = id! },
  meneur: () => { r.meneur = !r.meneur },
  'terrain-mode': ({ id }) => { r.terrainLibre = { ...r.terrainLibre, mode: id === 'choisi' ? 'choisi' : 'hasard' } },
  'meneur-campagne': () => { r.meneurCampagne = !r.meneurCampagne },
  sons: () => {
    r.sons = !r.sons
    if (!r.sons) couper()
  },
  animations: () => { r.animations = !r.animations },
  volume: ({ id }) => {
    r.volume = id === '1' ? 1 : id === '3' ? 3 : 2
    // Un son d'essai : le joueur entend le nouveau niveau (le geste du clic autorise le son).
    if (r.sons) jouer('touche', r.volume, false)
  },
  'raccourcis-actifs': () => { r.raccourcis = dialogue.querySelector<HTMLInputElement>('[data-a="raccourcis-actifs"]')?.checked ?? true },
  difficulte: ({ id }) => { r.difficulte = id as Difficulte },
  plus: ({ id }) => { r.libre = [...r.libre, id!] },
  'tous-monstres': () => { filtre.tout = true },
  moins: ({ id }) => {
    const i = r.libre.lastIndexOf(id!)
    r.libre = r.libre.filter((_, j) => j !== i)
  },
}

const directes: Record<string, (d: DOMStringMap) => void> = {
  lancer: () => demarrer(monstresChoisis(r), terrainChoisi(r) ?? undefined),
  'campagne-partir': ({ id }) => {
    const pret = groupePret(r)
    const recit = RECITS.find((x) => x.id === id)
    // Une campagne maison : elle doit être prête (rien de supprimé entre-temps) et le groupe dans sa plage. La partie en garde une copie.
    const maison = r.campagnesMaison.find((x) => x.id === id)
    if (id && id.startsWith('maison-') && (!maison || erreursCampagne(maison).length || !groupeAdmis(versRecit(maison), pret.slice(0, GROUPE_MAX)))) return
    if (r.campagne || !pret.length || (recit && !groupeAdmis(recit, pret.slice(0, GROUPE_MAX)))) return
    majCampagne(nouvelleCampagne(pret, crypto.getRandomValues(new Int32Array(1))[0], maison ? (maison.id as IdCampagne) : recit?.id, r.meneurCampagne, maison))
  },
  // Les campagnes maison : écrire, modifier, supprimer.
  'campagne-creer': () => {
    if (r.campagnesMaison.length >= BORNES_CAMPAGNES.total) return montrerMessageCampagne('campagneMaison.complet', { max: BORNES_CAMPAGNES.total })
    ouvrirCampagne(campagneVide(nouvelIdCampagne(r.campagnesMaison)), [], true)
  },
  'campagne-modifier': ({ id }) => {
    const def = r.campagnesMaison.find((x) => x.id === id)
    if (def) ouvrirCampagne(structuredClone(def), erreursCampagne(def), false)
  },
  'campagne-supprimer': ({ id }) => {
    const def = r.campagnesMaison.find((x) => x.id === id)
    if (!def) return
    const nom = esc(def.nom.trim())
    montrer(`<h2 id="titre-dialogue">${t(r.langue, 'campagneMaison.supprimer.titre', { nom })}</h2><p>${t(r.langue, 'campagneMaison.supprimer.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer">${t(r.langue, 'dialogue.garder')}</button><button class="principal" data-a="campagne-effacer" data-id="${esc(def.id)}">${t(r.langue, 'maison.supprimer')}</button></div>`)
  },
  'campagne-effacer': ({ id }) => {
    // Une partie en cours garde sa propre copie : la supprimer ne la touche pas.
    r.campagnesMaison = r.campagnesMaison.filter((x) => x.id !== id)
    sauver(r)
    dialogue.close()
    afficher()
    poserFocus(racine.querySelector<HTMLElement>('[data-cle="campagne-creer"]:not(:disabled)') ?? racine.querySelector<HTMLElement>('main h1'))
  },
  'campagne-commencer': () => majCampagne(commencer(r.campagne!)),
  'campagne-ouvrir': () => {
    ecran.campagne = true
    if (r.campagne!.moment === 'combat' && !r.partie) lancerCombatCampagne()
    else majCampagne(r.campagne)
  },
  /** Le bouton « Menu » : la campagne est gardée. */
  menu: () => allerA('menu'),
  aller: ({ id }) => {
    if (id && ['menu', 'campagnes', 'libre', 'heros', 'monstres', 'mescampagnes', 'cartes', 'lectures', 'options'].includes(id)) allerA(id as Ecran)
  },
  // Les monstres maison : créer, modifier, supprimer, et les attaques du formulaire.
  'monstre-creer': () => {
    if (r.monstresMaison.length >= BORNES.total) return montrerMessage('maison.complet', { max: BORNES.total })
    ouvrirMonstre(monstreVide(nouvelIdentifiant(r.monstresMaison)), [], true, [])
  },
  /** Copier un monstre maison, ou un monstre du SRD (« Combat libre ») : le formulaire s'ouvre en mode « nouveau », rien n'est enregistré avant « Enregistrer ». */
  'monstre-copier': ({ id }) => {
    if (r.monstresMaison.length >= BORNES.total) return montrerMessage('maison.complet', { max: BORNES.total })
    const suffixe = t(r.langue, 'maison.copie.suffixe')
    const maison = r.monstresMaison.find((m) => m.id === id)
    if (maison) return ouvrirMonstre(copierMonstre(maison, r.monstresMaison, suffixe), [], true, [])
    const profil = id ? PROFILS[id] : undefined
    if (!profil) return
    const copie = defDepuisProfil(profil, r.monstresMaison, { nom: nomMonstre(profil, r.langue), description: descriptionDe(profil, r.langue), attaques: profil.attaques.map((a) => nomAttaque(a, profil, r.langue)), suffixe })
    if (!copie) return montrerMessage('maison.copie.refus')
    ouvrirMonstre(copie.def, [], true, copie.laisse)
  },
  'monstre-modifier': ({ id }) => {
    const def = r.monstresMaison.find((m) => m.id === id)
    if (!def) return
    if (monstreUtilise(def.id)) return montrerMessage(cleUtilise(def.id))
    ouvrirMonstre(structuredClone(def), [], false, [])
  },
  'monstre-supprimer': ({ id }) => {
    const def = r.monstresMaison.find((m) => m.id === id)
    if (!def) return
    if (monstreUtilise(def.id)) return montrerMessage(cleUtilise(def.id))
    const nom = esc(def.nom)
    montrer(`<h2 id="titre-dialogue">${t(r.langue, 'maison.supprimer.titre', { nom })}</h2><p>${t(r.langue, 'maison.supprimer.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer">${t(r.langue, 'dialogue.garder')}</button><button class="principal" data-a="monstre-effacer" data-id="${esc(def.id)}">${t(r.langue, 'maison.supprimer')}</button></div>`)
  },
  'monstre-effacer': ({ id }) => {
    if (!id || monstreUtilise(id)) return montrerMessage(cleUtilise(id ?? ''))
    r.monstresMaison = r.monstresMaison.filter((m) => m.id !== id)
    enregistrerMonstresMaison(r.monstresMaison)
    r.libre = r.libre.filter((x) => x !== id)
    // Les rencontres enregistrées perdent ce monstre ; une rencontre vidée disparaît.
    r.rencontresMaison = rencontresVisibles(r)
    // Les campagnes écrites qui le nommaient ont un champ à refaire (« Choisir un combat ») ; la partie en cours n'est pas touchée (le monstre y est protégé).
    r.campagnesMaison = lireCampagnesMaison(r.campagnesMaison, (m) => Object.hasOwn(PROFILS, m))
    // « Rejouer ce combat » ne peut plus nommer ce monstre.
    if (r.depart?.monstres.includes(id)) r.depart = null
    void enleverImage(cleImage('monstre', id))
    sauver(r)
    dialogue.close()
    afficher()
    // Le bouton d'où l'on venait n'existe plus : le focus va sur « Créer un monstre ».
    poserFocus(racine.querySelector<HTMLElement>('[data-cle="monstre-creer"]:not(:disabled)') ?? racine.querySelector<HTMLElement>('main h1'))
  },
  // Les rencontres maison : enregistrer la troupe de « Rencontre libre », la charger, la supprimer.
  'rencontre-enregistrer': () => {
    const gardees = rencontresVisibles(r)
    if (!r.libre.length) return montrerMessageRencontre('rencontreMaison.err.troupe.vide')
    if (gardees.length >= BORNES_RENCONTRES.total) return montrerMessageRencontre('rencontreMaison.err.plein')
    editeurRencontre = { monstres: [...r.libre], terrain: terrainDeRencontre(r.terrainLibre) }
    montrer(vueFormulaireRencontre('', editeurRencontre.monstres, editeurRencontre.terrain, undefined, r.langue))
    poserFocus(dialogue.querySelector<HTMLElement>('#r-nom'))
  },
  /** Écran de fin : garde la troupe et le terrain qu'on vient de jouer, sous le nom saisi. « Combat libre » ne bouge pas. */
  'rencontre-garder': () => {
    if (!vue || vue.gardee !== undefined || avecGarder(vue).garder !== 'oui') return
    const jouee = rencontreAGarder()
    if (!jouee) return
    editeurRencontre = { monstres: jouee.monstres, terrain: jouee.terrain, fin: true }
    montrer(vueFormulaireRencontre('', jouee.monstres, jouee.terrain, undefined, r.langue))
    poserFocus(dialogue.querySelector<HTMLElement>('#r-nom'))
  },
  /** Remplace la troupe de « Rencontre libre » : ni le groupe, ni le mode meneur, ni la rencontre choisie, ni un combat en cours ne changent. */
  'rencontre-charger': ({ id }) => {
    const choisie = rencontresVisibles(r).find((x) => x.id === id)
    if (!choisie) return
    r.libre = choisie.monstres.slice(0, MONSTRES_MAX)
    r.terrainLibre = choisie.terrain ? { mode: 'choisi', terrain: structuredClone(choisie.terrain) } : { ...r.terrainLibre, mode: 'hasard' }
    sauver(r)
    afficher()
    poserFocus(racine.querySelector<HTMLElement>(`[data-cle="rencontre-charger-${CSS.escape(choisie.id)}"]`) ?? racine.querySelector<HTMLElement>('main h1'))
  },
  /** Lance le combat de la rencontre comme « Lancer le combat » : « Combat libre », la rencontre choisie et la liste ne changent pas. */
  'rencontre-jouer': ({ id }) => {
    if (!groupePret(r).length) return
    const depart = departDeRencontre(rencontresVisibles(r), id ?? '')
    if (depart) demarrer(depart.monstres, depart.terrain)
  },
  /** Tire une rencontre de la liste (pas deux fois de suite la même) et la lance comme « Jouer » ; rien n'est enregistré. */
  'rencontre-hasard': () => {
    if (!groupePret(r).length) return
    const liste = rencontresVisibles(r)
    const id = tirerRencontre(rencontresTirables(r, choixListe.difficulte), derniereAuHasard, crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32)
    if (id === undefined) return
    derniereAuHasard = id
    const depart = departDeRencontre(liste, id)
    if (depart) demarrer(depart.monstres, depart.terrain)
  },
  /** Copie sous l'original, sans boîte : ni « Combat libre » ni rien d'autre ne change. Le focus va sur « Charger » de la copie. */
  'rencontre-copier': ({ id }) => {
    const gardees = rencontresVisibles(r)
    const liste = copierRencontre(gardees, id ?? '', t(r.langue, 'maison.copie.suffixe'))
    if (liste === gardees) return
    const i = gardees.findIndex((x) => x.id === id)
    const copie = liste[i + 1]
    r.rencontresMaison = liste
    sauver(r)
    afficher()
    const ou = racine.querySelector<HTMLElement>('#rencontre-copiee')
    if (ou) ou.textContent = t(r.langue, 'rencontreMaison.copiee', { nom: copie.nom })
    poserFocus(racine.querySelector<HTMLElement>(`[data-cle="rencontre-charger-${CSS.escape(copie.id)}"]`) ?? champFiltreActif() ?? racine.querySelector<HTMLElement>('main h1'))
  },
  /** « Effacer la recherche » : le texte revient à vide, toute la liste (du niveau choisi) revient, le focus va au champ. */
  'rencontre-recherche-effacer': () => {
    rechercheListe.texte = ''
    afficher()
    poserFocus(racine.querySelector<HTMLElement>('[data-cle="rencontre-recherche"]'))
  },
  /** Ouvre la confirmation « Garder cet ordre » : seulement pour un tri sur la liste entière. */
  'rencontre-ordonner': () => {
    const { tri, actif } = ordreAffiche(r, choixListe.difficulte)
    if (tri === 'enregistre' || actif) return
    montrer(vueConfirmerOrdre(tri, r.langue))
  },
  /** La boîte est fermée avant d'écrire : un double clic ne fait qu'une modification. L'ordre est recalculé maintenant (groupe et langue d'alors). */
  'rencontre-ordonner-valider': () => {
    if (!dialogue.open) return
    dialogue.close()
    const { gardees, tri, actif, affichees } = ordreAffiche(r, choixListe.difficulte)
    if (tri === 'enregistre' || actif) return
    r.rencontresMaison = garderOrdre(gardees, affichees)
    sauver(r)
    triListe.tri = 'enregistre'
    afficher()
    const ou = racine.querySelector<HTMLElement>('#rencontre-copiee')
    if (ou) ou.textContent = t(r.langue, `rencontreMaison.ordonner.fait.${tri}`)
    poserFocus(racine.querySelector<HTMLElement>('[data-cle="rencontre-tri"]'))
  },
  'rencontre-monter': ({ id }) => deplacerEtFocus(id, -1),
  'rencontre-descendre': ({ id }) => deplacerEtFocus(id, 1),
  'rencontre-renommer': ({ id }) => {
    const choisie = rencontresVisibles(r).find((x) => x.id === id)
    if (!choisie) return
    renommage = choisie.id
    montrer(vueFormulaireRenommer(choisie.nom, undefined, r.langue))
    poserFocus(dialogue.querySelector<HTMLElement>('#r-nom'))
  },
  /** Ouvre la confirmation : la troupe et le terrain de « Combat libre » sont figés à l'ouverture. */
  'rencontre-remplacer': ({ id }) => {
    const choisie = rencontresVisibles(r).find((x) => x.id === id)
    if (!choisie || !r.libre.length) return
    editeurRencontre = { id: choisie.id, monstres: [...r.libre], terrain: terrainDeRencontre(r.terrainLibre) }
    montrer(vueConfirmerRemplacer(choisie, editeurRencontre.monstres, editeurRencontre.terrain, r.langue))
  },
  'rencontre-remplacer-valider': ({ id }) => {
    const figee = editeurRencontre
    editeurRencontre = null
    if (!id || !figee || figee.id !== id) return
    const gardees = rencontresVisibles(r)
    if (gardees.some((x) => x.id === id)) {
      r.rencontresMaison = remplacerRencontre(gardees, id, figee.monstres, figee.terrain)
      sauver(r)
    }
    dialogue.close()
    afficher()
    focusSiLigneSortie(id)
  },
  'rencontre-supprimer': ({ id }) => {
    const choisie = rencontresVisibles(r).find((x) => x.id === id)
    if (!choisie) return
    montrer(`<h2 id="titre-dialogue">${t(r.langue, 'rencontreMaison.supprimer.titre', { nom: esc(choisie.nom) })}</h2><p>${t(r.langue, 'rencontreMaison.supprimer.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer">${t(r.langue, 'rencontreMaison.garder')}</button><button class="principal" data-a="rencontre-effacer" data-id="${esc(choisie.id)}">${t(r.langue, 'rencontreMaison.supprimer')}</button></div>`)
  },
  'rencontre-effacer': ({ id }) => {
    r.rencontresMaison = rencontresVisibles(r).filter((x) => x.id !== id)
    // Un identifiant libéré peut être repris par une nouvelle rencontre : on oublie le dernier tirage.
    if (derniereAuHasard === id) derniereAuHasard = null
    // Liste vidée : le menu disparaît, le filtre revient à « Toutes ».
    if (!r.rencontresMaison.length) { choixListe.difficulte = 'toutes'; rechercheListe.texte = ''; triListe.tri = 'enregistre' }
    sauver(r)
    dialogue.close()
    afficher()
    const champ = champFiltreActif()
    if (champ) return poserFocus(champ)
    // Le bouton d'où l'on venait n'existe plus : le focus va sur « Enregistrer cette rencontre » (ou, s'il est grisé, sur le titre de la zone).
    poserFocus(racine.querySelector<HTMLElement>('[data-cle="rencontre-enregistrer"]:not(:disabled)') ?? racine.querySelector<HTMLElement>('#t-mes-rencontres') ?? racine.querySelector<HTMLElement>('main h1'))
  },
  // Les cartes maison : créer, modifier, supprimer.
  'carte-creer': () => {
    if (r.cartesMaison.length >= BORNES_CARTES.total) return montrerMessageCarte('carteMaison.complet', { max: BORNES_CARTES.total })
    ouvrirCarte(carteVide(nouvelIdCarte(r.cartesMaison)), [], true)
  },
  'carte-copier': ({ id }) => {
    if (r.cartesMaison.length >= BORNES_CARTES.total) return montrerMessageCarte('carteMaison.complet', { max: BORNES_CARTES.total })
    const def = r.cartesMaison.find((c) => c.id === id)
    if (!def) return
    ouvrirCarte(copierCarte(def, r.cartesMaison, t(r.langue, 'carteMaison.copie.suffixe')), [], true)
  },
  'carte-modifier': ({ id }) => {
    const def = r.cartesMaison.find((c) => c.id === id)
    if (!def) return
    if (carteUtilisee(r.partie, def.id)) return montrerMessageCarte('carteMaison.utilise')
    ouvrirCarte(structuredClone(def), [], false)
  },
  'carte-supprimer': ({ id }) => {
    const def = r.cartesMaison.find((c) => c.id === id)
    if (!def) return
    if (carteUtilisee(r.partie, def.id)) return montrerMessageCarte('carteMaison.utilise')
    const nom = esc(def.nom)
    montrer(`<h2 id="titre-dialogue">${t(r.langue, 'carteMaison.supprimer.titre', { nom })}</h2><p>${t(r.langue, 'carteMaison.supprimer.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer">${t(r.langue, 'dialogue.garder')}</button><button class="principal" data-a="carte-effacer" data-id="${esc(def.id)}">${t(r.langue, 'maison.supprimer')}</button></div>`)
  },
  'carte-effacer': ({ id }) => {
    if (!id) return
    if (carteUtilisee(r.partie, id)) return montrerMessageCarte('carteMaison.utilise')
    r.cartesMaison = r.cartesMaison.filter((c) => c.id !== id)
    enregistrerCartesMaison(r.cartesMaison)
    // La carte sort de toutes les fiches. « Rejouer ce combat » ne peut plus la nommer.
    const sans = (f: Fiche): Fiche => { const { cartesMaison: coches, ...reste } = f; const gardees = (coches ?? []).filter((x) => x !== id); return gardees.length ? { ...reste, cartesMaison: gardees } : reste }
    r.fiches = r.fiches.map(sans)
    if (r.depart?.fiches.some((f) => f.cartesMaison?.includes(id))) r.depart = null
    sauver(r)
    dialogue.close()
    afficher()
    poserFocus(racine.querySelector<HTMLElement>('[data-cle="carte-creer"]:not(:disabled)') ?? racine.querySelector<HTMLElement>('main h1'))
  },
  'monstre-attaque-plus': () => changerAttaques(1),
  'monstre-attaque-moins': ({ id }) => changerAttaques(-1, Number(id)),
  'campagne-chemin': ({ id }) => {
    const c = choisirChemin(r.campagne!, Number(id))
    if (c === r.campagne) return
    // Une étape sans combat (ou un marchand vide, qui passe l'étape) : son écran s'ouvre.
    if (c.moment !== 'combat') return majCampagne(c)
    r.campagne = c
    lancerCombatCampagne()
  },
  'campagne-reprendre': () => { if (!r.partie) lancerCombatCampagne() },
  'campagne-repos-court': () => majCampagne(reposCourt(r.campagne!), false),
  'campagne-repos-long': () => majCampagne(reposLongCampagne(r.campagne!), false),
  'campagne-objet': ({ id }) => majCampagne(choisirObjet(r.campagne!, id!)),
  'campagne-autre': () => majCampagne(choisirObjet(r.campagne!, null)),
  'campagne-porteur': ({ id }) => {
    const c = r.campagne!
    if (c.butin?.choisi) majCampagne(prendreButin(c, c.butin.choisi, id!))
  },
  'campagne-carte': ({ heros, id }) => {
    const c = choisirCarte(r.campagne!, heros!, id || null)
    majCampagne(c, c.moment !== 'cartes')
  },
  'campagne-achat': ({ id }) => majCampagne(choisirAchat(r.campagne!, id!), false),
  'campagne-autre-achat': () => majCampagne(choisirAchat(r.campagne!, null), false),
  'campagne-acheter': ({ id }) => {
    const c = r.campagne!
    if (c.boutique?.choisi) majCampagne(acheter(c, c.boutique.choisi, id!), false)
  },
  'campagne-quitter-boutique': () => majCampagne(quitterBoutique(r.campagne!)),
  'campagne-sanctuaire': ({ id }) => majCampagne(sanctuaire(r.campagne!, id!)),
  'campagne-evenement': ({ choix, id }) => majCampagne(jouerEvenement(r.campagne!, Number(choix), id!), false),
  'campagne-evenement-suite': () => majCampagne(continuerEvenement(r.campagne!)),
  'campagne-rien': () => majCampagne(passer(r.campagne!)),
  'campagne-continuer': () => majCampagne(passer(r.campagne!)),
  'campagne-seconde': () => majCampagne(rejouerEtape(r.campagne!)),
  'campagne-renoncer': () => majCampagne(renoncer(r.campagne!)),
  'campagne-garder': () => {
    const c = r.campagne!
    if (c.moment !== 'fin' || c.issue !== 'victoire') return
    const fiches = garderHeros(c, r.fiches, FICHES_MAX)
    if (fiches.length === r.fiches.length) return void placeLibre()
    // Les nouvelles fiches ont un autre identifiant : elles reprennent l'image de leur héros.
    for (const [de, vers] of copiesDeHeros(c.heros, fiches.slice(r.fiches.length))) void copier(de, vers)
    r.fiches = fiches
    majCampagne(null, false)
    window.scrollTo(0, 0)
  },
  'campagne-terminer': () => {
    majCampagne(null, false)
    window.scrollTo(0, 0)
  },
  'campagne-abandonner': () => montrer(confirmationCampagne(r.langue)),
  'campagne-abandon-confirme': () => {
    dialogue.close()
    majCampagne(null, false)
    window.scrollTo(0, 0)
  },
  /** Le combat de la campagne est fini : la campagne reporte PV, emplacements et objets, ou constate la défaite. */
  'campagne-suite': () => {
    if (!vue?.campagne || !r.campagne) return
    sortirDuCombat(finirCombat(r.campagne, suite?.partie ?? vue.partie))
  },
  'campagne-abandon-combat': () => {
    dialogue.close()
    if (!vue?.campagne || !r.campagne) return
    const partie = suite?.partie ?? vue.partie
    // Le combat a pu finir derrière la fenêtre : une victoire reste une victoire.
    if (partie.phase === 'victoire' || partie.phase === 'defaite') return directes['campagne-suite']({})
    sortirDuCombat(abandonnerCombat(r.campagne, partie.manche))
  },
  rejouer: () => {
    if (vue?.campagne || vue?.tutoriel) return
    // La fin du combat a mis les fiches à jour : on repart de leur état de départ.
    if (!r.depart) return quitter()
    const avant = new Map(r.depart.fiches.map((f) => [f.id, f]))
    r.fiches = r.fiches.map((f) => avant.get(f.id) ?? f)
    demarrer(r.depart.monstres, r.depart.terrain ?? {}, r.depart.meneur === true)
  },
  quitter: () => { dialogue.close(); if (!vue?.campagne) quitter() },
  abandonner: () => {
    if (vue?.tutoriel) return quitterTuto()
    // Pendant l'animation du dernier coup, l'issue est déjà connue et les fiches à jour.
    const phase = (suite?.partie ?? vue!.partie).phase
    const fini = phase === 'victoire' || phase === 'defaite'
    if (vue!.campagne) {
      if (fini) directes['campagne-suite']({})
      else montrer(confirmation(r.langue, true))
    } else if (fini) quitter()
    else montrer(confirmation(r.langue))
  },
  fermer: () => dialogue.close(),
  // Les images du joueur : choisir, enlever, ou ouvrir le dialogue d'un type de monstre.
  'image-ouvrir': ({ genre, id }) => {
    if (genre !== 'monstre' || !id || !Object.hasOwn(PROFILS, id)) return
    ouverte = null
    montrer(vueDialogueImage('monstre', id, nomMonstre(PROFILS[id], r.langue), PROFILS[id].icone, r.langue))
  },
  'image-choisir': () => {
    zoneVisee = dialogue.querySelector<HTMLElement>('#zone-image')
    if (zoneVisee && !zoneVisee.dataset.occupe) choixImage.click()
  },
  'image-enlever': () => {
    const zone = dialogue.querySelector<HTMLElement>('#zone-image')
    if (zone) void retirer(zone, r.langue, poserFocus)
  },
  regles: () => montrer(vueRegles(r.langue, !vue)),
  // Le tutoriel : son combat est à part, et le joueur peut le quitter à tout moment.
  'tuto-lancer': () => lancerTuto(),
  'tuto-suivant': () => {
    if (!enLecon() || !LECONS[r.tutoriel.etape!].lire) return
    r.tutoriel.etape = r.tutoriel.etape! + 1
    sauver(r)
    afficher()
  },
  'tuto-passer': () => passerTuto(),
  'tuto-indice': () => {
    indice = true
    montreAvant = ''
    afficher()
  },
  'tuto-quitter': () => quitterTuto(),
  'tuto-accueil': () => quitterTuto(),
  /** La victoire est vue : l'écran de fin présente ce qu'il reste à découvrir. */
  'tuto-fin': () => {
    clearTimeout(minuteur)
    couper()
    suite = null
    vue = null
    r.tutoriel = { propose: false, etape: LECONS.length, partie: null }
    sauver(r)
    afficher()
    window.scrollTo(0, 0)
    poserFocus(racine.querySelector<HTMLElement>('#titre-tuto-fin'))
  },
  /** Chaque sujet de l'écran de fin mène à l'écran qui le traite, et au bouton qui compte. */
  'tuto-vers': ({ id }) => {
    const [ecranVoulu, cle] = ({ campagne: ['campagnes', undefined], creer: ['heros', 'creer'], importer: ['heros', 'importer'], meneur: ['libre', 'meneur'] } as Record<string, [Ecran, string | undefined]>)[id!] ?? ['menu', undefined]
    quitterTuto(ecranVoulu, cle)
    document.querySelector<HTMLElement>(`[data-cle="${CSS.escape(cle ?? '')}"]`)?.scrollIntoView({ block: 'center' })
  },
  'tuto-lancer-combat': () => {
    quitterTuto(groupePret(r).length ? 'libre' : 'menu')
    if (groupePret(r).length) directes.lancer({})
  },
  raccourcis: () => montrer(vueRaccourcis(r.langue, r.raccourcis)),
  'touche-changer': ({ id }) => attendreTouche(id as ActionTouche),
  'touches-origine': () => {
    attendue = null
    poserTouches({}, t(r.langue, 'clavier.origine.fait'))
  },
  srd: () => void avecSrd(ouvrirSrd),
  'srd-lire': ({ id, rang, langue }) => {
    // Depuis la liste, l'article s'ouvre dans la langue où la recherche l'a trouvé.
    if (langue) recherche.lecture = langue as Langue
    lireSrd(id!, rang)
  },
  langue: ({ id }) => {
    appliquerLangue(id as Langue)
    afficher()
  },
  'srd-langue': ({ id }) => {
    const haut = recherche.pile.length ? 0 : dialogue.scrollTop
    appliquerLangue(id as Langue)
    // L'accueil, derrière le dialogue, suit tout de suite le même choix.
    afficher()
    montrer(srd!.vueSrd())
    dialogue.scrollTop = haut
    poserFocus(dialogue.querySelector<HTMLElement>(`[data-a="srd-langue"][data-id="${id}"]`))
  },
  'srd-nom': ({ nom }) => void avecSrd((s) => {
    const id = s.articleDe(nom!)
    if (!id) return
    recherche.pile = []
    recherche.lecture = null
    lireSrd(id)
  }),
  'srd-retour': () => {
    const quitte = recherche.pile.pop()
    if (!recherche.pile.length) recherche.lecture = null
    montrer(srd!.vueSrd())
    const { haut, rang } = positions.pop() ?? { haut: 0 }
    dialogue.scrollTop = haut
    poserFocus(dialogue.querySelector<HTMLElement>(`[data-id="${quitte}"]${rang ? `[data-rang="${rang}"]` : ''}`))
  },
  'srd-tout': () => {
    const { length } = dialogue.querySelectorAll('.articles li')
    recherche.tout = true
    dialogue.querySelector('#srd-resultats')!.innerHTML = srd!.vueResultats()
    dialogue.querySelectorAll<HTMLElement>('.articles button')[length]?.focus()
  },
  journal: () => vue && montrer(vueJournal(vue.partie, r.langue)),
  fiche: ({ id }) => ouvrirFiche(r.fiches.find((f) => f.id === id)!, { supprimable: r.fiches.length > 1 }),
  creer: () => {
    if (placeLibre()) ouvrirFiche({ ...nouvelleFiche('guerrier'), id: nouvelId() }, { nouvelle: true })
  },
  importer: () => { if (placeLibre()) choixFichier.click() },
  'exporter-fichier': () => void exporterFichier(),
  'importer-fichier': () => choixPartage.click(),
  supprimer: ({ id }) => {
    const f = r.fiches.find((x) => x.id === id)!
    ouverte = null
    montrer(`<h2 id="titre-dialogue">${t(r.langue, 'dialogue.supprimer.titre', { nom: esc(f.nom) })}</h2><p>${t(r.langue, 'dialogue.supprimer.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer">${t(r.langue, 'dialogue.garder')}</button><button class="principal" data-a="effacer" data-id="${f.id}">${t(r.langue, 'fiche.supprimer')}</button></div>`)
  },
  effacer: ({ id }) => {
    r.fiches = r.fiches.filter((f) => f.id !== id)
    r.groupe = r.groupe.filter((x) => x !== id)
    r.auto = r.auto.filter((x) => x !== id)
    r.tutoriel.propose = false
    sauver(r)
    dialogue.close()
    afficher()
  },
  'retirer-objet': ({ id }) => {
    const caches = [...dialogue.querySelectorAll<HTMLInputElement>('input[name=objet]')].filter((x) => x.value === id)
    caches.at(-1)?.remove()
    if (ouverte) changerObjet(ouverte, id!, -1)
  },
  passer: () => {
    couper()
    if (suite) suite.file = []
    avancer()
  },
  vitesse: () => {
    r.rapide = !r.rapide
    vue!.rapide = r.rapide
    sauver(r)
    afficher()
  },
  auto: ({ id }) => {
    r.auto = r.auto.includes(id!) ? r.auto.filter((x) => x !== id) : [...r.auto, id!]
    vue!.auto = r.auto
    sauver(r)
    // Activé pendant un coup en attente : le réglage s'applique tout de suite.
    if (vue!.partie.phase === 'reaction') poursuivre(vue!.partie)
    else afficher()
  },
  figure: ({ id }) => { if (!suite) toucherFigure(id!) },
  actif: ({ id }) => toucherActif(id!),
  carte: ({ uid, refus: raison }) => {
    const v = vue!
    // Le bouton porte le texte du refus dans la langue ; on reprend le message du moteur pour qu'il suive un changement de langue.
    const h = v.partie.heros.find((x) => x.id === v.actif)!
    const enJeu = uid === BASE ? undefined : h.main.find((c) => c.uid === uid)
    const motif = raison ? motifRefusCarte(v.partie, h, uid === BASE ? baseDe(h) : CARTES[enJeu!.carte]) : null
    if (raison) Object.assign(v, { choisie: null, effort: [], emplacement: undefined, message: motif ?? raison })
    else Object.assign(v, { choisie: v.choisie === uid ? null : uid, effort: [], emplacement: undefined, message: '', examine: null })
    afficher()
    // Au clavier, une carte prise met le focus sur sa première cible, ou sur le bouton qui la joue ; dans le tutoriel, sur ce que la leçon montre.
    if (dernierClavier && v.choisie) poserFocus((enLecon() ? racine.querySelector<HTMLElement>('[data-tuto]') : null) ?? racine.querySelector<HTMLElement>('.figure[data-cible="true"]') ?? racine.querySelector<HTMLElement>('[data-a="jouer"]'))
    if (v.choisie) amener('.figure[data-cible="true"]')
  },
  effort: ({ uid }) => {
    const v = vue!
    v.effort = v.effort.includes(uid!) ? v.effort.filter((x) => x !== uid) : [...v.effort, uid!]
    afficher()
  },
  'niveau-sort': ({ niveau }) => {
    vue!.emplacement = Number(niveau)
    afficher()
  },
  jouer: () => faire({ type: 'carte', heros: vue!.actif, uid: vue!.choisie!, effort: vue!.effort, emplacement: vue!.emplacement }),
  esquive: () => faire({ type: 'esquive', heros: vue!.actif }),
  rang: () => faire({ type: 'rang', heros: vue!.actif }),
  fouiller: ({ id }) => faire({ type: 'fouiller', heros: vue!.actif, rang: id as Rang }),
  fin: () => {
    if (!vue || suite) return
    const demande = vueFinManche(vue.partie, r.langue)
    if (demande) montrer(demande)
    else faire({ type: 'fin' })
  },
  'fin-confirmee': () => {
    dialogue.close()
    faire({ type: 'fin' })
  },
  'meneur-attaque': ({ id }) => {
    if (!vue || suite) return
    const m = monstreDuMeneur()
    const attaque = Number(id)
    const choix = m && choixDuMeneur(vue.partie, m).find((o) => o.attaque === attaque)
    if (!m || !choix) return
    // Un soutien n'a pas de cible : l'attaque suffit.
    if (!choix.cibles.length) return meneurFaire({ type: 'meneur', monstre: m.id, attaque })
    vue.meneur = attaque
    afficher()
    focaliser('[data-a="meneur-cible"]')
  },
  'meneur-cible': ({ id }) => {
    const m = monstreDuMeneur()
    if (vue && !suite && m && vue.meneur != null) meneurFaire({ type: 'meneur', monstre: m.id, attaque: vue.meneur, cible: id })
  },
  'meneur-auto': () => {
    const m = monstreDuMeneur()
    if (vue && !suite && m) meneurFaire({ type: 'meneur', monstre: m.id, auto: true })
  },
  'meneur-tous': () => {
    if (!vue || suite || !vue.partie.attenteMeneur) return
    let partie = vue.partie
    for (const monstre of partie.attenteMeneur!) partie = agir(partie, { type: 'meneur', monstre, auto: true })
    poursuivre(partie)
    focaliser('[data-cle="fin"]')
  },
  reagir: ({ id, uid }) => faire({ type: 'reagir', heros: id!, uid: uid! }),
  laisser: () => faire({ type: 'laisser' }),
}

/** Monstre dont le meneur choisit en ce moment : le premier de la liste d'attente. */
const monstreDuMeneur = () => vue?.partie.monstres.find((m) => m.id === vue!.partie.attenteMeneur?.[0])

/** Met le focus sur le premier bouton qui correspond : le bouton cliqué a disparu avec le choix. */
const focaliser = (sel: string) => poserFocus(racine.querySelector<HTMLElement>(sel))

/** Un choix du meneur ; le focus passe au monstre suivant, ou au bouton de fin de manche quand tout est choisi. */
function meneurFaire(a: Action) {
  faire(a)
  focaliser('[data-a="meneur-attaque"], [data-cle="fin"]')
}

function toucherActif(id: string) {
  Object.assign(vue!, { actif: id, choisie: null, effort: [], emplacement: undefined, message: '', examine: null })
  afficher()
}

// ---------- SRD ----------

/** Défilement et renvoi suivi dans chaque page quittée, pour y revenir au même endroit. */
let positions: { haut: number; rang?: string }[] = []

/** Le lecteur du SRD et ses textes, une fois chargés : une page du SRD n'est jamais à l'écran avant. */
let srd: typeof import('./srd') | null = null

/** Charge le SRD s'il ne l'est pas encore, puis fait `ouvrir`. Si le joueur ferme la fenêtre d'attente ou en ouvre une autre, rien ne s'ouvre. */
async function avecSrd(ouvrir: (s: NonNullable<typeof srd>) => void) {
  if (srd) return ouvrir(srd)
  montrer(vueAttenteSrd('srd.chargement'))
  const attente = dialogue.firstElementChild!
  const attendu = () => dialogue.open && attente.isConnected
  try {
    srd = await import('./srd')
  } catch {
    if (attendu()) montrer(vueAttenteSrd('srd.chargement.echec'))
    return
  }
  if (!attendu()) return
  ouvrir(srd)
  // L'article a pu ne pas exister : la fenêtre d'attente ne reste pas.
  if (attente.isConnected) dialogue.close()
  // La fenêtre était déjà ouverte : `autofocus` n'agit plus.
  else if (!dialogue.contains(document.activeElement)) poserFocus(dialogue.querySelector<HTMLElement>(auDoigt ? 'h2' : '[autofocus]') ?? dialogue.querySelector<HTMLElement>('h2'))
}

const vueAttenteSrd = (texte: 'srd.chargement' | 'srd.chargement.echec') => `<div class="srd"><div class="tete"><h2 id="titre-dialogue">${t(r.langue, 'srd.titre')}</h2><button type="button" class="secondaire" data-a="fermer">${t(r.langue, 'srd.fermer')}</button></div><p role="status">${t(r.langue, texte)}</p></div>`

function ouvrirSrd() {
  recherche.pile = []
  recherche.lecture = null
  positions = []
  montrer(srd!.vueSrd())
}

function lireSrd(id: string, rang?: string) {
  // Ouvert depuis le combat, l'article n'a pas de page à retrouver.
  if (!recherche.pile.length) positions = []
  positions.push({ haut: dialogue.open ? dialogue.scrollTop : 0, rang })
  recherche.pile.push(id)
  montrer(srd!.vueSrd())
  poserFocus(dialogue.querySelector<HTMLElement>('#titre-dialogue'))
}

/** Seule la liste change, pour ne pas gêner la saisie. */
dialogue.addEventListener('input', (e) => {
  const champ = e.target as HTMLInputElement | HTMLSelectElement
  const nom = champ.dataset.srd as 'texte' | 'partie' | undefined
  if (!nom) return
  recherche[nom] = champ.value
  recherche.tout = false
  dialogue.querySelector('#srd-compte')!.textContent = srd!.vueCompte()
  dialogue.querySelector('#srd-resultats')!.innerHTML = srd!.vueResultats()
})

/** Recherche de monstres : seule la liste change, pour ne pas gêner la saisie. */
racine.addEventListener('input', (e) => {
  const champ = e.target as HTMLInputElement | HTMLSelectElement
  const nom = champ.dataset.filtre as 'texte' | 'type' | 'force' | undefined
  if (!nom) return
  filtre[nom] = champ.value
  filtre.tout = false
  racine.querySelector('#trouves')!.innerHTML = vueTrouves(r)
})

/** Recherche dans « Mes rencontres » : seuls la liste et la phrase sont redessinées, le champ garde focus, curseur et texte. */
racine.addEventListener('input', (e) => {
  const champ = e.target as HTMLInputElement
  if (!champ.matches?.('input[data-rencontre-recherche]')) return
  rechercheListe.texte = champ.value.slice(0, 40)
  const ou = racine.querySelector('#rencontres-resultats')
  if (ou) ou.outerHTML = vueListeRencontres(r, choixListe.difficulte)
  // « Au hasard » suit la frappe : grisé quand rien n'est affiché.
  const hasard = racine.querySelector<HTMLButtonElement>('[data-a="rencontre-hasard"]')
  if (hasard && groupePret(r).length) {
    const vide = !rencontresTirables(r, choixListe.difficulte).length
    hasard.disabled = vide
    if (vide) { hasard.setAttribute('aria-disabled', 'true'); hasard.setAttribute('aria-describedby', 'rencontre-raison-hasard') }
    else { hasard.removeAttribute('aria-disabled'); hasard.removeAttribute('aria-describedby') }
  }
})

/** « Difficulté » de « Mes rencontres » : range le choix (jamais enregistré), redessine, et le focus reste sur le menu. */
racine.addEventListener('change', (e) => {
  const champ = e.target as HTMLSelectElement
  if (!champ.matches?.('select[data-liste]')) return
  choixListe.difficulte = difficulteDuMenu(champ.value)
  afficher()
  poserFocus(racine.querySelector<HTMLElement>('[data-cle="rencontre-liste-difficulte"]'))
})

/** « Histoire » de « Combat libre » : choisit la première troupe de la liste, et le focus reste sur le menu. */
racine.addEventListener('change', (e) => {
  const champ = e.target as HTMLSelectElement
  if (!champ.matches?.('select[data-histoire]')) return
  const troupe = troupesDe(champ.value as IdRecit | 'generales')[0]
  if (!troupe) return
  r.rencontre = troupe.id
  sauver(r)
  afficher()
  poserFocus(racine.querySelector<HTMLElement>('[data-cle="histoire-libre"]'))
})

/** « Trier par » de « Mes rencontres » : range le choix (jamais enregistré), redessine, et le focus reste sur le menu. */
racine.addEventListener('change', (e) => {
  const champ = e.target as HTMLSelectElement
  if (!champ.matches?.('select[data-tri]')) return
  triListe.tri = triDuMenu(champ.value)
  afficher()
  poserFocus(racine.querySelector<HTMLElement>('[data-cle="rencontre-tri"]'))
})

/** Terrain de « Combat libre » : un menu ou la case change le terrain réglé ; le focus revient sur ce menu (par son `data-cle`). */
racine.addEventListener('change', (e) => {
  const champ = e.target as HTMLInputElement | HTMLSelectElement
  const nom = champ.dataset.terrain
  if (!nom) return
  const { terrain } = r.terrainLibre
  const zone = lieuDeZone(terrain)
  let suite: Terrain = terrain
  if (nom.startsWith('couvert-')) {
    const [, camp, rang] = nom.split('-') as [string, Camp, Rang]
    suite = reglerTerrain(terrain, { camp, rang, couvert: champ.value || undefined })
  } else {
    const [camp, rang] = nom === 'rang' ? champ.value.split('-') as [Camp, Rang] : zone ? [zone.camp, zone.rang] : [undefined, undefined]
    const mobile = nom === 'mobile' ? (champ as HTMLInputElement).checked : terrain.dangerMobile === true
    suite = reglerZone(terrain, { id: nom === 'zone' ? champ.value || undefined : zone?.id, camp, rang, mobile })
  }
  r.terrainLibre = { ...r.terrainLibre, terrain: suite }
  sauver(r)
  afficher()
})

/** Pendant une leçon, une commande hors leçon est refusée gentiment, avec un rappel dans la bulle ; infobulles, journal, règles et SRD restent ouverts. */
function permisDansTutoriel(nom: string, d: DOMStringMap): boolean {
  // Pendant l'animation d'un coup, le jeu ignore déjà les commandes de combat.
  if (!enLecon() || suite) return true
  if (admise(LECONS[r.tutoriel.etape!], { nom, id: d.id, uid: d.uid }, etatTuto())) {
    if (refusTuto) {
      refusTuto = false
      majTuto()
    }
    return true
  }
  refusTuto = true
  majTuto()
  return false
}

/** La commande d'un bouton : un clic et un raccourci passent par ici, donc avec les mêmes refus et les mêmes confirmations. */
function executer(nom: string, d: DOMStringMap = {}) {
  if (!permisDansTutoriel(nom, d)) return
  if (commandes[nom]) {
    commandes[nom](d)
    sauver(r)
    afficher()
  } else directes[nom]?.(d)
}

// Les navigateurs ne laissent créer le contexte audio qu'après un geste du joueur.
for (const geste of ['pointerdown', 'keydown', 'touchstart']) document.addEventListener(geste, autoriser, { capture: true, passive: true })

document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-a]')
  if (b) executer(b.dataset.a!, b.dataset)
})

// ---------- Fiches et import ----------

/** Relit la feuille importée avec la classe et le niveau choisis. */
type Relire = (classe: Classe, niveau: number) => ReturnType<typeof interpreter>

let ouverte: { fiche: Fiche; options: OptionsFiche; relire?: Relire } | null = null
/** Feuilles choisies ensemble, vérifiées l'une après l'autre. */
let attente: { fichier: string; montrer: () => void }[] = []
/** Import en cours de lecture ; fermer le dialogue l'annule. */
let lectureEnCours: symbol | null = null

const nouvelId = () => `p-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`

function placeLibre(): boolean {
  if (r.fiches.length < FICHES_MAX) return true
  montrer(`<h2 id="titre-dialogue">${t(r.langue, 'dialogue.complet.titre')}</h2><p>${t(r.langue, 'dialogue.complet.texte', { max: FICHES_MAX })}</p><div class="actions"><button class="principal" data-a="fermer">${t(r.langue, 'fiche.fermer')}</button></div>`)
  return false
}

/** Sorts choisis mais trop hauts pour le niveau affiché : ils reviennent si le niveau remonte. */
let enAttente: string[] = []

function ouvrirFiche(fiche: Fiche, options: OptionsFiche, relire?: Relire, sorts: string[] = []) {
  enAttente = sorts.filter((id) => !fiche.sorts?.includes(id))
  ouverte = { fiche, options, relire }
  montrer(vueFiche(fiche, options, r.langue))
}

// ---------- Monstres maison ----------

/** Le formulaire de monstre ouvert : l'identifiant et l'état « pas encore enregistré ». */
let editeurMonstre: { id: string; nouveau: boolean; avis: Laisse[] } | null = null

/** Un monstre du combat en cours, ou nommé par la copie de la campagne maison en cours, ne peut être ni modifié ni supprimé. */
const monstreUtilise = (id: string) => utiliseParPartie(r.partie, id) || (!!r.campagne?.maison && monstresDe(r.campagne.maison).includes(id))

/** Le message du refus : le monstre est dans le combat en cours, ou dans la campagne maison en cours. */
const cleUtilise = (id: string) => (utiliseParPartie(r.partie, id) ? 'maison.utilise' : 'campagneMaison.utilise') as 'maison.utilise' | 'campagneMaison.utilise'

function montrerMessage(cleTexte: 'maison.complet' | 'maison.utilise' | 'campagneMaison.utilise' | 'maison.copie.refus', valeurs: Record<string, number> = {}) {
  editeurMonstre = null
  montrer(`<h2 id="titre-dialogue">${t(r.langue, 'maison.creer')}</h2><p role="status">${t(r.langue, cleTexte, valeurs)}</p><div class="actions"><button class="principal" data-a="fermer">${t(r.langue, 'fiche.fermer')}</button></div>`)
}

/** `avis` : ce qu'une copie a laissé de côté ; sans lui, le formulaire garde celui qu'il avait (il se redessine à chaque changement d'attaque). */
function ouvrirMonstre(def: DefMonstre, erreurs: Erreur[], nouveau: boolean, avis?: Laisse[]) {
  const garde = avis ?? editeurMonstre?.avis ?? []
  editeurMonstre = { id: def.id, nouveau, avis: garde }
  ouverte = null
  montrer(vueEditeurMonstre(def, erreurs, r.langue, nouveau, garde))
}

/** Ce que le formulaire ouvert contient. */
const monstreSaisi = () => defDeSaisie(new FormData(dialogue.querySelector<HTMLFormElement>('#form-monstre')!), editeurMonstre!.id)

/** Ajoute (`sens` 1) ou retire (`sens` -1, l'attaque `place`) une attaque, sans perdre le reste de la saisie. */
function changerAttaques(sens: 1 | -1, place = 0) {
  if (!editeurMonstre) return
  const def = monstreSaisi()
  if (sens > 0 && def.attaques.length < BORNES.attaquesMax) def.attaques.push(attaqueVide())
  if (sens < 0 && def.attaques.length > BORNES.attaquesMin) def.attaques.splice(place, 1)
  const position = dialogue.scrollTop
  ouvrirMonstre(def, [], editeurMonstre.nouveau)
  dialogue.scrollTop = position
  poserFocus(dialogue.querySelector<HTMLElement>(sens > 0 ? `#m-a${def.attaques.length - 1}-nom` : '[data-a="monstre-attaque-plus"]') ?? dialogue.querySelector<HTMLElement>('#m-nom'))
}

/** Enregistre le monstre du formulaire, ou le montre avec ses erreurs : rien n'est gardé tant qu'un champ est faux. */
function enregistrerMonstre() {
  if (!editeurMonstre) return
  const { id, nouveau } = editeurMonstre
  const def = monstreSaisi()
  const erreurs = validerMonstre(def, r.monstresMaison.filter((m) => m.id !== id))
  if (nouveau && r.monstresMaison.length >= BORNES.total) return montrerMessage('maison.complet', { max: BORNES.total })
  if (monstreUtilise(id)) return montrerMessage(cleUtilise(id))
  if (erreurs.length) {
    const position = dialogue.scrollTop
    ouvrirMonstre(def, erreurs, nouveau)
    dialogue.scrollTop = position
    const premier = erreurs[0].champ
    poserFocus(dialogue.querySelector<HTMLElement>(`[aria-invalid="true"]`) ?? document.getElementById(`m-${premier.replace('.', '-')}`) ?? dialogue.querySelector<HTMLElement>('#erreurs-monstre'))
    return
  }
  const propre: DefMonstre = { ...def, nom: def.nom.trim(), description: def.description.trim(), attaques: def.attaques.map((a) => ({ ...a, nom: a.nom.trim() })) }
  r.monstresMaison = nouveau ? [...r.monstresMaison, propre] : r.monstresMaison.map((m) => (m.id === id ? propre : m))
  enregistrerMonstresMaison(r.monstresMaison)
  sauver(r)
  dialogue.close()
  afficher()
}

// ---------- Campagnes maison ----------

/** Le formulaire de campagne ouvert : la campagne telle qu'elle était à l'ouverture (d'où vient « copie gardée ») et l'état « pas encore enregistrée ». */
let editeurCampagne: { def: CampagneMaison; nouveau: boolean } | null = null

function montrerMessageCampagne(cleTexte: 'campagneMaison.complet', valeurs: Record<string, number> = {}) {
  editeurCampagne = null
  montrer(`<h2 id="titre-dialogue">${t(r.langue, 'campagneMaison.creer')}</h2><p role="status">${t(r.langue, cleTexte, valeurs)}</p><div class="actions"><button class="principal" data-a="fermer">${t(r.langue, 'fiche.fermer')}</button></div>`)
}

/** `def` : ce que le formulaire montre (à l'ouverture, la campagne ; après une erreur, la saisie, avec les copies de combat gardées). */
function ouvrirCampagne(def: CampagneMaison, erreurs: ReturnType<typeof validerCampagne>, nouveau: boolean) {
  editeurCampagne = { def: structuredClone(def), nouveau }
  ouverte = null
  montrer(vueEditeurCampagne(def, erreurs, r, r.langue, nouveau))
}

/** Enregistre la campagne du formulaire, ou le montre avec ses erreurs : rien n'est gardé tant qu'un champ est faux. */
function enregistrerCampagne() {
  if (!editeurCampagne) return
  const { def: avant, nouveau } = editeurCampagne
  const saisie = campagneDeSaisie(new FormData(dialogue.querySelector<HTMLFormElement>('#form-campagne')!), avant.id, avant, r.rencontresMaison)
  const autres = r.campagnesMaison.filter((x) => x.id !== avant.id)
  const erreurs = validerCampagne(saisie, (m) => Object.hasOwn(PROFILS, m), nouveau ? autres : [])
  if (erreurs.length) {
    const position = dialogue.scrollTop
    // Le menu montre maintenant les copies de la saisie : « copie gardée » doit s'y retrouver.
    editeurCampagne = { def: saisie, nouveau }
    montrer(vueEditeurCampagne(saisie, erreurs, r, r.langue, nouveau))
    dialogue.scrollTop = position
    poserFocus(dialogue.querySelector<HTMLElement>('[aria-invalid="true"]') ?? document.getElementById(idChamp(erreurs[0].champ)) ?? dialogue.querySelector<HTMLElement>('#erreurs-campagne'))
    return
  }
  const propre: CampagneMaison = {
    ...saisie, nom: saisie.nom.trim(), accroche: saisie.accroche.trim(), ouverture: saisie.ouverture.trim(), victoire: saisie.victoire.trim(), defaite: saisie.defaite.trim(),
    lieux: saisie.lieux.map((x) => ({ nom: x.nom.trim(), scene: x.scene.trim() })),
  }
  r.campagnesMaison = nouveau ? [...r.campagnesMaison, propre] : r.campagnesMaison.map((x) => (x.id === propre.id ? propre : x))
  editeurCampagne = null
  sauver(r)
  dialogue.close()
  afficher()
}

// ---------- Rencontres maison ----------

/** La boîte « Enregistrer cette rencontre » ouverte : la troupe à garder, figée à l'ouverture. `null` : fermée ou déjà enregistrée (un double clic n'enregistre qu'une fois). */
let editeurRencontre: { id?: string; monstres: string[]; terrain: Terrain | undefined; /** Ouverte depuis l'écran de fin. */ fin?: true } | null = null
/** L'identifiant de la rencontre dont la boîte « Renommer » est ouverte. `null` : fermée ou déjà validée. */
let renommage: string | null = null

/** Renomme la rencontre, ou redit l'erreur dans la boîte. La rencontre elle-même ne compte pas dans l'unicité du nom. */
function renommerRencontreSaisie() {
  if (!renommage) return
  const id = renommage
  const nom = String(new FormData(dialogue.querySelector<HTMLFormElement>('#form-renommer')!).get('nom') ?? '')
  const gardees = rencontresVisibles(r)
  const cible = gardees.find((x) => x.id === id)
  renommage = null
  if (!cible) return dialogue.close()
  const erreur = validerRencontre(nom, cible.monstres, gardees.filter((x) => x.id !== id))
  if (erreur) {
    renommage = id
    montrer(vueFormulaireRenommer(nom, erreur, r.langue))
    poserFocus(dialogue.querySelector<HTMLElement>('[aria-invalid="true"]') ?? dialogue.querySelector<HTMLElement>('#erreur-rencontre'))
    return
  }
  // Un nom inchangé n'écrit rien.
  if (nom.trim() !== cible.nom) {
    r.rencontresMaison = renommerRencontre(gardees, id, nom)
    sauver(r)
  }
  dialogue.close()
  afficher()
  focusSiLigneSortie(id)
}

/** Le champ « Chercher » si une recherche est active, sinon le menu « Difficulté » si un niveau est choisi, sinon rien. */
function champFiltreActif(): HTMLElement | null {
  if (motsCherches(rechercheListe.texte).length) return racine.querySelector<HTMLElement>('[data-cle="rencontre-recherche"]')
  return choixListe.difficulte !== 'toutes' ? racine.querySelector<HTMLElement>('[data-cle="rencontre-liste-difficulte"]') : null
}

/** Une action peut faire sortir la ligne de la recherche ou du niveau : le focus va alors au champ (ou au menu). */
function focusSiLigneSortie(id: string) {
  if (!racine.querySelector(`[data-cle="rencontre-charger-${CSS.escape(id)}"]`)) poserFocus(champFiltreActif())
}

/** Monte ou descend une rencontre. Le focus reste sur le même bouton de la même rencontre ; s'il est grisé, il passe à l'autre bouton de déplacement. */
function deplacerEtFocus(id: string | undefined, sens: -1 | 1) {
  const gardees = rencontresVisibles(r)
  const liste = deplacerRencontre(gardees, id ?? '', sens)
  if (liste === gardees || !id) return
  r.rencontresMaison = liste
  sauver(r)
  afficher()
  const bouton = (a: string) => racine.querySelector<HTMLElement>(`[data-cle="rencontre-${a}-${CSS.escape(id)}"]:not(:disabled)`)
  const meme = sens === -1 ? 'monter' : 'descendre'
  const autre = sens === -1 ? 'descendre' : 'monter'
  poserFocus(bouton(meme) ?? bouton(autre) ?? racine.querySelector<HTMLElement>('main h1'))
}

function montrerMessageRencontre(cleTexte: 'rencontreMaison.err.troupe.vide' | 'rencontreMaison.err.plein') {
  editeurRencontre = null
  montrer(`<h2 id="titre-dialogue">${t(r.langue, 'rencontreMaison.enregistrer')}</h2><p role="status">${t(r.langue, cleTexte)}</p><div class="actions"><button class="principal" data-a="fermer">${t(r.langue, 'fiche.fermer')}</button></div>`)
}

/** Enregistre la troupe sous le nom saisi, ou redit l'erreur dans la boîte : rien n'est gardé tant que le nom ou la troupe est faux. */
function enregistrerRencontre() {
  if (!editeurRencontre) return
  const { monstres, terrain, fin } = editeurRencontre
  const nom = String(new FormData(dialogue.querySelector<HTMLFormElement>('#form-rencontre')!).get('nom') ?? '')
  const gardees = rencontresVisibles(r)
  const erreur = validerRencontre(nom, monstres, gardees)
  if (erreur) {
    montrer(vueFormulaireRencontre(nom, monstres, terrain, erreur, r.langue))
    poserFocus(dialogue.querySelector<HTMLElement>('[aria-invalid="true"]') ?? dialogue.querySelector<HTMLElement>('#erreur-rencontre'))
    return
  }
  editeurRencontre = null
  r.rencontresMaison = [...gardees, { id: nouvelIdRencontre(gardees), nom: nom.trim(), monstres: [...monstres], ...(terrain ? { terrain } : {}) }]
  // Une rencontre toute neuve ne doit pas être cachée par le filtre.
  choixListe.difficulte = 'toutes'
  rechercheListe.texte = ''
  sauver(r)
  dialogue.close()
  if (fin && vue) {
    // L'écran de fin reste : le bouton disparaît, le message d'état le dit, le focus va sur « Retour ».
    vue = { ...vue, gardee: nom.trim() }
    const etat = racine.querySelector('#fin-gardee')
    racine.querySelector('[data-a="rencontre-garder"]')?.remove()
    racine.querySelector('#fin-plein')?.remove()
    if (etat) etat.textContent = t(r.langue, 'rencontreMaison.gardee', { nom: nom.trim() })
    poserFocus(racine.querySelector<HTMLElement>('[data-cle="quitter-fin"]'))
    return
  }
  afficher()
  // À la 20e rencontre, le bouton est grisé : le focus va sur le titre de la zone.
  if (!racine.querySelector('[data-cle="rencontre-enregistrer"]:not(:disabled)')) poserFocus(racine.querySelector<HTMLElement>('#t-mes-rencontres'))
}

// ---------- Cartes maison ----------

/** Le formulaire de carte ouvert : l'identifiant et l'état « pas encore enregistrée ». */
let editeurCarte: { id: string; nouveau: boolean } | null = null

function montrerMessageCarte(cleTexte: 'carteMaison.complet' | 'carteMaison.utilise', valeurs: Record<string, number> = {}) {
  editeurCarte = null
  montrer(`<h2 id="titre-dialogue">${t(r.langue, 'carteMaison.creer')}</h2><p role="status">${t(r.langue, cleTexte, valeurs)}</p><div class="actions"><button class="principal" data-a="fermer">${t(r.langue, 'fiche.fermer')}</button></div>`)
}

function ouvrirCarte(def: DefCarte, erreurs: Erreur[], nouveau: boolean) {
  editeurCarte = { id: def.id, nouveau }
  ouverte = null
  montrer(vueEditeurCarte(def, erreurs, r.langue, nouveau))
}

/** Ce que le formulaire de carte ouvert contient. */
const carteSaisie = () => carteDeSaisie(new FormData(dialogue.querySelector<HTMLFormElement>('#form-carte')!), editeurCarte!.id)

/** Enregistre la carte du formulaire, ou le montre avec ses erreurs : rien n'est gardé tant qu'un champ est faux. */
function enregistrerCarte() {
  if (!editeurCarte) return
  const { id, nouveau } = editeurCarte
  const def = carteSaisie()
  const erreurs = validerCarte(def, r.cartesMaison.filter((c) => c.id !== id))
  if (nouveau && r.cartesMaison.length >= BORNES_CARTES.total) return montrerMessageCarte('carteMaison.complet', { max: BORNES_CARTES.total })
  if (carteUtilisee(r.partie, id)) return montrerMessageCarte('carteMaison.utilise')
  if (erreurs.length) {
    const position = dialogue.scrollTop
    ouvrirCarte(def, erreurs, nouveau)
    dialogue.scrollTop = position
    poserFocus(dialogue.querySelector<HTMLElement>('[aria-invalid="true"]') ?? document.getElementById(`c-${erreurs[0].champ}`) ?? dialogue.querySelector<HTMLElement>('#erreurs-carte'))
    return
  }
  const propre: DefCarte = { ...def, nom: def.nom.trim(), description: def.description.trim() }
  r.cartesMaison = nouveau ? [...r.cartesMaison, propre] : r.cartesMaison.map((c) => (c.id === id ? propre : c))
  enregistrerCartesMaison(r.cartesMaison)
  sauver(r)
  dialogue.close()
  afficher()
}

const choixFichier = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/pdf,.pdf', multiple: true, hidden: true })
choixFichier.id = 'choix-feuille'
document.body.append(choixFichier)
choixFichier.addEventListener('change', () => {
  const fichiers = [...choixFichier.files!]
  choixFichier.value = ''
  void importer(fichiers)
})

// ---------- Sauvegarde dans un fichier ----------

/** Le dernier résultat, montré dans « Options » ; perdu au rechargement, jamais enregistré. */
let etatFichier: EtatFichier | undefined

/** Montre le résultat dans la zone `role="status"` : elle est remplie après l'affichage, pour que les lecteurs d'écran l'annoncent. */
function annoncerFichier(e: EtatFichier) {
  // Le joueur a pu quitter « Options » pendant la lecture ou l'enregistrement.
  if (vue || ecran.campagne || ecranHors !== 'options') return
  etatFichier = undefined
  afficher()
  const zone = racine.querySelector<HTMLElement>('[data-cle="etat-fichier"]')
  if (zone) zone.innerHTML = phrasesFichier(r.langue, e).map((p) => `<p>${esc(p)}</p>`).join('')
  etatFichier = e
}

const deuxChiffres = (n: number) => String(n).padStart(2, '0')

/** Une page affichée dans claude.ai ne peut pas télécharger seule : l'hôte y offre `downloads`. Ailleurs, `claude` n'existe pas. */
interface Telechargements { save(f: { filename: string; data: string }): Promise<unknown> }
const hote = (window as { claude?: { use?: (nom: string) => Promise<unknown> } }).claude
// Demandé dès l'ouverture : la réponse est prête au moment du clic.
let telechargements: Telechargements | null = null
void hote?.use?.('downloads').then((d) => { telechargements = d as Telechargements | null }, () => {})

async function exporterFichier() {
  const contenu = exporter(r)
  const jour = new Date()
  const nom = `lames-et-destin-${jour.getFullYear()}-${deuxChiffres(jour.getMonth() + 1)}-${deuxChiffres(jour.getDate())}.json`
  const texte = JSON.stringify(contenu, null, 2)
  if (telechargements) {
    try {
      await telechargements.save({ filename: nom, data: texte })
    } catch {
      return annoncerFichier({ echec: true })
    }
  } else telecharger(nom, texte)
  annoncerFichier({ exporte: { heros: contenu.fiches.length, cartes: contenu.cartesMaison.length, monstres: contenu.monstresMaison.length, rencontres: contenu.rencontresMaison.length } })
}

function telecharger(nom: string, texte: string) {
  const url = URL.createObjectURL(new Blob([texte], { type: 'application/json' }))
  const lien = Object.assign(document.createElement('a'), { href: url, download: nom, hidden: true })
  document.body.append(lien)
  lien.click()
  lien.remove()
  // Certains navigateurs ont besoin d'un instant pour démarrer le téléchargement avant que l'adresse soit libérée.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const choixPartage = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json', hidden: true })
choixPartage.id = 'choix-partage'
document.body.append(choixPartage)
choixPartage.addEventListener('change', () => {
  const fichier = choixPartage.files?.[0]
  choixPartage.value = ''
  if (fichier) void importerFichier(fichier)
})

async function importerFichier(fichier: File) {
  // Trop gros : refusé sans même le lire.
  if (fichier.size > TAILLE_MAX) return annoncerFichier({ raison: 'taille' })
  let texte = ''
  try {
    texte = await fichier.text()
  } catch {
    return annoncerFichier({ raison: 'json' })
  }
  const lu = lirePartage(texte)
  if (!lu.ok) return annoncerFichier({ raison: lu.raison })
  const { reglages, bilan } = fusionner(r, lu.partage, nouvelId, FICHES_MAX)
  r.fiches = reglages.fiches
  r.cartesMaison = reglages.cartesMaison
  r.monstresMaison = reglages.monstresMaison
  r.rencontresMaison = reglages.rencontresMaison
  enregistrerCartesMaison(r.cartesMaison)
  enregistrerMonstresMaison(r.monstresMaison)
  if (bilan.heros) r.tutoriel.propose = false
  sauver(r)
  annoncerFichier({ bilan })
}

async function importer(fichiers: File[]) {
  if (!fichiers.length) return
  montrer(`<h2 id="titre-dialogue">${t(r.langue, 'dialogue.lecture.titre')}</h2><p role="status">${t(r.langue, 'dialogue.lecture.texte')}</p>`)
  const jeton = (lectureEnCours = Symbol())
  const etapes: typeof attente = []
  // Le lecteur de PDF n'est chargé qu'ici. Sans réseau, le fichier n'y est pour rien : le message le dit.
  const lecteur = await import('../import/pdf').catch(() => null)
  for (const f of fichiers) {
    if (!lecteur) {
      etapes.push({ fichier: f.name, montrer: () => montrer(vueErreurImport(f.name, t(r.langue, 'dialogue.lecteur.echec'), r.langue)) })
      continue
    }
    try {
      const champs = await lecteur.lirePdf(f)
      const { fiche, lecture } = interpreter(champs, f.name)
      const montrerFiche = () => ouvrirFiche({ ...fiche, id: nouvelId() }, { nouvelle: true, lecture }, (classe, niveau) => interpreter(champs, f.name, classe, niveau))
      etapes.push({ fichier: f.name, montrer: montrerFiche })
    } catch (e) {
      const raison = e instanceof FeuilleIllisible ? e.motif : t(r.langue, 'dialogue.illisible')
      etapes.push({ fichier: f.name, montrer: () => montrer(vueErreurImport(f.name, raison, r.langue)) })
    }
  }
  if (lectureEnCours !== jeton) return
  lectureEnCours = null
  attente = etapes
  feuilleSuivante()
}

function feuilleSuivante() {
  if (attente.length && r.fiches.length >= FICHES_MAX) {
    const restent = attente.map((x) => x.fichier)
    attente = []
    montrer(`<h2 id="titre-dialogue">${t(r.langue, 'dialogue.complet.titre')}</h2><p>${t(r.langue, 'dialogue.complet.import', { max: FICHES_MAX })}</p><ul class="puces">${restent.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="actions"><button class="principal" data-a="fermer">${t(r.langue, 'fiche.fermer')}</button></div>`)
  } else attente.shift()?.montrer()
}

dialogue.addEventListener('close', () => {
  ouverte = null
  editeurMonstre = null
  editeurCarte = null
  editeurRencontre = null
  renommage = null
  lectureEnCours = null
  const actif = document.activeElement
  if (ouvreur && (actif === document.body || dialogue.contains(actif))) focaliser(`[data-cle="${CSS.escape(ouvreur)}"]`)
  ouvreur = undefined
  programmerMenage()
  feuilleSuivante()
})

// ---------- Images du joueur ----------

/** Le bloc d'image dont le joueur est en train de choisir le fichier. */
let zoneVisee: HTMLElement | null = null

const choixImage = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true })
choixImage.id = 'choix-image'
document.body.append(choixImage)
choixImage.addEventListener('change', () => {
  const fichier = choixImage.files?.[0]
  choixImage.value = ''
  const zone = zoneVisee
  zoneVisee = null
  if (fichier && zone?.isConnected) void traiter(zone, fichier, r.langue, poserFocus)
})
// Fichier non choisi : le focus revient sur le bouton.
choixImage.addEventListener('cancel', () => {
  poserFocus(zoneVisee?.querySelector<HTMLElement>('[data-a="image-choisir"]'))
  zoneVisee = null
})

/** Enlève les images des héros dont plus rien ne se sert (fiche supprimée, campagne finie…). Une fois par tour de page, après l'affichage. */
let menagePrevu = 0
function programmerMenage() {
  clearTimeout(menagePrevu)
  menagePrevu = window.setTimeout(() => void menageImages(heroisUtilises(r, ouverte ? [ouverte.fiche.id] : [])), 0)
}

/** Fiche telle que saisie dans le formulaire, ramenée dans les bornes. */
function ficheSaisie(form: HTMLFormElement): Fiche {
  const donnees = new FormData(form)
  const { nom, classe, niveau, pvMax, pv, ca, attaque, ...reste } = Object.fromEntries(donnees) as Record<string, string>
  const avant = ouverte!.fiche
  const sorts = donnees.getAll('sort') as string[]
  // Tant que le joueur ne touche à rien, les sorts conseillés suivent le niveau.
  const conseils = sortsConseilles(avant.classe, avant.niveau)
  const suivis = !avant.sorts && sorts.length === conseils.length && conseils.every((id) => sorts.includes(id))
  const nombre = (v: string | undefined) => (v === undefined || v.trim() === '' ? NaN : Number(v))
  // Un changement de classe ou de niveau donne tous les emplacements correspondants.
  const memes = classe === avant.classe && Number(niveau) === avant.niveau
  const saisie = normaliser({
    id: avant.id, classe: classe as Classe, nom, niveau: nombre(niveau), pvMax: nombre(pvMax), pv: nombre(pv), ca: nombre(ca),
    attaque: classe === avant.classe ? (attaque as Carac) : undefined,
    mods: Object.fromEntries(CARACS.map((c) => [c, nombre(reste[c])])) as never,
    arme: reste.arme, lame: reste.lame, armure: reste.armure, bouclier: reste.bouclier === 'oui', objets: donnees.getAll('objet') as string[],
    espece: reste.espece, historique: reste.historique, dons: donnees.getAll('don') as string[], cartesMaison: donnees.getAll('carteMaison') as string[],
    // Changer la classe efface le choix du paquet ; changer le niveau garde ce qui reste valable (`normaliser` écarte le reste).
    // Les cases grisées ne sont pas dans `FormData` : on lit les cases elles-mêmes.
    ...(classe === avant.classe && {
      cartesRetirees: [...form.querySelectorAll<HTMLInputElement>('input[name=retiree]')].filter((c) => !c.checked).map((c) => c.value),
      cartesPrises: [...form.querySelectorAll<HTMLInputElement>('input[name=prise]')].filter((c) => c.checked).map((c) => c.value),
    }),
    sorts: classe === avant.classe && !suivis ? (memes ? sorts : [...sorts, ...enAttente]) : undefined,
    emplacements: memes ? avant.emplacements.map((_, i) => nombre(reste[`e${i + 1}`])) : undefined,
  })
  return memes && saisie.espece === avant.espece ? saisie : suivreConseils(avant, saisie)
}

dialogue.addEventListener('change', (e) => {
  const champ = e.target as HTMLInputElement
  // Le genre d'une attaque change les champs montrés (le souffle a une sauvegarde, pas de bonus pour toucher).
  if (editeurMonstre && champ.matches('[data-genre]')) {
    const def = monstreSaisi()
    const position = dialogue.scrollTop
    ouvrirMonstre(def, [], editeurMonstre.nouveau)
    dialogue.scrollTop = position
    poserFocus(document.getElementById(champ.id))
    return
  }
  // Le modèle d'une carte change les champs montrés.
  if (editeurCarte && champ.matches('[data-modele]')) {
    const def = carteSaisie()
    const position = dialogue.scrollTop
    ouvrirCarte(def, [], editeurCarte.nouveau)
    dialogue.scrollTop = position
    poserFocus(document.getElementById(champ.id))
    return
  }
  // Une fiche : 4 cartes maison au plus.
  if (champ.name === 'carteMaison') {
    const cases = [...dialogue.querySelectorAll<HTMLInputElement>('input[name=carteMaison]')]
    const pris = cases.filter((c) => c.checked).length
    document.getElementById('compte-cartes-maison')!.textContent = t(r.langue, 'carteMaison.fiche.compte', { n: pris, max: CARTES_MAISON_PAR_HEROS })
    for (const c of cases) c.disabled = !c.checked && pris >= CARTES_MAISON_PAR_HEROS
    return
  }
  if (champ.name === 'retiree' || champ.name === 'prise') return majPaquet(dialogue, r.langue, champ)
  if (champ.name === 'don') {
    const siens = [...dialogue.querySelectorAll<HTMLInputElement>('input[name=don]')]
    champ.closest('details')!.querySelector('summary small')!.textContent = t(r.langue, 'fiche.sur', { n: siens.filter((c) => c.checked).length, total: siens.length })
    return
  }
  if (champ.name === 'sort') {
    const compte = document.getElementById('compte-sorts')!
    const max = Number(compte.dataset.max)
    const cases = [...dialogue.querySelectorAll<HTMLInputElement>('input[name=sort]')]
    const pris = cases.filter((c) => c.checked).length
    compte.textContent = t(r.langue, 'fiche.sorts.compte', { n: pris, max })
    for (const c of cases) c.disabled = !c.checked && pris >= max
    const pli = champ.closest('details')!
    const siens = [...pli.querySelectorAll<HTMLInputElement>('input')]
    pli.querySelector('summary small')!.textContent = t(r.langue, 'fiche.sorts.nombre', { n: siens.filter((c) => c.checked).length, total: siens.length })
    return
  }
  if (ouverte && ['arme', 'lame', 'armure', 'bouclier', 'ajout'].includes(champ.name)) return changerEquipement(ouverte, champ)
  if (!ouverte || !['classe', 'niveau', 'espece', 'historique'].includes(champ.name)) return
  const { form, id } = champ
  const visee = ouverte
  const reconstruire = () => {
    if (ouverte !== visee) return
    const position = dialogue.scrollTop
    const focus = document.activeElement?.id || id
    changerClasseOuNiveau(form!)
    dialogue.scrollTop = position
    poserFocus(document.getElementById(focus))
  }
  // Le clic ou la touche Entrée qui quitte le champ doit d'abord aboutir : refaire le formulaire tout de suite le perdrait.
  if (appui && champ.type === 'number') addEventListener('pointerup', () => setTimeout(reconstruire), { once: true })
  else setTimeout(reconstruire)
})

/** Refait le formulaire après un changement d'équipement, sans perdre la position ni le focus. */
function refaire(visee: NonNullable<typeof ouverte>, fiche: Fiche, focus: string) {
  const position = dialogue.scrollTop
  const plis = [...dialogue.querySelectorAll('details')].map((x) => x.open)
  // Les sorts trop hauts mis de côté ne changent pas.
  const garde = enAttente
  ouvrirFiche(fiche, visee.options, visee.relire)
  enAttente = garde
  dialogue.querySelectorAll('details').forEach((x, i) => { x.open = !!plis[i] })
  dialogue.scrollTop = position
  poserFocus(document.getElementById(focus))
}

const formulaire = () => dialogue.querySelector<HTMLFormElement>('#form-fiche')!

/** La CA de la fiche suit l'armure et les objets : le joueur peut toujours la corriger ensuite. */
function changerEquipement(visee: NonNullable<typeof ouverte>, champ: HTMLInputElement) {
  if (champ.name === 'ajout') {
    const id = champ.value
    if (!id) return
    formulaire().insertAdjacentHTML('beforeend', `<input type="hidden" name="objet" value="${id}">`)
    return changerObjet(visee, id, 1)
  }
  const fiche = ficheSaisie(formulaire())
  const avant = visee.fiche
  if (champ.name === 'armure' && fiche.armure) {
    fiche.ca = caArmure(fiche.armure, fiche.mods.dex, !!fiche.bouclier) + [...new Set(fiche.objets ?? [])].reduce((s, id) => s + (OBJETS[id].ca ?? 0), 0) + Number(!!fiche.dons?.includes('defense'))
  } else if (champ.name === 'bouclier' && !!fiche.bouclier !== !!avant.bouclier) fiche.ca += fiche.bouclier ? 2 : -2
  refaire(visee, normaliser(fiche), champ.id)
}

function changerObjet(visee: NonNullable<typeof ouverte>, id: string, sens: 1 | -1) {
  let fiche = ficheSaisie(formulaire())
  const change = sens > 0 ? !visee.fiche.objets?.includes(id) && !!fiche.objets?.includes(id) : !fiche.objets?.includes(id)
  if (change) fiche = compterObjet(fiche, id, sens)
  refaire(visee, normaliser(fiche), 'f-ajout')
}

let appui = false
addEventListener('pointerdown', () => { appui = true }, true)
for (const fin of ['pointerup', 'pointercancel']) addEventListener(fin, () => { appui = false }, true)

function changerClasseOuNiveau(form: HTMLFormElement) {
  const { fiche: avant, options, relire } = ouverte!
  const saisie = ficheSaisie(form)
  const coches = new FormData(form).getAll('sort') as string[]
  const voulus = [...coches, ...enAttente]
  if (!relire) return ouvrirFiche(saisie, options, undefined, saisie.sorts && voulus)
  // Nouvelle classe pour une feuille importée : on la relit, en gardant ce que le joueur a corrigé.
  const { fiche, lecture } = relire(saisie.classe, saisie.niveau)
  const lue = relire(avant.classe, avant.niveau).fiche
  if (saisie.classe === avant.classe) {
    // Sans retouche du joueur, les sorts suivent la feuille ; sinon le compte rendu ne parle plus de ceux de la feuille.
    const intacts = coches.length === (lue.sorts?.length ?? -1) && coches.every((id) => lue.sorts!.includes(id))
    if (intacts || !saisie.sorts) return ouvrirFiche({ ...saisie, sorts: fiche.sorts }, { ...options, lecture }, relire)
    return ouvrirFiche(saisie, { ...options, lecture: { ...lecture, adaptations: lecture.adaptations.filter((_, i) => lecture.messages?.adaptations[i].cle !== 'import.paquet'), messages: lecture.messages && { ...lecture.messages, adaptations: lecture.messages.adaptations.filter((m) => m.cle !== 'import.paquet') } } }, relire, voulus)
  }
  const garder = <T extends object>(neuf: T, vieux: T, saisi: T, cles: (keyof T)[]) => {
    for (const k of cles) if (saisi[k] !== vieux[k]) neuf[k] = saisi[k]
  }
  garder(fiche, lue, saisie, ['nom', 'niveau', 'pvMax', 'pv', 'ca', 'espece', 'historique', 'dons', 'arme', 'lame', 'armure', 'bouclier', 'objets'])
  garder(fiche.mods, lue.mods, saisie.mods, CARACS)
  ouvrirFiche(normaliser({ ...fiche, id: avant.id, emplacements: undefined }), { ...options, lecture }, relire)
}

document.addEventListener('submit', (e) => {
  e.preventDefault()
  if ((e.target as HTMLElement).id === 'form-monstre') return enregistrerMonstre()
  if ((e.target as HTMLElement).id === 'form-carte') return enregistrerCarte()
  if ((e.target as HTMLElement).id === 'form-campagne') return enregistrerCampagne()
  if ((e.target as HTMLElement).id === 'form-rencontre') return enregistrerRencontre()
  if ((e.target as HTMLElement).id === 'form-renommer') return renommerRencontreSaisie()
  if (!ouverte) return
  const fiche = ficheSaisie(e.target as HTMLFormElement)
  if (ouverte.options.nouvelle) {
    r.fiches = [...r.fiches, fiche]
    if (r.groupe.length < GROUPE_MAX) r.groupe = [...r.groupe, fiche.id]
  } else r.fiches = r.fiches.map((f) => (f.id === fiche.id ? fiche : f))
  // Des fiches modifiées comptent comme « a déjà joué ».
  r.tutoriel.propose = false
  sauver(r)
  afficher()
  dialogue.close()
})

// Déposer un PDF sur n'importe quel écran hors combat l'importe aussi.
document.addEventListener('dragover', (e) => { if (!vue) e.preventDefault() })
document.addEventListener('drop', (e) => {
  if (vue) return
  e.preventDefault()
  if (!dialogue.open && placeLibre()) void importer([...(e.dataTransfer?.files ?? [])])
})

/** Montre les voisins qu'un sort de zone toucherait. */
function survol(e: Event) {
  racine.querySelectorAll('[data-zone]').forEach((x) => x.removeAttribute('data-zone'))
  if (!vue || suite) return
  const carte = carteChoisie(vue)
  const id = (e.target as Element).closest?.<HTMLElement>('.figure[data-cible="true"]')?.dataset.id
  const m = id && carte?.zone ? vue.partie.monstres.find((x) => x.id === id) : undefined
  const h = vue.partie.heros.find((x) => x.id === vue!.actif)!
  if (m) for (const x of ciblesDeZone(vue.partie, carteDe(h, carte!, vue.emplacement), m)) racine.querySelector(`.figure[data-id="${x.id}"]`)?.setAttribute('data-zone', '')
}
racine.addEventListener('pointerover', survol)
racine.addEventListener('focusin', survol)

// ---------- Clavier ----------

/** Groupes de choix où les flèches vont d'un choix à l'autre, en plus de Tab. */
const GROUPES_ACCUEIL = '.entrees, .tarots, .rencontres, .segments, .langues, .chemins, .butin, .porteurs, .repos, .actions, .lectures'
/** En combat : les attaques et les cibles du meneur, et les jetons (un seul arrêt de Tab). */
const GROUPES_COMBAT = '.meneur-attaques, .meneur-cibles, .jetons'
const CHAMPS = 'textarea, select, [contenteditable=""], [contenteditable="true"], input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])'

function contexte(): Contexte {
  const actif = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const animation = !!vue && (!!vue.scene || !!suite)
  const p = vue?.partie
  const carte = !!vue && !animation && !!carteChoisie(vue)
  const groupes = vue ? GROUPES_COMBAT : GROUPES_ACCUEIL
  return {
    actives: r.raccourcis,
    ecran: vue ? 'combat' : r.tutoriel.etape === LECONS.length ? 'ecran' : !!r.campagne && ecran.campagne ? 'campagne' : ecranHors === 'menu' ? 'menu' : 'ecran',
    dialogue: dialogue.open,
    champ: !!actif?.matches(CHAMPS),
    animation,
    focus: actif?.matches('[data-a="passer"]') ? 'passer' : actif?.matches('button, a[href], summary, [role=button], input') ? 'bouton' : 'aucun',
    groupe: !!actif && !!racine.contains(actif) && !!actif.closest(groupes),
    phase: p?.phase === 'reaction' ? 'reaction' : p?.phase === 'victoire' || p?.phase === 'defaite' ? 'fin' : 'heros',
    meneur: !p?.attenteMeneur?.length || animation ? 'aucun' : vue!.meneur != null ? 'cible' : 'attaque',
    carte,
    cibles: carte && !!racine.querySelector('.figure[data-cible="true"]'),
    niveaux: carte && !!racine.querySelector('.niveaux button'),
  }
}

/** Fait passer le focus au voisin de l'élément désigné ; faux s'il n'y en a pas (début ou fin de liste). */
function deplacer(liste: HTMLElement[], sens: 1 | -1): boolean {
  const i = liste.indexOf(document.activeElement as HTMLElement)
  const voisin = liste[i < 0 ? (sens > 0 ? 0 : liste.length - 1) : i + sens]
  if (!voisin) return false
  poserFocus(voisin)
  return true
}

const tous = (sel: string, dans: ParentNode = racine) => [...dans.querySelectorAll<HTMLElement>(sel)]

// Changer une touche : le joueur choisit l'action dans la liste, puis appuie sur la nouvelle touche.

/** L'action dont on attend la nouvelle touche. */
let attendue: ActionTouche | null = null

/** Refait la liste dans la fenêtre ouverte, dit ce qui s'est passé, et garde le focus sur la ligne. */
function majTouches(message: string, focus?: ActionTouche) {
  const liste = dialogue.querySelector('.raccourcis')
  if (!liste) return
  liste.innerHTML = listeRaccourcis(r.langue)
  dialogue.querySelector('.etat-touches')!.textContent = message
  if (focus) poserFocus(liste.querySelector<HTMLElement>(`[data-id="${focus}"]`))
}

function poserTouches(choisies: Reglages['touches'], message: string, focus?: ActionTouche) {
  r.touches = choisies
  reglerTouches(choisies)
  sauver(r)
  // Les boutons et la bulle du tutoriel, derrière la fenêtre, montrent aussi les nouvelles touches.
  afficher()
  majTouches(message, focus)
}

function attendreTouche(action: ActionTouche) {
  attendue = null
  majTouches(t(r.langue, 'clavier.attente', { action: nomAction(action, r.langue) }), action)
  attendue = action
  const bouton = dialogue.querySelector<HTMLElement>(`.touche[data-id="${action}"]`)
  if (!bouton) return
  bouton.dataset.attente = ''
  bouton.querySelector('kbd')!.textContent = t(r.langue, 'clavier.attente.court')
}

function recevoirTouche(action: ActionTouche, touche: Touche) {
  const l = r.langue
  // `textContent` affiche le message : la touche, échappée pour le HTML, y serait montrée avec ses codes.
  const brute = (a: ActionTouche) => { const x = document.createElement('i'); x.innerHTML = toucheAffichee(a, l); return x.textContent! }
  const x = changerTouche(r.touches, action, touche)
  if (!x.ok) {
    attendreTouche(action)
    dialogue.querySelector('.etat-touches')!.textContent = t(l, `clavier.refus.${x.raison}`, { autre: x.par ? nomAction(x.par, l) : '' })
    return
  }
  attendue = null
  const ancienne = brute(action)
  reglerTouches(x.choisies)
  const noms = { action: nomAction(action, l), touche: brute(action) }
  poserTouches(x.choisies, x.echange ? t(l, 'clavier.echange', { ...noms, autre: nomAction(x.echange, l), ancienne }) : t(l, 'clavier.change', noms), action)
}

/** La touche reçue ne doit rien faire d'autre : ni fermer la fenêtre, ni appuyer sur le bouton quand on la relâche. */
let avalee = ''
dialogue.addEventListener('keydown', (e) => {
  if (!attendue || e.key === 'Tab') return
  e.preventDefault()
  avalee = e.code
  // Une touche encore tenue (Entrée, qui vient d'ouvrir l'attente) ou un modificateur seul n'est pas un choix.
  if (e.repeat || ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Dead', 'Process'].includes(e.key)) return
  if (e.key === 'Escape') {
    const action = attendue
    attendue = null
    majTouches(t(r.langue, 'clavier.annule'), action)
    return
  }
  recevoirTouche(attendue, { key: e.key, code: e.code, ctrl: e.ctrlKey, alt: e.altKey, meta: e.metaKey, shift: e.shiftKey })
})
dialogue.addEventListener('keyup', (e) => {
  if (avalee && e.code === avalee) e.preventDefault()
  avalee = ''
})
dialogue.addEventListener('cancel', (e) => { if (attendue || avalee === 'Escape') e.preventDefault() })
// Partir ailleurs (Tab, clic) annule l'attente.
dialogue.addEventListener('focusout', (e) => {
  if (!attendue || !(e.target as Element).isConnected || !(e.target as Element).matches('[data-attente]')) return
  // La liste n'est pas refaite : un clic sur une autre ligne perdrait son bouton entre l'appui et le relâchement.
  const bouton = e.target as HTMLElement
  delete bouton.dataset.attente
  bouton.querySelector('kbd')!.innerHTML = toucheAffichee(attendue, r.langue)
  dialogue.querySelector('.etat-touches')!.textContent = t(r.langue, 'clavier.annule')
  attendue = null
})
dialogue.addEventListener('close', () => {
  attendue = null
})

/** Lance la commande d'un raccourci ; vrai si la touche a servi (le navigateur n'en fait alors rien). */
function lancerRaccourci(cmd: Commande): boolean {
  const clic = (sel: string, n: number) => {
    const el = tous(sel)[n]
    el?.click()
    return !!el
  }
  const bouton = (nom: string) => {
    executer(nom)
    return true
  }
  switch (cmd.c) {
    case 'carte': return clic('.main .face', cmd.n - 1)
    case 'option': return clic('.reagir .option', cmd.n - 1)
    case 'meneur-attaque': return clic('.meneur-attaques button', cmd.n - 1)
    case 'meneur-cible': return clic('.meneur-cibles button', cmd.n - 1)
    case 'carte-fleche': return deplacer(tous('.main .face'), cmd.sens)
    case 'cible-fleche': return deplacer(tous('.figure[data-cible="true"]'), cmd.sens)
    case 'groupe': {
      const actif = document.activeElement as HTMLElement
      const groupe = actif.closest(vue ? GROUPES_COMBAT : GROUPES_ACCUEIL)
      return !!groupe && deplacer(tous('button:not(:disabled), [data-bulle][tabindex]', groupe), cmd.sens)
    }
    case 'niveau': {
      const niveaux = tous('.niveaux button')
      const i = niveaux.findIndex((b) => b.getAttribute('aria-pressed') === 'true')
      const suivant = niveaux[i + cmd.sens]
      suivant?.click()
      return !!suivant
    }
    case 'menu': return !vue && (executer('menu'), true)
    case 'rendre': {
      if (!vue) return false
      if (vue.meneur != null && vue.partie.attenteMeneur?.length) {
        vue.meneur = null
        afficher()
        focaliser('.meneur-attaques button')
        return true
      }
      const uid = vue.choisie
      Object.assign(vue, { choisie: null, effort: [], emplacement: undefined, message: '' })
      afficher()
      poserFocus(racine.querySelector<HTMLElement>(`[data-cle="carte-${CSS.escape(uid ?? '')}"]`))
      return true
    }
    case 'heros': {
      if (!vue) return false
      const ids = vue.partie.heros.map((h) => h.id)
      const id = ids[(ids.indexOf(vue.actif) + cmd.sens + ids.length) % ids.length]
      executer('actif', { id })
      // Une commande refusée par le tutoriel ne change pas de héros : le focus reste où il est.
      if (vue.actif === id) focaliser(`[data-cle="onglet-${CSS.escape(id)}"]`)
      return true
    }
    case 'fouiller': {
      const avant = racine.querySelector<HTMLElement>('[data-cle="fouiller-avant"]')
      poserFocus(document.activeElement === avant ? racine.querySelector<HTMLElement>('[data-cle="fouiller-arriere"]') : avant)
      return true
    }
    case 'bulle': document.dispatchEvent(new Event('bulle-basculer')); return true
    case 'esquiver': return bouton('esquive')
    case 'mouvement': return bouton('rang')
    case 'laisser': return bouton('laisser')
    case 'auto': return bouton('meneur-auto')
    case 'fin': return bouton('fin')
    case 'passer': return bouton('passer')
    case 'vitesse': return bouton('vitesse')
    case 'journal': return bouton('journal')
    case 'regles': return bouton('regles')
    case 'srd': return bouton('srd')
    case 'aide': return bouton('raccourcis')
  }
}

document.addEventListener('keydown', (e) => {
  dernierClavier = true
  auDoigt = false
  const cmd = commandeClavier({ key: e.key, code: e.code, ctrl: e.ctrlKey, alt: e.altKey, meta: e.metaKey, shift: e.shiftKey, repeat: e.repeat }, contexte())
  if (cmd && lancerRaccourci(cmd)) e.preventDefault()
})
document.addEventListener('pointerdown', (e) => { dernierClavier = false; auDoigt = e.pointerType === 'touch' }, true)

/** Un tutoriel en cours reprend à sa leçon. Une sauvegarde abîmée ou d'une ancienne version le ferme, sans rien perdre d'autre. */
function reprendreTuto(): boolean {
  if (r.tutoriel.etape === null || r.tutoriel.etape >= LECONS.length) return false
  try {
    vue = ouvrir(r.tutoriel.partie!, true)
    afficher()
    return true
  } catch {
    vue = null
    r.tutoriel = { propose: r.tutoriel.propose, etape: null, partie: null }
    sauver(r)
    return false
  }
}

try {
  // Un tutoriel en cours passe avant : le combat enregistré du joueur reste enregistré, pour après.
  if (!reprendreTuto()) {
    // L'écran de fin du tutoriel passe aussi avant un combat enregistré, qui reste enregistré.
    if (r.partie && r.tutoriel.etape !== LECONS.length) vue = ouvrir(r.partie)
    // Une campagne dont le combat devait commencer, mais dont la page a été fermée avant : on le lance.
    if (!vue && r.campagne?.moment === 'combat' && r.tutoriel.etape !== LECONS.length) lancerCombatCampagne()
    else {
      afficher()
      // Un combat rouvert en plein choix : le focus va au bandeau du meneur.
      if (vue) poserFocus(racine.querySelector<HTMLElement>('#titre-meneur') ?? focusDeDepart())
      // Sans partie en cours, le jeu s'ouvre sur le menu : le focus est sur sa première entrée (Entrée suffit pour continuer).
      else if (r.tutoriel.etape !== LECONS.length && !(r.campagne && ecran.campagne)) allerA('menu')
    }
  }
} catch {
  // Une sauvegarde abîmée ou d'une ancienne version peut ne plus être lisible.
  vue = null
  r.partie = null
  sauver(r)
  afficher()
}

// Les images du joueur sont lues à part, après le premier affichage : il ne les attend pas et se refait quand elles sont là (le focus est gardé).
suivreImages(() => afficher())
void chargerImages()

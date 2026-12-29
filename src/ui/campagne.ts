// Écran du mode campagne : chemin des huit étapes, groupe, et l'écran du moment (chemin, combat, butin, niveau, défaite, bilan).
import { type Campagne, type Chemin, type Genre, porteursDe, prixDe, REGLES, vivants } from '../moteur/campagne'
import { CARTES } from '../moteur/cartes'
import { EVENEMENTS } from '../moteur/evenements'
import { INFOS } from '../moteur/fiches'
import { PROFILS } from '../moteur/monstres'
import { OBJETS } from '../moteur/objets'
import { rareteDe } from '../moteur/raretes'
import type { Fiche } from '../moteur/types'
import { barreMenu } from './accueil'
import { ariaRaccourci as aks } from './clavier'
import { esc, icone, signe, visage } from './html'
import { nomCarac, nomCarte, nomClasse, nomHeros, nomMonstre, nomSrd } from './noms'
import { FICHES_MAX, type Reglages } from './stockage'
import { descriptionObjet, texteCarte } from './textes-cartes'
import { nb, t, type Cle, type Langue } from './textes'
import { rencontreAffichee, texteRecit } from './texte-recit'

const nomObjet = (id: string, l: Langue) => esc(nomSrd(OBJETS[id], l))
const ICONES_GENRE: Record<Genre, string> = { combat: 'crossed-swords', marchand: 'two-coins', sanctuaire: 'campfire', evenement: 'perspective-dice-six-faces-random' }
const piece = (l: Langue, n: number) => nb(l, n, 'campagne.piece')

/** Le lieu d'une étape, dans une histoire. */
const lieuDe = (c: Campagne, n: number, l: Langue, brut = false) => (c.id === 'libre' ? '' : texteRecit(c, `lieu.${n}`, l, brut))

/** Les huit étapes : faites, en cours, à venir, et le boss. */
function cheminDesEtapes(c: Campagne, l: Langue): string {
  const etat = (n: number) => (c.moment === 'fin' && c.issue === 'victoire') || n < c.etape ? 'faite' : n === c.etape && c.moment !== 'fin' ? 'encours' : 'avenir'
  const items = Array.from({ length: REGLES.etapes }, (_, i) => {
    const n = i + 1
    const e = etat(n)
    const boss = n === REGLES.etapes
    // Une étape sans combat montre son genre : icône et nom, sans attendre qu'on la choisisse.
    const genre = c.genres[i] ?? 'combat'
    const sans = !boss && genre !== 'combat'
    const nomGenre = t(l, `campagne.genre.${genre}` as Cle)
    const etatTexte = t(l, `campagne.etape.${e}` as Cle)
    const lieu = lieuDe(c, n, l, true)
    const aria = lieu ? t(l, boss ? 'recit.etape.aria.boss' : sans ? 'recit.etape.aria.genre' : 'recit.etape.aria', { n, lieu, genre: nomGenre, etat: etatTexte }) : boss ? t(l, 'campagne.etape.aria.boss', { n, etat: etatTexte }) : sans ? t(l, 'campagne.etape.aria.genre', { n, genre: nomGenre, etat: etatTexte }) : t(l, 'campagne.etape.aria', { n, etat: etatTexte })
    const legende = boss ? t(l, 'campagne.etape.boss') : `${t(l, 'campagne.etape.nom', { n })}${sans ? `<br>${icone(ICONES_GENRE[genre])}${nomGenre}` : ''}`
    return `<li data-etat="${e}"${lieu ? ` title="${esc(lieu)}"` : ''}${boss ? ' data-boss' : ''}${sans ? ` data-genre="${genre}"` : ''}${e === 'encours' ? ' aria-current="step"' : ''} aria-label="${esc(aria)}"><span class="numero" aria-hidden="true">${boss ? icone('crowned-skull') : n}</span><span class="legende" aria-hidden="true">${legende}</span></li>`
  })
  return `<ol class="etapes" aria-label="${esc(t(l, 'campagne.etapes'))}">${items.join('')}</ol>`
}

function groupe(c: Campagne, l: Langue): string {
  const fiche = (f: Fiche) => {
    const mort = c.morts.includes(f.id)
    const sorts = f.emplacements.reduce((s, n) => s + n, 0)
    const objets = f.objets?.length ?? 0
    return `<li class="heros-campagne" data-mort="${mort}">
      <span class="vignette">${visage('heros', f.id, INFOS[f.classe].icone)}</span>
      <span><strong>${esc(nomHeros(f, l))}</strong>
      <span>${t(l, 'groupe.classeNiveau', { classe: nomClasse(f.classe, l), niveau: f.niveau })}</span>
      <span class="chiffres">${t(l, 'groupe.chiffres', { pv: f.pv, pvMax: f.pvMax, ca: f.ca })}${INFOS[f.classe].magie || sorts ? `, ${nb(l, sorts, 'groupe.sorts')}` : ''}${objets ? `, ${nb(l, objets, 'campagne.heros.objets')}` : ''}${f.cartesPlus?.length ? `, ${nb(l, f.cartesPlus.length, 'campagne.heros.cartes')}` : ''}</span>
      ${c.moment === 'fin' ? `<span>${c.bilan.chutes[f.id] ? nb(l, c.bilan.chutes[f.id], 'recit.heros.chutes') : t(l, 'recit.heros.debout')}</span>` : ''}
      ${mort && c.moment !== 'fin' ? `<span class="mort">${t(l, 'campagne.heros.mort')}</span>` : ''}</span>
    </li>`
  }
  return `<section aria-labelledby="t-groupe-campagne"><h2 id="t-groupe-campagne">${t(l, 'campagne.groupe')}</h2><ul class="equipe">${c.heros.map(fiche).join('')}</ul></section>`
}

const rarete = (id: string, l: Langue) => t(l, `campagne.rarete.${rareteDe(id) ?? 'commun'}` as Cle)

function carteChemin(c: Campagne, x: Chemin, i: number, l: Langue): string {
  if (x.genre !== 'combat') {
    const nom = t(l, `campagne.chemin.sans.titre.${x.genre}` as Cle)
    return `<li class="chemin" data-genre="${x.genre}">
    <h3><span class="genre" aria-hidden="true">${icone(ICONES_GENRE[x.genre])}</span>${esc(nom)}</h3>
    <p>${t(l, `campagne.chemin.sans.texte.${x.genre}` as Cle)}</p>
    <p class="difficulte"><strong>${t(l, 'campagne.genre.' + x.genre as Cle)}</strong></p>
    <p>${t(l, 'campagne.chemin.sans.butin')}${c.etape + 1 < REGLES.etapes ? ` ${t(l, 'campagne.chemin.sans.suite')}` : ''}</p>
    <button class="principal" data-a="campagne-chemin" data-id="${i}" data-cle="chemin-${i}" aria-label="${esc(t(l, 'campagne.chemin.prendre.nom', { nom }))}">${t(l, 'campagne.chemin.prendre')}</button>
  </li>`
  }
  const niveaux = c.heros.map((f) => f.niveau)
  const { nom, texte } = rencontreAffichee(c, x, niveaux, l)
  const compte = new Map<string, number>()
  for (const m of x.monstres) compte.set(m, (compte.get(m) ?? 0) + 1)
  const troupe = [...compte].map(([id, n]) => `<li>${visage('monstre', id, PROFILS[id].icone)}<span>${n} × ${esc(nomMonstre(PROFILS[id], l))}</span></li>`).join('')
  const butin = x.boss ? t(l, 'campagne.chemin.butin.boss') : t(l, `campagne.chemin.butin.${x.difficulte}` as Cle)
  return `<li class="chemin">
    <h3>${esc(nom)}</h3>
    ${texte ? `<p>${esc(texte)}</p>` : ''}
    <p class="difficulte"><strong>${t(l, 'campagne.chemin.difficulte', { difficulte: t(l, `difficulte.${x.difficulte}` as Cle) })}</strong></p>
    <ul class="troupe">${troupe}</ul>
    <p>${butin}</p>
    <button class="principal" data-a="campagne-chemin" data-id="${i}" data-cle="chemin-${i}" aria-label="${esc(t(l, 'campagne.chemin.prendre.nom', { nom }))}">${t(l, 'campagne.chemin.prendre')}</button>
  </li>`
}

function repos(c: Campagne, l: Langue): string {
  const bouton = (a: string, titre: Cle, aide: Cle, reste: number) => `<li><button class="secondaire" data-a="${a}" data-cle="${a}" ${reste > 0 ? '' : 'disabled'}><strong>${t(l, titre)}</strong> <small>${nb(l, reste, 'campagne.repos.reste')}</small></button><small>${t(l, aide)}</small></li>`
  return `<section aria-labelledby="t-repos"><h2 id="t-repos">${t(l, 'campagne.repos.titre')}</h2><ul class="repos">${bouton('campagne-repos-court', 'campagne.repos.court', 'campagne.repos.court.aide', c.repos.courts)}${bouton('campagne-repos-long', 'campagne.repos.long', 'campagne.repos.long.aide', c.repos.long)}</ul></section>`
}

function ecranOuverture(c: Campagne, l: Langue): string {
  if (c.id === 'libre') return ''
  const ouverture = texteRecit(c, 'ouverture', l)
  return `<section aria-labelledby="t-ouverture"><h2 id="t-ouverture">${lieuDe(c, 1, l)}</h2>${ouverture ? `<p class="recit">${ouverture}</p>` : ''}
    <div class="actions"><button class="principal" data-a="campagne-commencer" data-cle="campagne-commencer">${t(l, 'recit.commencer')}</button></div></section>`
}

function ecranChemin(c: Campagne, l: Langue): string {
  const boss = c.etape >= REGLES.etapes
  // La scène du lieu, courte, au-dessus du choix : elle ne demande aucun clic.
  // Une scène vide n'écrit rien : ni bloc, ni paragraphe vide.
  const texteScene = c.id === 'libre' ? '' : texteRecit(c, `scene.${c.etape}`, l)
  const scene = texteScene ? `<div class="scene-lieu"><p class="recit" data-scene="${c.etape}">${texteScene}</p></div>` : ''
  return `${scene}${repos(c, l)}<section aria-labelledby="t-chemins"><h2 id="t-chemins">${t(l, boss ? 'campagne.chemin.boss' : 'campagne.chemin.titre')}</h2>
    <ul class="chemins">${c.chemins.map((x, i) => carteChemin(c, x, i, l)).join('')}</ul></section>`
}

function ecranCombat(c: Campagne, l: Langue): string {
  const x = c.chemins[c.choisi ?? 0]
  return `<section aria-labelledby="t-combat-campagne"><h2 id="t-combat-campagne">${t(l, 'campagne.combat.titre')}</h2>
    <p>${t(l, 'campagne.combat.texte', { n: c.etape, nom: esc(rencontreAffichee(c, x, c.heros.map((f) => f.niveau), l).nom) })}</p>
    <div class="actions"><button class="principal" data-a="campagne-reprendre" data-cle="campagne-reprendre">${t(l, 'campagne.combat.reprendre')}</button></div></section>`
}

function ecranButin(c: Campagne, l: Langue): string {
  const b = c.butin!
  if (b.choisi) {
    const porteurs = porteursDe(c, b.choisi)
    const nom = nomObjet(b.choisi, l)
    return `<section aria-labelledby="t-butin"><h2 id="t-butin">${t(l, 'campagne.butin.porteur', { objet: nom })}</h2>
      <p>${esc(descriptionObjet(b.choisi, l))}</p>
      <ul class="porteurs">${porteurs.map((f) => `<li><button class="principal" data-a="campagne-porteur" data-id="${esc(f.id)}" data-cle="porteur-${esc(f.id)}" aria-label="${esc(t(l, 'campagne.butin.donner.nom', { objet: nomSrd(OBJETS[b.choisi!], l), nom: nomHeros(f, l) }))}">${esc(nomHeros(f, l))}</button></li>`).join('')}</ul>
      <div class="actions"><button class="secondaire" data-a="campagne-autre" data-cle="campagne-autre">${t(l, 'campagne.butin.autre')}</button></div></section>`
  }
  return `<section aria-labelledby="t-butin"><h2 id="t-butin">${t(l, 'campagne.butin.titre')}</h2><p>${t(l, 'campagne.butin.consigne')}</p>
    <ul class="butin">${b.objets.map((id) => `<li><strong>${nomObjet(id, l)}</strong> <span class="rarete" data-rarete="${rareteDe(id)}">${rarete(id, l)}</span><small>${esc(descriptionObjet(id, l))}</small>
      <button class="principal" data-a="campagne-objet" data-id="${id}" data-cle="objet-${id}" aria-label="${esc(t(l, 'campagne.butin.prendre.nom', { objet: nomSrd(OBJETS[id], l) }))}">${t(l, 'campagne.butin.prendre')}</button></li>`).join('')}</ul>
    <div class="actions"><button class="secondaire" data-a="campagne-rien" data-cle="campagne-rien">${t(l, 'campagne.butin.rien')}</button></div></section>`
}

function ecranNiveau(c: Campagne, l: Langue): string {
  const lignes = c.heros.map((f) => {
    const m = c.montees.find((x) => x.id === f.id)
    const nom = esc(nomHeros(f, l))
    return `<li>${m ? t(l, 'campagne.niveau.ligne', { nom, a: m.a, pv: `+${m.pv}`, sorts: m.emplacements ? nb(l, m.emplacements, 'campagne.niveau.sorts') : '' }) : t(l, 'campagne.niveau.max', { nom })}</li>`
  })
  return `<section aria-labelledby="t-niveau"><h2 id="t-niveau">${t(l, 'campagne.niveau.titre')}</h2><ul class="puces">${lignes.join('')}</ul>
    <div class="actions"><button class="principal" data-a="campagne-continuer" data-cle="campagne-continuer">${t(l, 'campagne.niveau.continuer')}</button></div></section>`
}

/** « Trois cartes, choisis-en une » pour chaque héros qui attend, sur un seul écran, dans n'importe quel ordre. */
function ecranCartes(c: Campagne, l: Langue): string {
  const lignes = c.cartes.map(({ heros, propositions }) => {
    const f = c.heros.find((x) => x.id === heros)!
    const nom = nomHeros(f, l)
    const cartes = propositions.map((id) => {
      const carte = CARTES[id]
      return `<li><strong>${esc(nomCarte(carte, l))}</strong><small>${esc(texteCarte(carte, l))}</small>
        <button class="principal" data-a="campagne-carte" data-heros="${esc(heros)}" data-id="${esc(id)}" data-cle="carte-${esc(heros)}-${esc(id)}" aria-label="${esc(t(l, 'campagne.cartes.prendre.nom', { carte: nomCarte(carte, l), nom }))}">${t(l, 'campagne.cartes.prendre')}</button></li>`
    }).join('')
    return `<section class="cartes-heros" aria-labelledby="t-cartes-${esc(heros)}"><h3 id="t-cartes-${esc(heros)}">${t(l, 'campagne.cartes.pour', { nom: esc(nom) })}</h3>
      <ul class="butin">${cartes}</ul>
      <div class="actions"><button class="secondaire" data-a="campagne-carte" data-heros="${esc(heros)}" data-id="" data-cle="carte-rien-${esc(heros)}" aria-label="${esc(t(l, 'campagne.cartes.rien.nom', { nom }))}">${t(l, 'campagne.cartes.rien')}</button></div></section>`
  })
  return `<section aria-labelledby="t-cartes"><h2 id="t-cartes">${t(l, 'campagne.cartes.titre')}</h2><p>${t(l, 'campagne.cartes.consigne')}</p></section>${lignes.join('')}`
}

function ecranMarchand(c: Campagne, l: Langue): string {
  const b = c.boutique!
  if (b.choisi) {
    const objet = b.choisi
    const prix = piece(l, prixDe(c, objet))
    return `<section aria-labelledby="t-marchand"><h2 id="t-marchand">${t(l, 'campagne.butin.porteur', { objet: nomObjet(objet, l) })}</h2>
      <p>${esc(descriptionObjet(objet, l))}</p>
      <ul class="porteurs">${porteursDe(c, objet).map((f) => `<li><button class="principal" data-a="campagne-acheter" data-id="${esc(f.id)}" data-cle="acheter-${esc(f.id)}" aria-label="${esc(t(l, 'campagne.marchand.payer.nom', { prix, objet: nomSrd(OBJETS[objet], l), nom: nomHeros(f, l) }))}">${t(l, 'campagne.marchand.payer', { prix, nom: esc(nomHeros(f, l)) })}</button></li>`).join('')}</ul>
      <div class="actions"><button class="secondaire" data-a="campagne-autre-achat" data-cle="campagne-autre-achat">${t(l, 'campagne.butin.autre')}</button></div></section>`
  }
  const articles = b.objets.map((id) => {
    const prixN = prixDe(c, id)
    const nom = nomSrd(OBJETS[id], l)
    const personne = !porteursDe(c, id).length
    const cher = prixN > c.or
    const bouton = personne ? `<button class="principal" disabled aria-label="${esc(t(l, 'campagne.marchand.personne.nom', { objet: nom }))}">${t(l, 'campagne.marchand.personne')}</button>`
      : cher ? `<button class="principal" disabled aria-label="${esc(t(l, 'campagne.marchand.cher.nom', { objet: nom, manque: piece(l, prixN - c.or) }))}">${t(l, 'campagne.marchand.cher')}</button>`
        : `<button class="principal" data-a="campagne-achat" data-id="${id}" data-cle="achat-${id}" aria-label="${esc(t(l, 'campagne.marchand.acheter.nom', { objet: nom, prix: piece(l, prixN) }))}">${t(l, 'campagne.marchand.acheter')}</button>`
    return `<li><strong>${nomObjet(id, l)}</strong> <span class="rarete" data-rarete="${rareteDe(id)}">${rarete(id, l)}</span><small>${esc(descriptionObjet(id, l))}</small>
      <span class="prix">${t(l, 'campagne.marchand.prix', { prix: piece(l, prixN) })}</span>${bouton}</li>`
  })
  return `<section aria-labelledby="t-marchand"><h2 id="t-marchand">${t(l, 'campagne.marchand.titre')}</h2><p>${t(l, 'campagne.marchand.consigne', { or: piece(l, c.or) })}</p>
    ${articles.length ? `<ul class="butin">${articles.join('')}</ul>` : `<p>${t(l, 'campagne.marchand.vide')}</p>`}
    <div class="actions"><button class="principal" data-a="campagne-quitter-boutique" data-cle="campagne-quitter-boutique">${t(l, 'campagne.marchand.quitter')}</button></div></section>`
}

function ecranSanctuaire(c: Campagne, l: Langue): string {
  const morts = c.heros.filter((f) => c.morts.includes(f.id))
  const prier = morts.length ? `<li><h3>${t(l, 'campagne.sanctuaire.prier')}</h3><small>${t(l, 'campagne.sanctuaire.prier.aide')}</small>
    <ul class="porteurs">${morts.map((f) => `<li><button class="principal" data-a="campagne-sanctuaire" data-id="${esc(f.id)}" data-cle="prier-${esc(f.id)}" aria-label="${esc(t(l, 'campagne.sanctuaire.prier.nom', { nom: nomHeros(f, l) }))}">${esc(nomHeros(f, l))}</button></li>`).join('')}</ul></li>` : ''
  return `<section aria-labelledby="t-sanctuaire"><h2 id="t-sanctuaire">${t(l, 'campagne.sanctuaire.titre')}</h2><p>${t(l, 'campagne.sanctuaire.texte')}</p>
    <ul class="butin"><li><h3>${t(l, 'campagne.sanctuaire.repos')}</h3><small>${t(l, 'campagne.sanctuaire.repos.aide')}</small>
      <button class="principal" data-a="campagne-sanctuaire" data-id="repos" data-cle="sanctuaire-repos">${t(l, 'campagne.sanctuaire.repos')}</button></li>${prier}</ul></section>`
}

function ecranEvenement(c: Campagne, l: Langue): string {
  const e = c.evenement!
  const def = EVENEMENTS.find((x) => x.id === e.id)!
  const cle = (suite: string) => `campagne.evenement.${def.id}.${suite}` as Cle
  const entete = `<h2 id="t-evenement">${t(l, cle('titre'))}</h2><p>${t(l, cle('texte'))}</p>`
  if (e.resultat && e.choix !== null && e.heros) {
    const f = c.heros.find((x) => x.id === e.heros)!
    const x = def.choix[e.choix]
    const nom = esc(nomHeros(f, l))
    const r = e.resultat
    const effet = r.reussi ? (r.effet === 'or' ? t(l, 'campagne.evenement.gain.or', { n: piece(l, r.valeur) }) : r.effet === 'objet' ? t(l, 'campagne.evenement.gain.objet') : t(l, 'campagne.evenement.gain.carte', { nom }))
      : r.effet === 'or' ? t(l, 'campagne.evenement.perte.or', { n: piece(l, r.valeur) }) : t(l, 'campagne.evenement.perte.pv', { nom, n: r.valeur })
    return `<section aria-labelledby="t-evenement">${entete}
      <p><strong>${t(l, 'campagne.evenement.heros.nom', { nom, choix: t(l, cle(`choix${e.choix}`)) })}</strong></p>
      <p role="status">${t(l, 'campagne.evenement.jet', { jet: e.jet!, mod: signe(f.mods[x.carac]), total: e.total!, dd: REGLES.dd[x.dd] })}</p>
      <p><strong>${t(l, r.reussi ? 'campagne.evenement.reussi' : 'campagne.evenement.rate')}</strong> ${t(l, cle(r.reussi ? 'reussite' : 'echec'))}</p>
      <p>${effet}</p>
      <div class="actions"><button class="principal" data-a="campagne-evenement-suite" data-cle="campagne-evenement-suite">${t(l, 'campagne.evenement.continuer')}</button></div></section>`
  }
  const choix = def.choix.map((x, i) => {
    const libelle = t(l, cle(`choix${i}`))
    const carac = nomCarac(x.carac, l)
    return `<li><h3>${t(l, 'campagne.evenement.choix', { choix: libelle, carac, dd: REGLES.dd[x.dd] })}</h3>
      <ul class="porteurs">${vivants(c).map((f) => `<li><button class="principal" data-a="campagne-evenement" data-choix="${i}" data-id="${esc(f.id)}" data-cle="evenement-${i}-${esc(f.id)}" aria-label="${esc(t(l, 'campagne.evenement.heros.nom', { nom: nomHeros(f, l), choix: libelle }))}">${t(l, 'campagne.evenement.heros', { nom: esc(nomHeros(f, l)), carac, mod: signe(f.mods[x.carac]) })}</button></li>`).join('')}</ul></li>`
  })
  return `<section aria-labelledby="t-evenement">${entete}<p>${t(l, 'campagne.evenement.consigne')}</p><ul class="butin">${choix.join('')}</ul></section>`
}

function ecranDefaite(_c: Campagne, l: Langue): string {
  return `<section aria-labelledby="t-defaite"><h2 id="t-defaite">${t(l, 'campagne.defaite.titre')}</h2><p>${t(l, 'campagne.defaite.texte')}</p>
    <div class="actions"><button class="principal" data-a="campagne-seconde" data-cle="campagne-seconde">${t(l, 'campagne.defaite.seconde')}</button><button class="secondaire" data-a="campagne-renoncer" data-cle="campagne-renoncer">${t(l, 'campagne.defaite.renoncer')}</button></div></section>`
}

function ecranFin(c: Campagne, r: Reglages, l: Langue): string {
  const gagne = c.issue === 'victoire'
  const b = c.bilan
  const place = Math.max(0, FICHES_MAX - r.fiches.length)
  const objets = b.objets.length ? t(l, 'campagne.bilan.objets', { n: b.objets.length }) : t(l, 'campagne.bilan.objets.aucun')
  return `<section aria-labelledby="t-fin"><h2 id="t-fin">${t(l, gagne ? 'campagne.fin.victoire' : 'campagne.fin.defaite')}</h2>
    ${c.id === 'libre' ? '' : `${texteRecit(c, gagne ? 'fin.victoire' : 'fin.defaite', l) ? `<p class="recit">${texteRecit(c, gagne ? 'fin.victoire' : 'fin.defaite', l)}</p>` : ''}${gagne ? '' : `<p>${t(l, 'recit.fin.lieu', { lieu: lieuDe(c, c.etape, l) })}</p>`}`}
    <h3>${t(l, 'campagne.bilan.titre')}</h3>
    <ul class="puces bilan"><li>${t(l, 'campagne.bilan.etape', { n: c.etape, total: REGLES.etapes })}</li><li>${t(l, 'campagne.bilan.combats', { n: b.combats })}</li><li>${t(l, 'campagne.bilan.manches', { n: b.manches })}</li>
    <li>${objets}${b.objets.length ? ` (${b.objets.map((id) => nomObjet(id, l)).join(', ')})` : ''}</li><li>${t(l, 'campagne.bilan.niveaux', { n: b.niveaux })}</li>
    <li>${t(l, 'campagne.bilan.or', { gagne: b.orGagne, depense: b.orDepense })}</li>
    <li>${b.cartes.length ? `${t(l, 'campagne.bilan.cartes', { n: b.cartes.length })} (${b.cartes.map((id) => esc(nomCarte(CARTES[id], l))).join(', ')})` : t(l, 'campagne.bilan.cartes.aucune')}</li>
    <li>${t(l, 'campagne.bilan.sansCombat', { n: b.sansCombat })}</li></ul>
    ${gagne ? `<p>${t(l, 'campagne.fin.garder.texte')}${place < c.heros.length ? ` ${t(l, 'campagne.fin.garder.place', { n: place })}` : ''}</p>` : ''}
    <div class="actions">${gagne ? `<button class="principal" data-a="campagne-garder" data-cle="campagne-garder">${t(l, 'campagne.fin.garder')}</button>` : ''}<button class="${gagne ? 'secondaire' : 'principal'}" data-a="campagne-terminer" data-cle="campagne-terminer">${t(l, 'campagne.fin.terminer')}</button></div></section>`
}

/** L'écran de la campagne en cours, dans la langue choisie. */
export function vueCampagne(r: Reglages): string {
  const c = r.campagne!
  const l = r.langue
  const moment = {
    ouverture: ecranOuverture, chemin: ecranChemin, combat: ecranCombat, butin: ecranButin, niveau: ecranNiveau, cartes: ecranCartes, marchand: ecranMarchand, sanctuaire: ecranSanctuaire, evenement: ecranEvenement,
    defaite: ecranDefaite, fin: (x: Campagne, lg: Langue) => ecranFin(x, r, lg),
  }
  const corps = moment[c.moment](c, l)
  return `<main class="accueil campagne" lang="${l}">
  <header class="titre">${barreMenu(l, 'campagne.accueil', 'campagne.accueil.nom')}<h1>${c.id === 'libre' ? t(l, 'campagne.titre') : texteRecit(c, 'nom', l)}</h1>
    <div class="lectures"><button class="secondaire" data-a="campagne-abandonner" data-cle="campagne-abandonner" aria-label="${esc(t(l, 'campagne.abandonner.nom'))}">${t(l, 'campagne.abandonner')}</button><button class="secondaire" data-a="raccourcis" data-cle="raccourcis"${aks('raccourcis')}>${t(l, 'accueil.raccourcis')}</button></div>
  </header>
  ${c.meneur ? `<p class="meneur-etat"><span aria-hidden="true">${t(l, 'campagne.meneur.etat')}</span><span class="sr">${t(l, 'campagne.meneur.nom')}</span></p>` : ''}
  ${cheminDesEtapes(c, l)}
  <div class="reperes">${c.id === 'libre' || c.moment === 'fin' ? '' : `<p class="lieu">${t(l, 'recit.lieu', { n: c.etape, total: REGLES.etapes, lieu: lieuDe(c, c.etape, l) })}</p>`}<p class="or">${icone('two-coins')}<span>${t(l, 'campagne.or', { n: c.or })}</span></p></div>
  ${groupe(c, l)}
  ${corps}
  </main>`
}

/** Fenêtre de confirmation avant d'abandonner la campagne. */
export const confirmationCampagne = (l: Langue) => `<h2 id="titre-dialogue">${t(l, 'campagne.abandon.titre')}</h2><p>${t(l, 'campagne.abandon.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer">${t(l, 'campagne.abandon.garder')}</button><button class="principal" data-a="campagne-abandon-confirme">${t(l, 'campagne.abandon.confirmer')}</button></div>`

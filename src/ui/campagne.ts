// Écran du mode campagne : chemin des huit étapes, groupe, et l'écran du moment (chemin, combat, butin, niveau, défaite, bilan).
import { type Campagne, type Chemin, porteursDe, REGLES } from '../moteur/campagne'
import { INFOS } from '../moteur/fiches'
import { PROFILS } from '../moteur/monstres'
import { OBJETS } from '../moteur/objets'
import { rareteDe } from '../moteur/raretes'
import type { Fiche } from '../moteur/types'
import { choixLangue, rencontreTraduite } from './accueil'
import { esc, icone } from './html'
import { nomClasse, nomHeros, nomMonstre, nomSrd } from './noms'
import { FICHES_MAX, type Reglages } from './stockage'
import { descriptionObjet } from './textes-cartes'
import { nb, t, type Cle, type Langue } from './textes'

const nomObjet = (id: string, l: Langue) => esc(nomSrd(OBJETS[id], l))

/** Les huit étapes : faites, en cours, à venir, et le boss. */
function cheminDesEtapes(c: Campagne, l: Langue): string {
  const etat = (n: number) => (c.moment === 'fin' && c.issue === 'victoire') || n < c.etape ? 'faite' : n === c.etape && c.moment !== 'fin' ? 'encours' : 'avenir'
  const items = Array.from({ length: REGLES.etapes }, (_, i) => {
    const n = i + 1
    const e = etat(n)
    const boss = n === REGLES.etapes
    const aria = t(l, boss ? 'campagne.etape.aria.boss' : 'campagne.etape.aria', { n, etat: t(l, `campagne.etape.${e}` as Cle) })
    return `<li data-etat="${e}"${boss ? ' data-boss' : ''}${e === 'encours' ? ' aria-current="step"' : ''} aria-label="${esc(aria)}"><span class="numero" aria-hidden="true">${boss ? icone('crowned-skull') : n}</span><span class="legende" aria-hidden="true">${boss ? t(l, 'campagne.etape.boss') : t(l, 'campagne.etape.nom', { n })}</span></li>`
  })
  return `<ol class="etapes" aria-label="${esc(t(l, 'campagne.etapes'))}">${items.join('')}</ol>`
}

function groupe(c: Campagne, l: Langue): string {
  const fiche = (f: Fiche) => {
    const mort = c.morts.includes(f.id)
    const sorts = f.emplacements.reduce((s, n) => s + n, 0)
    const objets = f.objets?.length ?? 0
    return `<li class="heros-campagne" data-mort="${mort}">
      <span class="vignette">${icone(INFOS[f.classe].icone)}</span>
      <span><strong>${esc(nomHeros(f, l))}</strong>
      <span>${t(l, 'groupe.classeNiveau', { classe: nomClasse(f.classe, l), niveau: f.niveau })}</span>
      <span class="chiffres">${t(l, 'groupe.chiffres', { pv: f.pv, pvMax: f.pvMax, ca: f.ca })}${INFOS[f.classe].magie || sorts ? `, ${nb(l, sorts, 'groupe.sorts')}` : ''}${objets ? `, ${nb(l, objets, 'campagne.heros.objets')}` : ''}</span>
      ${mort ? `<span class="mort">${t(l, 'campagne.heros.mort')}</span>` : ''}</span>
    </li>`
  }
  return `<section aria-labelledby="t-groupe-campagne"><h2 id="t-groupe-campagne">${t(l, 'campagne.groupe')}</h2><ul class="equipe">${c.heros.map(fiche).join('')}</ul></section>`
}

const rarete = (id: string, l: Langue) => t(l, `campagne.rarete.${rareteDe(id) ?? 'commun'}` as Cle)

function carteChemin(c: Campagne, x: Chemin, i: number, l: Langue): string {
  const niveaux = c.heros.map((f) => f.niveau)
  const { nom, texte } = rencontreTraduite(x.rencontre, niveaux, l)
  const compte = new Map<string, number>()
  for (const m of x.monstres) compte.set(m, (compte.get(m) ?? 0) + 1)
  const troupe = [...compte].map(([id, n]) => `<li>${icone(PROFILS[id].icone)}<span>${n} × ${esc(nomMonstre(PROFILS[id], l))}</span></li>`).join('')
  const butin = x.boss ? t(l, 'campagne.chemin.butin.boss') : t(l, `campagne.chemin.butin.${x.difficulte}` as Cle)
  return `<li class="chemin">
    <h3>${esc(nom)}</h3>
    <p>${esc(texte)}</p>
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

function ecranChemin(c: Campagne, l: Langue): string {
  const boss = c.etape >= REGLES.etapes
  return `${repos(c, l)}<section aria-labelledby="t-chemins"><h2 id="t-chemins">${t(l, boss ? 'campagne.chemin.boss' : 'campagne.chemin.titre')}</h2>
    <ul class="chemins">${c.chemins.map((x, i) => carteChemin(c, x, i, l)).join('')}</ul></section>`
}

function ecranCombat(c: Campagne, l: Langue): string {
  const x = c.chemins[c.choisi ?? 0]
  return `<section aria-labelledby="t-combat-campagne"><h2 id="t-combat-campagne">${t(l, 'campagne.combat.titre')}</h2>
    <p>${t(l, 'campagne.combat.texte', { n: c.etape, nom: esc(rencontreTraduite(x.rencontre, c.heros.map((f) => f.niveau), l).nom) })}</p>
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
    <h3>${t(l, 'campagne.bilan.titre')}</h3>
    <ul class="puces bilan"><li>${t(l, 'campagne.bilan.etape', { n: c.etape, total: REGLES.etapes })}</li><li>${t(l, 'campagne.bilan.combats', { n: b.combats })}</li><li>${t(l, 'campagne.bilan.manches', { n: b.manches })}</li>
    <li>${objets}${b.objets.length ? ` : ${b.objets.map((id) => nomObjet(id, l)).join(', ')}` : ''}</li><li>${t(l, 'campagne.bilan.niveaux', { n: b.niveaux })}</li></ul>
    ${gagne ? `<p>${t(l, 'campagne.fin.garder.texte')}${place < c.heros.length ? ` ${t(l, 'campagne.fin.garder.place', { n: place })}` : ''}</p>` : ''}
    <div class="actions">${gagne ? `<button class="principal" data-a="campagne-garder" data-cle="campagne-garder">${t(l, 'campagne.fin.garder')}</button>` : ''}<button class="${gagne ? 'secondaire' : 'principal'}" data-a="campagne-terminer" data-cle="campagne-terminer">${t(l, 'campagne.fin.terminer')}</button></div></section>`
}

/** L'écran de la campagne en cours, dans la langue choisie. */
export function vueCampagne(r: Reglages): string {
  const c = r.campagne!
  const l = r.langue
  const moment = { chemin: ecranChemin, combat: ecranCombat, butin: ecranButin, niveau: ecranNiveau, defaite: ecranDefaite, fin: (x: Campagne, lg: Langue) => ecranFin(x, r, lg) }
  const corps = moment[c.moment](c, l)
  return `<main class="accueil campagne" lang="${l}">
  <header class="titre">${choixLangue(l)}<h1>${t(l, 'campagne.titre')}</h1>
    <div class="lectures"><button class="secondaire" data-a="campagne-accueil" data-cle="campagne-accueil" aria-label="${esc(t(l, 'campagne.accueil.nom'))}">${t(l, 'campagne.accueil')}</button><button class="secondaire" data-a="campagne-abandonner" data-cle="campagne-abandonner" aria-label="${esc(t(l, 'campagne.abandonner.nom'))}">${t(l, 'campagne.abandonner')}</button></div>
  </header>
  ${cheminDesEtapes(c, l)}
  ${groupe(c, l)}
  ${corps}
  </main>`
}

/** Fenêtre de confirmation avant d'abandonner la campagne. */
export const confirmationCampagne = (l: Langue) => `<h2 id="titre-dialogue">${t(l, 'campagne.abandon.titre')}</h2><p>${t(l, 'campagne.abandon.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer">${t(l, 'campagne.abandon.garder')}</button><button class="principal" data-a="campagne-abandon-confirme">${t(l, 'campagne.abandon.confirmer')}</button></div>`

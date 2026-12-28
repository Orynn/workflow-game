// L'écran « Jouer à plusieurs » : les parties ouvertes, puis la préparation d'une partie. Voir `multi.ts` pour ce qui se passe derrière.
import { GROUPE_MAX } from '../moteur/fiches'
import { NOM_MAX } from '../reseau/messages'
import { blocRencontre, coque, monstresChoisis } from './accueil'
import { esc } from './html'
import { fichesDeNiveaux, type EtatMulti } from './multi'
import { nomClasse, nomHeros } from './noms'
import type { Reglages } from './stockage'
import { nb, t, type Langue } from './textes'

const FERME: EtatMulti = { statut: 'ferme', parties: [], erreur: null, salon: null, hote: false, aReprendre: false, connue: null }

/** Les réglages de la rencontre, avec les niveaux de tous les héros de la partie. */
export function reglagesDePartie(r: Reglages, niveaux: number[]): Reglages {
  const fiches = fichesDeNiveaux(r.fiches[0], niveaux)
  return { ...r, fiches, groupe: fiches.map((f) => f.id) }
}

const attente = (l: Langue, quoi: 'ouverture' | 'connexion' | 'retour') => `<section><p class="attente-multi" role="status">${t(l, `multi.attente.${quoi}`)}</p></section>`

export function vueMulti(r: Reglages, m: EtatMulti = FERME): string {
  const l = r.langue
  const erreur = m.erreur ? `<p class="alerte" role="alert">${t(l, m.erreur)}</p>` : ''
  const quitter = `<button class="secondaire" data-a="multi-quitter" data-cle="multi-quitter">${t(l, 'multi.quitter')}</button>`
  let corps = ''
  if (m.statut === 'ferme' || m.statut === 'ouverture') corps = vueNom(r) + attente(l, 'ouverture')
  else if (m.statut === 'indisponible') corps = `<section><p role="status">${t(l, 'multi.indisponible')}</p><p><button class="secondaire" data-a="multi-ouvrir" data-cle="multi-ouvrir">${t(l, 'multi.reessayer')}</button></p></section>`
  else if (m.statut === 'accueil') corps = vueParties(r, m)
  else if (m.statut === 'salon' && m.salon) corps = vueSalon(r, m, quitter)
  else corps = attente(l, m.statut === 'retour' ? 'retour' : 'connexion') + quitter
  return coque(r, 'multi.titre', 'multi.intro', erreur + corps)
}

/** Le nom montré aux autres ; il s'écrit même pendant la recherche des parties. */
const vueNom = (r: Reglages) => `<section class="multi-nom"><label for="multi-nom">${t(r.langue, 'multi.nom')}</label><input id="multi-nom" data-cle="multi-nom" data-multi="nom" value="${esc(r.multi.nom)}" maxlength="${NOM_MAX}" autocomplete="nickname" aria-describedby="aide-multi-nom"><small id="aide-multi-nom">${t(r.langue, 'multi.nom.aide')}</small></section>`

function vueParties(r: Reglages, m: EtatMulti): string {
  const l = r.langue
  const ligne = (p: EtatMulti['parties'][number]) => {
    const nom = p.nom || t(l, 'multi.anonyme')
    const revient = p.code === m.connue
    return `<li><span><strong>${esc(t(l, 'multi.partie', { nom }))}</strong><small>${nb(l, p.joueurs, 'multi.partie.joueurs')}${p.enCours ? `, ${t(l, 'multi.partie.encours')}` : ''}</small></span>
      <button class="principal" data-a="multi-rejoindre" data-id="${esc(p.code)}" data-cle="multi-rejoindre-${esc(p.code)}" aria-label="${esc(t(l, revient ? 'multi.revenir.nom' : 'multi.rejoindre.nom', { nom }))}" ${p.enCours && !revient ? 'disabled' : ''}>${t(l, revient ? 'multi.revenir' : 'multi.rejoindre')}</button></li>`
  }
  return `${vueNom(r)}
  <section aria-labelledby="t-parties"><h2 id="t-parties">${t(l, 'multi.parties')}</h2>
    ${m.parties.length ? `<ul class="multi-liste">${m.parties.map(ligne).join('')}</ul>` : `<p role="status">${t(l, 'multi.parties.aucune')}</p>`}</section>
  <section aria-labelledby="t-creer"><h2 id="t-creer">${t(l, 'multi.creer.titre')}</h2><p>${t(l, 'multi.creer.texte')}</p>
    <div class="lectures"><button class="principal" data-a="multi-creer" data-cle="multi-creer">${t(l, 'multi.creer')}</button>${m.aReprendre ? `<button class="secondaire" data-a="multi-reprendre" data-cle="multi-reprendre">${t(l, 'multi.reprendre')}</button>` : ''}</div></section>`
}

function vueSalon(r: Reglages, m: EtatMulti, quitter: string): string {
  const l = r.langue
  const s = m.salon!
  const venus = s.joueurs.filter((j) => j.present && j.id !== s.meneur).flatMap((j) => j.heros)
  const n = venus.length
  const joueur = (j: typeof s.joueurs[number]) => {
    const marques = [j.id === s.hote && 'multi.joueur.hote', j.id === s.toi && 'multi.joueur.vous', j.id === s.meneur && 'multi.joueur.meneur', !j.present && 'multi.joueur.absent'] as const
    const texte = marques.flatMap((x) => (x ? [t(l, x)] : [])).join(', ')
    const heros = j.id === s.meneur ? '' : j.heros.map((h) => esc(t(l, 'multi.joueur.heros', { nom: nomHeros(h, l), classe: nomClasse(h.classe, l), niveau: h.niveau }))).join('<br>') || t(l, 'multi.joueur.sansHeros')
    return `<li data-absent="${!j.present}"><span><strong>${esc(j.nom)}</strong>${texte ? ` <em>${texte}</em>` : ''}<small>${heros}</small></span>${m.hote && j.id !== s.toi ? `<button class="lien" data-a="multi-exclure" data-id="${j.id}" data-cle="multi-exclure-${j.id}" aria-label="${esc(t(l, 'multi.exclure.nom', { nom: j.nom }))}">${t(l, 'multi.exclure')}</button>` : ''}</li>`
  }
  const compte = t(l, !n ? 'multi.heros.aucun' : n > GROUPE_MAX ? 'multi.heros.trop' : 'multi.heros.compte', { n, max: GROUPE_MAX })
  const choix = r.fiches.map((f) => {
    const pris = r.multi.heros.includes(f.id) && f.pv > 0
    const bloque = !f.pv || (!pris && r.fiches.filter((x) => x.pv > 0 && r.multi.heros.includes(x.id)).length >= GROUPE_MAX)
    return `<li><label><input type="checkbox" data-a="multi-heros" data-id="${esc(f.id)}" data-cle="multi-heros-${esc(f.id)}" ${pris ? 'checked' : ''} ${bloque ? 'disabled' : ''}><span><strong>${esc(nomHeros(f, l))}</strong><small>${t(l, 'multi.heros.pv', { classe: nomClasse(f.classe, l), niveau: f.niveau, pv: f.pv, max: f.pvMax })}</small></span></label></li>`
  }).join('')
  const meneur = (id: string, nom: string, choisi: boolean) => `<button data-a="multi-meneur" data-id="${id}" data-cle="multi-meneur-${id}" aria-pressed="${choisi}">${esc(nom)}</button>`
  const pret = n > 0 && n <= GROUPE_MAX
  const partie = m.hote ? reglagesDePartie(r, venus.map((h) => h.niveau)) : r
  return `<section aria-labelledby="t-joueurs"><h2 id="t-joueurs">${t(l, 'multi.joueurs')}</h2>${m.hote ? `<p class="aide-groupe">${t(l, 'multi.inviter')}</p>` : ''}
    <ul class="multi-liste">${s.joueurs.map(joueur).join('')}</ul><p class="${n > GROUPE_MAX ? 'alerte' : 'multi-compte'}" role="status" id="multi-compte">${compte}</p></section>
  <section aria-labelledby="t-mes-heros"><div class="entete"><h2 id="t-mes-heros">${t(l, 'multi.heros')}</h2><button class="lien" data-a="aller" data-id="heros" data-cle="aller-heros">${t(l, 'menu.groupe.gerer')}</button></div>
    ${s.meneur === s.toi ? `<p>${t(l, 'multi.heros.meneur')}</p>` : `<p class="aide-groupe">${t(l, 'multi.heros.aide', { max: GROUPE_MAX })}</p><ul class="multi-heros">${choix}</ul>`}</section>
  ${m.hote
    ? `<section aria-labelledby="t-multi-meneur"><h2 id="t-multi-meneur">${t(l, 'multi.meneur')}</h2><div class="segments" role="group" aria-labelledby="t-multi-meneur">${meneur('', t(l, 'multi.meneur.ordinateur'), !s.meneur)}${s.joueurs.filter((j) => j.present).map((j) => meneur(j.id, j.nom, s.meneur === j.id)).join('')}</div></section>
      ${blocRencontre(partie, `<button class="principal" data-a="multi-lancer" data-cle="multi-lancer" aria-describedby="multi-compte" ${pret && monstresChoisis(partie).length ? '' : 'disabled'}>${t(l, 'multi.lancer')}</button>`)}`
    : `<section><p role="status">${t(l, 'multi.attendre.hote')}</p></section>`}
  <section>${quitter}</section>`
}

/** Les fenêtres de confirmation du jeu à plusieurs. */
export function confirmationMulti(l: Langue, quoi: 'quitter' | 'combat' | 'exclure', hote: boolean, joueur?: { id: string; nom: string }): string {
  const [titre, texte, commande, bouton] = quoi === 'exclure'
    ? [esc(t(l, 'multi.exclure.titre', { nom: joueur!.nom })), t(l, 'multi.exclure.texte'), `multi-exclure-confirme" data-id="${esc(joueur!.id)}`, t(l, 'multi.exclure')]
    : quoi === 'combat' && hote
      ? [t(l, 'multi.combat.quitter.hote.titre'), t(l, 'multi.combat.quitter.hote'), 'multi-arreter', t(l, 'multi.combat.arreter')]
      : [t(l, 'multi.quitter.titre'), t(l, quoi === 'combat' ? 'multi.combat.quitter.invite' : hote ? 'multi.quitter.hote' : 'multi.quitter.invite'), 'multi-quitter-confirme', t(l, 'multi.quitter')]
  return `<h2 id="titre-dialogue">${titre}</h2><p>${texte}</p><div class="actions"><button class="secondaire" data-a="fermer">${t(l, quoi === 'exclure' ? 'multi.annuler' : quoi === 'combat' ? 'combat.quitter.continuer' : 'multi.rester')}</button><button class="principal" data-a="${commande}">${bouton}</button></div>`
}

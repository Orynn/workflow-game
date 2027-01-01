import { emplacementsMax, GROUPE_MAX, INFOS } from '../moteur/fiches'
import { composer, difficulte, type Difficulte, MONSTRES, MONSTRES_MAX, NOMS_TYPES, palierDe, PROFILS } from '../moteur/monstres'
import { COUVERTS, decrireTerrain, lieuDeZone, ZONES, type Camp, type Terrain } from '../moteur/terrain'
import { lanceur } from '../moteur/classes'
import { histoireDe, plageDe, RECITS, rencontreParId, troupesDe } from '../moteur/recits'
import type { Fiche, ProfilMonstre, Rang } from '../moteur/types'
import { ATTRIBUTION, ATTRIBUTION_EN, esc, visage } from './html'
import { boutonImage } from './zone-image'
import { LANGUES, NOM_LANGUE, nb, RENCONTRES_EN, t, type Cle, type Langue } from './textes'
import { ariaRaccourci as aks } from './clavier'
import { nomClasse, nomHeros, nomMonstre } from './noms'
import { FICHES_MAX, type Reglages } from './stockage'
import { BORNES as BORNES_CARTES } from '../moteur/cartes-maison'
import { BORNES as BORNES_MONSTRES } from '../moteur/monstres-maison'
import type { Bilan, Raison } from '../moteur/partage'
import { BORNES as RENCONTRES_BORNES, DIFFICULTES, compterParDifficulte, lireRencontresMaison, motsCherches, rencontresCherchees, rencontresDeDifficulte, rencontresTriees, resumer, type TriRencontres, type ErreurRencontre, type RencontreMaison } from '../moteur/rencontres-maison'

export { majPaquet, vueErreurImport, vueFiche, type OptionsFiche } from './fiche'

export const groupePret = (r: Reglages) => r.fiches.filter((f) => r.groupe.includes(f.id) && f.pv > 0)

export const niveauxDuGroupe = (r: Reglages) => {
  const niveaux = groupePret(r).map((f) => f.niveau)
  return niveaux.length ? niveaux : [1]
}

/** Monstres de la rencontre choisie, adaptés au groupe. */
export const monstresChoisis = (r: Reglages): string[] =>
  r.rencontre === 'libre' ? r.libre : composer(rencontreParId(r.rencontre)!, niveauxDuGroupe(r), r.difficulte)

/** Terrain de la rencontre prête choisie ; en rencontre libre, celui que le joueur a réglé, ou `null` (tiré au sort au lancement). Une rencontre prête sans couvert donne un terrain vide. */
export const terrainChoisi = (r: Reglages): Terrain | null =>
  r.rencontre === 'libre' ? (r.terrainLibre.mode === 'choisi' ? r.terrainLibre.terrain : null) : (rencontreParId(r.rencontre)?.terrain ?? {})

const RANGS_LIBRES: [Camp, Rang][] = [['heros', 'avant'], ['heros', 'arriere'], ['monstres', 'avant'], ['monstres', 'arriere']]

/** « Terrain » de « Combat libre » : au hasard ou choisi, puis les menus (les valeurs réglées sont gardées même en mode « Au hasard »). */
export function vueTerrainLibre(r: Reglages): string {
  const l = r.langue
  const { mode, terrain } = r.terrainLibre
  const zone = lieuDeZone(terrain)
  const menu = (nom: string, titre: string, aucun: Cle, valeurs: string[], pref: string, actuel: string | undefined) =>
    `<label>${titre}<select data-terrain="${nom}" data-cle="terrain-${nom}"><option value="">${t(l, aucun)}</option>${valeurs.map((v) => `<option value="${v}" ${actuel === v ? 'selected' : ''}>${t(l, `${pref}${v}` as Cle)}</option>`).join('')}</select></label>`
  const choix = (['hasard', 'choisi'] as const).map((m) => `<button data-a="terrain-mode" data-id="${m}" data-cle="terrain-mode-${m}" aria-pressed="${mode === m}">${t(l, `terrainLibre.${m}` as Cle)}</button>`).join('')
  const rang = (camp: Camp, ra: Rang) => `${camp}-${ra}`
  const vise = zone ? rang(zone.camp, zone.rang) : 'monstres-avant'
  return `<div class="terrain-libre"><h3 id="t-terrain-libre">${t(l, 'terrainLibre.titre')}</h3>
    <div class="segments" role="group" aria-labelledby="t-terrain-libre">${choix}</div>
    ${mode === 'choisi' ? `<div class="filtres terrain-menus">
      ${RANGS_LIBRES.map(([camp, ra]) => menu(`couvert-${rang(camp, ra)}`, t(l, 'terrainLibre.couvert', { rang: t(l, `terrainLibre.${camp}.${ra}` as Cle) }), 'terrainLibre.aucun', Object.keys(COUVERTS), 'combat.couvert.nom.', terrain[camp]?.[ra])).join('')}
      ${menu('zone', t(l, 'terrainLibre.zone'), 'terrainLibre.aucune', Object.keys(ZONES), 'combat.zone.nom.', zone?.id)}
      <label>${t(l, 'terrainLibre.rang')}<select data-terrain="rang" data-cle="terrain-rang" ${zone ? '' : 'disabled'}>${RANGS_LIBRES.map(([camp, ra]) => `<option value="${rang(camp, ra)}" ${vise === rang(camp, ra) ? 'selected' : ''}>${t(l, `terrainLibre.${camp}.${ra}` as Cle)}</option>`).join('')}</select></label>
      <label class="case-terrain"><input type="checkbox" data-terrain="mobile" data-cle="terrain-mobile" ${terrain.dangerMobile ? 'checked' : ''} ${zone ? '' : 'disabled'}> ${t(l, 'terrainLibre.mobile')}</label>
    </div>` : ''}</div>`
}

/** Le terrain en une phrase. Le français vient du moteur ; l'autre langue est composée ici avec les mêmes éléments. */
function decrireTerrainTraduit(terrain: Terrain, l: Langue): string {
  const liste = (rangs: Terrain['danger']) => (['heros', 'monstres'] as const).flatMap((camp) => (['avant', 'arriere'] as const).flatMap((rang) => {
    const id = rangs?.[camp]?.[rang]
    return id ? [`${t(l, `terrain.${id}` as Cle)} ${t(l, `terrain.${rang}`)} ${t(l, `terrain.${camp}`)}`] : []
  }))
  const c = liste(terrain)
  const z = liste(terrain.danger)
  const mobile = !!terrain.dangerMobile
  return [c.length && t(l, 'terrain.couvert', { liste: c.join(', ') }), z.length && t(l, 'terrain.zone', { mobile: mobile ? t(l, 'terrain.mobile') : '', liste: z.join(', '), change: mobile ? t(l, 'terrain.change') : '' })].filter(Boolean).join(' ')
}

/** La phrase d'un terrain donné, dans la langue choisie (« tout le monde à découvert » s'il est vide). */
export const phraseTerrain = (terrain: Terrain, l: Langue): string => (l === 'fr' ? decrireTerrain(terrain) : decrireTerrainTraduit(terrain, l)) || t(l, 'terrain.nu')

/** « Terrain : … » pour une rencontre enregistrée ; un terrain vide a déjà son « Terrain : » dans `terrain.nu`. */
const terrainDeLaRencontre = (terrain: Terrain, l: Langue): string => {
  const phrase = phraseTerrain(terrain, l)
  return phrase === t(l, 'terrain.nu') ? phrase : t(l, 'rencontreMaison.terrain', { texte: phrase })
}

const textTerrain = (r: Reglages) => {
  const terrain = terrainChoisi(r)
  return terrain ? phraseTerrain(terrain, r.langue) : t(r.langue, 'terrain.hasard')
}

/** Les monstres du plus faible au plus fort. Lue à chaque affichage : les monstres maison changent pendant la partie. */
const parForce = () => [...MONSTRES].sort((a, b) => a.xp - b.xp || a.nom.localeCompare(b.nom, 'fr'))

/** Recherche en cours dans la rencontre libre. Elle ne survit pas à la page. */
export const filtre = { texte: '', type: '', force: '', tout: false }
/** Le texte cherché dans « Mes rencontres » : mémoire de l'écran, jamais enregistré (vide au rechargement). */
export const rechercheListe = { texte: '' }
/** Le niveau choisi dans « Mes rencontres » : il filtre la liste et le tirage « Au hasard ». Mémoire de l'écran, jamais enregistrée (retour à « toutes » au rechargement). */
export const choixListe: { difficulte: Difficulte | 'toutes' } = { difficulte: 'toutes' }
/** Lit la valeur d'un menu : une des cinq valeurs permises, sinon `'toutes'`. */
export const difficulteDuMenu = (v: string): Difficulte | 'toutes' => (DIFFICULTES as string[]).includes(v) ? v as Difficulte : 'toutes'
/** Le tri choisi dans « Mes rencontres » : il ne change que l'affichage. Mémoire de l'écran, jamais enregistrée (retour à « Ordre enregistré » au rechargement). */
export const triListe: { tri: TriRencontres } = { tri: 'enregistre' }
/** Lit la valeur du menu « Trier par » : une des trois valeurs permises, sinon `'enregistre'`. */
export const triDuMenu = (v: string): TriRencontres => v === 'nom' || v === 'difficulte' ? v : 'enregistre'
const MONTRES = 24
/** Le premier élément sert de clé et de texte français. */
export const TRANCHES: [string, number, number][] = [['0 à 1/2', 0, 100], ['1 à 4', 200, 1100], ['5 à 10', 1800, 5900], ['11 à 16', 7200, 15000], ['17 et plus', 18000, Infinity]]
const uni = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, '\'')

/** Monstres qui correspondent à la recherche, du plus faible au plus fort. Le nom anglais du SRD marche aussi. */
export function trouver({ texte, type, force }: Omit<typeof filtre, 'tout'>) {
  const mots = uni(texte).split(/\s+/).filter(Boolean)
  const tranche = TRANCHES.find((t) => t[0] === force)
  return parForce().filter((m) => (!type || m.type === type) && (!tranche || (m.xp >= tranche[1] && m.xp <= tranche[2])) && mots.every((x) => uni(`${m.nom} ${m.srd}`).includes(x)))
}

const compteur = (r: Reglages, m: ProfilMonstre) => {
  const n = r.libre.filter((x) => x === m.id).length
  const l = r.langue
  const nom = nomMonstre(m, l)
  return `<li data-bulle="profil|${m.id}">${visage('monstre', m.id, m.icone)}<span><strong>${esc(nom)}</strong>${m.maison ? ` <small class="mention-maison">${t(l, 'maison.mention')}</small>` : ''}<small>${t(l, 'libre.profil', { fp: m.fp, pv: m.pv, ca: m.ca })}</small>${boutonImage('monstre', m.id, nom, l)}${m.maison ? `<button type="button" class="lien" data-a="monstre-modifier" data-id="${m.id}" data-cle="monstre-modifier-${m.id}" aria-label="${esc(t(l, 'maison.modifier.nom', { nom }))}">${t(l, 'maison.modifier')}</button>` : ''}<button type="button" class="lien" data-a="monstre-copier" data-id="${m.id}" data-cle="monstre-copier-${m.id}" aria-label="${esc(t(l, m.maison ? 'maison.copier.nom' : 'maison.copier.srd.nom', { nom }))}">${t(l, 'maison.copier')}</button></span>
    <button data-a="moins" data-id="${m.id}" data-cle="moins-${m.id}" aria-label="${esc(t(l, 'rencontre.retirerNom', { nom }))}" ${n ? '' : 'disabled'}>−</button><output>${n}</output><button data-a="plus" data-id="${m.id}" data-cle="plus-${m.id}" aria-label="${esc(t(l, 'rencontre.ajouterNom', { nom }))}" ${r.libre.length < MONSTRES_MAX ? '' : 'disabled'}>+</button></li>`
}

/** Résultats de la recherche : les premiers, puis tous à la demande. */
export function vueTrouves(r: Reglages): string {
  // `trouver` classe par nom français ; en anglais, l'ordre des noms affichés suit l'alphabet anglais.
  const trouves = r.langue === 'fr' ? trouver(filtre) : trouver(filtre).sort((a, b) => a.xp - b.xp || nomMonstre(a, 'en').localeCompare(nomMonstre(b, 'en'), 'en'))
  const montres = filtre.tout ? trouves : trouves.slice(0, MONTRES)
  return `<p class="compte" role="status">${trouves.length ? nb(r.langue, trouves.length, 'libre.compte') : t(r.langue, 'libre.aucun')}</p>
    <ul class="compteurs">${montres.map((m) => compteur(r, m)).join('')}</ul>
    ${montres.length < trouves.length ? `<button class="secondaire" data-a="tous-monstres" data-cle="tous-monstres">${t(r.langue, 'libre.autres', { n: trouves.length - montres.length })}</button>` : ''}`
}

const choixFiltre = (nom: 'type' | 'force', titre: string, liste: [string, string][], l: Langue) => `<label>${titre}<select data-filtre="${nom}" data-cle="filtre-${nom}"><option value="">${t(l, 'libre.toutes')}</option>${liste.map(([v, texte]) => `<option value="${esc(v)}" ${filtre[nom] === v ? 'selected' : ''}>${texte}</option>`).join('')}</select></label>`

/** Les rencontres enregistrées dont tous les monstres existent encore : un monstre maison supprimé en sort, une troupe vidée disparaît. */
export const rencontresVisibles = (r: Reglages): RencontreMaison[] => lireRencontresMaison(r.rencontresMaison, (id) => Object.hasOwn(PROFILS, id))

/** « 1 × Ogre, 2 × Gobelin » : les noms viennent de la langue choisie, jamais de la sauvegarde. */
export const resumeTroupe = (monstres: string[], l: Langue): string =>
  resumer(monstres).map(({ id, n }) => t(l, 'rencontreMaison.resume', { n, nom: nomMonstre(PROFILS[id], l) })).join(', ')

/** « Difficulté pour ce groupe : faible » : vide sans héros prêt. Ne touche à rien d'enregistré. */
export const phraseDifficulte = (niveaux: number[], monstres: string[], l: Langue): string =>
  niveaux.length ? `<small class="difficulte-rencontre">${t(l, 'rencontreMaison.difficulte', { difficulte: t(l, `difficulte.${difficulte(niveaux, monstres)}`) })}</small>` : ''

/** Les rencontres montrées : le niveau choisi, puis le texte cherché (noms de monstres dans la langue choisie), puis le tri. `filtrees` : avant le tri. */
function rencontresAffichees(r: Reglages, filtreListe: Difficulte | 'toutes') {
  const gardees = rencontresVisibles(r)
  const niveaux = groupePret(r).map((f) => f.niveau)
  const filtree = niveaux.length > 0 && filtreListe !== 'toutes'
  const parNiveau = niveaux.length ? rencontresDeDifficulte(gardees, niveaux, filtreListe) : gardees
  const cherche = motsCherches(rechercheListe.texte).length > 0
  const filtrees = rencontresCherchees(parNiveau, rechercheListe.texte, (id) => nomMonstre(PROFILS[id], r.langue))
  // Sans héros prêt, le tri par difficulté n'a pas de sens : l'ordre enregistré s'affiche, le choix est gardé.
  // Sous deux rencontres, le menu n'existe pas : le tri est ignoré.
  const tri: TriRencontres = gardees.length < 2 || (triListe.tri === 'difficulte' && !niveaux.length) ? 'enregistre' : triListe.tri
  const affichees = rencontresTriees(filtrees, niveaux, tri, r.langue)
  return { gardees, niveaux, filtree, cherche, actif: filtree || cherche, tri, filtrees, affichees }
}

/** Ce que « Garder cet ordre » regarde : le tri effectif, si un niveau ou une recherche est actif, la liste enregistrée et le rangement affiché. */
export const ordreAffiche = (r: Reglages, filtreListe: Difficulte | 'toutes') => {
  const { gardees, tri, actif, affichees } = rencontresAffichees(r, filtreListe)
  return { gardees, tri, actif, affichees }
}

/** Les rencontres que « Au hasard » peut tirer : celles qui sont affichées. */
export const rencontresTirables = (r: Reglages, filtreListe: Difficulte | 'toutes'): RencontreMaison[] => rencontresAffichees(r, filtreListe).filtrees

/** La phrase de compte, la phrase « aucune » et la liste : la seule partie redessinée pendant la frappe. */
export function vueListeRencontres(r: Reglages, filtreListe: Difficulte | 'toutes' = 'toutes'): string {
  const l = r.langue
  const { gardees, niveaux, cherche, actif, tri, affichees } = rencontresAffichees(r, filtreListe)
  const trie = tri !== 'enregistre'
  const plein = gardees.length >= RENCONTRES_BORNES.total
  const sansTroupe = !r.libre.length
  const sansGroupe = !niveaux.length
  const effacer = cherche ? ` <button type="button" class="lien" data-a="rencontre-recherche-effacer" data-cle="rencontre-recherche-effacer">${t(l, 'rencontreMaison.recherche.effacer')}</button>` : ''
  const raisonOrdre = `<span id="rencontre-raison-ordre">${t(l, 'rencontreMaison.liste.ordre')}</span>`
  // Dans la partie redessinée pendant la frappe : le bouton se grise dès qu'une recherche est tapée.
  const dejaRange = affichees.length === gardees.length && affichees.every((x, i) => x.id === gardees[i].id)
  const raisonOrdonner = actif ? 'rencontreMaison.ordonner.filtre' : dejaRange ? 'rencontreMaison.ordonner.deja' : ''
  const ordonner = trie
    ? `<button type="button" class="lien" data-a="rencontre-ordonner" data-cle="rencontre-ordonner" ${raisonOrdonner ? 'disabled aria-disabled="true" aria-describedby="rencontre-raison-garder-ordre"' : ''}>${t(l, 'rencontreMaison.ordonner')}</button>`
    : ''
  const phraseTri = trie ? `<p class="aide-groupe" role="status">${t(l, `rencontreMaison.tri.statut.${tri as 'nom' | 'difficulte'}`)}${actif ? '' : ` ${raisonOrdre}`} ${ordonner}${raisonOrdonner ? ` <span id="rencontre-raison-garder-ordre">${t(l, raisonOrdonner)}</span>` : ''}</p>` : ''
  const phraseListe = !actif ? '' : affichees.length
    ? `<p class="aide-groupe" role="status">${t(l, affichees.length === 1 ? 'rencontreMaison.liste.compte.un' : 'rencontreMaison.liste.compte', { n: affichees.length, total: gardees.length })} ${raisonOrdre}${effacer}</p>`
    : `<p class="aide-groupe" id="rencontre-raison-hasard" role="status">${cherche
      ? t(l, 'rencontreMaison.recherche.aucune', { texte: esc(rechercheListe.texte.trim()) })
      : t(l, 'rencontreMaison.liste.aucune', { difficulte: t(l, `difficulte.${filtreListe as Difficulte}`) })}${effacer}</p>`
  const ligne = (x: RencontreMaison, i: number) => {
    const nom = esc(x.nom)
    const bouton = (cle: 'copier' | 'monter' | 'descendre', grise: boolean, raison = '', lie = '') => {
      const dit = t(l, `rencontreMaison.${cle}.nom`, { nom: x.nom }) + (grise && raison ? ` — ${raison}` : '')
      return `<button type="button" class="lien" data-a="rencontre-${cle}" data-id="${esc(x.id)}" data-cle="rencontre-${cle}-${esc(x.id)}" aria-label="${esc(dit)}" ${grise ? `disabled aria-disabled="true"${lie ? ` aria-describedby="${lie}"` : ''}` : ''}>${t(l, `rencontreMaison.${cle}`)}</button>`
    }
    const jouer = (y: RencontreMaison) => {
      const dit = t(l, 'rencontreMaison.jouer.nom', { nom: y.nom }) + (sansGroupe ? ` — ${t(l, 'rencontreMaison.jouer.vide')}` : '')
      return `<button type="button" class="lien" data-a="rencontre-jouer" data-id="${esc(y.id)}" data-cle="rencontre-jouer-${esc(y.id)}" aria-label="${esc(dit)}" ${sansGroupe ? 'disabled aria-disabled="true" aria-describedby="rencontre-raison-jouer"' : ''}>${t(l, 'rencontreMaison.jouer')}</button>`
    }
    const ordre = t(l, 'rencontreMaison.liste.ordre')
    const deplacer = bouton('copier', plein, '', 'rencontre-etat')
      + (actif || trie ? bouton('monter', true, ordre, 'rencontre-raison-ordre') + bouton('descendre', true, ordre, 'rencontre-raison-ordre')
        : bouton('monter', i === 0, t(l, 'rencontreMaison.haut')) + bouton('descendre', i === gardees.length - 1, t(l, 'rencontreMaison.bas')))
    return `<li><span><strong>${nom}</strong><small>${esc(resumeTroupe(x.monstres, l))}</small>${x.terrain ? `<small class="terrain-rencontre">${esc(terrainDeLaRencontre(x.terrain, l))}</small>` : ''}${phraseDifficulte(niveaux, x.monstres, l)}</span>
      <div class="boutons-maison"><button type="button" class="lien" data-a="rencontre-charger" data-id="${esc(x.id)}" data-cle="rencontre-charger-${esc(x.id)}" aria-label="${esc(t(l, 'rencontreMaison.charger.nom', { nom: x.nom }))}">${t(l, 'rencontreMaison.charger')}</button>${jouer(x)}${deplacer}<button type="button" class="lien" data-a="rencontre-renommer" data-id="${esc(x.id)}" data-cle="rencontre-renommer-${esc(x.id)}" aria-label="${esc(t(l, 'rencontreMaison.renommer.nom', { nom: x.nom }))}">${t(l, 'rencontreMaison.renommer')}</button><button type="button" class="lien" data-a="rencontre-remplacer" data-id="${esc(x.id)}" data-cle="rencontre-remplacer-${esc(x.id)}" aria-label="${esc(t(l, 'rencontreMaison.remplacer.nom', { nom: x.nom }))}" ${sansTroupe ? 'disabled aria-describedby="rencontre-raison-maj"' : ''}>${t(l, 'rencontreMaison.remplacer')}</button><button type="button" class="lien" data-a="rencontre-supprimer" data-id="${esc(x.id)}" data-cle="rencontre-supprimer-${esc(x.id)}" aria-label="${esc(t(l, 'rencontreMaison.supprimer.nom', { nom: x.nom }))}">${t(l, 'rencontreMaison.supprimer')}</button></div></li>`
  }
  return `<div id="rencontres-resultats">${phraseListe}${phraseTri}${affichees.length ? `<ul class="compteurs liste-maison liste-rencontres">${affichees.map((x) => ligne(x, gardees.indexOf(x))).join('')}</ul>` : ''}</div>`
}

/** « Mes rencontres » : la liste, la phrase claire quand elle est vide, et « Enregistrer cette rencontre ». */
export function vueRencontresMaison(r: Reglages, filtreListe: Difficulte | 'toutes' = 'toutes'): string {
  const l = r.langue
  const gardees = rencontresVisibles(r)
  const plein = gardees.length >= RENCONTRES_BORNES.total
  const sansTroupe = !r.libre.length
  const niveaux = groupePret(r).map((f) => f.niveau)
  const sansGroupe = !niveaux.length
  const nombres = compterParDifficulte(gardees, niveaux)
  const { tri, filtrees } = rencontresAffichees(r, filtreListe)
  const sansAffichage = !sansGroupe && !filtrees.length
  const menuListe = gardees.length && !sansGroupe
    ? `<label>${t(l, 'rencontreMaison.liste.afficher')}<select data-liste data-cle="rencontre-liste-difficulte"><option value="toutes" ${filtreListe === 'toutes' ? 'selected' : ''}>${t(l, 'rencontreMaison.liste.toutes', { n: gardees.length })}</option>${DIFFICULTES.map((d) => `<option value="${d}" ${filtreListe === d ? 'selected' : ''}>${t(l, 'rencontreMaison.liste.option', { difficulte: t(l, `difficulte.${d}`), n: nombres[d] })}</option>`).join('')}</select></label>`
    : ''
  const menuTri = gardees.length > 1
    ? `<label>${t(l, 'rencontreMaison.tri.label')}<select data-tri data-cle="rencontre-tri"><option value="enregistre" ${tri === 'enregistre' ? 'selected' : ''}>${t(l, 'rencontreMaison.tri.enregistre')}</option><option value="nom" ${tri === 'nom' ? 'selected' : ''}>${t(l, 'rencontreMaison.tri.nom')}</option>${sansGroupe ? '' : `<option value="difficulte" ${tri === 'difficulte' ? 'selected' : ''}>${t(l, 'rencontreMaison.tri.difficulte')}</option>`}</select></label>`
    : ''
  const champ = gardees.length
    ? `<label>${t(l, 'rencontreMaison.recherche.label')}<input type="search" data-rencontre-recherche data-cle="rencontre-recherche" maxlength="40" value="${esc(rechercheListe.texte)}" placeholder="${esc(t(l, 'rencontreMaison.recherche.exemple'))}" autocomplete="off"></label>`
    : ''
  const raison = plein ? 'rencontre-etat' : sansTroupe ? 'rencontre-raison' : ''
  const etat = plein ? t(l, 'rencontreMaison.complet', { max: RENCONTRES_BORNES.total }) : gardees.length ? t(l, 'rencontreMaison.compte', { n: gardees.length, max: RENCONTRES_BORNES.total }) : t(l, 'rencontreMaison.vide')
  return `<section class="mes-rencontres" aria-labelledby="t-mes-rencontres">
    <div class="entete"><h3 id="t-mes-rencontres">${t(l, 'rencontreMaison.titre')}</h3><button class="secondaire" data-a="rencontre-enregistrer" data-cle="rencontre-enregistrer" ${raison ? `disabled aria-describedby="${raison}"` : ''}>${t(l, 'rencontreMaison.enregistrer')}</button>${gardees.length ? `<button class="secondaire" data-a="rencontre-hasard" data-cle="rencontre-hasard" title="${esc(t(l, 'rencontreMaison.hasard.aide'))}" ${sansGroupe ? 'disabled aria-disabled="true" aria-describedby="rencontre-raison-jouer"' : sansAffichage ? 'disabled aria-disabled="true" aria-describedby="rencontre-raison-hasard"' : ''}>${t(l, 'rencontreMaison.hasard')}</button>` : ''}</div>
    ${gardees.length ? `<div class="filtres filtres-rencontres">${menuListe}${menuTri}${champ}</div>` : ''}
    <p class="aide-groupe" ${plein ? 'id="rencontre-etat" ' : ''}role="status">${etat}</p>
    <p class="aide-groupe" id="rencontre-copiee" role="status"></p>
    ${!plein && sansTroupe ? `<p class="aide-groupe" id="rencontre-raison">${t(l, 'rencontreMaison.enregistrer.vide')}</p>` : ''}
    ${gardees.length && sansTroupe ? `<p class="aide-groupe" id="rencontre-raison-maj">${t(l, 'rencontreMaison.remplacer.vide')}</p>` : ''}
    ${gardees.length && sansGroupe ? `<p class="aide-groupe" id="rencontre-raison-jouer">${t(l, 'rencontreMaison.jouer.vide')}</p>` : ''}
    ${vueListeRencontres(r, filtreListe)}
  </section>`
}

/**
 * La boîte « Enregistrer cette rencontre » : un seul champ, le nom. `erreur` : celle de `validerRencontre` (aucune à l'ouverture).
 * Le nom est écrit tel quel (échappé), sans `lang`.
 */
export function vueFormulaireRencontre(nom: string, monstres: string[], terrain: Terrain | undefined, erreur: ErreurRencontre | undefined, l: Langue): string {
  const surNom = erreur?.champ === 'nom'
  return `<form id="form-rencontre" class="editeur-monstre" novalidate lang="${l}">
    <h2 id="titre-dialogue">${t(l, 'rencontreMaison.titre.nouveau')}</h2>
    <p>${esc(t(l, 'rencontreMaison.aide', { troupe: resumeTroupe(monstres, l) }))}</p>
    <p class="terrain-rencontre">${esc(terrain ? terrainDeLaRencontre(terrain, l) : t(l, 'rencontreMaison.terrain.hasard'))}</p>
    ${erreur && !surNom ? `<p class="alerte" role="alert" id="erreur-rencontre" tabindex="-1">${t(l, erreur.cle)}</p>` : ''}
    <div class="champs"><div class="champ-boite large"><label for="r-nom">${t(l, 'rencontreMaison.nom')}<input id="r-nom" name="nom" value="${esc(nom)}" autocomplete="off"${surNom ? ' aria-invalid="true" aria-describedby="err-r-nom"' : ''}></label>${surNom ? `<small class="erreur-champ" id="err-r-nom">${t(l, erreur!.cle)}</small>` : ''}</div></div>
    <div class="actions"><button type="button" class="secondaire" data-a="fermer">${t(l, 'rencontreMaison.annuler')}</button><button class="principal">${t(l, 'rencontreMaison.valider')}</button></div>
  </form>`
}

/** La boîte « Renommer » : un seul champ, rempli du nom actuel. Même forme d'erreur que l'enregistrement. */
export function vueFormulaireRenommer(nom: string, erreur: ErreurRencontre | undefined, l: Langue): string {
  const surNom = erreur?.champ === 'nom'
  return `<form id="form-renommer" class="editeur-monstre" novalidate lang="${l}">
    <h2 id="titre-dialogue">${t(l, 'rencontreMaison.renommer.titre')}</h2>
    <div class="champs"><div class="champ-boite large"><label for="r-nom">${t(l, 'rencontreMaison.nom')}<input id="r-nom" name="nom" value="${esc(nom)}" autocomplete="off"${surNom ? ' aria-invalid="true" aria-describedby="err-r-nom"' : ''}></label>${surNom ? `<small class="erreur-champ" id="err-r-nom">${t(l, erreur!.cle)}</small>` : ''}</div></div>
    <div class="actions"><button type="button" class="secondaire" data-a="fermer">${t(l, 'rencontreMaison.annuler')}</button><button class="principal">${t(l, 'rencontreMaison.renommer.valider')}</button></div>
  </form>`
}

/** La boîte « Garder cet ordre » : même gabarit que « Supprimer ». */
export function vueConfirmerOrdre(tri: 'nom' | 'difficulte', l: Langue): string {
  return `<h2 id="titre-dialogue">${t(l, `rencontreMaison.ordonner.titre.${tri}`)}</h2><p>${t(l, 'rencontreMaison.ordonner.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer">${t(l, 'rencontreMaison.annuler')}</button><button class="principal" data-a="rencontre-ordonner-valider">${t(l, 'rencontreMaison.ordonner.valider')}</button></div>`
}

/** La boîte « Mettre à jour » : la rencontre, puis le réglage figé à l'ouverture (troupe et terrain). */
export function vueConfirmerRemplacer(rencontre: RencontreMaison, libre: string[], terrain: Terrain | undefined, l: Langue): string {
  const phraseTerrain = (x: Terrain | undefined) => esc(x ? terrainDeLaRencontre(x, l) : t(l, 'rencontreMaison.terrain.hasard'))
  return `<h2 id="titre-dialogue">${t(l, 'rencontreMaison.remplacer.titre', { nom: esc(rencontre.nom) })}</h2>
    <p>${t(l, 'rencontreMaison.remplacer.texte')}</p>
    <p><strong>${t(l, 'rencontreMaison.remplacer.avant')}</strong><br>${esc(t(l, 'rencontreMaison.aide', { troupe: resumeTroupe(rencontre.monstres, l) }))}<br>${phraseTerrain(rencontre.terrain)}</p>
    <p><strong>${t(l, 'rencontreMaison.remplacer.apres')}</strong><br>${esc(t(l, 'rencontreMaison.aide', { troupe: resumeTroupe(libre, l) }))}<br>${phraseTerrain(terrain)}</p>
    <div class="actions"><button class="secondaire" data-a="fermer">${t(l, 'rencontreMaison.garder')}</button><button class="principal" data-a="rencontre-remplacer-valider" data-id="${esc(rencontre.id)}">${t(l, 'rencontreMaison.remplacer.valider')}</button></div>`
}

function rencontreLibre(r: Reglages, filtreListe: Difficulte | 'toutes' = 'toutes'): string {
  const l = r.langue
  const familles = Object.keys(NOMS_TYPES).map((k): [string, string] => [k, t(l, `libre.type.${k}` as Cle)]).sort((a, b) => a[1].localeCompare(b[1], l))
  return `<div class="ajouts"><button class="secondaire" data-a="monstre-creer" data-cle="monstre-creer-libre">${t(l, 'maison.creer')}</button></div>
    ${vueRencontresMaison(r, filtreListe)}
    <div class="filtres"><label>${t(l, 'libre.nom')}<input type="search" data-filtre="texte" data-cle="filtre-texte" value="${esc(filtre.texte)}" placeholder="${esc(t(l, 'libre.exemple'))}" autocomplete="off"></label>
      ${choixFiltre('type', t(l, 'libre.famille'), familles, l)}${choixFiltre('force', t(l, 'libre.puissance'), TRANCHES.map(([k]) => [k, t(l, `libre.tranche.${k}` as Cle)]), l)}</div>
    <div id="trouves">${vueTrouves(r)}</div>`
}

const fatigue = (f: Fiche) => {
  const max = emplacementsMax(f.classe, f.niveau)
  return f.pv < f.pvMax || f.emplacements.some((n, i) => n < max[i])
}

function heros(r: Reglages, f: Fiche, modifier: boolean) {
  const i = INFOS[f.classe]
  const l = r.langue
  const pris = r.groupe.includes(f.id)
  const complet = !pris && r.groupe.length >= GROUPE_MAX
  const total = f.emplacements.reduce((s, n) => s + n, 0)
  return `<li class="tarot ${f.classe}" data-pris="${pris}" data-bulle="fiche|${f.id}">
    <button class="face" data-a="groupe" data-id="${f.id}" data-cle="groupe-${f.id}" aria-pressed="${pris}" ${complet ? 'disabled' : ''}>
      <span class="vignette">${visage('heros', f.id, i.icone)}</span>
      <strong>${esc(nomHeros(f, l))}</strong>
      <span>${t(l, 'groupe.classeNiveau', { classe: nomClasse(f.classe, l), niveau: f.niveau })}</span>
      <span class="chiffres">${t(l, 'groupe.chiffres', { pv: f.pv, pvMax: f.pvMax, ca: f.ca })}${lanceur(f.classe) ? `, ${nb(l, total, 'groupe.sorts')}` : ''}</span>
      <span class="choix">${t(l, f.pv === 0 ? 'groupe.horsCombat' : pris ? 'groupe.dedans' : complet ? 'groupe.complet' : 'groupe.camp')}</span>
    </button>
    ${modifier ? `<div class="gestes"><button class="lien" data-a="fiche" data-id="${f.id}" data-cle="fiche-${f.id}">${t(l, 'groupe.modifier')}</button>${r.fiches.length > 1 ? `<button class="lien" data-a="supprimer" data-id="${f.id}" data-cle="supprimer-${f.id}" aria-label="${esc(t(l, 'groupe.supprimer.nom', { nom: nomHeros(f, l) }))}">${t(l, 'fiche.supprimer')}</button>` : ''}</div>` : ''}
  </li>`
}

function apercuMonstres(liste: string[], retirable: boolean, l: Langue) {
  const compte = new Map<string, number>()
  for (const m of liste) compte.set(m, (compte.get(m) ?? 0) + 1)
  return [...compte].map(([id, n]) => `<li data-bulle="troupe|${id}">${visage('monstre', id, PROFILS[id].icone)}<span>${n} × ${esc(nomMonstre(PROFILS[id], l))}</span>${retirable ? `<button class="lien" data-a="moins" data-id="${id}" data-cle="oter-${id}" aria-label="${esc(t(l, 'rencontre.retirerNom', { nom: nomMonstre(PROFILS[id], l) }))}">${t(l, 'rencontre.retirer')}</button>` : ''}</li>`).join('')
}

/** Choix « Français / English » : le même que dans le SRD, il vaut pour tout le jeu. */
export const choixLangue = (l: Langue) => `<div class="langues" role="group" aria-label="${t(l, 'langue.groupe')}">${LANGUES.map((x) => `<button type="button" class="secondaire" data-a="langue" data-id="${x}" data-cle="langue-${x}" lang="${x}" aria-pressed="${x === l}">${NOM_LANGUE[x]}</button>`).join('')}</div>`

/** Nom et texte d'une rencontre prête, dans la langue choisie. */
export function rencontreTraduite(id: string, niveaux: number[], l: Langue): { nom: string; texte: string } {
  const palier = palierDe(rencontreParId(id)!, niveaux)
  return l === 'fr' ? palier : (RENCONTRES_EN[`${id}-${palier.depuis}`] ?? palier)
}

/** Le haut commun des écrans : « Menu » à gauche et la langue à droite, toujours sur la même ligne. */
export const barreMenu = (l: Langue, texte: Cle = 'menu.bouton', nom: Cle = 'menu.bouton.nom', langue = true) =>
  `<div class="barre-menu"><button class="secondaire" data-a="menu" data-cle="menu" aria-label="${esc(t(l, nom))}">${t(l, texte)}</button>${langue ? choixLangue(l) : ''}</div>`

/** L'attribution du SRD : lisible depuis le menu et depuis chaque écran. */
export const pied = (l: Langue) => `<footer><p>${t(l, 'mentions.texte', { attribution: l === 'en' ? `<span lang="en">${ATTRIBUTION_EN}</span>` : ATTRIBUTION })}</p></footer>`

/** Un écran hors combat : « Menu », le titre, une phrase, puis son contenu. */
export function coque(r: Reglages, titre: Cle, intro: Cle | null, corps: string, langue = true): string {
  const l = r.langue
  return `<main class="accueil ecran" lang="${l}">
  <header class="titre">
    ${barreMenu(l, 'menu.bouton', 'menu.bouton.nom', langue)}
    <h1>${t(l, titre)}</h1>
    ${intro ? `<p>${t(l, intro)}</p>` : ''}
  </header>
  ${corps}
  ${pied(l)}
  </main>`
}

/**
 * Le groupe : le même partout. `gerer` (écran « Mes héros ») ajoute l'import, la création, le repos et la fiche de chaque héros ;
 * ailleurs, on choisit seulement qui part, et sans héros prêt un bouton mène à « Mes héros ».
 */
export function blocGroupe(r: Reglages, gerer: boolean): string {
  const l = r.langue
  const pret = groupePret(r)
  const repos = gerer && r.fiches.some(fatigue) ? `<button class="secondaire" data-a="repos" data-cle="repos">${t(l, 'groupe.repos')}</button>` : ''
  const vers = `<button class="${pret.length ? 'lien' : 'secondaire'}" data-a="aller" data-id="heros" data-cle="aller-heros">${t(l, 'menu.groupe.gerer')}</button>`
  return `<section aria-labelledby="t-groupe">
    <div class="entete"><h2 id="t-groupe">${t(l, 'groupe.titre')}</h2>${repos}${gerer ? '' : vers}</div>
    ${gerer
      ? `<div class="ajouts"><button class="principal" data-a="importer" data-cle="importer">${t(l, 'groupe.importer')}</button><button class="secondaire" data-a="creer" data-cle="creer">${t(l, 'groupe.creer')}</button>
      <p>${t(l, 'groupe.aide')}</p></div>`
      : `<p class="aide-groupe">${t(l, 'menu.groupe.choix')}</p>`}
    <ul class="${gerer ? 'tarots' : 'tarots compact'}">${r.fiches.map((f) => heros(r, f, gerer)).join('')}</ul>
    ${!gerer && !pret.length ? `<p class="alerte">${t(l, 'groupe.alerte')} ${t(l, 'menu.groupe.vide')}</p>` : ''}
  </section>`
}

/** « Mes héros » : importer, créer, modifier, image, repos. */
export const vueHeros = (r: Reglages): string => coque(r, 'menu.heros', 'menu.heros.intro', blocGroupe(r, true))

/** « Règles » : les règles du jeu et le SRD. */
export function vueLectures(r: Reglages): string {
  const l = r.langue
  const ligne = (a: string, nom: Cle, texte: Cle) => `<li><button class="secondaire" data-a="${a}" data-cle="${a}"${aks(a)}>${t(l, nom)}</button><p>${t(l, texte)}</p></li>`
  return coque(r, 'menu.lectures', 'menu.lectures.intro', `<section aria-label="${esc(t(l, 'menu.lectures'))}"><ul class="lectures-liste">${ligne('regles', 'accueil.regles', 'menu.lectures.regles')}${ligne('srd', 'accueil.srd', 'menu.lectures.srd')}</ul></section>`)
}

/** Le dernier résultat de la sauvegarde dans un fichier : un export, un import, un fichier refusé ou un export non enregistré. */
export type EtatFichier = { exporte: { heros: number; cartes: number; monstres: number; rencontres: number } } | { bilan: Bilan } | { raison: Raison } | { echec: true }

// Les rencontres ne sont nommées que s'il y en a : un fichier sans rencontre garde les mêmes phrases qu'avant.
const nombres = (l: Langue, x: { heros: number; cartes: number; monstres: number; rencontres: number }) =>
  [nb(l, x.heros, 'fichier.heros'), nb(l, x.cartes, 'fichier.cartes'), nb(l, x.monstres, 'fichier.monstres'), ...(x.rencontres ? [nb(l, x.rencontres, 'fichier.rencontres')] : [])].join(', ')

/** Les phrases du résultat, une par ligne. */
export function phrasesFichier(l: Langue, e: EtatFichier): string[] {
  if ('exporte' in e) return [t(l, 'fichier.exporte', { liste: nombres(l, e.exporte) })]
  if ('echec' in e) return [t(l, 'fichier.echec')]
  if ('raison' in e) return [t(l, `fichier.refus.${e.raison}`)]
  const b = e.bilan
  return [
    t(l, 'fichier.ajoute', { liste: nombres(l, b) }),
    ...(b.herosLaisses ? [t(l, 'fichier.laisses.heros', { n: b.herosLaisses, max: FICHES_MAX })] : []),
    ...(b.cartesLaissees ? [t(l, 'fichier.laisses.cartes', { n: b.cartesLaissees, max: BORNES_CARTES.total })] : []),
    ...(b.monstresLaisses ? [t(l, 'fichier.laisses.monstres', { n: b.monstresLaisses, max: BORNES_MONSTRES.total })] : []),
    ...(b.nomsPris ? [t(l, 'fichier.laisses.noms', { n: b.nomsPris })] : []),
    ...(b.rencontresLaissees ? [t(l, 'fichier.laisses.rencontres', { n: b.rencontresLaissees })] : []),
  ]
}

/** « Options » : la langue, les raccourcis, la sauvegarde dans un fichier, les sons et les animations. */
export function vueOptions(r: Reglages, fichier?: EtatFichier): string {
  const l = r.langue
  const phrases = fichier ? phrasesFichier(l, fichier).map((p) => `<p>${esc(p)}</p>`).join('') : ''
  return coque(r, 'menu.options', 'menu.options.intro', `<section aria-labelledby="t-langue"><h2 id="t-langue">${t(l, 'menu.options.langue')}</h2>${choixLangue(l)}</section>
    <section aria-labelledby="t-touches"><h2 id="t-touches">${t(l, 'menu.options.raccourcis')}</h2><p>${t(l, 'menu.options.raccourcis.texte')}</p>
    <div class="lectures"><button class="secondaire" data-a="raccourcis" data-cle="raccourcis"${aks('raccourcis')}>${t(l, 'accueil.raccourcis')}</button></div></section>
    <section aria-labelledby="t-fichier"><h2 id="t-fichier">${t(l, 'menu.options.fichier')}</h2><p>${t(l, 'menu.options.fichier.texte')}</p>
    <div class="lectures"><button class="secondaire" data-a="exporter-fichier" data-cle="exporter-fichier">${t(l, 'menu.options.fichier.exporter')}</button><button class="secondaire" data-a="importer-fichier" data-cle="importer-fichier">${t(l, 'menu.options.fichier.importer')}</button></div>
    <div class="etat-fichier" role="status" aria-live="polite" data-cle="etat-fichier">${phrases}</div></section>
    <section aria-labelledby="t-sons"><h2 id="t-sons">${t(l, 'menu.options.sons')}</h2><p>${t(l, 'menu.options.sons.texte')}</p>
    <div class="reglages-son"><label><input type="checkbox" data-a="sons" data-cle="sons" ${r.sons ? 'checked' : ''}> ${t(l, 'menu.options.sons.case')}</label>
    <div class="volume"><span id="t-volume">${t(l, 'menu.options.sons.volume')}</span><div class="segments" role="group" aria-labelledby="t-volume">${([1, 2, 3] as const).map((n) => `<button data-a="volume" data-id="${n}" data-cle="volume-${n}" aria-pressed="${r.volume === n}">${t(l, `menu.options.sons.volume.${n}`)}</button>`).join('')}</div></div>
    <label><input type="checkbox" data-a="animations" data-cle="animations" ${r.animations ? '' : 'checked'}> ${t(l, 'menu.options.sons.reduites')}</label></div></section>`, false)
}

/** « Combat libre » : le groupe, la rencontre et son terrain, le mode meneur et le bouton de départ. */
export function vueCombatLibre(r: Reglages): string {
  const l = r.langue
  const pret = groupePret(r)
  const liste = monstresChoisis(r)
  const reelle = pret.length && liste.length ? difficulte(pret.map((f) => f.niveau), liste) : null
  const histoire = histoireDe(r.rencontre) ?? 'generales'
  const menuHistoire = `<div class="choix-histoire"><label for="histoire-libre">${t(l, 'rencontre.histoire')}</label><select id="histoire-libre" data-histoire data-cle="histoire-libre"><option value="generales"${histoire === 'generales' ? ' selected' : ''}>${t(l, 'rencontre.histoire.generales')}</option>${RECITS.map((h) => `<option value="${h.id}"${histoire === h.id ? ' selected' : ''}>${esc(t(l, `recit.${h.id}.nom` as Cle))} (${t(l, 'rencontre.histoire.niveaux', { bas: plageDe(h)[0], haut: plageDe(h)[1] })})</option>`).join('')}</select></div>`
  const choixRencontre = [...troupesDe(histoire).map((x) => ({ id: x.id, ...rencontreTraduite(x.id, niveauxDuGroupe(r), l) })), ...(histoire === 'generales' ? [{ id: 'libre', nom: t(l, 'rencontre.libre.nom'), texte: t(l, 'rencontre.libre.texte') }] : [])]
  return coque(r, 'menu.libre', 'menu.libre.intro', `${blocGroupe(r, false)}
  <section class="ennemis" aria-labelledby="t-rencontre">
    <h2 id="t-rencontre">${t(l, 'rencontre.titre')}</h2>
    ${menuHistoire}
    <div class="rencontres" role="group" aria-label="${t(l, 'rencontre.groupe')}">
      ${choixRencontre.map((x) => `<button data-a="rencontre" data-id="${x.id}" data-cle="r-${x.id}" data-bulle="rencontre|${x.id}" aria-pressed="${r.rencontre === x.id}"><strong>${x.nom}</strong><span>${x.texte}</span></button>`).join('')}
    </div>
    ${r.rencontre === 'libre'
      ? rencontreLibre(r, choixListe.difficulte)
      : `<div class="segments" role="group" aria-label="${t(l, 'difficulte.groupe')}">${(['faible', 'modérée', 'élevée', 'extrême'] as const).map((d) => `<button data-a="difficulte" data-id="${d}" data-cle="d-${d}" data-bulle="difficulte|${d}" aria-pressed="${r.difficulte === d}">${t(l, `difficulte.${d}`)}</button>`).join('')}</div>`}
    ${r.rencontre === 'libre' ? vueTerrainLibre(r) : ''}
    <div class="depart">
      <div><ul class="troupe">${apercuMonstres(liste, r.rencontre === 'libre', l)}</ul>
      ${reelle ? `<p>${t(l, 'rencontre.reelle', { difficulte: t(l, `difficulte.${reelle}`), reserve: r.rencontre !== 'libre' && reelle !== r.difficulte ? t(l, 'rencontre.reserve') : '' })}</p>` : ''}
      <p class="terrain-accueil" tabindex="0" data-bulle="terrain|accueil">${esc(textTerrain(r))}</p></div>
      <div class="meneur-choix"><label><input type="checkbox" data-a="meneur" data-cle="meneur" ${r.meneur ? 'checked' : ''} aria-describedby="aide-meneur"> ${t(l, 'meneur.case')}</label><small id="aide-meneur">${t(l, 'meneur.aide')}</small></div>
      <button class="principal" data-a="lancer" data-cle="lancer" ${pret.length && liste.length ? '' : 'disabled'}>${t(l, 'rencontre.lancer')}</button>
    </div>
  </section>`)
}


import { BORNES, CARACS, CLASSES, emplacementsMax, GROUPE_MAX, INFOS, maitrise, NIVEAU_MAX, NOMS } from '../moteur/fiches'
import { composer, difficulte, MONSTRES, MONSTRES_MAX, NOMS_TYPES, palierDe, PROFILS, RENCONTRES } from '../moteur/monstres'
import { decrireTerrain, type Terrain } from '../moteur/terrain'
import { DONS, donsDe, ESPECES, HISTORIQUES, NIVEAU_EPIQUE } from '../moteur/origines'
import { CARTES, paquetDe, parcheminLisible, sortsConseilles, sortsDeClasse } from '../moteur/cartes'
import { lanceur, sortsMax } from '../moteur/classes'
import { ARMES, ARMURES, caArmure, DEUX_MAINS, decrireBase, lamePossible, LAMES } from '../moteur/armes'
import { decrireLame, decrireObjet, GENRES, harmonies, HARMONIES_MAX, OBJETS, placeDe, type Genre } from '../moteur/objets'
import type { Fiche, ProfilMonstre } from '../moteur/types'
import { ATTRIBUTION, ATTRIBUTION_EN, esc, icone, signe } from './html'
import { LANGUES, NOM_LANGUE, nb, RENCONTRES_EN, t, type Cle, type Langue } from './textes'
import type { Controle, Lecture } from '../import/feuille'
import type { Reglages } from './stockage'

export const groupePret = (r: Reglages) => r.fiches.filter((f) => r.groupe.includes(f.id) && f.pv > 0)

export const niveauxDuGroupe = (r: Reglages) => {
  const niveaux = groupePret(r).map((f) => f.niveau)
  return niveaux.length ? niveaux : [1]
}

/** Monstres de la rencontre choisie, adaptés au groupe. */
export const monstresChoisis = (r: Reglages): string[] =>
  r.rencontre === 'libre' ? r.libre : composer(RENCONTRES.find((x) => x.id === r.rencontre)!, niveauxDuGroupe(r), r.difficulte)

/** Terrain de la rencontre prête choisie, ou `null` en rencontre libre : il est alors tiré au sort au lancement. Une rencontre prête sans couvert donne un terrain vide. */
export const terrainChoisi = (r: Reglages): Terrain | null =>
  r.rencontre === 'libre' ? null : (RENCONTRES.find((x) => x.id === r.rencontre)?.terrain ?? {})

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

const textTerrain = (r: Reglages) => {
  const terrain = terrainChoisi(r)
  if (!terrain) return t(r.langue, 'terrain.hasard')
  return (r.langue === 'fr' ? decrireTerrain(terrain) : decrireTerrainTraduit(terrain, r.langue)) || t(r.langue, 'terrain.nu')
}

const parForce = [...MONSTRES].sort((a, b) => a.xp - b.xp || a.nom.localeCompare(b.nom, 'fr'))

/** Recherche en cours dans la rencontre libre. Elle ne survit pas à la page. */
export const filtre = { texte: '', type: '', force: '', tout: false }
const MONTRES = 24
/** Le premier élément sert de clé et de texte français. */
export const TRANCHES: [string, number, number][] = [['0 à 1/2', 0, 100], ['1 à 4', 200, 1100], ['5 à 10', 1800, 5900], ['11 à 16', 7200, 15000], ['17 et plus', 18000, Infinity]]
const uni = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, '\'')

/** Monstres qui correspondent à la recherche, du plus faible au plus fort. Le nom anglais du SRD marche aussi. */
export function trouver({ texte, type, force }: Omit<typeof filtre, 'tout'>) {
  const mots = uni(texte).split(/\s+/).filter(Boolean)
  const tranche = TRANCHES.find((t) => t[0] === force)
  return parForce.filter((m) => (!type || m.type === type) && (!tranche || (m.xp >= tranche[1] && m.xp <= tranche[2])) && mots.every((x) => uni(`${m.nom} ${m.srd}`).includes(x)))
}

const compteur = (r: Reglages, m: ProfilMonstre) => {
  const n = r.libre.filter((x) => x === m.id).length
  const l = r.langue
  return `<li data-bulle="profil|${m.id}">${icone(m.icone)}<span><strong>${m.nom}</strong><small>${t(l, 'libre.profil', { fp: m.fp, pv: m.pv, ca: m.ca })}</small></span>
    <button data-a="moins" data-id="${m.id}" data-cle="moins-${m.id}" aria-label="${esc(t(l, 'rencontre.retirerNom', { nom: m.nom }))}" ${n ? '' : 'disabled'}>−</button><output>${n}</output><button data-a="plus" data-id="${m.id}" data-cle="plus-${m.id}" aria-label="${esc(t(l, 'rencontre.ajouterNom', { nom: m.nom }))}" ${r.libre.length < MONSTRES_MAX ? '' : 'disabled'}>+</button></li>`
}

/** Résultats de la recherche : les premiers, puis tous à la demande. */
export function vueTrouves(r: Reglages): string {
  const trouves = trouver(filtre)
  const montres = filtre.tout ? trouves : trouves.slice(0, MONTRES)
  return `<p class="compte" role="status">${trouves.length ? nb(r.langue, trouves.length, 'libre.compte') : t(r.langue, 'libre.aucun')}</p>
    <ul class="compteurs">${montres.map((m) => compteur(r, m)).join('')}</ul>
    ${montres.length < trouves.length ? `<button class="secondaire" data-a="tous-monstres" data-cle="tous-monstres">${t(r.langue, 'libre.autres', { n: trouves.length - montres.length })}</button>` : ''}`
}

const choixFiltre = (nom: 'type' | 'force', titre: string, liste: [string, string][], l: Langue) => `<label>${titre}<select data-filtre="${nom}" data-cle="filtre-${nom}"><option value="">${t(l, 'libre.toutes')}</option>${liste.map(([v, texte]) => `<option value="${esc(v)}" ${filtre[nom] === v ? 'selected' : ''}>${texte}</option>`).join('')}</select></label>`

function rencontreLibre(r: Reglages): string {
  const l = r.langue
  const familles = Object.keys(NOMS_TYPES).map((k): [string, string] => [k, t(l, `libre.type.${k}` as Cle)]).sort((a, b) => a[1].localeCompare(b[1], l))
  return `<div class="filtres"><label>${t(l, 'libre.nom')}<input type="search" data-filtre="texte" data-cle="filtre-texte" value="${esc(filtre.texte)}" placeholder="${esc(t(l, 'libre.exemple'))}" autocomplete="off"></label>
      ${choixFiltre('type', t(l, 'libre.famille'), familles, l)}${choixFiltre('force', t(l, 'libre.puissance'), TRANCHES.map(([k]) => [k, t(l, `libre.tranche.${k}` as Cle)]), l)}</div>
    <div id="trouves">${vueTrouves(r)}</div>`
}

const fatigue = (f: Fiche) => {
  const max = emplacementsMax(f.classe, f.niveau)
  return f.pv < f.pvMax || f.emplacements.some((n, i) => n < max[i])
}

function heros(r: Reglages, f: Fiche) {
  const i = INFOS[f.classe]
  const l = r.langue
  const pris = r.groupe.includes(f.id)
  const complet = !pris && r.groupe.length >= GROUPE_MAX
  const total = f.emplacements.reduce((s, n) => s + n, 0)
  return `<li class="tarot ${f.classe}" data-pris="${pris}" data-bulle="fiche|${f.id}">
    <button class="face" data-a="groupe" data-id="${f.id}" data-cle="groupe-${f.id}" aria-pressed="${pris}" ${complet ? 'disabled' : ''}>
      <span class="vignette">${icone(i.icone)}</span>
      <strong>${esc(f.nom)}</strong>
      <span>${t(l, 'groupe.classeNiveau', { classe: i.nom, niveau: f.niveau })}</span>
      <span class="chiffres">${t(l, 'groupe.chiffres', { pv: f.pv, pvMax: f.pvMax, ca: f.ca })}${lanceur(f.classe) ? `, ${nb(l, total, 'groupe.sorts')}` : ''}</span>
      <span class="choix">${t(l, f.pv === 0 ? 'groupe.horsCombat' : pris ? 'groupe.dedans' : complet ? 'groupe.complet' : 'groupe.camp')}</span>
    </button>
    <button class="lien" data-a="fiche" data-id="${f.id}" data-cle="fiche-${f.id}">${t(l, 'groupe.modifier')}</button>
  </li>`
}

function apercuMonstres(liste: string[], retirable: boolean, l: Langue) {
  const compte = new Map<string, number>()
  for (const m of liste) compte.set(m, (compte.get(m) ?? 0) + 1)
  return [...compte].map(([id, n]) => `<li data-bulle="troupe|${id}">${icone(PROFILS[id].icone)}<span>${n} × ${PROFILS[id].nom}</span>${retirable ? `<button class="lien" data-a="moins" data-id="${id}" data-cle="oter-${id}" aria-label="${esc(t(l, 'rencontre.retirerNom', { nom: PROFILS[id].nom }))}">${t(l, 'rencontre.retirer')}</button>` : ''}</li>`).join('')
}

/** Choix « Français / English » : le même que dans le SRD, il vaut pour tout le jeu. */
const choixLangue = (l: Langue) => `<div class="langues" role="group" aria-label="${t(l, 'langue.groupe')}">${LANGUES.map((x) => `<button type="button" class="secondaire" data-a="langue" data-id="${x}" data-cle="langue-${x}" lang="${x}" aria-pressed="${x === l}">${NOM_LANGUE[x]}</button>`).join('')}</div>`

/** Nom et texte d'une rencontre prête, dans la langue choisie. */
export function rencontreTraduite(id: string, niveaux: number[], l: Langue): { nom: string; texte: string } {
  const palier = palierDe(RENCONTRES.find((x) => x.id === id)!, niveaux)
  return l === 'fr' ? palier : (RENCONTRES_EN[`${id}-${palier.depuis}`] ?? palier)
}

export function vueAccueil(r: Reglages): string {
  const l = r.langue
  const pret = groupePret(r)
  const liste = monstresChoisis(r)
  const reelle = pret.length && liste.length ? difficulte(pret.map((f) => f.niveau), liste) : null
  const choixRencontre = [...RENCONTRES.map((x) => ({ id: x.id, ...rencontreTraduite(x.id, niveauxDuGroupe(r), l) })), { id: 'libre', nom: t(l, 'rencontre.libre.nom'), texte: t(l, 'rencontre.libre.texte') }]
  return `<main class="accueil" lang="${l}">
  <header class="titre">
    ${choixLangue(l)}
    <h1>${t(l, 'accueil.titre')}</h1>
    <p>${t(l, 'accueil.consigne')}</p>
    <div class="lectures"><button class="secondaire" data-a="regles" data-cle="regles">${t(l, 'accueil.regles')}</button><button class="secondaire" data-a="srd" data-cle="srd">${t(l, 'accueil.srd')}</button></div>
  </header>
  <section aria-labelledby="t-groupe">
    <div class="entete"><h2 id="t-groupe">${t(l, 'groupe.titre')}</h2>${r.fiches.some(fatigue) ? `<button class="secondaire" data-a="repos" data-cle="repos">${t(l, 'groupe.repos')}</button>` : ''}</div>
    <div class="ajouts"><button class="principal" data-a="importer" data-cle="importer">${t(l, 'groupe.importer')}</button><button class="secondaire" data-a="creer" data-cle="creer">${t(l, 'groupe.creer')}</button>
      <p>${t(l, 'groupe.aide')}</p></div>
    <ul class="tarots">${r.fiches.map((f) => heros(r, f)).join('')}</ul>
  </section>
  <section class="ennemis" aria-labelledby="t-rencontre">
    <h2 id="t-rencontre">${t(l, 'rencontre.titre')}</h2>
    <div class="rencontres" role="group" aria-label="${t(l, 'rencontre.groupe')}">
      ${choixRencontre.map((x) => `<button data-a="rencontre" data-id="${x.id}" data-cle="r-${x.id}" data-bulle="rencontre|${x.id}" aria-pressed="${r.rencontre === x.id}"><strong>${x.nom}</strong><span>${x.texte}</span></button>`).join('')}
    </div>
    ${r.rencontre === 'libre'
      ? rencontreLibre(r)
      : `<div class="segments" role="group" aria-label="${t(l, 'difficulte.groupe')}">${(['faible', 'modérée', 'élevée', 'extrême'] as const).map((d) => `<button data-a="difficulte" data-id="${d}" data-cle="d-${d}" data-bulle="difficulte|${d}" aria-pressed="${r.difficulte === d}">${t(l, `difficulte.${d}`)}</button>`).join('')}</div>`}
    <div class="depart">
      <div><ul class="troupe">${apercuMonstres(liste, r.rencontre === 'libre', l)}</ul>
      ${reelle ? `<p>${t(l, 'rencontre.reelle', { difficulte: t(l, `difficulte.${reelle}`), reserve: r.rencontre !== 'libre' && reelle !== r.difficulte ? t(l, 'rencontre.reserve') : '' })}</p>` : ''}
      <p class="terrain-accueil" data-bulle="terrain|accueil">${esc(textTerrain(r))}</p></div>
      <button class="principal" data-a="lancer" data-cle="lancer" ${pret.length && liste.length ? '' : 'disabled'}>${t(l, 'rencontre.lancer')}</button>
    </div>
    ${pret.length ? '' : `<p class="alerte">${t(l, 'groupe.alerte')}</p>`}
  </section>
  <footer><p>${t(l, 'mentions.texte', { attribution: l === 'en' ? `<span lang="en">${ATTRIBUTION_EN}</span>` : ATTRIBUTION })}</p></footer>
  </main>`
}


export interface OptionsFiche {
  /** Fiche pas encore enregistrée. */
  nouvelle?: boolean
  supprimable?: boolean
  lecture?: Lecture
}

const liste = (titre: string, l: string[]) => (l.length ? `<h3>${titre}</h3><ul class="puces">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')

/** Choix des sorts qui entrent dans le paquet, un pli par niveau. */
function vueSorts(f: Fiche): string {
  const pris = new Set(f.sorts ?? sortsConseilles(f.classe, f.niveau))
  const liste = sortsDeClasse(f.classe, f.niveau)
  // Un sort venu d'une feuille peut ne pas être dans la liste de la classe.
  const tous = [...liste, ...[...pris].filter((id) => !liste.some((c) => c.id === id)).map((id) => CARTES[id])]
  const niveaux = [...new Set(tous.map((c) => c.emplacement))].sort((a, b) => a - b)
  const max = sortsMax(f.classe, f.niveau)
  return `<h3>Sorts du paquet</h3><p>Chaque sort coché devient une carte. <span id="compte-sorts" data-max="${max}">${pris.size} sur ${max} au plus</span>. Un paquet court revient plus vite en main.</p>
    ${niveaux.map((n) => {
      const sorts = tous.filter((c) => c.emplacement === n)
      return `<details class="sorts"><summary>${n ? `Niveau ${n}` : 'Sorts mineurs'} <small>${sorts.filter((c) => pris.has(c.id)).length} sur ${sorts.length}</small></summary>${sorts.map((c) => `<label class="sort"><input type="checkbox" name="sort" value="${c.id}" ${pris.has(c.id) ? 'checked' : pris.size >= max ? 'disabled' : ''}><span><strong>${c.nom}</strong><small>${c.texte}${c.concentration ? ' Concentration.' : ''}</small></span></label>`).join('')}</details>`
    }).join('')}`
}

/** Arme, armure et objets. Un bonus de CA ou de caractéristique modifie la fiche quand l'objet y entre. */
function vueEquipement(f: Fiche): string {
  const choix = (id: string, nom: string, v: string | undefined, options: [string, string][], vide: string, bloque: (k: string) => boolean = () => false) => `<label for="f-${id}">${nom}<select id="f-${id}" name="${id}"><option value="">${vide}</option>${options.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''} ${bloque(k) ? 'disabled' : ''}>${t}</option>`).join('')}</select></label>`
  const noms = (t: Record<string, { nom: string }>, filtre: (id: string) => boolean = () => true) => Object.entries(t).filter(([id]) => filtre(id)).map(([id, x]): [string, string] => [id, x.nom])
  const nombre = new Map<string, number>()
  for (const id of f.objets ?? []) nombre.set(id, (nombre.get(id) ?? 0) + 1)
  const lies = harmonies(f)
  const complet = lies >= HARMONIES_MAX
  // Un parchemin ne se lit que si le sort est dans la liste de la classe.
  const prises = new Set([...nombre.keys()].map(placeDe).filter(Boolean))
  const possibles = (g: Genre) => Object.entries(OBJETS).filter(([id, o]) => o.genre === g && parcheminLisible(f.classe, id) && !prises.has(placeDe(id)) && (o.consommable || !nombre.has(id))).sort(([, a], [, b]) => a.nom.localeCompare(b.nom, 'fr', { numeric: true }))
  return `<h3>Équipement</h3><div class="champs">
      ${choix('arme', 'Arme', f.arme, noms(ARMES), INFOS[f.classe].armes ? 'Celle de la classe' : 'Aucune')}
      ${choix('lame', 'Magie de l’arme', f.lame, noms(LAMES, (id) => lamePossible(id, f.arme)), 'Aucune', (id) => complet && !!LAMES[id].harmonie && !(f.lame && LAMES[f.lame].harmonie))}
      ${choix('armure', 'Armure', f.armure, noms(ARMURES), 'Non précisée')}
      <label for="f-bouclier">Bouclier<select id="f-bouclier" name="bouclier"><option value="">Non</option><option value="oui" ${f.bouclier ? 'selected' : ''}>Oui</option></select></label>
    </div>
    ${f.arme ? `<p>${decrireBase(f)}${f.lame ? ` ${decrireLame(f.lame, CARTES)}` : ''}</p>` : f.lame ? `<p>${decrireLame(f.lame, CARTES)}</p>` : ''}
    ${f.bouclier && DEUX_MAINS.includes(f.arme ?? '') && !f.objets?.includes('animated-shield') ? `<p>${ARMES[f.arme!].nom} se tient à deux mains : dans les règles, pas de bouclier avec.</p>` : ''}
    ${f.arme ? '' : '<p>Certaines armes magiques n’apparaissent qu’une fois l’arme choisie.</p>'}
    ${f.armure ? `<p>${ARMURES[f.armure].nom}${f.bouclier ? ' et bouclier' : ''} : CA ${caArmure(f.armure, f.mods.dex, !!f.bouclier)}, avant les objets magiques et les dons.</p>` : ''}
    <label for="f-ajout" class="seul">Ajouter un objet<select id="f-ajout" name="ajout"><option value="">Choisir…</option>${(Object.keys(GENRES) as Genre[]).map((g) => `<optgroup label="${GENRES[g]}">${possibles(g).map(([id, o]) => `<option value="${id}" ${complet && o.harmonie ? 'disabled' : ''}>${o.nom}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <p>Harmonisation : ${lies} objet${lies > 1 ? 's' : ''} sur ${HARMONIES_MAX}.${complet ? ' Retirez-en un pour en harmoniser un autre.' : ''}</p>
    ${nombre.size ? `<ul class="objets">${[...nombre].map(([id, n]) => `<li><span><strong>${OBJETS[id].nom}${n > 1 ? ` × ${n}` : ''}</strong><small>${decrireObjet(id)}${parcheminLisible(f.classe, id) ? '' : ' Sort hors de la liste de la classe : pas de carte.'}${OBJETS[id].consommable ? ' Quitte la fiche une fois utilisé.' : ''}${OBJETS[id].harmonie ? ' Harmonisé.' : ''}</small></span><button type="button" class="secondaire" data-a="retirer-objet" data-id="${id}" aria-label="Retirer : ${OBJETS[id].nom}">Retirer</button>${`<input type="hidden" name="objet" value="${id}">`.repeat(n)}</li>`).join('')}</ul>` : ''}`
}

/** Espèce, historique et dons. Celui de l'historique est coché d'office. */
function vueOrigine(f: Fiche): string {
  const choix = (id: string, nom: string, v: string | undefined, table: Record<string, { nom: string }>) => `<label for="f-${id}">${nom}<select id="f-${id}" name="${id}"><option value="">Non précisé</option>${Object.entries(table).map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${x.nom}</option>`).join('')}</select></label>`
  const pris = donsDe(f)
  const donne = f.historique && HISTORIQUES[f.historique].don
  const dons = Object.entries(DONS).filter(([, x]) => f.niveau >= NIVEAU_EPIQUE || !x.epique)
  return `<h3>Origine</h3><div class="champs">${choix('espece', 'Espèce', f.espece, ESPECES)}${choix('historique', 'Historique', f.historique, HISTORIQUES)}</div>
    ${f.espece ? `<p>${ESPECES[f.espece].texte}</p>` : ''}
    <details class="sorts"><summary>Dons <small>${pris.length} sur ${dons.length}</small></summary>${dons.map(([k, x]) => `<label class="sort"><input type="checkbox" name="don" value="${k}" ${pris.includes(k) ? 'checked' : ''} ${k === donne ? 'disabled' : ''}><span><strong>${x.nom}</strong><small>${x.texte}${k === donne ? ' Donné par l’historique.' : ''}</small></span></label>`).join('')}</details>`
}

function vueControles(l: Controle[]): string {
  if (!l.length) return ''
  const ligne = ({ nom, connus, absents }: Controle) => {
    const total = connus.length + absents.length
    const lus = total > 6 ? `${connus.length} sur ${total}` : connus.join(', ')
    return `<li>${nom} : ${esc(lus)}${absents.length ? `${lus ? '. ' : ''}<span class="absent">Pas dans le SRD : ${esc(absents.join(', '))}</span>` : ''}</li>`
  }
  const absents = l.some((c) => c.absents.length)
  return `<h3>Comparé au SRD 5.2.1</h3><ul class="puces">${l.map(ligne).join('')}</ul>${absents ? '<p>Ce qui n’y est pas vient d’un autre livre, d’une création maison, ou porte un autre nom. Le personnage peut jouer quand même.</p>' : ''}`
}

export function vueFiche(f: Fiche, o: OptionsFiche = {}): string {
  const i = INFOS[f.classe]
  const absents = new Set(o.lecture?.manquants)
  const absent = (id: string) => (absents.has(id) ? '<small class="absent">Non trouvé, à vérifier</small>' : '')
  const champ = (id: string, nom: string, v: number, min: number, max: number) => `<label for="f-${id}">${nom}<input id="f-${id}" name="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${v}">${absent(id)}</label>`
  const choix = (id: string, nom: string, v: string, options: [string, string][]) => `<label for="f-${id}">${nom}<select id="f-${id}" name="${id}">${options.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>${absent(id)}</label>`
  const max = emplacementsMax(f.classe, f.niveau)
  const paquet = paquetDe(f)
  return `<form id="form-fiche" novalidate data-id="${f.id}">
    <h2 id="titre-dialogue">${o.lecture ? 'Vérifier la feuille importée' : o.nouvelle ? 'Nouveau personnage' : `Fiche : ${esc(f.nom)}`}</h2>
    ${o.lecture ? `<p>Voici ce qui a été lu dans « ${esc(o.lecture.fichier)} ». Corrigez ce qu’il faut, puis ajoutez le personnage.</p>${liste('À vérifier', o.lecture.douteux)}${liste('Adapté au jeu', o.lecture.adaptations)}` : '<p>Recopiez les valeurs de votre feuille de personnage.</p>'}
    <h3>Personnage</h3>
    <div class="champs">
      <label for="f-nom" class="large">Nom<input id="f-nom" name="nom" maxlength="20" value="${esc(f.nom)}" autocomplete="off">${absent('nom')}</label>
      ${choix('classe', 'Classe', f.classe, CLASSES.map((c) => [c, INFOS[c].nom]))}
      ${champ('niveau', 'Niveau', f.niveau, 1, NIVEAU_MAX)}
      ${champ('pvMax', 'PV maximum', f.pvMax, 1, BORNES.pv)}
      ${champ('pv', 'PV actuels', f.pv, 0, BORNES.pv)}
      ${champ('ca', 'Classe d’armure', f.ca, BORNES.caMin, BORNES.caMax)}
      ${choix('attaque', i.magie ? 'Attaque avec' : 'Attaque et sorts avec', f.attaque, CARACS.map((c) => [c, NOMS[c]]))}
    </div>
    ${vueOrigine(f)}
    ${vueEquipement(f)}
    ${lanceur(f.classe) ? `<h3>Emplacements de sorts restants</h3>
    <div class="champs">${max.map((m, k) => (m ? champ(`e${k + 1}`, `Niveau ${k + 1} (sur ${m})`, f.emplacements[k], 0, m) : '')).join('')}</div>` : ''}
    ${lanceur(f.classe) ? vueSorts(f) : ''}
    <h3>Modificateurs</h3>
    <div class="champs">${CARACS.map((c) => champ(c, NOMS[c], f.mods[c], BORNES.modMin, BORNES.modMax)).join('')}</div>
    <p>Attaque ${signe(f.mods[f.attaque] + maitrise(f.niveau))} (${NOMS[f.attaque]} et maîtrise ${signe(maitrise(f.niveau))})${i.magie ? `, ${lanceur(f.classe) ? 'sorts' : 'DD'} avec ${NOMS[i.magie]}` : ''}.${f.niveau >= 3 ? ` Sous-classe : ${i.sousClasse.nom}.` : ''} Paquet de ${paquet.reduce((s, c) => s + c.copies, 0)} cartes pour ${i.nom.toLowerCase()} de niveau ${f.niveau}.</p>
    ${o.lecture ? vueControles(o.lecture.controles) + liste('Laissé de côté', o.lecture.ignores) : ''}
    <div class="actions">${o.supprimable ? `<button type="button" class="secondaire" data-a="supprimer" data-id="${f.id}">Supprimer</button>` : ''}<button type="button" class="secondaire" data-a="fermer">Annuler</button><button class="principal">${o.nouvelle ? 'Ajouter le personnage' : 'Enregistrer'}</button></div>
  </form>`
}

export const vueErreurImport = (fichier: string, raison: string) => `<h2 id="titre-dialogue">Feuille illisible</h2><p>« ${esc(fichier)} » : ${esc(raison)}</p>
  <div class="actions"><button class="secondaire" data-a="fermer">Fermer</button><button class="principal" data-a="creer">Saisir le personnage à la main</button></div>`

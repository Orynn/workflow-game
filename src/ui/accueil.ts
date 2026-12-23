import { BORNES, CARACS, CLASSES, emplacementsMax, GROUPE_MAX, INFOS, maitrise, NIVEAU_MAX, NOMS } from '../moteur/fiches'
import { composer, difficulte, MONSTRES, MONSTRES_MAX, NOMS_TYPES, palierDe, PROFILS, RENCONTRES } from '../moteur/monstres'
import { decrireTerrain, type Terrain } from '../moteur/terrain'
import { DONS, donsDe, ESPECES, HISTORIQUES, NIVEAU_EPIQUE } from '../moteur/origines'
import { CARTES, paquetDe, parcheminLisible, sortsConseilles, sortsDeClasse } from '../moteur/cartes'
import { lanceur, sortsMax } from '../moteur/classes'
import { ARMES, ARMURES, caArmure, DEUX_MAINS, decrireBase, lamePossible, LAMES } from '../moteur/armes'
import { decrireLame, decrireObjet, GENRES, harmonies, HARMONIES_MAX, OBJETS, placeDe, type Genre } from '../moteur/objets'
import type { Fiche, ProfilMonstre } from '../moteur/types'
import { ATTRIBUTION, esc, icone, signe } from './html'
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

const textTerrain = (r: Reglages) => {
  const t = terrainChoisi(r)
  return t ? decrireTerrain(t) || 'Terrain : tout le monde est à découvert.' : 'Terrain : un couvert et une zone dangereuse (qui change de rang à chaque manche) peuvent être tirés au sort au début du combat.'
}

const parForce = [...MONSTRES].sort((a, b) => a.xp - b.xp || a.nom.localeCompare(b.nom, 'fr'))

/** Recherche en cours dans la rencontre libre. Elle ne survit pas à la page. */
export const filtre = { texte: '', type: '', force: '', tout: false }
const MONTRES = 24
const TRANCHES: [string, number, number][] = [['0 à 1/2', 0, 100], ['1 à 4', 200, 1100], ['5 à 10', 1800, 5900], ['11 à 16', 7200, 15000], ['17 et plus', 18000, Infinity]]
const uni = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, '\'')

/** Monstres qui correspondent à la recherche, du plus faible au plus fort. Le nom anglais du SRD marche aussi. */
export function trouver({ texte, type, force }: Omit<typeof filtre, 'tout'>) {
  const mots = uni(texte).split(/\s+/).filter(Boolean)
  const tranche = TRANCHES.find((t) => t[0] === force)
  return parForce.filter((m) => (!type || m.type === type) && (!tranche || (m.xp >= tranche[1] && m.xp <= tranche[2])) && mots.every((x) => uni(`${m.nom} ${m.srd}`).includes(x)))
}

const compteur = (r: Reglages, m: ProfilMonstre) => {
  const n = r.libre.filter((x) => x === m.id).length
  return `<li data-bulle="profil|${m.id}">${icone(m.icone)}<span><strong>${m.nom}</strong><small>Puissance ${m.fp}, ${m.pv} PV, CA ${m.ca}</small></span>
    <button data-a="moins" data-id="${m.id}" data-cle="moins-${m.id}" aria-label="Retirer : ${m.nom}" ${n ? '' : 'disabled'}>−</button><output>${n}</output><button data-a="plus" data-id="${m.id}" data-cle="plus-${m.id}" aria-label="Ajouter : ${m.nom}" ${r.libre.length < MONSTRES_MAX ? '' : 'disabled'}>+</button></li>`
}

/** Résultats de la recherche : les premiers, puis tous à la demande. */
export function vueTrouves(r: Reglages): string {
  const l = trouver(filtre)
  const montres = filtre.tout ? l : l.slice(0, MONTRES)
  return `<p class="compte" role="status">${l.length ? `${l.length} monstre${l.length > 1 ? 's' : ''}` : 'Aucun monstre ne correspond.'}</p>
    <ul class="compteurs">${montres.map((m) => compteur(r, m)).join('')}</ul>
    ${montres.length < l.length ? `<button class="secondaire" data-a="tous-monstres" data-cle="tous-monstres">Montrer les ${l.length - montres.length} autres</button>` : ''}`
}

const choixFiltre = (nom: 'type' | 'force', titre: string, l: [string, string][]) => `<label>${titre}<select data-filtre="${nom}" data-cle="filtre-${nom}"><option value="">Toutes</option>${l.map(([v, t]) => `<option value="${esc(v)}" ${filtre[nom] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`

const rencontreLibre = (r: Reglages) => `<div class="filtres"><label>Nom du monstre<input type="search" data-filtre="texte" data-cle="filtre-texte" value="${esc(filtre.texte)}" placeholder="dragon, araignée…" autocomplete="off"></label>
      ${choixFiltre('type', 'Famille', Object.entries(NOMS_TYPES).sort((a, b) => a[1].localeCompare(b[1], 'fr')))}${choixFiltre('force', 'Puissance', TRANCHES.map(([t]) => [t, t]))}</div>
    <div id="trouves">${vueTrouves(r)}</div>`

const fatigue = (f: Fiche) => {
  const max = emplacementsMax(f.classe, f.niveau)
  return f.pv < f.pvMax || f.emplacements.some((n, i) => n < max[i])
}

function heros(r: Reglages, f: Fiche) {
  const i = INFOS[f.classe]
  const pris = r.groupe.includes(f.id)
  const complet = !pris && r.groupe.length >= GROUPE_MAX
  const total = f.emplacements.reduce((s, n) => s + n, 0)
  return `<li class="tarot ${f.classe}" data-pris="${pris}" data-bulle="fiche|${f.id}">
    <button class="face" data-a="groupe" data-id="${f.id}" data-cle="groupe-${f.id}" aria-pressed="${pris}" ${complet ? 'disabled' : ''}>
      <span class="vignette">${icone(i.icone)}</span>
      <strong>${esc(f.nom)}</strong>
      <span>${i.nom} de niveau ${f.niveau}</span>
      <span class="chiffres">${f.pv}/${f.pvMax} PV, CA ${f.ca}${lanceur(f.classe) ? `, ${total} sort${total > 1 ? 's' : ''}` : ''}</span>
      <span class="choix">${f.pv === 0 ? 'Hors de combat' : pris ? 'Dans le groupe' : complet ? 'Groupe complet' : 'Reste au camp'}</span>
    </button>
    <button class="lien" data-a="fiche" data-id="${f.id}" data-cle="fiche-${f.id}">Modifier la fiche</button>
  </li>`
}

function apercuMonstres(liste: string[], retirable: boolean) {
  const compte = new Map<string, number>()
  for (const m of liste) compte.set(m, (compte.get(m) ?? 0) + 1)
  return [...compte].map(([id, n]) => `<li data-bulle="troupe|${id}">${icone(PROFILS[id].icone)}<span>${n} × ${PROFILS[id].nom}</span>${retirable ? `<button class="lien" data-a="moins" data-id="${id}" data-cle="oter-${id}" aria-label="Retirer : ${PROFILS[id].nom}">Retirer</button>` : ''}</li>`).join('')
}

export function vueAccueil(r: Reglages): string {
  const pret = groupePret(r)
  const liste = monstresChoisis(r)
  const reelle = pret.length && liste.length ? difficulte(pret.map((f) => f.niveau), liste) : null
  return `<main class="accueil">
  <header class="titre">
    <h1>Lames et destin</h1>
    <p>Vos fiches de personnage, des cartes à la place des dés. Composez le groupe, choisissez l’ennemi, battez-vous.</p>
    <div class="lectures"><button class="secondaire" data-a="regles" data-cle="regles">Lire les règles</button><button class="secondaire" data-a="srd" data-cle="srd">Consulter le SRD</button></div>
  </header>
  <section aria-labelledby="t-groupe">
    <div class="entete"><h2 id="t-groupe">Le groupe</h2>${r.fiches.some(fatigue) ? '<button class="secondaire" data-a="repos" data-cle="repos">Repos long : tout récupérer</button>' : ''}</div>
    <div class="ajouts"><button class="principal" data-a="importer" data-cle="importer">Importer une feuille PDF</button><button class="secondaire" data-a="creer" data-cle="creer">Créer un personnage</button>
      <p>Export PDF de D&amp;D Beyond ou feuille 5.5 remplissable. Le fichier reste sur votre appareil. Quatre héros au plus dans le groupe.</p></div>
    <ul class="tarots">${r.fiches.map((f) => heros(r, f)).join('')}</ul>
  </section>
  <section class="ennemis" aria-labelledby="t-rencontre">
    <h2 id="t-rencontre">La rencontre</h2>
    <div class="rencontres" role="group" aria-label="Rencontre">
      ${[...RENCONTRES.map((x) => ({ id: x.id, ...palierDe(x, niveauxDuGroupe(r)) })), { id: 'libre', nom: 'Rencontre libre', texte: 'Choisissez vous-même les monstres.' }].map((x) => `<button data-a="rencontre" data-id="${x.id}" data-cle="r-${x.id}" data-bulle="rencontre|${x.id}" aria-pressed="${r.rencontre === x.id}"><strong>${x.nom}</strong><span>${x.texte}</span></button>`).join('')}
    </div>
    ${r.rencontre === 'libre'
      ? rencontreLibre(r)
      : `<div class="segments" role="group" aria-label="Difficulté">${(['faible', 'modérée', 'élevée', 'extrême'] as const).map((d) => `<button data-a="difficulte" data-id="${d}" data-cle="d-${d}" data-bulle="difficulte|${d}" aria-pressed="${r.difficulte === d}">${d}</button>`).join('')}</div>`}
    <div class="depart">
      <div><ul class="troupe">${apercuMonstres(liste, r.rencontre === 'libre')}</ul>
      ${reelle ? `<p>Difficulté pour ce groupe : <strong>${reelle}</strong>${r.rencontre !== 'libre' && reelle !== r.difficulte ? ' (la rencontre a un minimum et un maximum de monstres)' : ''}.</p>` : ''}
      <p class="terrain-accueil" data-bulle="terrain|accueil">${esc(textTerrain(r))}</p></div>
      <button class="principal" data-a="lancer" data-cle="lancer" ${pret.length && liste.length ? '' : 'disabled'}>Lancer le combat</button>
    </div>
    ${pret.length ? '' : '<p class="alerte">Il faut au moins un héros en état de combattre dans le groupe.</p>'}
  </section>
  ${mentions}
  </main>`
}

const mentions = `<footer><p>Jeu de fans, compatible 5E. ${ATTRIBUTION} Règles adaptées en jeu de cartes. Icônes : <a href="https://game-icons.net">game-icons.net</a>, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</p></footer>`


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

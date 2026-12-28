// Formulaire de la fiche de personnage, dans la langue choisie.
// En anglais, les noms viennent du SRD ; les descriptions de règles (sorts, objets, armes, espèces, dons) sont recomposées ou lues dans les tables anglaises.
import { BORNES, CARACS, CLASSES, emplacementsMax, INFOS, maitrise, NIVEAU_MAX } from '../moteur/fiches'
import { DONS, donsDe, ESPECES, HISTORIQUES, NIVEAU_EPIQUE } from '../moteur/origines'
import { CARTES, cartesPrenables, cartesRetirables, PAQUET_PLANCHER, paquetDe, parcheminLisible, PERSO_MAX, sortsConseilles, sortsDeClasse, tailleDuPaquet } from '../moteur/cartes'
import { lanceur, sortsMax } from '../moteur/classes'
import { ARMES, ARMURES, caArmure, DEUX_MAINS, lamePossible, LAMES } from '../moteur/armes'
import { GENRES, harmonies, HARMONIES_MAX, OBJETS, placeDe, type Genre } from '../moteur/objets'
import type { Carte, Fiche, Message } from '../moteur/types'
import type { Controle, Lecture } from '../import/feuille'
import { balisesFr, esc, signe } from './html'
import { nb, t, type Cle, type Langue } from './textes'
import { nomCarac, nomCarteMarque, nomClasse, nomEspece, nomSousClasse, nomSrd } from './noms'
import { descriptionBase, descriptionLame, descriptionObjet, texteCarteMarque, texteDon, texteEspece } from './textes-cartes'
import { intituleControle, texteImport } from './textes-import'
import { zoneImage } from './zone-image'
import { vueCartesFiche } from './cartes-maison'

export interface OptionsFiche {
  /** Fiche pas encore enregistrée. */
  nouvelle?: boolean
  supprimable?: boolean
  lecture?: Lecture
}

const liste = (titre: string, l: string[]) => (l.length ? `<h3>${titre}</h3><ul class="puces">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')

/** Remarques de la lecture d'une feuille, dans la langue : celles du compte rendu, traduites d'après leur message. */
const remarques = (titre: string, lecture: Lecture, genre: 'adaptations' | 'douteux' | 'ignores', l: Langue) => liste(titre, lecture.messages ? lecture.messages[genre].map((m) => texteImport(m, l)) : lecture[genre])

/** Choix des sorts qui entrent dans le paquet, un pli par niveau. */
function vueSorts(f: Fiche, l: Langue): string {
  const pris = new Set(f.sorts ?? sortsConseilles(f.classe, f.niveau))
  const sortsClasse = sortsDeClasse(f.classe, f.niveau)
  // Un sort venu d'une feuille peut ne pas être dans la liste de la classe.
  const tous = [...sortsClasse, ...[...pris].filter((id) => !sortsClasse.some((c) => c.id === id)).map((id) => CARTES[id])]
  const niveaux = [...new Set(tous.map((c) => c.emplacement))].sort((a, b) => a - b)
  const max = sortsMax(f.classe, f.niveau)
  return `<h3>${t(l, 'fiche.sorts.titre')}</h3><p>${t(l, 'fiche.sorts.aide')} <span id="compte-sorts" data-max="${max}">${t(l, 'fiche.sorts.compte', { n: pris.size, max })}</span>. ${t(l, 'fiche.sorts.court')}</p>
    ${niveaux.map((n) => {
      const sorts = tous.filter((c) => c.emplacement === n)
      return `<details class="sorts"><summary>${n ? t(l, 'fiche.sorts.niveau', { n }) : t(l, 'fiche.sorts.mineurs')} <small>${t(l, 'fiche.sorts.nombre', { n: sorts.filter((c) => pris.has(c.id)).length, total: sorts.length })}</small></summary>${sorts.map((c) => `<label class="sort"><input type="checkbox" name="sort" value="${c.id}" ${pris.has(c.id) ? 'checked' : pris.size >= max ? 'disabled' : ''}><span><strong>${balisesFr(esc(nomCarteMarque(c, l)), l)}</strong><small>${balisesFr(esc(texteCarteMarque(c, l)), l)}${c.concentration ? t(l, 'fiche.sorts.concentration') : ''}</small></span></label>`).join('')}</details>`
    }).join('')}`
}

/**
 * Ce que la limite interdit dans le paquet du héros. `base` : cartes du paquet sans aucun choix ; `copies` : copies des cartes de classe ;
 * `retirees` et `prises` : ce qui est choisi. Les cases grisées sont celles qui ferait dépasser une limite, et `raisons` dit pourquoi.
 */
export function etatPaquet(base: number, copies: Record<string, number>, retirees: string[], prises: string[]) {
  const taille = base - retirees.reduce((s, id) => s + (copies[id] ?? 0), 0) + prises.length
  const maxAtteint = retirees.length >= PERSO_MAX
  const echangeAtteint = prises.length >= retirees.length
  /** Retirer cette carte (encore gardée) : trop de cartes de côté, ou un paquet sous le plancher. */
  const retraitBloque = (id: string) => maxAtteint || taille - (copies[id] ?? 0) < PAQUET_PLANCHER
  /** Décocher une carte prise : le paquet descendrait sous le plancher. */
  const priseBloquee = (cochee: boolean) => (cochee ? taille - 1 < PAQUET_PLANCHER : echangeAtteint)
  const raisons: Cle[] = []
  if (maxAtteint) raisons.push('fiche.paquet.max')
  if ((prises.length > 0 && priseBloquee(true)) || Object.keys(copies).some((id) => !retirees.includes(id) && taille - copies[id] < PAQUET_PLANCHER)) raisons.push('fiche.paquet.plancher')
  if (echangeAtteint) raisons.push('fiche.paquet.echange')
  return { taille, retraitBloque, priseBloquee, raisons }
}

/** Phrase du compteur : l'état du paquet, puis les raisons des cases grisées. */
const phrasePaquet = (l: Langue, e: ReturnType<typeof etatPaquet>, retirees: number, prises: number) =>
  [t(l, 'fiche.paquet.compte', { retirees, max: PERSO_MAX, prises, taille: e.taille }), ...e.raisons.map((k) => t(l, k, { min: PAQUET_PLANCHER }))].join(' ')

/** Remet à jour les cases et le compteur du paquet après un clic. Redonner une carte mise de côté libère une prise si elle en avait pris trop. */
export function majPaquet(racine: ParentNode, l: Langue, clic?: HTMLInputElement): void {
  const zone = racine.querySelector<HTMLElement>('#paquet-perso')
  if (!zone) return
  const retiree = [...zone.querySelectorAll<HTMLInputElement>('input[name=retiree]')]
  const prise = [...zone.querySelectorAll<HTMLInputElement>('input[name=prise]')]
  const copies = Object.fromEntries(retiree.map((c) => [c.value, Number(c.dataset.copies)]))
  const lesRetirees = () => retiree.filter((c) => !c.checked).map((c) => c.value)
  const cochees = () => prise.filter((c) => c.checked)
  // Une carte reprise : s'il y a plus de prises que de cartes de côté, la dernière prise est rendue.
  if (clic?.name === 'retiree' && clic.checked) for (const c of cochees().slice(lesRetirees().length)) c.checked = false
  const e = etatPaquet(Number(zone.dataset.base), copies, lesRetirees(), cochees().map((c) => c.value))
  for (const c of retiree) c.disabled = c.checked && e.retraitBloque(c.value)
  for (const c of prise) c.disabled = e.priseBloquee(c.checked)
  zone.querySelector('#compte-paquet')!.textContent = phrasePaquet(l, e, lesRetirees().length, cochees().length)
  const nombres = zone.querySelectorAll('summary small')
  for (const [k, cases] of [retiree, prise].entries()) nombres[k].textContent = t(l, 'fiche.paquet.nombre', { n: cases.filter((c) => c.checked).length, total: cases.length })
}

/** Paquet du héros : cartes de classe à mettre de côté (cases cochées = gardées) et cartes de la classe, à venir, à prendre à leur place. */
function vuePaquet(f: Fiche, l: Langue): string {
  const retirables = cartesRetirables(f)
  const prenables = cartesPrenables(f)
  const retirees = new Set(f.cartesRetirees)
  const prises = new Set(f.cartesPrises)
  const copies = Object.fromEntries(retirables.map((c) => [c.id, c.copies]))
  // Comme dans `normaliser`, le plancher ne compte ni les cartes gagnées ni les cartes maison.
  const base = tailleDuPaquet({ ...f, cartesRetirees: [], cartesPrises: [], cartesPlus: [], cartesMaison: [] })
  const e = etatPaquet(base, copies, [...retirees], [...prises])
  const carte = (nom: 'retiree' | 'prise', c: Carte, coche: boolean, grise: boolean) => `<label class="sort"><input type="checkbox" name="${nom}" value="${esc(c.id)}" data-copies="${c.copies}" ${coche ? 'checked' : ''} ${grise ? 'disabled' : ''}><span><strong>${balisesFr(esc(nomCarteMarque(c, l)), l)}</strong><small>${balisesFr(esc(texteCarteMarque(c, l)), l)}${nom === 'retiree' && c.copies > 1 ? t(l, 'fiche.paquet.copies', { n: c.copies }) : ''}${nom === 'prise' ? t(l, 'fiche.paquet.niveau', { n: c.niveau }) : ''}</small></span></label>`
  const pli = (titre: Cle, vide: Cle, cartes: Carte[], nombre: number, ligne: (c: Carte) => string) => `<details class="sorts"><summary>${t(l, titre)} <small>${t(l, 'fiche.paquet.nombre', { n: nombre, total: cartes.length })}</small></summary>${cartes.length ? cartes.map(ligne).join('') : `<p>${t(l, vide)}</p>`}</details>`
  return `<div id="paquet-perso" data-base="${base}"><h3>${t(l, 'fiche.paquet.titre')}</h3><p>${t(l, 'fiche.paquet.aide')}</p><p id="compte-paquet" role="status" aria-live="polite">${phrasePaquet(l, e, retirees.size, prises.size)}</p>
    ${pli('fiche.paquet.classe', 'fiche.paquet.videClasse', retirables, retirables.filter((c) => !retirees.has(c.id)).length, (c) => carte('retiree', c, !retirees.has(c.id), !retirees.has(c.id) && e.retraitBloque(c.id)))}
    ${pli('fiche.paquet.autres', 'fiche.paquet.videAutres', prenables, prenables.filter((c) => prises.has(c.id)).length, (c) => carte('prise', c, prises.has(c.id), e.priseBloquee(prises.has(c.id))))}</div>`
}

/** Arme, armure et objets. Un bonus de CA ou de caractéristique modifie la fiche quand l'objet y entre. */
function vueEquipement(f: Fiche, l: Langue): string {
  const choix = (id: string, nom: string, v: string | undefined, options: [string, string][], vide: string, bloque: (k: string) => boolean = () => false) => `<label for="f-${id}">${nom}<select id="f-${id}" name="${id}"><option value="">${vide}</option>${options.map(([k, texte]) => `<option value="${k}" ${k === v ? 'selected' : ''} ${bloque(k) ? 'disabled' : ''}>${esc(texte)}</option>`).join('')}</select></label>`
  const noms = (table: Record<string, { nom: string; srd: string | string[] }>, filtre: (id: string) => boolean = () => true) => Object.entries(table).filter(([id]) => filtre(id)).map(([id, x]): [string, string] => [id, nomSrd(x, l)])
  const nombre = new Map<string, number>()
  for (const id of f.objets ?? []) nombre.set(id, (nombre.get(id) ?? 0) + 1)
  const lies = harmonies(f)
  const complet = lies >= HARMONIES_MAX
  // Un parchemin ne se lit que si le sort est dans la liste de la classe.
  const prises = new Set([...nombre.keys()].map(placeDe).filter(Boolean))
  const possibles = (g: Genre) => Object.entries(OBJETS).filter(([id, o]) => o.genre === g && parcheminLisible(f.classe, id) && !prises.has(placeDe(id)) && (o.consommable || !nombre.has(id))).sort(([, a], [, b]) => nomSrd(a, l).localeCompare(nomSrd(b, l), l, { numeric: true }))
  const armure = f.armure && nomSrd(ARMURES[f.armure], l)
  const description = (texte: string) => (texte ? `<p>${esc(texte)}</p>` : '')
  return `<h3>${t(l, 'fiche.equipement')}</h3><div class="champs">
      ${choix('arme', t(l, 'fiche.arme'), f.arme, noms(ARMES), INFOS[f.classe].armes ? t(l, 'fiche.arme.classe') : t(l, 'fiche.aucune'))}
      ${choix('lame', t(l, 'fiche.lame'), f.lame, noms(LAMES, (id) => lamePossible(id, f.arme)), t(l, 'fiche.aucune'), (id) => complet && !!LAMES[id].harmonie && !(f.lame && LAMES[f.lame].harmonie))}
      ${choix('armure', t(l, 'fiche.armure'), f.armure, noms(ARMURES), t(l, 'fiche.armure.vide'))}
      <label for="f-bouclier">${t(l, 'fiche.bouclier')}<select id="f-bouclier" name="bouclier"><option value="">${t(l, 'fiche.non')}</option><option value="oui" ${f.bouclier ? 'selected' : ''}>${t(l, 'fiche.oui')}</option></select></label>
    </div>
    ${f.arme ? description(`${descriptionBase(f, l)}${f.lame ? ` ${descriptionLame(f.lame, CARTES, l)}` : ''}`) : f.lame ? description(descriptionLame(f.lame, CARTES, l)) : ''}
    ${f.bouclier && DEUX_MAINS.includes(f.arme ?? '') && !f.objets?.includes('animated-shield') ? `<p>${t(l, 'fiche.deuxMains', { arme: nomSrd(ARMES[f.arme!], l) })}</p>` : ''}
    ${f.arme ? '' : `<p>${t(l, 'fiche.armeMagique')}</p>`}
    ${armure ? `<p>${t(l, f.bouclier ? 'fiche.armureBouclier' : 'fiche.armureCa', { armure, ca: caArmure(f.armure!, f.mods.dex, !!f.bouclier) })}</p>` : ''}
    <label for="f-ajout" class="seul">${t(l, 'fiche.ajoutObjet')}<select id="f-ajout" name="ajout"><option value="">${t(l, 'fiche.choisir')}</option>${(Object.keys(GENRES) as Genre[]).map((g) => `<optgroup label="${esc(t(l, `genre.${g}` as Cle))}">${possibles(g).map(([id, o]) => `<option value="${id}" ${complet && o.harmonie ? 'disabled' : ''}>${esc(nomSrd(o, l))}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <p>${nb(l, lies, 'fiche.harmonisation', { max: HARMONIES_MAX })}${complet ? t(l, 'fiche.harmonisation.plein') : ''}</p>
    ${nombre.size ? `<ul class="objets">${[...nombre].map(([id, n]) => `<li><span><strong>${esc(nomSrd(OBJETS[id], l))}${n > 1 ? ` × ${n}` : ''}</strong><small>${esc(descriptionObjet(id, l))}${parcheminLisible(f.classe, id) ? '' : t(l, 'fiche.horsListe')}${OBJETS[id].consommable ? t(l, 'fiche.consommable') : ''}${OBJETS[id].harmonie ? t(l, 'fiche.harmonise') : ''}</small></span><button type="button" class="secondaire" data-a="retirer-objet" data-id="${id}" aria-label="${esc(t(l, 'retirer.nom', { nom: nomSrd(OBJETS[id], l) }))}">${t(l, 'rencontre.retirer')}</button>${`<input type="hidden" name="objet" value="${id}">`.repeat(n)}</li>`).join('')}</ul>` : ''}`
}

/** Espèce, historique et dons. Celui de l'historique est coché d'office. */
function vueOrigine(f: Fiche, l: Langue): string {
  const choix = (id: string, nom: string, v: string | undefined, table: Record<string, { nom: string; srd: string; lignee?: string }>) => `<label for="f-${id}">${nom}<select id="f-${id}" name="${id}"><option value="">${t(l, 'fiche.nonPrecise')}</option>${Object.entries(table).map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(nomEspece(x, l))}</option>`).join('')}</select></label>`
  const pris = donsDe(f)
  const donne = f.historique && HISTORIQUES[f.historique].don
  const dons = Object.entries(DONS).filter(([, x]) => f.niveau >= NIVEAU_EPIQUE || !x.epique)
  return `<h3>${t(l, 'fiche.origine')}</h3><div class="champs">${choix('espece', t(l, 'fiche.espece'), f.espece, ESPECES)}${choix('historique', t(l, 'fiche.historique'), f.historique, HISTORIQUES)}</div>
    ${f.espece ? `<p>${esc(texteEspece(f.espece, l))}</p>` : ''}
    <details class="sorts"><summary>${t(l, 'fiche.dons')} <small>${t(l, 'fiche.sur', { n: pris.length, total: dons.length })}</small></summary>${dons.map(([k, x]) => `<label class="sort"><input type="checkbox" name="don" value="${k}" ${pris.includes(k) ? 'checked' : ''} ${k === donne ? 'disabled' : ''}><span><strong>${esc(nomSrd(x, l))}</strong><small>${esc(texteDon(k, l))}${k === donne ? t(l, 'fiche.donne') : ''}</small></span></label>`).join('')}</details>`
}

function vueControles(c: Controle[], l: Langue): string {
  if (!c.length) return ''
  const ligne = ({ nom, connus, absents }: Controle) => {
    const total = connus.length + absents.length
    const lus = total > 6 ? t(l, 'fiche.sur', { n: connus.length, total }) : connus.join(', ')
    return `<li>${esc(intituleControle(nom, l))} : ${esc(lus)}${absents.length ? `${lus ? '. ' : ''}<span class="absent">${esc(t(l, 'fiche.absentSrd', { liste: absents.join(', ') }))}</span>` : ''}</li>`
  }
  const absents = c.some((x) => x.absents.length)
  return `<h3>${t(l, 'fiche.controle')}</h3><ul class="puces">${c.map(ligne).join('')}</ul>${absents ? `<p>${t(l, 'fiche.absentNote')}</p>` : ''}`
}

export function vueFiche(f: Fiche, o: OptionsFiche = {}, l: Langue = 'fr'): string {
  const i = INFOS[f.classe]
  // Un nouveau personnage n'a pas encore de nom : l'exemple de la classe se lit en gris, et sert si le champ reste vide.
  const sansNom = !!o.nouvelle && !o.lecture && Object.values(INFOS).some((x) => x.exemple === f.nom)
  const absents = new Set(o.lecture?.manquants)
  const absent = (id: string) => (absents.has(id) ? `<small class="absent">${t(l, 'fiche.absent')}</small>` : '')
  const champ = (id: string, nom: string, v: number, min: number, max: number) => `<label for="f-${id}">${nom}<input id="f-${id}" name="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${v}">${absent(id)}</label>`
  const choix = (id: string, nom: string, v: string, options: [string, string][]) => `<label for="f-${id}">${nom}<select id="f-${id}" name="${id}">${options.map(([k, texte]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${texte}</option>`).join('')}</select>${absent(id)}</label>`
  const max = emplacementsMax(f.classe, f.niveau)
  const paquet = paquetDe(f)
  const carac = (c: Parameters<typeof nomCarac>[0]) => nomCarac(c, l)
  return `<form id="form-fiche" novalidate data-id="${f.id}" lang="${l}">
    <h2 id="titre-dialogue">${o.lecture ? t(l, 'fiche.verifier') : o.nouvelle ? t(l, 'fiche.nouveau') : t(l, 'fiche.titre', { nom: esc(f.nom) })}</h2>
    ${o.lecture ? `<p>${t(l, 'fiche.lu', { fichier: esc(o.lecture.fichier) })}</p>${remarques(t(l, 'fiche.averifier'), o.lecture, 'douteux', l)}${remarques(t(l, 'fiche.adapte'), o.lecture, 'adaptations', l)}` : `<p>${t(l, 'fiche.recopier')}</p>`}
    <h3>${t(l, 'fiche.personnage')}</h3>
    ${zoneImage('heros', f.id, i.icone, l)}
    <div class="champs">
      <label for="f-nom" class="large">${t(l, 'fiche.nom')}<input id="f-nom" name="nom" maxlength="20" value="${sansNom ? '' : esc(f.nom)}"${sansNom ? ` placeholder="${esc(f.nom)}"` : ''} autocomplete="off">${absent('nom')}</label>
      ${choix('classe', t(l, 'fiche.classe'), f.classe, CLASSES.map((c) => [c, nomClasse(c, l)]))}
      ${champ('niveau', t(l, 'fiche.niveau'), f.niveau, 1, NIVEAU_MAX)}
      ${champ('pvMax', t(l, 'fiche.pvMax'), f.pvMax, 1, BORNES.pv)}
      ${champ('pv', t(l, 'fiche.pv'), f.pv, 0, BORNES.pv)}
      ${champ('ca', t(l, 'fiche.ca'), f.ca, BORNES.caMin, BORNES.caMax)}
      ${choix('attaque', t(l, i.magie ? 'fiche.attaque.magie' : 'fiche.attaque.autre'), f.attaque, CARACS.map((c) => [c, carac(c)]))}
    </div>
    ${vueOrigine(f, l)}
    ${vueEquipement(f, l)}
    ${lanceur(f.classe) ? `<h3>${t(l, 'fiche.emplacements')}</h3>
    <div class="champs">${max.map((m, k) => (m ? champ(`e${k + 1}`, t(l, 'fiche.emplacement', { n: k + 1, max: m }), f.emplacements[k], 0, m) : '')).join('')}</div>` : ''}
    ${lanceur(f.classe) ? vueSorts(f, l) : ''}${vuePaquet(f, l)}${vueCartesFiche(f, l)}
    <h3>${t(l, 'fiche.modifs')}</h3>
    <div class="champs">${CARACS.map((c) => champ(c, carac(c), f.mods[c], BORNES.modMin, BORNES.modMax)).join('')}</div>
    <p>${t(l, 'fiche.resume', { bonus: signe(f.mods[f.attaque] + maitrise(f.niveau)), carac: carac(f.attaque), maitrise: signe(maitrise(f.niveau)) })}${i.magie ? t(l, lanceur(f.classe) ? 'fiche.sortsAvec' : 'fiche.ddAvec', { carac: carac(i.magie) }) : ''}.${f.niveau >= 3 ? t(l, 'fiche.sousClasse', { nom: nomSousClasse(f.classe, l) }) : ''}${t(l, 'fiche.paquet', { n: paquet.reduce((s, c) => s + c.copies, 0), classe: nomClasse(f.classe, l).toLowerCase(), niveau: f.niveau })}</p>
    ${o.lecture ? vueControles(o.lecture.controles, l) + remarques(t(l, 'fiche.ignore'), o.lecture, 'ignores', l) : ''}
    <div class="actions">${o.supprimable ? `<button type="button" class="secondaire" data-a="supprimer" data-id="${f.id}">${t(l, 'fiche.supprimer')}</button>` : ''}<button type="button" class="secondaire" data-a="fermer">${t(l, 'fiche.annuler')}</button><button class="principal">${t(l, o.nouvelle ? 'fiche.ajouter' : 'fiche.enregistrer')}</button></div>
  </form>`
}

/** `raison` : un message de la lecture (motif de `FeuilleIllisible`, traduit ici), ou un texte déjà écrit dans la langue. */
export const vueErreurImport = (fichier: string, raison: Message | string, l: Langue = 'fr') => `<h2 id="titre-dialogue">${t(l, 'fiche.illisible')}</h2><p>« ${esc(fichier)} » : ${esc(typeof raison === 'string' ? raison : texteImport(raison, l))}</p>
  <div class="actions"><button class="secondaire" data-a="fermer">${t(l, 'fiche.fermer')}</button><button class="principal" data-a="creer">${t(l, 'fiche.main')}</button></div>`

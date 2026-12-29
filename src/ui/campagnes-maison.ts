// L'écran « Mes campagnes » et le formulaire de l'éditeur, dans la langue choisie.
// Ce que le joueur écrit (nom, accroche, scènes, ouverture, fins, noms de lieux) est écrit tel quel : jamais traduit, toujours échappé.
import { BORNES, COMBATS_PAR_LIEU, combatVide, estTroupe, lireCampagnesMaison, validerCampagne, type CampagneMaison, type Combat, type ErreurCampagne } from '../moteur/campagnes-maison'
import { MONSTRES, PROFILS } from '../moteur/monstres'
import type { RencontreMaison } from '../moteur/rencontres-maison'
import { RECITS, troupesDe } from '../moteur/recits'
import { coque, rencontreTraduite } from './accueil'
import { esc } from './html'
import { nomMonstre } from './noms'
import type { Reglages } from './stockage'
import { t, type Cle, type Langue } from './textes'

const cle = (k: string) => k as Cle
const connu = (id: string) => Object.hasOwn(PROFILS, id)

/** Les erreurs d'une campagne déjà gardée : vide si elle est prête à jouer. */
export const erreursDe = (def: CampagneMaison) => validerCampagne(def, connu)

/** Une campagne de la liste « Mes campagnes » : son nom, ses niveaux, son boss, et ses boutons. */
function ligne(r: Reglages, def: CampagneMaison): string {
  const l = r.langue
  const nom = def.nom.trim()
  const boss = PROFILS[def.boss.monstre]
  const prete = !erreursDe(def).length
  return `<li data-campagne="${esc(def.id)}"><span><strong>${esc(nom)}</strong> <small class="mention-maison">${t(l, 'maison.mention')}</small>
    <small>${t(l, 'recit.niveaux', { bas: def.niveaux[0], haut: def.niveaux[1] })}${boss ? ` · ${t(l, 'recit.boss', { boss: esc(nomMonstre(boss, l)) })}` : ''}</small>
    ${prete ? '' : `<small class="refus">${t(l, 'campagneMaison.incomplete')}</small>`}</span>
    <div class="boutons-maison"><button type="button" class="lien" data-a="campagne-modifier" data-id="${esc(def.id)}" data-cle="campagne-modifier-${esc(def.id)}" aria-label="${esc(t(l, 'campagneMaison.modifier.nom', { nom }))}">${t(l, 'maison.modifier')}</button><button type="button" class="lien" data-a="campagne-supprimer" data-id="${esc(def.id)}" data-cle="campagne-supprimer-${esc(def.id)}" aria-label="${esc(t(l, 'campagneMaison.supprimer.nom', { nom }))}">${t(l, 'maison.supprimer')}</button></div></li>`
}

/** « Mes campagnes » : la liste, la création, la modification, la suppression. */
export function vueCampagnesMaison(r: Reglages): string {
  const l = r.langue
  const defs = lireCampagnesMaison(r.campagnesMaison, connu)
  const plein = defs.length >= BORNES.total
  return coque(r, 'menu.mescampagnes', 'menu.mescampagnes.intro', `<section aria-labelledby="t-campagnes-maison">
    <div class="entete"><h2 id="t-campagnes-maison">${t(l, 'menu.mescampagnes')}</h2><button class="principal" data-a="campagne-creer" data-cle="campagne-creer" ${plein ? 'disabled aria-describedby="campagnes-plein"' : ''}>${t(l, 'campagneMaison.creer')}</button></div>
    <p class="aide-groupe" ${plein ? 'id="campagnes-plein"' : ''} role="status">${plein ? t(l, 'campagneMaison.complet', { max: BORNES.total }) : defs.length ? t(l, 'campagneMaison.compte', { n: defs.length, max: BORNES.total }) : t(l, 'campagneMaison.vide')}</p>
    ${defs.length ? `<ul class="compteurs liste-maison">${defs.map((d) => ligne(r, d)).join('')}</ul>` : ''}
  </section>`)
}

const nombre = (n: number) => (Number.isFinite(n) ? String(n) : '')
/** L'identifiant HTML d'un champ : `c-` et le nom du champ. */
export const idChamp = (champ: string) => `c-${champ}`

/** Les troupes du jeu qu'on peut choisir, en deux groupes avec les rencontres maison : celles du jeu (générales, puis celles des histoires, jamais un boss) et « Mes rencontres ». */
const troupesDuJeu = () => [...troupesDe('generales'), ...RECITS.flatMap((h) => troupesDe(h.id))]

/** La valeur du menu pour un combat : `troupe:<id>`, `garde` (la copie d'une rencontre maison déjà gardée), ou vide. */
const valeurDe = (c: Combat | undefined) => (!c || (estTroupe(c) && !c.troupe) ? '' : estTroupe(c) ? `troupe:${c.troupe}` : 'garde')

/**
 * Le formulaire de l'éditeur. `erreurs` : celles de `validerCampagne` (vide à l'ouverture) ; chaque champ faux a `aria-invalid` et un message lié par `aria-describedby`.
 * `nouveau` : campagne pas encore enregistrée.
 */
export function vueEditeurCampagne(def: CampagneMaison, erreurs: ErreurCampagne[], r: Pick<Reglages, 'rencontresMaison' | 'monstresMaison'>, l: Langue, nouveau = false): string {
  const faux = (champ: string) => erreurs.find((e) => e.champ === champ)
  const attr = (champ: string, aussi = champ) => (faux(champ) ? ` aria-invalid="true" aria-describedby="err-${idChamp(aussi)}"` : '')
  const message = (champ: string) => { const e = faux(champ); return e ? `<small class="erreur-champ" id="err-${idChamp(champ)}">${t(l, cle(e.cle), { max: e.max ?? 0 })}</small>` : '' }
  // Le message d'erreur est hors de l'étiquette : le nom du champ reste « Nom », sans le message.
  const boite = (champ: string, nom: string, controle: string, classe = 'large') => `<div class="champ-boite ${classe}"><label for="${idChamp(champ)}">${nom}${controle}</label>${message(champ)}</div>`
  const texteCourt = (champ: string, nom: string, v: string, max: number) => boite(champ, nom, `<input id="${idChamp(champ)}" name="${champ}" value="${esc(v)}" maxlength="${max}" autocomplete="off"${attr(champ)}>`)
  const texteLong = (champ: string, nom: string, v: string, max: number, lignes = 3) => boite(champ, nom, `<textarea id="${idChamp(champ)}" name="${champ}" rows="${lignes}" maxlength="${max}"${attr(champ)}>${esc(v)}</textarea>`)
  const bas = Number.isFinite(def.niveaux[0]) ? def.niveaux[0] : 1

  const optionsCombat = (c: Combat | undefined) => {
    const v = valeurDe(c)
    const option = (valeur: string, texte: string) => `<option value="${esc(valeur)}"${valeur === v ? ' selected' : ''}>${esc(texte)}</option>`
    const jeu = troupesDuJeu().map((x) => option(`troupe:${x.id}`, rencontreTraduite(x.id, [bas], l).nom)).join('')
    const maison = r.rencontresMaison.map((x: RencontreMaison) => option(`maison:${x.id}`, x.nom)).join('')
    const garde = c && !estTroupe(c) ? option('garde', t(l, 'campagneMaison.combat.garde', { nom: c.nom || t(l, 'campagneMaison.combat.defaut') })) : ''
    return `<option value="">${t(l, 'campagneMaison.combat.choisir')}</option>${garde}<optgroup label="${esc(t(l, 'campagneMaison.groupe.jeu'))}">${jeu}</optgroup>${maison ? `<optgroup label="${esc(t(l, 'campagneMaison.groupe.maison'))}">${maison}</optgroup>` : ''}`
  }
  const combat = (i: number, j: number) => {
    const champ = `combat-${i + 1}-${j}`
    const nom = COMBATS_PAR_LIEU[i] > 1 ? t(l, 'campagneMaison.combat.deux', { c: j + 1, n: i + 1 }) : t(l, 'campagneMaison.combat.un', { n: i + 1 })
    return boite(champ, nom, `<select id="${idChamp(champ)}" name="${champ}"${attr(champ)}>${optionsCombat(def.combats[i]?.[j])}</select>`)
  }

  const noms = (id: string) => nomMonstre(PROFILS[id], l)
  const monstreOption = (id: string) => `<option value="${esc(id)}"${id === def.boss.monstre ? ' selected' : ''}>${esc(noms(id))}</option>`
  const optionsBoss = () => {
    const jeu = MONSTRES.filter((m) => !m.maison).map((m) => m.id).sort((a, b) => noms(a).localeCompare(noms(b), l))
    const maison = r.monstresMaison.map((m) => m.id).filter(connu)
    return `<option value="">${t(l, 'campagneMaison.boss.choisir')}</option><optgroup label="${esc(t(l, 'campagneMaison.boss.groupe.jeu'))}">${jeu.map(monstreOption).join('')}</optgroup>${maison.length ? `<optgroup label="${esc(t(l, 'campagneMaison.boss.groupe.maison'))}">${maison.map(monstreOption).join('')}</optgroup>` : ''}`
  }
  const optionsRenforts = () => `<option value="">${t(l, 'campagneMaison.boss.aucun')}</option><optgroup label="${esc(t(l, 'campagneMaison.groupe.jeu'))}">${troupesDuJeu().map((x) => `<option value="${esc(x.id)}"${x.id === def.boss.renforts ? ' selected' : ''}>${esc(rencontreTraduite(x.id, [bas], l).nom)}</option>`).join('')}</optgroup>`

  const lieu = (i: number) => {
    const n = i + 1
    const boss = n === BORNES.lieux
    return `<fieldset class="lieu-maison"><legend>${t(l, boss ? 'campagneMaison.lieu.titre.boss' : 'campagneMaison.lieu.titre', { n })}</legend>
      <div class="champs">
        ${texteCourt(`lieu-${n}-nom`, t(l, 'campagneMaison.lieu.nom', { n }), def.lieux[i]?.nom ?? '', BORNES.lieuMax)}
        ${texteLong(`lieu-${n}-scene`, t(l, 'campagneMaison.lieu.scene', { n }), def.lieux[i]?.scene ?? '', BORNES.sceneMax)}
        ${boss ? `${boite('boss', t(l, 'campagneMaison.boss.monstre'), `<select id="${idChamp('boss')}" name="boss"${attr('boss')}>${optionsBoss()}</select>`)}
        ${boite('renforts', t(l, 'campagneMaison.boss.renforts'), `<select id="${idChamp('renforts')}" name="renforts">${optionsRenforts()}</select>`)}`
          : `${Array.from({ length: COMBATS_PAR_LIEU[i] }, (_, j) => combat(i, j)).join('')}${COMBATS_PAR_LIEU[i] === 1 ? `<p class="aide-champ large">${t(l, 'campagneMaison.combat.sans')}</p>` : ''}`}
      </div></fieldset>`
  }

  return `<form id="form-campagne" class="editeur-monstre editeur-campagne" novalidate data-id="${esc(def.id)}" data-nouveau="${nouveau}" lang="${l}">
    <h2 id="titre-dialogue">${nouveau ? t(l, 'campagneMaison.titre.nouveau') : esc(t(l, 'campagneMaison.titre.modifier', { nom: def.nom.trim() || def.id }))}</h2>
    <p>${t(l, 'campagneMaison.aide')}</p>
    ${erreurs.length ? `<p class="alerte" role="alert" id="erreurs-campagne" tabindex="-1">${t(l, 'campagneMaison.erreurs')}</p>` : ''}
    ${faux('plein') ? `<p class="erreur-champ" id="err-${idChamp('plein')}">${t(l, 'campagneMaison.err.plein', { max: BORNES.total })}</p>` : ''}
    <div class="champs">
      ${texteCourt('nom', t(l, 'campagneMaison.nom'), def.nom, BORNES.nomMax)}
      ${texteLong('accroche', t(l, 'campagneMaison.accroche'), def.accroche, BORNES.accrocheMax, 2)}
      ${texteLong('ouverture', t(l, 'campagneMaison.ouverture'), def.ouverture, BORNES.ouvertureMax, 4)}
      ${texteLong('victoire', t(l, 'campagneMaison.victoire'), def.victoire, BORNES.finMax, 3)}
      ${texteLong('defaite', t(l, 'campagneMaison.defaite'), def.defaite, BORNES.finMax, 3)}
    </div>
    <fieldset class="niveaux-maison"><legend>${t(l, 'campagneMaison.niveaux')}</legend>
      <p class="aide-champ" id="aide-niveaux">${t(l, 'campagneMaison.niveaux.aide')}</p>
      <div class="champs">
        <div class="champ-boite"><label for="${idChamp('bas')}">${t(l, 'campagneMaison.niveau.bas')}<input id="${idChamp('bas')}" name="bas" type="number" inputmode="numeric" step="1" min="${BORNES.niveauMin}" max="${BORNES.niveauMax}" value="${nombre(def.niveaux[0])}"${faux('niveaux') ? ` aria-invalid="true" aria-describedby="err-${idChamp('niveaux')} aide-niveaux"` : ' aria-describedby="aide-niveaux"'}></label></div>
        <div class="champ-boite"><label for="${idChamp('haut')}">${t(l, 'campagneMaison.niveau.haut')}<input id="${idChamp('haut')}" name="haut" type="number" inputmode="numeric" step="1" min="${BORNES.niveauMin}" max="${BORNES.niveauMax}" value="${nombre(def.niveaux[1])}"${faux('niveaux') ? ` aria-invalid="true" aria-describedby="err-${idChamp('niveaux')} aide-niveaux"` : ' aria-describedby="aide-niveaux"'}></label></div>
      </div>${message('niveaux')}
    </fieldset>
    ${Array.from({ length: BORNES.lieux }, (_, i) => lieu(i)).join('')}
    <div class="actions"><button type="button" class="secondaire" data-a="fermer">${t(l, 'maison.annuler')}</button><button class="principal">${t(l, 'maison.enregistrer')}</button></div>
  </form>`
}

/**
 * Ce que le formulaire contient, sous la forme d'une campagne. Un niveau vide devient `NaN` : `validerCampagne` le refuse.
 * `precedent` : la campagne telle qu'elle était à l'ouverture, d'où vient « copie gardée » ; `rencontres` : les rencontres maison dont on copie un choix.
 */
export function defDeSaisie(donnees: Pick<FormData, 'get'>, id: string, precedent: CampagneMaison | undefined, rencontres: RencontreMaison[]): CampagneMaison {
  const texte = (k: string) => String(donnees.get(k) ?? '')
  const num = (k: string) => (texte(k).trim() === '' ? NaN : Number(texte(k)))
  const combat = (i: number, j: number): Combat => {
    const v = texte(`combat-${i + 1}-${j}`)
    if (v.startsWith('troupe:')) return { troupe: v.slice(7) }
    if (v === 'garde') return structuredClone(precedent?.combats[i]?.[j] ?? combatVide())
    const x = v.startsWith('maison:') ? rencontres.find((y) => y.id === v.slice(7)) : undefined
    return x ? { nom: x.nom.slice(0, BORNES.lieuMax), monstres: [...x.monstres], ...(x.terrain ? { terrain: structuredClone(x.terrain) } : {}) } : combatVide()
  }
  const renforts = texte('renforts')
  return {
    id, nom: texte('nom'), accroche: texte('accroche'), ouverture: texte('ouverture'), victoire: texte('victoire'), defaite: texte('defaite'), niveaux: [num('bas'), num('haut')],
    lieux: Array.from({ length: BORNES.lieux }, (_, i) => ({ nom: texte(`lieu-${i + 1}-nom`), scene: texte(`lieu-${i + 1}-scene`) })),
    combats: COMBATS_PAR_LIEU.map((n, i) => Array.from({ length: n }, (_, j) => combat(i, j))),
    boss: { monstre: texte('boss'), ...(renforts ? { renforts } : {}) },
  }
}

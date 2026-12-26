// L'écran « Mes cartes » et le formulaire de l'éditeur, dans la langue choisie.
// Le nom et la description saisis par le joueur sont écrits tels quels : jamais traduits, jamais marqués comme français.
import { BORNES, carteVide, cartesMaison, CARTES_MAISON_PAR_HEROS, ICONES_CARTES, MODELES, type DefCarte, type Modele } from '../moteur/cartes-maison'
import { CARACS_MAISON, TYPES_DEGATS, type Erreur } from '../moteur/monstres-maison'
import type { Carac, Fiche, TypeDegats } from '../moteur/types'
import { coque } from './accueil'
import { nomDegats } from './combat'
import { esc, icone } from './html'
import { nomCarac } from './noms'
import type { Reglages } from './stockage'
import { texteCarte } from './textes-cartes'
import { t, type Cle, type Langue } from './textes'

const cle = (k: string) => k as Cle

/** Une carte maison de la liste « Mes cartes » : son icône, son modèle, et ses boutons. */
function ligne(r: Reglages, d: DefCarte): string {
  const l = r.langue
  const nom = d.nom
  return `<li>${icone(d.icone)}<span><strong>${esc(nom)}</strong> <small class="mention-maison">${t(l, 'maison.mention')}</small><small>${t(l, 'carteMaison.ligne', { modele: t(l, cle(`carteMaison.modele.${d.modele}`)), moment: t(l, cle(`carteMaison.moment.${d.moment}`)).toLowerCase() })}</small></span>
    <div class="boutons-maison"><button type="button" class="lien" data-a="carte-modifier" data-id="${esc(d.id)}" data-cle="carte-modifier-${esc(d.id)}" aria-label="${esc(t(l, 'carteMaison.modifier.nom', { nom }))}">${t(l, 'maison.modifier')}</button><button type="button" class="lien" data-a="carte-copier" data-id="${esc(d.id)}" data-cle="carte-copier-${esc(d.id)}" aria-label="${esc(t(l, 'carteMaison.copier.nom', { nom }))}">${t(l, 'maison.copier')}</button><button type="button" class="lien" data-a="carte-supprimer" data-id="${esc(d.id)}" data-cle="carte-supprimer-${esc(d.id)}" aria-label="${esc(t(l, 'carteMaison.supprimer.nom', { nom }))}">${t(l, 'maison.supprimer')}</button></div></li>`
}

/** « Mes cartes » : la liste, la création, la modification, la suppression. */
export function vueCartes(r: Reglages): string {
  const l = r.langue
  const defs = r.cartesMaison
  const plein = defs.length >= BORNES.total
  return coque(r, 'menu.cartes', 'menu.cartes.intro', `<section aria-labelledby="t-cartes">
    <div class="entete"><h2 id="t-cartes">${t(l, 'menu.cartes')}</h2><button class="principal" data-a="carte-creer" data-cle="carte-creer" ${plein ? 'disabled aria-describedby="cartes-plein"' : ''}>${t(l, 'carteMaison.creer')}</button></div>
    <p class="aide-groupe" ${plein ? 'id="cartes-plein"' : ''} role="status">${plein ? t(l, 'carteMaison.complet', { max: BORNES.total }) : defs.length ? t(l, 'carteMaison.compte', { n: defs.length, max: BORNES.total }) : t(l, 'carteMaison.vide')}</p>
    ${defs.length ? `<ul class="compteurs liste-maison">${defs.map((d) => ligne(r, d)).join('')}</ul>` : ''}
  </section>`)
}

/** La liste à cocher de la fiche d'un héros : une case par carte maison, 4 au plus. */
export function vueCartesFiche(f: Fiche, l: Langue): string {
  const toutes = cartesMaison()
  const prises = new Set(f.cartesMaison ?? [])
  const max = CARTES_MAISON_PAR_HEROS
  // Sans carte maison, la fiche reste exactement comme avant.
  if (!toutes.length) return ''
  return `<h3>${t(l, 'carteMaison.fiche.titre')}</h3><p>${t(l, 'carteMaison.fiche.aide', { max })} <span id="compte-cartes-maison" data-max="${max}" role="status">${t(l, 'carteMaison.fiche.compte', { n: prises.size, max })}</span></p>
    <div class="cartes-maison-fiche" role="group" aria-label="${esc(t(l, 'carteMaison.fiche.titre'))}">${toutes.map((c) => `<label class="sort"><input type="checkbox" name="carteMaison" value="${esc(c.id)}" ${prises.has(c.id) ? 'checked' : prises.size >= max ? 'disabled' : ''}><span><strong>${esc(c.nom)}</strong><small>${esc(texteCarte(c, l))}</small></span></label>`).join('')}</div>`
}

const nombre = (n: number) => (Number.isFinite(n) ? String(n) : '')

/**
 * Le formulaire de l'éditeur. `erreurs` : celles de `validerCarte` (vide à l'ouverture) ; chaque champ faux a `aria-invalid` et un message lié par `aria-describedby`.
 * `nouveau` : carte pas encore enregistrée.
 */
export function vueEditeurCarte(def: DefCarte, erreurs: Erreur[], l: Langue, nouveau = false): string {
  const faux = (champ: string) => erreurs.find((e) => e.champ === champ)
  const idDe = (champ: string) => `c-${champ}`
  const attr = (champ: string) => (faux(champ) ? ` aria-invalid="true" aria-describedby="err-${idDe(champ)}"` : '')
  const message = (champ: string) => { const e = faux(champ); return e ? `<small class="erreur-champ" id="err-${idDe(champ)}">${t(l, cle(e.cle))}</small>` : '' }
  const champ = (id: string, nom: string, controle: string, classe = '') => `<div class="champ-boite${classe ? ` ${classe}` : ''}"><label for="${idDe(id)}">${nom}${controle}</label>${message(id)}</div>`
  const choisir = (id: string, v: string, options: [string, string][], extra = '') => `<select id="${idDe(id)}" name="${id}"${extra}${attr(id)}>${options.map(([k, texte]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(texte)}</option>`).join('')}</select>`
  const entier = (id: string, v: number, min: number, max: number) => `<input id="${idDe(id)}" name="${id}" type="number" inputmode="numeric" step="1" min="${min}" max="${max}" value="${nombre(v)}"${attr(id)}>`
  const case_ = (id: string, texte: string, coche: boolean) => `<label class="case"><input type="checkbox" name="${id}" ${coche ? 'checked' : ''}> ${texte}</label>`

  const m: Modele = MODELES.includes(def.modele) ? def.modele : 'attaque'
  const types = TYPES_DEGATS.map((d): [string, string] => [d, nomDegats(d, l)])
  const degats = (max: number, libelle: Cle) => champ('degats', t(l, libelle), entier('degats', def.degats, BORNES.degatsMin, max))
  const propres = m === 'attaque'
    ? [
      champ('portee', t(l, 'carteMaison.portee'), choisir('portee', def.portee, (['melee', 'distance'] as const).map((k): [string, string] => [k, t(l, cle(`carteMaison.portee.${k}`))]))),
      champ('coups', t(l, 'carteMaison.coups'), entier('coups', def.coups, BORNES.coupsMin, BORNES.coupsMax)),
      degats(BORNES.degatsMax, 'carteMaison.degats.coup'),
      champ('type', t(l, 'carteMaison.type'), choisir('type', def.type, types)),
      case_('mod', t(l, 'carteMaison.mod'), def.mod),
    ]
    : m === 'soin'
      ? [
        champ('cible', t(l, 'carteMaison.cible'), choisir('cible', def.cible, (['allie', 'soi'] as const).map((k): [string, string] => [k, t(l, cle(`carteMaison.cible.${k}`))]))),
        champ('pv', t(l, 'carteMaison.pv'), entier('pv', def.pv, BORNES.soinMin, BORNES.soinMax)),
      ]
      : [
        champ('carac', t(l, 'carteMaison.carac'), choisir('carac', def.carac, CARACS_MAISON.map((k): [string, string] => [k, nomCarac(k, l)]))),
        `<p class="aide-champ large">${t(l, 'carteMaison.carac.aide')}</p>`,
        degats(BORNES.sauvegardeMax, 'carteMaison.degats'),
        champ('type', t(l, 'carteMaison.type'), choisir('type', def.type, types)),
        case_('moitie', t(l, 'carteMaison.moitie'), def.moitie),
      ]

  return `<form id="form-carte" class="editeur-monstre" novalidate data-id="${esc(def.id)}" data-nouveau="${nouveau}" lang="${l}">
    <h2 id="titre-dialogue">${nouveau ? t(l, 'carteMaison.titre.nouveau') : esc(t(l, 'carteMaison.titre.modifier', { nom: def.nom.trim() || def.id }))}</h2>
    <p>${t(l, 'carteMaison.aide')}</p>
    ${erreurs.length ? `<p class="alerte" role="alert" id="erreurs-carte" tabindex="-1">${t(l, 'maison.erreurs')}</p>` : ''}
    <div class="champs">
      ${champ('nom', t(l, 'maison.nom'), `<input id="c-nom" name="nom" value="${esc(def.nom)}" autocomplete="off"${attr('nom')}>`, 'large')}
      ${champ('modele', t(l, 'carteMaison.modele'), choisir('modele', m, MODELES.map((k): [string, string] => [k, t(l, cle(`carteMaison.modele.${k}`))]), ' data-modele'))}
      ${champ('moment', t(l, 'carteMaison.moment'), choisir('moment', def.moment, (['action', 'bonus'] as const).map((k): [string, string] => [k, t(l, cle(`carteMaison.moment.${k}`))])))}
      ${propres.join('\n      ')}
      ${case_('unique', t(l, 'carteMaison.unique'), def.unique)}
      ${champ('description', t(l, 'maison.description'), `<textarea id="c-description" name="description" rows="3"${attr('description')}>${esc(def.description)}</textarea>`, 'large')}
    </div>
    <fieldset class="icones-maison"${attr('icone')}><legend>${t(l, 'maison.icone')}</legend>
      ${ICONES_CARTES.map((k, i) => `<label class="choix-icone"><input type="radio" name="icone" value="${k}" ${k === def.icone ? 'checked' : ''} aria-label="${esc(t(l, 'maison.icone.n', { n: i + 1 }))}"><span>${icone(k)}</span></label>`).join('')}
      ${message('icone')}
    </fieldset>
    <div class="actions"><button type="button" class="secondaire" data-a="fermer">${t(l, 'maison.annuler')}</button><button class="principal">${t(l, 'maison.enregistrer')}</button></div>
  </form>`
}

/**
 * Ce que le formulaire contient, sous la forme d'une carte. Un champ vide ou non numérique devient `NaN` : `validerCarte` le refuse.
 * Un champ absent du formulaire (d'un autre modèle) garde la valeur d'une carte vide.
 * `donnees` : le `FormData` du formulaire (ou tout objet qui a `get`, `getAll` et `has`).
 */
export function defDeSaisie(donnees: Pick<FormData, 'get' | 'getAll' | 'has'>, id: string): DefCarte {
  const vide = carteVide(id)
  const texte = (k: string) => String(donnees.get(k) ?? '')
  const num = (k: string, defaut: number) => (!donnees.has(k) ? defaut : texte(k).trim() === '' ? NaN : Number(texte(k)))
  const choix = <T extends string>(k: string, defaut: T) => (donnees.has(k) ? (texte(k) as T) : defaut)
  return {
    id, nom: texte('nom'), modele: texte('modele') as Modele, icone: texte('icone'), description: texte('description'), unique: donnees.has('unique'),
    moment: choix('moment', vide.moment), portee: choix('portee', vide.portee), coups: num('coups', vide.coups), degats: num('degats', vide.degats),
    type: choix<TypeDegats>('type', vide.type), mod: donnees.has('mod'), cible: choix('cible', vide.cible), pv: num('pv', vide.pv), carac: choix<Carac>('carac', vide.carac), moitie: donnees.has('moitie'),
  }
}

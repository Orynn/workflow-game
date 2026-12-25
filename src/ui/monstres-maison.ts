// L'écran « Mes monstres » et le formulaire de l'éditeur, dans la langue choisie.
// Le nom, les noms d'attaque et la description saisis par le joueur sont écrits tels quels : jamais traduits, jamais marqués comme français.
import { BORNES, CARACS_MAISON, FP_XP, GENRES_ATTAQUE, ICONES_MAISON, TYPES_DEGATS, TYPES_MONSTRE, attaqueVide, type DefAttaque, type DefMonstre, type Erreur, type Laisse } from '../moteur/monstres-maison'
import { PROFILS } from '../moteur/monstres'
import type { Carac, Rang, TypeDegats } from '../moteur/types'
import { coque } from './accueil'
import { nomDegats } from './combat'
import { esc, icone, visage } from './html'
import { nomCarac, nomMonstre, nomType } from './noms'
import type { Reglages } from './stockage'
import { t, type Cle, type Langue } from './textes'
import { boutonImage } from './zone-image'

const cle = (k: string) => k as Cle

/** Un monstre maison de la liste « Mes monstres » : son visage, ses chiffres, et ses boutons. */
function ligne(r: Reglages, id: string): string {
  const m = PROFILS[id]
  const l = r.langue
  const nom = nomMonstre(m, l)
  return `<li data-bulle="profil|${m.id}">${visage('monstre', m.id, m.icone)}<span><strong>${esc(nom)}</strong> <small class="mention-maison">${t(l, 'maison.mention')}</small><small>${t(l, 'libre.profil', { fp: m.fp, pv: m.pv, ca: m.ca })}</small></span>
    <div class="boutons-maison">${boutonImage('monstre', m.id, nom, l)}<button type="button" class="lien" data-a="monstre-modifier" data-id="${m.id}" data-cle="monstre-modifier-${m.id}" aria-label="${esc(t(l, 'maison.modifier.nom', { nom }))}">${t(l, 'maison.modifier')}</button><button type="button" class="lien" data-a="monstre-copier" data-id="${m.id}" data-cle="monstre-copier-${m.id}" aria-label="${esc(t(l, 'maison.copier.nom', { nom }))}">${t(l, 'maison.copier')}</button><button type="button" class="lien" data-a="monstre-supprimer" data-id="${m.id}" data-cle="monstre-supprimer-${m.id}" aria-label="${esc(t(l, 'maison.supprimer.nom', { nom }))}">${t(l, 'maison.supprimer')}</button></div></li>`
}

/** « Mes monstres » : la liste, la création, la modification, l'image, la suppression. */
export function vueMonstres(r: Reglages): string {
  const l = r.langue
  const defs = r.monstresMaison
  const plein = defs.length >= BORNES.total
  return coque(r, 'menu.monstres', 'menu.monstres.intro', `<section aria-labelledby="t-maison">
    <div class="entete"><h2 id="t-maison">${t(l, 'menu.monstres')}</h2><button class="principal" data-a="monstre-creer" data-cle="monstre-creer" ${plein ? 'disabled aria-describedby="maison-plein"' : ''}>${t(l, 'maison.creer')}</button></div>
    <p class="aide-groupe" ${plein ? 'id="maison-plein"' : ''} role="status">${plein ? t(l, 'maison.complet', { max: BORNES.total }) : defs.length ? t(l, 'maison.compte', { n: defs.length, max: BORNES.total }) : t(l, 'maison.vide')}</p>
    ${defs.length ? `<ul class="compteurs liste-maison">${defs.map((d) => ligne(r, d.id)).join('')}</ul>` : ''}
  </section>`)
}

const nombre = (n: number) => (Number.isFinite(n) ? String(n) : '')

/**
 * Le formulaire de l'éditeur. `erreurs` : celles de `validerMonstre` (vide à l'ouverture) ; chaque champ faux a `aria-invalid` et un message lié par `aria-describedby`.
 * `nouveau` : monstre pas encore enregistré.
 */
export function vueEditeurMonstre(def: DefMonstre, erreurs: Erreur[], l: Langue, nouveau = false, avis: Laisse[] = []): string {
  const faux = (champ: string) => erreurs.find((e) => e.champ === champ)
  const idDe = (champ: string) => `m-${champ.replace('.', '-')}`
  const attr = (champ: string) => (faux(champ) ? ` aria-invalid="true" aria-describedby="err-${idDe(champ)}"` : '')
  const message = (champ: string) => { const e = faux(champ); return e ? `<small class="erreur-champ" id="err-${idDe(champ)}">${t(l, cle(e.cle))}</small>` : '' }
  // Le message d'erreur est hors de l'étiquette : le nom du champ reste « Nom », sans le message.
  const champ = (id: string, nom: string, controle: string, classe = '') => `<div class="champ-boite${classe ? ` ${classe}` : ''}"><label for="${idDe(id)}">${nom}${controle}</label>${message(id)}</div>`
  const choisir = (id: string, v: string, options: [string, string][], vide = '') => `<select id="${idDe(id)}" name="${id}"${attr(id)}>${vide ? `<option value="">${vide}</option>` : ''}${options.map(([k, texte]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(texte)}</option>`).join('')}</select>`
  const entier = (id: string, v: number, min?: number, max?: number) => `<input id="${idDe(id)}" name="${id}" type="number" inputmode="numeric" step="1"${min !== undefined ? ` min="${min}" max="${max}"` : ''} value="${nombre(v)}"${attr(id)}>`

  const attaque = (a: DefAttaque, i: number) => {
    const c = (x: string) => `a${i}-${x}`
    const f = (x: string) => `attaque${i}.${x}`
    const souffle = a.genre === 'souffle'
    // Le nom d'une attaque est un champ de saisie : il porte la même clé d'erreur que les autres champs de l'attaque.
    const lie = (id: string, nom: string, controle: string, champErreur: string, classe = '') => `<div class="champ-boite${classe ? ` ${classe}` : ''}"><label for="${idDe(id)}">${nom}${controle}</label>${message(champErreur)}</div>`
    const saisie = (_id: string, champErreur: string, ctl: (a: string) => string) => ctl(faux(champErreur) ? ` aria-invalid="true" aria-describedby="err-${idDe(champErreur)}"` : '')
    return `<fieldset class="attaque-maison"><legend>${t(l, 'maison.attaque.titre', { n: i + 1 })}</legend>
      <div class="champs">
        ${lie(c('nom'), t(l, 'maison.attaque.nom'), saisie(c('nom'), f('nom'), (x) => `<input id="${idDe(c('nom'))}" name="${c('nom')}" value="${esc(a.nom)}" autocomplete="off"${x}>`), f('nom'), 'large')}
        ${lie(c('genre'), t(l, 'maison.attaque.genre'), saisie(c('genre'), f('genre'), (x) => `<select id="${idDe(c('genre'))}" name="${c('genre')}" data-genre${x}>${GENRES_ATTAQUE.map((g) => `<option value="${g}" ${g === a.genre ? 'selected' : ''}>${t(l, cle(`maison.genre.${g}`))}</option>`).join('')}</select>`), f('genre'))}
        ${lie(c('coups'), t(l, 'maison.attaque.coups'), saisie(c('coups'), f('coups'), (x) => `<input id="${idDe(c('coups'))}" name="${c('coups')}" type="number" inputmode="numeric" step="1" min="${BORNES.coupsMin}" max="${BORNES.coupsMax}" value="${nombre(a.coups)}"${x}>`), f('coups'))}
        ${souffle ? '' : lie(c('bonus'), t(l, 'maison.attaque.bonus'), saisie(c('bonus'), f('bonus'), (x) => `<input id="${idDe(c('bonus'))}" name="${c('bonus')}" type="number" inputmode="numeric" step="1" min="${BORNES.toucheMin}" max="${BORNES.toucheMax}" value="${nombre(a.bonus)}"${x}>`), f('bonus'))}
        ${lie(c('degats'), t(l, 'maison.attaque.degats'), saisie(c('degats'), f('degats'), (x) => `<input id="${idDe(c('degats'))}" name="${c('degats')}" type="number" inputmode="numeric" step="1" min="${BORNES.degatsMin}" max="${BORNES.degatsMax}" value="${nombre(a.degats)}"${x}>`), f('degats'))}
        ${lie(c('type'), t(l, 'maison.attaque.type'), saisie(c('type'), f('type'), (x) => `<select id="${idDe(c('type'))}" name="${c('type')}"${x}>${TYPES_DEGATS.map((d) => `<option value="${d}" ${d === a.type ? 'selected' : ''}>${esc(nomDegats(d, l))}</option>`).join('')}</select>`), f('type'))}
        ${souffle ? `${lie(c('carac'), t(l, 'maison.attaque.carac'), saisie(c('carac'), f('carac'), (x) => `<select id="${idDe(c('carac'))}" name="${c('carac')}"${x}><option value="">—</option>${CARACS_MAISON.map((k) => `<option value="${k}" ${k === a.sauvegarde?.carac ? 'selected' : ''}>${esc(nomCarac(k, l))}</option>`).join('')}</select>`), f('carac'))}
        ${lie(c('dd'), t(l, 'maison.attaque.dd'), saisie(c('dd'), f('dd'), (x) => `<input id="${idDe(c('dd'))}" name="${c('dd')}" type="number" inputmode="numeric" step="1" min="${BORNES.ddMin}" max="${BORNES.ddMax}" value="${nombre(a.sauvegarde?.dd ?? NaN)}"${x}>`), f('dd'))}` : ''}
      </div>
      ${souffle ? `<label class="case"><input type="checkbox" name="${c('seul')}" ${a.seul ? 'checked' : ''}> ${t(l, 'maison.attaque.seul')}</label>
      <label class="case"><input type="checkbox" name="${c('toutOuRien')}" ${a.toutOuRien ? 'checked' : ''}> ${t(l, 'maison.attaque.toutOuRien')}</label>` : ''}
    </fieldset>`
  }

  // Un type de dégâts dans plusieurs listes : ses cases sont signalées.
  const listes: ['resistances' | 'vulnerabilites' | 'immunites', Cle][] = [['resistances', 'maison.resistances'], ['vulnerabilites', 'maison.vulnerabilites'], ['immunites', 'maison.immunites']]
  const doubles = new Set(TYPES_DEGATS.filter((d) => listes.filter(([k]) => def[k].includes(d)).length > 1))
  const erreurDegats = faux('resistances')
  const listeDegats = ([k, titre]: (typeof listes)[number]) => `<fieldset class="cases-degats"><legend>${t(l, titre)}</legend>${TYPES_DEGATS.map((d) => `<label class="case"><input type="checkbox" name="${k}" value="${d}" ${def[k].includes(d) ? 'checked' : ''}${doubles.has(d) ? ' aria-invalid="true" aria-describedby="err-m-resistances"' : ''}> ${esc(nomDegats(d, l))}</label>`).join('')}</fieldset>`

  return `<form id="form-monstre" class="editeur-monstre" novalidate data-id="${esc(def.id)}" data-nouveau="${nouveau}" lang="${l}">
    <h2 id="titre-dialogue">${nouveau ? t(l, 'maison.titre.nouveau') : esc(t(l, 'maison.titre.modifier', { nom: def.nom.trim() || def.id }))}</h2>
    ${avis.length ? `<p role="status" class="aide-groupe" id="copie-laisse">${t(l, 'maison.copie.laisse.titre')} ${avis.map((k) => t(l, cle(`maison.copie.laisse.${k}`))).join(', ')}.</p>` : ''}
    <p>${t(l, 'maison.aide')}</p>
    ${erreurs.length ? `<p class="alerte" role="alert" id="erreurs-monstre" tabindex="-1">${t(l, 'maison.erreurs')}</p>` : ''}
    <div class="champs">
      ${champ('nom', t(l, 'maison.nom'), `<input id="m-nom" name="nom" value="${esc(def.nom)}" autocomplete="off"${attr('nom')}>`, 'large')}
      ${champ('type', t(l, 'maison.type'), choisir('type', def.type, TYPES_MONSTRE.map((k): [string, string] => [k, nomType(k, l)]).sort((a, b) => a[1].localeCompare(b[1], l))))}
      ${champ('rang', t(l, 'maison.rang'), choisir('rang', def.rang, (['avant', 'arriere'] as Rang[]).map((k): [string, string] => [k, t(l, cle(`maison.rang.${k}`))])))}
      ${champ('ca', t(l, 'maison.ca'), entier('ca', def.ca, BORNES.caMin, BORNES.caMax))}
      ${champ('pv', t(l, 'maison.pv'), entier('pv', def.pv, BORNES.pvMin, BORNES.pvMax))}
      ${champ('fp', t(l, 'maison.fp'), choisir('fp', def.fp, Object.entries(FP_XP).map(([fp, xp]): [string, string] => [fp, t(l, 'maison.fp.option', { fp, xp })])))}
      ${champ('sauvegardes', t(l, 'maison.sauvegardes'), entier('sauvegardes', def.sauvegardes, 0, BORNES.sauvegardeMax))}
      <p class="aide-champ large">${t(l, 'maison.sauvegardes.aide')}</p>
      ${champ('description', t(l, 'maison.description'), `<textarea id="m-description" name="description" rows="3"${attr('description')}>${esc(def.description)}</textarea>`, 'large')}
    </div>
    <fieldset class="icones-maison"${attr('icone')}><legend>${t(l, 'maison.icone')}</legend>
      ${ICONES_MAISON.map((k, i) => `<label class="choix-icone"><input type="radio" name="icone" value="${k}" ${k === def.icone ? 'checked' : ''} aria-label="${esc(t(l, 'maison.icone.n', { n: i + 1 }))}"><span>${icone(k)}</span></label>`).join('')}
      ${message('icone')}
    </fieldset>
    <h3 id="t-attaques">${t(l, 'maison.attaques')}</h3>
    <p id="aide-attaques">${t(l, 'maison.attaques.aide')}</p>${faux('attaques') ? `<p class="erreur-champ" id="err-m-attaques">${t(l, 'maison.err.attaques')}</p>` : ''}
    ${def.attaques.map((a, i) => `${attaque(a, i)}${def.attaques.length > BORNES.attaquesMin ? `<button type="button" class="secondaire" data-a="monstre-attaque-moins" data-id="${i}" data-cle="attaque-moins-${i}" aria-label="${esc(t(l, 'maison.attaque.moins', { n: i + 1 }))}">${t(l, 'maison.attaque.moins.court')}</button>` : ''}`).join('')}
    ${def.attaques.length < BORNES.attaquesMax ? `<button type="button" class="secondaire" data-a="monstre-attaque-plus" data-cle="attaque-plus">${t(l, 'maison.attaque.plus')}</button>` : ''}
    <h3>${t(l, 'maison.degats.titre')}</h3>
    <p>${t(l, 'maison.degats.aide')}</p>${erreurDegats ? `<p class="erreur-champ" id="err-m-resistances">${t(l, 'maison.err.degats')}</p>` : ''}
    <div class="listes-degats">${listes.map(listeDegats).join('')}</div>
    <div class="actions"><button type="button" class="secondaire" data-a="fermer">${t(l, 'maison.annuler')}</button><button class="principal">${t(l, 'maison.enregistrer')}</button></div>
  </form>`
}

/**
 * Ce que le formulaire contient, sous la forme d'un monstre. Un champ vide ou non numérique devient `NaN` : `validerMonstre` le refuse.
 * `donnees` : le `FormData` du formulaire (ou tout objet qui a `get`, `getAll` et `has`).
 */
export function defDeSaisie(donnees: Pick<FormData, 'get' | 'getAll' | 'has'>, id: string): DefMonstre {
  const texte = (k: string) => String(donnees.get(k) ?? '')
  const num = (k: string) => (texte(k).trim() === '' ? NaN : Number(texte(k)))
  const attaques: DefAttaque[] = []
  for (let i = 0; i < 10 && donnees.has(`a${i}-genre`); i++) {
    const c = (x: string) => `a${i}-${x}`
    const genre = texte(c('genre')) as DefAttaque['genre']
    attaques.push({
      ...attaqueVide(), nom: texte(c('nom')), genre, coups: num(c('coups')), bonus: genre === 'souffle' || !donnees.has(c('bonus')) ? 0 : num(c('bonus')), degats: num(c('degats')), type: texte(c('type')) as TypeDegats,
      ...(genre === 'souffle' && { sauvegarde: { carac: texte(c('carac')) as Carac, dd: num(c('dd')) }, ...(donnees.has(c('seul')) && { seul: true }), ...(donnees.has(c('toutOuRien')) && { toutOuRien: true }) }),
    })
  }
  const liste = (k: string) => donnees.getAll(k).map(String) as TypeDegats[]
  const sauvegardes = texte('sauvegardes').trim() === '' ? 0 : num('sauvegardes')
  return {
    id, nom: texte('nom'), type: texte('type') as DefMonstre['type'], icone: texte('icone'), ca: num('ca'), pv: num('pv'), rang: texte('rang') as Rang, fp: texte('fp'), description: texte('description'),
    sauvegardes, attaques, resistances: liste('resistances'), vulnerabilites: liste('vulnerabilites'), immunites: liste('immunites'),
  }
}

import { REGLES } from '../moteur/campagne'
import { PROFILS } from '../moteur/monstres'
import { groupeAdmis, plageDe, RECITS, type Recit } from '../moteur/recits'
import type { Fiche } from '../moteur/types'
import { blocGroupe, coque, groupePret } from './accueil'
import { esc, visage } from './html'
import { nomMonstre } from './noms'
import type { Reglages } from './stockage'
import { t, type Cle } from './textes'

/** L'écran « Campagne » : le groupe (tant qu'aucune campagne n'est en cours), puis la campagne en cours ou les histoires au choix. */
export function vueCampagnes(r: Reglages): string {
  return coque(r, 'menu.campagnes', 'campagne.intro', `${r.campagne ? '' : blocGroupe(r, false)}${carteCampagne(r, groupePret(r), true)}`)
}

/** La carte « Campagne » : la campagne en cours, ou les histoires au choix. `pret` : les héros du groupe choisi qui peuvent combattre. `ecran` : elle est dans son écran, qui a déjà le titre, la phrase d'introduction et l'alerte du groupe. */
export function carteCampagne(r: Reglages, pret: Fiche[], ecran = false): string {
  const l = r.langue
  const c = r.campagne
  const partants = pret.slice(0, REGLES.groupeMax)
  const partir = (id: string, nom: string, actif: boolean) => `<button class="principal" data-a="campagne-partir" data-id="${id}" data-cle="campagne-partir-${id}" aria-label="${esc(nom)}" ${actif ? '' : 'disabled'}>${t(l, 'recit.partir')}</button>`
  const histoire = (x: Recit) => {
    const nom = t(l, `recit.${x.id}.nom`)
    const [bas, haut] = plageDe(x)
    const admis = groupeAdmis(x, partants)
    const boss = PROFILS[x.boss.monstre]
    return `<li class="chemin" data-recit="${x.id}"><h4>${nom}</h4><p class="difficulte"><strong>${t(l, 'recit.niveaux', { bas, haut })}</strong></p><p>${t(l, `recit.${x.id}.accroche`)}</p>
      <ul class="troupe"><li>${visage('monstre', boss.id, boss.icone)}<span>${t(l, 'recit.boss', { boss: esc(nomMonstre(boss, l)) })}</span></li></ul>
      ${partants.length && !admis ? `<p class="refus">${t(l, 'recit.refus', { bas, haut })}</p>` : ''}${partir(x.id, t(l, 'recit.partir.nom', { nom }), admis)}</li>`
  }
  const lieu = c && c.id !== 'libre' ? `<p>${t(l, 'recit.encours', { nom: t(l, `recit.${c.id}.nom`), lieu: t(l, `recit.${c.id}.lieu.${c.etape}` as Cle) })}</p>` : ''
  const meneur = c
    ? (c.meneur ? `<p class="meneur-etat"><span aria-hidden="true">${t(l, 'campagne.meneur.etat')}</span><span class="sr">${t(l, 'campagne.meneur.nom')}</span></p>` : '')
    : `<div class="meneur-choix"><label><input type="checkbox" data-a="meneur-campagne" data-cle="meneur-campagne" ${r.meneurCampagne ? 'checked' : ''} aria-describedby="aide-meneur-campagne"> ${t(l, 'meneur.case')}</label><small id="aide-meneur-campagne">${t(l, 'meneur.aide')}</small></div>`
  const corps = c
    ? `${lieu}${meneur}<div class="actions"><button class="principal" data-a="campagne-ouvrir" data-cle="campagne-ouvrir">${t(l, 'campagne.continuer', { n: c.etape, total: REGLES.etapes })}</button>
       <button class="secondaire" data-a="campagne-abandonner" data-cle="campagne-abandonner" aria-label="${esc(t(l, 'campagne.abandonner.nom'))}">${t(l, 'campagne.abandonner')}</button></div>`
    : `${meneur}<h3>${t(l, 'recit.choix')}</h3><ul class="chemins">${RECITS.map(histoire).join('')}
      <li class="chemin" data-recit="libre"><h4>${t(l, 'recit.libre.nom')}</h4><p>${t(l, 'recit.libre.texte')}</p>${partir('libre', t(l, 'campagne.partir.nom', { n: partants.length }), partants.length > 0)}</li></ul>`
  return `<section class="campagne-carte"${ecran ? '' : ' aria-labelledby="t-campagne"'}>
    ${ecran ? '' : `<h2 id="t-campagne">${t(l, 'campagne.titre')}</h2>`}
    ${ecran ? '' : `<p>${t(l, 'campagne.intro')}</p>`}
    ${!ecran && !c && !partants.length ?`<p class="alerte">${t(l, 'campagne.partir.vide')}</p>` : ''}
    ${corps}
  </section>`
}

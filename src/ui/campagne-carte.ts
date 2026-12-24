import { REGLES } from '../moteur/campagne'
import { esc } from './html'
import type { Reglages } from './stockage'
import { t } from './textes'

/** La section « Campagne » de l'accueil. `pret` : le nombre de héros du groupe choisi qui peuvent combattre. */
export function carteCampagne(r: Reglages, pret: number): string {
  const l = r.langue
  const c = r.campagne
  const bouton = c
    ? `<button class="principal" data-a="campagne-ouvrir" data-cle="campagne-ouvrir">${t(l, 'campagne.continuer', { n: c.etape, total: REGLES.etapes })}</button>
       <button class="secondaire" data-a="campagne-abandonner" data-cle="campagne-abandonner" aria-label="${esc(t(l, 'campagne.abandonner.nom'))}">${t(l, 'campagne.abandonner')}</button>`
    : `<button class="principal" data-a="campagne-partir" data-cle="campagne-partir" aria-label="${esc(t(l, 'campagne.partir.nom', { n: Math.min(pret, REGLES.groupeMax) }))}" ${pret ? '' : 'disabled'}>${t(l, 'campagne.partir')}</button>`
  return `<section class="campagne-carte" aria-labelledby="t-campagne">
    <h2 id="t-campagne">${t(l, 'campagne.titre')}</h2>
    <p>${t(l, 'campagne.intro')}</p>
    <div class="actions">${bouton}</div>
    ${!c && !pret ? `<p class="alerte">${t(l, 'campagne.partir.vide')}</p>` : ''}
  </section>`
}

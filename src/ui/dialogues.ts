import type { Partie } from '../moteur/types'
import { esc } from './html'
import { attrLang, t, type Langue } from './textes'

/** Cadre du journal : le titre et le bouton suivent la langue, les lignes restent en français. */
export function vueJournal(p: Partie, langue: Langue = 'fr'): string {
  const l = attrLang(langue)
  return `<h2 id="titre-dialogue"${l}>${t(langue, 'combat.journal.titre')}</h2><ol class="journal">${p.journal.map((e) => (e.genre === 'manche' ? `<li class="manche">${esc(e.texte)}</li>` : `<li>${esc(e.texte)}${e.destin ? ` <small>Destin ${e.destin.tirees.join(' et ')}, total ${e.destin.total} contre ${e.destin.contre}.</small>` : ''}</li>`)).join('')}</ol><div class="actions"><button class="principal" data-a="fermer"${l}>${t(langue, 'fiche.fermer')}</button></div>`
}

export function confirmation(langue: Langue = 'fr'): string {
  const l = attrLang(langue)
  return `<h2 id="titre-dialogue"${l}>${t(langue, 'combat.quitter.titre')}</h2><p${l}>${t(langue, 'combat.quitter.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer"${l}>${t(langue, 'combat.quitter.continuer')}</button><button class="principal" data-a="quitter"${l}>${t(langue, 'combat.quitter')}</button></div>`
}

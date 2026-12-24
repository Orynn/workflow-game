import type { Evenement, Partie } from '../moteur/types'
import { balisesFr, esc } from './html'
import { attrLang, t, type Langue } from './textes'
import { texteEvenement } from './textes-journal'

/** Détail du destin sous une ligne : « Fate 12 and 7, total 14 against 13. » */
export const detailDestin = (d: NonNullable<Evenement['destin']>, langue: Langue) =>
  t(langue, 'combat.journal.destin', { tirees: d.tirees.join(t(langue, 'combat.journal.et')), total: d.total, contre: d.contre })

/**
 * Cadre du journal, dans la langue : les lignes viennent de la clé de chaque événement.
 * Un combat enregistré avant les clés garde ses lignes françaises, marquées `lang="fr"` en anglais.
 */
export function vueJournal(p: Partie, langue: Langue = 'fr'): string {
  const l = attrLang(langue)
  const ligne = (e: Evenement) => balisesFr(esc(texteEvenement(e, p, langue)), langue)
  // Une ligne sans clé est du français : elle ne porte pas `lang="en"`, seulement son `<span lang="fr">`.
  const attr = (e: Evenement) => (e.cle ? l : '')
  return `<h2 id="titre-dialogue"${l}>${t(langue, 'combat.journal.titre')}</h2><ol class="journal">${p.journal.map((e) => (e.genre === 'manche' ? `<li class="manche"${attr(e)}>${ligne(e)}</li>` : `<li${attr(e)}>${ligne(e)}${e.destin ? ` <small${l}>${detailDestin(e.destin, langue)}</small>` : ''}</li>`)).join('')}</ol><div class="actions"><button class="principal" data-a="fermer"${l}>${t(langue, 'fiche.fermer')}</button></div>`
}

/** Confirmation avant de quitter un combat. En campagne, « abandonner » compte comme une défaite, et la fenêtre le dit. */
export function confirmation(langue: Langue = 'fr', campagne = false): string {
  const l = attrLang(langue)
  if (campagne) return `<h2 id="titre-dialogue"${l}>${t(langue, 'campagne.combat.abandon.titre')}</h2><p${l}>${t(langue, 'campagne.combat.abandon.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer"${l}>${t(langue, 'combat.quitter.continuer')}</button><button class="principal" data-a="campagne-abandon-combat"${l}>${t(langue, 'campagne.combat.abandon.confirmer')}</button></div>`
  return `<h2 id="titre-dialogue"${l}>${t(langue, 'combat.quitter.titre')}</h2><p${l}>${t(langue, 'combat.quitter.texte')}</p><div class="actions"><button class="secondaire" data-a="fermer"${l}>${t(langue, 'combat.quitter.continuer')}</button><button class="principal" data-a="quitter"${l}>${t(langue, 'combat.quitter')}</button></div>`
}

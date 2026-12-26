import { ACTIONS_TOUCHES, toucheAffichee } from './clavier'
import { t, type Cle, type Langue } from './textes'
import { boutonTutoriel } from './tutoriel'

/** Sections des règles en bref : le nom de la section dans les clés `regles.<section>.*`, et le nombre de paragraphes. */
const SECTIONS: readonly [string, number][] = [
  ['manche', 1],
  ['meneur', 1],
  ['destin', 1],
  ['toucher', 1],
  ['sacrifice', 1],
  ['reactions', 2],
  ['rangs', 1],
  ['couvert', 1],
  ['zone', 1],
  ['piege', 3],
  ['sorts', 2],
  ['legendaires', 1],
  ['phases', 2],
  ['combos', 1],
  ['zero', 1],
  ['campagne', 2],
  ['doigt', 1],
  ['clavier', 1],
]

/** Les règles en bref, dans la langue choisie. Le contenu est le même dans les deux langues. */
export const vueRegles = (langue: Langue = 'fr', tutoriel = false) => {
  const cle = (s: string, suite: string) => `regles.${s}.${suite}` as Cle
  const touches = Object.fromEntries(ACTIONS_TOUCHES.map((a) => [a, toucheAffichee(a, langue)]))
  const section = ([nom, n]: readonly [string, number]) =>
    `<h3>${t(langue, cle(nom, 'titre'))}</h3>\n` +
    Array.from({ length: n }, (_, i) => {
      // Le dernier paragraphe du piège commence par une mention en gras (le piège des monstres).
      const gras = nom === 'piege' && i === 2 ? `<strong>${t(langue, cle(nom, 'monstres'))}</strong> ` : ''
      return `<p>${gras}${t(langue, cle(nom, `texte${i + 1}`), nom === 'clavier' ? touches : undefined)}</p>`
    }).join('\n')
  return `<h2 id="titre-dialogue">${t(langue, 'regles.titre')}</h2>
<div class="regles" lang="${langue}">
${SECTIONS.map(section).join('\n')}
</div><div class="actions">${tutoriel ? boutonTutoriel(langue) : ''}<button class="principal" data-a="fermer">${t(langue, 'regles.fermer')}</button></div>`
}

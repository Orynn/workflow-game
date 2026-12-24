// Le bloc « Image » d'une fiche ou d'un monstre : l'aperçu, les boutons et le texte qui dit que rien ne sort de l'appareil.
import { esc, imageDe, visage } from './html'
import type { Genre } from './images'
import { t, type Langue } from './textes'

/** Le cœur du bloc, refait après chaque changement. `nomIcone` : l'icône montrée tant qu'il n'y a pas d'image. */
export function interieurZoneImage(genre: Genre, id: string, nomIcone: string, l: Langue): string {
  const a = !!imageDe(genre, id)
  return `<span class="apercu-image">${visage(genre, id, nomIcone)}</span>
    <div class="zone-image-corps">
      <div class="boutons-image"><button type="button" class="secondaire" data-a="image-choisir" data-cle="image-choisir">${t(l, a ? 'image.changer' : 'image.choisir')}</button>${a ? `<button type="button" class="secondaire" data-a="image-enlever" data-cle="image-enlever">${t(l, 'image.enlever')}</button>` : ''}</div>
      <p class="aide-image">${t(l, 'image.aide')}</p>
      <p class="statut-image" role="status"></p>
    </div>`
}

/** Le bloc entier. Il garde de quoi se refaire dans ses attributs `data-`. */
export const zoneImage = (genre: Genre, id: string, nomIcone: string, l: Langue) =>
  `<div class="zone-image" id="zone-image" data-genre="${genre}" data-id="${esc(id)}" data-icone="${esc(nomIcone)}" lang="${l}">${interieurZoneImage(genre, id, nomIcone, l)}</div>`

/** Le bouton qui ouvre le dialogue d'image d'un type de monstre (liste de la rencontre libre, examen). `nom` : texte brut. */
export const boutonImage = (genre: Genre, id: string, nom: string, l: Langue) =>
  `<button type="button" class="lien" data-a="image-ouvrir" data-genre="${genre}" data-id="${esc(id)}" data-cle="image-${genre}-${esc(id)}" aria-label="${esc(t(l, 'image.bouton.nom', { nom }))}">${t(l, 'image.bouton')}</button>`

/** Le dialogue d'image d'un type de monstre. `nom` : texte brut. */
export const vueDialogueImage = (genre: Genre, id: string, nom: string, nomIcone: string, l: Langue) =>
  `<h2 id="titre-dialogue">${esc(t(l, 'image.titreNom', { nom }))}</h2>${zoneImage(genre, id, nomIcone, l)}
  <div class="actions"><button type="button" class="principal" data-a="fermer">${t(l, 'cadrage.fermer')}</button></div>`

/** Le cadrage : aperçu carré, zoom, valider et annuler. Les boutons n'ont pas de `data-a` : `cadrage.ts` les branche lui-même. */
export const vueCadrage = (l: Langue) => `<div class="cadrage" role="group" aria-labelledby="cadrage-titre">
  <h3 id="cadrage-titre">${t(l, 'cadrage.titre')}</h3>
  <div class="cadrage-apercu" tabindex="0" role="group" aria-label="${esc(t(l, 'cadrage.aria'))}" aria-describedby="cadrage-aide"><canvas width="256" height="256"></canvas></div>
  <p id="cadrage-aide">${t(l, 'cadrage.aide')}</p>
  <div class="cadrage-zoom"><button type="button" class="secondaire" data-cadrage="moins" aria-label="${esc(t(l, 'cadrage.zoom.moins'))}">−</button><input type="range" min="1" max="4" step="0.05" value="1" aria-label="${esc(t(l, 'cadrage.zoom'))}" data-cadrage="zoom"><button type="button" class="secondaire" data-cadrage="plus" aria-label="${esc(t(l, 'cadrage.zoom.plus'))}">+</button></div>
  <div class="actions"><button type="button" class="secondaire" data-cadrage="annuler">${t(l, 'cadrage.annuler')}</button><button type="button" class="principal" data-cadrage="valider">${t(l, 'cadrage.valider')}</button></div>
</div>`

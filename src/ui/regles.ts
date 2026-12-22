export const vueRegles = () => `<h2 id="titre-dialogue">Règles en bref</h2>
<div class="regles">
<h3>Une manche</h3>
<p>Les monstres annoncent leurs coups. Vous jouez vos héros dans l’ordre que vous voulez, puis vous finissez la manche et les monstres agissent. Chaque héros a une action, une action bonus, un déplacement et une réaction. Il pioche 2 cartes par manche, 7 en main au maximum.</p>
<h3>Le destin remplace le dé</h3>
<p>Chaque camp a un paquet de 20 cartes numérotées de 1 à 20, remélangé quand il est vide. Après trois mauvais tirages, les bonnes cartes sont encore dans la pioche : la chance affichée en tient compte. Avec l’avantage, on tire deux cartes et on garde la meilleure ; avec un désavantage, la pire.</p>
<h3>Toucher</h3>
<p>Carte du destin + bonus d’attaque, contre la classe d’armure (CA). Égal ou plus : touché. Jusqu’à 5 de moins : effleuré, moitié des dégâts. Un 20 (ou un 19 pour les armes du guerrier dès le niveau 3) est un critique : la part de dés est doublée. Un 1 rate toujours. En mêlée, toucher un ennemi endormi est toujours un critique.</p>
<h3>Sacrifier des cartes</h3>
<p>Une attaque ou un sort choisi, vous pouvez sacrifier jusqu’à 2 autres cartes de la main : +3 chacune.</p>
<h3>Réactions</h3>
<p>Quand un coup porte et qu’une carte de réaction peut servir, le jeu vous demande quoi faire. Le bouton « Réactions auto » laisse un héros réagir seul : il joue la carte si elle épargne au moins 3 PV, ou 5 PV si elle dépense un sort, et toujours si elle évite une chute à 0 PV. Sinon il encaisse et garde sa carte.</p>
<h3>Avant et arrière</h3>
<p>La mêlée part de l’avant et frappe l’avant adverse ; si l’avant est vide, elle atteint l’arrière. Tirer depuis l’avant face à un ennemi au contact donne un désavantage. Reculer expose à une attaque d’opportunité.</p>
<h3>Sorts</h3>
<p>Un sort dépense un emplacement de son niveau, ou du niveau supérieur s’il n’en reste plus. Un seul sort de concentration à la fois ; une blessure peut le rompre. Un sort de zone touche la cible et deux voisins.</p>
<h3>À 0 PV</h3>
<p>Le héros tire une carte à chaque manche : 10 ou plus est un succès. Trois succès, il est stable ; trois échecs, il meurt. Un soin le relève aussitôt, et il peut encore agir.</p>
</div><div class="actions"><button class="principal" data-a="fermer">Fermer</button></div>`

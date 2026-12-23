export const vueRegles = () => `<h2 id="titre-dialogue">Règles en bref</h2>
<div class="regles">
<h3>Une manche</h3>
<p>Les monstres annoncent leurs coups. Vous jouez vos héros dans l’ordre que vous voulez, puis vous finissez la manche et les monstres agissent. Chaque héros a une action, une action bonus, un déplacement et une réaction. Il pioche 2 cartes par manche, 7 en main au maximum. S’il reste une action à un héros, le jeu demande confirmation avant de finir la manche.</p>
<h3>Le destin remplace le dé</h3>
<p>Chaque camp a un paquet de 20 cartes numérotées de 1 à 20, remélangé quand il est vide. Après trois mauvais tirages, les bonnes cartes sont encore dans la pioche : la chance affichée en tient compte. Avec l’avantage, on tire deux cartes et on garde la meilleure ; avec un désavantage, la pire.</p>
<h3>Toucher</h3>
<p>Carte du destin + bonus d’attaque, contre la classe d’armure (CA). Égal ou plus : touché. Jusqu’à 5 de moins : effleuré, moitié des dégâts. Un 20 (ou un 19 pour les armes du guerrier dès le niveau 3, un 18 dès le niveau 15) est un critique : la part de dés est doublée. Un 1 rate toujours. En mêlée, toucher un ennemi endormi ou paralysé est toujours un critique.</p>
<h3>Sacrifier des cartes</h3>
<p>Une attaque ou un sort choisi, vous pouvez sacrifier jusqu’à 2 autres cartes de la main : +3 chacune.</p>
<h3>Réactions</h3>
<p>Quand un coup porte et qu’une carte de réaction peut servir, le jeu vous demande quoi faire. Le bouton « Réactions auto » laisse un héros réagir seul : il joue la carte si elle épargne au moins 5 % des PV maximum de la cible (3 PV au minimum), ou 8 % si elle dépense un sort (5 PV au minimum), et toujours si elle évite une chute à 0 PV. Sinon il encaisse et garde sa carte.</p>
<p>Quand un monstre lance un sort, une carte comme Contresort peut l’arrêter avant qu’il parte.</p>
<h3>Avant et arrière</h3>
<p>La mêlée part de l’avant et frappe l’avant adverse ; si l’avant est vide, elle atteint l’arrière. Tirer depuis l’avant face à un ennemi au contact donne un désavantage. Reculer expose à une attaque d’opportunité.</p>
<h3>Couvert</h3>
<p>Au début d’un combat, un rang peut avoir un couvert (muret, rochers, arbres, tonneaux). L’étiquette du rang le dit. Les héros et les monstres de ce rang ont +2 à la classe d’armure contre les attaques à distance et les sorts d’attaque qui visent une seule cible. Aucun effet contre la mêlée, les souffles et les sorts de zone. L’aperçu des chances de toucher en tient compte. Dans une rencontre libre, le jeu tire un couvert au hasard, ou aucun.</p>
<h3>Zone dangereuse</h3>
<p>Un rang peut aussi être en feu, couvert de braises ou de ronces. L’étiquette du rang le dit. À la fin de chaque manche, chaque héros et chaque monstre de ce rang perd quelques PV (1d6 de feu, ou 1d4 pour les ronces), un jet pour chacun ; les résistances et les immunités comptent. La zone appartient au rang, pas au combattant : un héros qui change de rang quitte la zone ou y entre. Dans une rencontre libre, le jeu en tire parfois une au hasard, et elle se déplace : après ses dégâts, à la fin de chaque manche, elle passe à l’autre rang du même camp (de l’avant à l’arrière, puis inversement). L’étiquette suit la zone et le journal le dit ; rejouer le combat la remet à son rang de départ.</p>
<h3>Piège caché</h3>
<p>Parfois, un rang de votre groupe cache une fosse, et le jeu ne dit pas lequel. Le premier héros qui change de rang pour arriver sur ce rang y tombe : il perd 2d6 PV (les résistances comptent), une seule fois, puis le piège disparaît et le journal le raconte. Un héros qui reste à son rang ne risque rien. Rejouer le combat remet le même piège, caché de nouveau.</p>
<p>Un héros peut dépenser son action pour fouiller l’avant ou l’arrière du groupe : il pioche une carte du destin et ajoute sa Sagesse. À 12 ou plus, il trouve le piège s’il est sur ce rang et le désamorce : il disparaît sans blesser personne. Sinon le journal dit seulement « rien trouvé », sans dire si le piège est ailleurs ou si le jet a échoué. Fouiller un combat sans piège reste permis, mais l’action est perdue.</p>
<p><strong>Piège des monstres.</strong> Un rang des monstres peut aussi cacher une fosse, invisible pour vous. Le premier monstre qui change de rang pour y arriver y tombe : il perd 2d6 PV (les résistances comptent), une seule fois, puis le piège disparaît et le journal le raconte. Un monstre qui reste à son rang ne déclenche rien. Les monstres ne changent de rang que s’il y a une fosse de leur côté : à l’avant, un monstre de l’arrière qui frappe au contact avance ; à l’arrière, un monstre de l’avant qui a perdu la moitié de ses PV recule. Rien ne vous dit où elle est avant qu’elle serve.</p>
<h3>Sorts</h3>
<p>Un sort dépense un emplacement de son niveau, ou d’un niveau supérieur. Quand un sort gagne à être lancé plus haut, choisissez son niveau au-dessus de vos cartes. Un seul sort de concentration à la fois ; une blessure peut le rompre. Un sort de zone touche la cible et ses voisins : la carte dit combien.</p>
<p>Sur la fiche d’un lanceur de sorts, choisissez les sorts qui deviennent des cartes. Certains sorts restent en main une fois lancés : tant que la concentration tient, ils se rejouent sans dépenser d’emplacement. D’autres recommencent seuls au début de chaque manche. Les PV temporaires encaissent les dégâts en premier et ne se cumulent pas.</p>
<h3>Monstres légendaires</h3>
<p>Dès le niveau 11, certains monstres frappent plusieurs fois par manche et peuvent refuser d’office un effet (sommeil, paralysie, etc.) quelques fois par combat. Touchez un monstre sans carte choisie pour voir ses attaques, ses résistances et ses volontés restantes.</p>
<h3>À 0 PV</h3>
<p>Le héros tire une carte à chaque manche : 10 ou plus est un succès. Trois succès, il est stable ; trois échecs, il meurt. Un soin le relève aussitôt, et il peut encore agir.</p>
</div><div class="actions"><button class="principal" data-a="fermer">Fermer</button></div>`

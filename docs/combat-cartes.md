# Combat à cartes : règles et conception (version 1)

## Besoin
Remplacer le système de combat d'un jeu de rôle compatible 5E (règles 5.5) par un jeu de cartes, sous forme de jeu vidéo. Le reste de la partie (exploration, dialogues, montée de niveau) ne change pas.

Choix faits faute de précision, faciles à revoir :
- jeu dans le navigateur, sans serveur ni compte ;
- un écran partagé, le groupe contre des monstres joués par l'ordinateur ;
- personnages de niveau 1 à 4, quatre classes, neuf profils de monstres.

## Règles

### Ce qui vient de la fiche
On recopie la classe, le niveau, la classe d'armure (CA), les points de vie (PV), les modificateurs et les emplacements de sorts restants. Le bonus de maîtrise (+2), les sauvegardes maîtrisées et le nombre maximal d'emplacements se déduisent de la classe et du niveau. À la fin du combat, les PV et emplacements restants reviennent sur la fiche.

### Import d'une feuille PDF
Le jeu lit les champs remplis d'un PDF, sur l'appareil et sans rien envoyer : export D&D Beyond d'abord, et les feuilles 5.5 remplissables dont les champs ont un nom reconnu (anglais ou français). Une feuille scannée, imprimée ou aplatie est refusée avec la raison.

Avant l'ajout, un écran montre les valeurs lues, toutes modifiables, celles qui n'ont pas été trouvées, celles qui ont été adaptées et ce qui est laissé de côté :
- une classe absente du jeu prend les cartes de la plus proche (barbare et paladin : guerrier ; rôdeur et moine : roublard ; barde et druide : clerc ; ensorceleur et occultiste : magicien), avec sa propre caractéristique d'attaque pour les lanceurs ;
- un personnage multiclassé garde sa classe principale et son niveau total ;
- un niveau supérieur à 4 est ramené à 4, avec les PV moyens de ce niveau pour sa Constitution et la même part de blessures ;
- des PV actuels vides ou à 0 valent le maximum ;
- sous-classe, dons, compétences, équipement et sorts sans carte ne sont pas repris.

Le camp garde 24 personnages, dont plusieurs de la même classe ; 4 au plus partent au combat.

### Ce que les cartes remplacent
| Règle d'origine | Dans ce jeu |
|---|---|
| Dé à 20 faces | Paquet du destin : 20 cartes numérotées de 1 à 20, une pioche par camp, mélangée quand elle est vide. La malchance finit donc par se compenser, et la chance de toucher affichée est exacte. |
| Avantage / désavantage | Piocher deux cartes, garder la meilleure / la pire. S'annulent entre eux. |
| Initiative | Les monstres annoncent leur intention, le groupe joue dans l'ordre qu'il veut, puis les monstres agissent. |
| Grille | Deux rangs par camp : avant et arrière. |
| Dés de dégâts | Valeur moyenne, arrondie à l'inférieur. |

### Déroulé d'une manche
1. Chaque héros pioche 2 cartes (4 de plus au premier tour, main de 7 au maximum). Chaque monstre annonce son attaque et sa cible.
2. Chaque héros dispose d'une action, d'une action bonus, d'un déplacement et d'une réaction. Une carte consomme l'une d'elles. Sans carte utile, l'attaque de base et l'esquive restent toujours possibles (une action).
3. Les monstres agissent. Quand un coup porte, le jeu propose les cartes de réaction utilisables.

### Attaque
Carte du destin + bonus d'attaque + effort, contre la CA :
- 20 naturel : critique, la part « dés » des dégâts est doublée (19 ou 20 pour les armes du guerrier dès le niveau 3) ;
- total ≥ CA : touche ;
- total de CA − 5 à CA − 1 : effleure, moitié des dégâts et aucun effet secondaire ;
- en dessous, ou 1 naturel : raté.

En mêlée, toucher une cible endormie est toujours un critique.

**Effort** : avant une attaque ou un sort à sauvegarde, défausser jusqu'à 2 autres cartes de sa main, +3 chacune (au jet ou au DD). Une carte inutile n'est donc jamais perdue.

### Réactions automatiques
Réglage par héros, désactivé au départ et modifiable à tout moment, y compris quand le jeu demande une réaction. Un héros en automatique :
- joue une carte qui épargne au moins 3 PV, ou 5 PV si elle dépense un sort ;
- joue toujours une carte qui évite une chute à 0 PV ;
- ne dépense un emplacement de niveau supérieur à celui du sort que pour éviter une chute ;
- à choix égal, préfère la carte sans sort, puis celle qui réduit le plus les dégâts ;
- sinon encaisse et garde sa carte.

Si un héros en manuel peut aussi réagir et qu'aucun héros en automatique ne le fait, le jeu demande.

### Sauvegarde
La cible pioche une carte du destin et ajoute son modificateur, contre le DD (degré de difficulté) du lanceur.

### Rangs
- Une attaque de mêlée se fait depuis l'avant et vise l'avant adverse. Si l'avant adverse est vide, elle atteint l'arrière.
- Une attaque à distance vise n'importe qui, avec désavantage si le tireur est à l'avant face à un ennemi à l'avant.
- Reculer de l'avant à l'arrière provoque une attaque d'opportunité d'un monstre de l'avant (un monstre n'en fait qu'une par manche).
- Une intention dont la cible n'est plus atteignable se reporte sur une autre cible.

### Magie
Un sort de zone touche la cible et jusqu'à deux voisins du même rang.

Un sort dépense un emplacement de son niveau, ou à défaut d'un niveau supérieur. Un seul sort de concentration à la fois ; chaque blessure demande une sauvegarde de Constitution (DD 10 ou moitié des dégâts).

### À 0 PV
Le héros est inconscient et tire une carte du destin au début de chaque manche : 10 ou plus, un succès ; moins, un échec. Trois succès : stable. Trois échecs : mort. Un 20 le relève avec 1 PV, un 1 compte double. Un soin le relève ; il dispose alors de ses actions pour la manche. Défaite quand plus aucun héros n'est debout.

La mort est annoncée en fin de combat, mais la fiche garde seulement 0 PV : ramener ou non le personnage reste une décision du meneur.

## Critères d'acceptation
1. On compose un groupe de 1 à 4 héros et on modifie chaque fiche ; les saisies hors limites sont ramenées dans les bornes.
2. On choisit une rencontre prête ou on compose la sienne (1 à 8 monstres), avec sa difficulté estimée.
3. Le paquet du destin contient chaque valeur de 1 à 20 exactement une fois entre deux mélanges.
4. Une action, une action bonus, une réaction, un déplacement par manche et par héros, jamais plus (sauf carte Fougue).
5. La probabilité affichée est la probabilité réelle, calculée sur les cartes restantes.
6. Une action interdite est refusée avec une raison lisible et ne modifie pas la partie.
7. Le jeu s'arrête pour proposer une réaction seulement si une carte est jouable par un héros qui n'est pas en réactions automatiques.
8. Une même graine et les mêmes actions donnent la même partie.
9. Toute partie se termine : victoire ou défaite.
10. PV et emplacements restants sont reportés sur les fiches ; un repos long les rend.
11. Importer une feuille remplit la fiche sans rien ajouter avant validation ; le joueur voit ce qui manque, ce qui a changé et ce qui est laissé de côté.
12. Jouable à la souris, au doigt et au clavier, dès 360 px de large.

Cas limites : pioche du destin vide au milieu d'un avantage ; paquet d'un héros vide ; soin d'un héros inconscient ; mort de la cible pendant une attaque multiple ; cible tombée avant le tour du monstre ; concentration rompue par la chute du lanceur ; dernier héros abattu par une attaque d'opportunité.

## Architecture
- `src/moteur/` : règles pures en TypeScript, sans affichage. `agir(etat, action)` renvoie un nouvel état ; le hasard vient d'une graine stockée dans l'état. Les cartes et les monstres sont des données (`cartes.ts`, `monstres.ts`).
- `src/moteur/reflexes.ts` : choix des réactions automatiques, appliqué par-dessus le moteur.
- `src/import/` : `pdf.ts` extrait les champs du PDF avec pdf.js, `feuille.ts` les traduit en fiche avec son compte rendu.
- `src/ui/` : affichage HTML, qui ne fait que lire l'état et envoyer des actions.
- `src/moteur/ia.ts` : joueur automatique, utilisé par les tests et l'équilibrage.
- `npm run build` produit un seul fichier `dist/index.html`, jouable hors ligne.

## Hors version 1
Classes restantes, niveaux 5 et plus, multijoueur en ligne, initiative individuelle, terrain, objets magiques, résistances aux armes, création de cartes dans l'interface.

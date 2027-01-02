# Combat à cartes : règles et conception (version 1)

## Besoin
Remplacer le système de combat d'un jeu de rôle compatible 5E (règles 5.5) par un jeu de cartes, sous forme de jeu vidéo. Le reste de la partie (exploration, dialogues, montée de niveau) ne change pas.

Choix faits faute de précision, faciles à revoir :
- jeu dans le navigateur, sans serveur ni compte ;
- un écran partagé, le groupe contre des monstres joués par l'ordinateur ;
- personnages de niveau 1 à 20, les douze classes et les 331 monstres du SRD.

## Règles

### Ce qui vient de la fiche
Le créateur de héros la remplit, ou on recopie la classe, le niveau, l'espèce, l'historique, les dons, l'équipement, la classe d'armure (CA), les points de vie (PV), les modificateurs et les emplacements de sorts restants. Le bonus de maîtrise (+2 à +6), les sauvegardes maîtrisées et le nombre maximal d'emplacements se déduisent de la classe et du niveau. À la fin du combat, les PV et emplacements restants reviennent sur la fiche.

### Import d'une feuille PDF
Le jeu lit les champs remplis d'un PDF, sur l'appareil et sans rien envoyer : export D&D Beyond d'abord, et les feuilles 5.5 remplissables dont les champs ont un nom reconnu (anglais ou français). Une feuille scannée, imprimée ou aplatie est refusée avec la raison.

Avant l'ajout, un écran montre les valeurs lues, toutes modifiables, celles qui n'ont pas été trouvées, celles qui ont été adaptées et ce qui est laissé de côté :
- chaque classe a la sous-classe du SRD, la seule qu'il contient ; une autre sous-classe est signalée et remplacée ;
- un personnage multiclassé garde sa classe principale et son niveau total ;
- un niveau supérieur à 20 est ramené à 20, avec les PV moyens de ce niveau pour sa Constitution et la même part de blessures ;
- des PV actuels vides ou à 0 valent le maximum ;
- les sorts marqués comme préparés sur la feuille deviennent les cartes du paquet ; s'il y en a moins de 6 qui servent au combat, le jeu ajoute parmi les autres sorts de la feuille ceux qu'il conseille à la classe. Le joueur peut changer ce choix ;
- espèce, historique et dons du SRD sont repris. Une lignée absente de la feuille (« Elf » sans plus) est remplacée par la première de la liste, et l'écran le dit ;
- la première arme de la liste, sa magie, l'armure qui explique le mieux la CA, le bouclier et les objets du SRD sont repris, avec leur nombre. La CA reste celle de la feuille ;
- compétences et objets sans usage en combat ne sont pas repris.

La feuille est aussi comparée au SRD 5.2.1. Rien n'est refusé : le joueur est prévenu et peut continuer.
- **Noms** : classe, sous-classe, espèce, historique, dons, sorts et objets (armes comprises) sont dits présents ou « pas dans le SRD ». Un objet est reconnu sans tenir compte de l'ordre des mots ni du pluriel, et une arme ou une armure l'est aussi avec un ajout magique du SRD (« +1 Longsword »). Une faute de frappe n'est pas corrigée.
- **Valeurs** : bonus de maîtrise, sauvegardes de la classe, PV possibles pour la classe et la Constitution, niveau des sorts. Ce qui ne colle pas est affiché sous « À vérifier ». Les PV et les sorts d'un personnage multiclassé ne sont comparés que si toutes ses classes sont dans le SRD.

Limites : les noms sont en anglais, comme dans l'export (en français, seulement classes, espèces, historiques et sorts qui ont une carte). Quelques sorts et objets que le SRD a renommés sont dits absents sous leur nom d'origine.

Les données viennent de 5etools, réduit par `npm run srd -- <dossier data de 5etools>` aux entrées marquées comme faisant partie du SRD 5.2.1 : les autres livres ne sont pas dans ce dépôt. Le texte français, lui, vient du PDF officiel (voir « Consulter le SRD »).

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
- 20 naturel : critique, la part « dés » des dégâts est doublée (dès 19 pour les armes du guerrier au niveau 3, dès 18 au niveau 15) ;
- total ≥ CA : touche ;
- total de CA − 5 à CA − 1 : effleure, moitié des dégâts et aucun effet secondaire ;
- en dessous, ou 1 naturel : raté.

En mêlée, toucher une cible endormie ou paralysée est toujours un critique.

**Effort** : avant une attaque ou un sort à sauvegarde, défausser jusqu'à 2 autres cartes de sa main, +3 chacune (au jet ou au DD). Une carte inutile n'est donc jamais perdue.

### Réactions automatiques
Réglage par héros, désactivé au départ et modifiable à tout moment, y compris quand le jeu demande une réaction. Un héros en automatique :
- joue une carte qui épargne au moins 5 % des PV maximum de la cible (3 PV au minimum), ou 8 % si elle dépense un sort (5 PV au minimum) ;
- joue toujours une carte qui évite une chute à 0 PV ;
- ne dépense un emplacement de niveau supérieur à celui du sort que pour éviter une chute ;
- joue une riposte gratuite (Représailles) quand il n'a pas mieux ;
- à choix égal, préfère la carte sans sort, puis celle qui réduit le plus les dégâts ;
- sinon encaisse et garde sa carte.

Si un héros en manuel peut aussi réagir et qu'aucun héros en automatique ne le fait, le jeu demande.

### Sauvegarde
La cible pioche une carte du destin et ajoute son modificateur, contre le DD (degré de difficulté) du lanceur. Un monstre endormi, fasciné, entravé, paralysé ou aveuglé par une sauvegarde ratée la retente à la fin de chacun de ses tours, quand la carte le dit.

### Rangs
- Une attaque de mêlée se fait depuis l'avant et vise l'avant adverse. Si l'avant adverse est vide, elle atteint l'arrière.
- Une attaque à distance vise n'importe qui, avec désavantage si le tireur est à l'avant face à un ennemi à l'avant.
- Reculer de l'avant à l'arrière provoque une attaque d'opportunité d'un monstre de l'avant (un monstre n'en fait qu'une par manche).
- Une intention dont la cible n'est plus atteignable se reporte sur une autre cible.

### Couvert
Ticket #2 : une première touche de terrain, sans zones dangereuses ni pièges.

**Besoin reformulé.** Au début d'un combat, un rang peut avoir un couvert (muret, rochers, arbres, tonneaux). Un héros ou un monstre derrière un couvert est plus difficile à toucher à distance ou par un sort qui vise une seule cible. Le jeu montre quel rang a un couvert et ce que ça change.

**Hypothèses** (lecture la plus probable, faciles à revoir) :
- le couvert donne **+2 à la CA** du rang, comme l'abri partiel du SRD (sans son bonus aux sauvegardes de Dextérité), valable pour tous ses occupants, des deux camps ;
- il joue contre les attaques à distance et les sorts d'attaque à cible unique. Il ne joue ni contre la mêlée (y compris l'attaque d'opportunité), ni contre les souffles et les sorts à sauvegarde, ni contre les sorts de zone ;
- un seul couvert au plus par rang, fixé au début du combat : il ne bouge pas, ne se détruit pas et ne se déplace pas avec un héros qui change de rang (c'est le rang qui l'a, pas le combattant) ;
- une rencontre prête décide de son terrain. « Le camp des bandits » (4 niveaux, de 1 à 17) met des tonneaux à l'arrière des monstres, et toujours au moins un combattant de mêlée à l'avant : sans lui, la mêlée atteindrait l'arrière et le couvert ne protégerait de rien ; les autres rencontres prêtes n'ont aucun couvert ;
- en rencontre libre, une chance sur trois de n'avoir aucun couvert, sinon un couvert de nature tirée au sort sur l'un des quatre rangs ;
- « Rejouer ce combat » garde le même terrain.

**Hors périmètre** : zones dangereuses, pièges, couvert détruit ou à choisir, abri supérieur (+5), couvert qui dépend de la taille.

**Cas limites** : rang vide ; héros qui passe d'un rang à l'autre (il prend le couvert du rang où il arrive) ; attaque à distance d'un héros à l'avant contre un monstre à couvert (désavantage et couvert se cumulent) ; carte de réaction qui ajoute à la CA (le couvert compte aussi pour savoir si elle change l'issue) ; combat enregistré avant le terrain (à découvert) ; sauvegarde abîmée (couverts inconnus ignorés).

**Conception.** `src/moteur/terrain.ts` : les couverts, `Terrain` (couvert de chaque rang de chaque camp), `bonusCouvert`, `terrainAuHasard` et les textes. `Partie.terrain` est optionnel. `caContre(partie, cible, vise)` ajoute le bonus à `caActuelle` ; il sert à l'aperçu (`apercu.couvert`), au jet d'un héros, au jet d'un monstre et aux deux endroits où une réaction compare la CA (`attaquer`, `contexteMonstre` et suivants, `issueReaction`). Un tir ou sort à cible unique est `!melee && !carte.zone` pour un héros, et `type === 'distance'` pour un monstre. L'interface étiquette le rang (`couvert|camp|rang`), ajoute « couvert : CA +2 » dans les chances affichées et le dit dans les règles en bref et à l'accueil. `Reglages.depart.terrain` sert à rejouer.

### Zone dangereuse
Ticket #6 : une première zone dangereuse, sur un rang.

**Besoin reformulé.** Au début d'un combat, un rang peut brûler ou être couvert de ronces ou de braises. À la fin de chaque manche, quiconque se trouve sur ce rang, héros ou monstre, subit quelques dégâts. Comme le couvert, la zone est fixée au départ, ne bouge pas et appartient au rang, pas au combattant. Le jeu montre quel rang est dangereux et ce que ça fait.

**Hypothèses** (lecture la plus probable, faciles à revoir) :
- « fin de chaque tour » = fin de la manche, après les attaques des monstres et avant la manche suivante (le jeu joue tous les héros ensemble, puis tous les monstres) ;
- trois zones : feu et braises (1d6 de feu), ronces (1d4 perforants, type `arme`) ; un jet par combattant ; les résistances et immunités comptent (un géant du feu ne souffre pas) ;
- les héros sont blessés d'abord, puis les monstres ; un combattant à terre ou vaincu (ou un monstre banni) n'est pas touché ; la zone peut mettre à terre ou achever, et le combat se termine alors normalement ;
- une zone au plus par rang, qui peut s'ajouter à un couvert ; elle ne se détruit pas et ne se déplace pas ;
- en rencontre libre, une chance sur quatre d'avoir une zone, sur un des quatre rangs, en plus du tirage du couvert (les couverts tirés pour une graine ne changent pas) ; les rencontres prêtes n'en ont pas (leur équilibre ne bouge pas) ;
- « Rejouer ce combat » garde la même zone.

**Hors périmètre** : pièges cachés, zones qui se déplacent ou s'agrandissent, zone éteinte, dégâts dès l'entrée sur le rang, zone qui dépend de la taille.

**Cas limites** : rang vide ; héros qui change de rang (il quitte la zone ou y entre, la zone est évaluée à la fin de la manche) ; héros ou monstre à 0 PV ; dernier ennemi ou dernier héros tué par la zone ; immunité ; combat enregistré avant les zones (aucune zone) ; sauvegarde abîmée (zones inconnues ignorées).

#### Zone qui bouge
Ticket #16 : la zone passe d'un rang à l'autre.

**Besoin reformulé.** La zone ne reste plus sur le même rang : à la fin de chaque manche, après ses dégâts, elle passe à l'autre rang du même camp (avant → arrière → avant…). Il y a toujours une seule zone. Le joueur voit où elle est (l'étiquette suit), le journal dit qu'elle a changé de rang, les règles en bref et l'accueil l'expliquent. Rejouer remet la zone à son rang de départ ; un combat enregistré avec une zone fixe continue de marcher.

**Critères d'acceptation.**
1. À la fin de la manche, les occupants du rang de la zone subissent les dégâts, puis la zone passe à l'autre rang du même camp ; la manche suivante, ce sont les occupants de ce rang.
2. La zone ne change jamais de camp et reste unique.
3. L'étiquette du rang, l'infobulle et la description du rang (aria) suivent la zone.
4. Le journal note « … : la zone passe à l'avant/à l'arrière du groupe/des monstres » après les dégâts, avant la manche suivante.
5. Les règles en bref, l'infobulle du terrain et l'accueil disent qu'elle se déplace.
6. Rejouer : la zone repart de son rang de départ.
7. Une zone fixe (terrain sans `dangerMobile`, donc toute sauvegarde ancienne) ne bouge pas.

**Hypothèses.** Toutes les zones tirées au sort en rencontre libre sont mobiles ; les rencontres prêtes n'ont toujours pas de zone. Le tirage au sort ne change pas (une graine garde son terrain). Si le combat se termine pendant les dégâts de zone, elle ne bouge pas.

**Hors périmètre** : plusieurs zones, déplacement aléatoire ou choisi, zone qui change de camp, zone qui grandit.

**Conception.** `Terrain.dangerMobile` (drapeau, relu par `lireTerrain`) distingue la zone mobile de la zone fixe. `deplacerZone(terrain)` (`terrain.ts`) déplace la zone ; `finManche` l'appelle après les dégâts et écrit la ligne de journal. `Partie.terrain` est une copie : `Reglages.depart.terrain` garde le rang de départ pour rejouer. Tests : `tests/zones.test.ts`, bloc « zone mobile ».

**Conception.** `Terrain` reçoit une clé `danger`, de même forme que le couvert (`danger.monstres.arriere = 'feu'`), ce qui fait suivre la zone à `Partie.terrain`, aux rencontres, à la sauvegarde et au rejeu sans autre changement. `src/moteur/terrain.ts` : `ZONES`, `zoneDe`, `textDegatsZone`, `effetZone`, `terrainAuHasard` (tirage de la zone après celui du couvert), `decrireTerrain`. `src/moteur/combat.ts` : `finManche` est appelée par `derouler` quand les coups des monstres sont tous résolus, avant `debutManche`. Les dés viennent de la graine de la partie. Interface : étiquette `zone|camp|rang` sur le rang (focalisable, avec infobulle), aria-label du rang, bordure rouge, paragraphe dans les règles en bref, phrase d'accueil. `lireTerrain` relit `danger`. Tests : `tests/zones.test.ts`.

### Piège caché
Ticket #8 : un premier piège caché, sur un rang du groupe.

**Besoin reformulé.** Au début d'un combat, un rang du groupe (avant ou arrière) peut cacher une fosse que le joueur ne voit pas. Le premier héros qui change de rang pour arriver sur ce rang la déclenche : il perd 2d6 PV, une seule fois, puis le piège disparaît. Le journal raconte ce qui s'est passé.

**Critères d'acceptation.**
1. Un héros qui arrive par un changement de rang sur le rang piégé perd 2d6 PV (de 2 à 12) et le journal le dit.
2. Le piège ne se déclenche qu'une fois : ensuite il n'existe plus, aucun autre héros n'est touché.
3. Un héros qui reste à son rang ne déclenche rien ; un combat sans piège se joue comme avant.
4. Rien n'indique le piège avant qu'il se déclenche (accueil, rangs, infobulles, règles : seulement une explication générale).
5. Au plus un piège par combat ; il peut s'ajouter à un couvert ou à une zone.
6. Rejouer le combat garde le même piège, de nouveau caché ; la sauvegarde le garde ; un combat enregistré avant le piège n'en a pas.

**Hypothèses.** Dégâts contondants (résistances et immunités comptent, 0 dégât si immunisé : le piège est quand même utilisé) ; le piège se déclenche avant l'attaque d'opportunité d'un monstre, et un héros mis à terre par la fosse n'est plus frappé ; en rencontre libre, une chance sur cinq d'avoir un piège, sur l'un des deux rangs du groupe (tirage après ceux du couvert et de la zone : une graine garde son terrain) ; les rencontres prêtes n'en ont pas.

**Hors périmètre** (la détection et le désamorçage sont venus avec le ticket #10) : piège côté monstres, plusieurs pièges, autre façon d'arriver sur un rang (déplacement forcé).

**Cas limites** : piège sur le rang quitté (rien) ; héros seul tué par la fosse (défaite) ; immunité ; sauvegarde abîmée (piège inconnu ignoré) ; partie sans terrain.

**Conception.** `Terrain.piege?: Rang` (rang du groupe), donc il suit `Partie.terrain`, la sauvegarde et le rejeu (`Reglages.depart.terrain` garde l'original, la partie travaille sur une copie où le piège est effacé au déclenchement). `terrain.ts` : `PIEGE` (2d6 contondants) et le tirage dans `terrainAuHasard`. `combat.ts` : `declencherPiege`, appelée par l'action `rang` et par les deux cartes qui changent de rang (Bond instinctif, bottes de vitesse), relevées par la relecture. `lireTerrain` relit `piege`. `decrireTerrain` ne le dit pas, l'interface ne l'affiche pas ; seules les règles en bref l'expliquent. Tests : `tests/piege.test.ts`.

### Fouiller un rang
Ticket #10 : chercher le piège caché et le désamorcer.

**Besoin reformulé.** Un héros peut dépenser son action pour fouiller un rang du groupe (avant ou arrière). Il pioche une carte du destin et ajoute son modificateur de Sagesse. À 12 ou plus, il trouve le piège s'il est sur ce rang et le désamorce aussitôt : le piège disparaît sans blesser personne et le journal le raconte. Si le piège n'est pas sur ce rang, ou si le jet échoue, le journal dit seulement « rien trouvé » : le joueur ne sait pas laquelle des deux raisons s'applique. Sans piège dans le combat, la fouille reste permise et l'action est dépensée.

**Critères d'acceptation.**
25. Fouiller coûte l'action du héros (pas son déplacement ni son action bonus) ; refusée avec une raison lisible s'il n'a plus d'action, s'il est à terre ou si le rang est inconnu, sans modifier la partie.
26. Le jet est une carte du destin du groupe + le modificateur de Sagesse du héros ; 12 ou plus réussit.
27. Réussite sur le rang piégé : le piège disparaît, personne n'est blessé, le journal le raconte ; un héros qui change ensuite de rang n'est plus touché.
28. Piège sur l'autre rang, jet raté ou combat sans piège : le journal écrit exactement le même « rien trouvé », et la pioche du destin avance pareil.
29. Deux boutons (« Fouiller l'avant », « Fouiller l'arrière »), au clavier comme à la souris, grisés sans action, avec infobulle ; l'écran est identique avec ou sans piège. Les règles en bref l'expliquent.

**Hypothèses.** Le jeton « action » suffit : un héros fouille un seul rang par manche. Le modificateur de Sagesse est celui de la fiche (équipement compris). Le journal ne montre ni la carte tirée ni le total, pour ne pas révéler l'échec du jet. La carte vient du paquet du groupe, avec la Chance du halfelin comme pour les autres jets. Pas d'avantage ni de désavantage, pas d'effort.

**Hors périmètre** : pièges côté monstres, zones qui bougent, plusieurs pièges, fouiller le camp adverse.

**Cas limites** : héros à terre ; rang inconnu ; partie sans terrain ; combat sans piège ; piège déjà déclenché ou désamorcé ; jet réussi sur le mauvais rang.

**Conception.** `Action` reçoit `{ type: 'fouiller'; heros; rang }`. `terrain.ts` : `FOUILLE` (Sagesse, seuil 12). `combat.ts` : `refus` vérifie l'action, `fouiller` pioche toujours une carte (`tirer`), puis efface `terrain.piege` si le total atteint 12 et que le piège est sur le rang fouillé. Interface : deux boutons dans `pupitre`, action `fouiller` dans `main.ts` (le rang est dans `data-id`), infobulle `aide|fouiller-avant|arriere`, paragraphe dans les règles en bref. L'IA des tests ne fouille pas. Tests : `tests/fouille.test.ts`.

### Piège caché côté monstres
Ticket #13 : un rang des monstres peut cacher une fosse, invisible pour le joueur.

**Besoin reformulé.** Un rang des monstres (avant ou arrière) peut cacher un piège. Le premier monstre qui change de rang pour arriver sur ce rang le déclenche : il subit les dégâts une seule fois, puis le piège disparaît, et le journal le raconte. Un monstre qui reste à son rang ne déclenche rien ; un combat sans piège de ce côté se joue comme avant.

**Critères d'acceptation.**
30. `Terrain.piegeMonstres` (avant ou arrière) cache une fosse sur un rang des monstres ; le joueur ne la voit nulle part (ni accueil, ni rangs, ni infobulles), seules les règles en bref l'expliquent.
31. Le premier monstre qui change de rang pour arriver sur ce rang subit 2d6 contondants (résistances et immunités comptent), une seule fois ; le piège disparaît et le journal le raconte. Les monstres suivants ne perdent rien de plus.
32. Un monstre qui reste à son rang ne déclenche rien ; sans piège de ce côté, les monstres ne changent jamais de rang et le combat se joue comme avant.
33. Un monstre tué par la fosse est vaincu, et le combat peut s'arrêter là.
34. Rejouer garde le piège (caché de nouveau) ; la sauvegarde le garde ; une valeur abîmée ou absente est ignorée. En rencontre libre, une chance sur cinq, tirée après tout le reste (une graine garde son terrain) ; les rencontres prêtes n'en ont pas.
35. Le piège des monstres et celui du groupe sont indépendants : un héros ne déclenche pas le premier, un monstre pas le second.

**Hypothèses.** Aujourd'hui les monstres ne changent jamais de rang : il fallait une règle de déplacement. Elle ne joue que tant qu'une fosse cache le rang des monstres, pour ne pas changer les autres combats. À l'avant : un monstre de l'arrière qui a une attaque au contact avance (un tireur ne bouge pas). À l'arrière : un monstre de l'avant tombé à la moitié de ses PV ou moins recule. Le déplacement se fait au début de la manche, avant l'annonce des attaques, sans attaque d'opportunité des héros. Un monstre qui ne peut pas agir ne bouge pas. Dégâts identiques à la fosse du groupe (2d6 contondants).

**Hors périmètre** : plusieurs pièges, fouiller ou désamorcer côté monstres, déplacement forcé des monstres par un sort, déplacements de monstres sans piège.

**Cas limites** : monstre déjà sur le rang piégé ; tireur à l'arrière ; monstre étourdi ; monstre tué par la fosse ; immunité ; sauvegarde abîmée ; partie sans terrain.

**Conception.** `Terrain.piegeMonstres?: Rang`, mêmes règles de copie que `piege`. `terrain.ts` : tirage en dernier dans `terrainAuHasard`. `combat.ts` : `deplacerMonstre`, appelée pour chaque monstre juste avant `annoncer` dans `debutManche`, qui décide du déplacement, efface le piège, note au journal et blesse via `blesserMonstre` ; la fin du combat est vérifiée ensuite. `lireTerrain` relit `piegeMonstres`. Paragraphe dans les règles en bref. Tests : `tests/piege-monstres.test.ts`.

### Terrain choisi en Combat libre
Ticket #141 : le joueur pose lui-même le couvert et la zone, ou laisse le hasard.

**Besoin reformulé.** En « Combat libre », la troupe se compose à la main mais le terrain était tiré au sort. Le joueur peut maintenant choisir « Je choisis » et régler le terrain, ou rester sur « Au hasard » comme avant.

**Critères d'acceptation.**
1. Seulement en « Combat libre », sous la troupe : « Terrain », deux boutons exclusifs (`aria-pressed`), « Au hasard » (par défaut) et « Je choisis ». Les rencontres prêtes n'ont pas ce choix.
2. « Je choisis » montre quatre menus « Couvert » (avant et arrière du groupe et des monstres ; aucun, muret, rochers, arbres, tonneaux), un menu « Zone dangereuse » (aucune, feu, braises, ronces), un menu « Rang de la zone » grisé sans zone, et la case « La zone change de rang à chaque manche ».
3. Au lancement, le terrain de la partie est exactement celui réglé : aucun tirage, aucun piège. « Aucun partout » est permis.
4. « Au hasard » ne change rien : une graine garde son terrain.
5. La phrase du terrain de l'accueil décrit le terrain choisi, dans la langue choisie, ou « tout le monde est à découvert ».
6. Le choix est gardé dans `Reglages.terrainLibre` ; une ancienne sauvegarde s'ouvre en « Au hasard ».
7. « Rejouer ce combat » garde le terrain réglé (`Reglages.depart.terrain`). Charger une rencontre maison ne change pas le terrain réglé.
8. Changer un menu ne perd ni la troupe, ni les filtres, ni le groupe, ni le mode meneur, ni un combat en cours ; le focus reste sur le menu changé.
9. Français et anglais complets ; les menus passent à la ligne à 360 px. Les références de langue ne changent pas.
10. Un réglage abîmé est relu avec prudence (`lireTerrainLibre`).

**Hypothèses.** Un couvert par rang et une seule zone, comme le moteur. Le piège caché n'est pas réglable (un piège choisi serait connu) : un terrain choisi n'a aucun piège. Une zone sans rang va à l'avant des monstres. Retirer la zone ignore la case « mobile ». Pas d'équilibrage : le terrain choisi n'entre pas dans `npm run equilibrage`.

**Hors périmètre.** Garder le terrain dans une rencontre maison, un fichier ou la campagne ; choisir un piège ; plusieurs zones ; nouveaux couverts ou zones ; terrain des rencontres prêtes.

**Conception.** `terrain.ts` : `TerrainLibre` (`mode`, `terrain`), `terrainLibreParDefaut`, `lireTerrainLibre` (mode inconnu → hasard, sans piège ni `dangerMobile` sans zone), fonctions pures `reglerTerrain`, `reglerZone` et `lieuDeZone`. `stockage.ts` : `Reglages.terrainLibre`. `accueil.ts` : `terrainChoisi` rend le terrain réglé en mode « choisi » (sinon `null`, donc tirage), `vueTerrainLibre` dessine boutons et menus (`data-terrain`, `data-cle`). `main.ts` : commande `terrain-mode` et écouteur `change` qui règle, sauve et redessine ; le focus revient par `data-cle`. Les noms viennent des clés `combat.couvert.nom.*` et `combat.zone.nom.*`. Tests : `tests/terrain-libre.test.ts`.

### Magie
Un sort de zone touche, selon la carte, la cible et deux voisins du même rang, quatre cibles, tout un rang ou tous les ennemis.

Un sort dépense un emplacement de son niveau, ou à défaut d'un niveau supérieur. Quand le sort y gagne, le joueur choisit lui-même le niveau : l'aperçu en tient compte. Un seul sort de concentration à la fois ; chaque blessure demande une sauvegarde de Constitution (DD 10 ou moitié des dégâts).

#### Les 339 sorts du SRD
| Sort | Nombre | Dans le jeu |
|---|---|---|
| De combat, effet repris | 134 | une carte |
| De combat, effet simplifié | 67 | une carte (voir plus bas) |
| Trop long à lancer (1 minute ou plus) | 55 | pas de carte |
| Sans effet direct sur un combat | 83 | pas de carte |

`destinee()` dans `sorts.ts` classe chaque sort ; un test vérifie ces nombres.

Un lanceur choisit ses sorts parmi ceux de sa classe et de sa sous-classe, jusqu'au nombre de sorts préparés du SRD plus 4 (les sorts mineurs comptent). Les cartes qui ne sont pas des sorts restent toujours dans le paquet, doublé tant qu'il a moins de 14 cartes.

Simplifications :
- **invocations** : une attaque ou un effet qui recommence à chaque manche, sans créature à diriger ;
- **zones qui durent** : l'effet recommence au début de chaque manche sur le même rang (ou l'autre quand il est vide), tant que dure la concentration ;
- **sorts à relancer** (Appel de la foudre, Lame de feu, etc.) : la carte reste en main et se rejoue sans emplacement ;
- **métamorphose** : la cible perd ses tours ; **pétrification** : elle est entravée ;
- **bannissement** : la cible est hors du combat, et revient quand elle est le dernier ennemi ;
- **même effet deux fois** : le plus long reste, et celui qu'un autre héros maintient n'est pas remplacé ;
- **sorts réservés à un type** (humanoïdes, bêtes, etc.) : sans cible de ce type, la carte ne se joue pas ;
- **dégâts au choix** : le jeu prend un élément auquel la cible ne résiste pas ;
- un effet qui ferait perdre son tour à un héros ne lui est jamais infligé.

### Progression (niveaux 5 à 20)
Le paquet suit le niveau : de nouvelles cartes arrivent, et certaines cartes de bas niveau partent quand une meilleure les remplace.

- **Attaques et sorts mineurs** : le guerrier attaque 2, 3 puis 4 fois par action (niveaux 5, 11, 20) ; les dés des sorts mineurs, de Second souffle, de Parade et d'Interposition doublent au niveau 5, triplent au 11 et quadruplent au 17.
- **Guerrier** : Inflexible (retire une sauvegarde ratée, 1 à 3 fois par combat dès le niveau 9), avantage après une attaque ratée (13), PV regagnés à chaque manche sous la moitié de ses PV (18).
- **Roublard** : attaque sournoise qui grandit à chaque niveau impair, esquive totale : aucun dégât sur une sauvegarde de Dextérité réussie, moitié sinon (7), sauvegardes de Sagesse et de Charisme (15), plus aucun avantage contre lui (18).
- **Clerc** : Flamme sacrée renforcée (7), sorts jusqu'au niveau 9, Intervention divine (10).
- **Magicien** : sorts renforcés par l'Intelligence (10), sorts jusqu'au niveau 9, Projectile magique gratuit (18).

#### Classes et sous-classes
Chaque classe suit à partir du niveau 3 la seule sous-classe du SRD 5.2.1. Les effets permanents s'appliquent seuls ; les autres sont des cartes.

| Classe | Sous-classe | Effets permanents | Cartes propres |
|---|---|---|---|
| Barbare | Berserker | frénésie, sauvegardes de Dextérité, rage implacable | Rage, Attaque téméraire, coups brutaux, Représailles, Présence intimidante |
| Barde | Savoir | secrets magiques (6 et 10) | Inspiration bardique, Mots cinglants, Talent sans égal |
| Clerc | Vie | soins à emplacement renforcés (3, 6, 17) | Préservation de la vie, Renvoi, Intervention divine |
| Druide | Terre | sorts mineurs renforcés (7), immunité au poison et protection contre les souffles (10) | Forme sauvage, Aide de la terre |
| Ensorceleur | Draconique | feu renforcé et protection contre les souffles (6), PV et CA draconiques sur la fiche conseillée | Sorcellerie innée, métamagie, Compagnon draconique |
| Guerrier | Champion | critiques élargis, PV regagnés (18) | Second souffle, Fougue, etc. |
| Magicien | Évocation | sorts mineurs ratés : moitié (3), sorts renforcés (10) | Surcharge (14) |
| Moine | Main ouverte | dé d'arts martiaux, esquive totale (7), sauvegardes (14) | Déluge de coups, Frappe étourdissante, Paume vibratoire |
| Occultiste | Fiélon | Décharge occulte avec le Charisme, PV temporaires à chaque ennemi tombé, protection contre les souffles (10) | Ruse magique, Chance du Ténébreux, Traversée des enfers |
| Paladin | Dévotion | aura de protection (6), frappes radiantes (11) | Imposition des mains, Arme sacrée, Abjuration, Nimbe sacré |
| Rôdeur | Chasseur | tueur de colosses, proie supérieure (11), défenses (7) | Ennemi juré, Briseur de hordes, Défense du chasseur |
| Roublard | Voleur | attaque sournoise, esquive totale (7) | Visée stable, Se cacher, Esquive instinctive, etc. |

Simplifications :
- **usages limités** : une capacité à usages limités est une carte qui ne sert qu'une fois par combat, en un ou plusieurs exemplaires (parfois moins que d'usages à haut niveau) ;
- **résistance à un élément** (druide, ensorceleur, occultiste) : moitié des dégâts de tous les souffles, comme la carte du même effet ;
- **points de concentration du moine et points de sorcellerie** ne sont pas comptés : c'est la pioche qui limite ces cartes ;
- **Forme sauvage** : une griffe et des PV temporaires, sans changer de fiche ;
- **Sort intensifié** : DD +4 au lieu d'un désavantage ; **Surcharge** et soins suprêmes : dés × 1,7 au lieu du maximum ;
- **manifestations occultes** : seules celles de la Décharge occulte et le Pacte de la lame existent ;
- **affinité draconique** : toujours le feu ;
- **arcanes mystiques** : un emplacement du niveau 6, 7, 8 et 9, qui ne sert qu'aux sorts de ce niveau.

### Espèces, historiques et dons
Le SRD 5.2.1 a 9 espèces (28 choix avec les lignées), 4 historiques et 17 dons. Tous se choisissent sur la fiche ; `origines.ts` les décrit.

| Espèce | Effet en combat |
|---|---|
| Drakéide | moitié des dégâts de son élément, souffle, vol au niveau 5 |
| Elfe | Lueurs féeriques et Ténèbres (drow), Pas brumeux (haut-elfe), rien pour l'elfe sylvestre |
| Gnome | avantage aux sauvegardes d'Intelligence, de Sagesse et de Charisme |
| Goliath | le don de son géant, deux fois par combat |
| Halfelin | un 1 aux attaques, sauvegardes et jets contre la mort est remplacé |
| Humain | Inspiration héroïque (avantage à une attaque), et un don d'origine au choix |
| Nain | moitié des dégâts de poison, avantage contre l'empoisonnement, 1 PV par niveau |
| Orc | reste à 1 PV à la première chute, ruées |
| Tieffelin | moitié des dégâts d'un élément, trois sorts sans emplacement |

- **Historiques** : chacun donne son don d'origine (Acolyte, Criminel, Sage, Soldat).
- **Dons sans effet propre** : Doué (compétences) ; Défense et Amélioration de caractéristiques sont déjà dans la CA et les modificateurs recopiés.
- **Usages** : ce que le SRD permet autant de fois que le bonus de maîtrise devient deux cartes, pour ne pas noyer le paquet.
- **Sorts d'espèce ou de don** : une fois par combat, sans emplacement, avec la meilleure des trois caractéristiques mentales. Initié à la magie donne des sorts fixes, un sort mineur et un sort de niveau 1 par liste.
- **Moyennes** : Sauvagerie martiale ajoute un quart de dés, le style à deux mains un dixième.
- **Vigilant** : une carte de plus à la première manche, faute d'initiative.
- **Dégâts des monstres** : la part de feu, de froid, etc. de chaque coup est distinguée. Une résistance n'agit que sur elle, la Rage et la Peau de pierre que sur le reste.

### Équipement
`armes.ts` et `objets.ts` décrivent les 38 armes, les 12 armures et les 371 objets magiques du SRD 5.2.1, plus le matériel et les poisons qui servent en combat. Un test vérifie qu'aucun objet magique ne manque.

| Objets magiques du SRD | Nombre |
|---|---|
| Jouables tels quels | 211 |
| Jouables, règle simplifiée | 65 |
| Parchemins, un par niveau de sort (un parchemin par sort qui a une carte) | 10 |
| Sans usage dans un combat | 68 |
| Utiles en combat, mais laissés de côté | 17 |

- **Arme** : pour les classes d'armes, elle devient l'attaque de base. Pour un lanceur de sorts, elle ajoute une carte d'attaque. Une arme légère donne une attaque de plus en action bonus. Sans arme choisie, l'attaque de la classe ne change pas. Les autres cartes de la classe gardent leurs dés.
- **Bottes** (barbare, guerrier, paladin, rôdeur, roublard) : enchaîner blesse un voisin ; érafler fait la moitié des dégâts en cas d'échec, au lieu du seul modificateur ; exposer donne l'avantage à la prochaine attaque ; saper donne un désavantage ; renverser met à terre ; vive rend l'attaque légère gratuite ; pousser et ralentir empêchent l'attaque d'opportunité, faute de grille.
- **Magie de l'arme** : bonus, dés et effets sur un 20 comptent pour toutes les attaques d'arme, avec leurs pouvoirs en cartes.
- **Armure et bouclier** : ils servent à calculer la CA, que le joueur peut toujours corriger. Un objet ajouté sur la fiche y ajoute son bonus de CA ou de caractéristique, et le reprend quand on le retire.
- **Harmonisation** : trois objets au plus, arme comprise. Une seule armure magique, un seul bouclier et une seule sorte de munitions à la fois.
- **Consommables** : au plus trois exemplaires d'un même objet entrent dans le paquet. Ceux qui ont servi quittent la fiche après le combat.
- **Potions** : en action bonus. **Poisons et huiles** : sur la prochaine touche d'arme. **Baguettes, bâtons, anneaux** : leurs sorts de combat, une fois chacun le plus souvent, au lieu de compter les charges.
- **Parchemins** : seulement pour un sort de la liste de la classe, avec le DD et le bonus d'attaque du SRD.
- **Créatures appelées** : une attaque répétée à chaque manche, une créature à la fois par héros. Leur force est celle du SRD, sans tenir compte du niveau du groupe : le meneur décide qui en possède.
- **Laissés de côté** : ce qui fait quitter le combat, les pièges pour leur porteur, et les armures qui séparent coups tranchants, perforants et contondants. La fiche donne la raison pour chacun.

### Monstres
Les 331 monstres du SRD 5.2.1 sont dans la rencontre libre, avec une recherche par nom (français ou anglais), famille et puissance. 34 sont écrits dans `monstres.ts` pour les rencontres prêtes ; les 297 autres sont convertis par `npm run monstres` (`scripts/monstres.mjs`, qui lit leurs entrées du SRD en anglais dans `scripts/srd-monstres.json`, noms français dans `monstres-noms.mjs`) vers `src/donnees/monstres.json`. Un test compare la CA, les PV et la puissance de chacun au SRD.

| Monstres du SRD | Nombre |
|---|---|
| Avec toutes leurs capacités de combat (l'hippocampe n'a pas d'attaque, comme dans le SRD) | 331 |
| Simplifiés : une capacité au moins manque, sous son nom d'origine dans `simplifie` (plus aucun depuis le ticket #240) | 0 |

Règles communes de conversion :
- **Attaques multiples différentes** : un seul coup répété, à la moyenne de leurs dés et bonus, avec leur effet. Une attaque de remplacement qui porte un effet donne une seconde combinaison ; plus faible et sans effet, elle n'apparaît pas.
- **« Attaque et utilise un pouvoir »** : l'attaque, puis le pouvoir dans la même manche, comme dans le SRD (`puis`). Le pouvoir ne part jamais seul (`ensuite`). S'il est épuisé (recharge, une fois par combat), seule l'attaque reste. Voir « Coups plus forts ». Reste noté (« Multiattack ») quand aucun pouvoir nommé n'est joué.
- **Élan** : le premier coup de mêlée du monstre dans le combat (ou après un changement de rang) fait les dégâts d'élan du SRD en plus et jette le héros à terre. Depuis le ticket #235, l'élan de l'allosaure et du sanglier-garou est joué aussi (voir « Les dernières capacités »).
- **Blessé, avantage, déchaînement, berserk** : joués comme les coups ci-dessus (voir « Coups plus forts »).
- **Vie drainée, soins bloqués** : joués (voir « Vider la vie »). « Hit Point maximum » (molosse de la mort, otyugh) et « Drain » (momies) sont retirés avec leur raison depuis le ticket #235 ; « Consume Life » (feu follet) est joué depuis #229.
- **Dégâts qui durent, avalement, étreinte, riposte, coup qui laisse sans force** : joués (voir « Tenir et user »). « Multiple Heads » et « Reactive Heads » (l'hydre) sont joués depuis le ticket #240. « Redirect Attack » (le chef gobelin) est joué depuis le ticket #226.
- **Lenteur, affaiblissement, puanteur, lycanthropie, corrosion** : joués (voir « Diminuer »). La rouille du monstre rouilleur (Antennae) est jouée depuis le ticket #240. Depuis ce ticket, plus aucun monstre ne garde de capacité dans `simplifie`.
- **Fuite agile, esquive, absorption** : jouées (voir « Jouer la défense »). Se désengager et foncer (« Disengage », « Dash ») ne sont pas joués : le jeu n'a pas de déplacement libre. Les noms « Nimble Escape », « Cunning Action », « Evasion » et « Acid / Lightning / Fire Absorption » quittent `simplifie`.
- **Division, type de coup** : jouées (voir « Jouer la défense, 2 sur 2 »). Les noms « Split » et « Slashing or Piercing only » quittent `simplifie`. Chaque attaque de monstre reçoit son `coup` (tranchant, perforant, contondant), lu dans ses dégâts du SRD.
- **Sauvegardes** : une zone frappe tout un rang, un pouvoir à cible unique un seul héros ; ceux de contact ne visent que l'avant.
- **États** : étourdi, paralysé, pétrifié, inconscient, entravé ou agrippé deviennent une entrave ; charmé donne un désavantage à la prochaine attaque ; effrayé, un désavantage tant qu'il dure ; maudit, −2 aux attaques et sauvegardes. Un héros ne perd jamais son tour.
- **Sorts** : limités comme dans le SRD. Les sorts de combat les plus courants sont joués, les autres comptent comme simplifiés. Un monstre qui sait se rendre invisible commence le combat ainsi, jusqu'à son premier coup.
- **Soin** : va au monstre le plus blessé, à partir d'un tiers des PV perdus.
- **Auras et corps brûlants** : des dégâts à qui touche le monstre en mêlée, une fois par carte. **Explosion** : une sauvegarde des héros à l'avant quand il tombe à l'avant.
- **Parade** : une touche par manche, contre laquelle quelques points de CA auraient suffi, est déviée. L'aperçu en tient compte.
- **Coups légendaires** : le nombre de coups du SRD ; chaque coup tire au hasard une des actions légendaires du monstre qui sont jouables (voir « Actions légendaires »). Sans liste (un monstre maison, un combat d'avant), le monstre répète son attaque principale.
- Sans usage ici, donc non comptés : déplacements, sens, langues, camouflage, retour à la vie dans un autre plan.

### Coups plus forts (ticket #196)
Première moitié de la famille « Les coups » de `docs/evolutions.md` : frapper plus fort. 35 monstres de plus se jouent comme dans le SRD (196 au lieu de 161).

**Cadrage.** Le client veut que six capacités ne soient plus « simplifiées » : élan (Charge), attaque suivie d'un pouvoir (Multiattack), monstre blessé (Bloodied), avantage (Advantage), déchaînement (Rampage), berserk. Valeurs du SRD, jamais inventées ; un seul mécanisme dans le profil ; le joueur voit venir ces coups ; une capacité qui ne peut pas être jouée reste notée, avec sa raison. Hypothèses : le jeu n'a pas de distance, donc l'élan est « le premier coup de mêlée du monstre » ; « 1 fois par jour » devient « une fois par combat » ; les héros sont de taille moyenne ou petite, la condition de taille de l'élan du SRD est donc toujours remplie.

**Les règles.**
- **Élan** : le premier coup de mêlée d'un monstre dans le combat, ou après un changement de rang (la fosse des monstres), ajoute les dégâts d'élan du SRD et jette le héros touché à terre. Il se dépense au premier coup de mêlée, touché ou raté, même d'une autre attaque ; seuls le coup au passage (un héros quitte l'avant) et les tirs n'en dépensent pas. Un monstre invoqué en cours de combat a son élan. Contre un héros à l'arrière (quand personne n'est à l'avant), la règle est la même. Un monstre garde « Charge » quand l'attaque qui porte l'élan n'est pas dans le jeu : l'allosaure (sa griffe, et la morsure de plus) et le sanglier-garou (ses défenses).
- **Attaque puis pouvoir** : après le dernier coup de l'attaque, le premier pouvoir de `puis` qui est disponible part sur la même cible. L'aboleth a deux pouvoirs possibles, le premier disponible part. Le rouilleur reste noté « Multiattack » : son pouvoir (Antennae) n'est pas joué. Le seigneur momie suit maintenant le SRD : un poing ou une énergie négative (et non deux), puis le Regard terrifiant (DD 17, 25 dégâts psychiques, entrave).
- **Blessé** : sous la moitié de ses PV, un essaim mord moins fort (`attaquesDe` rend les dégâts du moment, donc aperçu et infobulle suivent) ; le faucon sanguinaire frappe plus fort un héros blessé ; le mimétisme, un héros entravé. Un soin remet les dégâts d'avant, autant de fois qu'il le faut.
- **Avantage** : un héros agrippé est entravé, et le jeu donne déjà l'avantage contre un héros entravé : l'avantage « si la cible est agrippée » est joué depuis longtemps (le nom disparaît de `simplifie`). La chimère mord de 2d6 de plus avec l'avantage (`siAvantage`, comme le gobelin).
- **Déchaînement** : une fois par combat, après avoir blessé un héros déjà blessé avec l'attaque nommée, un coup de plus de cette attaque.
- **Berserk** (les deux golems) : sous la moitié de ses PV, une chance sur six au début de chaque manche de se déchaîner ; déchaîné, chacun de ses coups frappe au hasard un héros visible ou un autre monstre ; il se calme dès qu'il remonte au-dessus de la moitié.

**Conception.** Un seul mécanisme : `AttaqueMonstre.si` (liste de `ConditionAttaque` : `elan`, `blesse`, `cibleBlessee`, `cibleEntravee`, avec `des` en plus ou en moins et `chute`), plus `puis`/`ensuite` et `dechainement` ; `ProfilMonstre.berserk`. Le monstre en combat garde `elanPris`, `dechaine`, `furieux` (absents d'un combat enregistré avant le ticket : élan encore disponible, rien d'autre). Moteur : `attaquesDe`, `conditionsDuCoup`, `aElan`, `suiteDe`, `derouler`, `conclureCoup` dans `combat.ts`. Conversion : `conditionsDe` dans `scripts/monstres.mjs`, qui lit les phrases du SRD ; `npm run monstres` réécrit `src/donnees/monstres.json`. La momie et le seigneur momie sont écrits à la main dans `monstres.ts`.

**Ce que le joueur voit.** L'annonce du monstre ajoute « , élan : +3 dégâts, à terre » et « , puis Regard terrifiant » ; ou « déchaîné : frappera n'importe qui ». L'infobulle et la fiche donnent la ligne de chaque attaque (élan, blessé, héros blessé ou entravé, enchaînement, déchaînement, « seulement après une autre attaque ») et le berserk. Le bandeau du meneur montre élan et enchaînement ; le pouvoir qui ne part pas seul n'est pas dans ses choix. Le journal dit l'élan, l'enchaînement, le déchaînement et le berserk. Tout en français et en anglais.

**Équilibrage** (100 parties par ligne ; 60 par ligne pour les campagnes). Les six campagnes bougent de 7 points au plus (mare, chemin modéré : 77 % → 70 %). Les rencontres générales bougent de 6 points au plus, sauf une : la crypte de niveau 5 en difficulté extrême, où deux momies enchaînaient leur regard (97 % → 85 % avec le groupe de départ). Réglage de la troupe, pas des valeurs du SRD : au plus une momie et deux nécrophages parmi les renforts de ce palier (98 % avec le groupe de départ ; avec trois héros guerrier, clerc, magicien : 75 % → 84 %).

**Tests** : `tests/coups-plus-forts.test.ts` (élan et ses cas limites, enchaînement, pouvoir épuisé, blessé, déchaînement, berserk, reprise d'un combat sans les nouveaux champs, textes FR et EN) ; `tests/monstres.test.ts` (compte, valeurs du SRD) ; les copies de référence des textes.

### Tenir et user (ticket #199)
Seconde moitié de la famille « Les coups » de `docs/evolutions.md` : tenir un héros et l'user. 16 monstres de plus se jouent comme dans le SRD (212 au lieu de 196, pour 119 simplifiés au lieu de 135). Trois capacités ne sont pas encore jouées, faute de mécanisme prêt (cinq têtes qui meurent et repoussent pour l'hydre ; échange de place avec un allié de taille petite ou moyenne pour le chef gobelin, qui est dans presque toutes les rencontres de bas niveau et demande son propre réglage) : « Multiple Heads » et « Reactive Heads » (l'hydre), « Redirect Attack » (le chef gobelin). Elles restent notées dans `simplifie`.

**Cadrage.** Le client veut que onze capacités ne soient plus « simplifiées » : dégâts qui durent (Ongoing damage, dix monstres), avalement (Swallow, un héros à la fois par monstre), étreinte (Constrict), griffe (Claw), martèlement (Pummel), riposte (Riposte), parade réactive (Reactive), coup qui laisse sans force (Unconscious), plus les trois de l'hydre et du chef gobelin. Valeurs du SRD (dés, DD, durée) ; le joueur voit venir ces coups ; un héros ne perd jamais son tour (un héros avalé ou agrippé garde au moins sa carte de base) ; les combats et campagnes enregistrés avant le ticket se rouvrent. Hypothèses : les héros sont de taille moyenne ou petite ; le test d'Évasion ou de Médecine du SRD est remplacé par les règles ci-dessous ; « meurt » ou « tombe à 0 » devient « tombe à 0 PV ».

**Les règles.**
- **Dégâts qui durent** : un héros touché (après la sauvegarde propre au coup, quand le SRD en donne une) subit les dégâts du SRD au début de chaque manche (ou à la fin du tour du monstre, quand le SRD le dit). Ils cessent quand le monstre est mort, banni ou hors d'état d'agir, quand une sauvegarde de fin de tour réussit, quand le SRD fixe une durée, ou au premier soin (plaie infernale : le SRD dit « un sort », le jeu dit « un soin »). Un héros déjà tombé ne subit plus rien.
- **Étreinte** : le héros est agrippé par le monstre. Agrippé, il est entravé (comme tout état de ce genre), sauf le glabrezu dont les pinces ne font qu'agripper (le SRD ne dit pas « entravé »). Un héros agrippé qui n'a pas joué son action tente de se libérer à la fin de son tour : Force ou Dextérité contre le DD du SRD. Quand le SRD dit qu'une action suffit (la strige), il se libère sans jet. Le monstre ne tient qu'un héros par prise ; la marilith (Constriction) et le glabrezu (Pinces, puis Martèlement) enchaînent sur le héros tenu.
- **Avalement** : un seul héros avalé à la fois par monstre (le ticket le demande ; le SRD en permet 2 à 6 pour la remorhaz, le ver pourpre, le kraken et la tarasque). Le héros avalé est entravé, subit ses dégâts qui durent, ne peut attaquer que le monstre qui l'a avalé et n'est plus visé par les autres, sauf si tous les héros sont avalés ou tombés. Si le monstre perd le seuil de PV du SRD en un tour à cause de lui, il le recrache (sauvegarde de Constitution) : le héros tombe à terre. Monstre mort, banni, endormi ou hors d'état d'agir : le héros sort, à terre.
- **Griffe** (la goule), **martèlement** (le glabrezu) et **constriction** (la marilith) : coups de plus, avec leur sauvegarde ; le martèlement ne part qu'après les pinces et contre un héros tenu (y compris celui que les pinces viennent d'agripper dans le même tour), la constriction qu'après les lames.
- **Riposte et parade réactive** : la parade du monstre (« Reactive ») dévie une touche par carte d'attaque, et non plus une par manche ; après une parade, une riposte (« Riposte ») frappe le héros avec les valeurs du SRD (le capitaine pirate).
- **Coup qui laisse sans force** (« Unconscious ») : l'incube, la guenaude marine, le solar : un héros sous le seuil de PV du SRD tombe à 0 PV (ou reste entravé selon le texte).

**Conception.** `AttaqueMonstre.prise` (`PriseMonstre` : genre `etreinte`, `avalement` ou `durable`, DD, dégâts qui durent, quand, durée, sauvegarde, soin, recrachage), `tenu` (coup réservé au héros tenu), `siFaible` ; `ProfilMonstre.reactif` et `riposte` ; états `etreint`, `avale` et `ronge` (avec les dégâts qui durent) sur le héros ; `Monstre.dedans` (dégâts reçus de la proie dans la manche). Moteur (`combat.ts`) : `prendre`, `lacher`, `relacher`, `degatsQuiDurent`, `finTourHeros`, `ciblesDe`, `visables`, `riposter`. Conversion : `scripts/monstres.mjs` lit les phrases du SRD (`durablesDe`, `priseDe`, `avalement`, `siFaibleDe`), `npm run monstres` réécrit `src/donnees/monstres.json`. La goule, le glabrezu et la marilith sont écrits à la main dans `monstres.ts`. Un combat enregistré avant le ticket n'a pas ces champs : rien ne change pour lui.

**Ce que le joueur voit.** L'annonce du monstre ajoute « , l'agrippe », « , l'avale » ou « , dégâts qui durent » ; la fiche et l'infobulle de l'attaque disent le DD, les dégâts, quand ils tombent et comment s'en libérer ; l'infobulle de l'état du héros (agrippé, avalé, rongé) dit ce qui le tient et comment s'en défaire ; le bandeau du meneur montre les mêmes lignes et ne propose les coups « tenu » que contre un héros tenu. Le journal dit chaque prise, chaque tour de dégâts, chaque libération, chaque recrachage. Tout en français et en anglais.

**Équilibrage** (100 parties par ligne, groupe de départ). Mesures avant/après avec `npm run equilibrage` :

| Rencontre (niveau, difficulté) | Avant | Après |
|---|---|---|
| Crypte, niv. 3, élevée et extrême (goules) | 77 % | 83 % |
| Crypte, niv. 3, modérée (goule) | 99 % | 99 % |
| Embuscade, niv. 17, élevée (hezrou ×3, glabrezu ×2) | 88 % | 84 % |
| Embuscade, niv. 20, modérée (hezrou ×3, glabrezu ×2) | 98 % | 100 % |
| Embuscade, niv. 20, élevée (hezrou ×3, glabrezu ×3) | 85 % | 91 % |
| Embuscade, niv. 17, extrême (hezrou ×3, glabrezu ×3) | 61 % | 67 % |
| Embuscade, niv. 20, extrême (hezrou, marilith ×2, glabrezu ×3) | 31 % | 19 % |

Les autres lignes ne contiennent aucun monstre modifié : elles ne bougent pas. Une ligne bouge de 12 points, au-dessus des 8 permis : l'embuscade de niveau 20 en difficulté extrême, avec deux mariliths (la constriction suit les six lames dans le même tour, comme dans le SRD). Les réglages de troupe essayés (au plus une marilith : +13 points ; au plus deux glabrezu : la marilith prend leur place et la mesure saute de −27 à +12) changent la composition des rencontres et déplacent la mesure autant : ils n'ont pas été gardés. Pour la goule, le poids de la griffe (1 contre 5 pour les morsures) est un réglage de jeu, pas une valeur du SRD. Les six campagnes (`npm run equilibrage campagne 40 recits`, avant et après) bougent de 6 points au plus.

**Tests** : `tests/tenir-et-user.test.ts` (dégâts qui durent, avalement, étreinte, tour jamais perdu, textes, reprise d'une partie sans les nouveaux champs) ; `tests/monstres.test.ts` (compte, valeurs du SRD) ; les copies de référence des textes et des états.

### Vider la vie (ticket #198, première moitié de « Ce qui affaiblit les héros »)
Vie drainée, soins bloqués et PV maximum réduits sont joués. 4 monstres de plus se jouent comme dans le SRD (216 au lieu de 212, pour 115 simplifiés au lieu de 119) ; d'autres perdent seulement la capacité jouée de leur ligne `simplifie`. La lenteur, l'affaiblissement, la puanteur, la lycanthropie et la corrosion sont l'autre moitié (ticket suivant).

**Préparation reprise.** Le cadrage et la conception du ticket ont été repris, avec ces corrections : `AttaqueMonstre.surTouche` est resté un seul effet (le ticket #196 ne l'a pas changé en liste), donc `drain`, `sansSoin` et `siEntrave` sont des champs de plus de l'attaque ; le compte des monstres du ticket (« 38 ») est celui de toute la famille : cette moitié en touche une douzaine ; les lignes de `combat.ts` ont bougé (`blesserHeros` et `soigner` sont vers les lignes 955 et 1000) ; `ralenti` et `gene` ne sont pas utilisés ici (seconde moitié).

**Cadrage.** Le client veut que la vie drainée, les soins bloqués et les PV maximum réduits comptent en combat : valeurs du SRD, le joueur voit venir ces coups (infobulle et fiche du monstre, pastille et journal), tout en français et en anglais, un héros ne perd jamais son tour, les combats et campagnes enregistrés avant le ticket se rouvrent. Hypothèses : le SRD dit « jusqu'à un repos long » pour la baisse de PV maximum, le jeu la garde donc jusqu'au prochain repos long de la campagne (un repos court ne la rend pas) ou jusqu'à la fin du combat libre ; « PV rendus au monstre » vaut pour le vampire et le vampirien (le SRD le dit), pas pour les autres.

**Les règles.**
- **Vie drainée** (`drain`) : quand le coup porte (ou que la sauvegarde du coup est ratée), les PV maximum du héros baissent des dégâts qu'il a subis (la part de l'élément du coup : les dégâts nécrotiques du vampire, acides du golem ; tout pour le spectre, l'âme-en-peine et le nécrophage). Ses PV suivent s'ils dépassent le nouveau maximum. Les PV temporaires absorbent les dégâts mais la perte de PV maximum compte quand même ces dégâts-là. `rend` : le monstre regagne autant de PV, sans dépasser son maximum (vampire, vampirien). À 0 PV maximum, le héros tombe ; un 20 au destin ne le relève pas.
- **Report** : `Heros.pvMaxPerdus` et `Fiche.pvMaxPerdus`. La fiche garde son vrai `pvMax` ; en campagne, le combat suivant s'ouvre avec `pvMax - pvMaxPerdus`. Un repos court ne rend pas la perte ; un repos long (`reposLong`) la rend avec tous les PV. En combat libre, la perte disparaît avec le combat (`rendreVieDrainee`, les PV restent ceux de la fin). Sur la fiche d'une campagne, un héros garde au moins 1 PV maximum : tombé à 0 PV maximum dans le combat, il se relève à 1 PV en fin de combat gagné et combat encore, sans quoi il resterait hors jeu jusqu'à un repos long. Une carte qui ranime un héros ne lui rend jamais plus de PV que son maximum.
- **Soins bloqués** (`sansSoin`, état « soins bloqués ») : `soigner` ne rend rien et le journal le dit. Tous les soins passent par là (cartes, objets, aura de vie, retour de soin) ; les PV temporaires n'en sont pas. L'état dure autant que celui du coup : « empoisonné jusqu'au début du prochain tour du diable » pour le diable barbu, le diable osseux et le diantrefosse ; jusqu'à la fin du combat pour la malédiction de la momie et du seigneur momie. Un héros qui résiste à l'état (immunité à l'empoisonnement) n'est pas bloqué. Un héros qui tombe à 0 PV perd ses états, celui-ci compris, comme les autres. L'ordinateur ne joue pas de soin sur un héros aux soins bloqués ; un joueur peut le faire, la carte est alors dépensée pour rien et le journal le dit.
- **Morsure du vampire** : le SRD la réserve à une cible consentante, agrippée, neutralisée ou entravée. Le jeu ne la joue (`siEntrave`) que contre un héros entravé, agrippé, paralysé, étourdi, endormi ou avalé. Comme dans le SRD, elle ne part jamais seule : le vampire et le vampirien donnent deux coups qui agrippent (DD 14 et 13 pour se libérer), puis mordent dans la même manche (`puis`, `ensuite`).
- **Guérison** : le poison ou la malédiction qui bloque les soins est retenu (`lie`) ; un sort ou une potion qui l'enlève rend aussi les soins possibles.
- **Écrits à la main** dans `monstres.ts` : la morsure du vampire (DD 17, 6,5 perforants et 13,5 nécrotiques) et du vampirien (DD 14, 5,5 et 10,5), l'Absorption de vie du nécrophage (DD 13, 6,5 nécrotiques, une manche sur sa propre action : le SRD la met à la place d'une des deux attaques) et de l'âme-en-peine, le poing putréfiant des deux momies. Convertis par `scripts/monstres.mjs` (`drainDe`, `sansSoinDe`) : le spectre, le golem d'argile, le diable barbu, le diable osseux et le diantrefosse.
- **Restent notés** dans `simplifie`, avec leur raison : « Hit Point maximum » du chien de la mort et de l'otyugh (maladie qui joue à chaque repos long ou toutes les 24 heures, hors combat) ; « Drain » de la momie et du seigneur momie (la malédiction retire 10 PV maximum toutes les 24 heures, et supprime l'effet du repos long : le jeu ne compte pas les heures ; les soins bloqués sont joués) ; « Consume Life » du feu follet (il ne vise qu'un héros à 0 PV, et le jeu ne fait pas attaquer les héros tombés).
- **Joueur** : l'infobulle et la fiche du monstre disent « vie drainée … » et « aucun soin … » (`monstre.attaque.drain`, `.drain.rend`, `.sansSoin`, `.siEntrave`), la pastille et l'infobulle `etat|sansSoin`, le journal (`journal.pvmax.perdus`, `journal.draine`, `journal.soin.bloque`), la fiche du groupe en campagne (« −N PV max jusqu'au repos long »). Mode meneur : `choixDuMeneur` ne propose la morsure que s'il y a une cible entravée.

**Conception.** `blesserHeros` rend les dégâts subis ; `infliger` appelle `drainer` puis pose l'état de soins bloqués ; `reduirePvMax` borne et fait tomber ; `soigner` refuse sous `sansSoin` ; `reporter`, `reposLong`, le repos court, la prière du sanctuaire, la montée de niveau et `normaliser` gardent `pvMaxPerdus`. Un fichier d'avant (sans le champ) est lu comme 0.

**Équilibrage** (`npm run equilibrage`, avant et après, 100 parties par ligne, groupe guerrier, clerc et magicien ; les lignes sans monstre modifié ne bougent pas ; « avant » : mesuré en retirant les nouveaux champs des monstres, sur le même code) : toutes les rencontres générales bougent de 5 points au plus (la plus forte : crypte de niveau 8 en difficulté extrême, 84 % → 79 % ; crypte de niveau 14 extrême, 93 % → 89 %). Les six campagnes (`npm run equilibrage campagne 40 recits`, avant et après) bougent de 5 points au plus (la forge, chemin élevé, 80 % → 75 %).

**Tests** : `tests/affaiblissements.test.ts` (drain et PV rendus, plafond du soin, soin bloqué, PV maximum à 0, report de campagne, repos court et long, fichier d'avant, textes FR et EN, noms retirés de `simplifie`) ; `tests/monstres.test.ts` (compte) ; les copies de référence des textes et des états.

### Diminuer (ticket #203, seconde moitié de « Ce qui affaiblit les héros »)
Lenteur, affaiblissement, puanteur, lycanthropie et corrosion sont joués. 15 monstres de plus se jouent comme dans le SRD (231 au lieu de 216, pour 100 simplifiés au lieu de 115). Les huit capacités du ticket (`Slowing`, `Slow`, `Weakening`, `Stench`, `Lycanthropy`, `Corrosion`, `Corrosive Form`, `Mind Corrosion`) quittent toutes `simplifie`.

**Cadrage.** Le client veut que ce qui diminue les héros compte en combat : valeurs du SRD (lues dans `scripts/srd-monstres.json`, changées dans `scripts/monstres.mjs` puis `npm run monstres`) ; les états qui disent déjà la même chose sont réutilisés, sinon un nouvel état avec pastille et infobulle ; le joueur voit venir ces coups ; un héros ne perd jamais son tour ; les combats, campagnes et monstres maison enregistrés avant le ticket se rouvrent. Hors périmètre : vie drainée et PV maximum (ticket #198), les autres familles, l'éditeur de campagnes.

**Les règles** (les hypothèses sont dites).
- **Lenteur** (`ralenti`, état existant) : les dragons de cuivre (souffle, Constitution, jusqu'à la fin du prochain tour du dragon), le diable de glace (la lance), le dretch (le nuage : empoisonné, puis ralenti seulement si le poison a pris) et le golem de pierre (écrit à la main : Lenteur, Sagesse DD 17, tout un rang, recharge 5-6, sauvegarde retentée à la fin de chaque tour du héros). Le héros ralenti n'a qu'une attaque par carte, −2 à la CA et à la sauvegarde de Dextérité, plus de réaction. *Hypothèse* : la règle « une action ou une action bonus, pas les deux » n'est pas jouée ; un héros ne perd jamais son tour.
- **Affaiblissement** (`affaibli`, état existant, avec une valeur) : les dragons d'or (Force ; 2, 3, 3 ou 5 selon le dragon, le chiffre du SRD). Chaque jet de dégâts du héros baisse de cette valeur, sans passer sous 0 (attaques et sauvegardes de zone) ; désavantage à ses jets de Force (attaque d'arme à la Force, sauvegarde de Force) ; il retente sa sauvegarde à la fin de chacun de ses tours, sinon l'état dure jusqu'à la fin du combat.
- **Puanteur** (`ProfilMonstre.puanteur`) : le blême (Constitution DD 10) et le hezrou (DD 16). Au début de chaque manche, chaque héros à l'avant (même contre un monstre de 3 m, le jeu n'a pas de distance) tente la sauvegarde ; raté, il est empoisonné pour toute la manche. Le monstre doit être à l'avant, et pas arrivé dans la manche. Le blême (« une fois réussie, immunité 24 h » dans le SRD) n'a plus d'effet sur le héros qui a réussi, pour tout le combat (`Monstre.epargnes`) ; le hezrou tente sa chance à chaque manche.
- **Lycanthropie** (`AttaqueMonstre.lycanthropie`) : les cinq garous (loup, rat, tigre, ours, sanglier) ont une seconde combinaison « griffure et morsure » (ou hachette, javelot) avec la sauvegarde de Constitution du SRD (DD 12 à 13). *Hypothèse* (le SRD dit « maudit jusqu'à un sort ») : le héros qui la rate est maudit (`maudit` : −2 aux attaques et sauvegardes) **jusqu'au prochain repos long de la campagne** ou jusqu'à la fin du combat libre, sans transformation. Un repos court ne guérit pas. Une sauvegarde réussie l'en protège pour le combat. Une carte qui lève la malédiction (Délivrance des malédictions) la guérit. `Heros.lycanthropie` et `Fiche.lycanthropie` ; la fiche de la campagne le dit dans la liste des héros ; `reposLong` et `rendreVieDrainee` l'effacent, `reposCourt` non. Le héros tombé garde sa malédiction.
- **Corrosion** (`rongeArmure`, `ProfilMonstre.rongeArmes`, `corrosionMentale`) : le pudding noir, la vase grise et la vase grise psychique. L'armure : chaque touche ôte 1 point de CA du héros jusqu'à la fin du combat, **sans passer sous 10** ; un héros de CA 10 ou moins n'a rien à ronger (état `armureRongee`). *Hypothèse* : le SRD épargne l'armure magique, le jeu ne sait pas la distinguer et ronge toute armure. L'arme : chaque coup de mêlée d'une arme non magique sur le monstre lui ôte 1 pour toucher (`armeRongee`) ; le SRD détruit l'arme à −5, le jeu **s'arrête à −4** (elle n'est jamais détruite : un héros ne perd pas sa carte, les munitions ne sont pas comptées). Une arme magique et les sorts ne sont pas touchés. La fiche du héros ne change pas : tout disparaît à la fin du combat. Corrosion mentale : le héros dont le sort ou l'effet magique échoue contre la vase psychique subit 3 dégâts psychiques (la moyenne du dé du SRD ; réaction du SRD). Un héros qui rate un autre effet de la vase pendant le même sort peut les subir plusieurs fois (cas rare). Un affaibli plus faible peut remplacer un affaibli plus fort : limite connue.
- **Restent notés** : la rouille du monstre rouilleur (« Antennae »), qui n'est pas de ce ticket ; « Charge » du sanglier-garou (ticket précédent).

**Conception.** Types : états `armureRongee`, `armeRongee`, `EffetMonstre` (second état `aussi`, état du coup `surTouche` avec `valeur` et `repete`), `Monstre.epargnes`, `Heros.lycanthropie`. Moteur (`combat.ts`) : `caActuelle` retire `perteDeCa`, `coupsDe`, `malusDegats`, `bonusTotal` (arme rongée), `puanteur` (appelée par `debutManche`), `maudireLycanthrope`, `rongerArmure`, `rongerArme`, `corroderEsprit`, la sauvegarde retentée dans `finTourHeros`. Conversion : `scripts/monstres.mjs` lit les phrases du SRD (`INFLIGES`, `etatInflige`, `lycanthropieDe`, `rongeArmureDe`). Le blême, le hezrou et le golem de pierre sont écrits à la main. Un combat enregistré avant le ticket n'a pas les nouveaux champs : rien ne change pour lui ; les monstres maison les ignorent (`monstres-maison.ts`).

**Ce que le joueur voit.** L'annonce du monstre ajoute « , le maudit s'il rate sa sauvegarde » ou « , ronge l'armure » ; l'infobulle et la fiche de l'attaque donnent l'état, la valeur, la sauvegarde retentée, la malédiction ou la corrosion ; la fiche du monstre donne la puanteur, la forme corrosive et la corrosion mentale ; chaque état (ralenti, affaibli, maudit par lycanthropie, armure rongée, arme rongée) a sa pastille et son infobulle, qui disent comment s'en défaire ; le journal dit la sauvegarde retentée réussie, l'immunité, la malédiction, l'armure et l'arme rongées. Mode meneur, clavier et lecteur d'écran : les mêmes textes que les autres états (aucun bouton nouveau). Tout en français et en anglais.

**Équilibrage** (`npm run equilibrage`, groupe de départ à 4 classes ; « avant » : le code de `main`, « après » : celui-ci).
- Sur 100 parties, toute la grille : les lignes sans monstre modifié ne bougent pas ; celles du blême, du hezrou et du golem bougent par hasard de 7 points au plus, sauf deux (pont niv. 17 extrême, embuscade niv. 20 élevée) refaites sur 300 parties.
- Sur 300 parties (niv. 8, 11, 17, 20 ; élevée et extrême ; pont, embuscade, crypte), après réglage : crypte et embuscade bougent de 3 points au plus (embuscade niv. 17 élevée 97 % → 94 % ; crypte niv. 8 extrême 92 % → 90 %). Le pont (golem de pierre) : sa Lenteur prenait la place de ses coups, les héros gagnaient 11 points au niveau 17 en extrême (65 % → 76 %). Réglage de la troupe, pas du SRD : le poids de la Lenteur dans le choix du golem passe de 2 à 1 (65 % → 73 % ; niveau 20 extrême 81 % → 83 %, élevée 92 % → 94 %).
- Campagnes (`npm run equilibrage campagne 40 recits`, avant/après) : 5 points au plus (nuit, chemin élevé : 73 % → 68 % ; tombeau, chemin élevé : 80 % → 75 % ; gouffre, chemin élevé : 80 % → 75 %).

**Tests** : `tests/diminuer.test.ts` (chaque état posé, retenté et levé ; puanteur à l'avant et à l'arrière ; lycanthropie du coup au repos long ; corrosion avec plancher ; noms retirés de `simplifie` ; tour jamais perdu ; fichiers d'avant ; textes FR et EN) ; `tests/monstres.test.ts` (compte : 100 simplifiés) ; les copies de référence des textes.

### Actions légendaires (ticket #205, ligne 3 de « Des monstres plus fidèles au SRD »)
Chacun des 30 monstres légendaires (23 convertis par `scripts/monstres.mjs`, 7 écrits à la main) a sa liste d'actions du SRD (`legendaire.actions`), au lieu de répéter l'attaque principale. 10 monstres de plus se jouent comme dans le SRD (90 simplifiés au lieu de 100) ; les autres jouent toutes leurs actions, mais gardent d'autres capacités notées.

**Cadrage.** Le client veut qu'un dragon bleu ne frappe pas comme un kraken : valeurs lues dans `scripts/srd-monstres.json`, le joueur voit les actions dans la fiche et le journal, tout en français et en anglais ; les anciens combats, campagnes et monstres maison se rouvrent. *Hypothèses* : tirage uniforme parmi les actions disponibles ; « se déplace de la moitié de sa vitesse » n'est pas joué, on garde l'attaque ; « charmé ou agrippé » se réduit à « agrippé ou avalé » (le jeu ne retient pas qui a charmé un héros). Hors périmètre : les autres lignes du plan, les actions de repaire, de nouveaux monstres.

**Conception.** `ActionLegendaire` (types.ts) : `nom`, `srd` (nom anglais), puis une seule forme parmi `attaque` (numéro dans la liste du monstre), `sort` (une attaque ou un sort écrit dans l'action : « Bond » est une seule Lacération, Rayon ardent a ses rayons) et `soin`, plus `sans: 'charmeOuAgrippe'` et `unParTour`. `Coup` reçoit `action` et `sort` ; `Monstre.legendairesPrises` retient les actions `unParTour` de la manche (effacé quand la manche des monstres commence). Dans `combat.ts`, `case 'fin'` crée toujours `coups` emplacements légendaires ; `derouler` appelle `tirerLegendaire` au moment du coup : il liste `actionsLegendaires` (pas reprise cette manche, condition vraie, au moins un héros à portée, soin seulement si le monstre est blessé), tire avec `auSort` (le générateur de la partie : un combat enregistré se rejoue pareil) puis joue l'attaque par le chemin d'un coup normal (jet, CA, couvert, états, sauvegardes, réactions), ou rend les PV. Sans action disponible, le coup est perdu sans message. `attaqueDuCoup` remplace `attaquesDe(m)[coup.attaque]` partout. Un sort légendaire ne passe pas par le contresort (le coup n'est jamais « premier ») et ne consomme ni `fois` ni `recharge` du monstre. Sans `actions`, comportement d'avant. Le script lit `m.legendary` : une attaque nommée (« makes one X attack ») devient `attaque` si le monstre a cette attaque seule, sinon `sort` (copie à un coup) ; « casts S » devient `sort` si S est dans la table `SORTS` ; « regains N Hit Points » devient `soin` ; « uses X » devient `attaque` quand X est un pouvoir du monstre. Noms français : `LEGENDAIRES` (monstres-noms.mjs). Journal : `journal.legendaire.action` et `journal.legendaire.soin` (valeur `l:` : nom français ou `srd`). Fiche et infobulle : ligne « Actions légendaires » dans `particularites`.

**Ce qui est joué.** Toutes les actions des 30 monstres, sauf le Bouclier chatoyant de la licorne (Shimmering Shield : des PV temporaires, que les monstres n'ont pas ici), noté dans `simplifie`. Le script passe chaque texte du SRD par la même conversion que les autres pouvoirs (`pouvoir`) : sauvegarde, dégâts, un héros ou un rang. Les effets que le texte ne nomme pas sont dans `ETATS_LEGENDAIRES` :
- Magie hilarante (−1d6 aux jets) et Poids des ans (un niveau d'épuisement, −2 aux jets) : maudit ; Miasme nocif (−2 à la CA) : armure rongée jusqu'à la fin du prochain tour ; Bannissement (neutralisé) : entravé, car un héros ne perd jamais son tour ; Encre toxique : aveuglé et empoisonné.
- Vol dissimulé (`etat: 'invisible'`) : le dragon bleu est invisible jusqu'à sa prochaine attaque. Pas qui ébranle le monde : tout un rang à terre, sans sauvegarde. Téléportation mortelle et radieuse : les dégâts sont joués, pas le déplacement.
- Drain psychique : un Vol de souvenirs sur un héros tenu, et 5 PV rendus. Pour qu'il serve, les tentacules de l'aboleth agrippent (DD 14 pour se libérer), comme dans le SRD.
- Sans usage ici : vitesse réduite ou nulle, assourdi, repoussé, désavantage à la concentration de la Nuage d'insectes.

**Équilibrage** (`npm run equilibrage 100 guerrier,roublard,clerc,magicien 11,14,17,20 élevée`, « avant » : option `sans-actions`, qui rend aux légendaires leur attaque principale). Les rencontres de boss bougent de 3 points au plus : dragon niv. 11 100 % → 97 %, niv. 14 100 % → 100 %, niv. 17 95 % → 97 %, niv. 20 50 % → 52 % ; les autres rencontres ne changent pas. Campagnes (`npm run equilibrage campagne 20`, niveaux 1 à 10) : sans monstre légendaire, sans changement.

**Tests** : `tests/legendaires.test.ts` (tirage rejoué, sort une fois par manche, Drain psychique avec et sans héros agrippé, dégâts et état de chaque effet propre, monstre étourdi ou abattu, boss en phase, ancien combat et monstre sans `actions`, fiche en français et anglais, données) ; `tests/monstres.test.ts` (compte : 90 simplifiés) ; `tests/langue-journal.test.ts` (deux messages) ; les copies de référence.

### Jouer la défense, 1 sur 2 (ticket #209, ligne 4 de « Des monstres plus fidèles au SRD »)
Première moitié de la ligne « La défense et les sorts » : ce qui se joue avec les règles que le jeu a déjà. 10 monstres de plus se jouent comme dans le SRD (251 au lieu de 241, pour 80 simplifiés au lieu de 90). La seconde moitié (division des gelées, nuages, ténèbres, pas brumeux, contresort, bénédiction, coups tranchants et perforants) est un autre ticket.

**Cadrage.** Le client veut que trois capacités de défense ne soient plus « simplifiées » : se cacher après l'attaque, l'esquive et l'absorption d'un élément. Valeurs du SRD, jamais inventées ; le joueur voit ce que sait faire le monstre avant de lancer sa carte. Hypothèses : se cacher est une action bonus (aucun coup perdu) ; le DD 15 est celui de l'action « Se cacher » du SRD ; le jeu n'a pas de distance, donc un monstre caché est visé avec un désavantage, sans jet de Perception ; le bonus est la compétence Discrétion du SRD (champ `skill` de `scripts/srd-monstres.json`), sinon le modificateur de Dextérité.

**Les monstres.**

| Capacité | Monstres | Ce qui est joué |
|---|---|---|
| Fuite agile (« Nimble Escape », 6) | gobelin sbire, gobelin (guerrier), gobelin archer, chef gobelin, panthère, tigre, tigre à dents de sabre | se cacher. Le gobelin (guerrier), le gobelin archer et le chef gobelin sont écrits dans `monstres.ts` ; le chef garde « Redirect Attack » dans `simplifie` |
| « Cunning Action » (2) | assassin, espion | se cacher |
| Esquive (« Evasion », 1) | assassin | esquive |
| Absorption (4) | golem d'argile (acide), golem de chair (foudre), golem de fer (feu), tertre errant (foudre) | absorption |

(Le SRD compte 6 monstres avec « Nimble Escape » : les 3 gobelins, la panthère et les deux tigres, soit 7 profils avec le gobelin archer ; le ticket en annonçait 7 monstres. Les 10 monstres qui sortent de `simplifie` sont l'assassin, l'espion, le gobelin sbire, le gobelin guerrier, la panthère, les deux tigres, les golems d'argile et de fer et le tertre errant ; le chef gobelin et le golem de chair gardent une autre capacité notée.) Le golem de chair garde « Aversion to Fire » dans `simplifie`. « Deathless Agility » (vampirien et familier du vampire) est laissé de côté, comme prévu au ticket.

**Les règles.**
- **Se cacher** (`cache: { dd, bonus }` dans le profil) : à la fin du tour du monstre (`finTourMonstre`, donc après son dernier coup, une seule fois par manche, jamais pour un coup légendaire ni un coup au passage), s'il est debout, capable d'agir et pas déjà invisible, il tire une carte du destin des monstres : d20 + `bonus` contre `dd` (15). Réussi, il a l'état `invisible` fragile (le même que celui du début de combat) : les héros le visent avec un désavantage (`cible invisible`) jusqu'à son prochain coup ou jusqu'à ce qu'une zone le touche. Le journal dit « se cache » ou « tente de se cacher, sans y arriver », avec la carte tirée. Un monstre qui n'attaque pas (endormi, étourdi, effrayé…) ne se cache pas. En mode meneur, c'est automatique après l'attaque choisie. Se désengager et foncer (« Disengage », « Dash ») ne sont pas joués : le jeu n'a pas de déplacement libre.
- **Zone et monstre caché** : une carte de zone (sauvegarde ou dégâts automatiques) qui touche un monstre à l'état fragile le lui retire. Avant ce ticket, seule l'attaque du monstre le retirait.
- **Esquive** (`esquive: true`) : contre une sauvegarde de Dextérité qui permet la moitié des dégâts (zones de héros, riposte), la réussite ne coûte rien et l'échec la moitié. Les autres sauvegardes ne changent pas. Entravé, étourdi, paralysé ou endormi (inconscient), le monstre perd l'esquive. L'aperçu l'annonce : la moitié des dégâts, sans chance d'effleurer.
- **Absorption** (`absorbe: TypeDegats[]`) : un coup de cet élément (attaque, sort, zone, piège, renfort d'élément d'une arme) rend au monstre autant de PV que de dégâts, sans dépasser son maximum, au lieu de le blesser. Elle remplace l'immunité ou la résistance au même élément : la conversion retire l'élément de `immunites`. Un coup à deux éléments (arme et feu) blesse avec l'arme et soigne avec le feu : les PV sont rendus après les dégâts, donc après le passage éventuel d'une phase de boss. Un monstre mort n'est pas soigné. C'est `selonType` (qui rend 0 pour un élément absorbé) et `soinAbsorbe` qui portent la règle, pour les coups et pour l'aperçu.
- **Limites connues** : une zone du terrain (« Zone dangereuse ») qui blesse un monstre caché ne le révèle pas (le ticket parle des cartes de zone) ; l'enduit d'arme à épreuve de Dextérité tient compte de l'esquive, bien qu'aucun objet n'en donne encore ; un monstre égaré, ralenti, soulevé, dominé, sans sort (silence) ou qui soigne n'attaque pas, donc ne se cache pas. Le joueur automatique évite les cartes dont l'élément soigne la cible (`ia.ts`). Copié dans l'éditeur de monstres maison, un monstre qui absorbe devient immunisé à cet élément (il n'absorbe plus, mais n'y est pas vulnérable).
- **Journal et aperçu** : « Golem de fer absorbe le coup et regagne 12 PV. » (`journal.absorbe`, un événement de genre `soin`) ; l'aperçu de la carte écrit « : soigne 12 PV » à la place de « 0 », plafonné au maximum de la cible. À PV pleins, « regagne 0 PV ».
- **Fiche et infobulle** : trois lignes de plus dans `particularites` (« Se cache après son attaque (Discrétion +6, DD 15) : … », « Esquive : … », « Absorbe : feu (ces dégâts le soignent…) »), en français et en anglais.
- **Compatibilité** : sans ces champs (combat enregistré, campagne en cours, monstre maison), rien ne change. Copier un de ces monstres dans l'éditeur de monstres maison est signalé comme capacité laissée de côté (`trait`).

**Équilibrage** (`npm run equilibrage 100 guerrier,roublard,clerc,magicien 1,3,5,8,11 modérée,élevée`, l'argument `sans-cache` rejoue sans la fuite agile). Deux lignes bougent de plus de 2 points, au niveau 3 « élevée » : embuscade 95 % → 85 %, dragon 71 % → 64 %. Histoires (40 parties par ligne) : au plus 10 points, dans les deux sens, car une partie en vaut 2,5. L'embuscade de niveau 3 dépasse les 8 points visés ; elle est gardée, à 85 % de victoires. Piège de lecture : se cacher tire une carte du destin des monstres, donc tous les jets qui suivent dans un combat de gobelins changent.

**Tests** : `tests/defense.test.ts` (se cacher réussi et raté, avec la carte du journal ; coup puis caché ; désavantage ; pas de tentative sans attaque, déjà invisible ou à terre ; zone qui révèle ; mode meneur ; esquive réussie, ratée et entravé, étourdi, paralysé, endormi ; absorption de l'acide, de la foudre et du feu, plafond, PV pleins, arme et feu ; aperçu et journal en français et en anglais ; fiche et infobulle ; combat enregistré et monstre maison ; noms retirés de `simplifie`) ; `tests/monstres.test.ts` (le compte du tableau) ; les copies de référence `tests/langue-*.reference.json` (journaux de combats avec gobelins, fiches des 12 monstres touchés).

### Jouer la défense, 2 sur 2 : le type de coup et la division des gelées (ticket #212)
Première partie de ce qui reste de la ligne 4 de « Des monstres plus fidèles au SRD » : le type de coup des armes, la division des gelées et les monstres qui ne craignent que certains coups. Les nuages, les ténèbres, le pas brumeux, le contresort et la bénédiction restent pour le ticket suivant. 4 monstres de plus se jouent comme dans le SRD (255 au lieu de 251, pour 76 simplifiés au lieu de 80) : le pouding noir, la gelée ocre, le buisson éveillé et l'arbre éveillé. Le tréant garde « Animate Trees ».

**Cadrage.** Le client veut qu'un coup d'épée divise une gelée et qu'un maillet ne la divise pas ; que la foudre la divise aussi ; que la fiche d'une arme dise « tranchant », « perforant » ou « contondant ». Hypothèses : le type de coup est une étiquette en plus du type de dégâts (`arme`, `contondant`…), qui ne change pas ; le double apparaît au même rang, sans jet d'initiative ; la division n'a aucun choix, même en mode meneur.

**Conception.**
- `TypeCoup = 'tranchant' | 'perforant' | 'contondant'` ; `Attaque.coup` (héros) et `AttaqueMonstre.coup` ; `ProfilMonstre.divise: { seuil, types }` et `ProfilMonstre.coups: { immunites, resistances, vulnerabilites }`.
- Armes (`armes.ts`) : table `COUPS` de chaque arme (table des armes du SRD). Une attaque d'arme sans `coup` (carte d'avant, carte de classe « avec l'arme ») prend celui de l'arme tenue, sinon celui de l'attaque de base de la classe, sinon contondant (poings). Une arme dont la magie change tout le type de dégâts (javeline de foudre…) n'a plus de coup.
- `combat.ts` : `selonType(m, montant, type, h, coup)` ; `blesserMonstre(…, h, coup)` ; `divise()` dit si le coup est de ceux qui divisent, `partager()` crée le double. Le double reprend la mécanique des renforts (`arrivee`, plafond de 8 monstres debout, noms renumérotés, journal réécrit).
- Conversion : `scripts/monstres.mjs` lit « Split » (`divise`), le type de coup de chaque attaque (`coup`) et les immunités, résistances ou vulnérabilités d'un seul des deux coups tranchant ou perforant (`coups`). Les monstres écrits à la main reçoivent leurs coups par `COUPS_ECRITS` (`monstres.ts`).

**Les règles.**
- **Division** (pouding noir, gelée ocre : seuil 10 PV, tranchant ou foudre). Le SRD dit « subjected to Lightning or Slashing damage » : le coup divise même quand l'immunité du monstre en annule les dégâts (ces deux monstres sont immunisés contre la foudre et le tranchant). Le critère « dégâts réels d'au moins 1 » de la préparation du ticket aurait rendu la division impossible : la préparation est corrigée. Le passage à la moitié des PV (Bloodied) le divise aussi, quel que soit le coup. Il faut que le monstre soit debout après le coup, qu'il n'ait pas déjà été divisé deux fois (grande, moyenne, puis petite taille : `fois`, `Monstre.divisions`), qu'il ait au moins `seuil` PV, et qu'il reste de la place (8 monstres debout au plus). Sinon pas de division, et le journal le dit (`journal.divise.plein`) quand c'est la place qui manque.
- **Partage** : `moitie = floor(pv / 2)` ; l'original et le double reçoivent chacun `moitie`, comme dans le SRD. Aucun PV de plus au total. Les deux gardent le même maximum de PV.
- **Une division par coup** : chaque coup d'une carte à plusieurs coups divise (dans la limite de 8) ; un coup n'en déclenche pas deux. Un coup avec deux types (arme tranchante et feu) divise par sa part tranchante. Les zones, sorts et pièges de foudre divisent chaque monstre touché une fois.
- **Coups tranchant ou perforant seuls** (5 monstres : buisson éveillé, arbre éveillé, tréant, pouding noir, gelée ocre) : sur des dégâts d'arme (type `arme`), leur immunité, résistance ou vulnérabilité vise le seul type de coup du SRD ; avant, elle était perdue. Le contondant reste géré par le type de dégâts `contondant`. Les armes magiques passent comme avant (le jeu ne distingue pas les armes non magiques).
- **Journal** : « Gelée ocre 1 se divise : 26 PV pour Gelée ocre 1, 26 PV pour Gelée ocre 2, qui agira à la manche suivante. » (`journal.divise`).
- **Fiche et infobulle** : « Se divise : un coup tranchant ou foudre, ou le passage à la moitié de ses PV… » et « Immunisé contre les coups d'arme de type : tranchant » (`particularites`) ; l'infobulle de la carte écrit « , coup tranchant » ; la fiche de l'arme écrit « Coup tranchant. ». Français et anglais.
- **Compatibilité** : sans ces champs (combat enregistré, campagne en cours, carte maison, monstre maison), rien ne change. Copier une gelée dans l'éditeur de monstres maison est signalé comme capacité laissée de côté (`trait`).

**Reste noté, avec sa raison.** Le double d'une gelée agit à la manche suivante, comme les renforts, et non à l'initiative du monstre d'origine. Cet écart est voulu et garde la mécanique d'invocation existante. Le double repart d'un monstre neuf : il ne reprend ni les états ni les PV maximum modifiés de l'original, seulement son rang et sa phase. Limite connue : une arme tranchante enduite d'un élément de division (un seul coup, deux appels de dégâts sur la même cible) peut diviser deux fois ; un monstre confus ou dominé qui frappe un des siens ne divise pas avec ses coups d'arme.

**Équilibrage** (`npm run equilibrage`, groupe de départ guerrier, roublard, clerc, magicien, niveaux 1 à 20, 100 parties) : aucune rencontre prête ne bouge, car aucune ne contient de monstre qui se divise ou qui craint un seul coup (même mesure avant et après, ligne pour ligne). Rencontres d'histoire touchées (« La mare aux fées » : mare-crapauds, mare-vase, mare-bois ; niveaux 4, 5, 8 ; 200 parties) : au plus 8 points d'écart, sur les lignes « extrême » (par exemple mare-vase niveau 4 : 75 % → 67 %), le reste à 4 points ou moins. Campagnes (`npm run equilibrage campagne 60 mare,5,12`) : « La mare aux fées » 75 % → 77 % (modérée) et 60 % → 65 % (élevée) ; les campagnes libres de niveau 5 et 12 ne bougent pas.

**Tests** : `tests/division.test.ts` (type de coup de chaque arme, fiche et infobulle, division par tranchant et par foudre, pas de division par contondant ni perforant, PV partagés, seuil, coup raté, 8 monstres, une division par coup, arme et feu, zone de foudre, mode meneur, journal, fiche et infobulle FR et EN, monstres à coup nommé, carte d'avant sans coup, monstre maison), `tests/monstres.test.ts` (compte du tableau).

### Jouer la défense, 2 sur 2 : bénédiction, pas brumeux, contresort, ténèbres et nuage (ticket #215)
Fin de la ligne 4 de « Des monstres plus fidèles au SRD ». Les monstres lancent Bénédiction (Bless), Pas brumeux (Misty Step), Contresort (Counterspell), Ténèbres (Darkness) et Nappe de brouillard (Fog Cloud) avec les valeurs du SRD ; ces cinq noms quittent `simplifie`. 2 monstres de plus se jouent comme dans le SRD (257 au lieu de 255, pour 74 simplifiés au lieu de 76) : la liche et le glabrezu n'ont plus rien de noté pour ces sorts ; les autres monstres qui les lancent (archimage, mage, prêtre, acolyte, couatl, oni, drider, géant des nuages, méphite de glace) gardent d'autres capacités notées.

**Cadrage.** Le client veut que les héros voient le monstre lancer ces sorts et en subissent l'effet, dans le journal comme sur la fiche. Hypothèses : un sort en action bonus ne coûte aucune attaque ; les usages par jour du SRD deviennent des usages par combat (`fois`) ; les usages que le SRD partage entre plusieurs sorts d'une même ligne (« Divine Aid », « Protective Magic ») sont comptés sort par sort, sauf la réaction du Bouclier et du Contresort, qui est la même (voir plus bas).

**Corrections à la préparation du ticket.** Le moteur n'avait aucune concentration pour les monstres : elle est créée (`Monstre.concentre`). Les rangs n'ont pas de limite de places, le cas « rang d'arrivée sans place » ne se pose donc pas. Le manteau obscur n'a que « Darkness Aura », un trait et non le sort Ténèbres : il reste dans `simplifie` avec ce nom. La nappe de brouillard (Fog Cloud) est bien un sort de ces monstres (géant des nuages, méphite de glace), et non un souffle. Le Contresort n'est pas une attaque : c'est une réaction, `ProfilMonstre.contresort`.

**Conception.**
- `AttaqueMonstre` : `actionBonus`, `soutien: 'beni'`, `rang: 'change'`, `zone: 'voile'`, `voitTout` (vision lucide du glabrezu). `ProfilMonstre.contresort: { dd, fois? }`. `Monstre.concentre`, `contres`, `contreManche`. `Partie.voile: { rang, jusqua, source, nom, voitTout? }`. Tous optionnels : un combat enregistré, une campagne en cours et un monstre maison s'ouvrent sans changement.
- `scripts/monstres.mjs` : quatre entrées de plus dans `SORTS` (le Contresort lit le DD et les usages de son bloc d'incantation) ; les cinq noms quittent `SORTS_OMIS`. Le bloc « bonus » du SRD donne `actionBonus` (Bénédiction, Pas brumeux, et Ténèbres du drider). `npm run monstres` régénère `src/donnees/monstres.json` ; les profils écrits à la main (liche, glabrezu) sont modifiés dans `monstres.ts`.
- `combat.ts` : `jouerBonus` (début du tour de chaque monstre, un sort en action bonus au plus), `lancerVoile`, `voileSur`, `finConcentrationMonstre`, `contrerParMonstre`.

**Les règles.**
- **Bénédiction** (prêtre 3, acolyte 1, couatl 2) : en action bonus, au début du tour, si aucun monstre debout n'est déjà béni et si le monstre ne se concentre pas déjà. Le monstre et jusqu'à deux autres alliés debout (ceux de l'avant d'abord) reçoivent `beni` jusqu'à la fin de sa concentration : +2 aux attaques et aux sauvegardes. Elle ne se cumule pas. Le monstre attaque ensuite normalement.
- **Pas brumeux** (archimage 3, mage 3, géant des nuages à volonté) : en action bonus, une fois par tour, il change de rang quand il est en danger : une zone dangereuse sur son rang et pas sur l'autre, ou un monstre sans attaque de contact (ou blessé) à l'avant que d'autres monstres couvrent. Il ne saute pas sur un rang qui cache une fosse connue ni sur un rang aussi dangereux. Entravé, à terre ou tenu à distance, il ne bouge pas. S'il arrive sur une fosse, il la subit (`piegeMonstre`). Son élan est remis à zéro.
- **Contresort** (archimage et mage, 3 par combat, DD du bloc ; liche, à volonté, DD 20) : quand un héros joue une carte qui dépense un emplacement, le premier monstre debout capable d'agir, pas réduit au silence, qui n'a pas déjà contré cette manche et qui a un usage de reste essaie. Le héros fait une sauvegarde de Constitution contre son DD. Ratée : le sort n'a aucun effet, l'action est perdue, mais **l'emplacement n'est pas dépensé** ; la règle est la même quel que soit le niveau du sort (SRD 5.2.1). Un seul monstre essaie par sort. La réaction du Bouclier et celle du Contresort sont la même : une parade déjà faite cette manche empêche de contrer, et inversement.
- **Ténèbres** (glabrezu à volonté, oni 1, drider en action bonus avec recharge 5-6) et **nappe de brouillard** (géant des nuages à volonté, méphite de glace 1) : le sort remplace l'attaque (sauf le drider). Il voile le rang du monstre pendant 2 manches, tant que le monstre se concentre : les héros attaquent avec un désavantage ce qui s'y trouve, et ce qui s'y trouve attaque avec un désavantage, sauf le glabrezu (vision lucide). Une seule zone à la fois. Le monstre la lance quand aucune autre n'est active, qu'il ne se concentre pas déjà, et qu'il n'est pas seul à y perdre la vue (au plus un monstre qui attaque sur son rang, sauf s'il voit à travers).
- **Concentration d'un monstre** : un coup qui le blesse sans l'abattre lui demande une sauvegarde de Constitution (DD 10 ou la moitié des dégâts) ; ratée, la zone disparaît et les alliés ne sont plus bénis. Un monstre abattu, endormi, effrayé, paralysé… perd sa concentration (au début de la manche suivante pour l'incapacité).
- **Journal, fiche, infobulle** : « Prêtre lance Bénédiction : Prêtre, Ogre reçoivent +2… », « Mage lance Contresort contre Boule de feu de Morgane. », « Glabrezu lance Ténèbres : le rang avant des monstres devient difficile à voir… », en français et en anglais ; la fiche liste chaque sort et le Contresort (`particularites`) ; les motifs de désavantage « cible dans le voile » et « attaquant dans le voile » s'ajoutent aux aperçus. Le rang voilé porte une étiquette (« Ténèbres : désavantage »), avec son infobulle, comme le couvert et la zone dangereuse.
- **Mode meneur** : Ténèbres et nuage se choisissent comme les autres sorts du monstre. Bénédiction et Pas brumeux (en action bonus) et le Contresort se jouent selon les règles de l'ordinateur ; le meneur ne les décide pas à la main (reste à faire : les lui proposer, avec un nouveau choix dans l'écran du meneur).
- **Numéros d'attaque** : les sorts d'effet sont toujours les derniers de la liste d'un monstre converti (`scripts/monstres.mjs`), pour que l'attaque annoncée, les usages et les recharges d'un combat enregistré avant le ticket gardent leur sens.
- **Limite connue** : le Contresort ne s'applique qu'aux cartes qui dépensent un emplacement (le SRD l'applique à tout sort, tours de magie compris) : un monstre n'use pas sa réaction sur un tour de magie. Un sort en action bonus d'un monstre ne peut pas être contré par un héros.

**Équilibrage** (`npm run equilibrage 30 guerrier,roublard,clerc,magicien 1,5,11,17 modérée,élevée`, l'argument `sans-defense` rejoue sans ces sorts). Sans réglage, le Contresort des mages et de la liche faisait perdre aux héros jusqu'à 20 points (« Le sanctuaire du mage noir », niveau 17 élevée : 95 % → 78 % ; la liche de « Le gouffre » : 90 % → 57 % des campagnes). Composition réglée, sans toucher aux valeurs du SRD : « Le sanctuaire du mage noir » (palier 17) commence par le mage et son garde, et compte au plus un mage ou un archimage, un assassin ; « Le trône de la liche » (palier 17) garde au plus 2 âmes-en-peine et 2 vampiriens, sans vampire ; le boss du « Gouffre » a des âmes-en-peine, des vampiriens et un gardien-bouclier autour de lui, sans vampire. Résultat (60 parties) : toutes les lignes de la grille de niveaux 1, 5, 11 et 17 (modérée, élevée) bougent de 3 points ou moins ; niveau 17 « mage noir » 100/95/83 % → 100/93/93 % (modérée, élevée, extrême : l'extrême est plus facile de 10 points, car il n'a plus trois archimages) ; niveau 17 « trône de la liche » extrême 98 % → 93 % ; groupe barbare, paladin, occultiste, druide aux niveaux 14 et 20 : inchangé à 7 points près. Histoires (40 campagnes, chemin modérée) : inchangées à 3 points près (« Le gouffre », 60 campagnes : 90 % en modérée, 77 % en élevée, comme avant).

**Tests** : `tests/sorts-defense.test.ts` (les cinq noms quittent `simplifie`, usages du SRD, Bénédiction avec ses alliés, son +2, sans cumul, concentration rompue, prêtre abattu ou endormi ; Pas brumeux en danger, sans danger, entravé, sans usage, fosse ; Contresort raté et réussi, emplacement gardé, une fois par manche, usages, deux monstres, endormi ou silence, sort de zone ; Ténèbres et nuage, désavantage, durée, une zone à la fois, concentration, monstre abattu ; mode meneur ; journal, fiche et infobulle en français et en anglais ; combat enregistré et monstre maison), `tests/monstres.test.ts` (compte du tableau).

### Les sorts de protection et de soin des monstres (ticket #218)
Suite de la ligne 5 de « Des monstres plus fidèles au SRD ». Les monstres lancent Sanctuaire (Sanctuary), Image miroir (Mirror Image), Restauration partielle (Lesser Restoration), Restauration suprême (Greater Restoration), Dissipation de la magie (Dispel Magic), Dissipation du Mal et du Bien (Dispel Evil and Good), Apaisement des émotions (Calm Emotions, nommé « Calme des émotions » dans le ticket) et Esprit impénétrable (Mind Blank). Ces huit noms quittent `simplifie`, comme neuf autres sorts qui n'ont pas d'usage dans ce combat (voir plus bas). 16 monstres de plus se jouent comme dans le SRD (273 au lieu de 257, pour 58 simplifiés au lieu de 74).

**Cadrage.** Le client veut que le monstre joue les sorts qui servent dans un combat, avec les valeurs du SRD, et que le journal, la fiche et l'infobulle les nomment. Hypothèses : le sort remplace l'attaque du monstre (il n'est pas en action bonus : le SRD 5.2.1 lui donne la même place que les autres sorts de son bloc) ; il n'est lancé que s'il sert (un allié blessé, un état à lever, un effet de sort à retirer) ; la liste des états levés est celle des cartes du jeu (`sorts.ts`) ; « Dispel Magic » retire un seul effet de sort au héros, le plus récent ; la forme du lanceur (Shapechange) et les illusions (Major Image) sont le ticket suivant.

**Préparation reprise, avec corrections.** Le champ s'appelle `leve` (et non `purge`) : il porte aussi `tous` pour Apaisement des émotions. Les monstres n'avaient ni sanctuaire ni image miroir : le ticket ajoute leur effet côté héros qui attaquent. L'état `rempart` d'une Protection contre le Mal et le Bien ne protège que des aberrations, célestes, élémentaires, fées, fiélons et morts-vivants : les héros sont humanoïdes, il ne servirait à rien (retrait avec raison). « Animate Dead » est déjà joué par les phases de la liche (« Les morts se relèvent ») et du seigneur momie (« Sarcophages ouverts », #76) : il quitte `simplifie` sans devenir une attaque.

**Conception.**
- `AttaqueMonstre` : `protege` (`sanctuaire`, `mirage`, `esprit`), `leve` (`etats`, `tous`), `dissipe`. Toutes de type `soutien`, sans dégâts, et optionnelles : un combat enregistré, une campagne en cours, une carte maison et un monstre maison s'ouvrent sans changement ; un monstre copié dans l'éditeur garde ses autres capacités.
- `scripts/monstres.mjs` : huit entrées de plus dans `SORTS` (`formeSort`), `SORTS_OMIS` raccourci, et une table `SORTS_SANS_USAGE` (nom → raison). Les usages par jour du SRD donnent `fois`. `npm run monstres` régénère `src/donnees/monstres.json`. Dans `monstres.ts`, la liche, le seigneur momie et le glabrezu reçoivent « Dissipation de la magie » en dernière attaque (les numéros d'attaque d'un combat enregistré gardent leur sens).
- `combat.ts` : `protectionUtile` (quand lancer), `lancerProtection`, `aProteger`, `aLever`, `aDissiper`, `rompreFragiles` ; `ciblesPossibles` écarte un monstre sous sanctuaire (`sansSanctuaire`) ; `attaquer` consomme une image miroir ; `selonType` et `poserEtat` ferment l'esprit d'un monstre sous Esprit impénétrable.

**Les règles.**
- **Sanctuaire** (acolyte, couatl) : le monstre protège l'allié debout le plus blessé (au tiers de ses PV ou moins) qui n'est pas déjà protégé, s'il reste un autre monstre visable. Les héros ne peuvent plus le viser (attaques et sorts à cible), jusqu'à son prochain coup : l'attaque ou le souffle de ce monstre lève le sanctuaire. Le sort part une fois les coups de la manche donnés, pour protéger l'allié pendant le tour des héros. Les zones l'atteignent encore. Le dernier monstre visable reste visable, comme pour les héros.
- **Image miroir** (cloaker) : trois images sur le lanceur, quand il est blessé et sans image, une fois par combat. Chaque touche d'un héros, coup critique compris, détruit une image et ne blesse pas ; les sorts de zone passent.
- **Restaurations** (prêtre, couatl, déva, planétar, solaire, sphinx, licorne selon le SRD) : lève sur le lanceur d'abord, puis sur un allié, les états des cartes du jeu : partielle, aveuglé, paralysé, empoisonné, entravé ; suprême, ces cinq-là plus effrayé, gêné et à terre. Seulement s'il y a un état à lever. Un monstre effrayé ou paralysé n'agit pas : c'est un allié qui le libère.
- **Dissipation de la magie** (prêtre, sphinx, seigneur momie, liche, glabrezu…) : retire à un héros l'effet de sort le plus récent (béni, foi, armure, hâte, vol, images, sanctuaire, invisible, héroïsme, espoir, résistances, globe, antimagie, esprit, rempart, arme magique, bouclier de feu, peau, aura de vie). Seulement si un héros en porte un ; les états de classe et d'objet ne comptent pas. La concentration de l'auteur continue pour ses autres cibles.
- **Dissipation du Mal et du Bien** (planétar, solaire, licorne) : seul l'effet « mettre fin à un charme ou une peur » est joué : lève effrayé, fasciné ou dominé sur un allié. La protection contre les êtres surnaturels n'a pas d'usage (voir plus bas).
- **Apaisement des émotions** (licorne) : lève effrayé et fasciné sur tous les alliés qui en souffrent.
- **Esprit impénétrable** (archimage) : sur le lanceur, quand un héros du groupe a une carte à dégâts psychiques, de charme ou de domination. Plus de dégâts psychiques, ni charme ni domination.
- **Lancer comme les autres sorts** : usages par jour (`fois`), action bonus quand le SRD le dit (« Divine Aid », « Phantasms » : au début du tour, sans perdre l'attaque), sinon choix automatique au hasard parmi les attaques utiles ; les sorts d'un même bloc « 3/Day » partagent leurs usages (`reserve`), choix du meneur (`choixDuMeneur`), contresort d'un héros, silence. Le sort ne part que s'il sert.
- **Journal, fiche, infobulle** : « Prêtre lance Dissipation de la magie : Anselme perd un effet de sort (béni). », « Prêtre lance Restauration partielle : Ogre s'en libère (entravé). », « Acolyte lance Sanctuaire sur Ogre. », en français et en anglais ; la fiche et l'infobulle (`figure|…`) listent chaque sort.

**Sorts retirés de `simplifie`, avec leur raison** (table `SORTS_SANS_USAGE` du script) :
- **Fly** (Vol) : le combat se joue sur deux rangs ; voler ne change ni la portée ni les cibles.
- **Gaseous Form** (Forme gazeuse) : le lanceur y perd ses attaques ; rien de plus à faire à la vapeur.
- **Wind Walk** (Marche sur le vent) : déplacement sur de longues distances, sans effet sur deux rangs.
- **Dimension Door** (Porte dimensionnelle) : téléportation lointaine ; le changement de rang du Pas brumeux existe déjà.
- **Control Water** (Contrôle de l'eau) : agit sur une étendue d'eau ; le terrain d'un combat n'en a pas.
- **Resurrection** (Résurrection) : une heure à lancer, impossible en plein combat.
- **Create Undead** (Création de mort-vivant) : une minute à lancer, la nuit seulement, impossible en plein combat.
- **Protection from Evil and Good** (Protection contre le Mal et le Bien) et **Magic Circle** (Cercle magique) : ils protègent contre aberrations, célestes, élémentaires, fées, fiélons et morts-vivants ; les héros sont humanoïdes, aucune de leurs attaques n'est visée.
- **Animate Dead** (Animation des morts) : déjà joué par les phases de la liche et du seigneur momie (#76) ; aucun monstre converti ne le lance.

**Ce qui reste noté dans `simplifie`** (58 monstres) : la forme du lanceur (Shapechange, 12 monstres), les illusions (Major Image, 6), Shield, Invisibility, Greater Invisibility, Banishment et Slow, et les capacités uniques (têtes de l'hydre, redirection du chef gobelin, Possession, etc.), pour les tickets suivants.

**Limites connues.** L'aperçu des chances d'un héros contre un monstre sous images ne compte pas les images. Un monstre ne protège que par Sanctuaire quand un autre monstre reste visable. Pas de nouveau choix dans l'écran du meneur : ceux qui prennent l'action s'y proposent comme les autres sorts du monstre, ceux en action bonus se jouent selon les règles de l'ordinateur.

**Équilibrage** (`npm run equilibrage 40 guerrier,roublard,clerc,magicien`, `… paladin,barbare,druide,magicien 11,17,20`, `npm run equilibrage campagne 20`, avant et après). Groupe de départ : identique, aucune rencontre ne contient ces monstres. Groupe de haut niveau (paladin, barbare, druide, magicien) : aucune ligne ne bouge de plus de 5 points (« Embuscade » niveau 20 extrême 63 % → 68 %, « Crypte » niveau 17 extrême 95 % → 100 %). Campagnes : identiques. Aucune composition n'a dû changer.

**Tests** : `tests/sorts-protection.test.ts` (les noms quittent `simplifie`, chaque retrait a sa raison, Sanctuaire non visé, levé à l'attaque, dernier monstre visable, pas lancé seul ni sans blessé ; Image miroir, trois images, une par coup ; Restaurations, état levé, pas lancées sans état ; Dissipation, effet retiré, rien à dissiper, état de classe ignoré ; Apaisement ; Esprit impénétrable ; combat enregistré ; combats automatiques ; journal, fiche en français et en anglais), `tests/monstres.test.ts` (compte du tableau : 58), `tests/langue-*.test.ts` (noms et clés du journal).

### Les auras et les regards des monstres (ticket #221, suite de la ligne 5 de « Des monstres plus fidèles au SRD »)
Les monstres jouent leurs auras et leurs regards : peur (Unnerving Gaze, Fear Aura, Vile Appearance), autorité (Aura of Authority), babillage (Gibbering), ténèbres (Darkness Aura) et charme du vampire (Charm). Aberrant Ground et Shriek quittent `simplifie` avec leur raison. 8 monstres de plus se jouent comme dans le SRD (281 au lieu de 273, pour 50 simplifiés au lieu de 58).

**Cadrage.** Le client veut que les capacités qui agissent sur les héros proches du monstre, ou qui le regardent, se jouent avec les règles du SRD : distance, DD, sauvegarde, durée, immunité de 24 heures. Le texte du SRD (`scripts/srd-monstres.json`, `src/donnees/srd-texte-en.json`) gagne sur le ticket s'ils se contredisent. Les états `effraye` et `gene` (charme) existent : aucun état nouveau. Critères repris du ticket : les neuf capacités quittent `simplifie` ; la peur se joue au début du tour du héros, un échec l'effraie, une réussite l'immunise pour le combat, un héros déjà protégé de la peur ne lance pas de dé ; l'autorité n'agit que si le capitaine est debout et capable d'agir ; ce qui n'a aucun effet ici sort avec sa raison ; le journal, la fiche et l'infobulle disent le monstre, le héros et la capacité, en français et en anglais ; le mode meneur n'y choisit rien ; un combat enregistré, une campagne, une carte maison et un monstre maison s'ouvrent sans changement.

**Préparation reprise, avec corrections.** Les monstres qui portaient ces noms dans `simplifie` sont bien ceux du ticket ; #218 n'en avait traité aucun. Le diable enchaîné est en fait le **diable à chaînes** (Chain Devil), le capitaine hobgobelin est converti par le script, le vampire est écrit à la main. Le SRD dit que le regard du diable est une **réaction** (une seule par manche) et que le **Charme du vampire est une action bonus** : le ticket ne le disait pas, le SRD gagne. Le jeu n'a aucune surprise ni alerte : le cri du champignon n'a pas d'effet ici (retrait avec raison). La mante obscure voit dans sa propre obscurité grâce à sa vision aveugle (« Blindsight 60 ft. »), comme le glabrezu voit dans la sienne.

**La règle « à portée ».** Le jeu a des rangs, pas de mètres. Pour 30 pieds et moins : le rang du monstre et le rang voisin. Pour 60 pieds : deux rangs. Avec deux rangs (avant, arrière), tout ce qui est à 30 pieds ou moins est donc toujours à portée, quel que soit le rang du héros ; la règle est écrite une fois (`auraAPortee`, `rangsDePortee` dans `combat.ts`) et sert à toutes les capacités ci-dessous, pour le jour où il y aura plus de rangs. « Dans l'aura » se lit donc : le monstre est debout, présent et capable d'agir (ni endormi, ni effrayé, ni fasciné, ni paralysé, ni étourdi, ni interdit, ni banni), et le héros est debout et n'est pas avalé.

**Les règles.**
- **Peur par regard ou aura** (`ProfilMonstre.auras`, genre `peur`) : au début de la manche (le début du tour de chaque héros), chaque héros à portée fait la sauvegarde de Sagesse. Échec : `effraye` jusqu'à la fin de la manche (« until the end of its turn » et « until the start of its next turn » valent la même chose dans un tour commun des héros). Réussite : le héros est immunisé contre **cette aura de ce monstre** pour le reste du combat (les 24 heures du SRD ; `Monstre.epargnes`, clé `aura:<nom>:<héros>`). Un héros qu'un objet protège de la peur ne lance aucun dé. Deux auras de peur en même temps : deux jets, un seul état.
  - **Regard troublant** (Unnerving Gaze, diable à chaînes) : Sagesse DD 15, 30 pieds, réaction : une seule fois par manche, sur le premier héros qui la subit ; le héros doit voir le diable (ni aveuglé, ni avalé, diable pas invisible).
  - **Aura de terreur** (Fear Aura, fosse infernale, Diantrefosse) : Sagesse DD 21, 20 pieds, aucun besoin de voir ; à chaque héros.
  - **Aspect répugnant** (Vile Appearance, guenaude des mers) : Sagesse DD 11, 30 pieds, le héros doit voir la guenaude. Les héros sont humanoïdes : le SRD (bêtes et humanoïdes) les vise tous.
- **Babillage** (Gibbering, babilleur, `genre: 'babil'`) : Sagesse DD 10, 20 pieds, tant que le monstre n'est pas hors d'état d'agir. Échec : le héros est entravé jusqu'à la fin de la manche. Le SRD tire un d8 : 1 à 6, le héros ne fait rien ou se déplace au hasard ; 7 et 8, il frappe au hasard en mêlée, ou ne fait rien s'il ne peut pas. Le jeu n'a pas de déplacement au hasard, et une frappe au hasard contre un allié n'est pas jouée pour un héros : les huit résultats sont joués comme les autres effets qui empêchent d'agir, par une entrave : un héros ne perd jamais son tour. Pas d'immunité : un jet à chaque manche, comme le SRD.
- **Aura d'autorité** (Aura of Authority, capitaine hobgobelin, `ProfilMonstre.autorite`) : 10 pieds, donc tous les monstres. Le capitaine et ses alliés ont l'avantage à leurs attaques et à leurs sauvegardes, tant que le capitaine est debout et capable d'agir (`autoriteSur`). Un désavantage et cet avantage s'annulent. L'aperçu des chances d'un héros contre un monstre couvert l'écrit (« aura d'autorité »).
- **Aura de ténèbres** (Darkness Aura, mante obscure, une fois par jour) : les Ténèbres que le jeu joue déjà (`zone: 'voile'`, #215), une fois par combat ; la mante y voit (`voitTout`).
- **Charme** (Charm, vampire, recharge 5–6) : action bonus, jouée au début de son tour sans coûter l'attaque (`jouerBonus`). Sagesse DD 17, sur un héros visable qui n'est pas déjà gêné ; échec : l'état de charme des autres monstres (`gene`, `charme: true`), sans durée, qui prend fin à la mort du vampire (`EffetMonstre.jusquaMort`, l'état garde le vampire pour source). Un héros protégé par Esprit impénétrable n'est pas charmé. Les 24 heures du SRD sont un combat entier. La morsure consentante n'est pas modifiée (elle demande déjà un héros entravé ou agrippé).

**Retraits avec leur raison** (table `RAISONS_SANS_USAGE` de `scripts/monstres-noms.mjs`) :
- **Aberrant Ground** (Sol aberrant, babilleur) : le terrain difficile ralentit un déplacement en mètres ; le jeu n'a que deux rangs, et changer de rang coûte un déplacement quel que soit le sol.
- **Shriek** (Cri, champignon criard) : le cri prévient les monstres alentour qu'ils ne sont plus surpris ni cachés ; le jeu ne connaît aucune surprise (tous les monstres sont prêts dès la première manche) et le cri ne révèle pas un monstre qui se cache. Le champignon n'a aucune attaque : comme l'hippocampe, il reste « sans attaque ».

**Conception.** Types : `AuraMonstre`, `ProfilMonstre.auras` et `autorite`, `EffetMonstre.jusquaMort`. Moteur (`combat.ts`) : `auras` (appelée par `debutManche` après la puanteur), `sousAura`, `finirCharmes` (à la mort du monstre), `autoriteSur`, `modeAvecAvantage` (sauvegardes et attaques des monstres, `contexteMonstre`, `apercu`), branche « charme » de `jouerBonus`. Conversion : `scripts/monstres.mjs` lit le texte du SRD (`auraDe`, `autoriteDe`, la mante obscure), `npm run monstres` régénère `src/donnees/monstres.json` ; le vampire est écrit à la main dans `monstres.ts`. Textes : `monstre.part.aura.*`, `monstre.part.autorite`, `combat.motif.autorite`, `journal.aura.*`, `journal.charme.fin`, noms anglais dans `attaques-en.ts`. Le meneur ne choisit rien (auras automatiques, comme les actions légendaires ; le charme est une action bonus du monstre). Un combat enregistré avant le ticket n'a aucun de ces champs : rien ne change pour lui ; un monstre maison ne les a pas ; un monstre copié dans l'éditeur garde ses autres capacités et l'écran dit qu'il laisse de côté ses auras (`laisse: trait`).

**Ce que le joueur voit.** Le journal : « Diantrefosse effraie Anselme (Aura de terreur). », « Anselme ne craint plus Diantrefosse (Aura de terreur) : cela n'aura plus d'effet sur lui pendant ce combat. », « Babilleur égare Anselme (Babillage) : Anselme est entravé jusqu'à la fin de la manche. », « Le charme de Vampire sur Anselme prend fin. » La sauvegarde du héros nomme la capacité. La fiche du monstre et l'infobulle `figure|…` listent chaque aura (nom, DD, caractéristique, réaction, immunité ; pas de distance, car tout est à portée) ; l'aura d'autorité aussi. Tout en français et en anglais ; clavier et lecteur d'écran comme les autres lignes de la fiche (aucun bouton nouveau).

**Limites connues.** Le regard du diable est une réaction : le jeu n'a qu'un héros à la fois au début de la manche, le premier de la liste. Le charme du vampire ne peut pas être contré par un héros (comme les autres sorts en action bonus). La durée « 24 heures » est un combat.

**Équilibrage** (`npm run equilibrage`, l'argument `sans-auras` rejoue le jeu d'avant le ticket, mêmes graines). Aucune composition n'a dû changer.
- Groupe de départ (guerrier, roublard, clerc, magicien), niveaux 1, 5, 8 (60 parties) puis 11 et 17 (100 parties), toutes difficultés : seule la « Crypte » contient un monstre touché (le vampire, niveau 11). Les autres lignes sont identiques. « Crypte » niveau 11 extrême : 56 % → 66 % sur 100 parties, 64 % → 69 % sur 400 parties (l'écart de la première mesure est du hasard) ; élevée : 99 % → 99 %.
- Groupe de haut niveau (paladin, barbare, druide, magicien), niveaux 14 et 20, élevée et extrême, 80 parties : aucune ligne ne bouge de plus de 1 point.
- Campagnes (`npm run equilibrage campagne 30 recits`, puis 120 parties pour les deux histoires de niveau 11) : « gouffre » chemin élevé 75 % → 76 %, « forge » (le diable à chaînes) chemin élevé 72 % → 64 % sur 120 parties, 70 % → 66 % sur 300 parties ; toutes les autres lignes bougent de 4 points au plus sur 30 parties, sauf « gouffre » et « forge » chemin élevé (73 % → 63 % et 70 % → 57 % sur 30 parties, du hasard : 1 point pour « gouffre » sur 120 parties, 4 points pour « forge » sur 300). Aucune ne dépasse 8 points sur la mesure la plus fiable.

**Tests** : `tests/auras.test.ts` (chaque capacité : sauvegarde ratée, réussie, immunité gardée ; héros protégé ; monstre étourdi, paralysé, endormi ou mort sans aura ; deux auras ; portée par rang ; avantage du capitaine aux attaques et aux sauvegardes ; charme posé, jamais sur un héros déjà charmé, levé à la mort du vampire ; mode meneur ; journal, fiche et noms en français et en anglais ; monstre sans ces champs ; copie dans l'éditeur ; noms retirés de `simplifie`, chaque retrait a sa raison ; un combat automatique par monstre touché), `tests/monstres.test.ts` (compte du tableau : 50), `tests/langue-*.test.ts` (noms et clés du journal, copies de référence).

### Les réactions et les défenses propres à un monstre (ticket #226, suite de la ligne 5 de « Des monstres plus fidèles au SRD »)
Trois capacités qui changent un coup reçu se jouent : **Redirect Attack** (chef gobelin), **Deflect Missile** (géant de pierre) et **Reflective Carapace** (tarrasque). Cinq capacités quittent `simplifie` avec leur raison. 24 monstres de plus se jouent comme dans le SRD (305 au lieu de 281, pour 26 simplifiés au lieu de 50).

**Cadrage.** Le client veut qu'un héros qui tire sur un géant de pierre voie le tir réduit et, si tout est arrêté, de la force renvoyée sur lui s'il rate sa sauvegarde ; que le héros qui vise le chef gobelin voie le chef changer de place avec un allié, qui reçoit le coup ; et qu'un dragon d'argent adulte n'ait plus « Shapechange » dans sa fiche, le jeu disant pourquoi. Le texte du SRD (`scripts/srd-monstres.json`, `src/donnees/srd-texte-en.json`) gagne sur le ticket s'ils se contredisent : il n'y avait aucune contradiction. Aucun état nouveau. Hypothèses : « à portée » suit la règle écrite à #221 (`auraAPortee`, 5 pieds : avec deux rangs, tout l'autre camp des monstres) ; une réaction par monstre et par manche, comme pour les héros (la parade et le contresort du même monstre comptent aussi) ; la taille « Petit ou Moyen » se lit dans le SRD (`ProfilMonstre.grand`, posé par le script pour les monstres convertis, par la liste `GRANDS_ECRITS` de `monstres.ts` pour les autres) ; les dés de 1d10 + 6 sont joués à leur valeur moyenne, 11 (comme tous les dégâts du jeu).

**Préparation reprise, avec corrections.** Le compte du ticket est le bon : chef gobelin, géant de pierre et tarrasque portaient ces noms dans `simplifie`. Ni #221 ni #218 n'y avaient touché. Le critère 7 dit « Deathless Agility » : il s'agit du vampirien (`monstres.ts`) et du familier du vampire (converti). Une seule table, `RAISONS_SANS_USAGE` (`scripts/monstres-noms.mjs`, née à #221), reçoit les cinq retraits, y compris les deux sorts (`Shapechange` et `Major Image` sortent de `SORTS_OMIS`) ; pas de seconde table `CAPACITES_SANS_USAGE`, qui aurait fait doublon.

**Ce qui est joué.**
- **Redirect Attack** (`ProfilMonstre.redirige`, réaction) : déclencheur = une attaque, à l'arme ou par un sort à jet d'attaque, contre le chef (pas une zone, qui n'a pas de cible). Le chef échange son rang avec l'allié debout, présent, Petit ou Moyen (le plus en forme), à portée ; l'allié devient la cible, le jet d'attaque se fait contre lui. Pas de réaction : sans allié (seul, allié mort, ou allié Grand ou plus), chef endormi, effrayé, fasciné, paralysé, étourdi, interdit, aveuglé ou mort, ou réaction déjà jouée cette manche. Point d'entrée : `redirection` dans `attaquer`.
- **Deflect Missile** (`ProfilMonstre.detourne = { reduit, dd, force, recharge }`, réaction, recharge 5–6) : seulement un tir (attaque à distance, pas un sort de zone) qui touche et fait des dégâts contondants, perforants ou tranchants (`arme` ou `contondant`). Les dégâts, après résistances, baissent de 11. Tombés à 0, le tireur fait une sauvegarde de Dextérité (DD 17) ; échec : 11 dégâts de force. La réaction est épuisée (`Monstre.detourneEpuisee`) jusqu'à un 5 ou un 6 au début d'une manche (`preparer`, même tirage que les attaques à recharge) et compte comme la réaction de la manche (`Monstre.reagiManche`). Point d'entrée : `devierTir`, appelée par `blesserMonstre` avec l'indicateur `tir`.
- **Reflective Carapace** (`ProfilMonstre.carapace`, trait) : Projectile magique et tout sort à jet d'attaque à distance qui vise le tarrasque : 1d6 au dé du jeu (`alea`), de 1 à 5 le sort ne fait rien, à 6 il ne fait rien non plus et ses dégâts, sans jet, frappent le lanceur (`carapace`, appelée au début de `attaquer` et dans `frapper` pour Projectile magique). Un sort de zone qui touche le tarrasque n'est pas visé : il joue normalement. Un tarrasque étourdi garde sa carapace (trait passif).
- Conversion (`scripts/monstres.mjs`) : les trois textes sont lus dans le SRD par expression régulière, chef gobelin et géant de pierre inclus dans la lecture même s'ils sont écrits à la main (leurs valeurs sont comparées au texte du SRD par `tests/reactions-monstres.test.ts`).

**Pas encore jouées (le ticket suivant).** Blurred Form (méphite de vapeur), Shadow Stealth (ombre), Adhesive (mimique), Pursuit (nalfeshnee) restent dans `simplifie` sous leur nom d'origine, avec les autres capacités uniques (têtes de l'hydre, Possession, Drain, etc.). Le ticket prévoyait cette coupure (« Si tout ne tient pas dans une seule PR »).

**Retraits avec leur raison** (table `RAISONS_SANS_USAGE` de `scripts/monstres-noms.mjs`) :
- **Shapechange** (12 monstres, sort) : la forme (un animal, une brume, un autre visage) sert à passer inaperçu ou à voyager, pas à mieux se battre : le monstre garde ses attaques et sa fiche, et les héros sont déjà face à lui. Le dragon d'argent adulte n'affiche plus « Shapechange ».
- **Major Image** (6 monstres, sort) : une illusion sans matière qui ne blesse personne et ne change ni un coup ni une défense : le jeu n'a ni décor à tromper ni jet d'enquête pour la percer.
- **Mucus Cloud** (aboleth) : le nuage de mucus n'existe que sous l'eau : aucun combat du jeu ne s'y joue.
- **Ink Cloud** (2 monstres) : le nuage d'encre n'existe que sous l'eau : aucun combat du jeu ne s'y joue.
- **Deathless Agility** (vampirien et familier du vampire) : se désengager et foncer ne sont pas joués (le jeu n'a pas de déplacement libre, comme pour la fuite agile du ticket #209) : la réaction n'a plus rien à faire.

**Conception.** Types : `ProfilMonstre.grand`, `redirige`, `detourne`, `carapace` ; `Monstre.reagiManche` et `detourneEpuisee` (optionnels : un combat enregistré avant le ticket s'ouvre comme avant). Moteur (`combat.ts`) : `peutReagir`, `devierTir`, `redirection`, `carapace` avant `blesserMonstre` ; `preparer` recharge la déviation. Journal : `journal.redirige`, `journal.devie.tir`, `journal.devie.force`, `journal.devie.evite`, `journal.carapace`, `journal.carapace.renvoi` (mots `redirection`, `deviation`, `carapace`). Interface : trois lignes de `particularites` (fiche et infobulle `figure|…`), `monstre.part.redirige`, `monstre.part.detourne`, `monstre.part.carapace` en français et en anglais, sans distance en pieds. L'éditeur de monstres maison signale ces capacités comme « laissées de côté » quand on copie un de ces monstres, et garde ses autres capacités.

**Mode meneur.** Les réactions se jouent toutes seules : le meneur ne les choisit pas et ne voit aucun choix en plus (elles ne sont pas des attaques du monstre). Les défenses passives (la carapace) n'ont aucun choix.

**Limites connues.** La déviation vise le tireur (le SRD dit « une créature que le géant voit à 60 pieds » : le tireur est la plus naturelle, et un tireur invisible n'est pas visé). La redirection se joue sur la cible de l'attaque, pas sur la cible d'un balayage (`enchaine`) : un chef touché par un balayage ne réagit pas. Les réactions du même monstre ne se partagent que par `reagiManche`, la parade et le contresort gardant leurs marques (`pare`, `contreManche`) : aucun monstre du SRD n'en cumule deux. Projectile magique gratuit, ou lancé avec un emplacement plus haut, renvoie les dés de base du sort. Une carte à plusieurs attaques de sort (Rayon ardent) ne lance le d6 de la carapace qu'une fois pour tout le sort. Le tarrasque n'est ni Petit ni Moyen : la redirection ne le vise jamais.

**Équilibrage** (`npm run equilibrage`, l'argument `sans-reactions` rejoue le jeu d'avant le ticket, mêmes graines). Aucune composition n'a dû changer : aucune rencontre prête ni histoire ne bouge de plus de 8 points.
- Groupe de départ (guerrier, roublard, clerc, magicien), tous niveaux et difficultés, 40 parties : seules bougent les lignes qui contiennent un chef gobelin ou un géant de pierre. Sur 40 parties le hasard seul fait bouger de 10 points ; les six lignes les plus touchées (géant de pierre, niveaux 5 à 14, élevée et extrême) refaites sur 300 parties : au plus 6 points de moins (« Pont » niveau 5 extrême 71 % → 65 %, niveau 14 extrême 83 % → 77 %), les autres de 0 à 4 points.
- Groupe de haut niveau (paladin, barbare, druide, magicien), niveaux 11, 14, 17 et 20, élevée et extrême, 100 parties : aucune ligne ne bouge de plus de 1 point.
- Campagnes (`npm run equilibrage campagne 30 recits`) : « givre » 70 % → 67 % (modérée) et 67 % → 63 % (élevée) ; les autres lignes sont identiques.

**Tests** : `tests/reactions-monstres.test.ts` (chaque capacité : réaction qui se joue, qui ne se joue pas faute de condition, recharge ; échange de rang du chef ; réduction et renvoi du géant ; tarrasque sur 1–5 et sur 6 ; noms retirés de `simplifie`, chaque retrait a sa raison ; mode meneur ; journal, fiche et infobulle en français et en anglais ; combat enregistré et monstre maison sans les champs ; un combat automatique par monstre touché), `tests/monstres.test.ts` (compte du tableau : 26), `tests/langue-*.test.ts` (clés du journal, copies de référence).

### Les monstres qui font venir d'autres monstres ou se nourrissent des héros tombés (ticket #229, suite de la ligne 5 de « Des monstres plus fidèles au SRD »)
Cinq capacités se jouent : **Loathsome Limbs** (troll), **Create Specter** (âme-en-peine), **Animate Trees** (tréant), **Consume Life** et **Vanish** (feu follet). Deux capacités quittent `simplifie` avec leur raison. 5 monstres de plus se jouent comme dans le SRD (310 au lieu de 305, pour 21 simplifiés au lieu de 26 : troll, âme-en-peine, tréant, membre de troll et feu follet).

**Cadrage.** Le client veut qu'un troll qui reçoit un gros coup tranchant perde un membre qui se bat seul ; qu'un héros qui meurt près d'une âme-en-peine se lève en spectre à son service ; que le tréant fasse venir ses arbres ; que le feu follet boive la vie d'un héros à 0 PV puis disparaisse. Le texte du SRD (`scripts/srd-monstres.json`, `src/donnees/srd-texte-en.json`) gagne sur le ticket. Il le contredit en cinq points, tous suivis :
- **Loathsome Limbs** : « si le troll finit **un tour** blessé après avoir subi 15 dégâts tranchants ou plus **pendant ce tour** », quatre fois par jour. Le jeu lit « tour » comme une carte ou l'attaque de base d'un héros (les dégâts tranchants d'une même carte s'additionnent, pas ceux de deux cartes), plus le début de manche pour les sorts qui se répètent ; seuls les coups de la phase des héros comptent ; le troll compte ses membres (`Monstre.membres`, 4 au plus par combat). Le SRD fait agir le membre juste après le tour du troll ; comme tous les renforts du jeu (`invoquer`, phases et division), il agit à la manche suivante (hypothèse du ticket). L'épuisement du troll par membre perdu n'est pas joué (le jeu n'a pas d'épuisement pour les monstres) et le membre ne repousse pas.
- **Create Specter** : le SRD veut un **cadavre** humanoïde à 10 pieds, mort depuis moins d'une minute, et non un héros à 0 PV. Le jeu n'a pas de mort définitive, mais un héros meurt (`Heros.mort`) quand il rate trois jets du destin : c'est le cadavre. L'esprit se lève alors, à l'instant de la mort, si une âme-en-peine debout et capable d'agir est à portée (`auraAPortee`, 10 pieds : avec deux rangs, toujours). Un héros à 0 PV qu'on relève n'est jamais transformé. Tous les héros sont humanoïdes (le jeu n'a pas d'autre type de héros) : la condition est toujours vraie. Sept spectres au plus par âme-en-peine, comptés par `Monstre.maitre`.
- **Animate Trees** : c'est une **action** du SRD (une fois par jour), et les arbres ont le profil du **tréant** lui-même (pas l'arbre éveillé), sans cette capacité : ils ont donc 138 PV chacun. Le jeu la joue au début du tour du tréant, sans lui coûter son attaque (comme les sorts en action bonus), une fois par combat, s'il y a de la place, jusqu'à deux arbres (le tréant n'en anime pas plus qu'il n'en a debout). Les arbres agissent à la manche suivante, ne donnent pas d'XP de plus et tombent avec le tréant (le SRD : « until … the treant dies » ; `journal.arbres.tombent`).
- **Consume Life** : action bonus, sauvegarde de Constitution DD 10 d'un héros à 0 PV, encore vivant, à portée (5 pieds : avec deux rangs, toujours) ; échec : il meurt (`Heros.mort`, la mort du jeu, qu'une carte « ranimer » défait) et le feu suit 3d6 PV, sans dépasser son maximum. Un feu follet étourdi, endormi ou réduit au silence ne la joue pas.
- **Vanish** : action bonus, invisible tant que la concentration dure, fin anticipée par une attaque ou par Consume Life. Le jeu la joue en fin de manche, quand le feu follet a perdu plus d'un tiers de ses PV et n'a pas servi son action bonus : il se protège comme avec les autres sorts de protection. Une concentration rompue (un coup, une sauvegarde de Constitution ratée) le rend visible (`Monstre.concentre = 'disparition'`, qui reprend `finConcentrationMonstre`).

**Préparation reprise, avec corrections.** Le compte du ticket est le bon : troll, âme-en-peine, tréant, membre de troll (Troll Spawn) et feu follet (trois noms) portaient ces noms dans `simplifie`. #226 n'y avait pas touché. `invoquer` acceptait déjà un appel hors phase ; il prend un maître (`Monstre.maitre`), écrit alors son propre message et rend les monstres venus. Le SRD ne demande pas de nouvelle règle « à portée » : `auraAPortee` suffit. Le troll et l'âme-en-peine sont écrits à la main (`monstres.ts`) : leurs valeurs sont comparées au texte du SRD par `tests/invocations-monstres.test.ts`. Le tréant, le membre de troll et le feu follet sont convertis : le script lit « Animate Trees », « Consume Life » et « Vanish » dans le SRD par expression régulière. Le critère 5 dit « action bonus » pour les arbres, et parle de l'arbre éveillé : le SRD dit une action et le profil du tréant ; on suit le SRD. Le critère 4 parle d'un héros qui tombe à 0 PV par l'attaque de l'âme-en-peine : le SRD dit un cadavre, on suit le SRD.

**Retraits avec leur raison** (table `RAISONS_SANS_USAGE` de `scripts/monstres-noms.mjs`) :
- **Troll Spawn** (membre de troll) : le membre devient un troll après 24 heures, ou se flétrit : un combat ne dure pas ce temps, et le membre est déjà un monstre qui se bat seul.
- **Ephemeral** (feu follet) : le feu follet ne peut ni porter ni tenir d'objet : cela ne change rien à ses attaques, à sa défense ni à ses déplacements.

**Conception.** Types : `ProfilMonstre.membre`, `leve`, `arbres`, `consomme`, `disparition` ; `Monstre.maitre`, `membres`, `tranchant`, `arbresAnimes` et `concentre: 'disparition'` (tous optionnels : un combat enregistré avant le ticket s'ouvre comme avant). Moteur (`combat.ts`) : `invoquer` rend les monstres venus ; `detacherMembres` (après chaque tour de héros et au début de manche) ; `leverEsprit` (à la mort d'un héros par `destinee`, ou par Consume Life) ; `capaciteAutomatique` (les arbres, puis le vol de vie, avant les sorts en action bonus, une seule capacité par monstre et par tour : `bonusManche`) ; `disparaitre` (en fin de manche). Les dégâts tranchants d'un tour s'additionnent dans `blesserMonstre` (coup `tranchant` d'arme). Journal : `journal.membre`, `journal.membre.plein`, `journal.specter`, `journal.specter.plein`, `journal.arbres`, `journal.consomme`, `journal.disparait`, `journal.disparition.fin`. Interface : cinq lignes de `particularites` (fiche et infobulle `figure|…`), `monstre.part.membre`, `leve`, `arbres`, `consomme`, `disparition`, en français et en anglais, sans distance en pieds. L'éditeur de monstres maison signale ces capacités comme « laissées de côté » (`invocation` ou `trait`) quand on copie un de ces monstres, et garde ses autres capacités.

### Les petits traits des monstres (ticket #231, suite de la ligne 5 de « Des monstres plus fidèles au SRD »)
Cinq capacités se jouent : **Blurred Form** (méphite de vapeur), **Aversion to Fire** (golem de chair), **War Cry** (géant du givre), **Adhesive** (mimique) et **Protection** (gardien animé). Deux capacités quittent `simplifie` avec leur raison. 7 monstres de plus se jouent comme dans le SRD (317 au lieu de 310, pour 14 simplifiés au lieu de 21 : méphite de vapeur, golem de chair, géant du givre, mimique, destrier noir, demi-dragon et gardien animé).

**Livré en deux temps.** Le ticket prévoit de livrer en deux fois si tout ne tient pas dans une PR : **Pursuit** (nalfeshnee), **Burst of Ingenuity** (sphinx des merveilles) et **Shadow Stealth** (ombre) restent dans `simplifie` et sont le ticket suivant (ils demandent la forme `reaction` de #226 sur un déplacement de héros et une sauvegarde de monstre, et l'état « ténèbres » de #215).

**Cadrage.** Le texte du SRD gagne sur le ticket :
- **Blurred Form** : toute attaque contre le méphite a le désavantage, « unless the mephit has the Incapacitated condition ». Le jeu lit « neutralisé » comme endormi, fasciné, paralysé, interdit, étourdi ou banni (effrayé ne neutralise pas : le méphite effrayé garde son flou). Le motif « forme floue » apparaît dans les chances de toucher (`contexteHeros`).
- **Aversion to Fire** : des dégâts de feu **subis** (après résistance : un coup à 0 dégât ne compte pas) donnent le désavantage aux attaques jusqu'à la fin de son prochain tour. Le SRD parle aussi des jets de caractéristique : le jeu n'en fait pas faire aux monstres. `Monstre.aversion` garde la manche du tour qui y met fin : celle en cours, ou la suivante si le golem a déjà commencé son tour (`tourManche`), par exemple quand une riposte le brûle. Effacé à la fin de ce tour (`finTourMonstre`). Un golem qui a déjà le désavantage ne le double pas.
- **War Cry** (recharge 5-6) : « the giant or one creature of its choice … gains 16 (2d10 + 5) Temporary Hit Points and has Advantage on attack rolls until the start of the giant's next turn ». Hypothèse : le géant se choisit lui-même (le seul bénéficiaire joué). Joué au début de son tour (`capaciteAutomatique`), sans coûter son attaque, s'il n'est pas épuisé (`Monstre.criEpuise`, rechargé dans `preparer` comme la déviation) ; `Monstre.temporaires` encaisse les coups avant les PV (montrés « 149/149 +16 » sur la figure et dans l'infobulle, et au journal quand ils sont perdus ; un effet qui tue d'un coup les ignore) ; `Monstre.criActif` donne l'avantage, effacé au début de son tour suivant.
- **Adhesive** : « A Huge or smaller creature adhered to the mimic has the Grappled condition (escape DC 13). Ability checks made to escape this grapple have Disadvantage. » Le SRD dit « anything that touches it » ; le ticket lit : un héros qui **touche** la mimique au corps à corps. Il est agrippé (forme `prise` de #199, `agrippe`, sans être entravé) ; sa tentative de libération (fin de son tour, Force ou Dextérité) a le désavantage (`desavLibere`, `EtatActif.desavantage`). Rien à distance ; un héros déjà tenu par un monstre n'est pas repris. Tous les héros sont de taille moyenne : la limite « Huge » ne joue pas. Son **pseudopode** agrippe de la même façon (DD 13, désavantage). Sa **morsure** n'agrippe pas : elle a l'avantage et fait plus de dégâts contre un héros agrippé ou entravé.
- **Protection** : « An attack roll hits the wearer of the guardian's amulet while the wearer is within 5 feet […] +5 bonus to AC, including against the triggering attack ». Le gardien accompagne un mage, un archimage ou la liche : le porteur est le lanceur de sorts humanoïde ou mort-vivant le plus puissant du camp au début du combat (`porteurAmulette`) ; l'amulette ne change pas de main s'il tombe. Une réaction par manche (`protegerPorteur`), l'état `bouclier` (+5) jusqu'à la fin de la manche.

**Préparation reprise, avec corrections.** Le compte du ticket (21 avant) est le bon ; il en reste 14. `RAISONS_SANS_USAGE` est bien dans `scripts/monstres-noms.mjs`. La préparation retirait Protection faute de porteur d'amulette : le gardien accompagne pourtant des lanceurs de sorts dans le jeu, elle est donc jouée. Le script lit les quatre textes par expression régulière ; le géant du givre, écrit à la main, porte `cri`.

**Retraits avec leur raison** (table `RAISONS_SANS_USAGE` de `scripts/monstres-noms.mjs`) :
- **Confer Fire Resistance** (destrier noir) : le cauchemar donne sa résistance au feu à un cavalier qui le monte : aucun héros du jeu ne monte un destrier noir, le monstre se bat seul.
- **Draconic Origin** (demi-dragon) : un choix du meneur de jeu (l'élément du dragon parent) qui ne change rien seul : le demi-dragon a déjà son profil, ses résistances et son souffle.

**Conception.** Types : `ProfilMonstre.flou`, `aversionFeu`, `cri`, `colle`, `protection` ; `Monstre.aversion`, `tourManche`, `criActif`, `criEpuise`, `temporaires` ; `PriseMonstre.desavLibere` et `EtatActif.desavantage` (tous optionnels : un combat enregistré, une carte ou un monstre maison d'avant s'ouvrent comme avant). Moteur : `sauver` prend un désavantage en plus. Journal : `journal.aversion`, `journal.cri`, `journal.protection`. Interface : cinq lignes de `particularites` (fiche et infobulle), quatre motifs (`combat.motif.flou`, `cri`, `aversion`, `agrippee`), en français et en anglais, sans distance en pieds. L'éditeur de monstres maison les signale comme « laissées de côté » (`trait`) à la copie.

**Équilibrage** (joueur automatique, groupe de départ). Les histoires ne bougent pas au-delà du hasard. Le cri de guerre rend le géant du givre bien plus dangereux en nombre : deux géants contre un groupe de niveau 7 passent de 94 % à 59 % de victoires en rencontre libre. « Le raid des géants » en prend donc un seul, et deux géants du feu au plus. En difficulté élevée, victoires avant et après : niveau 14, 92 % et 79 % ; niveau 15, 72 % et 75 % ; niveau 16, 74 % et 89 %.

**Tests** : `tests/traits-monstres.test.ts`, `tests/monstres.test.ts` (compte du tableau : 14), `tests/langue-*.test.ts`.

**Mode meneur.** Ces capacités se jouent toutes seules : le meneur ne les choisit pas et ne voit aucun choix en plus (ce ne sont pas des attaques du monstre). Ni l'ordinateur (`ia.ts`, qui ne joue que les héros) ni le meneur n'ont été touchés.

**Limites connues.** Les arbres sont de vrais tréants de 138 PV : un tréant seul dans une rencontre avec de la place en devient trois (aucune rencontre prête ni histoire n'a de tréant). Le membre de troll et le spectre agissent à la manche suivante, alors que le SRD fait agir le membre juste après le tour du troll. L'épuisement du troll n'est pas joué. Le spectre ne se lève que de la mort du héros par le destin ou par Consume Life ; un héros mort d'autre façon (aucune autre n'existe aujourd'hui) ne le ferait pas non plus. Le journal de Consume Life dit d'abord la tentative (`journal.consomme.tente`), puis la sauvegarde, puis la mort. Un feu follet n'a pas à « voir » le héros : il n'y a ni obstacle ni aveuglement de monstre dans le jeu.

**Équilibrage** (`npm run equilibrage`, l'argument `sans-invocations` rejoue le jeu d'avant le ticket, mêmes graines). Une composition a dû changer : « La mare aux fées » (voir ci-dessous). Aucune rencontre prête ni histoire ne bouge de plus de 8 points.
- Groupe de départ (guerrier, roublard, clerc, magicien), niveaux 1, 3, 5, 8, 11, 14, 17 et 20, trois difficultés, 100 parties : seules bougent les rencontres qui ont un troll, une âme-en-peine ou un feu follet. Le plus grand écart est « Embuscade » niveau 5 extrême, 44 % → 38 % ; les autres de 0 à 4 points.
- Groupe de haut niveau (paladin, barbare, druide, magicien), niveaux 11, 14, 17 et 20, élevée et extrême, 100 parties : aucune ligne ne bouge.
- Campagnes (`npm run equilibrage campagne 60 recits`) : « mare » 77 % → 70 % (modérée) et 62 % → 58 % (élevée) ; les autres lignes bougent de 0 à 1 point. Le feu follet buvant la vie d'un héros tombé, le combat final de « La mare aux fées » (la guenaude et ses renforts) penchait de 8 à 10 points (150 campagnes : 73 % → 65 % et 72 % → 62 %) : la composition a été réglée, la rencontre du boss (`RENCONTRE_BOSS_MARE`) ne compte plus que deux feux follets au plus (`maximum`), sans toucher aux valeurs du SRD. Avec ce réglage, 150 campagnes : 75 % → 71 % et 70 % → 67 %.

**Tests** : `tests/invocations-monstres.test.ts` (chaque capacité : elle se joue, ne se joue pas faute de condition, plafonds de monstres et de spectres ; membre sur un coup sous le seuil, contondant et au-dessus, sans nouveau membre pour un membre ; spectre d'un héros qui meurt, sans âme-en-peine debout, sept au plus comptés par maître ; arbres une seule fois, sans place, avec une seule place, par un arbre animé, tréant étourdi ; Consume Life sur 1 et sur 20, sans héros à 0 PV, plafond des PV ; Vanish, fin par l'attaque, le vol de vie ou un coup ; noms retirés de `simplifie`, chaque retrait a sa raison ; fiche et infobulle en français et en anglais ; combat enregistré et copie dans l'éditeur ; un combat automatique par monstre touché), `tests/monstres.test.ts` (compte du tableau : 21), `tests/langue-*.test.ts` (clés du journal, copies de référence).

### Les dernières capacités : poursuite, ingéniosité, élan, tourbillon de sable et bouclier (ticket #235, fin de la ligne 5 de « Des monstres plus fidèles au SRD », sauf le rouilleur, l'hydre et le fantôme)
Six capacités se jouent : **Pursuit** (nalfeshnee), **Burst of Ingenuity** (sphinx des merveilles), **Shadow Stealth** (ombre), **Charge** (allosaure, sanglier-garou), **Whirlwind of Sand** (seigneur momie) et **Shimmering Shield** (licorne, ses actions légendaires). Trois capacités quittent `simplifie` avec leur raison. 11 monstres de plus se jouent comme dans le SRD (328 au lieu de 317, pour 3 simplifiés au lieu de 14 : le rouilleur, l'hydre et le fantôme, laissés au dernier ticket).

**Cadrage.** Le client veut qu'un allosaure qui charge jette le héros à terre et le morde ; qu'un héros qui touche le seigneur momie le voie réagir (CA, changement de rang, aveuglement) ; qu'un héros qui change de rang devant un nalfeshnee le voie se rapprocher, le journal le disant. Le texte du SRD (`scripts/srd-monstres.json`, `src/donnees/srd-texte-en.json`) gagne sur le ticket ; il n'y a eu qu'une contradiction, notée ci-dessous. Aucun état nouveau (`aveugle` et `abri` existent). Hypothèses du ticket reprises : « à portée » suit `auraAPortee` (#221), les distances deviennent des rangs ; les dés sont joués à leur valeur moyenne ; « 2 par jour » devient 2 par combat.

**Préparation reprise, avec corrections.** Le compte du ticket est le bon (14 monstres simplifiés avant, 3 après). Ce qu'il fallait vérifier : **Charge** de l'allosaure est écrite dans l'attaque Claws (« can make one Bite attack against it »), et celle du sanglier-garou dans Tusk ; ni l'une ni l'autre n'était gardée, parce que le script retient le meilleur coup. Il les garde maintenant quand elles portent un élan (`aUnEffet`). **Shimmering Shield** est bien l'action légendaire non jouée de la licorne. Le SRD dit que **Shadow Stealth** est une action bonus sans jet de Discrétion propre : le jeu la joue comme l'action Se cacher (DD 15, Discrétion +6) de la fuite agile. **Pursuit** : le nalfeshnee est à l'avant dans son profil et dans toute rencontre ; il n'est à l'arrière que si la fosse des monstres l'y envoie (Combat libre avec une fosse à l'arrière, PV sous la moitié) : la capacité est donc jouée, et la réaction ne se dépense pas quand il est déjà à l'avant.

**Ce qui est joué.**
- **Charge** (`AttaqueMonstre.si`, forme `elan` de #196). Sanglier-garou, Tusk : 7 (2d6) dégâts perforants en plus et à terre, au premier coup de mêlée ; l'attaque est une combinaison « Javelot et défense » (comme « Javelot et cornes » pour le Gore), l'élan restant au premier coup. Allosaure, Claws : à terre, et une morsure contre ce héros (`ConditionAttaque.suite`, numéro de l'attaque qui suit, trouvé par le script) dans le même tour (`conclureCoup`, un coup `suite`). Une griffe qui rate n'enchaîne pas ; l'élan est dépensé au premier coup de mêlée, touché ou raté ; un héros déjà à terre est mordu aussi (le SRD ne demande pas qu'il soit debout). L'ordinateur joue les griffes de l'allosaure tant que son élan est là, puis revient à la morsure, son meilleur coup (`choisirPourLui`) ; en mode meneur, le meneur choisit librement.
- **Whirlwind of Sand** (`ProfilMonstre.tourbillon = { ca: 2 }`, réaction, une par manche via `peutReagir`). Quand un jet d'attaque d'un héros touche le seigneur momie (`attaquer`, après la protection du gardien) : sa CA monte de 2 contre ce coup et le jet est refait ; puis il se téléporte à l'autre rang (`teleporter` : nouvel élan, fosse) ; chaque héros debout, non avalé, non invisible, près de sa nouvelle place (`auraAPortee`, 5 pieds : tout le groupe avec deux rangs) est aveuglé jusqu'à la fin de son prochain tour (la fin de la manche, ou de la suivante s'il a déjà joué). Le coup peut rater malgré tout, ou toucher malgré +2 : le seigneur a alors quand même changé de rang. Pas de réaction : seigneur aveuglé (il ne voit pas où aller), étourdi, paralysé, endormi, effrayé, fasciné, interdit ou banni ; réaction déjà prise ; rang libre absent (`rangLibre` : une fosse ou une zone dangereuse l'attend à l'autre rang, comme le Pas brumeux).
- **Pursuit** (`ProfilMonstre.poursuite`, réaction). Quand un héros finit un changement de rang (action « rang », Pas brumeux, Foulée : `poursuivre`), le nalfeshnee qui est à l'arrière passe à l'avant, plus près du héros qu'il avance ou qu'il recule. Déjà à l'avant, rien ne se passe et la réaction n'est pas dépensée. Le héros invisible n'est pas vu, un nalfeshnee aveuglé ou qui ne peut pas agir ne réagit pas. Le coup au passage d'un héros qui recule vient du monstre qui le menaçait avant son départ, choisi avant la poursuite.
- **Burst of Ingenuity** (`ProfilMonstre.ingeniosite = { bonus: 2, fois: 2 }`, réaction). Une sauvegarde d'un monstre (le sphinx ou un allié) est ratée (`sauver`) : le sphinx ajoute son bonus, mais seulement si le total atteint alors le DD. Deux fois par combat (`Monstre.ingenieux`), une réaction par manche. Le SRD parle aussi des jets de caractéristique : le jeu n'en fait pas faire aux monstres, et le sphinx ne soutient pas un héros.
- **Shadow Stealth** (`ProfilMonstre.cache.tenebres`). La ligne « Se cacher » de la fuite agile (#209), mais seulement quand l'ombre est sur un rang voilé par des ténèbres (`voileSur`, #215) : le SRD demande la pénombre ou les ténèbres, et le jeu n'a pas de lumière ; les Ténèbres et le nuage sont les seuls rangs sombres. Hors ténèbres, ou source tombée ou neutralisée, elle ne tente rien.
- **Shimmering Shield** (`ActionLegendaire.bouclier = { pv: 10, ca: 2 }`, une par tour). La licorne ou un allié (le plus entamé qui n'a pas déjà la CA en plus) gagne 10 (3d6) PV temporaires (`Monstre.temporaires`, #231 : le plus fort reste, ils ne s'additionnent pas) et l'état `abri` (+2 à la CA) jusqu'à la fin du prochain tour de la licorne. Jouée avec les autres actions légendaires de la licorne (tirage au hasard parmi celles qui sont jouables) ; impossible quand tous ont déjà la CA en plus. La licorne seule se protège elle-même.

**Retraits avec leur raison** (table `RAISONS_SANS_USAGE` de `scripts/monstres-noms.mjs` ; le script ne note jamais un nom qui y figure) :
- **Hit Point maximum** (molosse de la mort, otyugh) : la maladie joue à chaque repos long ou toutes les 24 heures, hors combat ; l'état empoisonné du coup reste joué.
- **Drain** (momie, seigneur momie) : la malédiction dure 24 heures et le jeu ne compte pas les heures ; les soins bloqués du coup sont joués.
- **Fire Form** (élémentaire de feu) : l'élémentaire entre dans l'espace d'une créature et la brûle ; le jeu n'a pas d'espaces où entrer, seulement des rangs.

**Conception.** Types : `ProfilMonstre.tourbillon`, `poursuite`, `ingeniosite`, `cache.tenebres` ; `ActionLegendaire.bouclier` ; `ConditionAttaque.suite` ; `Monstre.ingenieux` (tous optionnels : un combat enregistré, une campagne, une carte maison et un monstre maison d'avant s'ouvrent comme avant). Moteur (`combat.ts`) : `rangLibre`, `teleporter`, `tourbillon`, `poursuivre`, `ingeniosite` (appelée par `sauver`), `cibleBouclier` ; `conditionsDuCoup` rend `suite`. Script : `conditionsDe` lit « can make one Bite attack against it », `aUnEffet` compte l'élan, les réactions Pursuit et Burst of Ingenuity et l'action Shadow Stealth sont lues par expression régulière, Shimmering Shield dans `actionsLegendaires` ; le seigneur momie et la momie sont écrits à la main (`monstres.ts`, valeurs comparées au texte du SRD par les tests). Journal : `journal.tourbillon`, `journal.tourbillon.aveugle`, `journal.poursuite`, `journal.ingeniosite`, `journal.bouclier` (mots `tourbillon`, `poursuite`, `ingeniosite`). Interface : quatre lignes de `particularites` (fiche et infobulle `figure|…`), une fin de ligne d'élan (« puis une morsure contre lui »), en français et en anglais, sans distance en pieds. L'éditeur de monstres maison signale ces capacités comme « laissées de côté » (`trait`) à la copie, et garde les autres.

**Mode meneur.** Ces capacités se jouent toutes seules : le meneur et l'ordinateur ne les choisissent pas (sauf Charge, qui fait partie d'une attaque déjà proposée).

**Limites connues.** Le tourbillon ne se joue que contre un jet d'attaque (arme ou sort), pas contre une zone. Le seigneur momie choisit l'autre rang et aveugle tous les héros qu'il voit (le SRD : « each creature of its choice »). La licorne protège d'abord le plus entamé, pas le meilleur choix tactique. Un sphinx ne donne pas +2 à un jet de caractéristique.

**Équilibrage.** Mesuré avant/après avec `npm run equilibrage … sans-capacites` (groupe de départ, difficultés élevée et extrême). Seul le tourbillon de sable du seigneur momie pèse : le combat final du « Tombeau du soleil » au niveau 8 passait de 72 % à 26 % de victoires (le seigneur aveugle le groupe et se dérobe aux coups), et la campagne « tombeau » de niveau 5 perdait 25 à 32 points. On a donc réglé la composition, jamais les valeurs du SRD :
- `tombeau-seigneur` : au plus une momie et une âme en peine en renfort. La campagne « Tombeau du soleil » (150 parties) : 79 % et 69 % de campagnes gagnées (chemins modéré et élevé), contre 76 % et 63 % avant.
- `gouffre-garde` (niveau 17) : un seul seigneur momie. 200 parties, niveaux 17 puis 20 : élevée 98 % et 88 % (100 % et 88 % avant), extrême 68 % et 85 % (76 % et 71 % avant). La dernière ligne reste plus facile de 14 points : sans ce plafond, elle perdait 15 points et la ligne extrême du niveau 17 en perdait 17.
La composition de `gouffre-cloches` ne change pas : ses lignes bougent de 0 à 4 points.
Les autres capacités (poursuite, ingéniosité, ombre, élan de l'allosaure et du sanglier-garou, bouclier de la licorne) ne font bouger aucune rencontre prête ni histoire de plus de 8 points. Les mesures sont de 40 à 300 parties par ligne : l'écart de quelques points reste du bruit.

**Tests** : `tests/capacites-restantes.test.ts` (élan de l'allosaure et du sanglier-garou : dégâts, à terre, morsure, une seule fois, héros déjà à terre ; tourbillon : CA +2 qui fait rater, coup qui touche malgré tout, échange de rang, aveuglement, une réaction par manche, seigneur étourdi, sans rang libre ; poursuite : à l'arrière, déjà à l'avant, réaction prise, héros invisible ; ingéniosité dépensée seulement si elle sert, deux fois au plus, une réaction par manche ; discrétion de l'ombre avec et sans ténèbres ; bouclier de la licorne ; retraits avec leur raison ; mode meneur ; journal, fiche et infobulle en français et en anglais ; combat enregistré et monstre maison sans les champs ; un combat automatique par monstre touché), `tests/monstres.test.ts` (compte du tableau : 3).

### Les trois dernières capacités : antennes, têtes et Possession (ticket #240, fin de la ligne 5 de « Des monstres plus fidèles au SRD »)
Le plan se termine : le rouilleur (**Antennae**, **Reflexive Antennae**, **Multiattack**), l'hydre (**Multiple Heads**, **Reactive Heads**) et le fantôme (**Possession**) quittent `simplifie`. Aucun des 331 monstres du SRD ne garde de capacité simplifiée (0).

**Cadrage.** Le client veut qu'un rouilleur ronge l'armure de métal d'un guerrier à coups d'antennes (deux sauvegardes, CA −1 à chaque échec, comme la vase corrosive) et réagisse quand on le touche ; qu'une hydre morde autant de fois qu'elle a de têtes, perde une tête sous un gros coup et la repousse (deux pour une) en retrouvant 20 PV, sauf après du feu ; qu'un fantôme prenne le corps d'un héros sans lui voler son tour. Le texte du SRD (`scripts/srd-monstres.json`, `src/donnees/srd-texte-en.json`) gagne s'il contredit le ticket.

**Préparation reprise, avec corrections.** Le compte est le bon (3 monstres simplifiés avant, 0 après). Corrigé : **le jeu ne savait pas qu'une armure ou une arme est en métal** (la fiche ne garde que la CA ; `Heros.armure` n'existait pas) : `Heros.armure` (optionnel, copié de la fiche) est ajouté, avec les listes `ARMURES_DE_METAL` et `ARMES_SANS_METAL`. Un héros sans armure ni arme choisie (personnage type, combat enregistré) porte celles de sa classe : armure de métal pour guerrier, paladin et clerc, arme de métal pour guerrier, paladin, clerc, roublard et barbare (hypothèse). `rongerArmure` et `rongerArme` (#203) sont appelables hors d'un coup. Les attaques d'opportunité n'avaient qu'un drapeau par manche (`Monstre.opportunite`) : `Monstre.opportunites` compte les réactions de plus. **Destroy Metal** (objets posés) et **Iron Scent** (flairer le métal) restent sans usage : le jeu n'a aucun objet posé ni aucune recherche à faire ; le script les écarte déjà (`SANS_USAGE`) sans les noter.

**Ce qui est joué.**
- **Antennae** (`AttaqueMonstre.antennes`, type `souffle`, `seul`, `proche`, Dextérité DD 11, `ensuite`). Derrière la morsure, **deux fois** (`suiteFois = 2`) : deux sauvegardes, deux effets. Le héros annoncé, s'il a du métal non magique ; sinon un autre héros au contact qui en a ; sinon l'antenne est perdue (`journal.antennes.perdues`). Raté : l'armure de métal perd 1 de CA (`rongerArmure`, jamais sous 10), sinon l'arme de métal perd 1 pour toucher (`rongerArme`, jusqu'à `ARME_ROUILLE_MAX` = 4). Une armure ou une arme magique n'est pas visée.
- **Reflexive Antennae** (`ProfilMonstre.antennesReflexes`, réaction via `peutReagir` : une par manche, jamais étourdi). Un jet d'attaque le touche (`attaquer`, après la colle) : une Antennae sur l'attaquant, s'il est au contact (`auraAPortee`, 5 pieds) et a du métal à ronger ; sinon la réaction n'est pas dépensée.
- **Multiple Heads** (`ProfilMonstre.tetes = 5`, `Monstre.tetes` : absent = celles du profil). Le SRD lit « un seul tour » : le jeu prend le **tour d'un héros**, c'est-à-dire la manche de ce héros (`Monstre.degatsTour`, par héros, remis à zéro à chaque manche) ; quand un même héros cumule 25 PV ou plus, une tête meurt (une seule par héros et par manche, `perdreTete` dans `blesserMonstre`). La dernière tête coupée tue l'hydre. À la fin de son tour (`finTourMonstre` → `repousserTetes`), elle repousse 2 têtes par tête morte depuis son dernier tour et regagne 20 PV, sauf si elle a reçu des dégâts de feu (`Monstre.feu`, même par une part du coup). **Hypothèse : plafond de 10 têtes** (`TETES_MAX`), le SRD n'en donne pas.
- **Multiattack de l'hydre** : autant de morsures que de têtes vivantes (la liste de coups se lit sur `tetesDe`).
- **Reactive Heads** : au début de chaque manche, `Monstre.opportunites = têtes − 1` ; chaque attaque d'opportunité après la première en consomme une (`menace` et l'action « rang »). Une hydre à une tête n'a que sa réaction.
- **Possession** (`AttaqueMonstre.possession`, recharge 6, Charisme DD 13, un héros au contact). **Un héros ne perd jamais son tour** : réussie, le héros est immunisé jusqu'à la fin du combat (`Monstre.epargnes`, les 24 heures du SRD) ; ratée, le fantôme est `banni` (introuvable, ni visé ni compté comme absent), le héros reçoit l'état `possede` et reste `entrave` (source `possession`), mais **garde ses cartes et son tour**. Au tour du fantôme, son corps frappe un autre héros debout, à l'avant comme à l'arrière, avec la multiattaque de Contact flétrissant (`Coup.corps`). La possession finit : à la fin du deuxième tour du fantôme dans ce corps (il sort en action bonus), quand le héros tombe à 0 PV (`tomber`), ou quand il n'y a plus d'autre héros debout (`verifierFin`). Le fantôme réapparaît à l'avant avec ses PV d'avant, et le héros est immunisé. Un fantôme seul n'est pas vaincu pendant la possession (`verifierFin` le compte encore dans le combat) ; le combat ne peut donc pas se bloquer. Le fantôme ne tente la Possession que s'il reste un autre héros debout.

**Mode meneur.** Ces capacités se jouent toutes seules : les antennes suivent la morsure, les têtes sont un nombre de coups, la possession se déroule à son tour. La Possession reste une attaque déjà proposée au meneur ; il n'a rien à choisir de plus.

**Conception.** Types : `ProfilMonstre.tetes`, `antennesReflexes` ; `AttaqueMonstre.antennes`, `suiteFois`, `possession` ; `Monstre.tetes`, `tetesMortes`, `degatsTour`, `feu`, `opportunites` ; `Heros.armure` ; `Etat.possede` ; `Coup.corps` (tous optionnels : un combat enregistré, une campagne, une carte maison et un monstre maison d'avant s'ouvrent sans erreur). Le script `monstres.mjs` lit les textes du SRD (expressions exactes, sinon le nom reste noté) et `npm run monstres` régénère `monstres.json`. Un monstre copié dans l'éditeur garde ses autres capacités ; la fiche dit que les têtes et les antennes ne sont pas reprises (« trait »). Interface : fiche et infobulle listent les capacités en français et en anglais, sans distance en pieds ; l'étiquette de l'hydre donne son nombre de têtes ; le héros possédé a une pastille « possédé » et son infobulle l'explique.

**Limites connues.** Une seule possession à la fois par fantôme. Le corps possédé ne tient pas compte de la vitesse du héros. Le héros possédé reste à son rang. Une arme ou une armure inconnue est déduite de la classe, pas de la fiche. Les dés sont joués à leur valeur moyenne (antennes comprises).

**Équilibrage.** Mesuré avant/après avec `npm run equilibrage … sans-dernieres` (groupe de départ et même groupe aux niveaux 5 à 20, difficultés modérée, élevée et extrême, 100 parties par ligne ; campagne, 30 parties). Ni le rouilleur ni l'hydre ne figurent dans une rencontre prête ou une histoire : aucune ligne ne bouge. Le fantôme est dans `nuit-morts` et `gouffre-cloches` : les victoires sont **identiques** sur les 42 lignes (0 point), les combats durent de 0,1 à 0,3 manche de plus. Les campagnes libres (niveaux 1, 3, 5 et 10) sont identiques. Aucune composition ni valeur du SRD n'a donc été réglée. Vérifié en combats automatiques (30 parties) : l'ordinateur joue les antennes, coupe des têtes et possède assez souvent pour qu'on les voie.

**Tests** : `tests/dernieres-capacites.test.ts` (rouilleur : multiattaque, sauvegarde réussie et ratée, armure jamais sous 10, arme jusqu'à −4, sans métal, métal magique, autre héros visé, réaction, une par manche, étourdi ; hydre : morsures = têtes, une tête à 25, par héros, plusieurs têtes, repousse et 20 PV, feu, plafond, dernière tête, réactions d'opportunité ; fantôme : possession réussie et ratée, corps qui frappe, sortie après deux tours, 0 PV, plus d'autre héros, héros seul, fantôme seul, cible invisible, immunité ; mode meneur, combats anciens, monstre maison, journal, fiche et infobulle en deux langues, combats automatiques). `tests/monstres.test.ts` : le compte du tableau (0 simplifié).

### Contre la magie
- **Contresort** : le jeu s'arrête quand un monstre lance un sort. S'il rate sa sauvegarde de Constitution, le sort n'a pas lieu, mais il ne perd pas son utilisation. Les pierres ioun et le sceptre d'absorption annulent d'office un sort qui ne vise que leur porteur.
- **Silence** : les monstres du rang visé ne lancent plus de sorts. **Globe d'invulnérabilité** : les sorts de niveau 1 à 5 n'atteignent plus le groupe. **Champ antimagie** : aucun sort n'atteint le lanceur, qui n'en lance plus, attaque de base magique comprise. Ces trois cartes, comme Esprit impénétrable, ne se jouent que si un ennemi s'y prête.
- **Esprit impénétrable** : ni charme ni dégâts psychiques. **Dissipation de la magie** et **Délivrance des malédictions** libèrent un héros.
- Non-détection reste sans carte : aucun monstre ne se sert de divination en combat.

### Monstres de haut niveau
Chaque rencontre a quatre versions, choisies selon le niveau moyen du groupe (dès 1, 5, 11 et 17).

- **Coups légendaires** : sauf s'il est empêché d'agir au début du tour des monstres, une ou plusieurs attaques de plus par manche, sur un héros à portée tiré au sort.
- **Volonté légendaire** : évite d'office un effet (sommeil, paralysie, etc.), jamais de simples dégâts, un nombre limité de fois par combat.
- **Résistance à la magie** : avantage aux sauvegardes contre les cartes des lanceurs de sorts.
- **Régénération** : des PV à chaque manche, sauf après une blessure de feu ou d'acide.
- **Phases** : les dix boss (les cinq dragons, le balor, la marilith, le golem de fer, le vampire, la liche, le seigneur momie) changent de façon de se battre quand ils sont blessés ; la liche et le seigneur momie invoquent aussi des renforts (voir « Boss en plusieurs phases »).

Toucher un monstre montre tout cela.

Le budget d'une rencontre est celui du SRD jusqu'au niveau 4, puis 80 % (5 à 16), 70 % (17 à 19) et 55 % (20) : tous les monstres sont à portée dès la première manche et les fiches de départ n'ont pas d'objets magiques, si bien que le budget entier donnait des combats perdus d'avance.

### Boss en plusieurs phases
Ticket #74 : un boss change de comportement quand il est blessé.

**Besoin reformulé.** Aujourd'hui un monstre se bat de la même façon du premier au dernier coup, seuls ses PV baissent. Un boss peut maintenant avoir des phases : sous un certain niveau de PV, une phase commence, le journal le dit, le joueur le voit sur le monstre, et le boss se bat autrement. Chaque boss a ses règles. Cette tranche livre la mécanique et trois boss ; les autres boss et les phases qui font apparaître d'autres monstres sont venus ensuite (voir « Phases qui invoquent des monstres » et « Phases des six autres boss »).

**Critères d'acceptation** (numérotés de 1 à 10 dans cette section ; dans la liste générale, ils sont les critères 37 à 46).
1. Un profil de monstre peut avoir une liste `phases`, dans l'ordre des seuils décroissants. Une phase a un seuil (part des PV max), un nom, une phrase de journal, et au choix : une CA en plus, des attaques en plus, des PV rendus (part des PV max), des PV de régénération par manche.
2. La phase commence dès que le monstre est blessé et reste à ce seuil ou en dessous, quelle que soit l'origine des dégâts (carte, réaction, zone dangereuse, piège, état `ronge`). Elle commence une seule fois par combat.
3. Le journal écrit une ligne au moment du changement, après la ligne de dégâts. Un monstre vaincu par le coup n'entre pas dans une phase.
4. Les attaques de la phase s'ajoutent à celles du profil, à la suite : les numéros d'attaque, `usages` et `epuisees` d'avant ne bougent pas. L'annonce de la manche suivante peut les choisir ; une intention déjà annoncée ne change pas.
5. La CA en plus compte partout (chances affichées, jet des héros, réactions). Les PV rendus ne dépassent jamais les PV max.
6. Trois boss : **dragon rouge ancien** (sous 50 % : « furie », souffle de feu sur tout le groupe, plus fréquent) ; **liche** (sous 35 % : « phylactère », PV rendus, +2 CA, un sort de plus) ; **vampire** (sous 50 % : « forme de brume », régénération plus forte).
7. Le joueur voit la phase : étiquette « Phase 2 · Furie » sur la figure du monstre, et dans son infobulle la liste des phases avec leur seuil et leur nom (pas le détail des effets). Les règles en bref expliquent le principe.
8. Rejouer un combat, la graine et la sauvegarde donnent la même suite. Un combat enregistré avant ce ticket se relit sans phase ; s'il contient déjà un boss sous le seuil, la phase commence à sa prochaine blessure.
9. Le texte est traduit en français et en anglais : noms de phases, lignes de journal, étiquette, infobulle. Le contrôle « sans mot français en anglais » du ticket #71 couvre aussi ces textes.
10. Aucun autre monstre ne change ; l'équilibre des rencontres sans ces trois boss est identique.

**Cas limites** : un coup qui franchit deux seuils d'un seul coup (les deux phases arrivent, dans l'ordre) ; boss soigné au-dessus du seuil (la phase reste) ; boss banni, endormi ou étourdi qui passe sous le seuil ; plusieurs exemplaires du même boss (chacun a sa phase) ; coup de zone dangereuse ou piège qui franchit le seuil ; mort du boss par ce coup ; soin qui remonte au-dessus d'un autre seuil (pas de nouvelle phase) ; boss tiré en rencontre libre ; nom avec exemplaire (« Liche 2 »).

**Hypothèses.** Le seuil se compare aux PV après le coup, avant les PV rendus par la phase : un coup qui franchit deux seuils ouvre les deux phases même si la première rend des PV. Il n'y a pas de retour en arrière. Les phases sont des données du profil, sans hasard : la suite reste rejouable. Dragon rouge ancien et liche sont dans « Le dragon des légendes » et « Le trône de la liche » ; le vampire dans « La cour du vampire ». Un boss banni n'est pas « présent » : l'état `ronge` ne le blesse pas, donc il n'entre pas dans une phase tant qu'il est banni. Le nom français d'une phase sert à l'étiquette, à l'infobulle et au nom anglais (table `PHASES_EN`) ; la phrase du journal est un message `journal.phase.<id>`.

**Hors périmètre** : monstres invoqués par une phase, changement de rang ou de terrain, autres boss, phases décidées par le joueur, éditeur de phases.

**Conception.**
- `types.ts` : `PhaseMonstre { sous, id, nom, ca?, attaques?, soin?, regeneration? }`, `ProfilMonstre.phases?`, `Monstre.phase?` (nombre de phases déjà commencées ; absent d'un vieux combat, donc 0).
- `combat.ts` : `entrerEnPhase(p, m)` est appelée en fin de `blesserMonstre` si le monstre est debout. Elle commence chaque phase franchie, une à une dans l'ordre, note la ligne `journal.phase.<id>`, rend les PV (plafonnés aux PV max, avec une ligne `journal.soin`). `attaquesDe(m)` renvoie les attaques du profil puis celles des phases commencées ; elle remplace `profilDe(m).attaques` partout (annonce, `utile`, déroulé, aperçu, IA, file de coups). `caActuelle` ajoute la CA des phases commencées. `debutManche` prend la régénération la plus forte entre le profil et les phases commencées.
- `monstres.ts` : le champ `phases` des trois boss. Les attaques de phase sont de vraies `AttaqueMonstre`. Les noms d'attaque de phase reprennent ceux du profil (« Souffle de feu ») ou un nom du SRD de la liche (« Terreur », *Fear*), déjà traduits.
- Interface : `ui/combat.ts` (étiquette `.phase` sur la figure, phrase pour lecteur d'écran, lignes « Phase 2 : Furie, sous 50 % des PV » dans `particularites`, donc dans l'infobulle et l'examen), `ui/noms.ts` (`PHASES_EN`, `nomPhase`), `ui/bulles.ts` (attaques de phase dans l'infobulle), `ui/regles.ts` et `ui/textes.ts` (section « Boss en plusieurs phases »), `ui/textes-journal.ts` et `moteur/messages.ts` (les trois phrases du journal).

**Valeurs choisies** (avec `npm run equilibrage`, 4 héros niveaux 11 à 20) : dragon rouge ancien sous 50 % : un souffle de feu de plus (91 dégâts, DD 24, tout un rang, sans recharge, poids 4 contre 2 pour la lacération) ; liche sous 35 % : 10 % de ses PV rendus (31), +2 CA, « Terreur » (sauvegarde de Sagesse DD 20, effrayé 2 manches, poids 2) ; vampire sous 50 % : régénération de 20 PV par manche (celle du SRD ; son profil n'en avait pas, donc « plus forte » veut dire qu'elle apparaît avec la phase). Les taux de victoire des rencontres concernées restent du même ordre que ceux des autres rencontres de même niveau (par exemple, en difficulté extrême : crypte niveau 20, 95 % ; dragon niveau 20, 75 % ; pont niveau 20, 90 %).

**Tests** : `tests/phases.test.ts` (seuils, une seule fois, journal, coup mortel, deux seuils, zone, carte, état rongé, banni/endormi/étourdi, PV rendus plafonnés, CA dans `caContre` et l'aperçu, attaques annoncées, indices intacts, régénération, deux exemplaires, rejeu, vieille sauvegarde, les trois boss et eux seuls, textes français et anglais, étiquette, infobulle, règles, parties complètes de l'IA contre chaque boss). Les copies de référence françaises de l'examen et de l'infobulle de ces trois boss ont été refaites (elles listent maintenant les phases).

#### Phases qui invoquent des monstres (liche et seigneur momie)
Ticket #76 : une phase peut aussi appeler des monstres au combat. Préparation du ticket reprise telle quelle ; un seul point corrigé, voir « Hypothèses ».

**Besoin reformulé.** Quand une phase commence, des renforts rejoignent le combat : le journal le dit, les figures apparaissent à l'écran, et les renforts se battent à partir de la manche suivante. Cette tranche livre la mécanique et deux boss (liche, seigneur momie) ; les autres boss viendront ensuite.

**Critères d'acceptation** (numérotés de 1 à 11 dans cette section).
1. Une phase peut avoir `invoque` : un profil de monstre et un nombre. Quand elle commence, ces monstres rejoignent le combat, chacun sur le rang de son profil.
2. Les invoqués sont de vrais monstres : PV pleins, CA, attaques, états et traits de leur profil. Ils comptent pour la victoire : le combat finit quand plus aucun monstre n'est debout.
3. Un invoqué n'agit pas à la manche où il arrive ; il annonce son intention au début de la suivante. Cela vaut aussi quand la phase commence au début d'une manche (état `ronge`).
4. Le journal écrit une ligne d'invocation après la ligne de phase (nombre et noms des arrivants). L'écran montre les figures tout de suite (pendant la scène, à l'événement qui les invoque).
5. Au plus 8 monstres debout (`MONSTRES_MAX`). Faute de place, seuls ceux qui tiennent arrivent ; s'il n'en tient aucun, le journal le dit. Les monstres vaincus ne comptent pas.
6. Noms avec exemplaire : « Âme-en-peine » seule, puis « Âme-en-peine 1 » et « Âme-en-peine 2 » dès qu'il y en a deux. Un monstre déjà là sans numéro reçoit le 1 ; les lignes de journal déjà écrites suivent le nom actuel.
7. **Liche** : nouvelle phase sous 65 % (deux âmes-en-peine), avant le phylactère (sous 35 %) du ticket #74. **Seigneur momie** : phase sous 50 % (deux momies).
8. Le joueur voit l'invocation : le nom de la phase et le mot « invoque » dans l'infobulle du boss, l'étiquette « Invoqué » sur la figure des renforts, et les règles en bref.
9. Rejouer, la graine et la sauvegarde donnent la même suite : l'invocation ne tire aucune carte du destin. Un combat enregistré avant ce ticket se relit tel quel (`arrivee` absent).
10. Textes en français et en anglais (phase, ligne de journal, étiquette, infobulle), couverts par le contrôle « sans mot français en anglais ».
11. Aucun autre monstre ne change ; l'équilibre des rencontres sans ces deux boss est identique.

**Cas limites** : plus de place (un seul arrive, ou aucun) ; boss soigné au-dessus du seuil (rien de plus) ; invocation à la fin de la manche (zone dangereuse) ; boss vaincu pendant que ses renforts vivent (le combat continue) ; renfort arrivé sur un rang piégé (il ne change pas de rang) ; couvert du rang ; deux seigneurs momies (chacun invoque une fois) ; coup qui franchit deux seuils (invocations dans l'ordre) ; boss banni ou endormi ; « Rejouer ce combat » ; rencontre libre.

**Hypothèses.** Les renforts ne rapportent rien de plus et n'invoquent pas en chaîne (aucun profil invoqué n'a de phase d'invocation). Si le boss tombe, ses renforts restent. Une phase n'invoque qu'une fois. Un renfort arrive après les dégâts de zone de la manche : la zone le touche dès la fin de la manche suivante. **Correction de la préparation** : l'âme-en-peine est un monstre de l'avant dans ses données, donc les renforts de la liche arrivent à l'avant (« chacun sur le rang de son profil » l'emporte sur « à l'arrière » de l'exemple) ; changer de rang demanderait un nouveau profil, hors périmètre.

**Hors périmètre** : renforts qui tombent avec le boss, invocation choisie par le joueur, autres boss, changement de terrain, nouveaux profils de monstres.

**Conception.**
- `types.ts` : `PhaseMonstre.invoque?: { profil, nombre }` ; `Monstre.arrivee?: number` (manche d'arrivée, absent d'un monstre de départ ou d'une vieille sauvegarde).
- `combat.ts` : `creerMonstre` (extrait de `nouvellePartie`, partagé avec l'invocation) ; `entrerEnPhase` appelle `invoquer` après la ligne de phase et les PV rendus. `invoquer` borne par `MONSTRES_MAX` (monstres debout), ajoute les monstres (id `m${taille de la liste}`), renomme tous les monstres du profil (`numeroter`), réécrit le texte français des lignes de journal déjà écrites, puis note `journal.invoque` (ou `journal.invoque.aucun`). `debutManche` et `annoncer` sautent un monstre dont `arrivee === p.manche`. `finManche` parcourt une copie de la liste des monstres. Une valeur de message `c:m1,m2` désigne plusieurs combattants. Aucun tirage au sort n'est fait. `menace` (attaque d'opportunité) ignore un monstre arrivé cette manche. `Partie.invocations` marque les combats d'après ce ticket : `stockage.charger` décale d'un cran la phase d'une liche enregistrée avant (son phylactère devient la phase 2), sans rien invoquer après coup.
- `monstres.ts` : `phases` du seigneur momie (`sarcophages`, sous 50 %, 2 momies) et de la liche (`releve`, sous 65 %, 2 âmes-en-peine, avant `phylactere`).
- Interface : `ui/combat.ts` (étiquette `.phase.invoque` « Invoqué », phrase pour lecteur d'écran, ligne de phase de l'infobulle avec « invoque N × monstre », figures cachées pendant la scène tant que l'événement ne les connaît pas), `ui/main.ts` (la scène connaît les renforts et leurs noms dès son début), `ui/noms.ts` (noms anglais des phases), `ui/regles.ts` et `ui/textes.ts` (règles, textes), `ui/textes-journal.ts` et `moteur/messages.ts` (phrases du journal).

**Valeurs choisies** (avec `npm run equilibrage`, 4 héros, « Le trône de la liche », 60 parties) : liche, victoires en difficulté extrême niveau 17 : 100 % avant, 98 % après ; niveau 20 : 97 % avant, 92 % après (manches 4,5 → 5,5). Seigneur momie, difficulté modérée : 100 % avant et après, manches 1,7 → 2,0. Les taux restent du même ordre que ceux des autres rencontres de même niveau.

**Tests** : `tests/invocations.test.ts` (phases et profils, une seule fois, rang et PV, pas d'action à la manche d'arrivée, journal, limite de 8, noms et renommage, victoire, boss vaincu et renforts vivants, couvert, piège, deux seuils, deux seigneurs momie, banni et endormi, rejeu et destin, vieille sauvegarde, étiquette et infobulle, textes anglais, scène, parties complètes de l'IA). Les tests des phases du ticket #74 utilisent un profil `test-liche` (la liche d'alors) ; les copies de référence de l'examen et de l'infobulle de la liche et du seigneur momie ont été refaites.

#### Phases des six autres boss
Ticket #78 : tous les boss ont maintenant des phases. Préparation du ticket reprise telle quelle : les tickets #74 et #76 sont livrés, et les profils des six boss n'avaient pas changé.

**Besoin reformulé.** Dragon blanc ancien, dragon rouge adulte, dragon blanc adulte, balor, marilith et golem de fer changent de façon de se battre quand ils sont blessés, chacun à sa manière. Aucune nouvelle sorte d'effet : CA en plus, attaques en plus, PV rendus, régénération, invocation (aucune ici, faute de profil adapté).

**Critères d'acceptation** (numérotés de 1 à 9 dans cette section).
1. Chacun des six boss a une liste `phases` d'une phase, avec des effets déjà permis.
2. Chaque phase a un nom français, un nom anglais, une phrase de journal française et anglaise (`journal.phase.<id>`) ; les `id` sont uniques dans tout le jeu.
3. Chaque boss se sent différent : deux boss ne partagent pas le même effet à l'identique.
4. Les phases du dragon rouge ancien, de la liche, du vampire et du seigneur momie ne changent pas.
5. Étiquette « Phase 2 · Nom » et liste des phases dans l'infobulle et l'examen, pour les six boss.
6. Rejouer, la graine et la sauvegarde donnent la même suite ; une phase ne tire aucune carte du destin.
7. Textes français et anglais, couverts par le test « sans mot français en anglais ».
8. Aucun autre monstre ne change ; l'équilibre des rencontres sans ces six boss est identique.
9. Les taux de victoire des rencontres concernées restent du même ordre que ceux des autres rencontres de même niveau.

**Cas limites** : deux exemplaires du même boss ; boss soigné au-dessus du seuil ; balor ou marilith banni ; golem de fer qui absorbe le feu (un soin n'ouvre pas de phase) ; balor tiré en renfort d'une autre rencontre ; nom avec exemplaire (« Balor 1 »).

**Hypothèses.** Ces six profils sont les seuls monstres du jeu à avoir de grandes forces sans phase. Les PV rendus et la régénération ne dépassent pas les PV max. Les noms d'attaque de phase reprennent ceux du profil : le test des noms anglais exige qu'un nom existe dans le texte SRD du monstre.

**Conception.**
- `monstres.ts` : champ `phases` sur les six profils, avec de vraies `AttaqueMonstre`. `combat.ts` ne change pas : la mécanique des tickets #74 et #76 suffit.
- `messages.ts`, `textes-journal.ts` : une phrase `journal.phase.<id>` par phase, en français et en anglais ; `noms.ts` : `PHASES_EN` complété ; `textes.ts` : la phrase des règles en bref cite maintenant tous les boss.

**Valeurs choisies.**

| Boss | Seuil | Id et nom | Effet |
|---|---|---|---|
| Dragon blanc ancien | 50 % | `givre`, Givre | +1 CA ; un souffle glacial de plus (63 dégâts, DD 22, tout un rang, sans recharge, poids 4) |
| Dragon rouge adulte | 50 % | `fureur`, Fureur | un souffle de feu de plus (59,5 dégâts, DD 21, sans recharge, poids 3) |
| Dragon blanc adulte | 50 % | `blizzard`, Blizzard | un souffle glacial de plus (54 dégâts, DD 19, sans recharge, poids 2) : le plus léger des trois |
| Balor | 33 % | `embrasement`, Embrasement | une attaque de flammes sur tout un rang (45 dégâts, sauvegarde de Dextérité DD 20, poids 2) |
| Marilith | 50 % | `danse`, Danse des lames | +2 CA ; une attaque de 8 lames (au lieu de 6, poids 2) |
| Golem de fer | 50 % | `forge`, Cœur de forge | régénération de 15 PV par manche |

Ces valeurs sont choisies par estimation, d'après les phases du dragon rouge ancien (souffle de poids 4) et de la liche, sans mesure : `npm run equilibrage` n'a pas pu être lancé pendant ce ticket (commande refusée par les permissions). À mesurer avant de s'y fier, sur « Le dragon des légendes », « L'antre du dragon », « La brèche des démons », « La forge des géants » et « Le pont des golems ».

**Tests** : `tests/phases-boss.test.ts` (profils et identifiants uniques, seuil, une seule fois, ligne de journal en français et en anglais, effet de chaque phase, deux exemplaires, banni, soin sans nouvelle phase, renfort, vieille sauvegarde, rejeu et destin, étiquette et infobulle, parties complètes de l'IA contre chacun des six boss). `tests/phases.test.ts` : la liste des boss avec phases passe à dix. Copies de référence refaites : `langue-combattants.reference.json` (examen des six boss), `langue-monstre-bulle.reference.json` (infobulle du balor) et `langue-journal.reference.json` (un combat contre le golem de fer).

### Cartes combinées
Récompenser le jeu d'équipe : un héros joue une carte d'**amorce**, un autre une carte de **conclusion** qui en profite. Première tranche (ticket #80) : trois combos, six cartes, toutes de niveau 3.

| Combo | Amorce | Conclusion | Portée de la conclusion |
|---|---|---|---|
| `faille` | guerrier, **Brèche** (`breche`) | barbare, **Coup dans la brèche** (`coup-breche`) | mêlée |
| `brasier` | magicien, **Embrasement** (`embrasement`) | rôdeur, **Flèche enflammée** (`fleche-enflammee`) | tir |
| `sacre` | clerc, **Marque sacrée** (`marque-sacree`) | paladin, **Châtiment conjoint** (`chatiment-conjoint`) | mêlée |
| `desequilibre` | moine, **Paume déséquilibrante** (`paume-desequilibrante`, arme) | roublard, **Estocade** (`estocade`, arme) | souple |
| `resonance` | barde, **Note dissonante** (`note-dissonante`, sort) | ensorceleur, **Onde amplifiée** (`onde-amplifiee`, sort de tonnerre) | distance |
| `spores` | druide, **Spores de brume** (`spores-brume`, sort de poison) | occultiste, **Éclair dans la brume** (`eclair-brume`, sort de foudre) | distance |

**Six autres classes (ticket #82).** Mêmes règles, rien ne change dans le moteur sauf un point : le champ `conclusion.combo` accepte une liste. L'**Estocade** du roublard conclut deux combos, `faille` (la Brèche du guerrier, que le barbare conclut aussi) et `desequilibre` (le moine) : ainsi le groupe de départ (guerrier, roublard, clerc, magicien) a une paire. `combosDe` (`cartes.ts`) donne la liste des combos d'une conclusion, `comboDe` renvoie `combos` ; `bonusCombo`, `paquetsDuGroupe` et la prime de l'IA suivent. Les six cartes sont des cartes de classe de niveau 3, une copie chacune, sans `srd` : les classes de sorts les gardent toujours, et l'import PDF comme la fiche conseillée ne changent pas. Les trois amorces d'arme ou de sort posent l'état `amorce` avec leur combo ; chaque combo a son nom d'état (« déséquilibré », « en résonance », « couvert de spores »), son infobulle et sa ligne de journal. Les infobulles de la faille et les règles en bref citent les deux conclusions. Les sorts n'ont pas d'emplacement (`emplacement: 0`) ; le bonus garde le type de dégâts de l'attaque.

**Équilibre mesuré** (`npm run equilibrage`, difficulté « extrême », niveaux 3 à 20, avant et après) : le groupe de départ (guerrier, roublard, clerc, magicien) perd 1 à 2 points de victoires en moyenne sur 500 parties par rencontre, 6 au plus ; moine, barde, ensorceleur et roublard gagnent 3 points en moyenne sur 100 parties. Le joueur automatique ne cherche pas l'ordre idéal : un joueur qui enchaîne amorce puis conclusion fait mieux.

**Critères d'acceptation.**
1. Trois combos, chacun avec une amorce et une conclusion de deux classes différentes, au niveau 3.
2. Une amorce est une attaque normale : si elle touche (touche ou critique, pas « effleure »), la cible reçoit l'état `amorce` du bon combo, avec l'identifiant de son auteur. Elle dure jusqu'à la fin de la manche en cours (état de durée 0).
3. Une conclusion est une attaque normale. Si elle touche une cible qui porte l'amorce du bon combo, posée par un **autre** héros encore debout, elle ajoute à ses dés une part de dés : 2d6 au niveau 3, qui croît aux niveaux 5, 11 et 17 comme `croissance` (4d6, 6d6, 8d6). La part est doublée sur un critique. L'amorce disparaît.
4. Quand la conclusion fonctionne, l'auteur de l'amorce pioche une carte (main de 7 au plus) et le journal le dit : « Combo ! … ». Si sa main est pleine, le journal le dit aussi (« main pleine »).
5. Sans amorce, avec l'amorce d'un autre combo, avec sa propre amorce, ou si la conclusion rate ou effleure : attaque simple, sans bonus, et l'amorce reste (rate ou effleure).
6. Une cible a une seule amorce : une nouvelle amorce remplace l'ancienne, même du même combo. Une conclusion à plusieurs attaques n'en profite qu'une fois.
7. L'aperçu des chances de toucher compte la part en plus (« combo : +2d6 ») quand la conclusion en profiterait. La pastille de l'état et son infobulle suivent le combo (« faille ouverte », « embrasé », « marque sacrée »). Un repère « Combo » est dans le cadre des cartes concernées.
8. L'IA joue une amorce un peu plus volontiers (prime de 4 × la chance de toucher) si un autre héros debout a la conclusion de ce combo en main ; la conclusion sur une cible amorcée vaut ses dégâts en plus (l'aperçu les compte déjà).
9. Textes en français et en anglais (cartes, état, journal, règles en bref).
10. Rejeu, graine et sauvegarde donnent la même suite. Un combat enregistré avant n'a pas l'état et ne casse pas.

**Cas limites.** Amorceur à terre ou mort avant la conclusion : pas de bonus. Cible vaincue par la conclusion : le bonus compte, l'auteur pioche. Deux amorces de combos différents : la plus récente remplace l'autre. Cartes à cible unique seulement (aucune zone). Groupe sans aucune de ces classes : aucune carte nouvelle, rien ne change. L'amorce d'une manche n'existe plus à la suivante.

**Hypothèses.** Le bonus est un dé en plus du même type que l'attaque. Un héros n'a que les cartes de sa classe : un groupe qui n'a pas la paire n'a pas le combo, c'est voulu. Les cartes qui posent déjà « exposé » (Ouverture, Lancer de hachette) restent telles quelles.

**Hors périmètre.** Combos à plus de deux héros, conclusion qui soigne ou protège, combos avec les sorts à sauvegarde ou de zone, amorce sur un allié, bouton « jouer le combo ».

**Conception.**
- `types.ts` : état `amorce`, type `Combo`, champ `combo` sur `Effet` et `EtatActif`, champ `conclusion: { combo, des }` sur `Carte`.
- `combat.ts` : `poserEtat` recopie `combo` et écrit une ligne de journal propre au combo ; `bonusCombo(p, h, carte, cible)` (fonction pure, près de `sournoise`) donne les dés en plus ; `attaquer` les ajoute comme `extra` (le critique double tout), retire l'amorce, fait piocher l'auteur, une seule fois par carte ; `apercu` ajoute le même bonus et expose `combo` ; `carteDe` fait croître `conclusion.des` avec `croissance` ; `dureDeja` laisse une nouvelle amorce remplacer l'ancienne.
- `cartes-classes.ts` : les six cartes. `ia.ts` : prime d'amorce. `messages.ts`, `textes-journal.ts` : `journal.amorce.*`, `journal.combo`, `journal.combo.plein`.
- Interface : `nomEtat` / `nomEtatDe` selon le combo, `bulle.etat.amorce.*`, repère `.repere-combo`, ligne `combat.chances.combo`, section « Cartes combinées » des règles en bref.

**Carte combinée sans partenaire.** `paquetsDuGroupe` (`cartes.ts`) ne met une carte combinée dans la pioche que si un autre héros du combat a l'autre moitié du combo. Seule, elle ne serait qu'une attaque simple qui prend la place d'une meilleure carte : mesuré avec guerrier, clerc et magicien, environ 5 points de victoires en moins en difficulté « extrême ». Un groupe sans paire joue donc exactement comme avant. La fiche d'un héros montre toujours ses cartes combinées.

**Équilibre.** Les six cartes valent à peu près une bonne attaque de leur classe, même hors combo. Trop faibles (1d6 ou 1d8), elles faisaient baisser les victoires d'un groupe qui avait pourtant les deux paires (jusqu'à 17 points au niveau 8). Avec les valeurs actuelles, `npm run equilibrage` (100 parties, difficulté « extrême », niveaux 3 à 20, guerrier-barbare-clerc-paladin et magicien-rôdeur-clerc-paladin) donne moins de 2 points d'écart en moyenne avec un joueur automatique qui ne cherche pas l'ordre idéal.

**Tests** : `tests/combos.test.ts`. Copies de référence refaites : `langue-cartes.reference.json`, `langue-cartes-noms.reference.json` et `langue-etats.reference.json` (l'état `amorce`).

#### Combos à trois : amorce, relais, conclusion (ticket #85)
Un groupe de trois ou quatre héros ne gagnait rien de plus quand tout le monde s'entraidait. Un troisième héros peut maintenant **relayer** : l'amorce garde son auteur, reçoit le relayeur, et la conclusion d'un autre héros vaut le double. Les combos à deux restent tels quels ; seuls `faille`, `brasier` et `sacre` ont un relais.

| Combo | Relais (niveau 5, 1 copie, action bonus, sort à cible unique) | Dégâts |
|---|---|---|
| `faille` | clerc, **Éclat dans la faille** (`eclat-faille`) | radiants |
| `brasier` | druide, **Souffle sur la braise** (`souffle-braise`) | feu |
| `sacre` | barde, **Chant consacré** (`chant-consacre`) | radiants |

**Critères d'acceptation.**
1. Une carte de relais par combo (`faille`, `brasier`, `sacre`), de niveau 5, une copie, comme les autres cartes combinées. Un relais est une attaque de sort normale à cible unique, sans dés en plus : sa récompense est le doublement de la conclusion. Il se joue en action bonus.
2. Un relais qui touche (touche ou critique) une cible portant l'amorce de son combo, posée par un autre héros debout et pas encore relayée, écrit son porteur dans `relais` de l'amorce. Le journal le dit (« La faille ouverte sur … est relayée par … »). L'amorce reste jusqu'à la fin de la manche.
3. Sans amorce, avec l'amorce d'un autre combo, avec sa propre amorce, si le relais rate ou effleure, ou si l'auteur est à terre : attaque simple, rien ne change. Une amorce déjà relayée garde son premier relayeur.
4. Une conclusion du même combo, jouée par un héros qui n'est ni l'auteur ni le relayeur, ajoute le **double** de sa part de dés (4d6 au niveau 3, 8d6 au niveau 5 : le double de la part qui croît avec `croissance`). Le critique double toujours la part en dés. L'auteur **et** le relayeur piochent une carte (main de 7 au plus). Le journal dit « Combo à trois ! … », ou « … main pleine, pas de pioche : … » pour ceux dont la main est pleine.
5. Relayeur à terre, ou conclueur qui est le relayeur : la conclusion vaut un combo à deux (bonus simple, seul l'auteur pioche). Auteur à terre : pas de bonus.
6. Une nouvelle amorce remplace l'ancienne, relais compris (`poserEtat` ne recopie pas `relais`). Une conclusion à plusieurs attaques n'en profite qu'une fois. L'amorce et son relais finissent avec la manche.
7. L'aperçu compte le bonus doublé (« combo : +4d6 »). L'infobulle de l'état ajoute « relayée par … » ; la pastille reste celle du combo.
8. Un relais n'entre dans la pioche que si le groupe a trois héros différents : un avec l'amorce du combo, un autre avec une conclusion du combo, et le porteur. Sinon un groupe joue exactement comme avant.
9. L'IA valorise le relais quand la cible porte l'amorce du combo (d'un autre héros) et qu'un troisième héros debout a la conclusion en main. Pas de code propre à un combo.
10. Textes en français et en anglais ; rejeu, graine et sauvegarde donnent la même suite ; une vieille sauvegarde (amorce sans `relais`) ne casse pas.

**Cas limites.** Relayeur qui est l'amorceur ; deux relais successifs (le premier reste) ; amorce remplacée après le relais ; conclusion à plusieurs attaques ; cible vaincue par la conclusion (bonus compté, les deux piochent) ; main pleine pour l'un ou pour les deux ; groupe de quatre avec deux conclusions possibles (une seule profite, car l'amorce disparaît) ; relayeur à terre avant la conclusion ; amorce d'une manche absente à la suivante.

**Hypothèses.** Le relais n'a pas de dés en plus. « Double » est plus simple qu'un troisième palier de dés. Un héros peut avoir un relais et une carte d'un autre combo (le clerc a aussi « Marque sacrée »). Un seul maillon de relais, même à quatre. Une amorce déjà relayée n'est jamais relayée de nouveau, même si son relayeur est tombé depuis : elle vaut alors un combo à deux.

**Hors périmètre.** Relais pour les six combos de #82, chaînes à quatre héros, deux relais dans une chaîne, bouton « jouer le combo ».

**Conception.**
- `types.ts` : `EtatActif.relais?: string` (identifiant du relayeur) et `Carte.relais?: { combo }`.
- `cartes.ts` : `comboDe` renvoie aussi le rôle `'relais'`. `paquetsDuGroupe` garde un relais seulement si un héros `amorce` et un **autre** héros `conclusion` du même combo existent, tous deux différents du porteur ; amorces et conclusions se cherchent mutuellement, un relais ne compte pas pour elles.
- `combat.ts` : `relayeurDe` (relayeur debout et différent du conclueur), `bonusCombo` (double la part si `relayeurDe` existe), `relayer(p, h, carte, cible)` (fonction pure près de `bonusCombo`, appelée par `attaquer` après une touche nette, écrit le relayeur et le journal). À la conclusion triple, `attaquer` fait piocher les deux héros, avec un message propre. `apercu` utilise `bonusCombo`, donc le bonus doublé.
- `ia.ts` : `primeAmorce` (inchangée : 4 × la chance de toucher) et `primeRelais` : le **doublement** que la conclusion en main d'un troisième héros apporterait (deux fois sa part de dés), pas la prime fixe de 4. Avec 4, l'IA jouait d'abord la conclusion, qui rapporte plus tout de suite, et le relais ne servait jamais (mesuré : 0 combo à trois sur 360 parties).
- Textes : `journal.relais.faille|brasier|sacre` (un message par combo, comme `journal.amorce.*`), `journal.combo.triple`, `journal.combo.triple.plein` ; `bulle.etat.amorce.relais` ; trois cartes (`cartes-classes.ts`, `cartes-en.json`) ; une phrase dans les règles en bref.

**Équilibre mesuré** (`npm run equilibrage 250 … 8,14,20 extrême embuscade,pont,dragon`, avant = jeu sans relais). Joué en action, le relais faisait perdre environ 3 points de victoires, quels que soient ses dégâts (2d8 à 4d8), la prime de l'IA ou une pioche en plus : il coûtait l'action d'un lanceur de sorts, qui a mieux à faire. En action bonus, le groupe de départ perd 1 point en moyenne et magicien-druide-rôdeur-clerc reste au même niveau (69,4 contre 69,8 %).

**Tests** : `tests/combos.test.ts`, bloc « combos à trois ». Copies de référence refaites : `langue-cartes.reference.json` et `langue-cartes-noms.reference.json` (fiches des clercs, druides et bardes : la carte de relais s'y affiche), `langue-journal.reference.json` (les combats de groupes qui forment un combo à trois changent de pioche, donc de tirages). `tests/langue-journal.test.ts` : lignes pour les cinq nouvelles clés.

#### Conclusions de soutien (ticket #88)
Les combos servaient seulement à frapper plus fort. Un héros de soutien (clerc, paladin, rôdeur, moine) ne « conclut » pas par une attaque : il joue un soin ou une protection, plus fort si un ennemi porte l'amorce de son combo, posée par un autre héros. Les combos d'attaque (deux et trois héros) et les autres règles ne changent pas.

| Combo | Amorce (inchangée) | Carte de soutien (niveau 3, 1 copie, action bonus) | Effet de base |
|---|---|---|---|
| `faille` | guerrier, Brèche | paladin, **Secours dans la brèche** (`secours-breche`) | soin d'un allié |
| `faille` | guerrier, Brèche | clerc, **Prière dans la brèche** (`priere-breche`) | soin d'un allié |
| `brasier` | magicien, Embrasement | rôdeur, **Écran de braise** (`ecran-braise`) | PV temporaires, pour soi |
| `sacre` | clerc, Marque sacrée | moine, **Souffle apaisant** (`souffle-apaisant`) | soin d'un allié |

**Critères d'acceptation.**
1. Une carte de soutien est une carte normale (`soutien: true`, champ `conclusion: { combo, des }`, pas d'`attaque`) qui vise un allié, ou le héros pour les PV temporaires. Elle se joue en **action bonus** (en action, elle prendrait la place d'un meilleur sort). Son effet de base est son niveau en PV (`soin: { des: 0, plus: 'niveau' }`) : `croissance` ne fait donc grandir que la part du combo, pas le soin de base.
2. La part du combo vaut 2d6 au niveau 3 (7), puis croît aux niveaux 5, 11 et 17 comme `croissance` (14, 21, 28), arrondie à l'inférieur.
3. Le bonus s'applique si au moins un ennemi debout porte l'amorce du combo de la carte, posée par un **autre** héros encore debout que celui qui joue. Plusieurs ennemis amorcés : le premier, dans l'ordre des monstres, qui remplit ces conditions. Le choix de la cible du soin est libre.
4. Quand il s'applique : l'amorce disparaît, l'auteur de l'amorce pioche une carte (main de 7 au plus, journal « main pleine » sinon), le journal dit « Combo de soutien ! … ».
5. Sans amorce, avec l'amorce d'un autre combo, avec la sienne, ou avec un auteur à terre ou mort : effet de base seulement, l'amorce reste.
6. Une seule amorce est consommée par carte jouée. Une amorce déjà consommée (conclusion d'attaque ou autre soutien) ne sert plus.
7. L'infobulle de la carte annonce le soin ou les PV temporaires avec « combo : +2d6 » quand le bonus s'appliquerait (`mesures` reçoit la partie et renvoie `combo`).
8. Une carte de soutien n'entre dans la pioche que si un autre héros du groupe a l'amorce de son combo (`comboDe` la range dans le rôle `conclusion`, donc `paquetsDuGroupe` n'a pas changé). Un groupe sans cette paire joue comme avant.
9. L'IA ajoute la prime d'amorce (4) à la valeur d'un soutien quand le bonus s'appliquerait (`primeSoutien`).
10. Textes en français et en anglais (cartes de 170 signes au plus, journal, règles en bref). Rejeu, graine et sauvegarde donnent la même suite.

**Cas limites.** Soin d'un héros à terre : il se relève, le bonus compte. Héros à PV pleins : le soin reste refusé, rien n'est consommé. Main pleine de l'auteur : bonus donné, pas de pioche. Auteur tué entre-temps, ennemi amorcé vaincu avant le soutien, amorce remplacée par un autre combo : pas de bonus. Un soutien ne profite pas du relais du ticket #85 (pas de doublement). Un héros peut avoir une conclusion d'attaque et un soutien du même combo : le premier joué consomme l'amorce.

**Conception.** `combat.ts` : `bonusSoutien(p, h, carte)` (pure, renvoie `{ des, monstre }`) et `soutenir` (consomme l'amorce, fait piocher, écrit le journal), appelée dans la partie « soin » de `jouer` (soin d'un allié et PV temporaires) ; `mesures` expose `combo`. `ia.ts` : `primeSoutien`. `messages.ts` / `textes-journal.ts` : `journal.combo.soutien` et `journal.combo.soutien.plein`. `cartes-classes.ts` et `cartes-en.json` : quatre cartes. Le groupe de départ (guerrier, roublard, clerc, magicien) a ainsi un soutien : la Prière dans la brèche du clerc, avec le même effet que le Secours du paladin.

**Équilibre mesuré** (`npm run equilibrage 250 … 8,14,20 extrême embuscade,pont,dragon`, moyenne des 9 cas, avant → après) : groupe de départ 48,1 → 48,8 % ; guerrier-paladin-magicien-rôdeur 39,6 → 38,8 %. Aucune baisse de plus de 2 points. Le moine n'est pas dans ces groupes : sa carte n'a pas été mesurée seule (elle ne s'active qu'avec une marque sacrée du clerc).

**Tests** : `tests/combos.test.ts`, bloc « conclusions de soutien ». Trois tests existants du même fichier suivent les nouvelles cartes (16 cartes combinées au lieu de 12, la Prière dans le paquet du clerc de départ, un combo « soutien » compte pour l'IA). Copies de référence refaites : `langue-cartes.reference.json`, `langue-cartes-noms.reference.json`, `langue-combattants.reference.json` (règles en bref) et `langue-journal.reference.json` (paquets changés, donc tirages) ; `tests/langue-journal.test.ts` : lignes pour les deux nouvelles clés.

### À 0 PV
Le héros est inconscient et tire une carte du destin au début de chaque manche : 10 ou plus, un succès ; moins, un échec. Trois succès : stable. Trois échecs : mort. Un 20 le relève avec 1 PV, un 1 compte double. Un soin le relève ; il dispose alors de ses actions pour la manche. Défaite quand plus aucun héros n'est debout face à un ennemi encore là ; si le dernier ennemi emporte le dernier héros dans son explosion, le combat est gagné.

La mort est annoncée en fin de combat, mais la fiche garde seulement 0 PV : ramener ou non le personnage reste une décision du meneur.

### Consulter le SRD
Le texte officiel du SRD 5.2.1 se lit dans le jeu, hors ligne, en français et en anglais : 1 332 articles dans chaque langue (règles, classes, origines, dons, équipement, sorts, glossaire, objets magiques, monstres). On l'ouvre depuis l'accueil ou pendant un combat, sans rien y changer ; une carte de sort et le profil d'un monstre mènent droit à leur article.
- Deux boutons, « Français » et « English », changent la langue du texte ; l'article ouvert le reste, et le jeu se souvient du choix. Les boutons, les filtres, les messages de la recherche, la ligne de source, la ligne « En … : » sous le titre et le cadre « Dans le jeu » suivent aussi la langue choisie, même pour un article lu par repli dans l'autre langue (seul son texte change de langue).
- La recherche regarde d'abord dans la langue choisie. Si rien n'y correspond, elle regarde dans l'autre et l'écrit au-dessus des résultats ; un article ouvert de là s'affiche dans la langue où il a été trouvé.
- La recherche ignore accents et majuscules, accepte les noms anglais des sorts, monstres et objets, et place le nom exact en tête, puis les autres noms, puis le texte.
- Les sorts, objets et monstres cités deviennent des liens ; le retour ramène au lien quitté.
- Chaque sort, monstre et objet dit ce que le jeu en fait : fidèle, simplifié ou sans carte. Son nom dans le jeu peut différer du nom officiel.

`scripts/srd-texte.py` tire ces articles des deux PDF officiels, de même maquette (polices, positions et fonds gris, car ils ne sont pas balisés) ; `scripts/srd-anglais.json` les relie aux noms anglais des données du jeu, et `scripts/srd-paires.json` relie les articles français et anglais que ces noms ne relient pas. Un article anglais porte l'identifiant du français. Les tests comparent les deux textes : niveau des sorts, CA, PV et puissance des monstres, prix, étiquettes et dés cités. Deux entrées n'ont pas d'article, faute d'être dans le PDF sous ce nom : « Restorative Ointment » et la variante psychique de la vase grise.

### Langue du jeu
Le joueur choisit « Français » ou « English » pour tout le jeu ; le SRD avait déjà ce choix, il devient le même. Le choix est `Reglages.langue`, enregistré avec le reste. Première tranche : seul l'accueil est traduit. Deuxième tranche (ticket #25) : les noms, les infobulles de l'accueil, la fiche de personnage et le titre de l'onglet. Troisième tranche (ticket #27) : le lecteur de SRD (titre, boutons, filtres, messages de recherche, source, « Dans le jeu »). Quatrième tranche (ticket #30) : les règles en bref. Cinquième tranche (ticket #32) : la barre du haut du combat et ses fenêtres. Sixième tranche (ticket #35) : l'écran de fin du combat (victoire, défaite, durée, morts, deux boutons). Septième tranche (ticket #38) : la fenêtre « Réagir ? ». Huitième tranche (ticket #42) : le pupitre du combat (onglets, jetons, boutons du bas, réglage des réactions automatiques, ligne de statut, choix du niveau de sort, boutons « Jouer » et « Sacrifier »). Neuvième tranche (ticket #45) : les infobulles des commandes et repères du combat (clés `aide|…`). Dixième tranche (ticket #48) : les rangs du combat (nom du rang, étiquettes de couvert et de zone, leurs infobulles `couvert|…` et `zone|…`, description du rang pour les lecteurs d'écran). Onzième tranche (ticket #50) : le cadre des cartes du combat (ruban, coût, suffixes du texte, lien « Lire ce sort dans le SRD », infobulles `carte|…`). Douzième tranche (ticket #53) : les états du combat (pastilles des figures, infobulles `etat|…`). Treizième tranche (ticket #55) : l'infobulle d'un héros. Quatorzième tranche (ticket #57) : la scène du milieu du plateau (titre de manche, invites, verdicts, calcul, « Passer »). Quinzième tranche (ticket #61) : le texte sous les figures et leur `aria-label`. Seizième tranche (ticket #63) : les chances de toucher sous les cibles (pourcentages, dégâts, motifs d'avantage, couvert). Dix-septième tranche (ticket #65) : les monstres et les héros du combat (noms, noms des attaques, descriptions, examen). Dix-huitième tranche (ticket #68) : les noms et les textes de toutes les cartes, armes, objets, espèces et dons (main, « Réagir ? », infobulles `carte|…`, fiche, cadre « Dans le jeu » du SRD). Dix-neuvième et dernière tranche (ticket #71) : le journal du combat (lignes, détail du destin, « Manche N »), le texte de la scène du milieu, les refus du moteur (statut, `data-refus`, infobulles), les messages écrits à la main dans `main.ts`, les cinq motifs d'une feuille illisible et les remarques de l'écran d'examen de l'import. Le choix de la langue est complet : un test joue des combats entiers en anglais et n'y trouve plus de mot français.

**Chances de toucher (ticket #63)** — préparation reprise telle quelle, avec trois précisions : `pourcent` n'était utilisé que par `figure` (il reste pour le français, `pourcentDe(langue, x)` s'ajoute à côté) ; les motifs du moteur n'ont pas changé (27 textes distincts ; « cible à terre » et « maîtrise élémentaire » servent pour et contre avec la même clé) ; le ticket #61 n'a laissé que `l` et `lg` dans `figure`, réutilisés.
- Cadrage : en anglais, « 55%: 7 HP » (sans espace avant `%`), effleurement « 25%: 3 HP », « 3 attacks, 40% after the first » (seulement à 2 attaques ou plus, « après la première » seulement si la suite diffère), « cover: AC +2 », « advantage: target asleep » / « disadvantage: shooting at point-blank range », séparés par une virgule. En français, rendu identique mot pour mot. Un motif inconnu s'affiche en français sous `<span lang="fr">`. La première ligne et chaque `<small>` portent `lang="en"`. Hors périmètre : journal, infobulle de la carte, motifs côté monstres, noms, écran d'examen.
- Conception : clés `combat.chances.*` (degats, effleure, attaques.un/plusieurs, suite, couvert, avantage, desavantage) et `combat.motif.*` (une par motif) dans `FR` et `EN` ; table `MOTIFS` (texte français du moteur → clé) et `motifDe(texte, langue)` dans `src/ui/combat.ts` ; `src/moteur/` ne change pas. Tests : `tests/langue-chances.test.ts`, `tests/langue-chances.rendu.ts` et la copie française `tests/langue-chances.reference.json`, prise avant le changement du code ; un test lit `src/moteur/combat.ts` et vérifie que chaque motif des héros est dans `MOTIFS`.

**États du combat (ticket #53)** — préparation reprise avec corrections : `html` (#50) pose `lang="en"` sur le sous-titre aussi, il a fallu un champ `sousFr` pour que le nom du combattant n'en porte pas ; `bulle()` ajoute le genre `etat` aux genres traduits ; il y a 66 états (et non 65) ; `reste` n'a qu'une clé (`Encore {n} manches`, car un reste de 1 manche prend la phrase « Jusqu'à la fin de la manche ») ; une clé `enduit.epreuve` s'ajoute (« selon une sauvegarde ») ; un ancien test de `langue-cartes` affirmait que l'infobulle d'état restait française, il dit maintenant le contraire. `EXPLICATIONS` n'existe plus : les textes sont les clés `bulle.etat.*`.
- Cadrage (critères 1 à 8) : en anglais, la pastille vient de `ETATS_EN` (« frightened » pour héros et monstre ; en français « effrayé » / « en fuite » restent distincts) ; le titre de l'infobulle est ce nom avec une majuscule ; l'effet des 66 états et ses variantes (valeur, « 3 damage (fire) », 1 image / 2 images, « à terre » et « effrayé » d'un héros, « peau » d'arme, « géant » et « enduit » avec ou sans valeur) ; phrases ajoutées : fin, durée, « {carac} save (DC n) at the end of each turn to break free. », concentration. En français, rendu identique mot pour mot. `lang="en"` sur pastille, titre, effet et phrases, pas sur le nom du combattant. `data-bulle`, `data-cle`, classes et échappement ne changent pas.
- Hypothèses : langue `v.langue ?? 'fr'` pour les pastilles, `r.langue` pour l'infobulle ; « DD » devient « DC » ; les infobulles `figure|` et `onglet|` listent encore les états en français (`etatsDe`) ; le journal garde `nomEtat` du moteur.
- Conception : soixante-dix-huit clés `bulle.etat.*` dans `FR` et `EN` ; `nomEtatDe(c, e, langue)` dans `noms.ts` ; `expliquerEtat(p, c, etat, langue = 'fr')` choisit la clé (`effetEtat`) puis assemble effet et phrases par `t` et `nb` ; `etats(c, langue)` dans `combat.ts`.
- Tests : `tests/langue-etats.test.ts` (un test par critère et par cas limite), comparé à `tests/langue-etats.reference.json` (rendu français d'avant le changement : chaque état, héros et monstre, quatre variantes) ; `tests/langue-etats.rendu.ts` fabrique ces rendus.

**Infobulle d'un héros en combat (ticket #55)** — préparation reprise avec corrections : `etatsDe` n'avait pas encore la langue (elle vient d'être ajoutée, avec `nomEtatDe`) ; `Bulle` avait déjà `titreFr` et `marquerFr` (#50) ; les clés `bulle.heros.*` étaient libres ; trois anciens tests (`langue-rangs`, `langue-cartes`, `langue-bulles-aide`) affirmaient que `figure|` d'un héros restait sans `lang` : ils gardent l'assertion pour un monstre.
- Cadrage (critères 1 à 8) : l'infobulle `figure|id` ou `onglet|id` d'un héros suit `r.langue` : sous-titre (« Fighter, level 3. 24/30 HP, AC 16 », avec « and n temporary »), alerte (« Dead. » ; « Unconscious: 1 success, 2 failures. At three successes… »), lignes d'états, « Attack: +5. Power DC: 13 », « Modifiers: », « Spell slots: lvl 1 ×4 » ou « none », « Concentration: », « Half damage from: », « Still available: action, bonus action, move, reaction » ou « nothing ». En français, rendu identique mot pour mot. En anglais, sous-titre, alerte et lignes portent `lang="en"` ; le nom du héros (titre) et le nom de la carte de concentration portent `lang="fr"`. Les infobulles d'un monstre restent françaises, sans `lang`.
- Hypothèses : le nombre de succès et d'échecs a chacun son pluriel (`nb`), donc deux clés `succes` et deux `echec` ; « niv. » devient « lvl » ; « Moitié des dégâts » devient « Half damage from: » ; le nom d'un héros reste français même quand il vient d'un héros d'exemple.
- Conception : vingt-deux clés `bulle.heros.*` dans `FR` et `EN` (le libellé « Modificateurs » réutilise `bulle.modificateurs`) ; `bulleHeros(p, h, langue)` et `etatsDe(p, c, langue)` dans `bulles.ts` ; `bulle()` passe la langue aux genres `figure` et `onglet` quand l'identifiant est celui d'un héros.
- Tests : `tests/langue-heros-bulle.test.ts`, comparé à `tests/langue-heros-bulle.reference.json` (rendu français d'avant le changement : 12 classes, niveaux 1 et 9, 13 situations) ; `tests/langue-heros-bulle.rendu.ts` fabrique ces rendus.

**Infobulle d'un monstre en combat (ticket #59)** — préparation reprise avec une correction : `onglet|` ne vise que des héros (les onglets sont ceux des héros) ; le code `figure|` / `onglet|` reste commun, mais `onglet|` n'a pas de cas monstre.
- Cadrage : en anglais, l'infobulle `figure|<monstre>` suit `r.langue` : sous-titre (« Fey, challenge 1/4. 7/7 HP, AC 15 », PV actuels), « Next hit: » sur l'attaque annoncée seulement, attaques (`detailAttaqueEn`), particularités (`particularitesEn`), états (`etatsDe(p, m, l)`), sauvegardes, « Has no attack. ». Chaque élément traduit porte `lang="en"` ; le nom du monstre reste français (`lang="fr"`). Le français est identique mot pour mot. Hors périmètre : texte des figures, `aria-label`, écran d'examen, noms d'attaques, journal.
- Hypothèses : langue `r.langue` ; la phrase de volonté en anglais garde « avoids » sans « still » ; « Volonté légendaire épuisée » devient « Legendary resistance used up ».
- Conception : deux clés `bulle.prochainCoup` et `bulle.legendaire.epuisee` dans `FR` et `EN` ; `bulleProfil(pr, m, p, l)` appelle `etatsDe(p, m, l)` et `particularitesEn(pr, reste)` (même paramètre `reste` que `particularites` : les volontés restantes) ; `bulle()` donne la langue à `html` pour tous les cas `figure` et `onglet`. `combat.ts` et `src/moteur/` ne changent pas.
- Tests : `tests/langue-monstre-bulle.test.ts`, comparé à `tests/langue-monstre-bulle.reference.json` (rendu français d'avant le changement : 23 situations) ; `tests/langue-monstre-bulle.rendu.ts` fabrique les rendus.

**Texte sous une figure (ticket #61)** — préparation reprise avec trois corrections : le ticket #59 n'a pas touché `figure` ; les clés `bulle.heros.succes` et `bulle.heros.echec` (« {n} succès », « {n} failure ») sont réutilisées, mais « Mort. » diffère de « mort », d'où une clé `combat.figure.mort` ; il n'existe pas de phase « monstres » (`Partie.phase` vaut `heros`, `reaction`, `victoire` ou `defaite`) : « hors phase » veut dire victoire ou défaite, où aucune intention n'est affichée.
- Cadrage : en anglais, sous un héros « dead », « stable », « unconscious, 1 success, 2 failures » ; sous un monstre « won’t act », « will hit its own », « won’t attack » et l'intention « 7 on Brunehaut », « {attaque} for its allies », « on the front rank » / « the back rank », « , advantage » / « , disadvantage », « , lost half the time », « , then 3 legendary hits » (singulier à 1). L'`aria-label` devient « Goblin 1, 7 HP of 7, armor class 15, possible target ». En français, rendu identique mot pour mot. En anglais, le texte traduit porte `lang="en"` ; les noms d'attaque et de héros visé sont entourés de `<span lang="fr">`. Le bouton n'a pas de `lang`. Hors périmètre : chances de toucher, noms, examen, scène, journal.
- Hypothèses : langue `v.langue ?? 'fr'` ; « une fois sur deux perdu » devient « lost half the time » ; « sur l’avant » devient « on the front rank » ; en français, pas de `<span>` ajouté, pour garder le rendu identique.
- Conception : dix-sept clés `combat.figure.*` dans `FR` et `EN` ; `figure` de `src/ui/combat.ts` assemble l'intention avec `t` et `nb`. `src/moteur/` ne change pas.
- Tests : `tests/langue-figure.test.ts`, comparé à `tests/langue-figure.reference.json` (rendu français d'avant le changement : 7 héros, 29 monstres) ; `tests/langue-figure.rendu.ts` fabrique les rendus. `tests/langue-combat.test.ts` ignore maintenant le texte des figures.

**Scène du combat (ticket #57)** — préparation reprise telle quelle : aucune clé `combat.scene.*`, `combat.manche` ni `combat.passer` n'existait, `Resultat` a bien les six valeurs de l'ancien `RESULTATS`, le lien SRD garde son `lang` (#50). Seul le test `langue-combat` « hors de la barre… » a dû suivre : il ignore la scène de repos, qui porte maintenant `lang="en"`.
- Cadrage : en anglais, « Round n », les quatre invites, les six verdicts (Critical, Hit, Grazed, Miss, Resists, Fails), « 17 + 5 = 22 against 11 » (vrai signe moins gardé) et « Skip ». En français, rendu identique mot pour mot. `lang="en"` sur chaque élément traduit ; `e.texte` et `v.message` (écrits par le moteur ou `main.ts`) restent français, entourés de `<span lang="fr">` en anglais. `data-res`, `data-a`, `data-cle`, `role`, classes et échappement ne changent pas. Hors périmètre : journal, examen d'un monstre, textes des figures, infobulles.
- Conception : treize clés `combat.scene.*` dans `FR` et `EN` ; `scene(v)` de `src/ui/combat.ts` lit `v.langue ?? 'fr'` ; `RESULTATS` disparaît. `src/moteur/` ne change pas.
- Tests : `tests/langue-scene.test.ts`, comparé à `tests/langue-scene.reference.json` (rendu français d'avant le changement) ; `tests/langue-scene.rendu.ts` fabrique les rendus.

**Cadre des cartes (ticket #50)** — préparation reprise avec trois corrections : `html` (#45, #48) pose déjà `lang="en"` partout, il a donc fallu un moyen de marquer le français (champ `titreFr` du titre, et bornes `marquerFr` dans une ligne, que `html` change en `<span lang="fr">` en anglais et retire en français) ; `bulle()` ne passait la langue qu'aux genres `aide`, `couvert` et `zone` : `carte` s'ajoute ; deux anciens tests (`langue-pupitre`, `langue-bulles-aide`) affirmaient que le cadre des cartes restait français, ils disent maintenant le contraire. Aucune clé `carte.*` n'existait ; `DEGATS_EN` et `CARACS_EN` sont complets ; `mesures` donne les mêmes champs.
- Cadrage (critères 1 à 10) : en anglais, ruban Action / Bonus action / Reaction / Free ; coût « Spell lvl n » ou « Ongoing » ; suffixes « Concentration. » et « Once per combat. » dans un `<span lang="en">` à part ; lien « Read this spell in the SRD » ; infobulle `carte|…` : sous-titre (type, « melee, from the front », « melee or ranged », « ranged », « spell level n », « cantrip »), « Attack: », « Save: … DC n. Failed: … damage (fire), success: half », « Damage, no roll: », « Healing: », « Temporary HP: », « HP to share out: », « all HP », « Damage prevented: », ligne des réactions, ligne de concentration (« Ends {carte} »), « Costs a level n spell slot (k left). » ou « Costs no spell slot. ». En français, rendu identique mot pour mot. `lang="en"` sur le cadre seulement ; le nom et le texte de la carte portent `lang="fr"` dans l'infobulle anglaise, rien sur la carte. `data-*`, classes, `data-court`, `data-refus` et l'échappement ne changent pas.
- Hypothèses : « Soin » devient « Healing: », « PV à répartir » « HP to share out: », « Dégâts sans jet » « Damage, no roll: » ; `refusCarte` (alerte) reste français ; `data-court` garde le calcul sur le texte français.
- Conception : trente-trois clés `carte.*` et `bulle.carte.*` dans `FR` et `EN` ; `typeCarte(type, langue)` dans `combat.ts` (`TYPES` reste français) ; `lireSrd` reçoit l'attribut de langue ; `bulleCarte(p, h, c, niveau, langue)`.
- Tests : `tests/langue-cartes.test.ts` (un test par critère, cas limites : base, sort mineur, emplacement, « En cours », concentration qui en remplace une autre, soin « tous les PV », plus d'emplacement, sort gratuit, carte unique, carte sans `srd`), comparé à `tests/langue-cartes.reference.json` (empreintes du rendu français d'avant le changement, sur six classes, deux niveaux, quatre situations) ; `tests/langue-cartes.rendu.ts` fabrique ces rendus.

**Rangs du combat (ticket #48)** — préparation reprise telle quelle : `html` et `bulleAide` avaient bien le paramètre de langue (#45), `aide|avant` et `aide|arriere` disent « Front » et « Back », aucune clé `combat.rang.*` n'existait, et aucun test ne comparait ces textes hors du français. Seul ajout : un test de `langue-combat.test.ts` attendait « Arrière » dans le plateau ; il attend maintenant « Back », et `zones.test.ts` donne `langue: 'fr'` à ses réglages.
- Cadrage (critères 1 à 10) : en anglais, le rang s'appelle Front / Back ; l'étiquette de couvert dit « Barrels: AC +2 at range » (Low wall, Rocks, Trees, Barrels) ; celle de zone « Burning rank: 1d6 fire per round » (Burning, Embers, Brambles rank ; « 1d4 piercing ») ; les deux infobulles (titre, sous-titre « Party, front » / « Monsters, back », effet, zone fixe ou mobile) et l'`aria-label` du rang sont traduits. En français, rendu identique mot pour mot. `lang="en"` en anglais seulement, sur le nom du rang, les deux étiquettes et les éléments des infobulles ; pas sur le groupe du rang, qui contient les figures. `data-*`, classes, `tabindex` ne changent pas.
- Hypothèses : langue de la vue `v.langue ?? 'fr'`, des infobulles `r.langue` ; « Groupe » devient « Party » ; le moteur garde ses noms français (`COUVERTS`, `ZONES`, `textDegatsZone`, `effetZone`, `EFFET_COUVERT` servent encore au journal et aux règles) ; la ligne de journal de la zone reste française.
- Conception : vingt-sept clés `combat.rang.*`, `combat.camp.*`, `combat.couvert.*`, `combat.zone.*` dans `FR` et `EN` ; `nomCouvert`, `degatsZone` et `rangBas` dans `combat.ts` ; `rang()` lit la langue de la vue ; `bulle()` donne la langue à `html` pour les genres `aide`, `couvert` et `zone`.
- Tests : `tests/langue-rangs.test.ts` (un test par critère, quatre couverts, trois zones, zone fixe et mobile, deux camps, rang nu, rang avec couvert et zone, aucun mot français, français identique, `null` sans couvert, sans zone ou sans vue, clés des deux dictionnaires).

**Pupitre du combat (ticket #42)** — préparation reprise telle quelle : `pupitre`, `carteHtml`, `choixNiveau`, `jeton` et `sortsRestants` étaient comme décrits, aucun bouton ajouté, `combat.fin.finir` dit bien « End the round », et le texte des règles en bref citait encore « Réactions auto ». Les tickets #38 et #41 n'ont rien traduit dans le pupitre ; aucun test ne liste les clés par préfixe sauf ceux de `combat.fin.` et `combat.reagir.`.
- Cadrage (critères 1 à 11) : en anglais, le pupitre n'a plus de mot français hors noms propres et textes de cartes (onglets et leurs quatre états, quatre jetons et leur mot pour lecteur d'écran, Dodge / Fall back / Move up / Search front / Search back / End the round, « Auto reactions: on/off », ligne de statut avec DC, « lvl N ×k », « No spell slots left », concentration, pioche et défausse, héros à terre, choix du niveau de sort, Play, Sacrifice). En français, rendu identique mot pour mot (vérifié sur une trentaine de situations contre une copie de l'ancien rendu, supprimée ensuite). Une vue sans langue donne le français. `lang="en"` sur les éléments traduits en anglais seulement, jamais sur les faces de carte. `data-*`, `aria-*`, classes et ordre des boutons ne changent pas.
- Hypothèses : « DD » devient « DC » ; « Reculer » = « Fall back », « Avancer » = « Move up », « Déplacement » = « Move » ; pas de pluriel pour « Pioche » et « défausse » ; `v.message`, le détail de carte, `data-refus` et les infobulles restent français ; l'`aria-label` de la section (« X’s hand ») est traduit mais la section ne porte pas `lang`, pour ne pas marquer anglaises les cartes qu'elle contient. Les règles en bref anglaises citent maintenant « Auto reactions ».
- Conception : trente-six clés `combat.pupitre.*` dans `FR` et `EN` ; `pupitre` devient `vuePupitre(v)` (exportée) et lit `v.langue ?? 'fr'` ; `carteHtml`, `choixNiveau`, `sortsRestants` et `jeton` reçoivent la langue ; le bouton de fin de manche reprend `combat.fin.finir`.
- Tests : `tests/langue-pupitre.test.ts` (un test par critère, jetons, statut avec 0, 1 et plusieurs emplacements, niveau gratuit, singulier et pluriel, nom échappé, héros à terre, vue sans langue, clés des deux dictionnaires) ; `tests/langue-combat.test.ts` et `tests/langue-regles.test.ts` adaptés.

**Infobulles des commandes du combat (ticket #45)** — préparation reprise telle quelle : `bulleAide` et `html` étaient comme décrits (sans langue), aucune des 16 clés n'était traduite, `combat.destin.groupe` et `.monstres` disent « Party’s fate » / « Monsters’ fate », et le pupitre (#42) n'a ajouté aucune clé `aide|…`. Seul écart : le pupitre dit « Search front » ; le titre de l'infobulle reste « Search the front row » comme demandé.
- Cadrage (critères 1 à 10) : en anglais, les 16 infobulles `aide|…` (esquive, rang, fouiller avant et arrière, fin, jetons, réactions auto, destins, effort, avant, arrière, vitesse) n'ont plus de mot français : titre, sous-titre, phrase d'aide, « Left: », « Already used this round. », « All: the deck has just been shuffled », ligne « Action still available ». En français, le rendu est identique mot pour mot. En anglais, les éléments de l'infobulle portent `lang="en"` ; les autres infobulles (cartes, figures, onglets, états, couvert, zone) ne changent pas.
- Hypothèses : le texte `alerte` venu de `refus(...)` est écrit par le moteur et reste français ; « DD » devient « DC » ; « Effort » : « Sacrifice a card » (chiffres lus dans `EFFORT` et `EFFORT_MAX`) ; pas de pluriel pour « Left: ».
- Conception : clés `bulle.aide.*` dans `FR` et `EN` ; les titres reprennent les clés du pupitre, de la barre du haut et de `combat.fin.finir` ; `bulleAide(nom, v, l)` ; `html(bulle, langue)` pose `attrLang` sur chaque élément, mais `bulle()` ne lui donne la langue que pour le genre `aide`.
- Tests : `tests/langue-bulles-aide.test.ts` (un test par critère, six états de héros, comparé à `tests/langue-bulles-aide.reference.json`, copie du rendu français d'avant le changement) ; `tests/fouille.test.ts` passe maintenant une langue dans ses réglages.

**Barre du haut et fenêtres du combat (ticket #32)** — préparation reprise telle quelle : `VueCombat`, `ouvrir()`, `barre-haut`, `fiche.fermer` (« Fermer » / « Close ») et `appliquerLangue` étaient bien comme décrits ; aucun bouton nouveau dans la barre.
- Cadrage (critères C1 à C8) : C1 en anglais, la barre du haut n'a plus de mot français (deux compteurs de destin, animations rapides/normales, Log, Rules, SRD, Quit). C2 les fenêtres « Quitter le combat ? » et « Finir la manche ? » sont traduites, singulier et pluriel compris ; les noms de héros restent tels quels (« A, B and C » en anglais). C3 le cadre du journal est traduit (« Combat log », « Close »), ses lignes restent en français. C4 en français, rendu identique mot pour mot. C5 la langue est `Reglages.langue`, lue à chaque affichage ; une `VueCombat` sans langue donne le français. C6 les éléments traduits portent `lang="en"` en anglais seulement, car `<html lang>` reste `fr` en combat. C7 `data-a`, `data-cle`, `data-bulle` ne changent pas. C8 une clé oubliée en anglais ne compile pas.
- Hypothèses : pas de changement de langue pendant le combat ; le SRD ouvert depuis le combat change `Reglages.langue`, la barre suit au prochain affichage ; le bouton « SRD » garde son nom ; `aria-label` des rangs et de la barre de destin inchangés.
- Conception : clés `combat.*` dans `FR` et `EN` ; `attrLang(langue)` dans `textes.ts` ; `VueCombat.langue?` (optionnel) ; `vueCombat` et `vueFinManche(p, langue = 'fr')` appellent `t` et `nb` ; `vueJournal(p, langue)` et `confirmation(langue)` sortent de `main.ts` vers `src/ui/dialogues.ts` pour être testées.
- Tests : `tests/langue-combat.test.ts` (un test au moins par critère, un, deux et trois héros, `null` sans action, nom échappé, français identique à l'ancien texte).

**Fenêtre « Réagir ? » (ticket #38)** — préparation reprise telle quelle : `VueCombat.langue` est bien rempli par `ouvrir()`, la branche `reaction` de `scene` n'avait pas changé, les clés `combat.fin.*` du ticket #35 ne gênent pas (nouvelles clés `combat.reagir.*`), aucune phrase de réaction côté moteur.
- Cadrage (critères 1 à 9) : en anglais, la fenêtre n'a plus de mot français hors noms propres et textes de cartes (titre, phrase du coup, bouton « Take the hit » / « Let the spell through », lien « Turn on automatic reactions for {nom} »). Trois phrases de coup (touche, effleure, critique), dégâts en gras (« 5 damage »). Sort sur un héros (avec ou sans dégâts), sur l'avant ou l'arrière, ou soutien. « Uses a level N spell slot. » sous les options. En français, rendu identique mot pour mot. `lang="en"` sur les éléments traduits, pas sur les boutons d'option ; `data-*` et ordre des boutons inchangés.
- Hypothèses : noms de cartes, de monstres et d'attaques restent français (un bloc mélange donc les deux langues, jusqu'au ticket des cartes) ; « damage » sans pluriel ; lien « for {nom} » ; l'infobulle `aide|auto` reste française ; « (N HP left) ».
- Conception : quatorze clés `combat.reagir.*` dans `FR` et `EN` ; le bloc sort de `scene` vers `vueReaction(v)` (exportée), qui lit `v.langue ?? 'fr'`.
- Tests : `tests/langue-reaction.test.ts` (un test par critère, trois phrases de coup, sorts, français égal à une copie de référence, nom échappé, aucun lien en tout-automatique, 0 PV).

**Écran de fin du combat (ticket #35)** — préparation reprise telle quelle : `VueCombat.langue`, `ouvrir()` et le bloc `scene fin` étaient comme décrits ; `groupe.titre` est « The party ». Les clés `combat.fin.*` existaient déjà pour la fenêtre « Finir la manche ? » : les nouvelles (`victoire`, `defaite`, `duree.un`/`.plusieurs`, `perdu`, `reportes`, `morts`, `retour`, `rejouer`) ne les recoupent pas.
- Cadrage (critères 1 à 8) : en anglais, victoire et défaite n'ont plus de mot français (titre, « 1 round » / « N rounds », phrase sur les PV et sorts, deux boutons) ; les morts sont traduits, les noms restent tels quels, séparés par des virgules et échappés ; en français, rendu identique mot pour mot ; une vue sans langue donne le français ; `lang="en"` sur l'écran en anglais seulement ; `data-a`, `data-cle`, classes et ordre des boutons inchangés ; une clé oubliée en anglais ne compile pas. Hypothèses : « Replay this fight », « Back to the party » ; la ligne finale du journal, le titre de l'onglet et `<html lang>` ne changent pas. Hors périmètre : « Réagir ? », les tirages, « Manche N », boutons du bas, cartes, monstres, journal, infobulles.
- Conception : neuf clés dans `FR` et `EN` ; le bloc sort de `scene` vers `vueFin(v)` (exportée), qui lit `v.langue ?? 'fr'` et utilise `t`, `nb` et `attrLang`.
- Tests : `tests/langue-fin.test.ts` (victoire en 1 et 3 manches, défaite, zéro, un et deux morts, aucun mot français, français identique à une copie de référence, mêmes `data-a` et `data-cle`, `lang`, vue sans langue, nom échappé, clés des deux dictionnaires).

**Règles en bref (ticket #30)** — préparation reprise, sauf un chiffre : il y a 12 titres `<h3>` (et non 14) et 16 paragraphes.
- Cadrage : `vueRegles(langue)` rend les mêmes sections, dans le même ordre et avec les mêmes nombres dans les deux langues ; en français, le texte est identique mot pour mot ; l'anglais utilise les mots du SRD 5.2.1 (Armor Class, HP, Concentration, Opportunity Attack, Advantage, Disadvantage, critical hit, Wisdom) et cite en français les boutons et cartes du combat (« Réactions auto », Contresort) avec une courte explication ; le conteneur porte `lang`. Les règles s'ouvrent dans `r.langue`, de l'accueil comme du combat ; le bouton « Règles » du combat ne change pas. Hors périmètre : le combat, le journal, les cartes, les infobulles, le SRD.
- Conception : clés `regles.titre`, `regles.fermer`, `regles.<section>.titre`, `.texte1`, `.texte2`… (et `regles.piege.monstres` pour la mention en gras) dans `FR` et `EN` de `textes.ts` ; `regles.ts` liste les sections et leur nombre de paragraphes, avec les mêmes balises qu'avant ; `main.ts` appelle `vueRegles(r.langue)`. Un dialogue ouvert garde sa langue jusqu'à la prochaine ouverture.
- Tests : `tests/langue-regles.test.ts` (un test par critère, titres et extraits français, mêmes nombres, clés dans les deux dictionnaires). L'égalité avec l'ancien rendu français a été vérifiée une fois, à l'identique hors l'attribut `lang`.

**Lecteur de SRD (ticket #27)** — préparation du ticket reprise telle quelle : `textes.ts` (clés `srd.*`), `srd.ts` et `main.ts` étaient bien comme décrits, et `appliquerLangue` reste la seule source de la langue.
- Cadrage : en anglais, le dialogue du SRD n'a plus de texte français d'interface (titre, boutons, « Search », « Part », « All », « SRD language », « Show the N others », source) ; les messages de `vueCompte` suivent la langue, pluriel compris (« Nothing in English. N articles in French: ») ; la ligne « In French: … » et le cadre « In the game » sont traduits ; l'interface suit toujours `recherche.langue`, même pour un article lu par repli ; en français, rien ne change ; le texte des articles, l'attribution et `PARTIES_EN` ne changent pas.
- Hypothèses : les noms de cartes, d'objets et leurs descriptions cités dans « Dans le jeu » restent ceux du jeu ; le nom d'un monstre suit `nomMonstre` (nom SRD en anglais) ; seules les phrases fixes sont traduites.
- Conception : clés `srd.*` dans `FR` et `EN` ; `vueSrd`, `vueArticle`, `vueCompte`, `vueResultats`, `source`, `choixLangue` et `dansLeJeu(a, langue = 'fr')` appellent `t` et `nb` ; `NOMS_LANGUES` devient les clés `srd.nomLangue.*`. `main.ts` ne change pas.
- Tests : `tests/srd-interface.test.ts` (un anglais sans mot français, pluriel, repli dans les deux sens, article lu par repli, retour vers un article cité, français inchangé, « Dans le jeu » pour sort, monstre et objet) ; les dictionnaires sont déjà comparés par `tests/langue.test.ts`.

**Cadrage** (le client veut, dans l'ordre de ses exemples)
- L1. Un choix « Français / English » bien visible en haut de l'accueil, la langue active marquée (`aria-pressed`).
- L2. C'est le même choix que celui du SRD : changer l'un change l'autre, dans les deux sens.
- L3. Le jeu s'en souvient d'une partie à l'autre ; une valeur inconnue ou absente redonne le français.
- L4. Les titres, boutons, consignes, groupe, choix de la rencontre (nom et texte de chaque rencontre, difficultés, rencontre libre et ses filtres), terrain annoncé et pied de page de l'accueil suivent ce choix. En anglais, le bouton de lancement dit « Start combat ».
- L5. Le reste reste en français. Ajouter ensuite d'autres textes traduits se fait sans refaire le travail.
- Hypothèses : le titre « Lames et destin » devient « Blades and Destiny » ; les noms de monstres, de héros et de classes, qui sont des données du jeu, restent en français pour l'instant ; l'accueil porte l'attribut `lang` de la langue choisie (pas la page entière, dont le combat reste en français) ; l'attribution du SRD s'affiche dans sa version officielle de la langue choisie.
- Hors périmètre : traduire le moteur, les cartes, les monstres, les objets, le journal, les infobulles, les règles, les fiches et les chapeaux du SRD.

**Conception**
- `src/ui/textes.ts` : un dictionnaire par langue, `FR` et `EN`. `EN` est typé par les clés de `FR` : une clé oubliée ne compile pas. `t(langue, cle, valeurs)` donne le texte (`{nom}` remplacé), `nb(langue, n, cle)` choisit singulier ou pluriel selon la langue. Le mode d'emploi pour traduire un nouvel écran est en tête du fichier.
- Les vues reçoivent la langue par `Reglages.langue` : elles restent pures, sans état global caché.
- Les rencontres prêtes viennent des données du moteur en français ; leur version anglaise est dans `RENCONTRES_EN`, par `<id>-<niveau de départ>`. Un test vérifie qu'aucune n'est oubliée.
- `main.ts` : `appliquerLangue` est la seule fonction qui change la langue (accueil et SRD), la range dans les réglages et l'enregistre ; l'accueil est redessiné ensuite, y compris derrière le SRD ouvert.
- Tests : `tests/langue.test.ts` couvre L1 à L4 (défaut, anglais, bouton actif, mémoire, valeurs inconnues, rencontre libre, terrain, attribution) et l'intégrité des dictionnaires (mêmes clés, mêmes marques, une rencontre anglaise par version, familles et difficultés).

**Monstres et héros du combat : noms, attaques, descriptions, examen (ticket #65)** — préparation reprise, avec quatre corrections : (1) `scripts/monstres-noms.mjs` ne donne pas tous les noms d'attaques : les 35 profils écrits à la main (`ECRITS`), les sorts (`SORTS` de `scripts/monstres.mjs`) et les attaques réunies (« Griffes et morsure ») n'y sont pas, donc la table anglaise est dressée à partir des trois ; (2) sept noms français viennent de deux noms anglais (« Pince » : Pincer ou Claw, « Domination », « Tourbillon », « Entaille », « Jet de rocher », « Rayon empoisonné », « Éclair »), ils sont donnés monstre par monstre ; (3) seule la fiche d'examen, `figure|`/`onglet|` et la fenêtre « Réagir ? » montrent la description : l'accueil n'en montre aucune ; (4) le nom du SRD (`nomMonstre`) de l'exemple « Gobelin » est « Goblin » (écrit à la main), pas « Goblin Warrior » : on garde `nomMonstre`, comme l'accueil.
- Cadrage (critères 1 à 7) : en anglais, un monstre s'appelle partout `nomMonstre` suivi de son numéro (« Goblin 1 », « Skeleton ») : figure, `aria-label`, intention, examen, « Réagir ? », infobulles, pastille d'état. Un héros d'exemple prend son nom anglais (« Brunhild ») dans les onglets, le pupitre, la fin de manche, l'écran de fin, les infobulles et « Held by Anselm’s concentration » ; un nom saisi ne change jamais et garde `lang="fr"` quand il est au milieu d'une phrase anglaise. Chacune des 258 attaques porte son nom du SRD 5.2.1 ; une attaque réunie est composée de ses parties (« Claw and Bite »). Les 214 descriptions sont en anglais : les 35 écrites à la main par une table, les autres recomposées d'après le type, la puissance et la façon de se battre (`allureDe`). L'examen (attaques, particularités, volontés légendaires restantes, lien « Read its profile in the SRD ») suit la langue, sans `lang="fr"`. En français, rendu identique mot pour mot (copie de référence prise avant le code). Les règles du moteur ne changent pas ; la partie garde les noms français et la traduction se fait à l'affichage.
- Hors périmètre : noms et textes des cartes et des objets ; journal, texte d'événement (`e.texte`) et refus du moteur (`data-refus`), qui gardent le nom français du héros (tickets suivants).
- Conception : `src/ui/noms.ts` : `nomCombattant(c, langue)` (héros ou monstre, numéro compris), `nomTraduit`, `nomAttaque(a, profil, langue)` (nom sans correspondance : français, entre les bornes `marquerFr` de `html.ts`, rendu `<span lang="fr">` par `balisesFr`) et `descriptionDe(profil, langue)`. `src/donnees/attaques-en.ts` : `ATTAQUES_EN` (français vers anglais) et `ATTAQUES_EN_DE` (par monstre, passe en premier). `src/donnees/descriptions-en.ts` : les descriptions écrites à la main. `src/moteur/monstres.ts` : `allureDe` sort de `decrire` (le français ne change pas). `src/ui/combat.ts` : `detailAttaque(a, profil, langue)` et `particularites(profil, reste, langue)` remplacent les versions française et anglaise (`detailAttaqueEn` et `particularitesEn` disparaissent) ; clés `monstre.*` dans `textes.ts`. L'infobulle d'un monstre de l'accueil dit désormais « Scimitar: 5 damage… » au lieu de « Melee attack: … ».
- Tests : `tests/langue-combattants.test.ts` (rendu français = copie `langue-combattants.reference.json`, noms de chacun des monstres seuls et en double, héros d'exemple et héros saisi, nom échappé, 258 attaques traduites et lues dans le texte du SRD du monstre, table cohérente avec le script, noms ambigus, repli en français, 214 descriptions sans mot français, examen de chacun des 332 monstres, légendaire, clés `monstre.*`). Les tests `langue-*` qui affirmaient que les noms restaient français ont été adaptés.

**Noms, textes et listes de la fiche des cartes et des objets (ticket #68)** — préparation reprise, avec cinq corrections : (1) les noms de carte ne sont pas tous à traduire : une carte avec `srd` (sort) prend son nom du SRD, une carte avec `inne` (sort d'objet ou d'espèce, parfois lancé plus haut : « Fireball (level 5) ») aussi, les noms des armes et de nombreux objets sont repris du SRD (« Longsword », « Light Attack »), les autres viennent de la table ; (2) l'attaque de base armée (`base-barbare`, etc.) change de nom et de texte avec l'arme : son nom est celui du SRD de l'arme et son texte est recomposé de la portée et de la botte ; (3) `decrire` ne couvre pas tous les sorts : plus de 300 cartes ont un texte écrit à la main (table par identifiant), les autres sont recomposées par `decrireEn` ; (4) le moteur construit seulement un nom par assemblage, « (niveau n) » ; (5) `decrireObjet`, `decrireLame` et `decrireBase` lisent des tables privées du moteur : `BOTTES`, `PORTEES` et `cartesObjet(id)` sont maintenant exportés (lecture seule, le français ne change pas).
- Cadrage (critères 1 à 7) : en anglais, chaque carte porte son nom anglais partout (main, « Réagir ? », infobulles `carte|…`, concentration « Ends … », fiche, cadre « Dans le jeu ») ; le texte de chaque carte est anglais, sur la carte comme dans l'infobulle ; dans la fiche, les sorts ont leur texte et les listes d'objets, d'armes, d'armes magiques, d'espèces et de dons leur description, avec les cartes citées sous leur nom anglais ; ce qui devient anglais perd son `lang="fr"` ; `data-court` se calcule sur le texte affiché, avec un seuil par langue (`SEUIL_COURT`, 105 pour les deux) ; en français, rendu identique mot pour mot.
- Hypothèses : le moteur garde ses noms et textes français, la traduction se fait à l'affichage ; une carte de classe sans nom officiel reçoit un nom anglais simple (« Fougue » : « Action Surge ») ; une carte sans traduction reste en français sous `lang="fr"` et un test échoue s'il en existe une ; « Cartes : » devient « Cards: » et « à compter dans la fiche » « to count on the sheet ».
- Hors périmètre : journal, `e.texte`, `v.message`, `refusCarte`, `data-refus` et autres messages de `main.ts` (ticket suivant, le dernier du point « Choix de la langue ») ; noms et textes du SRD lui-même ; nouvelles cartes.
- Conception : `src/donnees/cartes-en.json` (`noms` et `textes` par identifiant de carte) et `src/donnees/equipement-en.json` (notes des objets et des armes magiques, textes des espèces et des dons). `src/ui/noms.ts` : `nomCarteEn`, `nomCarte`, `nomCarteMarque` (nom français borné par `marquerFr` quand il n'y a pas de traduction), `carteTraduite`. `src/ui/textes-cartes.ts` : `decrireEn(carte)` (même structure de phrases que `decrire` : attaque, sauvegarde, soin, effets, zone…), `texteCarte`, `texteCarteMarque`, `texteTraduit`, `descriptionObjet`, `descriptionLame`, `descriptionBase`, `texteEspece`, `texteDon` (français : le texte du moteur, tel quel). `combat.ts` (`carteHtml`, `vueReaction`, détail de la carte choisie), `bulles.ts` (`bulleCarte`, concentration), `fiche.ts` (sorts, équipement, origine : les variables `fr` disparaissent) et `srd.ts` (`dansLeJeu`) appellent ces fonctions. Les textes passent par `esc`.
- Tests : `tests/langue-cartes-noms.test.ts`, comparé à `tests/langue-cartes-noms.reference.json` (empreintes du rendu français d'avant le changement : 184 fiches, chaque article de sort et d'objet magique du SRD, la fenêtre « Réagir ? ») ; `tests/langue-cartes-noms.rendu.ts` fabrique les rendus. Un test lit les tables et vérifie qu'aucun identifiant ne manque ni ne dépasse ; chaque carte, objet, arme, arme magique, espèce et don a un nom et un texte anglais sans mot français. Les tests `langue-cartes`, `langue-heros-bulle`, `langue-reaction`, `langue-pupitre` et `srd-interface` qui disaient que les noms et textes restaient français ont été adaptés.

**Journal, refus et autres messages (ticket #71, dernier du point « Choix de la langue »)** — préparation reprise, avec quatre corrections : (1) les valeurs de message sont des chaînes préfixées (`c:` combattant, `k:` carte, `e:` état avec son camp, `a:` attaque de monstre avec son profil, `z:` zone, `r:` rang, `w:` mot) et non des identifiants nus : le nom d'une carte de base armée dépend de l'arme (`k:id|nom`), et un état « effrayé » se dit autrement selon le camp (`e:effraye@heros`) ; (2) l'import n'a pas de partie : ses remarques ont leur propre table (`src/import/messages.ts`, clés `import.*` et `illisible.*`), et `Lecture` garde les textes français et ajoute `messages`, même ordre, même nombre, facultatif ; (3) `Controle.nom` reste l'intitulé français, l'écran le traduit (`intituleControle`) pour ne pas changer la forme lue par les tests ; (4) les textes écrits à la main dans `main.ts` passent aussi par une clé (`refus.cible.figure`) et non par `t`, pour qu'un changement de langue relise le message affiché.
- Cadrage (critères 1 à 8) : en anglais, chaque ligne du journal, le détail du destin (« Fate 12 and 7, total 14 against 13. »), « Round N » et le texte de la scène du milieu sont anglais ; les raisons de refus (ligne de statut, `data-refus`, alertes des infobulles `carte|…` et `aide|…`) aussi ; ainsi que le message « cible hors d'atteinte », les cinq motifs d'une feuille illisible (plus « aucune valeur connue ») et les remarques de l'écran d'examen. `alerteFr`, `fr(…)` et `marquerFr` ne servent plus qu'à du texte vraiment français (une ligne de journal sans clé). Un combat en cours se relit dans l'autre langue ; un combat enregistré avant le ticket s'affiche en français, sous `lang="fr"`. En français, rendu identique mot pour mot ; règles, identifiants et parties enregistrées ne changent pas.
- Hypothèses : le moteur écrit toujours le français, la traduction se fait à l'affichage ; « PV » devient « HP » et « DD » « DC » comme ailleurs ; un nom saisi par le joueur ne change jamais ; un événement sans clé connue en anglais retombe sur son texte français, marqué `lang="fr"`.
- Conception : `src/moteur/types.ts` : `Message { cle, params? }` ; `Evenement` reçoit `cle?` et `params?`. `src/moteur/messages.ts` : la table française `GABARITS` (`{nom}`, `{n#singulier|pluriel}`), `formater`, les constructeurs de valeurs (`C`, `K`, `E`, `A`, `Z`, `R`, `W`), `MOTS`. `noter` écrit `texte` depuis la table : une seule source du français. Les 61 appels de `noter` passent des clés ; les phrases composées (« passe à l'avant », « Réaction automatique de… », la zone qui change de rang) sont des clés séparées. Refus : `motifRefus` et `motifRefusCarte` rendent un `Message` ; `refus` et `refusCarte` gardent leur signature et rendent le français. `src/ui/textes-journal.ts` : table anglaise, `texteMessage`, `texteEvenement`, `texteRefus`. `src/ui/dialogues.ts` (`vueJournal`, `detailDestin`), `src/ui/combat.ts` (`VueCombat.message : Message | string`), `src/ui/bulles.ts`, `src/ui/main.ts`. Import : `src/import/messages.ts` (français), `src/ui/textes-import.ts` (anglais), `FeuilleIllisible(cle)` garde `message` en français et porte `motif`.
- Tests : `tests/langue-journal.test.ts` avec `tests/langue-journal.rendu.ts` (15 combats joués par l'IA des tests : trois groupes de classes, cinq niveaux, rencontres prêtes et libres, cinq terrains avec zones, pièges et couverts, fouilles et changements de rang) et `tests/langue-journal.reference.json` (journal français et refus copiés avant de toucher au code). Il vérifie le français mot pour mot, les deux tables (mêmes clés, mêmes marques, aucune clé inutilisée ou manquante dans le code), chaque clé avec son ancien texte et son texte anglais, les cas limites (nom échappé, « Gobelin 2 », sans auteur ni cible, effrayé selon le camp, pluriels, héros inconscient, combat terminé, sauvegarde ancienne, clé inconnue), le changement de langue, et le contrôle final : le journal ouvert, chaque action refusée à chaque instant des combats et l'écran de combat n'ont aucun mot français en anglais (même expression que le ticket #68). Les tests `langue-*` qui disaient que le journal et les refus restent français sont adaptés.

#### Deuxième tranche : noms, infobulles, fiche et onglet de l'accueil (ticket #25)
**Cadrage** (le client veut que l'accueil ne mélange plus les langues : « Guerrier, level 1 » est bizarre)
- N1. Sur l'accueil, les noms des classes (« Guerrier » → « Fighter »), des héros d'exemple (« Brunehaut » → « Brunhild ») et des monstres (« Gobelin » → « Goblin ») suivent la langue : cartes du groupe, rencontre, rencontre libre et leurs boutons.
- N2. Les infobulles de l'accueil (héros, monstre, troupe, rencontre, difficulté, terrain) suivent la langue, sans mot français en anglais.
- N3. Le formulaire de la fiche de personnage suit la langue : intitulés, classes, caractéristiques, boutons, équipement, origine, sorts du paquet, feuille importée.
- N4. Le titre de l'onglet suit la langue : « Blades and Destiny » en anglais, « Lames et destin » en français.
- N5. Le combat reste en français. En français, rien ne change.
- Hypothèses : seuls les noms de héros d'exemple sont traduits, jamais un nom saisi par le joueur (la saisie reste telle quelle, même dans le champ « Nom » du formulaire) ; le nom anglais d'un monstre, d'une arme, d'une armure, d'un objet, d'une espèce, d'un historique, d'un don ou d'un sort est son nom du SRD 5.2.1, sauf « Goblin », « Goblin archer » et « Goblin boss » (le SRD dit « Goblin Warrior ») ; les noms d'attaques de monstres sont français dans les données : l'infobulle anglaise les décrit par leur type (« Melee attack », « Ranged attack », « Special power ») ; les descriptions de règles écrites en français (texte des sorts, objets, espèces, dons, armes magiques) ne s'affichent pas en anglais plutôt que de se mêler à l'anglais ; elles viendront avec la traduction des cartes ; les textes lus dans une feuille importée (« À vérifier », « Adapté au jeu ») gardent la langue de l'importeur.
- Hors périmètre : le combat, les cartes, le journal, les règles en bref, la traduction des descriptions de règles, les motifs d'échec de lecture d'une feuille PDF (écrits en français par l'importeur). Les fenêtres liées à la fiche (suppression, camp complet, lecture en cours) sont traduites.
- Nom d'un héros d'exemple : le champ « Nom » et le titre du formulaire gardent le nom enregistré (« Brunehaut »), alors que la carte et l'infobulle affichent « Brunhild » en anglais. Si le joueur enregistre « Brunhild », ce nom devient un nom saisi et ne change plus. La langue du document (`<html lang>`) suit le choix sur l'accueil et revient au français en combat.

**Conception**
- `src/ui/noms.ts` : les noms dans la langue choisie (`nomClasse`, `nomSousClasse`, `nomCarac`, `nomType`, `nomMonstre`, `nomHeros`, `nomSrd`, `nomEspece`) et les tables anglaises des classes, héros d'exemple, caractéristiques, types, dégâts et états. Le français vient des données, l'anglais du champ `srd`.
- `src/ui/fiche.ts` : le formulaire de la fiche, sorti de `accueil.ts` (qui le ré-exporte) et reçoit la langue (`vueFiche(f, options, langue)`).
- `src/ui/bulles.ts` : les infobulles de l'accueil prennent `Reglages.langue` ; celles du combat gardent le français. `detailAttaqueEn` et `particularitesEn` disent en anglais ce que `detailAttaque` et `particularites` (combat) disent en français.
- `src/ui/main.ts` : le titre de l'onglet suit la langue à chaque affichage.
- Tests : `tests/langue-noms.test.ts` couvre N1 à N5 : accueil, rencontre libre, nom saisi conservé, un nom anglais pour chaque classe, héros d'exemple et monstre, infobulles (chaque classe, six monstres, toutes les attaques de tous les monstres), formulaire (chaque classe à trois niveaux, feuille importée, feuille illisible), français inchangé.

### Mode campagne

Demande du propriétaire (ticket #93) : le même groupe traverse huit étapes. Les combats libres de l'accueil ne changent pas. La préparation du ticket (cadrage et conception) a été reprise avec trois corrections, notées plus bas.

**Cadrage**
- L'accueil a une section « Campagne » : « Partir en campagne » avec le groupe choisi (1 à 4 héros en état de combattre), ou « Continuer la campagne (étape N sur 8) » avec « Abandonner » derrière une confirmation. Une seule campagne à la fois.
- La campagne travaille sur des **copies** des fiches, après un repos long. Les fiches de l'accueil ne bougent jamais pendant la campagne, et les combats libres restent possibles à côté tant qu'aucun combat de campagne n'est en cours.
- Huit étapes. De 1 à 7 : deux combats au choix tirés de `RENCONTRES`, différents entre eux et de ceux proposés à l'étape d'avant ; le premier est « modérée », le second « élevée ». L'étape 8 est un seul combat, un boss, en « élevée » : un monstre à phases si le niveau du groupe en permet un (« modérée » ou « élevée » pour le groupe, le plus fort d'abord), sinon la rencontre « dragon » composée jusqu'à « élevée » (son noyau le plus fort qui tient dans le budget).
- PV, emplacements et consommables utilisés passent d'un combat au suivant. Un héros à 0 PV à la fin d'un combat gagné se relève à 1 PV. Un héros mort reste hors combat jusqu'au prochain repos long.
- Entre deux combats (à l'écran du chemin) : deux repos courts et un repos long pour toute la campagne, plus un repos long offert en quittant l'étape 4. Repos court : chaque héros vivant récupère la moitié de ses PV max (arrondie à l'inférieur), l'occultiste tous ses emplacements, sans dés de vie. Repos long : `reposLong`, et les morts reviennent.
- Butin après chaque victoire, sauf la dernière : un objet à choisir parmi trois (« modérée ») ou parmi quatre dont un d'une rareté au-dessus (« élevée »), puis le héros qui le reçoit (seuls ceux qui peuvent le porter sont proposés). On peut ne rien prendre. Les objets servent en combat (`genre` autre que `sans`, pas de `laisse`), sont différents, jamais des artefacts, et au moins un héros peut les prendre (un parchemin : seulement une classe qui sait le lire, et un au plus par butin) ; sans objet possible, l'étape passe sans butin. Raretés par niveau moyen du groupe : 1 à 4, commun et peu commun ; 5 à 10, peu commun et rare ; 11 à 16, rare et très rare ; 17 et plus, très rare et légendaire. La rareté « au-dessus » est la rare (niveaux 1 à 4), la très rare (5 à 10) ou la légendaire (11 et plus : en 17 et plus c'est la plus haute rareté de la gamme).
- Le groupe gagne un niveau après les étapes 2, 4 et 6 (20 au plus) : PV max, caractéristiques et sorts conseillés suivent comme sur la fiche (`suivreConseils`) ; les PV et emplacements gagnés s'ajoutent à ceux qui restent. L'écran le dit pour chaque héros ; si personne ne peut monter (tous au niveau 20), il est sauté.
- Défaite : une **seconde chance** par campagne rejoue l'étape avec l'état d'avant le combat (autre graine de combat). Sans elle, la campagne est perdue. « Rejouer » n'existe pas en campagne ; « Abandonner » un combat de campagne compte comme une défaite, et la confirmation le dit.
- Fin de campagne, gagnée ou perdue : un bilan (étape atteinte, combats gagnés, manches jouées, objets trouvés, niveaux gagnés). Gagnée, « Garder ces héros » ajoute les copies (après un repos long, sous de nouveaux identifiants) aux fiches de l'accueil dans la limite de `FICHES_MAX`, sans remplacer les anciennes.
- Tout est enregistré après chaque choix ; une sauvegarde d'avant le mode campagne s'ouvre sans erreur ; une campagne abîmée est écartée sans perdre les fiches. Une graine de campagne décide de tout le hasard hors combat.
- Tout existe en français et en anglais, lisible à 360 px, avec le chemin des huit étapes (faites, en cours, boss), des boutons au clavier et un nom pour un lecteur d'écran.
- Hypothèses : le repos court est simplifié ; les valeurs se règlent dans `REGLES` ; les réactions automatiques suivent les héros (mêmes identifiants que les fiches). Hors périmètre, prévu plus tard : mode meneur.

**Histoires**
- Six campagnes ont un récit, huit lieux, un boss et deux fins : « La mare aux fées » (niveaux 1 à 5, guenaude verte), « Le dernier col » (niveaux 1 à 5, jeune dragon blanc), « La nuit longue » (5 à 11, vampire), « Le gouffre sans fond » (11 à 20, liche), « Le tombeau du soleil » (5 à 11, seigneur momie), « La forge du volcan » (11 à 20, balor). Une « Campagne libre » garde la campagne sans histoire, pour tout groupe. Définitions : `src/moteur/recits.ts` ; textes, tous originaux : `src/ui/textes-recits.ts`. Les rencontres et la scène de chaque lieu sont décrites plus bas, à « Rencontres et scènes des histoires (ticket #184) ».
- Une histoire n'accepte qu'un groupe dont tous les héros ont un niveau de sa plage ; l'accueil dit pourquoi elle est grisée. Les six sont ouvertes dès le départ. Voir aussi « Le tombeau du soleil » et « La forge du volcan » (ticket #185).
- Elle commence par son ouverture (`moment` `ouverture`, puis `commencer`). Après les étapes 2, 4 et 6, les héros montent au niveau prévu (`Recit.niveaux`), parfois de plusieurs niveaux d'un coup ; un héros déjà à ce niveau ou plus haut ne bouge pas.
- Le boss est fixé. Il est complété par des renforts jusqu'au budget « extrême » : jusqu'à « élevée », le joueur automatique gagnait 93 à 99 % des campagnes, car le groupe arrive reposé, équipé et avec ses cartes gagnées. Le premier boss a des renforts plus faibles, choisis à la main.
- Le bilan ajoute la fin de l'histoire, le lieu atteint si elle est perdue, et pour chaque héros le nombre de chutes à 0 PV (`Bilan.chutes`, lu dans le journal du combat).
- Une campagne enregistrée avant les histoires, ou d'un identifiant inconnu, continue comme campagne libre.
- Équilibre : `npm run equilibrage campagne 100 recits`.

**Or, cartes gagnées et étapes sans combat**
- Or : après chaque combat gagné sauf le dernier, `REGLES.or[difficulté]` × niveau moyen du groupe.
- Cartes gagnées : après les étapes 2, 4 et 6 (butin pris, niveau monté), chaque héros vivant prend une carte parmi trois au plus, ou aucune. Un lanceur : un sort de sa classe que son niveau permet et qu'il n'a pas. Les autres : une carte de leur classe, de un à dix niveaux plus haut (`AVANCE_MAX` : avec quatre, plusieurs classes n'avaient presque rien). Jamais une carte combinée ni une carte déjà dans le paquet.
- Une carte gagnée (`Fiche.cartesPlus`) a une seule copie, et elle est **en main au début de chaque combat**, en plus de la pioche. Un sort gagné se lance une fois par combat **sans emplacement** (`Heros.offertes`). Sans cela, une carte de plus épaississait le paquet et faisait perdre jusqu'à 16 points de victoires. Devenue une carte normale du paquet à un niveau suivant, elle n'est pas en double. « Garder ces héros » retire les cartes gagnées.
- Étapes 3, 5 et 7 : un combat « modérée » ou une étape sans combat. Les trois genres (marchand, sanctuaire, événement) viennent une fois chacun, dans un ordre tiré avec la graine.
- L'étape sans combat a un prix : à l'étape suivante, les deux combats sont « élevée » (le boss ne change pas). Sinon, éviter trois combats donnait 98 % de campagnes gagnées dès le niveau 5.
- Marchand : quatre objets choisis comme le butin « élevée », à `REGLES.prix[rareté]` × niveau moyen ; achats tant que l'or suffit.
- Sanctuaire : un repos court de plus, ou un héros mort qui revient avec la moitié de ses PV max.
- Événement : un parmi quatre (`src/moteur/evenements.ts`), jamais deux fois. Deux choix, chacun avec une caractéristique et un DD de 10 ou 14 ; un héros vivant tente une carte du destin (1 à 20) + son modificateur. Réussite : or, objet à choisir ou carte ; échec : PV (jamais sous 1) ou or (jamais sous 0). Le jet vient de la graine et il est enregistré.
- Une campagne enregistrée avant ces ajouts s'ouvre avec 0 pièce d'or et des combats à toutes les étapes.

**Conception**
- `src/moteur/campagne.ts` (fonctions pures) : `Campagne` (`graine`, `etape`, `moment` parmi `ouverture`, `chemin`, `combat`, `butin`, `niveau`, `cartes`, `marchand`, `sanctuaire`, `evenement`, `defaite`, `fin`, `heros`, `morts`, `avant`, `chemins`, `choisi`, `butin`, `montees`, `repos`, `secondeChance`, `bilan`, `issue`), la constante `REGLES`, et `nouvelleCampagne`, `choisirChemin`, `reposCourt`, `reposLongCampagne`, `combatDe` (ce qu'il faut pour lancer le combat), `finirCombat(c, partie)`, `abandonnerCombat`, `rejouerEtape`, `renoncer`, `choisirObjet`, `prendreButin(c, objet, heros)`, `passer`, `monterNiveau`, `garderHeros`, `lireCampagne` (sauvegarde). Le hasard : `src/moteur/hasard.ts`, une source dérivée par étape (`semer`), jamais `Math.random`.
- Correction 1 : le ticket prévoyait cinq moments ; la défaite avec seconde chance en demande un sixième, `defaite`, où le joueur choisit entre la seconde chance et le bilan.
- Correction 2 : `finirCombat` n'est appelé qu'au clic sur « Continuer », pas à la dernière action : recharger la page à l'écran de fin d'un combat redonne cet écran, avec son « Continuer ».
- Correction 3 : la rareté est une table écrite dans `src/moteur/raretes.ts` (générée une fois à partir des articles anglais, puis relue par `tests/campagne.test.ts`, qui la compare à la ligne de rareté de chaque article quand il n'en donne qu'une) ; les parchemins prennent la rareté du niveau de leur sort. Les objets sans article magique (matériel, poisons) n'ont pas de rareté et ne sont jamais proposés.
- `src/moteur/fiches.ts` : `compterObjet`, `peutPrendre` et `recevoirObjet` font ce que la fiche fait quand on lui ajoute un objet (CA et caractéristiques comptées une fois) ; `src/ui/main.ts` (`changerObjet`) s'en sert aussi.
- `src/moteur/campagne-auto.ts` : `jouerCampagne` joue une campagne entière avec le joueur automatique (équilibrage et tests).
- `src/ui/campagne.ts` : `vueCampagne(r)` (chemin des étapes, groupe, et l'écran du moment) ; `src/ui/campagne-carte.ts` : `carteCampagne` pour l'accueil. `src/ui/main.ts` : commandes `campagne-*`, la campagne ouverte remplace l'accueil jusqu'à « Retour à l'accueil » ; en combat de campagne, `poursuivre` ne reporte rien sur les fiches de l'accueil, `vueFin` montre « Continuer la campagne », « Abandonner » demande une confirmation propre à la campagne.
- `src/ui/stockage.ts` : `Reglages.campagne`, lue par `lireCampagne` (fiches relues par `normaliser`). `src/ui/textes-campagne.ts` : les textes dans les deux langues.
- Équilibre : `npm run equilibrage campagne [parties] [niveaux] [classes]` joue des campagnes entières (repos dès qu'un héros passe sous la moitié de ses PV, chemin « modérée » seulement puis « élevée » seulement). Mesure faite avec 100 campagnes par ligne, groupe de départ guerrier, roublard, clerc, magicien : chemin « modérée », 62 % de campagnes gagnées au niveau 1, 65 % au niveau 3, 72 % au niveau 5, 90 % au niveau 10 ; chemin « élevée », 12 %, 7 %, 19 % et 54 %.
- Tests : `tests/campagne.test.ts`, un ou plusieurs par critère et par cas limite.

### Rencontres et scènes des histoires (ticket #184)

**Cadrage**
- Besoin : les combats en chemin étaient les mêmes dans toutes les campagnes (gobelins, bandits, morts-vivants partout) et l'histoire se taisait entre l'ouverture et la fin. Chaque histoire doit se reconnaître à ses monstres et raconter quelque chose à chaque lieu ; et une première nouvelle campagne, « La mare aux fées », est ajoutée.
- Critères : (1) un récit a ses rencontres, assez nombreuses pour que les deux chemins diffèrent et qu'une troupe ne revienne pas deux étapes de suite, sur tous ses niveaux, avec le budget de `composer` ; (2) les quatre histoires ont chacune leurs rencontres, un nom et une phrase par rencontre, la campagne libre et le combat libre ne changent pas ; (3) une scène de deux ou trois phrases à chaque lieu, au-dessus du choix, sans clic de plus, la dernière annonce le boss ; (4) « La mare aux fées » : ouverture, huit lieux, rencontres du marais et des fées, guenaude verte avec des renforts choisis à la main, deux fins ; (5) une phase propre pour la guenaude ; (6) équilibre mesuré avant et après ; (7) une campagne enregistrée avant s'ouvre et continue ; (8) quatre histoires et la campagne libre lisibles à 360 px et au clavier ; (9) français et anglais écrits chacun pour soi.
- Hypothèses : « une troupe » est une `Rencontre` (ses paliers suivent le niveau moyen du groupe, comme les rencontres générales) ; les boss des trois histoires existantes ne changent pas ; « la même dureté » se compare aux chiffres de « Le dernier col » mesurés après ce ticket, et on donne aussi ceux d'avant.
- Hors périmètre : choix de dialogue, embranchements, éditeur de campagnes, « Le tombeau du soleil » et « La forge du volcan » (tranche suivante).

**Conception**
- `Recit.rencontres` (`src/moteur/recits.ts`) : les troupes de l'histoire, définies dans `src/moteur/rencontres-recits.ts`. `cheminsDe` tire les deux chemins d'une étape parmi elles (au lieu des `RENCONTRES` générales) et écarte celles de l'étape d'avant ; la campagne libre garde les rencontres générales, avec le même tirage qu'avant. `nouvelleCampagne` passe aussi le récit au premier tirage.
- `Rencontre.famille` : quand les troupes d'une histoire ont une famille, les deux chemins viennent de deux familles différentes. « La mare aux fées » en a deux : `marais` et `fees`, trois troupes chacune. Les trois autres histoires n'en ont pas.
- `rencontreParId` (`recits.ts`) retrouve une rencontre générale, d'une histoire ou d'un boss d'histoire : elle sert à `combatDe` (terrain), au boss, à la relecture de la sauvegarde (`lireChemin`) et aux noms affichés (`rencontreTraduite`).
- Chaque troupe a un palier par tranche de niveaux de l'histoire (« Le dernier col » et « La mare aux fées » : 1 et 4 ; « La nuit longue » : 5 et 9 ; « Le gouffre sans fond » : 11, 14 et 17). Les noms et phrases français sont dans les données ; les noms et phrases anglais, écrits à part, dans `RENCONTRES_RECITS_EN` (`textes-recits.ts`), par `<id>-<niveau de départ>`.
- Quatre troupes pour « Le dernier col » (meute de loups, ours, gobelins du col, méphites de glace), quatre pour « La nuit longue » (serviteurs du manoir, morts, bêtes de la nuit, gardiens de pierre), cinq pour « Le gouffre sans fond » (spectres, gardes de pierre et de fer, profondeurs, trésor du dragon, diables), six pour « La mare aux fées » (crapauds, serpents, vase ; lutins, dryades, feux follets). Aucun gobelin, squelette ni bandit dans la mare.
- Scènes : `recit.<id>.scene.<n>` (n de 1 à 8), deux ou trois phrases de 260 caractères au plus. `ecranChemin` (`src/ui/campagne.ts`) les montre à l'arrivée à l'étape, au-dessus des repos et du choix (`.scene-lieu p.recit`, `data-scene`), sans bouton. Elles ne paraissent pas à l'écran d'ouverture ni en campagne libre. Style : `.scene-lieu .recit` (`style.css`), retour à la ligne normal, une colonne, lisible dès 360 px.
- « La mare aux fées » : niveaux `[1, 2, 4, 5]`, boss `green-hag` et rencontre `mare-guenaude` (`Recit.rencontreBoss`), renforts choisis à la main : crocodile géant, feu follet, crapaud géant. Textes : nom, accroche, ouverture, huit lieux, huit scènes, deux fins, en français et en anglais.
- **Phase de la guenaude verte** : « Chaudron de la mare » (id `chaudron`) sous 50 % des PV, deux grenouilles géantes rejoignent le combat. Elle est ajoutée au profil converti (`PHASES_AJOUTEES`, `monstres.ts`) : **elle s'applique partout où la guenaude combat**, donc aussi en Combat libre et dans une rencontre maison. La guenaude verte n'est dans aucune rencontre générale, et `BOSS_DE_RECIT_SEUL` l'écarte du choix du boss en campagne libre (sinon une guenaude seule aurait remplacé les boss de la campagne libre aux niveaux 3 à 8). Phrases du journal : `journal.phase.chaudron`.
- Sauvegarde : une campagne enregistrée avant ce ticket est relue sans changement (ses rencontres générales restent valides). Ses étapes suivantes se tirent parmi les troupes de son histoire.
- `npm run equilibrage <parties> <classes> <niveaux> <difficultés> <rencontres>` connaît maintenant les identifiants des troupes des histoires (`givre-meute`, `mare-lutins`, `mare-guenaude`…) quand on donne une liste.

**Équilibre** (`npm run equilibrage campagne 100 recits`, groupe de départ guerrier, roublard, clerc, magicien, campagnes gagnées, chemin « modérée » / « élevée »)

| Histoire (niveau de départ) | Avant | Après |
|---|---|---|
| Le dernier col (1) | 80 % / 64 % | 82 % / 71 % |
| La nuit longue (5) | 73 % / 69 % | 75 % / 66 % |
| Le gouffre sans fond (11) | 86 % / 74 % | 91 % / 81 % |
| La mare aux fées (1) | — | 78 % / 78 % |

- Les trois histoires existantes bougent de 7 points au plus. La mare est à 4 points (modérée) et 7 points (élevée) de « Le dernier col » après le ticket ; par rapport à ses chiffres d'avant, elle est à 2 et 14 points : sa voie « élevée » est donc plus facile que celle de « Le dernier col » d'avant, et la même qu'après.
- Réglages faits pour y arriver : les méphites et les serpents du niveau 1 étaient trop durs (38 à 60 % de victoires seuls) ; la voie « élevée » du gouffre était trop facile (88 à 90 % : le joueur automatique bat très bien les morts-vivants) et a reçu des gardes de pierre et de fer et un dragon ; pour le boss de la mare, des renforts avec un tertre errant le menaient à 32 % de victoires seul, avec une gelée ocre à 64 % (et la campagne à 69-71 %, trop dure à côté du « dernier col ») ; les renforts gardés (crocodile géant, feu follet, crapaud géant) donnent 83 %.
- Le boss de la mare, seul au niveau 5 (« extrême », groupe de départ) : 83 % de victoires, contre 46 % pour la rencontre « dragon » au même niveau  ; le boss de la mare est donc plus doux, et ses combats de chemin un peu plus durs, pour que la campagne entière soit aussi difficile que « Le dernier col ».

**Tests** : `tests/recits-rencontres.test.ts` (rencontres par histoire : nombre, identifiants, niveaux couverts, mêlée à l'avant, tirages sur 60 graines, familles de la mare, noms et phrases dans les deux langues ; scènes : longueur, anglais, boss annoncé, place au-dessus du choix, aucun bouton de plus ; mare : boss, renforts, phase du chaudron, campagne jouée ; sauvegarde d'avant le ticket ; écran de choix à quatre histoires) ; `tests/recits.test.ts`, `tests/phases*.test.ts`, `tests/invocations.test.ts` et `tests/langue-*.test.ts` mis à jour pour la quatrième histoire et la phase de la guenaude.

### « Le tombeau du soleil » et « La forge du volcan » (ticket #185)

**Cadrage**
- Besoin : deux campagnes de plus pour les groupes qui ont grandi, dans le même cadre que les autres : une ouverture, huit lieux avec leur scène, des combats de leur thème, un boss, deux fins.
- Critères : (1) `RECITS` compte six histoires, rangées par niveau ; les deux nouvelles : `tombeau` (niveaux 5, 7, 9, 11, boss `seigneur-momie`) et `forge` (11, 14, 17, 20, boss `balor`) ; (2) ouverture, huit lieux, huit scènes, accroche, deux fins, nom et phrase de chaque rencontre, en français et en anglais ; (3) assez de troupes pour que les deux chemins diffèrent et qu'une troupe ne revienne pas deux étapes de suite, sur tous les niveaux, par `composer` ; (4) thèmes : désert, momies, morts du sable, bêtes, gnolls, statues ; feu, diables, golems de fer, créatures de feu ; ni gobelin, ni loup, ni bandit ; (5) le seigneur momie et le balor gardent leurs phases, « Combat libre » ne change pas ; (6) équilibre mesuré avant et après, à dix points de « La nuit longue » et de « Le gouffre sans fond », les quatre autres à dix points de leurs chiffres ; (7) une campagne enregistrée avant s'ouvre et continue ; (8) six histoires et la campagne libre, lisibles à 360 px et au clavier, admission par plage ; (9) textes originaux, écrits dans chaque langue.
- Hypothèses : seuls les monstres déjà dans le jeu servent ; les niveaux de montée suivent `[départ, après l'étape 2, après 4, après 6]`.
- Hors périmètre : choix de dialogue, embranchements, éditeur de campagnes, autres histoires, nouveaux monstres, objets ou règles.
- Préparation reprise du ticket, avec trois corrections : (a) un groupe de niveau 5 peut choisir **quatre** histoires (la mare, le dernier col, la nuit longue et le tombeau, car les plages se touchent à 5) ; il en va de même au niveau 11 (la nuit longue, le gouffre, le tombeau, la forge) ; l'écran dit pourquoi les autres sont grisées ; (b) le boss de chaque histoire a une rencontre à lui (`rencontreBoss`, comme la mare) : `tombeau-seigneur` et `forge-balor`, et non la rencontre « crypte » ou « La brèche des démons » ; (c) le palier fort du tombeau commence à 7, pas à 9 (voir plus bas).

**Conception**
- `src/moteur/recits.ts` : `IdRecit` reçoit `'tombeau' | 'forge'`, `RECITS` les deux entrées, chacune avec `rencontres` et `rencontreBoss`. Aucun nouveau calcul : `cheminsDe` et `composer` servent tels quels. Les renforts du boss sont ceux de sa rencontre (pas de `boss.renforts`).
- `src/moteur/rencontres-recits.ts` : cinq troupes pour le tombeau (momies, morts du sable, bêtes du désert, gnolls, statues ; paliers 5 et 7) et cinq pour la forge (braises, diables, golems, chiens infernaux, géants et dragons ; paliers 11, 14 et 17), plus les rencontres des deux boss. Textes français dans les données, anglais dans `RENCONTRES_RECITS_EN`.
- `src/ui/textes-recits.ts` : clés `recit.tombeau.*` et `recit.forge.*`.
- L'écran de choix est une liste de cartes qui se replie à 360 px : six cartes tiennent sans changer `campagne-carte.ts`, `campagne.ts` ni le CSS.
- `scripts/equilibrage-campagne.ts` : l'en-tête cite les six identifiants.

**Équilibre** (`npm run equilibrage campagne 100 recits`, groupe de départ guerrier, roublard, clerc, magicien, campagnes gagnées, chemin « modérée » / « élevée »)

| Histoire (niveau de départ) | Avant | Après |
|---|---|---|
| La mare aux fées (1) | 78 % / 78 % | 78 % / 78 % |
| Le dernier col (1) | 82 % / 71 % | 82 % / 71 % |
| La nuit longue (5) | 75 % / 66 % | 75 % / 66 % |
| Le gouffre sans fond (11) | 91 % / 81 % | 91 % / 81 % |
| Le tombeau du soleil (5) | — | 81 % / 65 % |
| La forge du volcan (11) | — | 93 % / 77 % |

- Les quatre histoires existantes ne bougent pas. Le tombeau est à 6 et 1 point de « La nuit longue » ; la forge à 2 et 4 points de « Le gouffre sans fond ».
- Réglages faits pour y arriver : un premier jet du tombeau était trop facile (89 % / 84 % : gnolls, bêtes et morts du sable battus à 100 % dès le niveau 9) ; on a ajouté des âmes en peine, une lamie, une manticore et un sphinx aux troupes de niveau 7 et plus, et on a fait commencer le palier fort à 7 ; le boss du tombeau a des renforts de morts-vivants. Un premier jet de la forge était trop dur (60 % / 61 %) à cause du balor : seul au niveau 20, il gagnait 30 % des combats avec des renforts de vrock et d'éfrit ; avec des renforts faibles (diablotin, quasit, lémure, magmin), la campagne remonte.
- Le seigneur momie et le balor ont déjà leurs phases : rien n'est ajouté, et « Combat libre » ne change pas.

**Tests** : `tests/recits.test.ts` (six histoires, plages `[5, 11]` et `[11, 20]`, admission aux niveaux 5, 6, 11, 12, 20, groupe mélangé et groupe vide, campagne entière par `jouerCampagne`, huit niveaux, boss, textes dans les deux langues) ; `tests/recits-rencontres.test.ts` (troupes, couverture des niveaux, chemins sur 60 graines, noms et phrases, aucun gobelin, loup ni bandit, rencontres de boss, relecture d'une campagne enregistrée, écran de choix à six histoires et refus affiché au niveau 5 et 11, anglais).
- La part de monstres propres à une histoire (`la moitié au moins`) baisse pour deux histoires qui partagent des monstres avec leurs voisines : seuil de 0,3 pour « Le gouffre sans fond » et « La forge du volcan » (diables, golems, dragon), de 0,35 pour « Le tombeau du soleil » (spectres, ombres, statues de « La nuit longue »).

### Les troupes des histoires en « Combat libre » (ticket #188)

**Cadrage.** Le joueur veut lancer tout de suite un combat de n'importe quelle histoire, avec son groupe. Un menu « Histoire » (vrai `select` étiqueté) est placé au-dessus des rencontres prêtes : « Rencontres générales » (choix de départ), puis les six histoires dans l'ordre de `RECITS`, chacune avec sa plage (« niveaux 5 à 11 »). Aucune histoire n'est grisée : hors plage, la ligne « Difficulté réelle » dit ce que cela donne. Hypothèses : la première troupe est choisie en changeant de menu ; les troupes d'histoire n'ont pas de couvert (terrain `{}`) ; les boss ne sont pas proposés ; « Rencontre libre » reste avec les générales. Hors périmètre : boss en combat libre, menu enregistré à part, grisage, nouvelle troupe.

**Conception.** Aucun calcul nouveau : `composer`, `palierDe` et `difficulte` sont inchangés. `troupesDe` et `histoireDe` (`src/moteur/recits.ts`) donnent la liste affichée et l'histoire d'une troupe. `monstresChoisis`, `terrainChoisi`, l'infobulle `rencontre|…` / `difficulte|…` et la relecture de la sauvegarde passent par `rencontreParId` / `histoireDe` ; un identifiant inconnu ou de boss retombe sur `embuscade`. Le choix est gardé dans `Reglages.rencontre` (aucun champ nouveau). Le menu est géré dans `src/ui/main.ts` (écouteur `change` sur `select[data-histoire]`, focus gardé sur le menu).

**Tests** : `tests/rencontres-histoires.test.ts`.

## Mode meneur

Ticket #100. Une personne, le meneur, joue les monstres ; les autres jouent les héros, autour d'un seul écran.

**Cadrage.**
1. Case « Un meneur joue les monstres » dans « Combat libre » (près du bouton de départ), décochée au départ, retenue pour le prochain combat libre (`Reglages.meneur`). Décochée, rien ne change : même suite de combat pour la même graine.
2. `Partie.meneur` (`true` si le mode est choisi) et `Partie.attenteMeneur` (monstres qui n'ont pas encore choisi). Au début de chaque manche y est inscrit chaque monstre présent, capable d'agir, qui n'est pas un renfort arrivé cette manche-là et qui a au moins une attaque possible. Il n'a alors pas d'intention.
3. Tant que la liste n'est pas vide, toute action des héros est refusée : « Le meneur n'a pas encore choisi. »
4. Action `{ type: 'meneur', monstre, attaque, cible? }` : fixe l'intention et retire le monstre de la liste. Refusée, sans rien changer, si le monstre n'est pas dans la liste, si l'attaque n'est pas possible (usée, rechargée, sort sous silence, soin sans blessé) ou si la cible n'est pas atteignable (mêlée sur l'avant, distance sur tous, sanctuaire comme pour l'ordinateur).
5. Action `{ type: 'meneur', monstre, auto: true }` : le jeu choisit comme avant, avec le même hasard. Un soin n'a pas de cible ; un souffle de zone vise un héros, dont le rang est touché.
6. Liste vide : le combat continue comme avant (intentions visibles, « Cri de défi », report de cible, résolution à « Fin de manche »).
7. Le bandeau montre un monstre à la fois : nom, PV, une ligne par attaque (nom, dégâts, avantage ou désavantage connu), puis les cibles. « Laisser l'ordinateur choisir » et « Choisir pour tous ». Clavier, doigt, 360 px, titre pour le lecteur d'écran, focus sur le bouton suivant.
8. Sauvegarde : un combat enregistré en plein choix se rouvre à cette étape ; un combat d'avant, sans ces champs, se joue comme avant. `Reglages.depart.meneur` garde le choix : « Rejouer ce combat » relance en mode meneur.
9. Français et anglais complets. Le journal ne dit rien de plus : les figures montrent l'intention choisie.

**Hypothèses.** Le meneur choisit au début de la manche, avant les héros, et rien n'est caché. Les attaques d'opportunité, les coups légendaires et les déplacements dus aux pièges restent automatiques. Un monstre confus ou dominé est choisi par le meneur, puis ses effets jouent comme avant. Un monstre étourdi, paralysé ou qui ne peut pas agir n'est jamais inscrit. Un soutien garde un héros visable comme cible de forme, que la résolution ignore.

**Hors périmètre.** Intentions cachées, choix pendant ou après les héros, déplacement des monstres, édition des monstres, plusieurs meneurs, réseau.

**Conception.**
- `src/moteur/types.ts` : `Partie.meneur?: true`, `Partie.attenteMeneur?: string[]`, action `meneur`. La phase reste `'heros'`.
- `src/moteur/combat.ts` : `preparer` (recharge, efface l'intention) et `choisirPourLui` (tirage de l'ordinateur) remplacent `annoncer`, qui les enchaîne. `choixDuMeneur(p, m)` donne les attaques que `utile` accepte avec leurs cibles ; `modeContre` donne l'avantage connu. `debutManche` ne fait que `preparer` en mode meneur, puis remplit la liste une fois tous les monstres passés. `motifRefus` refuse les actions des héros tant que la liste n'est pas vide et vérifie l'action `meneur` ; `agir` l'applique et supprime la clé quand la liste est vide. Aucun message de journal ; quatre refus `refus.meneur.*`.
- `src/ui/combat.ts` : `vueMeneur` rend le bandeau ; le pupitre des héros est grisé (`inert`) tant qu'il est là. L'attaque choisie attend sa cible dans `VueCombat.meneur`, pas dans la partie. `src/ui/main.ts` : commandes `meneur`, `meneur-attaque`, `meneur-cible`, `meneur-auto`, `meneur-tous`, et `nouvellePartie(…, meneur)`. `src/ui/stockage.ts` : lecture prudente de `meneur`, `attenteMeneur` et `depart.meneur`.
- Seule nuance avec l'ordinateur : en mode meneur, toutes les recharges se tirent avant les choix, et non monstre par monstre. Pour des monstres sans attaque à recharge, « Choisir pour tous » donne exactement la même partie (testé, journal compris).
- Tests : `tests/meneur.test.ts`.

### Dans la campagne

Ticket #126. Préparation (cadrage et conception) reprise telle quelle : les points « À vérifier au départ » sont justes dans le code (`nouvellePartie(…, meneur)`, `lancerCombatCampagne`, `.meneur-choix`, bandeau lié à `attenteMeneur`).

**Cadrage.**
1. Avant le départ, l'écran « Campagne » (et la carte) a la case « Un meneur joue les monstres » (mêmes texte et aide que dans « Combat libre »), décochée au départ, gardée dans `Reglages.meneurCampagne`. Elle n'apparaît plus quand une campagne est en cours.
2. Le choix vaut pour toute la campagne : `Campagne.meneur?: true`, jamais modifié ensuite, même après la seconde chance.
3. Chaque combat démarre avec `nouvellePartie(…, meneur)` : mêmes règles, bandeau, refus et actions que « Combat libre ». Les boss à phases et les renforts marchent de même (un renfort n'a pas de choix la manche où il arrive).
4. Sans meneur, rien ne change (même graine, mêmes combats ; l'équilibrage est inchangé).
5. Reprise : un combat enregistré en plein choix se rouvre à cette étape, focus sur le bandeau. Une campagne d'avant, ou dont `meneur` n'est pas exactement `true`, s'ouvre sans meneur.
6. Une ligne « Un meneur joue les monstres » (avec un texte pour lecteur d'écran) près du titre de la campagne en cours. Le bilan ne change pas.
7. Français et anglais complets ; clavier, doigt, 360 px.

**Hypothèses.** Choix une seule fois, au départ ; réglage distinct de celui du combat libre ; le meneur voit tout ; pas de nouvelle règle d'équilibre ; le joueur automatique (`campagne-auto`) joue sans meneur.

**Hors périmètre.** Changer de mode en cours de campagne, intentions cachées, plusieurs meneurs, tutoriel, rencontres de campagne choisies une par une, réseau, nouvelles statistiques de bilan.

**Conception.** `Campagne.meneur?: true` ; `nouvelleCampagne(…, meneur = false)` ; `combatDe` renvoie aussi `meneur` ; `lireCampagne` ne garde que `true`. UI : case `data-a="meneur-campagne"` dans `carteCampagne`, ligne d'état dans `carteCampagne` et `vueCampagne`, commande `meneur-campagne` et départ avec `r.meneurCampagne` dans `main.ts`. Tests : `tests/meneur-campagne.test.ts`.

## Jouer au clavier
Ticket #104. Demande du propriétaire : jouer sans jamais toucher la souris, du premier écran à la fin d'une campagne. La souris et le doigt marchent comme avant.

**Cadrage.** Dix critères :
1. Tout est faisable sans souris : accueil, groupe, fiche et import, rencontre, combat, réactions, mode meneur, campagne entière, SRD, règles, journal.
2. Le focus n'est jamais perdu : après chaque changement d'écran ou action, il est sur un élément utile, visible, avec son contour, jamais caché par le pupitre. Un clic ne fait pas défiler la page plus qu'avant.
3. Raccourcis du combat, les mêmes en français et en anglais : `1`…`9`, `0` (carte n ; option n pendant une réaction ; attaque n puis cible n pour le meneur), `←` `→` (carte ou cible précédente ou suivante), `↑` `↓` (niveau du sort), `Entrée`, `Échap` (rendre la carte ; revenir au choix de l'attaque), `H` / `Maj+H` (héros), `E`, `M`, `F` (premier rang, puis l'autre), `L`, `O`, `T` (finir le tour), `N` (finir la manche), `Espace`, `V`, `J`, `R`, `S`, `I` (infobulle), `?` (la liste). Un raccourci passe par la même commande que le bouton : mêmes refus, mêmes confirmations. Prendre une carte met le focus sur la première cible, ou sur le bouton qui la joue.
4. AZERTY et QWERTY : les chiffres se lisent avec `event.code` (`Digit1`, `Numpad1`), sans `Maj` sur un clavier français ; les lettres et `?` avec `event.key`.
5. Aucun raccourci ne gêne : rien avec `Ctrl`, `Alt` ou `Cmd`, rien dans un champ de saisie ou une liste, un dialogue ouvert garde ses touches, une touche tenue ne joue pas deux fois (sauf les flèches).
6. Désactivables : case « Raccourcis à une touche », cochée au départ, dans la liste des raccourcis, sauvegardée (WCAG 2.1.4). Tab, Entrée, Échap et les flèches marchent toujours.
7. On les voit : petit numéro sur les cartes et les options, bouton « Raccourcis » (accueil, campagne, combat), section dans les règles en bref, `aria-keyshortcuts`. Numéros cachés sur un écran tactile seul (`@media (hover: none)`), sans changer la mise en page à 360 px.
8. Hors combat : `?`, `R` et `S` marchent ; les flèches passent d'un choix à l'autre dans les groupes (héros, rencontres, chemins, butin, cartes gagnées).
9. Toutes les infobulles se lisent au clavier, sans ajouter plus de quelques arrêts de `Tab`.
10. Mode meneur : un monstre qui attend son choix affiche « attend le meneur » (« awaiting the game master »), plus « n'attaquera pas ».

Hors périmètre : manette.

**Hypothèses.** Le numéro d'une carte compte la carte de base (l'attaque de base est la 1). `I` montre ou cache l'infobulle de l'élément qui a le focus, ou de son parent. `Espace` sur le bouton « Passer » agit par le bouton lui-même (pas de double action). `Maj+chiffre` n'est pas un raccourci.

**Préparation du ticket.** Le mode meneur est livré (ticket #100) ; `docs/evolutions.md` n'avait pas la section ; rien à corriger dans les fichiers cités.

**Conception.**
- `src/ui/clavier.ts` (nouveau) : `commandeClavier(touche, contexte)`, fonction pure qui rend la commande ou `null` ; `RACCOURCIS`, la table qui sert à la liste affichée (`vueRaccourcis`) et aux `aria-keyshortcuts` (`ariaRaccourci`) ; `reperes(n)` pour le numéro posé sur une carte ou une option.
- `src/ui/main.ts` : un seul écouteur `keydown`, qui bâtit le contexte, appelle la fonction pure, puis lance les commandes existantes (`executer`, la même que le clic). `poserFocus` est le seul endroit qui pose le focus ; au clavier (`dernierClavier`), il fait défiler l'élément dans la partie visible, avec `--pupitre` (hauteur du panneau du bas) et `scroll-margin-bottom` dans `style.css`. `focusDeDepart` donne le premier élément utile quand le focus a disparu.
- `src/ui/bulles.ts` : événement `bulle-basculer` (touche `I`). `src/ui/stockage.ts` : `raccourcis`, vrai sauf s'il vaut `false`.
- Infobulles : `tabindex="0"` sur le nom d'un rang et sur la pioche, un seul arrêt de `Tab` pour les quatre jetons (les flèches passent de l'un à l'autre), et sur le terrain de l'accueil. Les pastilles d'état sont dans le bouton de leur figure, dont l'infobulle les décrit.
- Tests : `tests/clavier.test.ts` (chaque ligne du tableau, AZERTY, champ, dialogue, `Ctrl`, répétition, raccourcis coupés, réaction, meneur, animation, sauvegarde sans le réglage, table et liste affichée).

**Changer les touches.** Demande du propriétaire. Les quinze actions à une touche peuvent en changer ; chiffres, flèches, `Tab`, `Entrée` et `Échap` sont fixes.
- Dans la liste des raccourcis, la touche d'une action est un bouton : on le choisit, puis on appuie sur la nouvelle touche. `Échap`, `Tab` ou un clic ailleurs annulent.
- Une touche déjà prise s'échange : l'autre action reçoit l'ancienne touche, et un message le dit. Aucune action n'est jamais sans touche.
- Refusés : chiffres, touches nommées (`F1`…), `Ctrl`, `Alt`, `Cmd`. `Espace` ne sert qu'à « Passer », car elle appuie sur les boutons. Le héros suivant veut une lettre, car `Maj` donne le précédent. Un échange qui casserait ces règles est refusé.
- « Touches d'origine » remet tout. Le choix est sauvegardé (`Reglages.touches`, seulement ce qui change) ; une sauvegarde abîmée revient aux touches d'origine.
- La liste, les règles en bref, `aria-keyshortcuts` et le tutoriel montrent la touche en vigueur (`toucheAffichee`). `changerTouche` et `lireTouches` sont pures ; `reglerTouches` pose les touches pour toute la page.

## Tutoriel
Ticket #106. Demande du propriétaire : quelqu'un qui n'a jamais ouvert le jeu, et qui ne connaît pas les règles compatibles 5E, doit comprendre comment jouer en faisant un petit combat guidé, en cinq minutes environ.

**Cadrage.** Neuf critères :
1. Accès : l'entrée « Tutoriel » du menu d'accueil (voir « Menu d'accueil »), mise en avant et placée en premier tant que le joueur n'a ni joué ni refusé ; ensuite elle reste dans la liste, sans être mise en avant, et dans les règles en bref (ouvertes hors combat). Il n'y a plus de bandeau « Apprendre à jouer / Non merci » (ticket #113). Une sauvegarde qui contient déjà un combat, un départ de combat, une campagne ou des fiches modifiées (ajoutées, retirées ou changées) compte comme « a déjà joué ».
2. Combat guidé sur le vrai moteur : deux héros d'exemple de niveau 3 (guerrier et magicien), deux gobelins, graine et terrain fixes, donc toujours le même déroulé. Les fiches, le groupe, la campagne, les réactions automatiques et le combat enregistré du joueur ne changent jamais.
3. Dix leçons, une idée chacune, deux phrases courtes au plus : le plateau ; ce que les monstres annoncent ; prendre une carte, choisir une cible, jouer ; le destin (touché, effleuré, critique) ; action, action bonus, déplacement et réaction ; changer de héros, lancer un sort et dépenser un emplacement ; avancer ou reculer ; finir la manche, puis réagir à un coup ; sacrifier une carte pour l'effort ; finir le combat seul, avec un indice à la demande.
4. À la fin, un écran court : cartes combinées (vers les règles), campagne, création ou import d'un personnage, mode meneur, chacun avec un bouton qui y mène, puis « Lancer mon premier combat ».
5. Le joueur garde la main : la bulle dit quoi faire, et l'élément est entouré. Une action hors leçon est refusée gentiment, avec un rappel dans la bulle, sans bloquer : infobulles, journal, règles et SRD restent ouverts. « Passer cette étape » joue l'action à sa place ; « Quitter le tutoriel » est toujours là.
6. Perdre est impossible en suivant les leçons, par le choix des monstres et de la graine, pas par une règle cachée.
7. Clavier et doigt : tout se fait sans souris, avec le focus sur l'élément utile (sur « Suivant » pour une leçon à lire). La consigne nomme la touche quand la dernière action vient du clavier. La bulle est lue par un lecteur d'écran (`role="status"`) et ne cache jamais l'élément montré, à 360 comme à 1280 px.
8. Reprise : page rechargée pendant le tutoriel, il reprend à la même leçon. Une sauvegarde abîmée ou d'une ancienne version ferme le tutoriel sans rien perdre d'autre.
9. Textes en français et en anglais, en langage simple. Aucun mot de règle n'est utilisé avant d'être expliqué.

Hors périmètre : sons et animations, tutoriel de la campagne, vidéo.

**Préparation du ticket, corrigée.** L'« Épée longue » n'est pas une carte de la main : c'est l'attaque de base du guerrier (`BASE`, uid `base`). La leçon 3 la fait prendre, et son nom vient du jeu. Les leçons 1, 2, 4 et 5 n'ont pas d'action à jouer : elles avancent avec « Suivant » (et « Passer cette étape » est alors le même bouton). À la leçon 7, c'est le magicien qui avance : reculer provoque un coup gratuit d'un monstre, et le guerrier, seul à l'avant, laisserait l'arrière à découvert. La leçon 9 se joue avec le guerrier, à l'avant, car une attaque à distance faite depuis l'avant a un désavantage. La leçon 10 s'achève sur la victoire ; si le combat finit plus tôt, le joueur passe directement à l'écran de fin, et une défaite propose de recommencer.

**Conception.**
- `src/moteur/tutoriel.ts` (sans interface) : `partieTutoriel()` (fiches `fichesTutoriel()`, `MONSTRES_TUTORIEL`, `GRAINE_TUTORIEL`, terrain vide) et `LECONS`. Chaque leçon a `montre(état)` (l'étape du texte et le `data-cle` à entourer), `admet(commande, état)` (au niveau de la commande : `data-a`, `data-id`, `data-uid`), `reussie(action, avant, après)` et `passer(état)` (l'action de « Passer cette étape »). `admise`, `montre` et `actionPourPasser` ajoutent ce qui vaut pour toutes les leçons : un coup en attente ne laisse que réagir ou laisser, et « Passer » le laisse passer. `choisir` de `ia.ts` joue la dernière leçon et donne l'indice.
- Graine : trouvée en essayant les 400 premières. Retenue : l'attaque de la leçon 3 touche, le sort de la leçon 6 abat le premier gobelin, un coup arrive pendant la fin de manche (il faut une réaction à offrir), les deux héros gardent plus de 10 PV, et il reste un gobelin à finir à la dernière leçon. `tests/tutoriel.test.ts` le vérifie, avec les deux cibles possibles à chaque leçon.
- `src/ui/stockage.ts` : `Reglages.tutoriel = { propose, etape, partie }`, à part de `partie` et `depart`. `etape` : la leçon en cours, `LECONS.length` pour l'écran de fin, `null` s'il n'y a pas de tutoriel ouvert. Un combat de tutoriel enregistré passe par la même remise à niveau que le combat du joueur (`reparer`). Une étape hors bornes, un combat sans héros du tutoriel ou sans monstres ferme le tutoriel et laisse tout le reste.
- `src/ui/tutoriel.ts` : `consigne` (texte, élément, touche), la bulle, la proposition, le bouton discret, l'écran de fin. Les textes sont dans `src/ui/textes-tutoriel.ts` (clés `tutoriel.<leçon>[.<étape>]`).
- `src/ui/main.ts` : la bulle est un élément fixe en haut de la page, hors de `#jeu`, donc lu par le lecteur d'écran sans être refait à chaque affichage ; sa hauteur est dans `--tuto`, que la page et `scroll-margin-top` respectent. `executer` passe par `permisDansTutoriel`, qui refuse (avec un rappel) toute commande hors leçon ; `poursuivre` enregistre le combat dans `tutoriel.partie` (jamais dans `partie`, jamais de report sur les fiches) et passe à la leçon suivante quand `reussie` le dit. Pas de réactions automatiques dans le tutoriel.
- Tests : `tests/tutoriel.test.ts` (le parcours leçon par leçon, « Passer cette étape » partout, les deux cibles possibles, une action hors leçon refusée, un coup en attente, les textes dans les deux langues et leur longueur, la touche nommée, la proposition, l'écran de fin, la reprise, la sauvegarde abîmée ou ancienne, le joueur existant).

## Images du joueur
Ticket #109. Demande du propriétaire : mettre ses propres images à la place des icônes, le portrait d'un héros ou le dessin d'un monstre.

**Cadrage.** Douze critères :
1. Héros : « Choisir une image », « Changer » et « Enlever l'image » dans la fiche (création, import et modification). L'image suit le héros : copie de campagne, héros gardés à la fin, combat rejoué.
2. Monstres : une image par type de monstre (identifiant du profil), depuis la liste de la rencontre libre et depuis l'examen du monstre (bouton « Image », qui ouvre un dialogue). Elle vaut partout.
3. Affichage : cartes de l'accueil, liste et aperçu des monstres, figures du combat, campagne (groupe, chemins, boss), bandeau du meneur et examen. Même place et même taille que l'icône, coins et contours actuels ; la CA et les états restent lisibles dessus. Sans image, rien ne change (les copies de référence de l'accueil et du combat n'ont pas bougé).
4. Fichiers : PNG, JPEG, WebP, GIF (première image). Le type est vérifié sur les premiers octets puis par le décodage du navigateur, jamais sur le nom. SVG, HEIC non lisible, fichier abîmé ou de plus de 20 Mo : message clair, l'ancienne image reste.
5. Cadrage : aperçu carré avec un zoom (de 1 à 4) et un déplacement, au doigt, à la souris et au clavier (flèches, `+`, `-`). Par défaut, le centre haut de l'image.
6. Réduction : l'image gardée est redessinée en 256 × 256 (WebP, sinon JPEG), 40 Ko au plus, la qualité baissant jusqu'à y tenir. Redessiner enlève les données cachées. L'original n'est jamais gardé.
7. Rangement à part : IndexedDB (base `lames-et-destin-images`, magasin `images`), jamais la sauvegarde `localStorage`. Les fiches et les parties ne contiennent aucune image. Sans IndexedDB ou sans place : l'image sert jusqu'à la fermeture de la page et le jeu le dit.
8. Rien ne sort de l'appareil : aucun envoi ; le texte à côté du bouton le dit.
9. Ménage : supprimer un héros enlève son image, sauf si une campagne ou un combat en cours s'en sert.
10. Accessibilité : `alt=""` à côté d'un nom ; tout au clavier et au doigt, à 360 px ; le focus revient sur le bouton après le choix du fichier, l'annulation ou la validation ; pas de raccourci à une touche en plus (les flèches, `+` et `-` ne marchent que dans l'aperçu, qui garde ses touches).
11. Textes en français et en anglais.
12. Page dans un cadre isolé : seules des adresses `data:image/` ou `blob:` servent d'image, aucun réseau, tout accès au stockage dans un `try`.

Hors périmètre : images fournies avec le jeu, image lue dans le PDF importé, partage entre appareils, image pour une carte ou un objet, image propre à un seul monstre d'un combat, éditeur de monstres (ticket #102).

**Préparation du ticket, reprise avec trois précisions.** (1) Le tutoriel garde les icônes de ses héros d'exemple : leurs identifiants (`guerrier`, `magicien`) sont ceux des fiches de départ, donc `visage` reçoit `sans` quand `VueCombat.tutoriel` est vrai. Ses monstres, eux, portent l'image du joueur. (2) Une figure à 0 PV garde la tête de mort : l'état prime sur l'image. (3) Le bandeau du meneur et l'examen n'avaient pas d'icône : ils ne montrent une image que s'il y en a une.

**Conception.**
- `src/ui/images.ts` : base IndexedDB lue une fois au départ (`charger`) dans une table en mémoire, pour que les vues restent synchrones ; `poser` (rend `false` si l'image ne sert que jusqu'à la fermeture), `enlever`, `copier`, `menage`, `suivre` (les vues se refont quand les images sont lues). Fonctions pures : `cadre`, `deplacer`, `zoomer`, `bornerCadrage` (le cadre à partir de la taille, du zoom et de la position, toujours dans l'image), `adresseSure`, `typeReel` et `erreurFichier` (contrôle du fichier), `reduire` (la meilleure qualité qui tient en 40 Ko, WebP puis JPEG), `heroisUtilises` et `copiesDeHeros`. Clé : `heros:<id de la fiche>` ou `monstre:<profil>`.
- `src/ui/html.ts` : `visage(genre, id, icone, sans?)` rend l'`<img class="visage" alt="">` ou l'icône ; `imageDe` ne rend que l'image. Employés partout où une icône de héros ou de monstre s'affiche.
- `src/ui/zone-image.ts` : le bloc d'image (aperçu, boutons, texte « rien n'est envoyé », zone `role="status"`), le bouton « Image » et le dialogue d'un monstre, le cadrage. `src/ui/cadrage.ts` : décodage (`createImageBitmap`), aperçu et commandes, rendu au `canvas`, parcours complet `traiter` et `retirer`. Textes : `src/ui/textes-images.ts`.
- `src/ui/main.ts` : un seul `<input type="file">` caché, les actions `image-ouvrir`, `image-choisir`, `image-enlever`, et un ménage programmé après chaque affichage (images de héros qui ne servent plus : fiches, campagne et son état d'avant, combat en cours, combat rejoué, fiche ouverte). « Garder ces héros » copie l'image sur la nouvelle fiche.
- L'image est posée (ou enlevée) dès la validation, sans attendre « Enregistrer » de la fiche, même si le joueur annule ensuite la fiche ; une fiche nouvelle abandonnée perd son image au prochain ménage. Échap, dans le cadrage, n'annule que le cadrage ; un seul choix de fichier à la fois par bloc.

**Tests.** `tests/images.test.ts` : calcul du cadre et de ses bornes ; adresses refusées ; type du fichier (SVG, HEIC, PDF, trop gros) ; réduction à 40 Ko et repli JPEG ; `visage` avec et sans image, pour le tutoriel, avec des identifiants à échapper ; stockage absent ou refusé ; sauvegarde du jeu sans octet d'image ; ménage ; héros gardés après une campagne ; textes dans les deux langues. Les copies de référence `langue-cartes-noms` et `langue-combattants` ont changé seulement pour la fiche (nouveau bloc) et l'examen (bouton « Image »).

**Essais dans un navigateur** (Chromium, 360 et 1280 px, français et anglais) : JPEG de téléphone tourné, PNG transparent, GIF animé, WebP, SVG, HEIC, fichier abîmé, fichier de plus de 20 Mo ; cadrage à la souris et au clavier ; rechargement ; campagne entière et héros gardés ; suppression d'un héros ; navigateur sans IndexedDB. Corrigés : `Échap` sur l'aperçu fermait toute la fiche ; le focus se perdait en fermant une fenêtre quand la page avait été refaite dessous (`montrer` retient maintenant le bouton qui l'a ouverte) ; le portrait était coupé au ras des yeux sur les cartes de l'accueil (il est maintenant entier, sur la couleur de la classe). Pas essayés : le doigt sur un vrai téléphone, un stockage plein, un lecteur d'écran.

## Menu d'accueil

Ticket #113 (demande du propriétaire). Avant, tout tenait sur un seul écran : héros, campagne, rencontres, terrain, meneur, règles. Le jeu s'ouvre maintenant sur un menu, et chaque activité a son écran. Dans les autres sections de ce document, « l'accueil » désigne ce menu et ses écrans : ce que faisait l'ancien accueil se retrouve dans l'un d'eux. La préparation du ticket (cadrage et conception) est reprise avec **une correction** : elle plaçait la case « meneur » aussi dans « Campagne », mais le mode meneur ne s'applique pas à la campagne (« Mode meneur », hypothèses et hors périmètre) et ajouter cette règle serait une règle nouvelle, hors périmètre ; la case est donc seulement dans « Combat libre ». Le reste est repris tel quel (images du joueur livrées par #109, tutoriel indépendant de l'ancien accueil, vérifiés dans le code).

**Cadrage.**
1. Le menu est le premier écran : le titre du jeu, puis une seule liste d'entrées, une ligne d'explication sous chacune. **Continuer** (seulement pendant une campagne ; dit l'histoire et l'étape, « Le dernier col, étape 3 sur 8 » ; c'est l'entrée mise en avant), **Campagne**, **Combat libre**, **Tutoriel** (mis en avant, et placé en premier, pour un nouveau joueur, à la place de l'ancien bandeau), **Mes héros** (importer, créer, modifier, image, repos), **Règles** (règles en bref et SRD), **Options** (langue, raccourcis).
2. Un écran par entrée, avec un titre et un bouton « Menu » toujours au même endroit : en haut à gauche, sur la même ligne que le choix de la langue, avant le titre. Rien de ce que faisait l'ancien accueil ne disparaît.
3. Le choix du groupe est dans « Combat libre » et dans « Campagne » (sauf pendant une campagne), sans passer par « Mes héros ». C'est le même groupe (`Reglages.groupe`) et la même fonction d'affichage partout. Sans héros prêt, l'écran le dit et un bouton mène à « Mes héros ». L'import, la création, le repos et la fiche d'un héros restent dans « Mes héros ».
4. Le mode meneur : la case et son explication sont dans « Combat libre », près du bouton de départ (voir la correction plus haut).
5. Un combat, une campagne ou un tutoriel interrompus reprennent au rechargement comme avant. Sans partie en cours, le jeu s'ouvre sur le menu, et le focus est sur sa première entrée.
6. Retours : fin d'un combat libre → « Combat libre » ; quitter la campagne (« Menu », abandon, fin) → menu ; fin ou sortie du tutoriel → menu.
7. Le bouton retour du navigateur est hors périmètre : le jeu ne l'utilise pas et il ne casse rien.
8. Clavier : à l'ouverture d'un écran, le focus va sur le premier élément utile ; haut et bas passent d'une entrée à l'autre dans le menu ; `Échap` ramène au menu depuis un écran (une fenêtre ouverte se ferme d'abord) ; de retour au menu, le focus est sur l'entrée d'où l'on vient. Les raccourcis existants marchent encore et la liste `?` dit ce qui vaut ici.
9. À 360 px, le menu tient sans défilement horizontal ; à 360 × 740, le titre et les premières entrées se voient d'emblée. Cibles d'au moins 44 px.
10. Même habillage (couleurs, polices, cartes), pas d'animation ; `prefers-reduced-motion` est déjà respecté partout.
11. La langue se change depuis le menu en un geste (« Français / English » au-dessus de la liste) et dans « Options ».
12. L'attribution du SRD est lisible en bas du menu et de chaque écran.
13. Textes en français et en anglais (`src/ui/textes-menu.ts`).

Hors périmètre : musique, sons, sauvegardes multiples, comptes, éditeur de monstres (le ticket #102 ajoutera son entrée), nouvelles règles.

**Conception.**
- `src/ui/menu.ts` : `entrees(r)` (fonction pure : la liste, ses textes dans la langue et l'entrée mise en avant), `vueMenu(r)`, `vueEcran(ecran, r)`, `cleDepart(ecran, r)` (le `data-cle` du premier élément utile), `entreeDe` et `cleEntree` (le focus de retour), `RETOURS` (où l'on arrive à la fin d'une partie).
- `src/ui/accueil.ts` est découpé : `vueCombatLibre`, `vueHeros`, `vueLectures`, `vueOptions`, et les morceaux partagés `coque` (le haut d'un écran : « Menu », langue, titre), `barreMenu`, `pied` (l'attribution) et `blocGroupe(r, gerer)` (le groupe : le même partout). `src/ui/campagne-carte.ts` : `vueCampagnes(r)`, l'écran « Campagne », autour de `carteCampagne`. L'écran de la campagne en cours (`campagne.ts`) a le même bandeau « Menu » / langue.
- `src/ui/main.ts` : un seul état d'écran hors combat, `ecranHors` (`menu`, `campagnes`, `libre`, `heros`, `lectures`, `options`), en mémoire seulement : rien de nouveau n'est enregistré, donc une ancienne sauvegarde s'ouvre sans perte. `Reglages.ecranCampagne` dit toujours si la campagne en cours est affichée. Un seul passage, `allerA(ecran)`, affiche, remonte en haut et place le focus. Commandes : `menu` (le bouton « Menu » et `Échap`), `aller` (une entrée du menu ou le lien « Gérer mes héros »).
- `src/ui/clavier.ts` : `Contexte.ecran` vaut `menu`, `ecran` (un autre écran hors combat), `campagne` ou `combat` ; la commande `menu` répond à `Échap` hors combat, sauf dans le menu. Aucune touche n'est écrite en dur dans les écrans : les boutons passent par `ariaRaccourci` et `toucheAffichee`. Les flèches du menu passent par le groupe `.entrees`.
- Le tutoriel ne dépend plus de l'accueil : son entrée est dans le menu, et l'écran de fin envoie vers « Campagne », « Mes héros » (créer, importer) ou « Combat libre » (meneur).
- Tests : `tests/menu.test.ts` (entrées selon l'état, actions retrouvées dans chaque écran, groupe partagé, retours, focus de départ et de retour, textes dans les deux langues, ancienne sauvegarde) ; `tests/tous-ecrans.ts` rend le menu et tous les écrans ensemble pour les anciens tests de l'accueil.
- **Essais dans un navigateur** (Chromium, 360 et 1280 px, français et anglais, au clavier et à la souris) : chaque écran et son retour, `Échap`, flèches, focus, rechargement en combat libre, en campagne et en tutoriel, fin et abandon, groupe vide. Corrigés : le bouton « Menu » et le choix de langue étaient écrasés, car la classe `.barre` était déjà celle des points de vie (elle s'appelle maintenant `.barre-menu`) ; l'écran « Règles » touchait le bord ; l'aide du groupe passait sous les cartes ; « Options » s'ouvrait toujours sur « Français ». Sur téléphone, les héros à choisir tiennent à deux par ligne (`.compact`). Pas essayé : un lecteur d'écran.

## Créateur de héros
« Créer un personnage » (écran « Mes héros ») ouvre un écran en cinq étapes : Classe, Origine, Forces, Équipement, Paquet. Il remplace le long formulaire à recopier, qui reste là pour modifier une fiche, vérifier une feuille importée ou tout saisir soi-même (« Saisir la fiche à la main », qui part de ce qui est déjà réglé).

**Ce que le joueur voit.** Tout est prérempli : « Terminer tel quel » donne un héros jouable à tout moment, et les étapes s'ouvrent dans n'importe quel ordre. La fiche (nom, niveau, PV, CA, attaque) et le paquet restent visibles ; les cartes qu'un choix fait entrer passent devant, entourées d'or, et une phrase dit ce qui entre et ce qui sort. Quitter l'écran garde le héros en cours jusqu'à ce qu'il soit ajouté ou la page rechargée. Image, arme magique et cartes maison se règlent ensuite sur la fiche.

**Règles.**
- Les PV, la CA, les modificateurs et la caractéristique d'attaque sont calculés, jamais saisis. La tenue de la classe suit la Dextérité (et la Constitution du barbare, la Sagesse du moine), sauf pour les classes en armure lourde.
- Valeurs : la répartition standard du SRD (15, 14, 13, 12, 10, 8), placée au mieux pour la classe ; le joueur échange deux valeurs. Les améliorations des niveaux sont celles du personnage type.
- Historique : +2 et +1 parmi ses trois caractéristiques. « Sur mesure » (caractéristiques et don d'origine libres) est une règle maison, l'écran le dit.
- Style de jeu : trois par classe, l'équilibré (les conseils du jeu) et deux autres, qui règlent arme, armure, sorts et parfois la caractéristique principale. Le nombre de sorts ne change pas.
- Une arme à deux mains fait poser le bouclier. Les limites du paquet, des sorts et des objets sont celles de la fiche.

**Conception.** `src/moteur/createur.ts` : `Choix`, `STYLES`, `repartitionDe`, et `ficheDe(choix)`, seul passage des choix à la fiche du jeu (par `normaliser`). `src/ui/createur.ts` : `agirCreateur(etat, q, id)`, fonction pure appelée par le bouton `data-a="cr"`, et `vueCreateur`. `scores`, `bonus` et `sorts` à `null` suivent les conseils ; ils ne se figent que si le joueur y touche. Textes : `textes-createur.ts`. L'écran `createur` n'a pas d'entrée au menu.

**Clavier.** Chaque groupe de choix est un seul arrêt de Tab, puis les flèches vont d'un choix à l'autre. Changer d'étape met le focus sur sa question.

**Tests** : `tests/createur.test.ts`.

**Supprimer un héros.** Sur « Mes héros », « Supprimer » est à côté de « Modifier la fiche », et reste aussi dans la fiche. Une boîte demande confirmation, le focus sur « Garder ». Le dernier héros n'a pas ce bouton : le jeu en garde toujours un. Un combat ou une campagne en cours n'est pas touché : il joue sur ses copies. Ensuite, le focus va sur le héros suivant. Test : `tests/menu.test.ts`.

## Monstres maison

Ticket #102. Le joueur invente ses monstres, les garde dans son navigateur et les met dans ses combats libres comme les autres.

### Cadrage
- **Critères d'acceptation.**
  1. « Créer un monstre » dans « Rencontre libre » et dans l'écran « Mes monstres » (menu, après « Mes héros ») ; un monstre maison a « Modifier » dans la liste et la mention « maison » ; il se cherche, se filtre et se compte comme les autres.
  2. Champs : nom (1 à 40 caractères, unique parmi les monstres maison sans tenir compte de la casse ni des accents), type (14), icône (14 icônes déjà dans le jeu), CA 1 à 30, PV 1 à 1000, rang, puissance (FP de 0 à 30 avec son XP du SRD), description facultative (200 caractères), un bonus de sauvegarde de 0 à +10 pour les six (facultatif).
  3. De 1 à 3 attaques : nom (1 à 30), genre `melee`, `distance` ou `souffle`, coups 1 à 4, bonus de touche −5 à +20 (mêlée et distance), dégâts moyens 0 à 200, type de dégâts (13), poids 1. Souffle : sauvegarde (caractéristique, DD 1 à 30), « vise un seul héros », `toutOuRien`. Ni `soutien`, ni état infligé, ni recharge, ni usage limité.
  4. Résistances, vulnérabilités, immunités : cases à cocher ; un type n'est que dans une liste.
  5. Un formulaire invalide n'enregistre rien et dit quel champ est faux (`aria-invalid`, message lié par `aria-describedby`). Clavier, doigt, 360 px.
  6. Un monstre maison est un `ProfilMonstre` complet (`maison: true`, `maison-<n>`, `srd` égal au nom, XP selon le FP) et joue comme un monstre du SRD.
  7. `Reglages.monstresMaison` (30 au plus) est relu avec prudence, avant `libre`, `partie` et `depart`.
  8. Supprimer demande confirmation ; un monstre du combat en cours ne peut être ni modifié ni supprimé ; un combat enregistré ou un départ qui nomment un monstre inconnu sont écartés sans erreur.
  9. Jamais dans la campagne, les rencontres prêtes ni le lecteur de SRD.
  10. Français et anglais complets ; le nom, les noms d'attaque et la description saisis restent tels quels dans les deux langues, sans `lang="fr"`. Les références `tests/langue-*.reference.json` ne changent pas.
  11. Sans monstre maison, rien ne change.
- **Hypothèses.** Dégâts moyens par coup (le jeu ne lance pas de dés de dégâts). Pas d'export ni d'import (la copie d'un monstre : voir « Copie » ci-dessous). Modifier un monstre change aussi « Rejouer ce combat » ; le supprimer efface ce départ. Le FP sert au calcul de difficulté, sans règle d'équilibre.
- **Hors périmètre.** Éditeur de cartes, partage, traductions saisies, états infligés, phases, boss, campagne.

### Conception
- `src/moteur/monstres-maison.ts` (moteur pur) : `DefMonstre` (ce que le joueur saisit), `BORNES`, `FP_XP`, `validerMonstre(def, autres)` (toutes les erreurs d'un coup, dans l'ordre des champs : `{ champ, cle }`), `lireMonstresMaison` (écarte, ramène aux bornes, retire les doublons d'identifiant et de nom, 30 au plus), `profilDe` (un souffle a sa `sauvegarde`, pas de `proche` ; `element` absent pour les dégâts `arme`), `enregistrerMonstresMaison(defs)` (retire les profils `maison` de `PROFILS` et de `MONSTRES`, puis ajoute les nouveaux : une seule source), `utiliseParPartie`.
- `src/ui/stockage.ts` : `monstresMaison` est lu et enregistré avant `libre`, `partie` et `depart` ; ces deux derniers sont écartés si un profil n'existe plus.
- `src/ui/monstres-maison.ts` : l'écran « Mes monstres » (`vueMonstres`), le formulaire (`vueEditeurMonstre`) et sa lecture (`defDeSaisie`, sans accès au DOM). `src/ui/main.ts` : commandes `monstre-creer`, `monstre-modifier`, `monstre-supprimer`, `monstre-effacer`, `monstre-attaque-plus`, `monstre-attaque-moins` ; le formulaire est une boîte de dialogue comme la fiche (Échap ferme sans enregistrer). Supprimer enlève aussi l'image du monstre (`monstre:<id>`).
- `src/ui/accueil.ts` : la liste triée par force est calculée à chaque affichage (`parForce()`), car les monstres maison changent en cours de partie.
- `src/ui/noms.ts` : `nomMonstre`, `nomAttaque`, `nomTraduit` et `descriptionDe` rendent le texte du joueur tel quel ; sans description écrite, la phrase de repli est recomposée en anglais comme celle d'un monstre converti. `src/ui/srd.ts` écarte les monstres maison ; l'infobulle ajoute « (maison) » ou « (custom) ».
- Textes : `src/ui/textes-maison.ts` (clés `maison.*` et `menu.monstres*`). Classes CSS nouvelles : `mention-maison`, `liste-maison`, `boutons-maison`, `editeur-monstre`, `attaque-maison`, `cases-degats`, `listes-degats`, `icones-maison`, `choix-icone`, `erreur-champ`.

### Tests
`tests/monstres-maison.test.ts` (moteur : profils, XP, bornes, nom pris, attaques, souffle, listes de dégâts, relecture, enregistrement, combats entiers et rejouables, mêlée contre tireur à l'arrière) et `tests/monstres-maison-ui.test.ts` (sauvegarde, accueil, recherche et filtres, menu, éditeur en français et en anglais, erreurs, noms, infobulle, combat, lecteur de SRD, rencontres prêtes). `tests/menu.test.ts` compte la nouvelle entrée.
- **Essais dans un navigateur** (Chromium, 360 et 1280 px, français et anglais) : créer, corriger un formulaire faux, modifier, donner une image, recharger, jouer un combat, supprimer ; saisie avec `<`, `&` et guillemets montrée telle quelle partout. Corrigés : le message d'erreur et l'aide étaient clairs sur fond clair, donc illisibles ; les cases vides des fenêtres étaient noires (`color-scheme: light` sur `dialog`) ; la mention « maison » s'étirait sur toute la ligne.

## Cartes maison

Ticket #117. Le joueur invente ses cartes, les garde dans son navigateur et les met dans le paquet d'un héros ; elles se jouent comme celles du SRD. Préparation (cadrage et conception) reprise du ticket #102, vérifiée contre le code : `Fiche`, `paquetDe`, `normaliser`, `cartesPlus` et `CARTES` (objet exporté, jamais copié à l'import) étaient comme décrits ; seul le nom du modèle (`monstres-maison.ts`, `Reglages.monstresMaison`, boîte de dialogue) a servi de patron tel quel. Corrections : les 13 types de dégâts et le nettoyage du nom (`sansAccents`) sont repris de `monstres-maison.ts` ; la liste « Cartes maison » de la fiche n'existe pas tant qu'aucune carte n'est créée (critère « sans carte maison, rien ne change », jusqu'à l'octet près de la fiche).

### Cadrage
- **Critères d'acceptation.**
  1. Entrée « Mes cartes » dans le menu, après « Mes monstres » : liste, créer, modifier, supprimer (avec confirmation), phrase claire quand il n'y en a pas. Même boîte de dialogue et mêmes gestes que « Mes monstres ».
  2. Champs communs : nom (1 à 40 caractères, unique parmi les cartes maison, sans tenir compte de la casse ni des accents), icône (15 icônes déjà utilisées par des cartes), description facultative (200 caractères), « une seule fois par combat », moment : action ou action bonus.
  3. Trois modèles. **Attaque** : mêlée ou distance, 1 à 3 coups, dégâts moyens par coup 1 à 40, type (13), « ajoute le modificateur ». **Soin** : un allié ou soi, PV rendus 1 à 40. **Sauvegarde** : un ennemi, caractéristique, dégâts moyens 1 à 60, type, « moitié si réussie » ; le DD est celui du héros.
  4. Ni niveau requis, ni emplacement de sort, ni état infligé, ni zone, ni concentration, ni réaction.
  5. Fiche d'un héros : liste « Cartes maison » à cocher, 4 au plus. Une copie de chaque carte cochée entre dans le paquet, après les cartes de classe, de sorts, d'espèce, de dons, d'objets et de campagne.
  6. Un formulaire invalide n'enregistre rien et dit quel champ est faux (`aria-invalid`, message lié par `aria-describedby`). Clavier, doigt, 360 px.
  7. Une carte maison est une `Carte` complète du moteur : aperçu, effort, journal, info-bulle, rejouer, mode meneur.
  8. `Reglages.cartesMaison` (30 au plus) est relu avec prudence (entrée abîmée écartée, valeur hors bornes ramenée aux bornes, doublons retirés), avant les fiches et les combats.
  9. Supprimer une carte la retire de toutes les fiches ; une carte du combat en cours ne peut être ni modifiée ni supprimée ; un combat enregistré ou un départ qui citent une carte inconnue sont écartés sans erreur.
  10. Jamais en campagne (choix de cartes, marchand, butin ; les héros d'une campagne ne les emportent pas) ni dans le lecteur de SRD.
  11. Français et anglais complets ; nom et description saisis restent tels quels, sans `lang="fr"`. Les références `tests/langue-*.reference.json` ne changent pas.
  12. Sans carte maison, rien ne change : mêmes écrans, mêmes paquets, mêmes combats pour la même graine.
- **Hypothèses.** Dégâts et soins moyens (pas de dés). Cartes gardées dans ce navigateur, sans export. N'importe quel héros peut en avoir. Le niveau du héros ne les fait pas grandir. Modifier une carte change aussi « Rejouer ce combat ». Un soin sur un héros au maximum est refusé (« Personne n'est blessé »), comme pour les cartes de soin du SRD. Supprimer une carte efface le départ de « Rejouer ce combat » s'il la cite.
- **Hors périmètre.** Retirer ou remplacer des cartes de classe, états, zones, réactions, concentration, sorts avec emplacements, cartes combinées, partage, traductions saisies, éditeur dans la campagne.

### Conception
- `src/moteur/cartes-maison.ts` (moteur pur) : `DefCarte` (modèle `attaque | soin | sauvegarde`, champs à plat ; ceux d'un autre modèle sont ignorés), `BORNES`, `ICONES_CARTES`, `CARTES_MAISON_PAR_HEROS` (4), `validerCarte(def, autres)` (toutes les erreurs dans l'ordre des champs, mêmes `{ champ, cle }` que les monstres), `carteDe(def)` (id `maison-carte-<n>`, `maison: true`, `emplacement: 0`, `niveau: 1`, `copies: 1`, `unique` selon la case ; texte du joueur, sinon `decrire(carte)`), `lireCartesMaison`, `enregistrerCartesMaison(defs)` (retire les cartes `maison` de `CARTES`, puis ajoute les nouvelles : une seule source), `utiliseParPartie`, `partieConnue` et `fichesConnues` (écartent un combat ou un départ qui citent une carte `maison-carte-…` disparue).
- `src/moteur/types.ts` : `Carte.maison`, `Fiche.cartesMaison`. `src/moteur/cartes.ts` : `paquetDe` ajoute les cartes maison en dernier (une copie, sans doublon, id inconnu ignoré). `src/moteur/fiches.ts` : `normaliser` relit `cartesMaison` (4 au plus, ids de cartes maison) et refuse une carte maison dans `cartesPlus`. `src/moteur/campagne.ts` : `nouvelleCampagne` retire `cartesMaison` des copies ; `cartesCandidates` ne parcourt que `liste` : rien à changer.
- `src/ui/stockage.ts` : `cartesMaison` lu et enregistré avant `lireFiches` ; `partie` et `depart` écartés si une carte manque.
- `src/ui/cartes-maison.ts` : `vueCartes` (écran « Mes cartes »), `vueEditeurCarte` (le choix du modèle recharge le formulaire, comme le genre d'attaque des monstres), `defDeSaisie`, `vueCartesFiche` (liste à cocher de la fiche, vide s'il n'y a aucune carte). `src/ui/main.ts` : commandes `carte-creer`, `carte-modifier`, `carte-supprimer`, `carte-effacer`, soumission de `#form-carte`, limite de 4 cases cochées. `src/ui/menu.ts` : écran et entrée `cartes`.
- `src/ui/noms.ts` et `src/ui/textes-cartes.ts` : pour une carte `maison`, le nom et la description du joueur sont rendus tels quels (jamais `marquerFr`) ; sans description, la phrase du moteur est recomposée en anglais. Les cartes maison n'ont pas de `srd` : le lecteur de SRD ne les voit pas.
- Textes : `src/ui/textes-carte-maison.ts` (clés `carteMaison.*`, `menu.cartes*`) ; les gestes communs reprennent `maison.*`. Classes CSS : celles de « Mes monstres » ; une seule nouvelle, sans règle (`cartes-maison-fiche`).

### Tests
`tests/cartes-maison.test.ts` : `carteDe` des trois modèles, bornes, nom pris (casse, accents), valeurs vides, `lireCartesMaison`, `paquetDe` avec et sans carte maison (identique sans), limite de 4, combats entiers (attaque qui touche ou rate, immunité, mêlée depuis l'arrière, soin plafonné, sauvegarde moitié ou rien, carte unique), même graine sans carte, sauvegarde aller-retour, `partie` et `depart` écartés, refus en cours de combat, campagne, lecteur de SRD, écran, fiche, éditeur en français et en anglais, `aria-invalid`, clés des deux langues. `tests/menu.test.ts` compte la nouvelle entrée.
- **Essais dans un navigateur** (Chromium, 360 et 1280 px, français et anglais) : créer les trois modèles, corriger un formulaire faux, modifier, cocher quatre cartes sur une fiche, jouer un soin et une attaque, recharger en combat, partir en campagne sans elles, supprimer ; saisie avec `<` et `&` montrée telle quelle partout. Le menu, devenu long, tient de nouveau sans défiler sur un écran de 1280 × 800 : titre et explication sont sur une ligne.

## Copie dans les éditeurs

Ticket #131. Le joueur part d'un monstre (du SRD ou à lui) ou d'une carte maison, le copie, et change deux ou trois choses. Cadrage et conception préparés pendant le ticket #129, vérifiés contre le code : `nouvelIdentifiant`, `sansAccents`, `BORNES.total`, `ouvrirMonstre`, `vueEditeurMonstre` et l'éditeur de carte avaient la forme décrite, `carte-creer` ouvre bien le formulaire en mode « nouveau », aucun bouton « Copier » n'existait, et `des + plus` est bien arrondi à l'inférieur par `degatsSelon`. Corrections : les fonctions pures prennent le suffixe de langue en paramètre (`copierMonstre(def, autres, suffixe)`, `copierCarte(def, autres, suffixe)`) ; `defDepuisProfil(profil, autres, textes)` reçoit le nom, la description et les noms d'attaque affichés, et renvoie `laisse` sous forme de clés ordonnées (`Laisse`) ; le nom d'une copie est coupé avant le suffixe et le numéro.

### Cadrage
1. « Mes monstres » : « Copier » sur chaque monstre maison. « Combat libre » : « Copier » sur chaque monstre, du SRD comme maison. « Mes cartes » : « Copier » sur chaque carte. Chaque bouton a un `aria-label` qui cite le nom.
2. Copier ouvre le formulaire de « Créer », en mode « nouveau » ; rien n'est enregistré avant « Enregistrer » (`Échap` et « Annuler » ne laissent rien).
3. Nom proposé « <nom> (copie) » / « <nom> (copy) » (nom affiché pour le SRD), coupé à 40 caractères, puis « 2 », « 3 »… tant qu'il est pris (sans accents ni majuscules).
4. Monstre ou carte maison : tous les champs, nouvel identifiant, aucune image.
5. Monstre du SRD : type, rang, puissance, CA, PV (bornés à 1 à 1000), résistances, vulnérabilités, immunités ; sauvegardes = moyenne arrondie des six modificateurs entre 0 et 10 ; icône gardée si elle est dans les 14, sinon la première ; description dans la langue choisie.
6. Attaques du SRD : mêlée, distance et souffle avec sauvegarde, 3 au plus dans l'ordre ; coups, bonus (−5 à +20), dégâts `floor(des + plus)` (0 à 200), type de l'élément ou `arme`, et pour un souffle sauvegarde, « un seul héros » et « tout ou rien ».
7. Ce qui est laissé de côté est dit par une phrase `role="status"` au-dessus du formulaire (états infligés, recharge, usages limités, phases, légendaire, invocations, traits et protections, attaques en trop, soutien ou souffle sans sauvegarde). Sans perte, pas de phrase.
8. Un monstre du SRD sans attaque copiable est refusé avec une raison lisible ; rien ne s'ouvre.
9. 30 monstres (ou 30 cartes) maison : copier est refusé avec le message de « Créer ».
10. Un monstre du combat en cours peut être copié. La copie passe `validerMonstre` / `validerCarte` comme toute saisie.
11. Un monstre copié se joue comme un monstre maison ; jamais en campagne ni dans les rencontres prêtes.
12. Français et anglais complets ; `tests/langue-*.reference.json` inchangés. Clavier, doigt, 360 px.
- **Hypothèses.** La copie est un point de départ, pas un clone fidèle du SRD. Un monstre du SRD n'a pas d'image à copier. Copier une carte du SRD est hors périmètre (niveaux, emplacements et états ne tiennent pas dans l'éditeur). Les protections propres à un monstre (régénération, parade, épines, immunités aux états…) sont dites sous « traits et protections particulières ».
- **Hors périmètre.** Copier une carte du SRD ou un héros, copier en série, états infligés, phases, boss, recharge et usages limités dans l'éditeur, copier l'image, lien avec l'export de fichier.

### Conception
- `src/moteur/monstres-maison.ts` (pur) : `nomCopie(nom, suffixe, pris)`, `copierMonstre`, `defDepuisProfil` (`null` s'il ne reste aucune attaque), `ORDRE_LAISSE`. `src/moteur/cartes-maison.ts` : `copierCarte`.
- `src/ui/main.ts` : commandes `monstre-copier` (cherche l'id dans `r.monstresMaison`, sinon dans `PROFILS`) et `carte-copier`. Elles vérifient la limite, appellent les fonctions pures, puis ouvrent le formulaire en mode « nouveau ». `editeurMonstre.avis` garde la phrase des capacités laissées quand le formulaire se redessine (ajout d'attaque, changement de genre) ; `monstre-creer` et `monstre-modifier` la vident. Les textes du SRD passent par `nomMonstre`, `descriptionDe` et `nomAttaque`, donc la copie suit la langue.
- `src/ui/monstres-maison.ts`, `src/ui/accueil.ts`, `src/ui/cartes-maison.ts` : bouton `lien` ; `vueEditeurMonstre(def, erreurs, l, nouveau, avis)` écrit la phrase. Textes : `maison.copier*`, `maison.copie.*` (`textes-maison.ts`) et `carteMaison.copier.nom`, `carteMaison.copie.suffixe` (`textes-carte-maison.ts`). Pas de nouvelle dépendance, pas de CSS nouveau (les boutons `lien` passent à la ligne dans `.boutons-maison`, qui a `flex-wrap`), pas d'équilibrage à relancer.

### Tests
`tests/copie-maison.test.ts` : `nomCopie` (suffixe, 40 caractères, accents et majuscules, numérotation), `copierMonstre` et `copierCarte`, `defDepuisProfil` (ogre, goule, dragonnet à souffle, soutien seul refusé, soutien parmi d'autres, plus de 3 attaques, valeurs hors bornes, langue, icône inconnue), la copie de **tous** les monstres du SRD passe `validerMonstre` en français et en anglais, combat joué avec un monstre copié, boutons des trois écrans avec leur `aria-label` dans les deux langues, phrase `role="status"` des capacités laissées.

## Rencontres maison

Ticket #134. Le joueur compose une troupe dans « Combat libre », l'enregistre sous un nom, la retrouve dans une liste, la charge en un clic et la supprime. Cadrage et conception préparés pendant le ticket #131, vérifiés contre le code : `nouvelIdentifiant`, `sansAccents`, `lireMonstresMaison`, `MONSTRES_MAX` (8), la boîte de dialogue des monstres (`monstre-supprimer`, `monstre-effacer`) et `Reglages.libre` ont gardé leur forme ; « Copier » existe ; aucune notion de « rencontre enregistrée » n'existait, et `partage.ts` ne les cite pas. Préparation reprise telle quelle.

### Cadrage
1. En « Rencontre libre », sous « Créer un monstre » : la zone « Mes rencontres » (liste, ou phrase claire s'il n'y en a pas) et « Enregistrer cette rencontre ». Les rencontres prêtes n'ont pas cette zone.
2. Le bouton ouvre une boîte de dialogue avec un seul champ, le nom. `Échap` et « Annuler » ne laissent aucune trace ; le focus revient sur le bouton.
3. Nom de 1 à 40 caractères, unique sans tenir compte des accents ni des majuscules. Sinon rien n'est enregistré, le champ porte `aria-invalid` et un message lié par `aria-describedby`.
4. Bouton grisé (avec sa raison) quand la troupe est vide. Sinon : la troupe actuelle, 1 à 8 monstres, dans l'ordre, doublons compris.
5. 20 rencontres au plus. Au-delà, le bouton est grisé, la liste dit « Camp plein » et l'enregistrement est refusé.
6. Chaque ligne : le nom, le résumé (« 1 × Ogre, 2 × Gobelin », dans la langue choisie), « Charger » et « Supprimer » avec un `aria-label` qui cite le nom.
7. « Charger » remplace `r.libre` ; il ne lance rien et ne change ni le groupe, ni le mode meneur, ni la rencontre choisie, ni un combat en cours.
8. « Supprimer » demande confirmation ; la troupe affichée ne change pas.
9. Stockage : `Reglages.rencontresMaison`, relu avec prudence (entrée abîmée écartée, noms en double retirés, 20 au plus, 8 monstres, identifiant inconnu retiré, rencontre vidée écartée).
10. Un monstre maison supprimé sort des rencontres ; une rencontre vidée disparaît. Modifier un monstre maison (même identifiant) change aussi les rencontres qui le citent.
11. Le terrain n'était pas gardé à l'origine ; depuis le ticket #143 il l'est (voir « Le terrain des rencontres maison »).
12. Sans rencontre enregistrée, rien ne change ; une ancienne sauvegarde s'ouvre sans perte.
13. Français et anglais complets ; le nom saisi reste tel quel, sans `lang="fr"` ; `tests/langue-*.reference.json` inchangés. Clavier, doigt, 360 px.
- **Hypothèses.** Une rencontre est une liste d'identifiants, comme `Reglages.libre`. Pas de renommage, pas de remplacement : un nom pris est refusé. Les noms du SRD sont rendus à l'affichage, jamais enregistrés.
- **Hors périmètre.** Choisir le terrain, renommer, réordonner, copier une rencontre, les mettre en campagne, difficulté propre à chaque rencontre. (Le fichier d'export les contient depuis le ticket #137 : voir « Sauvegarde dans un fichier ».)

### Conception
- `src/moteur/rencontres-maison.ts` (pur) : `RencontreMaison`, `BORNES` (`nomMax` 40, `total` 20), `validerRencontre(nom, monstres, autres)` (première erreur ou rien), `nouvelIdentifiant` (`maison-rencontre-<n>`), `lireRencontresMaison(brut, connu)`, `resumer`.
- `src/ui/stockage.ts` : `Reglages.rencontresMaison`, lu après `enregistrerMonstresMaison` avec `Object.hasOwn(PROFILS, id)`.
- `src/ui/accueil.ts` : `rencontresVisibles(r)` (relit avec les monstres qui existent encore : c'est ainsi qu'un monstre supprimé sort des listes), `resumeTroupe`, `vueRencontresMaison`, `vueFormulaireRencontre`.
- `src/ui/main.ts` : commandes `rencontre-enregistrer`, `rencontre-charger`, `rencontre-supprimer`, `rencontre-effacer` et la soumission de `#form-rencontre`. La boîte garde la troupe figée à l'ouverture ; elle est remise à `null` dès l'enregistrement, donc un double clic n'enregistre qu'une fois. `monstre-effacer` purge aussi les rencontres.
- `src/ui/textes-rencontre-maison.ts` : clés `rencontreMaison.*`. `src/ui/style.css` : `liste-maison` réutilisée, une colonne (`liste-rencontres`), les noms longs passent à la ligne.
- Pas de nouvelle dépendance, pas d'équilibrage à relancer.

### Tests
`tests/rencontres-maison.test.ts` : `validerRencontre` (vide, 40 et 41 caractères, accents et casse, pris, troupe vide, 20 et 21 rencontres), `nouvelIdentifiant`, `lireRencontresMaison` (abîmé, doublons, plus de 20, plus de 8, inconnu, vidée, identifiants), `resumer`, aller-retour et ancienne sauvegarde, monstre maison supprimé, écran en français et en anglais (liste vide, ligne, `aria-label`, bouton grisé, « Camp plein », `<`, `&` et guillemets), boîte (un seul champ, erreur liée), clés des deux langues, combat joué avec une troupe chargée. Le clavier, le focus et `Échap` dépendent du navigateur : ils sont dans `main.ts` et n'ont pas de test automatique.

### Renommer et mettre à jour (ticket #145)

Cadrage et conception préparés pendant le ticket #143, vérifiés contre le code : `RencontreMaison.terrain`, `terrainDeRencontre`, `editeurRencontre`, `validerRencontre`, `rencontresVisibles` et `resumeTroupe` ont gardé leur forme ; aucun « Renommer » ni « Mettre à jour » n'existait. Écart : l'état de la boîte « Renommer » est une variable à part (`renommage`), car elle n'a pas de troupe à figer ; `editeurRencontre` reçoit seulement un `id` facultatif pour « Mettre à jour ».

**Cadrage.**
1. Chaque ligne a quatre boutons : « Charger », « Renommer », « Mettre à jour », « Supprimer », avec un `aria-label` qui cite le nom.
2. « Renommer » ouvre une boîte à un champ, rempli du nom actuel. Mêmes règles que l'enregistrement, mais la rencontre elle-même ne compte pas dans l'unicité. Une erreur laisse tout comme avant (`aria-invalid`, message lié). Un nom inchangé est accepté sans rien écrire.
3. Renommer garde l'identifiant, la place, la troupe et le terrain.
4. « Mettre à jour » est grisé, avec sa raison, quand la troupe de « Combat libre » est vide. Sinon, une boîte montre « Avant » (la rencontre) et « Après » (le réglage actuel) : troupe et terrain, avec les phrases de l'accueil.
5. Valider remplace la troupe et le terrain par ceux figés à l'ouverture : mode « Je choisis » → terrain gardé (`{}` compris), mode « Au hasard » → plus de terrain. Le nom, l'identifiant et la place ne changent pas.
6. « Garder », `Échap` et « Annuler » ne laissent aucune trace ; le focus revient sur le bouton d'où l'on venait.
7. « Combat libre », le groupe, le mode meneur et un combat en cours ne changent pas.
8. Double clic : une seule modification. Rencontre disparue entre-temps : rien n'est modifié, la boîte se ferme.
9. Enregistré dans le navigateur et dans le fichier de sauvegarde, sans changer la lecture existante.
- **Hypothèses.** Pas de copie ni de changement d'ordre. Pour changer une troupe : la charger, la modifier dans « Combat libre », puis la mettre à jour. Pas de confirmation pour renommer ; la mise à jour est toujours confirmée.
- **Hors périmètre.** Copier ou réordonner, éditeur de troupe dans la boîte, annuler après validation, terrain des rencontres prêtes, campagne.

**Conception.**
- `src/moteur/rencontres-maison.ts` : `renommerRencontre(liste, id, nom)` et `remplacerRencontre(liste, id, monstres, terrain)` rendent une nouvelle liste (même ordre, même id) ; id inconnu → liste inchangée ; la clé `terrain` n'est écrite que s'il est défini. Le nom est vérifié par `validerRencontre(nom, monstres, autres)` avec `autres` = la liste sans la rencontre (au plus 19 : jamais l'erreur « plein »).
- `src/ui/accueil.ts` : deux boutons par ligne, `vueFormulaireRenommer`, `vueConfirmerRemplacer`.
- `src/ui/main.ts` : commandes `rencontre-renommer`, `rencontre-remplacer`, `rencontre-remplacer-valider`, soumission de `#form-renommer`. Les états sont remis à `null` dès la validation. Le focus revient par `ouvreur` (le `data-cle` du bouton).
- `src/ui/textes-rencontre-maison.ts` : clés `rencontreMaison.renommer*` et `.remplacer*`. La rangée `.boutons-maison` passait déjà à la ligne : rien à changer dans `style.css`.

**Tests.** `tests/rencontres-maison.test.ts` : les deux fonctions pures, les noms (gardé, casse, pris, 40/41, vide), 20 rencontres, quatre boutons dans les deux langues, bouton grisé, les deux boîtes (échappement, langues), garde-fous du code, aller-retour par la sauvegarde. Le focus et `Échap` dépendent du navigateur.

### Copier, monter et descendre (ticket #147)

Cadrage et conception préparés pendant le ticket #145, vérifiés contre le code : `nomCopie`, `nouvelIdentifiant`, `validerRencontre`, `rencontresVisibles`, `maison.copie.suffixe` ont gardé leur forme ; le ticket #145 est fusionné (quatre boutons par ligne) ; aucun « Copier » ni « Monter » n'existait pour les rencontres. Préparation reprise telle quelle.

**Cadrage.**
1. Chaque ligne a trois boutons de plus (sept en tout) : « Copier », « Monter », « Descendre », avec un `aria-label` qui cite le nom.
2. « Copier » crée sans boîte une rencontre juste sous l'originale : nouvel identifiant, même troupe (ordre et doublons) et même terrain (`{}` compris, ou aucun). Nom : « <nom> (copie) », « (copie) 2 »… coupé à 40 caractères, sans tenir compte des accents ni des majuscules.
3. « Copier » est grisé à 20 rencontres (`aria-describedby="rencontre-etat"`, « Camp plein »).
4. Après la copie, le focus va sur « Charger » de la nouvelle ligne et `#rencontre-copiee` (`role="status"`) dit « Rencontre copiée : <nom> ». « Combat libre » ne change pas.
5. « Monter » et « Descendre » échangent avec la voisine ; grisés aux extrémités (`disabled`, `aria-disabled`, raison dans l'`aria-label`).
6. Après un déplacement, le focus reste sur le même bouton de la même rencontre ; s'il est grisé, il passe à l'autre bouton de déplacement.
7. L'ordre est celui de `Reglages.rencontresMaison` : il est gardé par le navigateur et le fichier de sauvegarde, sans changer le format.
8. Rien d'autre ne change (nom, identifiant, troupe, terrain, « Combat libre », groupe, mode meneur, combat en cours).
9. Français et anglais complets ; clavier, doigt, 360 px.
- **Hypothèses.** Des boutons, pas de glisser-déposer ; pas de tri automatique ; pas de confirmation (rien n'est détruit) ; le suffixe est `maison.copie.suffixe`, dans la langue au moment de la copie.
- **Hors périmètre.** Glisser-déposer, tri par nom, copie d'une langue à l'autre, campagne, terrain des rencontres prêtes.

**Conception.**
- `src/moteur/rencontres-maison.ts` : `copierRencontre(liste, id, suffixe)` et `deplacerRencontre(liste, id, sens)`, pures ; liste inchangée (même objet) pour un id inconnu, une liste pleine ou une extrémité.
- `src/ui/accueil.ts` : trois boutons par ligne, `<p id="rencontre-copiee" role="status">` rempli après la copie.
- `src/ui/main.ts` : commandes `rencontre-copier`, `rencontre-monter`, `rencontre-descendre` ; chacune relit `rencontresVisibles`, enregistre, réaffiche, puis place le focus par `data-cle`.
- `src/ui/textes-rencontre-maison.ts` : clés `rencontreMaison.copier*`, `.copiee`, `.monter*`, `.descendre*`, `.haut`, `.bas`. `src/ui/style.css` : cibles de 44 px, la rangée passe à la ligne.

**Tests.** `tests/rencontres-maison-ordre.test.ts` : les deux fonctions pures, l'ordre gardé (navigateur et fichier), la vue (sept boutons, deux langues, grisés, 19 et 20 rencontres, échappement), les clés. Le focus et le message `role="status"` dépendent du navigateur : essai à la main.

### Jouer une rencontre (ticket #150)

Cadrage et conception préparés pendant le ticket #147, vérifiés contre le code : le ticket #147 est fusionné (sept boutons), `demarrer`, `groupePret`, `rencontresVisibles`, `MONSTRES_MAX` ont gardé leur forme, aucun « Jouer » n'existait. Correction : la commande `lancer` n'a aucune garde pour un combat en cours (l'accueil n'est pas affiché pendant un combat) ; « Jouer » fait pareil. La décision « quelle troupe, quel terrain ? » est sortie dans une fonction pure.

**Cadrage.**
1. Chaque ligne a un bouton « Jouer » (`aria-label` « Jouer la rencontre <nom> »), juste après « Charger » : huit boutons.
2. Il lance un combat avec la troupe exacte (ordre, doublons, 8 monstres au plus) et le terrain gardé (`{}` compris). Sans terrain gardé : tiré au hasard.
3. Il utilise le groupe prêt et la case « Mode meneur » comme « Lancer le combat ».
4. « Combat libre » (troupe, terrain), la rencontre choisie et la liste ne changent pas.
5. Grisé (`disabled`, `aria-disabled`, `aria-describedby="rencontre-raison-jouer"`) quand le groupe prêt est vide.
6. Le focus suit `demarrer`. Le combat est un combat normal (sauvegarde, « Rejouer », journal).
- **Hypothèses.** Pas de confirmation ; le mode « Je choisis » ou « Au hasard » de « Combat libre » n'a aucun effet. Rencontre disparue : rien ne se passe.
- **Hors périmètre.** Campagne, rencontre aléatoire, choix du groupe dans la ligne, difficulté propre, terrain des rencontres prêtes.

**Conception.**
- `src/moteur/rencontres-maison.ts` : `departDeRencontre(liste, id)` rend `{ monstres, terrain? }` (troupe coupée à 8, terrain copié) ou `undefined`.
- `src/ui/accueil.ts` : bouton `rencontre-jouer` et phrase `#rencontre-raison-jouer` (nouvelle clé : la phrase du groupe vide de l'accueil parle d'autre chose).
- `src/ui/main.ts` : commande `rencontre-jouer` : sort si le groupe est vide, relit `rencontresVisibles`, puis `demarrer(monstres, terrain)`. Un double clic ne fait qu'un combat : l'accueil disparaît au premier.
- `src/ui/textes-rencontre-maison.ts` : `rencontreMaison.jouer`, `.jouer.nom`, `.jouer.vide`. `style.css` : la rangée passait déjà à la ligne, cibles de 44 px ; rien d'autre.

**Tests.** `tests/rencontres-maison.test.ts` : `departDeRencontre` (terrain, `{}`, id inconnu, 8 monstres), la vue (deux langues, grisé et sa raison, échappement), garde-fous du code. Le focus et les 360 px : essai à la main.

### Garder cette rencontre (ticket #152)

**Cadrage.** Sur l'écran de fin d'un combat libre (victoire ou défaite), le bouton « Garder cette rencontre » (entre « Retour » et « Rejouer ce combat ») enregistre ce qu'on vient de jouer : la troupe de départ (`r.depart.monstres`, ordre et doublons, 8 au plus) et son terrain, tiré au hasard compris, **sans le piège caché**. Pas de bouton en campagne ni au tutoriel. Même boîte que « Enregistrer cette rencontre » (même validation du nom, 20 rencontres au plus). Grisé avec sa raison (« Camp plein ») à 20 rencontres. Après l'enregistrement : message `role="status"` « Rencontre gardée : <nom> », le bouton disparaît (pas de double enregistrement), le focus va sur « Retour ». « Combat libre », le groupe, le mode meneur et « Rejouer » ne changent pas. Monstre maison supprimé : retiré de la troupe ; troupe vide ou pas de `r.depart` : pas de bouton.

**Hypothèses.** On garde ce qui a été joué, pas le contenu de « Combat libre ». Pas de confirmation (rien n'est détruit). Garder une rencontre prête est permis ; la troupe est gardée telle que jouée. La préparation du ticket était exacte : reprise telle quelle.

**Conception.**
- `src/moteur/rencontres-maison.ts` : `departEnRencontre(depart, connu)` rend `{ monstres, terrain? }` ou `null` ; le terrain est relu par `lireTerrainLibre` (piège retiré).
- `src/ui/combat.ts` : `VueCombat.garder` (`'oui'` | `'plein'`) et `gardee` (nom gardé) ; `vueFin` ajoute le bouton `rencontre-garder` et la zone `#fin-gardee`.
- `src/ui/main.ts` : `avecGarder` calcule `garder` à l'affichage ; la commande `rencontre-garder` ouvre la boîte (`editeurRencontre.fin`) ; `enregistrerRencontre` met à jour l'écran de fin en place, sans `afficher()`.
- `src/ui/textes-rencontre-maison.ts` : `rencontreMaison.garder.fin`, `rencontreMaison.gardee`.

**Tests.** `tests/rencontres-garder.test.ts`. La boîte, le focus, `Échap` et les 360 px : essai à la main.

### Jouer une rencontre au hasard (ticket #156)

Cadrage et conception préparés pendant le ticket #152, vérifiés contre le code : `demarrer`, `departDeRencontre`, `groupePret`, `rencontresVisibles` et la commande `rencontre-jouer` ont gardé leur forme ; `.entete` n'avait qu'un bouton ; aucun tirage au hasard n'existait. Préparation reprise telle quelle.

**Cadrage.**
1. Dans « Mes rencontres », s’il y a au moins une rencontre : bouton « Au hasard » (`data-a="rencontre-hasard"`) à côté de « Enregistrer cette rencontre ».
2. Il tire une rencontre de la liste affichée, chacune avec la même chance, et lance le combat comme « Jouer » (troupe exacte, terrain gardé `{}` compris, sinon terrain au hasard), avec le groupe prêt et « Mode meneur ».
3. Grisé, avec la raison de « Jouer » (`rencontre-raison-jouer`), quand le groupe prêt est vide.
4. Avec 2 rencontres ou plus, jamais la même que le dernier tirage « Au hasard » si elle existe encore. Ce souvenir reste en mémoire de l'écran, jamais enregistré.
5. « Combat libre », la liste et son ordre ne changent pas. Combat normal (sauvegarde, « Rejouer ce combat », journal).
6. Français et anglais ; clavier, doigt, 360 px (`.entete` passe à la ligne).
- **Hypothèses.** Tirage simple, sans tenir compte du niveau. `crypto.getRandomValues`, sans graine enregistrée. Le nom de la rencontre tirée n'est pas écrit à l'écran de combat : il ne s'y prête pas sans le changer. Pas de confirmation.
- **Hors périmètre.** Tirage pondéré ou selon le niveau, filtres, campagne, enchaîner plusieurs tirages.

**Conception.**
- `src/moteur/rencontres-maison.ts` : `tirerRencontre(liste, derniere, alea)` (pure) : retire `derniere` si la liste a 2 rencontres ou plus, indice `floor(alea × n)` borné ; liste vide : `undefined`.
- `src/ui/accueil.ts` : bouton dans `.entete` de `vueRencontresMaison`.
- `src/ui/main.ts` : variable d'écran `derniereAuHasard` et commande `rencontre-hasard` (relit `rencontresVisibles`, tire, mémorise, `departDeRencontre`, `demarrer`).
- `src/ui/textes-rencontre-maison.ts` : `rencontreMaison.hasard`, `rencontreMaison.hasard.aide`.

**Tests.** `tests/rencontres-maison.test.ts` : `tirerRencontre` (vide, une seule, alternance, bornes, répartition égale), la vue dans les deux langues (absent, présent, grisé), garde-fous de `main.ts`. Focus et 360 px : essai à la main.

### Un seul menu « Difficulté » dans « Mes rencontres » (tickets #166 et #170)

Le ticket #166 avait un menu pour le tirage, le #170 un second menu, identique, pour la liste. À l'écran, deux menus de difficulté l'un sous l'autre se confondaient : un seul est resté, et « Au hasard » tire parmi ce qui est affiché.

**Cadrage.**
1. Dans la rangée `.filtres-rencontres`, sous l'en-tête, avec « Trier par » et « Chercher » : menu « Difficulté » (`<select data-liste>` avec `<label>`), présent s'il y a au moins une rencontre et un héros prêt. Options : « toutes (n) », faible, modérée, élevée, extrême, chacune avec son nombre, calculé comme l'étiquette de chaque ligne. Défaut : « toutes ».
2. Avec un niveau, la liste ne montre que ce niveau, dans l'ordre enregistré, et une phrase `role="status"` dit « n rencontres affichées sur total. ».
3. « Au hasard » tire parmi les rencontres affichées (même chance), jamais deux fois de suite la même s'il y en a 2 ou plus ; avec une seule, elle peut revenir. On recalcule au clic avec le groupe d'alors.
4. Aucune rencontre du niveau : la phrase « Aucune de vos rencontres n'est de difficulté « … » pour ce groupe. » (`id="rencontre-raison-hasard"`) remplace la liste et explique pourquoi « Au hasard » est grisé ; le menu reste.
5. « Monter » et « Descendre » sont grisés (`disabled`, `aria-disabled`, `aria-describedby="rencontre-raison-ordre"`) tant qu'un niveau est choisi.
6. Après « Mettre à jour » qui fait sortir la ligne du filtre, ou une suppression, le focus va au menu ; « Copier » garde la copie visible ; « Enregistrer » remet « toutes » pour montrer la nouvelle rencontre.
7. Le choix reste en mémoire de l'écran, jamais enregistré : « toutes » au rechargement et quand la liste est vidée. Groupe vidé : toute la liste revient, le choix est gardé.
- **Hors périmètre.** Tri, tirage pondéré, enregistrement du choix, campagne. Le terrain ne compte pas dans la difficulté.

**Conception.** `rencontresDeDifficulte(liste, niveaux, voulue)` et `compterParDifficulte(liste, niveaux)` (pures, `src/moteur/rencontres-maison.ts`) ; `vueRencontresMaison(r, filtreListe)` ; `choixListe` (`src/ui/accueil.ts`, comme `filtre`) et l'écouteur `change` sur `select[data-liste]` ; `rencontre-hasard` filtre avant `tirerRencontre`. Clés `rencontreMaison.liste.*`, mise en forme commune `.filtres`.

**Tests.** `tests/rencontres-filtre.test.ts` et `tests/rencontres-maison.test.ts`. Focus et 360 px : essai à la main.

### Chercher dans « Mes rencontres » (ticket #173)

Cadrage et conception préparés pendant le ticket #170, vérifiés contre le code : `rencontresDeDifficulte`, le menu `data-liste`, `choixListe`, les clés `rencontreMaison.liste.*`, `sansAccents` et `rencontresVisibles` existent sous ces noms. Un seul écart : le code de focus de #170 était réparti dans les commandes ; il est regroupé dans `champFiltreActif` et `focusSiLigneSortie` (`main.ts`), qui servent au menu et au champ.

**Cadrage.**
1. Un champ « Chercher » (`input type="search"` avec `label`) dans la rangée `.filtres-rencontres`, sous l'en-tête, s'il y a au moins une rencontre.
2. Une rencontre correspond si chaque mot tapé est dans son nom ou dans le nom d'un de ses monstres, dans la langue choisie, sans tenir compte des majuscules ni des accents.
3. La recherche s'ajoute au niveau choisi ; l'ordre enregistré est gardé.
4. Phrase `role="status"` « n rencontres affichées sur total » dès qu'une recherche ou un niveau est actif.
5. Rien ne correspond : « Aucune de vos rencontres ne correspond à « texte ». » et un bouton « Effacer la recherche ».
6. Pendant la frappe, seule `#rencontres-resultats` est redessinée ; saisie coupée à 40 signes.
7. Le texte reste en mémoire de l'écran (`rechercheListe`), jamais enregistré ; vide quand la liste est vidée. « Au hasard » tire parmi les rencontres affichées et se grise si rien n'est affiché, y compris pendant la frappe.
8. « Monter » et « Descendre » sont grisés (raison « Affichez toutes les rencontres pour changer l'ordre. ») tant qu'une recherche ou un niveau est actif.
9. Si « Renommer », « Mettre à jour » ou « Supprimer » fait sortir la ligne, le focus va au champ (ou au menu si seul le niveau est en cause) ; « Copier » fait de même si la copie n'est pas visible. « Enregistrer » remet recherche et niveau à vide.
- **Hypothèses.** Recherche d'affichage seulement ; les nombres du menu « Difficulté » comptent toute la liste. **Hors périmètre.** Tri, recherche floue, surlignage, enregistrement de la recherche, campagne.

**Conception.** `rencontresCherchees(liste, texte, nomsMonstre)` et `motsCherches` (pures, `src/moteur/rencontres-maison.ts`) ; `rechercheListe`, `vueListeRencontres(r, niveau)` et `rencontresTirables` (`src/ui/accueil.ts`) ; écouteur `input` sur `input[data-rencontre-recherche]` et commande `rencontre-recherche-effacer` (`main.ts`) ; clés `rencontreMaison.recherche.*` ; règle `.recherche-rencontres`.

**Tests.** `tests/rencontres-recherche.test.ts`. Focus, frappe sans perte du curseur et 360 px : essai à la main.

### Trier « Mes rencontres » (ticket #176)

Cadrage et conception préparés pendant le ticket #173, vérifiés contre le code : `choixListe`, `rechercheListe`, `rencontresCherchees`, `vueListeRencontres`, la raison `rencontre-raison-ordre`, `sansAccents`, `difficulte`, `DIFFICULTES` et `poserFocus` existent avec ces noms ; préparation reprise telle quelle.

**Cadrage.**
1. Un menu « Trier par » (`select data-tri`, avec `label`), à côté de « Difficulté » et de « Chercher », s'il y a au moins deux rencontres.
2. Options : « Ordre enregistré » (par défaut), « Nom (A à Z) », et « Difficulté » (de faible à extrême) seulement si un héros est prêt.
3. L'ordre est : niveau, recherche, puis tri. Le tri ne change que l'affichage : `Reglages.rencontresMaison`, la sauvegarde et le fichier gardent l'ordre enregistré.
4. « Nom » ignore accents et majuscules, range les nombres dans l'ordre, selon la langue. « Difficulté » va de faible à extrême. À égalité, l'ordre enregistré décide (tri stable).
5. « Monter » et « Descendre » sont grisés tant que le tri n'est pas « Ordre enregistré » (même mécanisme que pour le niveau et la recherche) : la phrase « … attendent la liste entière, dans l'ordre enregistré. »
6. « Au hasard » ne dépend pas du tri : il tire parmi les rencontres filtrées, comme avant.
7. Les autres boutons agissent sur l'identifiant. « Copier » place la copie sous l'original dans l'ordre enregistré ; le focus va sur son « Charger ». « Enregistrer » ajoute en fin d'ordre enregistré et garde le tri.
8. Le choix reste en mémoire de l'écran (`triListe`), jamais enregistré ; il revient à « Ordre enregistré » au rechargement et quand la liste est vidée. Groupe vidé pendant « Difficulté » : l'ordre enregistré s'affiche, le choix est gardé.
9. Changer le menu redessine l'écran, le focus reste sur le menu (`data-cle="rencontre-tri"`). Phrase `role="status"` « Liste triée par nom. » ou « … par difficulté. » (rien en ordre enregistré).
- **Hypothèses.** Pas de tri par nombre de monstres ni par date ; croissant seulement ; les nombres du menu « Difficulté » comptent toute la liste. **Hors périmètre.** Tri définitif, décroissant, multiple, enregistré ; campagne.

**Conception.** `TriRencontres` et `rencontresTriees(liste, niveaux, tri, langue)` (pures, `src/moteur/rencontres-maison.ts`) : copie triée par `localeCompare(…, langue, { numeric: true })` sur le nom sans accents, ou par `DIFFICULTES.indexOf(difficulte(…))` ; `'enregistre'` rend le même objet. `triListe` et `triDuMenu` dans `src/ui/accueil.ts` ; `rencontresAffichees` rend `filtrees` (avant tri, utilisées par « Au hasard ») et `affichees` (triées) ; le tri effectif est « enregistré » si « difficulté » est choisi sans héros prêt. Écouteur `change` de `select[data-tri]` et remise à zéro à la liste vidée dans `src/ui/main.ts`. Clés `rencontreMaison.tri.*` (fr et en).

**Tests.** `tests/rencontres-tri.test.ts`. Focus, clavier et 360 px : essai à la main.

### Garder l'ordre trié (ticket #178)

Cadrage et conception préparés pendant le ticket #176, vérifiés contre le code : `triListe`, `TriRencontres`, `rencontresTriees`, le menu `data-tri`, la raison `rencontre-raison-ordre`, le tri effectif et le gabarit de la boîte « Supprimer » (`montrer`, `ouvreur`) existent avec ces noms ; préparation reprise telle quelle.

**Cadrage.**
1. Dans la phrase « Liste triée par … », redessinée pendant la frappe dans « Chercher », un bouton « Garder cet ordre » (`data-a="rencontre-ordonner"`), présent seulement quand le tri effectif n'est pas « Ordre enregistré ».
2. Grisé (`disabled`, `aria-disabled`, `aria-describedby="rencontre-raison-garder-ordre"`) avec sa raison quand un niveau ou une recherche est actif, ou quand l'affichage est déjà l'ordre enregistré.
3. Il ouvre une boîte de confirmation (« Garder l'ordre par nom ? » ou « … par difficulté ? », « Votre ordre actuel sera remplacé. Il ne pourra pas être retrouvé. », « Annuler », « Garder cet ordre »). `Échap` et « Annuler » ne laissent aucune trace ; le focus revient sur le bouton.
4. Valider remplace l'ordre de `Reglages.rencontresMaison` par l'ordre affiché ; identifiants, noms, troupes et terrains ne changent pas ; la sauvegarde et le fichier gardent le même format.
5. Ensuite le tri revient à « Ordre enregistré », « Monter » et « Descendre » sont actifs, le focus va sur le menu « Trier par », et la phrase `role="status"` « Ordre enregistré : liste rangée par nom. » (ou « … par difficulté. ») s'affiche.
6. À égalité, l'ordre enregistré d'avant décide. « Au hasard », « Combat libre », le groupe, la recherche, le niveau et un combat en cours ne changent pas.
7. Double clic : une seule modification. Français et anglais ; `tests/langue-*.reference.json` inchangés.
- **Hypothèses.** L'ordre est recalculé à la validation, avec le groupe et la langue d'alors ; pas de « Annuler » après validation ; le bouton ne marche que sur la liste entière. **Hors périmètre.** Tri décroissant ou multiple, enregistrer le choix du menu, ranger une partie de la liste, annuler après validation, campagne.

**Conception.** `garderOrdre(liste, affichees)` (pure, `src/moteur/rencontres-maison.ts`) : nouvelle liste dans l'ordre d'`affichees` (par identifiant), les rencontres absentes à la fin dans l'ordre enregistré, même objet si rien ne change. `ordreAffiche` et `vueConfirmerOrdre` dans `src/ui/accueil.ts` ; le bouton compare les identifiants affichés et enregistrés. Commandes `rencontre-ordonner` et `rencontre-ordonner-valider` dans `src/ui/main.ts` : la boîte est fermée avant d'écrire, l'ordre est relu avec le tri effectif, un garde-fou refuse niveau ou recherche actifs. Clés `rencontreMaison.ordonner.*` (fr et en).

**Tests.** `tests/rencontres-ordre-garde.test.ts`. Focus, `Échap`, clavier et 360 px : essai à la main (la rangée `.filtres-rencontres` passe déjà à la ligne).

### Difficulté des rencontres maison (ticket #161)

Cadrage et conception préparés pendant le ticket #156, vérifiés contre le code : `difficulte`, `groupePret`, `rencontresVisibles` et les clés `difficulte.*` ont gardé leur forme. Préparation reprise telle quelle.

**Cadrage.** Chaque ligne de « Mes rencontres » porte, sous la troupe et le terrain, « Difficulté pour ce groupe : <niveau> » (`class="difficulte-rencontre"`), calculée par `difficulte(niveaux du groupe prêt, monstres)`, chaque monstre compté, doublons compris. Sans héros prêt (ou héros à 0 PV seul), la ligne n'est pas écrite. L'écran se redessine après un changement de groupe. Rien n'est enregistré. Hors périmètre : tri, filtre, difficulté enregistrée, couleur, infobulle.

**Conception.** `phraseDifficulte(niveaux, monstres, l)` dans `src/ui/accueil.ts`, appelée par `vueRencontresMaison` ; clé `rencontreMaison.difficulte` dans `src/ui/textes-rencontre-maison.ts` ; pas de changement de `style.css` (`small` passe déjà à la ligne).

**Tests.** `tests/rencontres-maison.test.ts` : l'étiquette change avec le groupe (deux langues), absence de ligne, troupe de 8, nom avec `<` et `&`, clés.

## Sauvegarde dans un fichier

Ticket #129. Cadrage et conception préparés pendant le ticket #126, vérifiés contre le code : `lireCartesMaison`, `lireMonstresMaison`, `nouvelIdentifiant` (cartes et monstres), `enregistrer…Maison`, `normaliser`, `FICHES_MAX` (24), 30 cartes, 30 monstres et 4 cartes maison par héros n'ont pas changé ; `Reglages` a bien `meneurCampagne` et `vueOptions` n'avait pas bougé ; aucun `Blob` ni `download` n'existait.

### Cadrage
Le joueur veut garder ses héros, ses cartes maison et ses monstres maison dans un fichier, et les relire ailleurs ou les donner à un ami. (Depuis le ticket #137, le fichier contient aussi les rencontres maison : voir plus bas. Les critères 1 et 2 ci-dessous parlent des trois premières listes.)
1. « Options » a une section « Sauvegarde dans un fichier » : « Exporter mes héros et mes créations », « Importer un fichier », et une phrase qui dit ce que le fichier contient (héros, cartes, monstres) et ne contient pas (combat, campagne, réglages, images).
2. Exporter télécharge `lames-et-destin-AAAA-MM-JJ.json` (date locale) : `jeu: "lames-et-destin"`, `version: 1`, `fiches`, `cartesMaison`, `monstresMaison`. L'écran dit combien de héros, de cartes et de monstres sont partis.
3. Importer ajoute, sans rien supprimer ni remplacer. Chaque héros, carte et monstre reçoit un nouvel identifiant libre ; les cartes maison des héros importés suivent.
4. Les limites restent vraies (24 héros, 30 cartes, 30 monstres) : le reste est laissé de côté et compté.
5. Une carte ou un monstre dont le nom est déjà pris (sans accents ni majuscules) n'est pas repris ; l'écran le compte. Si la carte déjà là est identique, le héros importé la garde dans sa liste ; sinon, elle quitte sa liste.
6. Tout est relu avec `normaliser`, `lireCartesMaison` et `lireMonstresMaison` : une valeur abîmée est écartée.
7. Un fichier refusé ne change rien et dit pourquoi : pas du JSON, pas du jeu, version plus récente, plus de 2 Mo, rien à reprendre.
8. Après l'import, tout est enregistré et visible dans « Mes héros », « Mes cartes », « Mes monstres » et « Combat libre ».
9. Exporter puis importer dans une sauvegarde vide redonne les mêmes éléments, aux identifiants près.
10. Français et anglais complets ; les références `tests/langue-*.reference.json` ne changent pas.
11. Clavier, doigt, 360 px ; résultat annoncé (`role="status"`) ; le fichier se choisit avec le sélecteur du navigateur.

Hypothèses : « ajouter » est plus sûr que « remplacer » ; le fichier est un texte, jamais exécuté ; pas de confirmation avant l'import ; un héros importé n'a pas d'image ; au milieu d'une campagne, le héros exporté est la fiche de l'accueil. Hors périmètre : remplacer toute la sauvegarde, choisir fiche par fiche, images, réglages, touches, combat et campagne en cours, glisser-déposer, lien à partager, réseau.

Cas limites : sauvegarde de départ ; camp plein ; fichier sans carte ni monstre ; héros citant une carte absente du fichier ; deux cartes du fichier de même nom ; nom pris ; identifiants en double ; fichier édité à la main ; fichier vide ou qui n'est pas du texte ; même fichier importé deux fois ; import pendant un combat (rien n'y change) ; sélecteur annulé (rien ne se passe).

### Conception
- `src/moteur/partage.ts` (pur, sans navigateur) : `exporter`, `lirePartage` et `fusionner`. `lirePartage` passe chaque fiche de classe connue par `normaliser`, en mettant de côté ses cartes maison (le fichier n'est pas encore enregistré) ; `fusionner(actuel, partage, nouvelId, fichesMax)` traite les monstres, puis les cartes (table ancien identifiant → nouveau), enregistre les cartes fusionnées, puis relit les fiches avec `normaliser` (nouvel identifiant, cartes suivies, inconnues retirées). `FICHES_MAX` est passé en paramètre : le moteur ne dépend pas de l'interface. Une carte ou un monstre en double de nom dans le fichier est écarté à la lecture, comme dans la sauvegarde du navigateur.
- `src/ui/main.ts` : commandes `exporter-fichier` (`Blob`, lien `a[download]` temporaire, `URL.revokeObjectURL`) et `importer-fichier` (un `input type="file"` caché ; `file.text()`, `lirePartage`, `fusionner`, enregistrement, `sauver`). Le dernier résultat est une variable d'écran (`etatFichier`), jamais enregistrée ; la zone `role="status"` est remplie après l'affichage pour être annoncée.
- `src/ui/accueil.ts` : section de `vueOptions` et `phrasesFichier` ; `src/ui/textes-partage.ts` : les textes dans les deux langues. Pas de nouvelle dépendance ; aucune règle de combat ne change.

### Le terrain des rencontres maison (ticket #143)
Préparation vérifiée contre le code (`TerrainLibre`, `lireTerrainLibre`, `terrainChoisi`, `textTerrain`, `decrireTerrainTraduit`, `editeurRencontre`, `rencontre-charger`, `fusionner` : noms et formes conformes) : reprise telle quelle. Seul ajustement : le français et l'anglais passent par une fonction exportée `phraseTerrain(terrain, langue)`.

- Le terrain suit la troupe : « Enregistrer cette rencontre » garde le terrain en mode « Je choisis » (même vide, `{}`), et rien en mode « Au hasard » (tiré à chaque combat). Le piège caché n'est jamais gardé. La boîte dit « Terrain : … » ou « tiré au hasard à chaque combat », figé à l'ouverture comme la troupe ; chaque ligne qui a un terrain l'ajoute en une phrase.
- « Charger » règle aussi `terrainLibre` : avec terrain → « Je choisis » et ses valeurs ; sans terrain → « Au hasard » (valeurs déjà réglées gardées). Le groupe, le meneur, la rencontre prête, les filtres et un combat en cours ne changent pas.
- Stockage : `RencontreMaison.terrain?` relu par `lireTerrainLibre` (absent ou abîmé : pas de clé ; piège et `dangerMobile` sans zone retirés). Fichier : même clé `terrain`, `version` 1 ; `fusionner` la copie telle quelle.
- Code : `terrainDeRencontre` (`rencontres-maison.ts`), `phraseTerrain` (`accueil.ts`), clés `rencontreMaison.terrain` et `.terrain.hasard`. Tests : `tests/rencontres-maison.test.ts` et `tests/partage.test.ts`, blocs « ticket #143 ».

### Les rencontres maison dans le fichier (ticket #137)
Cadrage et conception préparés pendant le ticket #134, vérifiés contre le code : `RencontreMaison`, `BORNES` (20), `lireRencontresMaison(brut, connu)`, `nouvelIdentifiant`, `Reglages.rencontresMaison`, `fusionner`, `Bilan`, `memeCarte`, `nombres` et `phrasesFichier` ont gardé leur forme ; la doc ne disait rien des rencontres dans le fichier. Seule correction : le réseau (`src/reseau/poste.ts`, `salle.ts`) construit aussi des `Creations` et leur donne `rencontresMaison: []`.

**Cadrage.**
1. Le fichier a une clé `rencontresMaison`, toujours écrite (vide s'il n'y en a pas) ; `version` reste 1. Un ancien fichier sans la clé s'importe comme avant ; un ancien jeu ignore la clé.
2. L'écran dit combien de rencontres sont parties (« 2 rencontres »), seulement s'il y en a ; la phrase de « Options » dit que le fichier les contient. Un fichier sans rencontre garde les mêmes phrases qu'avant.
3. Importer ajoute les rencontres, sans rien supprimer ni remplacer, avec un nouvel identifiant chacune, après celles qui existent.
4. Les monstres du SRD gardent leur identifiant. Un monstre maison est suivi : repris, la rencontre cite son nouvel identifiant ; non repris car son nom est pris par un monstre identique, elle cite celui qui est là ; non repris car son nom est pris par un monstre différent, ou car la liste de 30 est pleine, il est retiré de la troupe.
5. Une rencontre sans monstre, au nom déjà pris (sans accents ni majuscules), ou en trop au-delà de 20, est laissée de côté et comptée (`rencontresLaissees`).
6. Résultat : « Ajouté : … » compte les rencontres, et « Rencontres laissées de côté (liste pleine, nom déjà pris ou monstres absents) : n ».
7. Relecture prudente par `lireRencontresMaison` : pas un tableau, entrée sans nom, troupe ramenée à 8, identifiant inconnu retiré. Est connu un monstre du fichier ou du SRD (pas un identifiant `maison-` absent du fichier, même si un monstre maison d'ici porte ce numéro).
8. Un fichier qui ne contient que des rencontres du SRD est accepté ; exporter puis importer dans une sauvegarde vide redonne les mêmes rencontres, même ordre.
9. Le groupe, `Reglages.libre` et la rencontre choisie ne changent pas ; tout est enregistré et visible dans « Mes rencontres ». Français et anglais complets, références de langue inchangées.

Cas limites : fichier sans la clé ou clé abîmée ; identifiant maison absent du fichier ; deux monstres de même nom ; rencontre dont tous les monstres maison sont refusés ; 20 rencontres déjà là ; même fichier importé deux fois (tout est compté, rien n'est ajouté) ; troupe de 8 ; nom avec `<` et `&` ; identifiant du SRD inconnu ; import pendant un combat.
Hypothèses : le terrain n'est pas enregistré ; un monstre identique est reconnu comme une carte (`memeMonstre`, contenu sans l'identifiant) ; pas de confirmation ; l'ordre et les doublons de la troupe sont gardés. Hors périmètre : choisir le terrain, renommer, copier, réordonner, remplacer une rencontre du même nom, choisir une à une, campagne.

**Conception.** `partage.ts` : `Partage` et `Creations` ont `rencontresMaison` ; `fusionner` garde une table ancien → nouvel identifiant pour les monstres, puis passe chaque troupe par cette table (SRD inchangé), la tronque à 8 et applique les règles du critère 5. `Bilan` a `rencontres` et `rencontresLaissees`. `main.ts` compte les rencontres à l'export et les copie dans `r` à l'import. `accueil.ts` et `textes-partage.ts` : phrases en français et en anglais. Pas de nouvelle dépendance, pas de règle de combat.

**Tests.** `tests/partage.test.ts`, bloc « les rencontres maison dans le fichier » : un test au moins par critère et par cas limite.

### Tests
`tests/partage.test.ts` : le fichier exporté (rien d'autre que les quatre listes et les deux champs d'en-tête), les cinq refus, un fichier édité à la main, l'aller-retour, l'ajout sans suppression, les nouveaux identifiants, la carte absente du fichier, les noms pris, les limites 24 / 30 / 30, le même fichier importé deux fois, l'écran « Options » en français et en anglais, et les commandes de `main.ts`.

## Personnalisation du paquet

Ticket #120. Sur la fiche d'un héros, le joueur met de côté quelques cartes de sa classe et en prend d'autres, de la même classe, à la place : le paquet reste équilibré, il n'a pas plus de cartes. Préparation (cadrage et conception) reprise du ticket #117, vérifiée contre le code. `paquetDe` avait bien `cartesMaison` ; `cartesDe`, `conseillees`, `AVANCE_MAX`, `cartesCandidates`, `ficheSaisie` et `changerClasseOuNiveau` étaient comme décrits. Corrections : (1) `liste` ne marque pas les sorts (`srd` est posé dans `CARTES`) : « sans sort » se lit donc sur `CARTES[id].srd` ; (2) la fiche fait partie de `tests/langue-cartes-noms.reference.json` : la référence a été refaite, seule la section « Paquet du héros » y bouge ; (3) `nouvelleCampagne` garde déjà tout le choix (elle ne retire que les cartes maison), `garderHeros` aussi : rien à changer dans `campagne.ts` ; (4) `normaliser` est appelé aussi à la montée de niveau en campagne : c'est lui qui nettoie.

### Cadrage
- **Critères d'acceptation.**
  1. Section « Paquet du héros » avec deux listes. « Cartes de classe » : cartes de classe du héros qui ne sont pas des sorts, toutes cochées au départ ; décocher met de côté. « Autres cartes de la classe » : cartes de sa classe qui arrivent dans 1 à 10 niveaux (`AVANCE_MAX`), à cocher pour les prendre.
  2. Trois cartes mises de côté au plus (`PERSO_MAX`). Au plus autant de cartes prises que de cartes mises de côté. Les cases interdites sont grisées, une phrase dit pourquoi, un compteur (`aria-live="polite"`) suit chaque clic.
  3. Une carte mise de côté sort avec toutes ses copies. Une carte prise entre en une copie, après les cartes de classe, de sorts, d'espèce, de dons et d'objets, et avant les cartes gagnées en campagne et les cartes maison.
  4. Ne se retirent pas : l'attaque de base, les sorts, les cartes combinées, les cartes d'espèce, de dons et d'objets. Ne se prennent pas : les sorts, les cartes combinées, les cartes d'une autre classe.
  5. Un paquet ne tombe jamais sous 10 cartes (`PAQUET_PLANCHER`, copies comprises) : le retrait qui y mènerait est grisé.
  6. Les choix sont gardés avec la fiche et relus avec prudence (id inconnu, autre classe, doublon, bornes, carte qui n'est plus dans la liste) : écartés sans erreur. Une carte prise qui devient une carte normale du paquet à un niveau suivant n'est pas en double.
  7. Changer la classe efface le choix ; changer le niveau garde ce qui reste valable.
  8. Combat, aperçu, journal, rejouer, mode meneur : comme d'habitude. Une carte combinée suit `paquetsDuGroupe`.
  9. Campagne : les héros reprennent le choix et le gardent jusqu'à la fin ; un butin ne propose pas une carte déjà prise ; « Garder ces héros » garde le choix.
  10. « Paquet de N cartes » suit le choix. Fiches importées d'un PDF et fiches du tutoriel : aucun choix.
  11. Clavier, doigt, 360 px ; français et anglais ; sans choix, rien ne change (mêmes paquets, mêmes combats pour la même graine).
- **Cas limites.** Rage a deux copies ; un lanceur de sorts a peu de cartes de classe sans sort (la liste peut être vide : « Aucune carte à changer ») ; héros sans carte à prendre, ou au niveau 20 : « Aucune carte à prendre » ; retrait puis nouvelle coche ; classe changée ; niveau baissé ; sauvegarde abîmée ; montée de niveau en campagne ; carte à `renfort` ; fiche importée.
- **Hypothèses.** Le prix d'une carte prise est une carte mise de côté, sans autre règle d'équilibre. Les cartes prises sont dans la pioche (pas offertes en main comme les cartes gagnées en campagne). Le choix suit la fiche, pas le combat. Le plancher de 10 se mesure sur le paquet de la fiche (`paquetDe`), avant que `paquetsDuGroupe` écarte une carte combinée sans partenaire.
- **Hors périmètre.** Échanger avec une carte d'une autre classe, changer le nombre de copies, choisir ses sorts autrement, retirer des cartes d'espèce, de dons ou d'objets, partager un paquet, paquets nommés.

### Conception
- `src/moteur/types.ts` : `Fiche.cartesRetirees?` et `Fiche.cartesPrises?`.
- `src/moteur/cartes.ts` : `PERSO_MAX`, `PAQUET_PLANCHER`, `tailleDuPaquet`, `cartesRetirables(f)` (cartes de `cartesDe` sans sort ni carte combinée), `cartesPrenables(f)` (cartes de `liste` de la classe, de `niveau + 1` à `niveau + AVANCE_MAX`, sans sort ni combo, pas déjà au paquet). `paquetDe` retire d'abord les cartes mises de côté de la partie classe (donc après le doublement des petits choix de sorts, qui ne change pas), puis ajoute les cartes prises avant les cartes gagnées et maison.
- `src/moteur/fiches.ts` : `normaliser` relit les deux listes (`choixPaquet`) : ids de `cartesRetirables` et `cartesPrenables`, sans doublon, 3 au plus, prises ≤ mises de côté, paquet ≥ 10 (le dernier retrait est écarté tant que le plancher n'est pas tenu).
- `src/ui/fiche.ts` : `vuePaquet` (deux `<details class="sorts">`, cases `retiree` cochées = gardées et `prise`), `etatPaquet` (fonction pure : quelles cases sont grisées et pourquoi) et `majPaquet` (met à jour cases et compteur au clic, comme `#compte-sorts`). Si on reprend une carte mise de côté alors qu'il y a trop de cartes prises, la dernière prise est rendue : le joueur ne reste jamais bloqué. `src/ui/main.ts` : `ficheSaisie` lit les cases (pas `FormData` : une case grisée n'y est pas) et efface le choix si la classe change.
- Textes : `fiche.paquet.*`, noms et textes de cartes par `nomCarteMarque` et `texteCarteMarque`. Classes CSS : `sorts` et `sort` réutilisées.
- Tests : `tests/paquet-perso.test.ts`.
- **Essais dans un navigateur** (Chromium, 360 et 1280 px, français et anglais, au clavier et à la souris) : mettre de côté, prendre, atteindre les trois limites, reprendre une carte, changer de niveau et de classe, enregistrer, recharger, puis vérifier le paquet en combat.

## Habillage : animations et sons

### Cadrage
Le combat était clair mais muet et raide. Le joueur veut voir et entendre les coups, sans que le jeu change. Préparation du ticket #123 reprise telle quelle : `Reglages` n'avait ni son ni animation, `DUREES`, `avancer`, `vue.rapide`, `data-frappe` et `data-touche` étaient comme décrits, la règle `prefers-reduced-motion` était en place.
1. Chaque événement de la scène a un son propre : coup (critique, touche, effleure, raté), sauvegarde (réussie, manquée), dégâts, soin, chute, manche, fin (victoire, défaite). Un état ou une information reste muet.
2. Sons fabriqués par Web Audio (oscillateurs, bruit filtré, enveloppes) : aucun fichier audio. Le contexte n'est créé qu'après un premier geste du joueur.
3. Options : case « Sons » (cochée), volume bas/moyen/haut, case « Animations réduites ». Gardés dans la sauvegarde ; valeur inconnue ou ancienne sauvegarde : valeur d'origine (son actif, volume moyen, animations pleines).
4. L'auteur d'un coup bondit vers le camp adverse (`data-frappe`), la cible touchée tremble (`data-touche`), la cible d'un soin brille (`data-soigne`), un héros qui tombe s'effondre et un monstre vaincu s'efface (`data-chute`). `transform` et `opacity`, plus un `box-shadow` pour l'éclat du soin (repeinture sans effet sur la mise en page) : la mise en page ne bouge pas.
5. Chaque animation dure moins que la scène de son événement (`DUREES`) et suit la vitesse rapide (`--vitesse`, 0,4 en rapide, comme le rapport 2,5 des scènes).
6. « Animations réduites » (`data-animation="reduite"` sur la racine du combat) coupe les animations comme `prefers-reduced-motion`. Les sons n'en dépendent pas.
7. Le son et le mouvement n'apportent aucune information : texte de la scène, journal et `aria-label` sont inchangés.
8. « Passer », la sortie du combat, du tutoriel et de la campagne coupent le son en cours. Rien n'est joué au rechargement ni pour un événement passé : seule `avancer`, qui dépile la file d'une action, joue.
9. Combat libre, tutoriel, campagne et mode meneur : mêmes sons. Hors combat : muet (sauf l'essai du volume dans Options).
10. Français et anglais complets (`menu.options.sons.*`). Les copies `tests/langue-*.reference.json` ne changent pas : les nouveaux attributs ne sont écrits que quand ils servent (`data-soigne`, `data-chute`, `data-animation`, `data-rapide`).
11. Le moteur ne change pas : mêmes combats pour la même graine, mêmes sauvegardes de partie.

Cas limites : navigateur sans Web Audio (rien, sans erreur), contexte suspendu (repris par `resume`), au plus 3 voix à la fois (la plus ancienne se tait), événement sans auteur ni cible (personne n'est animé), réaction automatique à plusieurs événements (un son par événement, dans l'ordre de la scène), vitesse rapide (sons deux fois plus courts), combat enregistré avant ce ticket (sons et animations par défaut). Hors périmètre : musique, sons de l'accueil et de la campagne, voix, animations des cartes, fichiers du joueur.

### Conception
- `src/ui/sons.ts` : `sonDe(événement, partie)` pure ; `jouer(son, volume, rapide)` crée l'`AudioContext` au premier appel après `autoriser()` (appelé sur `pointerdown`, `keydown`, `touchstart`) ; `couper()` ; au plus `VOIX_MAX` = 3 voix. Chaque son est une « recette » : notes (forme d'onde, glissando, retard, durée) et bruit filtré, avec une enveloppe courte.
- `src/ui/stockage.ts` : `Reglages.sons`, `volume`, `animations`.
- `src/ui/main.ts` : `avancer` joue `sonDe(e, suite.partie)` une fois par événement ; actions `sons`, `volume` (avec un son d'essai) et `animations`.
- `src/ui/accueil.ts`, `textes-menu.ts` : section « Son et animations » d'Options (cases et boutons `aria-pressed`).
- `src/ui/combat.ts`, `style.css` : attributs `data-soigne`, `data-chute`, `data-animation`, `data-rapide` ; `@keyframes` bond, tremblement, éclat, chute, disparition, durées en `calc(… * var(--vitesse))`.
- Animations réduites : l'auteur d'un coup reste agrandi, sans mouvement, comme repère fixe. Le bouton de vitesse du combat dit « Vitesse normale » ou « Vitesse rapide », pour ne pas se confondre avec ce réglage.
- Tests : `tests/habillage.test.ts` (sons de chaque événement, faux `AudioContext`, plafond de voix, réglages, Options FR et EN, attributs du combat, durées sous `DUREES`, câblage de `main.ts`).

## Jouer sur téléphone
Portrait (700 px de large au plus) et paysage (500 px de haut au plus). Presque tout est dans la section « Téléphone » de `style.css`.
1. Portrait : les deux paquets côte à côte, les outils sur une ligne, les quatre actions et « Finir la manche » sur une ligne.
2. Paysage : le plateau à gauche, la main, la scène, la réaction ou le meneur à droite ; chaque colonne défile seule.
3. Prendre une carte amène ses cibles dans la partie visible, et chaque coup amène sa cible (`amener`, dans `main.ts`). Rien ne bouge si elles y sont déjà, ni au clavier, ni pendant une leçon du tutoriel.
4. Toucher un monstre ouvre sa description dans un panneau, avec « Fermer ».
5. Un appui long (450 ms) montre l'infobulle sans jouer l'élément ; le toucher suivant la ferme (`bulles.ts`).
6. Le bouton « retour » ferme la fenêtre, remonte d'un article du SRD, rend la carte, propose de quitter le combat, puis revient au menu (`majRetour`, dans `main.ts` : une seule entrée d'historique, posée quand il y a quelque chose à fermer).
7. Fenêtres : les boutons d'un formulaire restent en bas de l'écran, et un champ de texte ne prend pas le focus tout seul, pour ne pas ouvrir le clavier du téléphone.
8. Cadrage d'une image : un doigt déplace, deux doigts zooment ; les boutons de la fiche sont cachés pendant le cadrage.
9. « Lancer le combat » reste visible pendant qu'on choisit l'ennemi.

Tests : `tests/telephone.test.ts`.

## La table en ombres
L'habillage du jeu : un théâtre d'ombres (décor de nuit tombante, soleil éteint, rideaux, silhouettes noires) et une table de cartes. Couleurs et décor en tête de `style.css`.
1. Le décor est toujours sombre, et tout ce qui se joue ou se choisit est une carte claire : un combattant, une carte de la main, une entrée du menu.
2. Combat : les monstres en haut (fenêtre orange), les héros dessous (fenêtre jaune), la main en bas. Chaque monstre montre ses dégâts annoncés et le visage du héros visé ; chaque héros montre la somme des dégâts annoncés contre lui (`menaceSur`).
3. Une carte choisie : contour doré sur les cibles possibles, la chance de toucher en pastille à leur coin, les autres cartes du camp assombries. Le héros actif a un contour blanc.
4. Accueil : la partie en cours (ou le tutoriel, pour un nouveau joueur) est la grande carte, avec le groupe « Autour de la table ».

Tests : `tests/ordinateur.test.ts`, `tests/menu.test.ts`.

## Jouer sur ordinateur
Dès 701 px de large et 501 px de haut (section « Ordinateur » de `style.css`), tablettes comprises. La règle : l'action suivante reste à l'écran et ne change pas de place.
1. Combat : « Finir le tour » garde sa place à droite, avec « Finir la manche » en petit au-dessus (à toutes les tailles). « Finir le tour » est mis en avant quand le héros actif a joué son action. Il passe au héros debout suivant dont le tour n'est pas fini ; après le dernier, il finit la manche, avec la confirmation habituelle. Les règles ne changent pas : les héros jouent dans l'ordre voulu, et on peut revenir à un héros tant que la manche dure (`VueCombat.finis`, gardé par l'écran, pas par la partie). Une nouvelle manche repart du premier héros debout.
2. Une carte à sacrifier ou à jouer porte son bouton en bas ; son nom et son texte restent lisibles.
3. Après un clic, aucune infobulle ne s'ouvre tant que la souris n'a pas bougé (`bulles.ts`).
4. À partir de 1600 px, les combattants sont plus larges ; jusqu'à 820 px de haut, les cartes de la main perdent leur dessin et les fenêtres des combattants raccourcissent, pour garder les deux camps à l'écran.
5. La main disparaît quand le combat est fini, et pendant que le meneur choisit.
6. « Combat libre » : la troupe, la difficulté obtenue et « Lancer le combat » suivent en bas pendant qu'on choisit.
7. Le menu range ses entrées en trois groupes (`GROUPES_MENU`) ; l'entrée mise en avant passe au-dessus.
8. Un nouveau personnage s'ouvre sans nom : l'exemple de la classe se lit en gris et sert si le champ reste vide.

Tests : `tests/ordinateur.test.ts`.

## Jouer sur tablette
De 701 à 1240 px de large et plus de 500 px de haut (section « Tablette » de `style.css`). La mise en page s'adapte seule : rien à choisir.
1. Combat : la même table que sur ordinateur. Couchée, le tirage est à droite ; debout, il passe entre les deux camps. La main reste en place pendant les scènes et les réactions.
2. Les monstres d'un rang tiennent sur une ligne. Jusqu'à 700 px de haut, les cartes perdent leur dessin.
3. Rien à toucher de moins de 44 px au doigt (`pointer: coarse`), et rien qui dépende du survol : un appui long montre l'infobulle.
4. Une tablette plus étroite que 701 px suit la mise en page du téléphone ; plus large que 1240 px, celle de l'ordinateur.

Tests : `tests/ordinateur.test.ts`.

## Tailles à essayer
Tout nouvel écran s'essaie, en français et en anglais, à ces tailles :
- téléphone, au doigt : 360 × 660 et 740 × 330 ;
- tablette, au doigt : 768 × 1024, 1024 × 768 et 960 × 600 ;
- ordinateur, au clavier et à la souris : 1280 × 720 et 1440 × 900.

## Critères d'acceptation
1. On compose un groupe de 1 à 4 héros et on modifie chaque fiche ; les saisies hors limites sont ramenées dans les bornes.
2. On choisit une rencontre prête ou on compose la sienne (1 à 8 monstres), avec sa difficulté estimée.
3. Le paquet du destin contient chaque valeur de 1 à 20 exactement une fois entre deux mélanges.
4. Une action, une action bonus, une réaction, un déplacement par manche et par héros, jamais plus (sauf carte Fougue).
5. La probabilité affichée est la probabilité réelle, calculée sur les cartes restantes. Pour une série d'attaques, elle vaut pour la première ; l'écran donne aussi celle des suivantes quand un avantage ne sert qu'une fois.
6. Une action interdite est refusée avec une raison lisible et ne modifie pas la partie.
7. Le jeu s'arrête pour proposer une réaction seulement si une carte est jouable par un héros qui n'est pas en réactions automatiques.
8. Une même graine et les mêmes actions donnent la même partie.
9. Toute partie se termine : victoire ou défaite.
10. PV et emplacements restants sont reportés sur les fiches ; un repos long les rend.
11. Importer une feuille remplit la fiche sans rien ajouter avant validation ; le joueur voit ce qui manque, ce qui a changé et ce qui est laissé de côté.
12. Jouable à la souris, au doigt et au clavier, dès 360 px de large.
13. Au survol ou au focus clavier, une infobulle explique cartes, combattants, états, commandes et monstres de l'accueil. Ses chiffres viennent du moteur (`mesures`) ; elle se ferme au clic ou avec Échap. Au doigt, il n'y en a pas : toucher agit déjà.
14. Finir la manche demande confirmation si un héros debout a encore son action ; pas pour une action bonus, un déplacement ou une réaction.
15. Tout le texte du SRD se cherche et se lit dans le jeu, en français ou en anglais, avec repli sur l'autre langue quand la recherche ne trouve rien, à l'accueil comme en combat, sans changer la partie en cours.

16. Un rang peut avoir un couvert au début du combat : muret, rochers, arbres ou tonneaux. Il ne change pas pendant le combat.
17. Contre un rang à couvert, une attaque à distance ou un sort d'attaque à cible unique doit battre la CA + 2 ; l'aperçu des chances, le jet et les cartes de réaction en tiennent compte. Rien ne change contre la mêlée, un souffle, un sort à sauvegarde ou une zone.
18. Le combat montre quel rang a un couvert (étiquette de rang, lisible au clavier) et ce que ça change (infobulle, chances affichées, règles en bref).
19. « Le camp des bandits » met des tonneaux à l'arrière des monstres, à chaque niveau. En rencontre libre, le terrain est tiré au sort : aucun couvert une fois sur trois, sinon un seul, sur un rang au hasard. L'accueil dit ce qui est prévu.
20. Rejouer un combat garde son terrain ; un combat enregistré avant le terrain se relit sans couvert.
21. Un rang peut être une zone dangereuse (feu, braises ou ronces) : à la fin de chaque manche, chaque héros et chaque monstre debout de ce rang perd 1d6 (1d4 pour les ronces), un jet chacun, résistances comprises. La zone appartient au rang : un héros qui change de rang la quitte ou y entre. Une zone tirée au sort change de rang à chaque manche, après ses dégâts (voir « Zone qui bouge »).
22. Le combat montre quel rang est dangereux et ce que ça fait (étiquette de rang lisible au clavier, infobulle, journal, règles en bref, accueil). Rejouer garde la zone ; un combat enregistré avant les zones se relit sans zone.
23. En rencontre libre, une zone est tirée une fois sur quatre ; les rencontres prêtes n'en ont pas.
24. Un rang du groupe peut cacher une fosse, invisible pour le joueur : le premier héros qui change de rang pour y arriver perd 2d6 PV, une seule fois, puis le piège disparaît et le journal le raconte. Rejouer garde le piège, caché de nouveau. En rencontre libre, une chance sur cinq ; les rencontres prêtes n'en ont pas.
25 à 29. Fouiller un rang pour trouver et désamorcer le piège : voir « Fouiller un rang » (critères numérotés dans cette section).
30 à 35. Piège caché sur un rang des monstres : voir « Piège caché côté monstres ».
37 à 46. Boss en plusieurs phases (vampire, liche, dragon rouge ancien) : voir « Boss en plusieurs phases » (critères numérotés de 1 à 10 dans cette section).
Phases qui invoquent des monstres (liche, seigneur momie) : voir « Phases qui invoquent des monstres » (critères numérotés de 1 à 11 dans cette section).
Phases des six autres boss : voir « Phases des six autres boss » (critères numérotés de 1 à 9 dans cette section).
36. Un choix « Français / English » est visible sur l'accueil, partagé avec le SRD et enregistré ; l'accueil entier s'affiche dans la langue choisie, avec les noms des classes, héros et monstres, ses infobulles, la fiche de personnage et le titre de l'onglet (voir « Langue du jeu »). Le lecteur de SRD (boutons, filtres, messages, « Dans le jeu ») et les règles en bref (depuis l'accueil comme depuis le combat) suivent aussi ce choix, ainsi que la barre du haut du combat et ses fenêtres (quitter, finir la manche, cadre du journal), l'écran de fin, la fenêtre « Réagir ? » et le pupitre du bas (onglets, jetons, boutons, ligne de statut, choix du niveau de sort, « Jouer » et « Sacrifier »), ainsi que les infobulles des commandes et repères du combat (clés `aide|…`, avec `lang="en"` en anglais), ainsi que les rangs du combat : nom du rang, étiquettes de couvert et de zone dangereuse, leurs infobulles (`couvert|…`, `zone|…`) et la description du rang pour les lecteurs d'écran, ainsi que le cadre des cartes : ruban, coût, suffixes du texte, lien « Lire ce sort dans le SRD » et infobulles `carte|…` (les noms et textes de règle des cartes suivent aussi, depuis le ticket #68). Les états du combat suivent aussi : pastilles des figures et infobulles `etat|…` (nom, effet et phrases ajoutées, avec `lang="en"` en anglais). L'infobulle d'un héros (figure et onglet : sous-titre, alerte, états, attaque, modificateurs, emplacements, concentration, résistances, actions restantes, avec `lang="en"` en anglais ; le nom du héros et celui des cartes restent français) suit aussi. La scène du milieu suit aussi : « Round n », les invites, les verdicts, le calcul et « Skip » (le texte de l'événement et les refus suivent aussi, depuis le ticket #71). L'infobulle d'un monstre en combat suit aussi (figure : sous-titre, prochain coup, états, attaques, particularités, sauvegardes ; le nom du monstre et ceux de ses attaques restent français). Les monstres et les héros du combat suivent aussi (ticket #65) : noms (« Goblin 1 », « Brunhild »), noms des attaques, descriptions et examen d'un monstre ; seuls les noms saisis par le joueur restent tels quels. Les noms et textes des cartes, des armes, des objets, des espèces et des dons suivent aussi (ticket #68). Enfin (ticket #71), le journal du combat, le texte de la scène du milieu, les refus du moteur, les messages de l'écran et les remarques de l'import suivent aussi : plus aucun texte du jeu ne reste en français quand on joue en anglais, sauf un combat enregistré avant ce ticket, dont le journal s'affiche en français sous `lang="fr"`.

Cas limites : pioche du destin vide au milieu d'un avantage ; paquet d'un héros vide ; soin d'un héros inconscient ; mort de la cible pendant une attaque multiple ; cible tombée avant le tour du monstre ; concentration rompue par la chute du lanceur ; dernier héros abattu par une attaque d'opportunité.

## Architecture
- `src/moteur/` : règles pures en TypeScript, sans affichage. `agir(etat, action)` renvoie un nouvel état ; le hasard vient d'une graine stockée dans l'état. Les cartes et les monstres sont des données (`cartes.ts`, `monstres.ts`).
- `src/moteur/classes.ts` décrit les classes (vie, sauvegardes, emplacements) et `cartes-classes.ts` les cartes propres à chacune ; `origines.ts`, les espèces, historiques et dons ; `armes.ts` et `objets.ts`, l'équipement.
- `src/moteur/terrain.ts` : couverts, zones dangereuses, piège caché et terrain d'un combat (voir « Couvert », « Zone dangereuse » et « Piège caché »).
- `src/moteur/monstres-maison.ts` : les monstres inventés par le joueur (voir « Monstres maison »).
- `src/moteur/cartes-maison.ts` : les cartes inventées par le joueur (voir « Cartes maison »).
- `src/moteur/partage.ts` : la sauvegarde dans un fichier, exporter et importer (voir « Sauvegarde dans un fichier »).
- `src/moteur/reflexes.ts` : choix des réactions automatiques, appliqué par-dessus le moteur.
- `src/import/` : `pdf.ts` extrait les champs du PDF avec pdf.js, `feuille.ts` les traduit en fiche avec son compte rendu, `equipement.ts` y trouve armes et objets, `srd.ts` compare les noms et valeurs aux données de `src/donnees/srd.json`.
- `src/ui/` : affichage HTML, qui ne fait que lire l'état et envoyer des actions. `bulles.ts` : un élément marqué `data-bulle` a une infobulle. `textes.ts` : les textes de l'interface dans chaque langue.
- `src/ui/clavier.ts` : les raccourcis clavier (voir « Jouer au clavier »).
- `src/ui/menu.ts` : le menu d'accueil et le choix de l'écran hors combat (voir « Menu d'accueil »). `src/ui/accueil.ts` : les écrans « Combat libre », « Mes héros », « Règles » et « Options ».
- `src/ui/images.ts`, `cadrage.ts`, `zone-image.ts` : les images du joueur, rangées dans IndexedDB (voir « Images du joueur »).
- `src/moteur/tutoriel.ts` et `src/ui/tutoriel.ts` : le tutoriel (voir « Tutoriel »).
- `src/moteur/ia.ts` : joueur automatique, utilisé par les tests et l'équilibrage.
- `src/moteur/campagne.ts` et `raretes.ts` : le mode campagne (voir « Mode campagne »). `src/ui/campagne.ts` en est l'écran.
- `npm run build` produit le jeu sous deux formes : `dist/index.html`, un seul fichier jouable hors ligne, et `dist-pages/`, une page web et ses fichiers. Dans la seconde, le texte du SRD (`src/ui/srd.ts`) et le lecteur de PDF (`src/import/pdf.ts`) ne sont téléchargés qu'à l'ouverture : ils pèsent plus des deux tiers du jeu. `main.ts` ne les prend donc que par `import()`, et l'état de la recherche est à part, dans `src/ui/srd-etat.ts`.

## Hors version 1
Initiative individuelle et zones qui s'agrandissent (le couvert, les zones dont une qui change de rang à chaque manche, le piège caché, sa fouille et le piège côté monstres sont faits), résistances aux armes, création de cartes dans l'interface.

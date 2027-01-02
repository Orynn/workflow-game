# Évolutions envisagées

Le client simulé prend le premier point ni coché ni « à décider », et le demande en entier, ou par tranches aussi grandes que possible. L'équipe coche un point quand il est entièrement livré, sans lui ajouter de nouvelle suite. Changer l'ordre de cette liste change la suite du travail.

## Des combats plus tactiques
- [x] **Terrain** : couvert, zones dangereuses, pièges. Le couvert est livré (ticket #2) et une première zone dangereuse fixe sur un rang (ticket #6) ; un premier piège caché sur un rang du groupe (ticket #8) ; fouiller un rang pour trouver et désamorcer le piège (ticket #10) ; un piège caché sur un rang des monstres (ticket #13) ; une première zone qui passe d'un rang à l'autre à chaque manche (ticket #16) ; le choix du terrain en Combat libre, couvert et zone posés par le joueur (ticket #141).

## Français et anglais
Demande du propriétaire, à faire juste après le terrain.
- [x] **SRD dans les deux langues** : le texte anglais du SRD 5.2.1 se lit aussi dans le jeu. Il vient du PDF officiel anglais (https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf, CC-BY-4.0, avec son attribution), extrait comme le français par `scripts/srd-texte.py`. Une recherche regarde d'abord dans la langue choisie. Si elle ne trouve rien, elle regarde dans l'autre langue et le dit clairement au joueur.
- [x] **Choix de la langue** : le joueur choisit français ou anglais, et le jeu s'en souvient. Le SRD a déjà ce choix (`Reglages.langue`) : il devient celui de tout le jeu. Tout suit ce choix : boutons, cartes, monstres, objets, journal, infobulles, règles et SRD. Terminé. Livré : le choix partagé avec le SRD, la mémoire, et l'écran d'accueil (ticket #23) ; les noms des classes, héros et monstres, les infobulles de l'accueil, la fiche de personnage et le titre de l'onglet (ticket #25) ; le lecteur de SRD : titre, boutons, filtres, messages de recherche, source et cadre « Dans le jeu » (ticket #27) ; les règles en bref, de l'accueil comme du combat (ticket #30) ; la barre du haut du combat et ses fenêtres (ticket #32) ; l’écran de fin du combat (ticket #35) ; la fenêtre « Réagir ? » (ticket #38) ; le pupitre du combat : onglets, jetons, boutons du bas, ligne de statut (ticket #42) ; les infobulles des commandes et repères du combat, clés `aide|…` (ticket #45) ; les rangs du combat : nom, couvert, zone dangereuse et leurs infobulles (ticket #48) ; le cadre des cartes : ruban, coût, suffixes, lien SRD et infobulles `carte|…`, hors noms et textes des cartes (ticket #50) ; les états du combat : pastilles des figures et infobulles `etat|…` (ticket #53) ; l'infobulle d'un héros, clés `figure|…` et `onglet|…` (ticket #55) ; la scène du milieu : manche, invites, verdicts, calcul et « Passer » (ticket #57) ; l'infobulle d'un monstre en combat, clé `figure|…` : sous-titre, « Prochain coup », états, attaques, particularités, sauvegardes (ticket #59) ; le texte sous les figures et leur description pour lecteur d'écran (ticket #61) ; les chances de toucher sous les cibles : pourcentages, dégâts, motifs et couvert (ticket #63) ; les monstres et les héros du combat : noms, noms des attaques, descriptions et examen (ticket #65) ; les noms et textes de toutes les cartes, armes, objets, espèces et dons : main, « Réagir ? », infobulles, fiche et cadre « Dans le jeu » du SRD (ticket #68) ; le journal du combat, les refus du moteur, le texte de la scène du milieu, les messages de l'écran et les remarques de l'import, puis un contrôle de combats entiers en anglais (ticket #71).

## Des combats plus riches
- [x] **Boss en plusieurs phases**, avec des règles propres à chaque combat. Livré : la mécanique des phases (seuil de PV, journal, CA, attaques, PV rendus, régénération) et trois boss, le dragon rouge ancien, la liche et le vampire (ticket #74). Les phases qui invoquent des monstres sont livrées pour la liche et le seigneur momie (ticket #76) : renforts qui arrivent à la phase, n'agissent qu'à la manche suivante, au plus 8 monstres debout. Les six autres boss ont maintenant leurs phases (ticket #78) : dragon blanc ancien, dragons rouge et blanc adultes, balor, marilith et golem de fer. Tous les boss du jeu en ont.
- [x] **Cartes combinées** entre héros, pour récompenser le jeu d'équipe. Livré (ticket #80) : les amorces et les conclusions pour deux héros, avec trois combos de niveau 3 (guerrier → barbare, magicien → rôdeur, clerc → paladin). Livré (ticket #82) : trois combos de plus pour les six autres classes (moine → roublard, barde → ensorceleur, druide → occultiste), avec l'Estocade du roublard qui conclut aussi la Brèche du guerrier. Livré (ticket #85) : les combos à trois héros (amorce, relais, conclusion doublée) pour `faille`, `brasier` et `sacre`. Livré (ticket #88) : les conclusions de soutien (un soin ou une protection plus forts grâce à l'amorce d'un autre héros), pour `faille`, `brasier` et `sacre`.

## Mode campagne
Demande du propriétaire, à faire avant tous les autres points restants.
- [x] **Mode campagne** : des combats qui s'enchaînent, avec repos, butin et choix de nouvelles cartes. Découpage, un ticket par ligne, dans cet ordre :
  1. Une campagne jouable du début à la fin : huit étapes, deux chemins au choix, blessures et sorts gardés d'un combat à l'autre, repos courts et long, butin, montées de niveau, boss final, sauvegarde. Livré (ticket #93).
  2. Choix de nouvelles cartes après un combat (une parmi trois par héros, gardée jusqu'à la fin de la campagne) et étapes sans combat (marchand, sanctuaire, événement avec un jet). Livré (ticket #95).
  3. Trois campagnes avec leur histoire, leurs lieux et leur boss, aux niveaux 1 à 5, 5 à 11 et 11 à 20, et un bilan de fin. Livré (ticket #98).
- [x] **De nouvelles campagnes écrites** : choix du propriétaire (29 décembre 2026), à faire avant tout autre point, y compris avant d'autres ajouts à « Mes rencontres ». Découpage, un ticket par ligne, dans cet ordre :
  1. Des histoires qui se distinguent en jeu : chaque histoire a ses propres rencontres (monstres de son thème) et une courte scène à chaque lieu, y compris pour les trois histoires existantes ; et une première nouvelle campagne, « La mare aux fées » (niveaux 1 à 5, dans un marais, boss : une guenaude verte). Livré (ticket #184).
  2. Deux autres campagnes : « Le tombeau du soleil » (niveaux 5 à 11, dans un désert, boss : le seigneur momie) et « La forge du volcan » (niveaux 11 à 20, sous une montagne de feu, boss : le balor), chacune avec ses rencontres et ses scènes. Livré (ticket #185).

## Jouer au clavier
Demande du propriétaire.
- [x] **Jeu entier au clavier** : raccourcis à une touche, focus toujours visible, infobulles lisibles au clavier (ticket #104).
- [x] **Touches au choix du joueur** : chaque action à une touche peut en changer, depuis la liste des raccourcis.

## Jouer sur téléphone
Demande du propriétaire.
- [x] **Confort au doigt** : combat lisible en portrait et en paysage, cibles amenées à l'écran, infobulles par appui long, bouton « retour », formulaires avec leurs boutons toujours visibles.

## Jouer sur ordinateur
Demande du propriétaire.
- [x] **Écrans plus clairs** : « Finir la manche » à place fixe, troupe et « Lancer » toujours visibles, menu en trois groupes, campagne compacte, formulaires avec leurs boutons toujours visibles.

## Jouer sur tablette
Demande du propriétaire.
- [x] **Confort sur tablette** : héros et monstres face à face, debout ou couchée, boutons à la taille du doigt. Les tailles à essayer sont dans `docs/combat-cartes.md`.

## Apprendre à jouer
Demande du propriétaire.
- [x] **Tutoriel** : un combat guidé de dix leçons, proposé à un nouveau joueur, repris à la même leçon après un rechargement (ticket #106).

## Images du joueur
Demande du propriétaire.
- [x] **Images des personnages et des monstres** : un portrait par héros et une image par type de monstre, cadrés et réduits sur l'appareil, rangés à part de la sauvegarde (ticket #109).

## Menu d'accueil
Demande du propriétaire.
- [x] **Menu d'accueil** : un écran de départ clair, avec une entrée par activité (Continuer, Campagne, Combat libre, Tutoriel, Mes héros, Règles, Options) et un écran par entrée (ticket #113).

## Pour une table de jeu
- [x] **Mode meneur** : une personne joue les monstres à la place de l'ordinateur (ticket #100). Livré (ticket #126) : le mode meneur dans la campagne.
- [x] **Éditeur de cartes et de monstres**, pour le contenu maison.
  - Livré (ticket #102) : les monstres maison. Créer, modifier, supprimer, image, et jouer ses monstres en combat libre (écran « Mes monstres » et « Combat libre »).
  - Livré (ticket #117) : les cartes maison (attaque, soin, sauvegarde), à cocher sur la fiche d'un héros (écran « Mes cartes »).
- [x] **Sauvegarde dans un fichier** (ticket #129) : exporter ses héros, ses cartes maison et ses monstres maison dans un fichier JSON, et les importer ailleurs (« Options »).

- [x] **Rencontres maison** (ticket #134) : enregistrer sous un nom la troupe de « Combat libre », la charger en un clic et la supprimer (« Mes rencontres »).
  - Livré (ticket #161) : chaque rencontre de « Mes rencontres » affiche « Difficulté pour ce groupe : … » pour le groupe prêt.
  - Livré (ticket #137) : les rencontres maison voyagent dans le fichier de sauvegarde (export et import).
  - Livré (ticket #143) : une rencontre garde son terrain (mode « Je choisis »), dans la sauvegarde et dans le fichier.
  - Livré (ticket #145) : « Renommer » une rencontre et la « Mettre à jour » avec la troupe et le terrain de « Combat libre » (avec confirmation).
  - Livré (ticket #147) : « Copier » une rencontre, la « Monter » et la « Descendre » ; l'ordre est gardé, y compris dans le fichier.
  - Livré (ticket #150) : « Jouer » lance le combat d'une rencontre en un clic, sans toucher à « Combat libre ».
  - Livré (ticket #156) : « Au hasard » dans « Mes rencontres » lance une de ses rencontres tirée au sort, jamais deux fois de suite la même.
  - Livré (tickets #166 et #170) : un menu « Difficulté » dans « Mes rencontres » n'affiche que les rencontres d'un niveau pour le groupe prêt, et « Au hasard » tire parmi elles ; rien n'est trié ni enregistré.
  - Livré (ticket #173) : un champ « Chercher » dans « Mes rencontres » ne garde que les rencontres dont le nom ou un monstre correspond, avec le niveau choisi ; « Au hasard » tire parmi elles ; rien n'est enregistré.
  - Livré (ticket #176) : un menu « Trier par » dans « Mes rencontres » range l'affichage par nom ou par difficulté ; l'ordre enregistré ne change pas et « Monter » et « Descendre » sont grisés pendant un tri.
  - Livré (ticket #178) : « Garder cet ordre » dans « Mes rencontres » enregistre le rangement par nom ou par difficulté comme nouvel ordre, après confirmation.
  - Livré (ticket #152) : « Garder cette rencontre » à l'écran de fin d'un combat libre : la troupe et le terrain qu'on vient de jouer (sans piège caché) sont enregistrés sous un nom.

## L'envie de rejouer
- [x] **Personnalisation du paquet** de chaque héros (ticket #120) : mettre de côté jusqu'à 3 cartes de classe et en prendre autant d'autres de la même classe, sur la fiche.
- [x] **Habillage** (ticket #123) : animations des coups et sons synthétisés (Web Audio, sans fichier audio), réglables dans « Options ».

## Des monstres plus fidèles au SRD
Choix du propriétaire (30 décembre 2026), à faire avant tout autre point.
- [x] **Des monstres plus fidèles au SRD** (terminé avec le ticket #240 : 0 monstre sur 331 garde une capacité notée dans `simplifie`) : 170 monstres sur 331 avaient au moins une capacité notée dans `simplifie`, que le jeu ne jouait pas. Chaque ticket ajoute une famille entière, pour les monstres convertis (`scripts/monstres.mjs`) et pour ceux de `src/moteur/monstres.ts`, et mesure l'équilibrage avant et après. Découpage, un ticket par ligne, dans cet ordre :
  1. **Les coups** (72 monstres touchés), en deux tickets :
     - frapper plus fort (ticket #196) : élan, attaque suivie d'un pouvoir, attaques avec avantage, monstres plus forts une fois blessés, déchaînement. Livré (ticket #196) : 35 monstres de plus se jouent comme dans le SRD, il en reste 135 avec une capacité notée dans `simplifie` ;
     - tenir et user : dégâts qui durent, proies avalées, étreinte, griffe, martèlement et ripostes. Livré (ticket #199) : 16 monstres de plus.
  2. **Ce qui affaiblit les héros** (38 monstres), en deux tickets :
     - vider la vie (ticket #198) : vie drainée, soins bloqués, PV maximum réduits. Livré (ticket #198) : 4 monstres de plus se jouent comme dans le SRD, il en reste 115 avec une capacité notée dans `simplifie` ;
     - diminuer : lenteur, coups affaiblis, puanteur, lycanthropie, corrosion. Livré (ticket #203) : 15 monstres de plus se jouent comme dans le SRD, il en reste 100 avec une capacité notée dans `simplifie` ; la famille « Ce qui affaiblit les héros » est livrée.
  3. **Les actions légendaires propres à chaque monstre** (30 monstres), au lieu de toujours répéter l'attaque principale. Livré (ticket #205) : les 30 ont leur liste ; 10 monstres de plus se jouent comme dans le SRD (il en reste 90 avec une capacité notée dans `simplifie`) ; seule la licorne garde une action non jouée.
  4. **La défense et les sorts** (49 monstres), en deux tickets :
     - jouer la défense, 1 sur 2 (ticket #209) : fuite agile (se cacher), esquive et absorption d'un élément. Livré (ticket #209) : 10 monstres de plus se jouent comme dans le SRD (251 sur 331), il en reste 80 avec une capacité notée dans `simplifie` ;
     - [x] jouer la défense, 2 sur 2 : nuages, ténèbres, pas brumeux, contresort, bénédiction. Livré (tickets #212 et #215) : le type de coup des armes, la division des gelées et les monstres qui ne craignent que le tranchant ou le perforant (#212) ; Bénédiction, Pas brumeux, Contresort, Ténèbres et nuage joués par les monstres (#215). 6 monstres de plus que le point 1 sur 2 se jouent comme dans le SRD (257 sur 331), il en reste 74 avec une capacité notée dans `simplifie` ; la ligne « La défense et les sorts » est livrée.
  5. **Les capacités uniques** qui restent (les têtes de l'hydre et la redirection du chef gobelin, entre autres), et celles qui n'ont pas d'usage dans ce combat, à retirer de `simplifie` avec leur raison :
     - [x] les sorts de protection et de soin, et les sorts sans usage. Livré (ticket #218) : Sanctuaire, Image miroir, Restaurations partielle et suprême, Dissipation de la magie, Dissipation du Mal et du Bien, Apaisement des émotions et Esprit impénétrable joués par les monstres ; neuf sorts retirés avec leur raison. 16 monstres de plus se jouent comme dans le SRD (273 sur 331), il en reste 58 avec une capacité notée dans `simplifie` ;
     - [x] les auras et les regards. Livré (ticket #221) : peur (Unnerving Gaze, Fear Aura, Vile Appearance), autorité du capitaine hobgobelin, babillage, ténèbres de la mante obscure et charme du vampire joués ; Aberrant Ground et Shriek retirés avec leur raison. 8 monstres de plus se jouent comme dans le SRD (281 sur 331), il en reste 50 avec une capacité notée dans `simplifie` ;
     - [x] les réactions et les défenses propres à un monstre, et les formes sans usage. Livré (ticket #226) : Redirect Attack (chef gobelin), Deflect Missile (géant de pierre) et Reflective Carapace (tarrasque) joués ; Shapechange (12 monstres), Major Image (6), Mucus Cloud, Ink Cloud et Deathless Agility retirés avec leur raison. 24 monstres de plus se jouent comme dans le SRD (305 sur 331), il en reste 26 avec une capacité notée dans `simplifie` ;
     - [x] les monstres qui font venir d'autres monstres ou se nourrissent des héros tombés. Livré (ticket #229) : Loathsome Limbs (troll), Create Specter (âme-en-peine), Animate Trees (tréant), Consume Life et Vanish (feu follet) joués ; Troll Spawn et Ephemeral retirés avec leur raison. 5 monstres de plus se jouent comme dans le SRD (310 sur 331), il en reste 21 avec une capacité notée dans `simplifie` ;
     - [x] les petits traits. Livré (ticket #231) : Blurred Form (méphite de vapeur), Aversion to Fire (golem de chair), War Cry (géant du givre), Adhesive (mimique) et Protection (gardien animé) joués ; Confer Fire Resistance et Draconic Origin retirés avec leur raison. 7 monstres de plus se jouent comme dans le SRD (317 sur 331), il en reste 14 avec une capacité notée dans `simplifie` ;
     - [x] la poursuite, l'ingéniosité, l'élan, le tourbillon de sable et le bouclier de la licorne. Livré (ticket #235) : Pursuit (nalfeshnee), Burst of Ingenuity (sphinx des merveilles), Shadow Stealth (ombre), Charge (allosaure, sanglier-garou), Whirlwind of Sand (seigneur momie) et Shimmering Shield (licorne) joués ; Hit Point maximum, Drain et Fire Form retirés avec leur raison. 11 monstres de plus se jouent comme dans le SRD (328 sur 331), il en reste 3 avec une capacité notée dans `simplifie` ;
     - [x] les trois dernières capacités : les antennes du rouilleur (Antennae, Reflexive Antennae, Multiattack), les têtes de l'hydre (Multiple Heads, Reactive Heads) et la Possession du fantôme. Livré (ticket #240) : les trois se jouent ; Destroy Metal et Iron Scent restent sans usage (ni objets posés ni recherche). Les 331 monstres se jouent comme dans le SRD, il en reste 0 avec une capacité notée dans `simplifie` : le plan est terminé.

## À décider par le propriétaire avant tout ticket
- **Créer ses propres campagnes** : écrire une campagne maison et la jouer comme les autres, copier une histoire écrite, et donner ses campagnes dans le fichier d'« Options ». Mis de côté le 30 décembre 2026 : l'éditeur est déjà écrit dans la PR #195, à reprendre si le propriétaire le demande.
- **Lien avec un bot Discord** : récupérer les personnages, renvoyer PV et sorts restants après le combat.

## Écarté par le propriétaire
- **Multijoueur en ligne** : fait puis retiré à sa demande (28 décembre 2026). Ne pas le proposer, sous aucune forme.

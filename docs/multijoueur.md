# Jouer à plusieurs en ligne

État : « Jouer à plusieurs » est au menu. Il marche dans la page claude.ai du jeu, entre personnes invitées sur cette page. Ailleurs, l'écran dit qu'il n'est pas disponible et le reste du jeu marche seul.

## Cadrage
Une partie privée entre amis. Chacun vient avec un ou plusieurs de ses héros (quatre en tout) et joue sur son appareil. Les monstres sont joués par l'ordinateur ou par l'un des joueurs, le meneur.

Hypothèses, à confirmer par le propriétaire : pas de duel entre joueurs, pas de parties avec des inconnus, donc ni compte, ni classement, ni modération ; combat libre d'abord, la campagne ensuite.

## Règles d'une partie à plusieurs
1. Celui qui crée la partie est l'hôte. Il choisit la rencontre et le meneur, et lance le combat. Cinq joueurs au plus.
2. Un joueur ne joue que ses héros. Tous jouent en même temps, dans l'ordre qu'ils veulent, comme autour d'un seul écran.
3. La manche finit quand chaque joueur qui a un héros debout a dit « j'ai fini ». Rejouer une carte retire son accord. L'hôte peut finir sans attendre.
4. Un coup à parer est proposé aux joueurs dont un héros peut réagir. Il passe quand tous ont laissé passer. Une réponse arrivée trop tard est refusée : elle ne vaut jamais pour le coup suivant.
5. Un joueur coupé est remplacé par l'hôte (héros et monstres). En revenant depuis le même appareil, il retrouve sa place et le combat au point où il en est. On ne rejoint pas un combat commencé.
6. La page de l'hôte doit rester ouverte. S'il la recharge, la partie reprend où elle en était et les autres y reviennent seuls, s'il revient dans les trois minutes.
7. À la fin, chacun retrouve sur ses fiches les PV, les sorts et les objets restants de ses héros. Un combat arrêté par l'hôte ne change aucune fiche.
8. Les cartes maison des joueurs et les monstres maison de l'hôte viennent avec eux. Deux cartes différentes du même nom : seule celle du premier joueur est gardée.

## Conception
Le moteur est pur et son hasard vient d'une graine : les mêmes actions donnent la même partie partout. On n'envoie donc jamais l'état du combat, seulement son départ puis chaque action. Les messages sont courts, chaque appareil anime le combat lui-même, et rien de reçu ne devient l'état du jeu sans passer par le moteur.

- `canal.ts` : un canal transporte des textes entre deux joueurs. Seule pièce à écrire pour changer de moyen de connexion.
- `salle.ts` : chez l'hôte. Vérifie chaque demande (droits, puis `motifRefus`), donne l'ordre des actions, compte les « j'ai fini », gère les absents.
- `poste.ts` : chez chaque joueur, hôte compris. Envoie ses demandes, rejoue les actions reçues, redemande ce qui manque.
- `messages.ts` : les messages et leur lecture prudente. Fiches, cartes, monstres et terrain passent par les mêmes contrôles que la sauvegarde. `PROTOCOLE` augmente à chaque changement de message.
- `table.ts` : la connexion, par-dessus le canal `room` de claude.ai. Ses messages vont à tous, sont limités à 4 Kio et peuvent se perdre : le fichier les découpe, les numérote, les confirme et les renvoie. Les parties ouvertes sont annoncées dans la présence des visiteurs.
- `src/ui/multi.ts` : entrer, sortir, revenir après une coupure, garder la salle de l'hôte, dire à l'écran de combat qui joue quoi. `src/ui/salon.ts` : l'écran. `src/ui/textes-multi.ts` : les textes.

Une empreinte de la partie suit chaque action. Un appareil qui n'a pas la même (page restée sur une ancienne version) s'arrête et le dit, au lieu de jouer un autre combat.

**Limite acceptée entre amis** : chaque appareil connaît la graine, donc un joueur qui sait programmer pourrait prévoir les tirages ou lire les mains. Il ne peut pas jouer à la place d'un autre.

## Relier les joueurs
Choix du propriétaire (décembre 2026) : rester dans claude.ai. Le jeu reste privé et rien n'est à payer ; chaque joueur a un compte Claude et doit être invité sur la page avec le rôle Contributeur. Une page claude.ai ne peut ni ouvrir une connexion vers l'extérieur, ni utiliser WebRTC : `room` est son seul canal.

L'artefact doit déclarer `{"downloads":{},"room":{"topics":{"jeu":"interact"}}}`. Publier une nouvelle version recharge la page de tous : à éviter pendant une partie.

Pour changer un jour de moyen de connexion (page publique, relais), seul `table.ts` est à remplacer : le reste ne connaît que `canal.ts`.

## Ce qui manque
1. La campagne à plusieurs.
2. Les images des héros des autres joueurs.
3. Un vrai essai dans claude.ai avec plusieurs comptes.

## Tests
`tests/reseau.test.ts` : combats entiers à trois postes, droits, réactions, meneur, coupures, contenu maison, messages abîmés. `tests/table.test.ts` : la connexion avec un faux `room` qui perd des messages, et le rechargement de l'hôte. Les écrans ont été essayés dans Chromium avec trois pages reliées par un faux `room` qui perd 8 % des messages, dont un téléphone de 360 × 660 et un de 740 × 330 simulés.

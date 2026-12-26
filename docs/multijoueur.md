# Multijoueur en ligne : architecture et fondations

État : les règles d'une partie à plusieurs et la connexion entre appareils existent et sont testées (`src/reseau/`). **Aucun écran ne s'en sert encore** : le jeu n'a pas changé pour le joueur.

## Cadrage
Une partie privée entre amis. Chacun vient avec un ou plusieurs de ses héros (quatre en tout) et joue sur son appareil. Les monstres sont joués par l'ordinateur ou par l'un des joueurs, le meneur.

Hypothèses, à confirmer par le propriétaire : pas de duel entre joueurs, pas de parties avec des inconnus, donc ni compte, ni classement, ni modération ; combat libre d'abord, la campagne ensuite.

## Règles d'une partie à plusieurs
1. Celui qui crée la partie est l'hôte. Il choisit la rencontre et le meneur, et lance le combat. Cinq joueurs au plus.
2. Un joueur ne joue que ses héros. Tous jouent en même temps, dans l'ordre qu'ils veulent, comme autour d'un seul écran.
3. La manche finit quand chaque joueur qui a un héros debout a dit « j'ai fini ». Rejouer une carte retire son accord. L'hôte peut finir sans attendre.
4. Un coup à parer est proposé aux joueurs dont un héros peut réagir. Il passe quand tous ont laissé passer. Une réponse arrivée trop tard est refusée : elle ne vaut jamais pour le coup suivant.
5. Un joueur coupé est remplacé par l'hôte (héros et monstres). En revenant depuis le même appareil, il retrouve sa place et le combat au point où il en est. On ne rejoint pas un combat commencé.
6. Si l'hôte ferme sa page, la partie s'arrête (voir « Ce qui manque »).
7. Les cartes maison des joueurs et les monstres maison de l'hôte viennent avec eux. Deux cartes différentes du même nom : seule celle du premier joueur est gardée.

## Conception
Le moteur est pur et son hasard vient d'une graine : les mêmes actions donnent la même partie partout. On n'envoie donc jamais l'état du combat, seulement son départ puis chaque action. Les messages sont courts, chaque appareil anime le combat lui-même, et rien de reçu ne devient l'état du jeu sans passer par le moteur.

- `canal.ts` : un canal transporte des textes entre deux joueurs. Seule pièce à écrire pour changer de moyen de connexion.
- `salle.ts` : chez l'hôte. Vérifie chaque demande (droits, puis `motifRefus`), donne l'ordre des actions, compte les « j'ai fini », gère les absents.
- `poste.ts` : chez chaque joueur, hôte compris. Envoie ses demandes, rejoue les actions reçues, redemande ce qui manque.
- `messages.ts` : les messages et leur lecture prudente. Fiches, cartes, monstres et terrain passent par les mêmes contrôles que la sauvegarde. `PROTOCOLE` augmente à chaque changement de message.
- `direct.ts` : connexion directe entre navigateurs (WebRTC), avec deux codes à s'échanger.

Une empreinte de la partie suit chaque action. Un appareil qui n'a pas la même (page restée sur une ancienne version) s'arrête et le dit, au lieu de jouer un autre combat.

**Limite acceptée entre amis** : chaque appareil connaît la graine, donc un joueur qui sait programmer pourrait prévoir les tirages ou lire les mains. Il ne peut pas jouer à la place d'un autre.

## Relier les joueurs : les choix possibles

| | Page publique et connexion directe | Petit relais Cloudflare | Page claude.ai |
|---|---|---|---|
| Coût | gratuit | gratuit dans les limites de l'offre | compris |
| Compte à ouvrir | aucun | un, par le propriétaire | un compte Claude invité par joueur |
| Fiabilité | échoue sur certains réseaux (entreprise, parfois mobile) | bonne partout | non essayée |
| À écrire | un rendez-vous, pour remplacer les codes par un lien | le relais | un canal |

- La version jouable sur claude.ai ne peut ni ouvrir une connexion WebSocket vers l'extérieur, ni utiliser WebRTC. Elle a son propre canal entre visiteurs (`room`), réservé aux personnes de l'organisation et à ses invités.
- La connexion directe veut donc une page ailleurs, par exemple GitHub Pages, déjà actif sur ce dépôt. Le jeu y serait public.
- Hors d'un même réseau, elle demande un serveur STUN (il en existe de publics et gratuits). Derrière certains réseaux il faut aussi un relais TURN : c'est là qu'elle échoue sans lui.
- Offre gratuite de Cloudflare, relevée en décembre 2026 : 100 000 requêtes par jour pour les Durable Objects, 20 messages reçus comptant pour une requête. Un combat en envoie quelques centaines. Au-delà, le service refuse. Source : <https://developers.cloudflare.com/durable-objects/platform/pricing/>.

Conseil : commencer par la page publique et la connexion directe, et n'ajouter le relais que si des amis n'arrivent pas à se connecter. Le reste du code ne change pas.

## Ce qui manque
1. Le moyen de connexion choisi, et le lien d'invitation.
2. Les écrans : créer ou rejoindre une partie, le salon (joueurs, héros, meneur, rencontre), puis dans le combat « j'ai fini », « on attend… », les absents, et le clavier. En français et en anglais, y compris les refus `reseau.…`.
3. Le retour des PV et des sorts sur les fiches de chaque joueur (`Salon.heros` relie chaque héros à sa fiche).
4. En quittant : remettre les cartes et monstres maison du joueur dans le moteur.
5. Garder la partie de l'hôte pour qu'il puisse recharger sa page.
6. La campagne à plusieurs, les images des joueurs.

## Tests
`tests/reseau.test.ts` : combats entiers à trois postes, droits, réactions, meneur, coupures, messages perdus, contenu maison, messages abîmés. La connexion directe a été essayée à la main avec trois pages dans deux navigateurs Chromium du même ordinateur, dont un joueur qui recharge sa page en plein combat ; pas encore entre deux réseaux différents, ni sur téléphone.

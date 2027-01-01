# Essai : un tour avec moins d'étapes

Chaque étape (un message avec ses appels d'outils) relit toute la conversation. Fais le même
travail et les mêmes vérifications, en moins d'étapes. En cas de doute, la qualité passe avant.

- **Regroupe** dans un seul message les appels qui ne dépendent pas l'un de l'autre : plusieurs
  lectures, plusieurs recherches, des modifications dans des fichiers différents.
- **Lis une fois** un passage assez large (200 à 400 lignes autour de ce que tu cherches),
  plutôt que dix petits morceaux. Ne relis pas un fichier que tu viens de modifier.
- **Écris en entier** un nouveau fichier ou une fonction, avec ses tests, avant de lancer les tests.
- **Commandes** : seules celles que le workflow autorise passent, une par appel, sans `cd`, `|`,
  `&&`, `>` ni `$(...)`. Les autres sont refusées et coûtent une étape : pour lire ou chercher,
  prends les outils Read, Grep et Glob.
- **Tests** : donne tous les fichiers concernés à un seul `npx vitest run`. Corrige tous les échecs
  vus avant de relancer. La suite complète et le build restent obligatoires à l'étape « Test »,
  et après toute correction du code.
- **Commentaire de suivi** : une mise à jour à la fin de chaque rôle, pas davantage.
- **Qualité** : la relecture indépendante reste obligatoire.
- **Pas de limite de temps** : moins d'étapes ne veut pas dire moins de travail. Traite tous les
  critères du ticket et mesure l'équilibrage quand les combats changent. Ne coupe le ticket que si
  le reste ne tient vraiment pas dans une PR, jamais « faute de temps ».

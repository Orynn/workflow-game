# Lames et destin

Jeu vidéo de combat à cartes, compatible 5E : il remplace les combats aux dés de votre partie de jeu de rôle. On importe les feuilles de personnage en PDF (export D&D Beyond ou feuille remplissable) ou on crée ses héros dans le jeu, on choisit les monstres, et les PV et sorts restants reviennent sur les fiches à la fin.

« Lames et destin » est un titre de travail.

## Jouer

```sh
npm install
npm run dev      # version de développement
npm run build    # produit dist/index.html, un seul fichier jouable hors ligne, et dist-pages/, la version web plus légère à ouvrir
```

Chaque exécution de la CI fournit aussi ce fichier (artefact « jeu »).

## Contribuer

- Règles et architecture : [docs/combat-cartes.md](docs/combat-cartes.md)
- Cartes de classe : `src/moteur/cartes.ts` et `cartes-classes.ts` ; espèces, historiques et dons : `src/moteur/origines.ts` ; armes et objets : `src/moteur/armes.ts` et `objets.ts` ; sorts : `src/moteur/sorts.ts` ; monstres et rencontres : `src/moteur/monstres.ts`
- `npm test` : tests du moteur et parties complètes simulées
- `npm run equilibrage` : taux de victoire d'un joueur automatique sur chaque rencontre
- `npm run monstres` : reconvertit les monstres du SRD
- `python scripts/srd-texte.py <PDF français> <PDF anglais>` : extrait à nouveau le texte du SRD (voir l'en-tête du script)
- `npm run icones` : à relancer après l'ajout d'une icône

## Équipe d'agents

Un ticket du propriétaire étiqueté `agents` lance l'équipe d'agents, qui ouvre une PR. Quand une PR de Claude est fusionnée, le ticket suivant s'ouvre tout seul, choisi dans [docs/evolutions.md](docs/evolutions.md), et l'équipe le traite. Pendant ce temps, un agent choisit, cadre et conçoit déjà le ticket d'après (étiquette `agents-prepare`) : l'équipe le prend à la fusion suivante, après avoir vérifié qu'il est encore juste. Un seul ticket est réalisé à la fois. Le nombre de tours n'est pas limité ; si la limite d'usage de l'abonnement Claude est atteinte, le ticket attend et repart tout seul plus tard. Pour refuser un ticket préparé, il suffit de le fermer ; pour le changer, de modifier son texte.

Le tableau [docs/suivi/index.html](docs/suivi/index.html) montre l'avancement en direct : l'étape de l'équipe, les tickets et PR ouverts, le ticket en préparation ou déjà prêt, la suite prévue et ce qui est livré. Il s'ouvre dans un navigateur, sans installation, et lit les données publiques de GitHub.

L'[application Claude](https://github.com/apps/claude) doit être installée sur ce dépôt. Dans Settings > Secrets and variables > Actions :
- secret `CLAUDE_CODE_OAUTH_TOKEN` (obligatoire) : créé avec `claude setup-token` ;
- variable `AGENTS_AUTO_LABEL` = `false` : les tickets s'ouvrent encore, mais sans lancer l'équipe, et rien n'est préparé d'avance ;
- variable `AGENTS_MAX_TOURS_5H` (facultative) : nombre de tours permis par tranche de 5 heures. Étiqueter soi-même un ticket passe outre, et les préparations ne comptent pas.

Si la chaîne s'arrête, un commentaire le dit sur la PR ou le ticket. Pour la relancer : Actions > Ticket suivant > Run workflow, avec le numéro de la dernière PR fusionnée. GitHub coupe la reprise horaire d'un dépôt public après 60 jours sans activité ; elle se réactive dans Actions.

Les tickets, étiquettes et commentaires des autres personnes ne lancent rien et ne sont pas lus par les agents.

## Licences des contenus

Cette œuvre inclut du matériel issu du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the Coast LLC, disponible à l'adresse https://www.dndbeyond.com/srd. Le SRD 5.2.1 est régi par la Licence Creative Commons Attribution 4.0 International, disponible à l'adresse https://creativecommons.org/licenses/by/4.0/legalcode. Les règles ont été adaptées en jeu de cartes.

Icônes : [game-icons.net](https://game-icons.net), licence [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Polices Metamorphous et Alegreya Sans : licence SIL OFL 1.1. Lecture des PDF : [pdf.js](https://mozilla.github.io/pdf.js/), licence Apache 2.0.

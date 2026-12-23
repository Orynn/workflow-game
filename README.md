# Lames et destin

Jeu vidéo de combat à cartes, compatible 5E : il remplace les combats aux dés de votre partie de jeu de rôle. On importe les feuilles de personnage en PDF (export D&D Beyond ou feuille remplissable) ou on les recopie, on choisit les monstres, et les PV et sorts restants reviennent sur les fiches à la fin.

« Lames et destin » est un titre de travail.

## Jouer

```sh
npm install
npm run dev      # version de développement
npm run build    # produit dist/index.html, un seul fichier jouable hors ligne
```

Chaque exécution de la CI fournit aussi ce fichier (artefact « jeu »).

## Contribuer

- Règles et architecture : [docs/combat-cartes.md](docs/combat-cartes.md)
- Cartes de classe : `src/moteur/cartes.ts` et `cartes-classes.ts` ; espèces, historiques et dons : `src/moteur/origines.ts` ; armes et objets : `src/moteur/armes.ts` et `objets.ts` ; sorts : `src/moteur/sorts.ts` ; monstres et rencontres : `src/moteur/monstres.ts`
- `npm test` : tests du moteur et parties complètes simulées
- `npm run equilibrage` : taux de victoire d'un joueur automatique sur chaque rencontre
- `npm run monstres -- <données>` : reconvertit les monstres du SRD
- `python scripts/srd-texte.py <PDF>` : extrait à nouveau le texte français du SRD (voir l'en-tête du script)
- `npm run icones` : à relancer après l'ajout d'une icône

## Licences des contenus

Cette œuvre inclut du matériel issu du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the Coast LLC, disponible à l'adresse https://www.dndbeyond.com/srd. Le SRD 5.2.1 est régi par la Licence Creative Commons Attribution 4.0 International, disponible à l'adresse https://creativecommons.org/licenses/by/4.0/legalcode. Les règles ont été adaptées en jeu de cartes.

Icônes : [game-icons.net](https://game-icons.net), licence [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Polices Grenze Gotisch et Alegreya Sans : licence SIL OFL 1.1. Lecture des PDF : [pdf.js](https://mozilla.github.io/pdf.js/), licence Apache 2.0.

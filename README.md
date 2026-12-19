# Analyse échecs

Appli Android (application web installable) qui importe vos parties Chess.com et les analyse avec Stockfish, directement sur le téléphone.

- Import de toutes les parties terminées depuis la création du compte (API publique de Chess.com, pseudo seulement).
- Analyse coup par coup des deux joueurs : imprécisions, erreurs, gaffes, avec une phrase d’explication et le meilleur coup.
- Revue de chaque partie : échiquier, navigation coup par coup, « Moments clés ».
- Bilan des ouvertures par couleur, avec accès aux parties de chaque ouverture.
- Progression sur 1 semaine, 1 mois, 3 mois ou 12 mois : Elo, précision, gaffes, résultats selon l’écart d’Elo, conseils.
- Données gardées uniquement sur le téléphone ; export et import d’une sauvegarde.

## Installer sur Android

1. Ouvrir l’adresse GitHub Pages du dépôt dans Chrome.
2. Menu ⋮ → « Ajouter à l’écran d’accueil » (ou « Installer l’application »).
3. Saisir son pseudo Chess.com au premier lancement.

## Méthode d’analyse

Stockfish évalue chaque position. L’évaluation est convertie en chances de gain avec la formule publique de Lichess (`50 + 50 × (2 / (1 + e^(−0,00368208 × cp)) − 1)`), recodée dans l’appli : Lichess n’est jamais contacté. Un coup est classé selon la baisse des chances de gain de celui qui le joue : imprécision à partir de 10 points, erreur à partir de 20, gaffe à partir de 30 (réglable).

## Développement

```bash
npm install
npm run dev     # serveur local
npm test        # tests (Stockfish lancé dans Node)
npm run build   # version de production dans dist/
```

Pile : React, TypeScript, Vite, vite-plugin-pwa, chess.js, Dexie (IndexedDB), Stockfish.js (WASM). La mise en ligne sur GitHub Pages est faite par `.github/workflows/pages.yml` à chaque envoi sur `main`.

## Licences

- Code de l’appli : GPL version 3 ou ultérieure (voir `LICENSE`).
- Stockfish et Stockfish.js : GPL version 3 (`public/stockfish/COPYING.txt`).
- Pièces « cburnett » (Colin M.L. Burnett) issues de Lichess : GPLv2+ / CC BY-SA 3.0.
- Données de parties : API publique de Chess.com. Cette appli n’est pas liée à Chess.com.

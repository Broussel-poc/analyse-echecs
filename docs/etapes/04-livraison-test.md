# Étape 4 – Livraison et test

**Statut** : en cours. Version 1 développée le 2026-12-19, en ligne, en test par Bruno.

## Objectif
Développer la version 1, la mettre en ligne et la faire tester par Bruno sur ses vraies parties.

## Travaux prévus
- Développement de l'appli selon l'architecture et les maquettes validées.
- Tests automatiques sur des parties d'exemple.
- Mise en ligne sur GitHub Pages.
- Guide d'installation simple sur Android (ajout à l'écran d'accueil).
- Recette avec Bruno à partir des critères de validation du cadrage.

## Réalisé (2026-12-19)
- Dépôt GitHub : Broussel-poc/analyse-echecs, public depuis le 2026-12-19.
- Appli en ligne depuis le 2026-12-19 : https://broussel-poc.github.io/analyse-echecs/ (GitHub Pages, source GitHub Actions).
- Appli : React + TypeScript + Vite + vite-plugin-pwa, chess.js, Dexie, Stockfish.js 19 lite (WASM, un seul fil). Échiquier maison (composant Board) au lieu de Chessground : affichage seul, plus léger.
- Écrans : Mes parties, revue de partie (Moments clés mes coups / adversaire), Mes ouvertures + parties d'une ouverture, Ma progression (1 sem. / 1 mois / 3 mois / 12 mois), Réglages (pseudo, seuils, temps d'analyse, sauvegarde), accueil.
- Tests automatiques (vitest) : formule des chances de gain, conversion Chess.com, analyse Stockfish réelle dans Node.
- Essai dans Chrome (taille téléphone) avec les 97 parties de décembre 2026 de Bruno : import, analyse, tous les écrans OK.
- Requêtes Chess.com espacées (0,6 s entre deux mois) : un import trop rapide est bloqué par Chess.com (constaté depuis le serveur de développement).
- Mise en ligne : workflow .github/workflows/pages.yml (tests + build + déploiement à chaque envoi sur main).

## Prérequis
- Compte GitHub relié (https://claude.ai/connect-github).

## Suivi des retours de test
| Date | Retour de Bruno | Correction | Statut |
|------|-----------------|------------|--------|
| 2026-12-19 | « failed to fetch » à la saisie du pseudo (faute de frappe Brun0Rousel) | Message d'erreur clair en français si Chess.com est injoignable | Corrigé : import OK avec Brun0Roussel |
| 2026-12-19 | Écran de la partie : titre trop long et menu du bas encombrants ; « chances de gain » peu clair ; barre d'avantage ; temps de jeu ; fin de partie | Bandeau court (date · ouverture, fin de partie), menu masqué ; évaluation en pions et en mots (« net avantage aux Noirs (−1,7) ») ; barre d'avantage à gauche de l'échiquier ; pendules des 2 joueurs + temps pris par coup ; fin de partie (mat, abandon, au temps, pat, nulle…) | Corrigé, à vérifier par Bruno |

## Validation
- [ ] Version 1 acceptée par Bruno (date : …)

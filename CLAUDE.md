# CLAUDE.md – Appli d'analyse de parties Chess.com

## Projet
Application Android (web installable) qui importe les parties Chess.com de Bruno,
les analyse avec Stockfish et suit sa progression dans le temps.
Utilisateur unique : Bruno, compte Chess.com gratuit, ne programme pas.

## Règles de travail
- Répondre et documenter en **français**.
- Claude fait tout le développement ; Bruno valide.
- Travail en 4 étapes. **Ne jamais commencer l'étape suivante sans la validation explicite de Bruno.**
- À chaque étape : lire le fichier de contexte de l'étape, le tenir à jour (décisions, livrables, statut).
- Expliquer les choix en termes simples, sans jargon inutile.
- Projet 100 % gratuit : aucun service payant, aucun abonnement.

## Étapes et fichiers de contexte
| # | Étape | Fichier | Statut |
|---|-------|---------|--------|
| 1 | Cadrage | [docs/etapes/01-cadrage.md](docs/etapes/01-cadrage.md) | Validé le 2026-12-12 |
| 2 | Architecture | [docs/etapes/02-architecture.md](docs/etapes/02-architecture.md) | Validé le 2026-12-19 |
| 3 | Design de l'interface | [docs/etapes/03-design-ui.md](docs/etapes/03-design-ui.md) | Validé le 2026-12-19 |
| 4 | Livraison et test | [docs/etapes/04-livraison-test.md](docs/etapes/04-livraison-test.md) | En cours (v1 développée le 2026-12-19, en test) |

Mettre à jour la colonne Statut à chaque changement.

## Choix techniques (validés le 2026-12-19)
- Application web installable (PWA) sur Android, sans Play Store : React + TypeScript + Vite.
- chess.js (règles, PGN) ; Chessground (échiquier).
- Parties récupérées via l'API publique gratuite de Chess.com (`api.chess.com/pub/...`), sans mot de passe.
- Stockfish 19 lite single-threaded (WASM, ~1,7 Mo) dans un Web Worker (GitHub Pages ne permet pas les en-têtes COOP/COEP du multi-thread).
- Classement des coups par baisse de chances de gain (seuils 10/20/30 points par défaut, formule publique Lichess recodée localement, seuils réglables dans les paramètres).
- Données stockées localement sur le téléphone (IndexedDB via Dexie), export de sauvegarde.
- Code sur GitHub (dépôt public, licence GPL), hébergement gratuit GitHub Pages.

## Garde-fous
- Analyse des parties **terminées** uniquement : aucune aide pendant une partie en cours (triche, interdit par Chess.com).
- Respecter les limites de l'API Chess.com (requêtes séquentielles, User-Agent générique).

## Prérequis encore ouverts
- Relier un compte GitHub (https://claude.ai/connect-github) avant la livraison.
- Autoriser `api.chess.com` dans le réseau de l'environnement cloud pour tester sur de vraies parties.

## Documents
- Cadrage : https://claude.ai/artifact/WV2s7F1TakWGUHL8Nbg2dL
- Architecture : https://claude.ai/artifact/CHbjcpQcG3ErWbG2mTiZL3
- Maquettes (validées) : https://claude.ai/artifact/X9LspDfHbqhJrWuhFM5GrC ; sources dans maquettes/ (pièces cburnett, échiquier vert #739552 / crème #EBECD0)

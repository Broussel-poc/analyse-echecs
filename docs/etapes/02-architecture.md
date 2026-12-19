# Étape 2 – Architecture

**Statut** : validé par Bruno le 2026-12-19.
**Livrable** : https://claude.ai/artifact/CHbjcpQcG3ErWbG2mTiZL3 (document de référence ; en cas d'écart, il fait foi).

## Résumé
PWA 100 % côté téléphone : pas de serveur, pas de compte, aucun coût.

| Brique | Choix |
|---|---|
| Appli | PWA React + TypeScript + Vite |
| Parties | API publique Chess.com (archives mensuelles, PGN) |
| Règles | chess.js |
| Échiquier | Chessground |
| Moteur | Stockfish 19 lite single-threaded (WASM ~1,7 Mo) dans un Web Worker |
| Stockage | IndexedDB via Dexie, export de sauvegarde |
| Graphiques | bibliothèque légère, choisie à l'étape design |
| Hébergement | dépôt GitHub public + GitHub Pages |

## Parcours d'une partie
1. Import : liste des mois, téléchargement des mois manquants (mois en cours toujours relu).
2. Lecture : décodage PGN (coups, résultat, cadence, couleur, Elo des deux joueurs, ouverture Chess.com) et stockage.
3. Statistiques immédiates sur tout l'historique (résultats, cadences, ouvertures, niveau Elo).
4. Analyse moteur en file d'attente : 3 derniers mois d'abord, partie ouverte en priorité.
5. Classement des coups des deux joueurs + explication (aucun surcoût : toutes les positions sont déjà évaluées), résultat enregistré.
6. Bilan recalculé : précision, erreurs par phase, ouvertures, recommandations.

## Méthode d'analyse
- Catégories par baisse de chances de gain : <10 bon, 10–20 imprécision, 20–30 erreur, ≥30 gaffe.
- ~0,5 s par position par défaut (à ajuster en test).
- Précision 0–100 par partie (principe Lichess / Chess.com, pas identique).
- Explications par règles simples (pièce en prise, mat manqué, échange perdant…).
- Ouvertures : nom Chess.com, séparées Blancs / Noirs, erreurs des 12 premiers coups.
- Niveau Elo : groupes selon l'écart avec l'adversaire (≥ +100, ±100, ≤ −100) ; résultats, précision Bruno et adversaire.
- Recommandations : 3 à 5 motifs les plus fréquents sur les 50 dernières parties analysées.

## Alternatives écartées
Appli native Play Store (25 $, plus lourd) ; serveur d'analyse (coût) ; Stockfish complet ou multi-thread
(trop lourd ; COOP/COEP impossibles sur GitHub Pages).

## Points à valider par Bruno
- [x] PWA plutôt que Play Store (validé 2026-12-19)
- [x] Données sur le téléphone seulement + export (validé 2026-12-19)
- [x] Dépôt GitHub public sur le compte personnel de Bruno, licence GPL (validé 2026-12-19)
- [x] Seuils 10/20/30 par défaut, **réglables dans les paramètres de l'appli** (validé 2026-12-19)

## Prérequis
- Accès réseau à `api.chess.com` dans l'environnement cloud (tests sur vraies parties).
- Compte GitHub relié (au plus tard pour la livraison).

## Validation
- [x] Architecture validée par Bruno (date : 2026-12-19)

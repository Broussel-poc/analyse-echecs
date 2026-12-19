# Étape 1 – Cadrage

**Statut** : validé par Bruno le 2026-12-12.
**Livrable** : https://claude.ai/artifact/WV2s7F1TakWGUHL8Nbg2dL (document de référence ; en cas d'écart, il fait foi).

## Objectif
Aider Bruno à progresser en analysant automatiquement ses parties Chess.com (compte gratuit)
et en faisant le bilan de son jeu dans la durée.

## Fonctionnalités version 1
- Import de tout l'historique des parties terminées (depuis la création du compte) à partir du pseudo, puis des nouvelles parties à chaque ouverture.
- Relecture coup par coup de toute la partie.
- Analyse de chaque coup de Bruno **et de son adversaire** (bon, imprécision, erreur, gaffe) avec le meilleur coup : 3 derniers mois d'abord, puis le reste au fil de l'eau ou à l'ouverture d'une partie.
- Explication simple de chaque erreur.
- Bilan des ouvertures (Blancs / Noirs) : nombre de parties, taux de victoire, erreurs fréquentes.
- Statistiques de progression : précision, gaffes, résultats par cadence, évolution.
- Statistiques par niveau Elo : évolution de l'Elo par cadence ; résultats et précision selon l'écart d'Elo avec l'adversaire (plus fort / même niveau / plus faible) ; précision de Bruno vs adversaires.
- 3 à 5 recommandations prioritaires.
- Historique conservé sur le téléphone.

## Versions suivantes
Exercices tirés de ses erreurs, comparaison avec la théorie des ouvertures, gestion du temps,
filtres avancés (par adversaire, par période), sauvegarde hors téléphone.

## Hors périmètre
Aide pendant une partie en cours, iPhone, plusieurs utilisateurs, Lichess.

## Risques principaux
Analyse lente sur téléphone ; changement de l'API Chess.com (secours : import PGN) ;
perte des données du navigateur (secours : export de sauvegarde).

## Critères de validation de la v1
Installation sur l'écran d'accueil ; import automatique ; relecture avec erreurs des deux joueurs signalées ;
bilan des ouvertures ; évolution de la précision et résultats selon l'écart d'Elo ; au moins 3 recommandations ; historique persistant.

## Décisions de Bruno
- 2026-12-12 : besoins exprimés (analyse, ouvertures, recommandations, relecture, statistiques).
- 2026-12-12 : pas de préférence native / web ; méthode en 4 étapes validées.
- 2026-12-12 (ajout après validation) : analyse aussi des coups de l'adversaire ; statistiques par niveau Elo.
- 2026-12-12 : import de tout l'historique ; analyse moteur prioritaire sur les 3 derniers mois.

## Validation
- [x] Cadrage validé par Bruno (date : 2026-12-12)

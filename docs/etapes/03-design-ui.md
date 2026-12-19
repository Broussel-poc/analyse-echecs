# Étape 3 – Design de l'interface

**Statut** : validé par Bruno le 2026-12-19.
**Livrable** : https://claude.ai/artifact/X9LspDfHbqhJrWuhFM5GrC (copie des sources : `maquettes/`).

## Objectif
Montrer à Bruno des maquettes cliquables des écrans principaux et les corriger avec lui avant tout développement.

## Écrans prévus
- Accueil / saisie du pseudo et import.
- Mes parties : liste compacte (pastille V/N/D ; date + heure ; ouverture · cadence ; précision à droite, « … » si pas encore analysée), au moins 10 parties visibles.
- Relecture d'une partie : échiquier, navigation coup par coup, erreurs des deux joueurs signalées, meilleur coup, explication.
- Bilan des ouvertures, avec lien vers les parties de chaque ouverture.
- Parties d'une ouverture : résumé, filtre par résultat, liste des parties.
- Tableau de bord des statistiques (dont niveau Elo) et recommandations.
- Paramètres : pseudo, seuils de classement des coups, temps d'analyse, export / import de sauvegarde.

## Principes
- Pensé pour un écran de téléphone, utilisable d'une main.
- Interface en français, vocabulaire d'échecs courant.
- Couleurs claires pour les catégories de coups (bon, imprécision, erreur, gaffe).

## Choix de design (proposés)
- Fond clair #F7F6F2, accent vert profond #1D6B57, police Inter.
- Catégories : imprécision #9A6B00, erreur #B54708, gaffe #B42318 (puces claires + texte foncé).
- Navigation basse à 4 onglets : Parties, Ouvertures, Progression, Réglages.
- Notation française (R, D, T, F, C).
- Seuils et temps d'analyse réglables dans Réglages.

## Retours de Bruno
- 2026-12-19 : une partie est nommée par sa date + heure, avec l'ouverture en sous-titre (liste et relecture). Fait.
- 2026-12-19 : depuis le bilan des ouvertures, accès aux parties de chaque ouverture (nouvel écran « Parties d'une ouverture », filtre par résultat). Fait.
- 2026-12-19 : « Mes parties » en liste compacte, une ligne par partie (date + heure ; résultat · ouverture · cadence), sans détail d'analyse, au moins 10 parties visibles. Le détail d'analyse reste dans la page de relecture. Fait.
- 2026-12-19 : pastille V/N/D suffit (résultat retiré du sous-titre) ; précision ajoutée sur chaque ligne. Fait.
- 2026-12-19 : ascenseur visible pour remonter vers les parties anciennes ; parties regroupées par mois (en-tête de mois qui reste en haut en défilant). Fait.
- 2026-12-19 : échiquier sobre type Chess.com : cases vert #739552 / crème #EBECD0, dernier coup surligné en jaune, coordonnées dans les coins, pièces « cburnett » (jeu libre utilisé par Lichess, licence GPLv2+ / CC BY-SA 3.0 ; fichiers dans maquettes/pieces-cburnett). Fait.
- 2026-12-19 : relecture : boutons « Moments clés » pour aller directement aux imprécisions / erreurs / gaffes. Fait.
- 2026-12-19 : question de Bruno sur les décisions trop longues (temps passé par coup, via les horloges [%clk] du PGN Chess.com) : Bruno a choisi : plus tard (reste dans les versions suivantes).
- 2026-12-19 : Progression : choix de la période 1 semaine / 1 mois / 3 mois / 12 mois (Elo, précision, gaffes). Fait.

## Validation
- [x] Design validé par Bruno (date : 2026-12-19)

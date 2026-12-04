# CollecTrack : rapport comparatif

*Auteur : Valentin Gautier*

## 1. Introduction
J'ai réalisé une application de gestion de collections avec trois outils : LM Studio, Base44 et
Maestro. J'ai d'abord travaillé sur les calculatrices HP, puis ajouté les stades de football pour
voir si le modèle pouvait s'adapter à une autre catégorie sans modifier le code.

Pour comparer les outils, j'ai suivi le même cahier des charges et noté le temps passé, les essais
et les difficultés rencontrées. J'ai aussi pris des captures d'écran et évalué les résultats selon
sept critères.

## 2. Parcours B : Base44
**Résultat** : application web en ligne : https://maroon-track-vintage-vault.base44.app
**Fonctions** : onboarding, liste, fiche, statut et collecte automatique ; cote, carte manuelle et
champs libres.
**Temps passé** : 1h · **Nombre de prompts** : 5

Le premier prompt, d'environ 40 lignes, a été interrompu avec le message « Processing was
interrupted ». La génération a fonctionné après un nouvel envoi. Base44 a produit une application
web, et non une application React Native / Expo.

La base de données et l'authentification sont fournies, ce qui facilite la partie serveur. En
revanche, les crédits sont limités, le résultat ne reprend pas toutes les demandes et le visuel m'a
semblé moins abouti que celui du parcours LM Studio.

## 3. Parcours A : LM Studio
**Modèle** : google/gemma-4-e4b (modèle local d'environ 4 milliards de paramètres).
**Résultat** : `build_collection.py` (corrigé), cinq templates JSON, app Expo.
**Temps passé** : 2h · **Chats ouverts** : 5 pour le script seul.

J'ai rencontré plusieurs erreurs dans le code généré : mauvaise signature de fonction, paramètre
`titles` utilisé à la place de `srsearch` pour l'API Wikipédia, listes mal initialisées, condition
toujours fausse (`"wiki" in field_details`) et clé primaire SQLite qui écrasait des lignes. Une
requête mal formée a aussi provoqué une erreur 429 de Wikipédia.

La génération de l'application Expo a été coupée et contenait plusieurs problèmes : du TypeScript
dans un fichier `.js`, une balise `<div>` invalide, une grille mal affichée et du texte illisible
sur la carte sélectionnée. Le contexte s'est également saturé (jauge à 81 %), jusqu'à produire une
réponse vide. Sous Windows, PowerShell bloquait `npx` et il manquait des paquets pour lancer la
version web.

LM Studio m'a donné une base de travail, mais j'ai dû relire et corriger le code. Les réponses
étaient parfois lentes, jusqu'à plusieurs minutes. Ce parcours m'a surtout permis de travailler le
front et de personnaliser l'interface ; Base44 prenait davantage en charge la partie serveur.

## 4. Parcours C : Maestro
**Statut** : [à compléter].

## 5. Conclusion : quel outil pour quel usage
- **LM Studio** : utile pour travailler le front et personnaliser l'interface, à condition de vérifier et corriger le code. Les réponses peuvent être lentes.
- **Base44** : pratique pour obtenir rapidement une application web avec une base de données et une authentification ; le visuel m'a moins convaincu.
- **Maestro** : [à compléter].
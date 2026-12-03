# CollecTrack : rapport comparatif

*Auteur : [Prénom Nom] · Formation : [à compléter] · Date : [à compléter]*

## 1. Introduction
Le projet : une app mobile de gestion de collections enrichie par l'IA, construite trois fois
(LM Studio, Base44, Maestro) pour comparer concrètement les outils. Fil rouge : calculatrices HP.
Catégorie ajoutée : stades de foot, pour prouver la généricité du modèle (un template JSON par
catégorie, sans changer le code).

Méthode : même cahier des charges (huit fonctions), journal de bord (temps, essais, blocages),
captures d'écran, notation sur sept critères.

## 2. Parcours B : Base44
**Résultat** : application web en ligne : https://maroon-track-vintage-vault.base44.app
**Fonctions** : onboarding, liste, fiche, statut, collecte auto : [oui] ; cote, carte manuelle,
champs libres, communauté : [à cocher selon l'état réel].
**Temps passé** : 1h · **Nombre de prompts** : 5

**Incidents observés**
- Le premier prompt complet (environ 40 lignes) a déclenché « Processing was interrupted »
  (Request ID bb1a8a04-c477-440c-8cd7-c827b6778dab). [capture]
- La génération a abouti après nouvel envoi. [à préciser : combien de tentatives]
- Base44 produit une web app, pas du React Native / Expo.

**Points forts** : app fonctionnelle très vite, base de données et authentification fournies,
interface soignée sans écrire de code.
**Points faibles** : crédits limités, complète pas tout le prompt demandé.

## 3. Parcours A : LM Studio
**Modèle** : google/gemma-4-e4b (petit modèle local, environ 4 milliards de paramètres).
**Résultat** : `build_collection.py` (corrigé), cinq templates JSON, app Expo.
**Temps passé** : 2h · **Chats ouverts** : 5 pour le script seul.

**Incidents observés**
- Première réponse : Réponse lente qui m'a généré un fichier python.
- Erreurs de code : signature de fonction incorrecte, `titles` au lieu de `srsearch` dans l'API
  Wikipédia, initialisation en listes provoquant un `TypeError`, condition toujours fausse
  (`"wiki" in field_details`), clé primaire SQLite écrasant les lignes.
- Erreur 429 de l'API Wikipédia (requête mal formée).
- Contexte saturé (jauge à 81 %) : réponse vide « The AI has nothing to say » (mode Think actif).
- Code de l'app Expo coupé en cours de génération, avec TypeScript dans un `.js`, balise `<div>`
  invalide, grille sans retour à la ligne, texte illisible sur carte sélectionnée.
- Environnement Windows : `npx` bloqué par la politique d'exécution PowerShell ; paquets
  `react-dom` et `react-native-web` manquants pour la version web.

**Constat** : le modèle local donne une base de travail, mais chaque livrable a demandé une
relecture et des corrections humaines. Le code qui « tourne sans erreur » mais simule le travail
est un piège. Le temps de réponse chez LM studio est lent 

## 4. Parcours C : Maestro
**Statut** : [à compléter : accès obtenu ou non]. Demande d'invitation faite le [date].
Si l'accès n'a pas été obtenu : l'indiquer clairement, avec les démarches faites (demande,
relance, question à l'enseignant) et ce qui aurait été évalué.


## 5. Conclusion : quel outil pour quel usage
- **LM Studio** : confidentialité et coût nuls, adapté à des tâches courtes et bien cadrées, avec relecture mais temps de réponse qui peut durer plusieurs minutes.
- **Base44** : Prototype rapide et app affiché directement sur la apge.
- **Maestro** : [à compléter].
Recommandation : Je priorise BASE44 pour son hergonomie et efficace.
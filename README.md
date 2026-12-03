# CollecTrack

Application mobile de gestion de collections enrichie par l'IA (exercice La Web School Factory).
Fil rouge : les calculatrices HP (HP-67, HP-41C, HP-48SX). L'app est générique : une nouvelle
catégorie ne demande qu'un nouveau template JSON.

Une même app, construite trois fois avec des outils différents :

| Parcours | Outil | Dossier / lien |
|---|---|---|
| A · IA locale | LM Studio (modèle `google/gemma-4-e4b`) | `build_collection.py`, `app/` |
| B · No-code IA | Base44 | https://maroon-track-vintage-vault.base44.app |
| C · Équipe d'agents | Maestro | `maestro/` (voir statut ci-dessous) |

## Structure du dépôt

```
build_collection.py   script Python : template JSON -> base SQLite + export JSON
templates/            un template par catégorie (calculatrices, synthétiseurs, appareils photo, montres, stades)
app/                  application Expo (React Native)
maestro/              projet Maestro (spec, code, tests)
rapport.pdf           rapport comparatif des trois outils
```

## 1. Script Python

Prérequis : Python 3.10+.

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install requests
python build_collection.py templates/calculatrices.json
python build_collection.py templates/stades.json
```

Chaque exécution produit `<categorie>.db` (SQLite) et `<categorie>.json`.
Le même script sert toutes les catégories : seul le template change.
Aucune valeur n'est inventée : un champ sans source vaut `null` et porte le marqueur `a_verifier`.

## 2. Application Expo

Prérequis : Node.js (LTS).

```bash
cd app
npm install
npx expo install react-dom react-native-web   # première fois, pour la version web
npx expo start                                # puis "w" (navigateur) ou scan du QR code (Expo Go)
```

### Fonctions

| Fonction | État |
|---|---|
| Onboarding (choix des catégories) | fait |
| Collecte auto | fait, Wikipédia uniquement, avec aperçu et validation |
| Fiche objet | fait, sources et badge « à vérifier » |
| Statut (je l'ai / manquante / wishlist) | fait |
| Cote et annonces | affichage, liens de recherche eBay / Leboncoin ; prix non collectés |
| Carte manuelle | fait, diagnostic par hypothèses (règles, pas de LLM) |
| Champs libres | fait |
| Communauté | export / import de collection en JSON (sans serveur) |

### Limites connues
- Les données ne sont pas persistées : elles sont perdues au rechargement.
- Les prix neuf et occasion ne sont pas collectés automatiquement.
- La licence des photos Wikipédia est marquée « licence à vérifier ».
- La communauté fonctionne par copier-coller, faute de backend.

## 3. Maestro

Statut : [à compléter : accès obtenu ou demande d'invitation en attente depuis le JJ/MM].

## Règles respectées

Sources citées pour chaque information, badge « à vérifier » sinon, licences des images indiquées,
prix datés, pas de scraping (API Wikipédia et liens de recherche uniquement).
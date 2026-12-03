"""Construit la base d'une catégorie de collection à partir d'un template JSON.

Usage : python build_collection.py templates/calculatrices.json

Le template contient : categorie, marques, champs, sources, champs_libres
et, en option, "modeles" (liste de modèles précis à rechercher).
Rien n'est inventé : sans source, la valeur est null et marquée "a_verifier".
"""
import json
import re
import sqlite3
import sys
import time

import requests

WIKI_API_URL = "https://fr.wikipedia.org/w/api.php"
HEADERS = {
    "User-Agent": "CollecTrack/1.0 (projet scolaire; contact: valentingautier8@gmail.com)"
}


def clean_html(text):
    """Retire les balises HTML et les entités des extraits Wikipédia."""
    text = re.sub(r"<[^>]+>", "", text)
    return text.replace("&quot;", '"').replace("&amp;", "&").replace("&#039;", "'")


def search_wikipedia(query, limit=3):
    """Recherche réelle sur l'API Wikipédia. Renvoie [] si rien n'est trouvé."""
    params = {
        "action": "query",
        "list": "search",
        "srsearch": query,
        "srlimit": limit,
        "format": "json",
    }
    for tentative in range(3):
        try:
            r = requests.get(WIKI_API_URL, params=params, headers=HEADERS, timeout=10)
            if r.status_code == 429:  # trop de requêtes : on patiente puis on réessaie
                attente = int(r.headers.get("Retry-After", 5))
                print(f"   (429, nouvelle tentative dans {attente}s)")
                time.sleep(attente)
                continue
            r.raise_for_status()
            hits = r.json().get("query", {}).get("search", [])
            return [
                {
                    "titre": h["title"],
                    "extrait": clean_html(h.get("snippet", "")),
                    "url": "https://fr.wikipedia.org/wiki/" + h["title"].replace(" ", "_"),
                    "source": "wikipedia",
                }
                for h in hits
            ]
        except requests.exceptions.RequestException as e:
            print(f"   Erreur réseau : {e}")
            return []
    return []


def build_collection(json_path):
    try:
        with open(json_path, "r", encoding="utf-8") as f:
            template = json.load(f)
    except FileNotFoundError:
        print(f"Erreur : fichier '{json_path}' introuvable.")
        return
    except json.JSONDecodeError:
        print(f"Erreur : '{json_path}' n'est pas un JSON valide.")
        return

    categorie = template.get("categorie")
    if not categorie:
        print("Erreur : clé 'categorie' manquante dans le template.")
        return

    champs = template.get("champs", {})
    termes = template.get("modeles") or template.get("marques", [])
    contexte = categorie.replace("_", " ")

    resultats = {}
    for terme in termes:
        print(f"-> Wikipédia : {terme} ({contexte})")
        articles = search_wikipedia(f"{terme} {contexte}")
        if not articles:
            print("   => Aucune donnée trouvée.")
        # Wikipédia ne fournit que titre, extrait et URL : les champs du
        # template restent à vérifier tant qu'une source précise n'est pas trouvée.
        resultats[terme] = {
            "articles": articles,
            "champs": {nom: {"valeur": None, "source": "a_verifier"} for nom in champs},
        }
        time.sleep(1)  # politesse envers l'API

    # --- SQLite ---
    conn = sqlite3.connect(f"{categorie}.db")
    try:
        cur = conn.cursor()
        cur.execute("DROP TABLE IF EXISTS articles")
        cur.execute("DROP TABLE IF EXISTS champs")
        cur.execute(
            "CREATE TABLE articles (terme TEXT, titre TEXT, extrait TEXT, url TEXT, source TEXT)"
        )
        cur.execute(
            "CREATE TABLE champs (terme TEXT, champ TEXT, valeur TEXT, source TEXT, "
            "PRIMARY KEY (terme, champ))"
        )
        for terme, data in resultats.items():
            for a in data["articles"]:
                cur.execute(
                    "INSERT INTO articles VALUES (?, ?, ?, ?, ?)",
                    (terme, a["titre"], a["extrait"], a["url"], a["source"]),
                )
            for nom, c in data["champs"].items():
                valeur = None if c["valeur"] is None else json.dumps(c["valeur"], ensure_ascii=False)
                cur.execute(
                    "INSERT INTO champs VALUES (?, ?, ?, ?)",
                    (terme, nom, valeur, c["source"]),
                )
        conn.commit()
        print(f"\nOK : base SQLite -> {categorie}.db")
    finally:
        conn.close()

    # --- JSON ---
    with open(f"{categorie}.json", "w", encoding="utf-8") as f:
        json.dump(resultats, f, indent=2, ensure_ascii=False)
    print(f"OK : export JSON -> {categorie}.json")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage : python build_collection.py <template.json>")
        sys.exit(1)
    build_collection(sys.argv[1])
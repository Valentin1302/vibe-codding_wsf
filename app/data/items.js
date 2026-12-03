// Données de départ. Seuls les faits donnés dans l'énoncé de l'exercice sont
// renseignés. Tout champ inconnu vaut null et s'affiche "à vérifier".
// Ce fichier sera ensuite alimenté par build_collection.py et la collecte auto.

// Champs affichés dans la fiche, par catégorie (équivalent du champs_template)
export const CHAMPS = {
  Calculatrices: ['Logique', 'Programmable', 'Affichage', 'Alimentation', 'Extensions'],
  'Stades de foot': ['Capacité', "Année d'inauguration", 'Club résident', 'Architecte', 'Surface'],
};
export const CHAMPS_PAR_DEFAUT = ['Description', 'Matériaux', 'Dimensions'];

// Mot ajouté à la recherche Wikipédia pour viser le bon article
export const INDICE_RECHERCHE = {
  Calculatrices: 'calculatrice',
  'Stades de foot': 'stade',
};

// Libellés de la cote, par catégorie
export const COTE = {
  Calculatrices: { neuf: "Prix neuf d'époque", occasion: "Prix d'occasion" },
  'Stades de foot': { neuf: 'Prix du billet', occasion: 'Prix de la visite' },
};
export const COTE_PAR_DEFAUT = { neuf: "Prix neuf d'époque", occasion: "Prix d'occasion" };

// Liens de recherche (simples liens, aucun scraping)
const q = (item) => encodeURIComponent(`${item.marque} ${item.modele}`);
export const LIENS = {
  Calculatrices: (item) => [
    { nom: 'eBay', url: `https://www.ebay.fr/sch/i.html?_nkw=${q(item)}` },
    { nom: 'Leboncoin', url: `https://www.leboncoin.fr/recherche?text=${q(item)}` },
  ],
  'Stades de foot': (item) => [
    {
      nom: 'Billets',
      url: `https://www.google.com/search?q=${encodeURIComponent('billets stade ' + item.modele)}`,
    },
  ],
};
export const LIENS_PAR_DEFAUT = LIENS.Calculatrices;

const ENONCE = 'Énoncé CollecTrack';

export const ITEMS = {
  Calculatrices: [
    {
      id: 'hp-67',
      marque: 'Hewlett-Packard',
      modele: 'HP-67',
      annee: 1976,
      resume: 'Programmable, lecteur de cartes magnétiques',
      specs: {
        Programmable: { valeur: 'Oui', source: ENONCE },
        Extensions: { valeur: 'Lecteur de cartes magnétiques', source: ENONCE },
      },
      histoire: null,
      photos: [],
      documents: [],
      prixNeuf: null,
      prixOccasion: null,
      source: ENONCE,
    },
    {
      id: 'hp-41c',
      marque: 'Hewlett-Packard',
      modele: 'HP-41C',
      annee: 1979,
      resume: "Affichage alphanumérique, modules d'extension",
      specs: {
        Logique: { valeur: 'RPN', source: ENONCE },
        Programmable: { valeur: 'Oui', source: ENONCE },
        Affichage: { valeur: 'Alphanumérique', source: ENONCE },
        Extensions: { valeur: "Modules d'extension", source: ENONCE },
      },
      histoire: null,
      photos: [],
      documents: [],
      prixNeuf: null,
      prixOccasion: null,
      source: ENONCE,
    },
    {
      id: 'hp-48sx',
      marque: 'Hewlett-Packard',
      modele: 'HP-48SX',
      annee: 1990,
      resume: 'Écran graphique, langage RPL',
      specs: {
        Affichage: { valeur: 'Écran graphique', source: ENONCE },
        Programmable: { valeur: 'Langage RPL', source: ENONCE },
      },
      histoire: null,
      photos: [],
      documents: [],
      prixNeuf: null,
      prixOccasion: null,
      source: ENONCE,
    },
  ],
  'Stades de foot': [
    { id: 'camp-nou', marque: 'Barcelone, Espagne', modele: 'Camp Nou', annee: null, resume: null, specs: {}, histoire: null, photos: [], documents: [], prixNeuf: null, prixOccasion: null, source: null },
    { id: 'bernabeu', marque: 'Madrid, Espagne', modele: 'Santiago Bernabéu', annee: null, resume: null, specs: {}, histoire: null, photos: [], documents: [], prixNeuf: null, prixOccasion: null, source: null },
    { id: 'parc-des-princes', marque: 'Paris, France', modele: 'Parc des Princes', annee: null, resume: null, specs: {}, histoire: null, photos: [], documents: [], prixNeuf: null, prixOccasion: null, source: null },
  ],
};
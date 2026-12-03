import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Platform,
  Linking,
  Image,
  ActivityIndicator,
} from 'react-native';
import {
  ITEMS,
  CHAMPS,
  CHAMPS_PAR_DEFAUT,
  COTE,
  COTE_PAR_DEFAUT,
  LIENS,
  LIENS_PAR_DEFAUT,
  INDICE_RECHERCHE,
} from './data/items';

const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

// Catégories imposées par le sujet, puis suggestions
const REQUIRED = ['Synthétiseurs', 'Appareils photo argentiques', 'Montres mécaniques', 'Calculatrices'];
const SUGGESTIONS = [
  'Baladeurs & Walkman',
  'Machines à écrire',
  'Consoles de jeux',
  'Hi-fi & radios vintage',
  'Stylos plume',
  'Ordinateurs',
  'Stades de foot',
];
const CATEGORIES = [...REQUIRED, ...SUGGESTIONS];

const STATUTS = {
  je_l_ai: { label: "Je l'ai", color: '#1F3A33' },
  manquante: { label: 'Manquante', color: '#8A5A2B' },
  wishlist: { label: 'Wishlist', color: '#5B6B7A' },
};
const ORDRE_STATUTS = ['je_l_ai', 'manquante', 'wishlist'];

const COLORS = {
  background: '#EFE8D8',
  accent: '#1F3A33',
  text: '#3b3b3b',
  card: '#F7F2E6',
  border: '#C9BFA8',
  disabled: '#BDB5A3',
  warn: '#B07A1E',
};

// Collecte réelle : API Wikipédia (recherche, puis résumé de l'article)
const WIKI = 'https://fr.wikipedia.org';
async function collecteWikipedia(item, indice) {
  const q = encodeURIComponent(`${item.modele} ${indice}`);
  const rs = await fetch(
    `${WIKI}/w/api.php?action=query&list=search&srsearch=${q}&srlimit=1&format=json&origin=*`
  );
  const js = await rs.json();
  const hit = js.query && js.query.search && js.query.search[0];
  if (!hit) return null;
  const titre = hit.title.replace(/ /g, '_');
  const rr = await fetch(`${WIKI}/api/rest_v1/page/summary/${encodeURIComponent(titre)}`);
  const sm = await rr.json();
  return {
    titre: sm.title,
    extrait: sm.extract || null,
    url: (sm.content_urls && sm.content_urls.desktop && sm.content_urls.desktop.page) || `${WIKI}/wiki/${titre}`,
    image: (sm.thumbnail && sm.thumbnail.source) || null,
  };
}

// Recherche d'un titre Wikipédia pour un terme donné
async function chercheTitre(terme) {
  const q = encodeURIComponent(terme);
  const r = await fetch(
    `${WIKI}/w/api.php?action=query&list=search&srsearch=${q}&srlimit=1&format=json&origin=*`
  );
  const js = await r.json();
  const hit = js.query && js.query.search && js.query.search[0];
  if (!hit) return null;
  return { titre: hit.title, url: `${WIKI}/wiki/${hit.title.replace(/ /g, '_')}` };
}

const normalise = (t) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

// Petit badge "à vérifier"
const AVerifier = () => (
  <View style={styles.verifBadge}>
    <Text style={styles.verifText}>à vérifier</Text>
  </View>
);

// Bloc thématique de la fiche
const Section = ({ titre, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{titre}</Text>
    {children}
  </View>
);

export default function App() {
  const [selected, setSelected] = useState([]);
  const [view, setView] = useState('onboarding'); // onboarding, review, list, fiche
  const [currentCategory, setCurrentCategory] = useState(null);
  const [currentItem, setCurrentItem] = useState(null);
  const [statuts, setStatuts] = useState({}); // id -> statut
  const [champsLibres, setChampsLibres] = useState({}); // id -> {lieu, vendeur, notes}
  const [cartes, setCartes] = useState([]); // cartes manuelles créées par l'utilisateur
  const [carteForm, setCarteForm] = useState({ nom: '', marque: '', annee: '', notes: '' });
  const [carteEtat, setCarteEtat] = useState(null); // {etat, essais, trouve, identifie}
  const [exportTexte, setExportTexte] = useState('');
  const [importTexte, setImportTexte] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [enrichis, setEnrichis] = useState({}); // id -> données validées de la collecte
  const [collecte, setCollecte] = useState(null); // {id, etat: 'chargement'|'apercu'|'vide'|'erreur', data}

  const ouvrirCarte = () => {
    setCarteForm({ nom: '', marque: '', annee: '', notes: '' });
    setCarteEtat(null);
    setView('carte');
  };

  // Étapes 2 et 3 de la carte manuelle : variantes de nom, puis fusion des résultats
  const lancerCarte = async () => {
    const nom = carteForm.nom.trim();
    if (!nom) return;
    const marque = carteForm.marque.trim();
    const indice = INDICE_RECHERCHE[currentCategory] || '';
    const variantes = [
      ...new Set(
        [nom, nom.replace(/-/g, ' '), nom.replace(/[-\s]/g, ''), marque ? `${marque} ${nom}` : null, `${nom} ${indice}`.trim()].filter(Boolean)
      ),
    ];
    setCarteEtat({ etat: 'chargement', essais: [], trouve: null, identifie: false });
    const essais = [];
    let trouve = null;
    for (const v of variantes) {
      try {
        const r = await chercheTitre(v);
        // Identifié seulement si le titre de l'article contient bien le nom saisi
        const fiable = !!r && normalise(r.titre).includes(normalise(nom));
        essais.push({ variante: v, titre: r ? r.titre : null, fiable });
        if (fiable && !trouve) trouve = { ...r, variante: v };
      } catch (e) {
        essais.push({ variante: v, titre: null, fiable: false, erreur: true });
      }
    }
    setCarteEtat({ etat: 'resultat', essais, trouve, identifie: !!trouve });
  };

  // Étape 4 : diagnostic, hypothèses à confirmer (pas des certitudes)
  const construireDiagnostic = () => {
    const raisons = [];
    if (!carteEtat.identifie) {
      raisons.push('Trop peu de sources en ligne sur cet objet.');
      raisons.push('Faute ou variante possible dans la référence (essayez une autre écriture).');
      raisons.push('Nom commercial propre à un pays : le modèle existe peut-être sous un autre nom.');
      raisons.push('Édition limitée ou spéciale, non documentée séparément.');
      raisons.push('Prototype ou pièce rare, absente des bases publiques.');
      if (!carteForm.marque.trim()) raisons.push('Marque non indiquée : la recherche est moins précise.');
    } else if (carteEtat.trouve.variante !== carteForm.nom.trim()) {
      raisons.push(
        `Trouvé seulement via la variante « ${carteEtat.trouve.variante} » : la référence est écrite autrement en ligne.`
      );
    }
    return { identifie: carteEtat.identifie, raisons };
  };

  const creerCarte = () => {
    const d = construireDiagnostic();
    const annee = parseInt(carteForm.annee, 10);
    const carte = {
      id: 'manuel-' + Date.now(),
      categorie: currentCategory,
      marque: carteForm.marque.trim() || 'Marque inconnue',
      modele: carteForm.nom.trim(),
      annee: Number.isNaN(annee) ? null : annee,
      resume: carteForm.notes.trim() || null,
      specs: {},
      histoire: null,
      photos: [],
      documents: carteEtat.trouve
        ? [{ titre: carteEtat.trouve.titre, url: carteEtat.trouve.url, source: 'Wikipédia (à vérifier)' }]
        : [],
      prixNeuf: null,
      prixOccasion: null,
      source: 'Saisie utilisateur',
      diagnostic: d,
    };
    setCartes((prev) => [...prev, carte]);
    setCarteEtat(null);
    setView('list');
  };

  // Communauté : export et import d'une collection (JSON), sans serveur
  const genererExport = () => {
    setExportTexte(
      JSON.stringify({ app: 'CollecTrack', version: 1, categories: selected, statuts, cartes }, null, 2)
    );
  };

  const importerCollection = () => {
    try {
      const data = JSON.parse(importTexte);
      if (data.app !== 'CollecTrack') throw new Error('format');
      setCartes((prev) => {
        const ids = new Set(prev.map((c) => c.id));
        return [...prev, ...(data.cartes || []).filter((c) => !ids.has(c.id))];
      });
      setStatuts((prev) => ({ ...(data.statuts || {}), ...prev }));
      setSelected((prev) => [...new Set([...prev, ...(data.categories || [])])]);
      setImportMsg('Collection importée.');
    } catch (e) {
      setImportMsg("Import impossible : ce texte n'est pas une collection CollecTrack.");
    }
  };

  const lancerCollecte = async (item, indice) => {
    setCollecte({ id: item.id, etat: 'chargement', data: null });
    try {
      const data = await collecteWikipedia(item, indice);
      setCollecte({ id: item.id, etat: data ? 'apercu' : 'vide', data });
    } catch (e) {
      setCollecte({ id: item.id, etat: 'erreur', data: null });
    }
  };

  // Validation : on n'écrase que les champs de collecte, jamais les champs libres
  const validerCollecte = (id, d) => {
    setEnrichis((prev) => ({
      ...prev,
      [id]: {
        histoire: d.extrait,
        histoireSource: { nom: 'Wikipédia', url: d.url, licence: 'CC BY-SA' },
        photos: d.image
          ? [{ url: d.image, source: 'Wikipédia (' + d.titre + ')', licence: 'licence à vérifier' }]
          : [],
        documents: [{ titre: d.titre, url: d.url, source: 'Wikipédia' }],
      },
    }));
    setCollecte(null);
  };

  const toggleCategory = (category) => {
    setSelected((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    );
  };

  const openCategory = (category) => {
    setCurrentCategory(category);
    setView('list');
  };

  const openItem = (item) => {
    setCurrentItem(item);
    setView('fiche');
  };

  const setStatut = (id, statut) => setStatuts((prev) => ({ ...prev, [id]: statut }));

  const cycleStatut = (id) => {
    const actuel = statuts[id] || 'manquante';
    setStatut(id, ORDRE_STATUTS[(ORDRE_STATUTS.indexOf(actuel) + 1) % ORDRE_STATUTS.length]);
  };

  const setChampLibre = (id, cle, valeur) =>
    setChampsLibres((prev) => ({ ...prev, [id]: { ...(prev[id] || {}), [cle]: valeur } }));

  // ---------- Écran 4 : fiche objet ----------
  if (view === 'fiche' && currentItem) {
    const item = { ...currentItem, ...(enrichis[currentItem.id] || {}) };
    const indice = INDICE_RECHERCHE[currentCategory] || '';
    const champs = CHAMPS[currentCategory] || CHAMPS_PAR_DEFAUT;
    const cote = COTE[currentCategory] || COTE_PAR_DEFAUT;
    const liens = (LIENS[currentCategory] || LIENS_PAR_DEFAUT)(item);
    const statutActuel = statuts[item.id] || 'manquante';
    const libres = champsLibres[item.id] || {};

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <TouchableOpacity onPress={() => setView('list')} style={styles.backButton}>
              <Text style={styles.backText}>← Retour</Text>
            </TouchableOpacity>

            <Text style={styles.itemMarque}>{item.marque}</Text>
            <Text style={styles.ficheTitle}>{item.modele}</Text>
            <View style={styles.row}>
              <Text style={styles.ficheYear}>{item.annee || 'Année inconnue'}</Text>
              {!item.annee && <AVerifier />}
            </View>

            {/* Collecte auto */}
            <TouchableOpacity
              style={styles.enrichirButton}
              onPress={() => lancerCollecte(currentItem, indice)}
            >
              <Text style={styles.enrichirText}>✦ Enrichir avec Wikipédia</Text>
            </TouchableOpacity>

            {collecte && collecte.id === item.id && (
              <View style={styles.apercu}>
                {collecte.etat === 'chargement' && <ActivityIndicator color={COLORS.accent} />}
                {collecte.etat === 'vide' && (
                  <Text style={styles.placeholder}>Aucun article trouvé. Rien n'est enregistré.</Text>
                )}
                {collecte.etat === 'erreur' && (
                  <Text style={styles.placeholder}>
                    La collecte a échoué (réseau ?). Vous pouvez réessayer.
                  </Text>
                )}
                {collecte.etat === 'apercu' && collecte.data && (
                  <>
                    <Text style={styles.sectionTitle}>Aperçu : à valider</Text>
                    <Text style={styles.specValue}>{collecte.data.titre}</Text>
                    {collecte.data.extrait ? (
                      <Text style={styles.bodyText}>{collecte.data.extrait}</Text>
                    ) : null}
                    <Text style={styles.sourceText}>Source : {collecte.data.url}</Text>
                    <Text style={styles.noteBas}>
                      Vérifiez que l'article correspond bien à l'objet avant de valider.
                    </Text>
                    <View style={styles.liensRow}>
                      <TouchableOpacity
                        style={styles.lienButton}
                        onPress={() => validerCollecte(item.id, collecte.data)}
                      >
                        <Text style={styles.lienText}>Valider</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.lienButton, { backgroundColor: COLORS.disabled }]}
                        onPress={() => setCollecte(null)}
                      >
                        <Text style={styles.lienText}>Annuler</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            )}

            {/* Statut */}
            <Section titre="Statut">
              <View style={styles.statutRow}>
                {ORDRE_STATUTS.map((cle) => (
                  <TouchableOpacity
                    key={cle}
                    onPress={() => setStatut(item.id, cle)}
                    style={[
                      styles.statutChoice,
                      statutActuel === cle && { backgroundColor: STATUTS[cle].color },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statutChoiceText,
                        statutActuel === cle && { color: '#FFFFFF' },
                      ]}
                    >
                      {STATUTS[cle].label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Section>

            {/* Identité et specs */}
            <Section titre="Identité & specs">
              {champs.map((champ) => {
                const spec = item.specs && item.specs[champ];
                return (
                  <View key={champ} style={styles.specRow}>
                    <Text style={styles.specLabel}>{champ}</Text>
                    <View style={styles.specValueBox}>
                      {spec && spec.valeur ? (
                        <>
                          <Text style={styles.specValue}>{spec.valeur}</Text>
                          <Text style={styles.sourceText}>Source : {spec.source}</Text>
                        </>
                      ) : (
                        <AVerifier />
                      )}
                    </View>
                  </View>
                );
              })}
            </Section>

            {item.diagnostic && (
              <Section titre="Diagnostic">
                <Text style={styles.bodyText}>
                  {item.diagnostic.identifie
                    ? 'Objet retrouvé en ligne (à vérifier).'
                    : "Objet non identifié par la collecte automatique."}
                </Text>
                {item.diagnostic.raisons.map((r, i) => (
                  <Text key={i} style={styles.diagLine}>• {r}</Text>
                ))}
                <Text style={styles.noteBas}>
                  Ce sont des hypothèses à confirmer, pas des certitudes.
                </Text>
              </Section>
            )}

            {/* Photos */}
            <Section titre="Photos">
              {item.photos.length === 0 ? (
                <Text style={styles.placeholder}>
                  Aucune photo pour le moment. La collecte auto ajoutera des images avec leur
                  source et leur licence.
                </Text>
              ) : (
                item.photos.map((ph, i) => (
                  <View key={i} style={{ marginBottom: 10 }}>
                    <Image source={{ uri: ph.url }} style={styles.photo} resizeMode="contain" />
                    <Text style={styles.sourceText}>
                      Source : {ph.source} · Licence : {ph.licence}
                    </Text>
                  </View>
                ))
              )}
            </Section>

            {/* Documentation */}
            <Section titre="Documentation">
              {item.documents.length === 0 ? (
                <Text style={styles.placeholder}>
                  Aucun document. Les manuels et docs techniques apparaîtront ici, avec leur
                  lien d'origine.
                </Text>
              ) : (
                item.documents.map((doc, i) => (
                  <TouchableOpacity key={i} onPress={() => Linking.openURL(doc.url)}>
                    <Text style={styles.docLink}>{doc.titre} ↗</Text>
                    <Text style={styles.sourceText}>Source : {doc.source}</Text>
                  </TouchableOpacity>
                ))
              )}
            </Section>

            {/* Histoire */}
            <Section titre="Histoire">
              {item.histoire ? (
                <>
                  <Text style={styles.bodyText}>{item.histoire}</Text>
                  {item.histoireSource && (
                    <Text style={styles.sourceText}>
                      Source : {item.histoireSource.nom} · {item.histoireSource.url} · Licence :{' '}
                      {item.histoireSource.licence}
                    </Text>
                  )}
                </>
              ) : (
                <View style={styles.row}>
                  <Text style={styles.placeholder}>Non renseignée</Text>
                  <AVerifier />
                </View>
              )}
            </Section>

            {/* Cote */}
            <Section titre="Cote">
              {[
                [cote.neuf, item.prixNeuf],
                [cote.occasion, item.prixOccasion],
              ].map(([label, prix]) => (
                <View key={label} style={styles.specRow}>
                  <Text style={styles.specLabel}>{label}</Text>
                  <View style={styles.specValueBox}>
                    {prix ? (
                      <>
                        <Text style={styles.specValue}>{prix.montant}</Text>
                        <Text style={styles.sourceText}>
                          Relevé : {prix.date} · Source : {prix.source}
                        </Text>
                      </>
                    ) : (
                      <AVerifier />
                    )}
                  </View>
                </View>
              ))}
              <Text style={styles.noteBas}>
                Tout prix doit être daté et sourcé. Aucune valeur n'est inventée.
              </Text>
            </Section>

            {/* Liens de recherche */}
            <Section titre="Annonces">
              <View style={styles.liensRow}>
                {liens.map((lien) => (
                  <TouchableOpacity
                    key={lien.nom}
                    style={styles.lienButton}
                    onPress={() => Linking.openURL(lien.url)}
                  >
                    <Text style={styles.lienText}>{lien.nom} ↗</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Section>

            {/* Mes champs */}
            <Section titre="Mes champs">
              <Text style={styles.inputLabel}>Lieu de trouvaille</Text>
              <TextInput
                style={styles.input}
                value={libres.lieu || ''}
                onChangeText={(t) => setChampLibre(item.id, 'lieu', t)}
                placeholder="Brocante, vide-grenier, site web…"
                placeholderTextColor="#999"
              />
              <Text style={styles.inputLabel}>Vendeur</Text>
              <TextInput
                style={styles.input}
                value={libres.vendeur || ''}
                onChangeText={(t) => setChampLibre(item.id, 'vendeur', t)}
                placeholder="Nom ou pseudo du vendeur"
                placeholderTextColor="#999"
              />
              <Text style={styles.inputLabel}>Notes libres</Text>
              <TextInput
                style={[styles.input, styles.inputMulti]}
                value={libres.notes || ''}
                onChangeText={(t) => setChampLibre(item.id, 'notes', t)}
                placeholder="État, contexte, commentaires…"
                placeholderTextColor="#999"
                multiline
              />
            </Section>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- Carte manuelle ----------
  if (view === 'carte') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <TouchableOpacity onPress={() => setView('list')} style={styles.backButton}>
              <Text style={styles.backText}>← Retour</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Carte manuelle</Text>
            <Text style={styles.subtitle}>Un objet introuvable ? Créez sa carte.</Text>

            <Section titre="1. Je crée la carte">
              <Text style={styles.inputLabel}>Nom ou référence *</Text>
              <TextInput style={styles.input} value={carteForm.nom}
                onChangeText={(t) => setCarteForm({ ...carteForm, nom: t })}
                placeholder="Ex. HP-41CX" placeholderTextColor="#999" />
              <Text style={styles.inputLabel}>Marque</Text>
              <TextInput style={styles.input} value={carteForm.marque}
                onChangeText={(t) => setCarteForm({ ...carteForm, marque: t })}
                placeholder="Ex. Hewlett-Packard" placeholderTextColor="#999" />
              <Text style={styles.inputLabel}>Année (si connue)</Text>
              <TextInput style={styles.input} value={carteForm.annee}
                onChangeText={(t) => setCarteForm({ ...carteForm, annee: t })}
                placeholder="Ex. 1983" placeholderTextColor="#999" keyboardType="numeric" />
              <Text style={styles.inputLabel}>Notes</Text>
              <TextInput style={[styles.input, styles.inputMulti]} value={carteForm.notes}
                onChangeText={(t) => setCarteForm({ ...carteForm, notes: t })}
                placeholder="N° de série, état, particularités…" placeholderTextColor="#999" multiline />
              <TouchableOpacity style={[styles.enrichirButton, !carteForm.nom.trim() && { backgroundColor: COLORS.disabled }]}
                disabled={!carteForm.nom.trim()} onPress={lancerCarte}>
                <Text style={styles.enrichirText}>Lancer la recherche</Text>
              </TouchableOpacity>
            </Section>

            {carteEtat && (
              <Section titre="2. Résultat de la recherche">
                {carteEtat.etat === 'chargement' && <ActivityIndicator color={COLORS.accent} />}
                {carteEtat.etat === 'resultat' && (
                  <>
                    <Text style={styles.bodyText}>
                      {carteEtat.identifie ? 'Un article correspondant a été trouvé (à vérifier).' : "Aucun article ne correspond au nom saisi."}
                    </Text>
                    {carteEtat.trouve && (
                      <Text style={styles.sourceText}>Source : {carteEtat.trouve.url}</Text>
                    )}
                    <Text style={styles.inputLabel}>Variantes essayées</Text>
                    {carteEtat.essais.map((e, i) => (
                      <Text key={i} style={styles.diagLine}>
                        • {e.variante} → {e.erreur ? 'erreur réseau' : e.fiable ? e.titre : 'pas de correspondance'}
                      </Text>
                    ))}
                    <Text style={styles.inputLabel}>Diagnostic</Text>
                    {construireDiagnostic().raisons.map((r, i) => (
                      <Text key={i} style={styles.diagLine}>• {r}</Text>
                    ))}
                    <Text style={styles.noteBas}>Hypothèses à confirmer, pas des certitudes.</Text>
                    <TouchableOpacity style={styles.enrichirButton} onPress={creerCarte}>
                      <Text style={styles.enrichirText}>Créer la carte</Text>
                    </TouchableOpacity>
                  </>
                )}
              </Section>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- Communauté ----------
  if (view === 'communaute') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <TouchableOpacity onPress={() => setView('review')} style={styles.backButton}>
              <Text style={styles.backText}>← Retour</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Communauté</Text>
            <Text style={styles.subtitle}>Partagez votre collection comme point de départ</Text>

            <Section titre="Publier ma collection">
              <Text style={styles.bodyText}>
                Génère un export de vos catégories, statuts et cartes manuelles. Copiez-le et
                envoyez-le : un autre utilisateur pourra l'importer.
              </Text>
              <TouchableOpacity style={styles.enrichirButton} onPress={genererExport}>
                <Text style={styles.enrichirText}>Générer mon export</Text>
              </TouchableOpacity>
              {exportTexte !== '' && (
                <TextInput style={[styles.input, styles.inputMulti, { marginTop: 10 }]}
                  value={exportTexte} multiline editable={false} selectTextOnFocus />
              )}
            </Section>

            <Section titre="Importer une collection">
              <TextInput style={[styles.input, styles.inputMulti]} value={importTexte}
                onChangeText={setImportTexte} multiline
                placeholder="Collez ici l'export d'un autre utilisateur" placeholderTextColor="#999" />
              <TouchableOpacity style={styles.enrichirButton} onPress={importerCollection}>
                <Text style={styles.enrichirText}>Importer</Text>
              </TouchableOpacity>
              {importMsg !== '' && <Text style={styles.noteBas}>{importMsg}</Text>}
            </Section>

            <Text style={styles.noteBas}>
              Limite actuelle : sans serveur, le partage se fait par copier-coller. Une vraie
              publication publique demanderait un backend.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- Écran 3 : liste d'une catégorie ----------
  if (view === 'list') {
    const items = [
      ...(ITEMS[currentCategory] || []),
      ...cartes.filter((c) => c.categorie === currentCategory),
    ];
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <TouchableOpacity onPress={() => setView('review')} style={styles.backButton}>
              <Text style={styles.backText}>← Retour</Text>
            </TouchableOpacity>

            <Text style={styles.title}>{currentCategory}</Text>
            <Text style={styles.subtitle}>
              {items.length} {items.length > 1 ? 'fiches' : 'fiche'}
            </Text>

            <TouchableOpacity style={styles.enrichirButton} onPress={ouvrirCarte}>
              <Text style={styles.enrichirText}>+ Carte manuelle</Text>
            </TouchableOpacity>
            <View style={{ height: 16 }} />

            {items.length === 0 && (
              <Text style={styles.empty}>
                Aucun objet pour le moment. La collecte auto et la carte manuelle
                permettront d'en ajouter.
              </Text>
            )}

            {items.map((item) => {
              const statut = STATUTS[statuts[item.id] || 'manquante'];
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.85}
                  style={styles.itemCard}
                  onPress={() => openItem(item)}
                >
                  <View style={styles.itemYear}>
                    <Text style={styles.itemYearText}>{item.annee || '?'}</Text>
                  </View>
                  <View style={styles.itemBody}>
                    <Text style={styles.itemMarque}>{item.marque}</Text>
                    <Text style={styles.itemModele}>{item.modele}</Text>
                    {item.resume ? (
                      <Text style={styles.itemResume}>{item.resume}</Text>
                    ) : (
                      <Text style={styles.itemVerifier}>à vérifier</Text>
                    )}
                  </View>
                  <TouchableOpacity
                    onPress={() => cycleStatut(item.id)}
                    style={[styles.statutBadge, { backgroundColor: statut.color }]}
                  >
                    <Text style={styles.statutText}>{statut.label}</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- Écran 2 : catégories choisies ----------
  if (view === 'review') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <TouchableOpacity onPress={() => setView('onboarding')} style={styles.backButton}>
              <Text style={styles.backText}>← Retour</Text>
            </TouchableOpacity>

            <Text style={styles.title}>Votre collection</Text>
            <Text style={styles.subtitle}>Touchez une catégorie pour voir ses objets</Text>

            <View style={styles.tagContainer}>
              {selected.map((cat) => (
                <TouchableOpacity key={cat} style={styles.tag} onPress={() => openCategory(cat)}>
                  <Text style={styles.tagText}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.enrichirButton} onPress={() => setView('communaute')}>
              <Text style={styles.enrichirText}>Communauté</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- Écran 1 : onboarding ----------
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <Text style={styles.title}>CollecTrack</Text>
          <Text style={styles.subtitle}>Que comptez-vous collectionner ?</Text>

          <View style={styles.grid}>
            {CATEGORIES.map((category) => {
              const isSelected = selected.includes(category);
              return (
                <TouchableOpacity
                  key={category}
                  activeOpacity={0.8}
                  style={[styles.card, isSelected && styles.cardSelected]}
                  onPress={() => toggleCategory(category)}
                >
                  <Text style={[styles.cardText, isSelected && styles.cardTextSelected]}>
                    {category}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.button, selected.length === 0 && styles.buttonDisabled]}
            onPress={() => selected.length > 0 && setView('review')}
            disabled={selected.length === 0}
          >
            <Text style={styles.buttonText}>Continuer</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 40 },
  content: { width: '100%', maxWidth: 480 },
  title: {
    fontSize: 44,
    fontFamily: SERIF,
    fontWeight: 'bold',
    color: COLORS.accent,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    fontFamily: SERIF,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 28,
  },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },

  // Onboarding
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: {
    width: '48%',
    height: 100,
    marginBottom: 12,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 8,
  },
  cardSelected: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  cardText: {
    fontSize: 15,
    fontFamily: SERIF,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
  cardTextSelected: { color: '#FFFFFF' },
  button: {
    marginTop: 20,
    paddingVertical: 15,
    borderRadius: 30,
    alignItems: 'center',
    backgroundColor: COLORS.accent,
  },
  buttonDisabled: { backgroundColor: COLORS.disabled },
  buttonText: { color: '#FFFFFF', fontSize: 18, fontFamily: SERIF, fontWeight: 'bold' },
  backButton: { alignSelf: 'flex-start', marginBottom: 24, paddingVertical: 8 },
  backText: { fontSize: 16, fontFamily: SERIF, color: COLORS.accent, fontWeight: 'bold' },
  tagContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  tag: {
    backgroundColor: COLORS.accent,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: { color: '#FFFFFF', fontSize: 14, fontFamily: SERIF },

  // Liste
  empty: { fontSize: 15, fontFamily: SERIF, color: COLORS.text, textAlign: 'center', marginTop: 10 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  itemYear: {
    width: 54,
    height: 54,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemYearText: { fontSize: 15, fontFamily: SERIF, fontWeight: 'bold', color: COLORS.accent },
  itemBody: { flex: 1, marginRight: 8 },
  itemMarque: { fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: COLORS.text },
  itemModele: { fontSize: 20, fontFamily: SERIF, fontWeight: 'bold', color: COLORS.accent },
  itemResume: { fontSize: 13, color: COLORS.text },
  itemVerifier: { fontSize: 12, fontStyle: 'italic', color: COLORS.warn },
  statutBadge: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 14 },
  statutText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },

  // Fiche
  ficheTitle: {
    fontSize: 38,
    fontFamily: SERIF,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginBottom: 4,
  },
  ficheYear: { fontSize: 18, fontFamily: SERIF, color: COLORS.text, marginRight: 8 },
  section: {
    marginTop: 20,
    padding: 14,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
  },
  sectionTitle: {
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontWeight: 'bold',
    color: COLORS.accent,
    marginBottom: 10,
  },
  statutRow: { flexDirection: 'row', flexWrap: 'wrap' },
  statutChoice: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
    marginBottom: 6,
  },
  statutChoiceText: { fontSize: 14, color: COLORS.text, fontWeight: '600' },
  specRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  specLabel: { width: '38%', fontSize: 14, color: COLORS.text, fontWeight: '600' },
  specValueBox: { flex: 1 },
  specValue: { fontSize: 15, color: COLORS.accent, fontFamily: SERIF },
  sourceText: { fontSize: 11, color: '#6b6b6b', marginTop: 2 },
  verifBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3E3B8',
    borderRadius: 10,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  verifText: { fontSize: 12, fontStyle: 'italic', color: COLORS.warn },
  placeholder: { fontSize: 14, color: '#6b6b6b', marginRight: 8 },
  bodyText: { fontSize: 15, color: COLORS.text },
  noteBas: { fontSize: 12, color: '#6b6b6b', marginTop: 10, fontStyle: 'italic' },
  liensRow: { flexDirection: 'row', flexWrap: 'wrap' },
  lienButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 8,
    marginBottom: 6,
  },
  lienText: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' },
  inputLabel: { fontSize: 13, color: COLORS.text, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    color: COLORS.text,
  },
  inputMulti: { minHeight: 80, textAlignVertical: 'top' },
  enrichirButton: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 24,
    alignItems: 'center',
    backgroundColor: COLORS.accent,
  },
  enrichirText: { color: '#FFFFFF', fontSize: 16, fontFamily: SERIF, fontWeight: 'bold' },
  apercu: {
    marginTop: 12,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
  },
  photo: { width: '100%', height: 180, backgroundColor: '#EEE' },
  diagLine: { fontSize: 14, color: COLORS.text, marginTop: 4 },
  docLink: { fontSize: 15, color: COLORS.accent, fontWeight: 'bold', textDecorationLine: 'underline' },
});
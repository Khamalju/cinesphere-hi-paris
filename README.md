# CineSphere - Plateforme de Visualisation de Base de Données de Films

Ce dépôt contient le code source de **CineSphere**, une plateforme web interactive conçue pour analyser, filtrer et explorer une base de données de près de 10 000 films (`movies.csv`). 

Ce projet a été réalisé et documenté dans le cadre du **Challenge de Visualisation de Données Hi! PARIS**.

---

## 🚀 Comment lancer la plateforme localement ?

L'application a été conçue pour être ultra-légère et s'exécuter entièrement côté client (Single Page Application). Toutefois, en raison des politiques de sécurité des navigateurs modernes (CORS) concernant la lecture de fichiers locaux (`movies.csv`), l'utilisation d'un serveur Web local est obligatoire. 

Voici les deux manières les plus simples de lancer l'application :

### Option A : Via Node.js (Recommandé - Avec Vite.js)
Cette méthode installe un serveur de développement rapide avec rechargement automatique.

1. **Assurez-vous d'avoir Node.js installé** (v18+ recommandé).
2. **Installez Vite.js** (spécifié dans les devDependencies) :
   ```bash
   npm install
   ```
3. **Démarrez le serveur local :**
   ```bash
   npm run dev
   ```
4. **Ouvrez votre navigateur** à l'adresse indiquée dans votre terminal (généralement `http://localhost:5173`).

---

### Option B : Via Python (Sans installation de dépendances)
Si vous disposez de Python 3 et préférez lancer l'application instantanément sans installer de modules additionnels :

1. **Ouvrez un terminal** dans le dossier contenant ce projet.
2. **Démarrez le serveur HTTP intégré de Python :**
   ```bash
   python3 -m http.server 8000
   ```
3. **Ouvrez votre navigateur** et accédez à l'adresse : [http://localhost:8000](http://localhost:8000).

---

## 📊 Fonctionnalités clés

1. **Tableau de Bord Analytique Réactif :**
   - **Indicateurs globaux (KPIs) :** Effectif des films, note moyenne, popularité moyenne et langue dominante.
   - **Graphique Mixte Genres :** Compare le nombre de films par genre et leur score moyen de popularité.
   - **Histogramme des Notes :** Visualisation de la répartition des scores utilisateurs (de 0 à 10).
   - **Courbe Historique :** Évolution des sorties cinématographiques de 1902 à 2024.
   - **Corrélation Popularité vs Note (Scatter plot) :** Diagramme logarithmique montrant le rapport entre les notes moyennes et l'engagement du public.
   - *Tous les graphiques se mettent à jour automatiquement lorsque des filtres sont appliqués dans l'explorateur.*

2. **Explorateur de Catalogue :**
   - **Recherche textuelle floue :** Analyse instantanée des titres, descriptions et genres.
   - **Filtres multicritères avancés :**
     - Sélection multiple de genres (chips interactifs).
     - Sélection d'intervalle d'années de sortie via un slider double (1902 - 2024).
     - Note minimale de notation utilisateur.
     - Sélecteur de langue d'origine.
   - **Modes d'affichage :** Grille de fiches illustrées ou liste compacte.
   - **Pagination :** Chargement régulé par lots de 24 films pour préserver les performances d'affichage du navigateur.

3. **Fiche détaillée et Recommandations :**
   - Panneau modal affichant le poster haute résolution du film, son synopsis complet et ses statistiques clés.
   - **Algorithme de recommandation local :** Suggère dynamiquement 4 films similaires basés sur le recoupement des genres et triés par score de popularité décroissant.

---

## 📁 Structure du dépôt

```
├── movies.csv             # Base de données brute de films (9 837 entrées)
├── index.html             # Structure HTML sémantique de l'application
├── style.css              # Feuille de styles CSS3 moderne (Thème sombre & Glassmorphism)
├── app.js                 # Logique JavaScript client-side (parsing, filtres, graphiques, modal)
├── package.json           # Fichier de configuration NPM (script de dev et dependencies)
├── synthesis.md           # Note de synthèse de 2 pages maximum (Livrable 1)
└── images/                # Figures et mockups pour la documentation
    └── logo
```

---

## 🛠️ Technologies et Librairies utilisées

- **Interface :** HTML5 sémantique, CSS3 (Vanilla CSS, pas de framework CSS pour plus de flexibilité).
- **Logique applicative :** JavaScript ES6 natif.
- **Parsing de données :** [PapaParse](https://www.papaparse.com/) (chargé via CDN).
- **Moteur Graphique :** [Chart.js v4](https://www.chartjs.org/) (chargé via CDN).
- **Icônes :** [Lucide Icons](https://lucide.dev/) (chargé via CDN).
- **Typographie :** Google Fonts (`Plus Jakarta Sans` pour les éléments UI et `Inter` pour les textes longs).
- **Environnement local :** [Vite.js](https://vitejs.dev/) comme serveur de développement.

# Note de Synthèse - Plateforme CineSphere (Challenge Hi! PARIS)

**Auteur :** Candidat (Pair-programmé avec Antigravity)  
**Date de rendu :** 28 Juin 2026  
**Livrable :** Note de synthèse (2 pages maximum)

---

## 1. Méthodologie & Architecture

Pour visualiser l’intégralité de la base de données de films (`movies.csv` - 9 837 entrées, ~4.2 Mo), nous avons conçu une application web monopage (SPA) construite en **HTML5 sémantique, CSS3 (Vanilla)** et **JavaScript moderne (ES6+)**.

### Choix Techniques & Justifications :
1. **Architecture Client-Side (Zero-Backend) :** Le jeu de données de 9 837 films représente moins de 1 Mo après parsing JSON en mémoire. Charger l'ensemble du fichier au démarrage via `PapaParse` permet de réaliser toutes les opérations de recherche, filtrage et tri instantanément en local, offrant une fluidité utilisateur impossible à obtenir avec des allers-retours serveur répétés.
2. **Vite.js comme Serveur local :** L'usage de `Vite.js` permet d'adopter un environnement de développement moderne et d'éviter les restrictions de sécurité CORS liées au chargement de fichiers locaux (`file://`) par les navigateurs web.
3. **Analyses Graphiques Connectées :** Les graphiques (`Chart.js`) sont connectés de manière réactive à l'état des filtres. Si l'utilisateur applique un filtre sur l'explorateur (par exemple, restreindre la recherche aux films d'action notés > 8.0 sortis après 2010), les graphiques du tableau de bord s'ajustent dynamiquement en arrière-plan pour refléter uniquement le sous-ensemble de données sélectionné.
4. **Charte Graphique Premium & Soft :** Adoption d'un thème sombre haut de gamme (Midnight Slate & Obsidian `#08090d`) inspiré des codes du cinéma d'auteur (Criterion Channel, A24), utilisant des contrastes adoucis, du champagne gold (`#e2b659`) et du lavande (`#a78bfa`). Les icônes ont été adoucies en limitant globalement leur épaisseur de trait (`stroke-width: 1.5px`) pour un rendu graphique extrêmement épuré et moderne.

---

## 2. Fonctionnalités Principales & Ergonomie

L'application CineSphere structure l'interaction utilisateur autour de deux sections majeures, accessibles depuis une barre latérale :

### A. Le Tableau de Bord (Dashboard)
Il présente des insights agrégés sur la base de données sélectionnée :
- **Indicateurs clés (KPIs) :** Nombre total de films (9 837), note moyenne (6.44/10), popularité moyenne (40.3) et la langue d'origine majoritaire (Anglais - EN).
- **Carrousel des Nouveautés (Hero Slider) :** Placé en haut du tableau de bord, il présente de façon dynamique les 5 films les plus récents de la base (sorties 2024). Il intègre un poster à gauche et une fiche descriptive détaillée à droite (titre, synopsis, note, genres) avec défilement automatique suspendu au survol et navigation par points indicateurs et flèches.
- **Répartition & Popularité par Genre (Mixte) :** Combine un diagramme en barres (nombre total de films par genre) et une courbe de popularité moyenne (ex: mettant en évidence que la Science-Fiction ou l'Action sont très populaires bien que moins représentées en volume que le Drame).
- **Distribution des Notes :** Un histogramme de fréquence permettant d'observer immédiatement la courbe de répartition des notes.
- **Évolution Temporelle :** Un graphique linéaire retraçant le nombre de sorties de films de 1902 à 2024.
- **Corrélation Popularité vs Notes (Scatter Plot) :** Un nuage de points mettant en relation la note d'un film et sa popularité (échelle logarithmique pour absorber les extrêmes comme Spider-Man). Pour optimiser les performances graphiques, les données sont échantillonnées sur les 800 films les plus pertinents lors des affichages massifs.

*Figure 1 : Interface du Tableau de Bord CineSphere*
![Tableau de Bord](./images/dashboard_mockup.jpg)

### B. L’Explorateur & Moteur de Recherche
Conçu pour naviguer précisément au sein du catalogue de films :
- **Carrousel Théâtral Géant (Top Chef-d'œuvres) :** Intégré en pleine largeur au sommet de l'Explorateur, ce carrousel géant (hauteur 440px) met en valeur les 5 films cultes les mieux notés de la base (ex. *The Godfather*, *The Shawshank Redemption*, ayant plus de 1200 votes). Il utilise un effet d'affiche de cinéma flottante en relief 3D à droite, se détachant d'un fond d'écran immersif flouté et assombri généré à la volée à partir du poster. Les informations (synopsis, note, genres) sont présentées à gauche sur un dégradé d'ombrage fluide.
- **Catégorisation par Genres & Expansion (Netflix/fs24.lol style) :** En vue Grille, les films sont classés par sections thématiques horizontales (Drame, Action, etc.). Pour éviter la surcharge visuelle, chaque rangée affiche initialement les 6 vignettes les plus populaires de ce genre. Un bouton **« Développer »** dans l'en-tête de chaque section permet d'ouvrir une sous-vue dédiée pour ce genre, affichant la totalité des films correspondants sous forme de grille plate paginée, avec un bouton de retour fluide. En vue Liste, l'affichage montre directement la liste plate paginée.
- **Recherche textuelle floue & Barre Hero :** Un grand champ de recherche centré à effet de verre dépoli est placé au sommet de l'explorateur (sous le carrousel) pour focaliser l'attention de l'utilisateur sur la recherche floue.
- **Filtres multicritères :** Sélection multiple des genres (boutons checkbox avec décompte d'occurrences), curseur à double poignée pour filtrer par plage d'années (1902 - 2024), curseur de note minimale et sélecteur de langue d'origine.
- **Moteur de recommandation intégré (Modal) :** Cliquer sur une carte ouvre un panneau détaillé affichant le poster haute définition, les métriques d'engagement (popularité, votes) et un synopsis complet. Au bas de cette fenêtre, un algorithme local calcule en temps réel une recommandation en croisant les genres similaires et en filtrant par popularité pour proposer 4 alternatives pertinentes.

*Figure 2 : Interface de recherche et d'exploration CineSphere*
![Explorateur CineSphere](./images/explorer_mockup.jpg)

### C. Ergonomie Avancée, Mode Sombre/Clair & Accessibilité Numérique
Pour offrir une expérience inclusive et personnalisable :
- **Double Thème Sombre & Clair :** Un interrupteur intégré dans la barre latérale de navigation permet de basculer instantanément entre un mode sombre feutré (Midnight Slate) et un mode clair épuré (Slate & White), préservant la préférence utilisateur grâce à `localStorage`. Les axes et légendes des graphiques s'adaptent dynamiquement.
- **Barre Latérale Rétractable :** Un bouton chevron permet de replier la barre de navigation latérale de manière extrêmement fluide. L'espace de travail s'agrandit automatiquement, la barre de navigation ne montrant plus que les icônes (y compris le sélecteur de thème) pour optimiser l'espace visuel.
- **Menu Supérieur Déroulant :** Un bouton "Menu" dans l'en-tête permet de dérouler une liste d'actions d'administration : Exporter les données filtrées au format CSV pour tableur (Excel, Google Sheets), réinitialiser d'un coup l'ensemble des filtres, et consulter les détails de version.
- **Accessibilité Numérique (WCAG / RGAA) :** 
  - *Navigation Clavier intégrale :* Les cartes de films sont focusables (`tabindex="0"`) et activables via les touches `Entrée` et `Espace`. Les chips de genres ont été implémentés sous forme de balises `<button>` natives, automatiquement navigables au clavier.
  - *Lecteurs d'écran (A11y) :* Utilisation systématique de rôles ARIA (`role="checkbox"`, `role="button"`, `role="search"`) et d'attributs de statut (`aria-checked`, `aria-expanded`, `aria-label`) pour garantir une restitution audio fidèle. Des étiquettes masquées (`.sr-only`) décrivent les formulaires et les éléments graphiques décoratifs.
  - *Focus Visuel :* Renforcement des contours de focus (`:focus-visible`) avec un liseré doré et un halo lumineux pour aider les utilisateurs navigant sans souris.

---

## 3. Analyse Critique : Limites et Améliorations

### Limites Actuelles de la Plateforme :
1. **Passage à l'Échelle (Scalabilité) :** Le modèle "tout-en-mémoire client" montre ses limites au-delà de 20 000 lignes de données. Le parsing initial et le rendu du DOM ralentiraient l'expérience de navigation et augmenteraient la consommation de mémoire RAM de l'appareil client.
2. **Recommandations Rustiques :** L'algorithme actuel repose sur une correspondance stricte de catégories (genres). Il ne comprend pas le sens sémantique des descriptions textuelles (synopsis).
3. **Absence de Persistance et d'Écriture :** Aucun backend n'étant en place, il est impossible de sauvegarder une liste de "favoris", de voter pour un film ou d'ajouter de nouvelles entrées.

### Améliorations Envisagées (Version 2.0) :
1. **Migration Client-Serveur (API REST) :** Intégrer une base de données relationnelle indexée (PostgreSQL) et un micro-framework backend (FastAPI ou Node.js Express). Les filtrages, tris et la pagination seraient déportés sur le serveur (`LIMIT`/`OFFSET`), ne transmettant au client que les données visibles.
2. **Recherche Sémantique (IA) :** Générer des vecteurs de plongement (*embeddings*) pour chaque résumé de film et utiliser une base de données vectorielle (ex. Pgvector) pour implémenter une recherche par similarité sémantique (ex: "film spatial angoissant").
3. **Mise en cache et Service Workers :** Activer la mise en cache locale des images de posters TMDB et utiliser des Web Workers pour décharger le thread principal du navigateur lors du traitement de statistiques massives.

---

## 4. Usage des Outils d’IA et Contrôle Humain

Ce projet a été développé en pair-programming avec un agent IA. L'usage de cet outil a respecté un cadre strict de validation technique :

### Tâches confiées à l'IA :
- **Boilerplates de code :** Génération de la structure HTML sémantique et des variables d'animation CSS.
- **Modèles graphiques (Mockups) :** Création des deux captures d'écran fictives à haute fidélité pour enrichir visuellement ce rapport.
- **Formules de tri & agrégations :** Implémentation des algorithmes d'échantillonnage pour le graphique de corrélation.

### Rôle et vérifications de l'humain (Développeur) :
- **Gestion des fuites de mémoire (Chart.js) :** L'IA avait initialement omis de détruire les instances précédentes des graphiques lors du filtrage en temps réel, ce qui causait des superpositions visuelles d'anciennes barres et des ralentissements. Nous avons corrigé cela en implémentant une gestion rigoureuse avec `.destroy()` avant chaque reconstruction.
- **Intégrité des Données :** Détection d'erreurs de format dans les dates du CSV (valeurs vides ou invalides) qui faisaient planter le sélecteur d'années de l'IA. Ajout d'une gestion robuste des exceptions et d'un poster générique de fallback en cas de liens TMDB morts.
- **Logique du Double Slider :** Réécriture de la routine de contrôle des plages d'années pour s'assurer que la valeur minimale ne puisse jamais dépasser la valeur maximale.

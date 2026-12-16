# Tacivora · Revue produit du 14 décembre 2026

Branche locale `design/operations-cabinet-20261214`, créée depuis `08353f6`. Le répertoire comportait déjà de nombreuses modifications locales. Elles sont conservées. Aucun déploiement, aucune transaction, aucun changement de permission, de prix ou de données de production. Les changements ne sont pas commités.

[Comparateur avant/après](../artifacts/product-review/index.html) · [Accueil complet](../artifacts/product-review/final/page-1440.png) · [Vues du logiciel](../artifacts/product-review/final-app.png) · [Étapes du démarrage et confirmation IA](../artifacts/product-review/controle-onboarding.png)

Les images et les journaux sont conservés dans le dossier local `artifacts/product-review`, ignoré par Git. La capture initiale montre les sources locales avant la refonte. L’import de `landing-relay.css` pointait vers un fichier absent. Une feuille vide a permis de compiler cette référence, dont le premier écran était blanc sous le menu. Cette référence ne décrit pas nécessairement le site publié.

## Changements réalisés

- Accueil public reconstruit autour de la reprise du dossier fictif Atelier Lumière. Le visiteur peut lire la consigne et contrôler le justificatif. Les situations renvoient vers le parcours guidé existant. Les clips du produit gardent leurs commandes de lecture. Le calcul du temps mobilisé repose sur les valeurs saisies localement. Les liens vers la démo, la TVA, les tarifs, la sécurité, l’essai en équipe et la FAQ restent disponibles.
- Styles communs dans `src/operations-system.css` et adaptation des écrans existants dans `src/operations-workspace.css`. Palette sémantique, surfaces claires et sombres, hiérarchie des titres, espacement, champs, états de focus, onglets, notifications, chargement, navigation et adaptation mobile. Réutilisation des contrôles existants. Ajustement des titres de la tarification, de l’aide et du pied de page. La barre latérale ne réserve plus deux fois sa largeur.
- Le chat reste la porte d’entrée par défaut. Le premier élément de travail renvoie au pilotage. Les propositions IA indiquent les objets, les personnes, les échéances et les références disponibles. L’enregistrement utilise toujours la confirmation du serveur. Aucune nouvelle capacité d’exécution automatique.
- Pilotage met en premier les blocages explicites et les retards, puis les autres interventions. Recherche insensible aux accents, filtres, accès au dossier, à la passation, à la consigne et au suivi TVA. Les passations actives et les événements récents accompagnent la liste. Seuls les administrateurs voient le journal. Les autres rôles retrouvent les derniers dossiers modifiés de leur périmètre. Les vues des indicateurs, du calendrier et des éléments récents restent disponibles.
- Le dossier relie le responsable, les documents, les consignes validées, les tâches restantes et le graphe existant. L’agrégation des objets par dossier est indexée pour éviter de reparcourir toutes les listes pour chaque client.
- Le démarrage conserve ses cinq étapes et le micro intégré. En cas d’attente prolongée du fournisseur d’identité, une interface de reprise propose de réessayer ou d’ouvrir la démo après dix secondes. Le contrôle SEO vérifie aussi l’existence des modèles CSV liés.

## Validation locale

Depuis le répertoire du projet, en PowerShell avec Node 24 et les dépendances installées.

```powershell
npm run build
npm run check:seo
node --test --test-concurrency=3 tests/*.test.mjs
node tests/product-review/review.mjs verification
node tests/product-review/routes.mjs verification
node tests/product-review/components.mjs verification
```

Les trois scénarios Playwright utilisent Chromium. Ils démarrent un serveur éphémère sur 127.0.0.1, isolent la base en mémoire et bloquent les requêtes externes du navigateur. Définir QA_CHROMIUM si le navigateur n’est pas à son emplacement local ni installé dans le cache Playwright. QA_PORT permet de changer le port 5398.

Pour une revue manuelle de la version compilée dans un terminal séparé, lancer les commandes suivantes puis ouvrir [l’accueil local](http://127.0.0.1:3098/) et [la démo](http://127.0.0.1:3098/demo/). Fermer le serveur avec Ctrl+C.

```powershell
$env:DATABASE_PATH=':memory:'
$env:PORT='3098'
node server/index.mjs
```

1. Depuis l’accueil, ouvrir la consigne puis le document. Modifier le nombre de dossiers à 6 avec 30 minutes et 50 € de l’heure. Le résultat doit afficher 3 h et 150 €.
2. Dans la démo, ouvrir la priorité proposée sous la saisie. Replier et rouvrir le menu. Essayer un filtre vide, effacer les critères et ouvrir le premier point à clarifier.
3. Depuis Atelier Lumière, vérifier les raccourcis et les six onglets. Dans le menu du compte, essayer les profils de démonstration et vérifier que le journal global disparaît hors administration.

## Résultats et limites

- [Build](../artifacts/product-review/build-final.log) et TypeScript réussis. Vite signale encore un gros paquet JavaScript de l’espace compte, environ 808 ko avant compression. Son découpage reste à approfondir.
- [Tests Node](../artifacts/product-review/tests-final.log) sur 245 scénarios, 238 réussis et 7 ignorés faute de PostgreSQL de test. Aucun échec. Les scénarios ignorés couvrent notamment les workflows partagés, les accès, la conservation et le RGPD.
- [SEO](../artifacts/product-review/seo.log) sur 23 pages publiques, dont 18 indexables. [Contrôles du navigateur](../artifacts/product-review/routes.json) sur les pages secondaires, les dix guides et le parcours introuvable. Un seul H1 et aucun débordement horizontal détecté à 1440, 1024, 768 et 390 px.
- [Parcours logiciel](../artifacts/product-review/review-final.log) sous Chromium, accueil, assistant, pilotage clair et sombre et dossier aux quatre largeurs. Navigation, filtres, raccourcis, rôles de démonstration et vues secondaires inspectés. Les écrans secondaires ont principalement été examinés sur ordinateur. [Démarrage et validation](../artifacts/product-review/components-controle.log) sur composants isolés, dont le passage de 2 à 3 avec dossier existant et la confirmation explicite sur une proposition fictive.
- Le serveur local de démonstration répond 401 sur les deux routes publiques de configuration commerciale et de disponibilité des offres. Le site affiche ses options de repli. La disponibilité réelle des offres ne peut pas être déduite des captures. Les requêtes Clerk sont bloquées volontairement pendant les essais, ce qui produit des erreurs de chargement du fournisseur dans le journal des routes de compte. Le message de reprise a été testé.
- À vérifier en préproduction avec comptes de test et services autorisés avant toute publication, notamment Clerk, PostgreSQL, IA réelle, dictée, import externe, invitations, facturation et données multi-utilisateurs. Faire également une passe complète clavier et lecteur d’écran, Safari et Firefox, puis examiner toutes les modales secondaires en clair et sombre sur téléphone. Les pages secondaires bénéficient de la couche commune. Leur contenu et leurs parcours métier n’ont pas tous été redessinés individuellement.

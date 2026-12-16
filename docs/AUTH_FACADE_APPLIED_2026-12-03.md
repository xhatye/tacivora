# Façade bleu lumineux appliquée — 3 décembre 2026

Le visuel approuvé est appliqué aux pages de connexion et d’inscription. Production : https://d8adb553.tacivora.pages.dev, servie sur https://www.tacivora.com. Le déploiement précédent était cbafc73a.

L’image validée `public/brand/auth-facade-luminous-blue-proposal.png` est convertie en JPEG qualité 94, sans redimensionnement (1122 × 1402). Poids final : 372 021 octets, contre 1 958 763 octets pour le PNG. Les couleurs, les proportions et la composition sont conservées ; le rendu du JPEG a été vérifié dans les deux pages.

Le fichier servi reste `public/brand/auth-glass-brett-sayles.jpg`, URL déjà utilisée par le composant commun aux deux pages. Le nom historique est conservé pour éviter toute modification des composants ou des fichiers compilés ; son contenu est désormais la façade générée approuvée. Le serveur utilise `Cache-Control: public, max-age=0, must-revalidate`, avec une nouvelle empreinte de contenu lors de la publication. La photo précédente est conservée à `artifacts/auth-facade-release/previous-auth-photo.jpg` et dans le précédent dossier de livraison.

La conversion de format est réalisée avec le navigateur local existant, sans génération supplémentaire ni modification sémantique du visuel. Le paquet de conversion disponible n’avait pas sa dépendance native installée ; aucune dépendance n’a été ajoutée au projet.

Livraison complète de référence : `artifacts/auth-facade-release/site`, préparée par `scripts/prepare-auth-facade-release.mjs` depuis `artifacts/landing-sources-release/site`. Le contrôle compare chaque fichier : une seule modification, `brand/auth-glass-brett-sayles.jpg`. Les 507 autres fichiers sont identiques octet pour octet, y compris les pages HTML, styles et scripts. Les formulaires, la gestion des comptes, la navigation et la landing restent ainsi inchangés.

Contrôle du rendu aux largeurs 1440 et 390 px : image chargée à ses dimensions natives, recadrage `cover`, légende blanche préservée, aucun débordement horizontal. Le panneau photo conserve son comportement existant : visible sur ordinateur, masqué sous 900 px. Vérification visuelle de la photo et de la légende ; aucun compte créé ni formulaire envoyé. Contrôles et captures : `artifacts/auth-facade-release/local-qa/` et `artifacts/auth-facade-release/production-qa/`.

Prompt et origine du visuel : `docs/AUTH_FACADE_BLUE_PROPOSAL_2026-12-03.md`.

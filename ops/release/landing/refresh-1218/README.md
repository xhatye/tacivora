# Médias de la page d’accueil et navigation FAQ

Cette recette part du déploiement Pages 83085452 de Tacivora. Le dépôt contient aussi des versions historiques du site. Utiliser une copie intégrale et vérifiée de ce déploiement, avec ses en-têtes et redirections. Conserver cette copie intacte. La commande de construction attend une deuxième copie indépendante dans le dossier de sortie.

```sh
node ops/release/landing/refresh-1218/build.mjs /path/to/83085452 /path/to/candidate
PAGES_TREE=/path/to/candidate node --test ops/release/landing/refresh-1218/review.browser.mjs
```

Le test utilise Playwright depuis le dossier courant ou TOOL_ROOT. CHROMIUM_PATH peut pointer vers Brave. Les requêtes du test sont interceptées localement. Le contrôle porte sur les écrans de 390 et 1440 pixels, les quatre exemples, la galerie et sa vidéo, la navigation de la FAQ et le mode de mouvement réduit.

Le résultat conserve les fichiers historiques et modifie uniquement index.html, faq.html, landing-steps.js et public-shell.css. Les nouveaux médias de la galerie ont un chemin distinct. Les couleurs des photos et de la vidéo du parcours sont ajustées dans le navigateur. Le bandeau utilise les deux mockups fournis, encodés en WebP sans perte. Les marges transparentes sont compensées en CSS.

Les sept vues proviennent du profil fictif Léa de la démo, en clair à 1400 × 1000 avec un facteur 1,5. La vidéo muette de 6,5 secondes montre la sélection de la fiche « Collecte des justificatifs » dans le chat d’Atelier Lumière et la rédaction de la question. Aucune question n’a été envoyée à un modèle.

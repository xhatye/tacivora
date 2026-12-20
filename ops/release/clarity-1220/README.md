# Accueil, sources et démo du 20 décembre

Cette livraison complète la version Pages 86cad637. Partir d'une copie intégrale de cette version et des sources de l'espace de travail du 18 décembre avec accès aux modèles. Conserver les fichiers de contrôle Pages et les anciens fichiers statiques pour les sessions déjà ouvertes.

1. Dupliquer le dossier src, puis lancer `node software.mjs <src-original> <src-copie>` et copier refresh-examples.ts dans la copie. Le rafraîchissement s'applique à la démo locale. Le catalogue du serveur IA reste inchangé.
2. Depuis le projet Vite contenant la copie, vérifier avec `tsc --noEmit -p tsconfig.review.json`. Copier build-clarity.mjs dans qa puis lancer `node qa/build-clarity.mjs <AccountApp-original> <wrapper-original>` avec les deux fichiers de référence de 6e22ea24. Le script vérifie leurs empreintes.
3. Lancer `node install.mjs <pages-original> <pages-copie> <qa>` puis `node public.mjs <pages-original> <pages-copie> accueil-clair.png`. La capture 3/2 est celle du cabinet de démo à 1512 × 1008, densité 2.
4. Vérifier les exemples avec Node 24 et `node --test refresh.test.mjs`. Définir TOOL_ROOT (projet Playwright), PAGES_TREE (copie Pages) et CHROMIUM_PATH (exécutable Chromium). Lancer avec Node les scripts test.mjs, review.browser.mjs et workspace.browser.mjs. Les scripts test.mjs et workspace.browser.mjs acceptent aussi une origine en argument pour vérifier la version hébergée.

Les six imports de démonstration sont locaux. Les tests de parcours ne connectent aucun compte fournisseur et ne remplacent pas une recette avec les autorisations du cabinet.

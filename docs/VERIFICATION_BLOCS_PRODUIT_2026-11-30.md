# Trois blocs produit — 30 novembre 2026

Publication : https://008cd0d6.tacivora.pages.dev / https://www.tacivora.com.
Nouvelle base complète : `artifacts/product-suite-release/site`, copiée depuis `artifacts/cohesion-release/site`.

- Suppression du padding inférieur de `.lt-tour`, responsable de la bande gris foncé sous les scènes animées.
- Suppression physique du calculateur « Estimer le temps récupéré » et de ses gestionnaires dans `landing-value.js`.
- Conteneur `.product-suite` : connecteurs sur une rangée, puis dossiers partagés et matrice, avec un écart de 12 px entre les trois cartes. Empilement sur mobile.
- Titres explicites : « Connectez les documents et les e-mails du dossier », « Dossiers partagés », « Matrice de dossiers ». Les descriptions expliquent les usages et les limites d’accès.
- Images, vidéos, quatre scènes animées, bandes de connecteurs et logiciel conservés.

Fichiers principaux : `public/product-suite.css`, `public/landing-value.js`, `public/landing-matrix.js`, `public/landing-tour.js`, `scripts/prepare-product-suite.mjs`. Imports et CSS versionnés `product-suite-1`.

Vérification : `tests/product-suite.browser.mjs` réutilise les contrôles de `cohesion.browser.mjs` et ajoute l’absence du calculateur, la présence des trois cartes, le titre de la matrice, l’écart de 12 px et l’absence de bande inférieure. Résolutions 1440 et 390 px, tests en local puis sur le domaine public. Preuves dans `artifacts/product-suite-qa`. Neuf fichiers publiés sont comparés à la version préparée par `verify-workspace-release.mjs`.

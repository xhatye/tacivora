# SEO Tacivora — 6 novembre 2026

## Publication
- Production : https://www.tacivora.com/
- Déploiement : dpl_HuqcsjC6mHAPK4T3NbsFFxXhpkHQ
- Avant : noindex,nofollow global ; robots.txt et sitemap.xml renvoyaient le HTML de l’accueil.
- Après : 11 pages indexables, contenu HTML pré-rendu depuis les composants React, titres/descriptions uniques, canonical www, Open Graph et carte sociale.
- Données structurées : Organization, WebSite, WebPage/CollectionPage/Article, BreadcrumbList et SoftwareApplication sans avis, note, résultat ou certification inventés.
- Sitemap : https://www.tacivora.com/sitemap.xml
- Pages de comptes hors index ; API toujours protégée. Le référencement n’accorde pas d’accès aux dossiers.
- Adresses inexistantes : HTTP 404 réel, sans renvoi vers l’accueil.

## Contenu
- Ressources : /ressources
- Passation d’un dossier en cabinet comptable.
- Checklist de passation.
- Absence d’un collaborateur.
- Reprise des dossiers d’un nouveau collaborateur.
- Liens depuis l’accueil, le pied de page et entre guides.
- Pistes de requêtes fondées sur le produit, sans volume ni difficulté de recherche vérifiés. Le connecteur Ubersuggest est indisponible dans cette session.

## Contrôles
- npm run check:seo : 14 pages publiques contrôlées dont 11 indexables ; 7 routes de compte exclues du sitemap.
- npm test : 91 tests réussis, 4 ignorés ; aucun test en échec. Les tests ignorés ne sont pas une preuve de parcours réel.
- node scripts/check-client-secrets.mjs : aucun secret dans la compilation.
- node scripts/verify-seo-live.mjs : réponses HTTP, canonical, robots, H1, sitemap/XML, robots/TXT, image sociale, 404, santé API et refus 401 de /api/state.
- Preuves : artifacts/seo-build-check.json, artifacts/seo-live-check.json, artifacts/seo-regression-tests.txt.

## Exploitation
Le build génère automatiquement les pages statiques et le sitemap. Ajouter un guide dans src/resource-content.ts puis sa réécriture dans vercel.json ; relancer les contrôles et publier.
Ne pas rétablir un noindex global. Conserver la balise google-site-verification de index.html après validation de Search Console.
La page de confidentialité et les mentions en préparation restent consultables mais hors sitemap et non indexables.
L’indexation et le classement dépendent de Google ; aucun délai ni position n’est garanti. Les actions éditoriales suivantes seront guidées par les impressions et requêtes réelles de Search Console, puis par les questions des cabinets pilotes.

## Search Console
- Propriété https://www.tacivora.com/ validée par balise HTML, compte du porteur du projet.
- Sitemap traité avec succès le 6 novembre 2026 : 11 pages découvertes.
- Capture : artifacts/google-sitemap-success.png.
- L’historique d’inspection de l’accueil indiquait une exclusion noindex lors de la dernière exploration du 31 octobre ; la version publiée corrige ce blocage.

- Test Google de l’URL active : Google a accès à cette URL ; la page peut être indexée.
- Demande d’indexation de l’accueil acceptée : ajout à la file d’exploration prioritaire. Capture : artifacts/google-indexation-requested.png.
- Amélioration finale : le HTML public reste visible pendant le chargement du code interactif, sans passage par un écran vide.

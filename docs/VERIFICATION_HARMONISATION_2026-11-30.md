# Landing harmonisée — 30 novembre 2026

Publication : https://9560b62a.tacivora.pages.dev / https://www.tacivora.com.
Nouvelle base complète : `artifacts/cohesion-release/site`, construite depuis `artifacts/discovery-release/site`. Ne pas repartir des anciennes préparations de landing.

Les quatre scènes animées, la matrice, les photos et les captures du logiciel sont conservées. Les quatre cartes d’introduction utilisent une composition horizontale en deux colonnes, avec les mêmes surfaces glacier/lavande, arrondis, textes graphite et espacements que les autres démonstrations. La section connecteurs remplace l’imitation du chat par des documents, un écart à vérifier et des passages cités ; ses deux bandes de logos et ses trois vues automatiques restent actives. Le calculateur est conservé. La matrice utilise des couleurs de texte plus foncées et des surfaces blanches opaques. Les quatre cartes de sécurité ajoutées précédemment sont retirées sur toutes les pages publiques ; les textes et pages de confidentialité restent disponibles.

Fichiers : `public/landing-cohesion.css`, `public/landing-value.js`, `public/landing-tour.js`, `scripts/prepare-cohesion.mjs`. Les imports portent la version `cohesion-1`. Les pages publiques chargent le nouveau CSS après `brand-harmony.css` et ne chargent plus le module d’ajout des cartes de sécurité.

Contrôles : `tests/cohesion.browser.mjs` à 1440 et 390 px, inspection des captures, trois vues et ouverture des passages, deux animations de connecteurs, présence des quatre scènes et des quatre lignes de matrice, absence de débordement horizontal et d’erreurs navigateur. `scripts/verify-cohesion-preservation.mjs` compare les empreintes : 131 fichiers de médias/polices conservés et 172 fichiers du logiciel inchangés. Le script de vérification de publication compare neuf fichiers en ligne.

Preuves : `artifacts/cohesion-qa/checks.json`, `preservation.json`, `release-live.json` et captures de contrôle. Les images marketing ne sont pas remplacées par les captures de contrôle.

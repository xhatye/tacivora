# Navigation publique et bleu uniforme — 4 décembre 2026

Demande : donner un vrai relief 3D au repère RGPD, synchroniser la barre de navigation des pages publiques et remplacer les dégradés bleus de l'accueil et du bas de page par une couleur unie.

Le composant de navigation déployé était déjà partagé, mais les styles de pages lui appliquaient une surface blanche et un contour différents. `public/public-shell.css` devient la règle commune pour cette navigation : même fond gris, typographie, bouton de démonstration et comportement de réduction au défilement. Les variantes du bouton/menu sur Tarifs sont retirées du composant partagé. Les prix et boutons de choix d'offre restent inchangés.

Les grandes surfaces bleues `.pv-hero` et `.lt-footer-frame` utilisent un aplat **#172CC0**, sans couche de gradient ni de bruit. La référence WGSN fournie ne livre pas une conversion RGB officielle de Coloro dans les éléments récupérés : cette teinte numérique est échantillonnée dans la précédente image sculpturale bleue fournie par le porteur. Le code physique Luminous Blue publié par WGSN/Coloro est 125–28–38 ; ne pas présenter la valeur CSS comme sa conversion officielle. Le panneau blanc du footer et les autres sections conservent leur composition.

Le repère RGPD utilise une véritable étoile 3D générée, optimisée en PNG transparent 192×192, 36 578 octets. `PrivacyMark` la dispose douze fois avec des coordonnées régulières dans une couronne. La ressource partagée n'est téléchargée qu'une fois par URL et sert au footer et à Sécurité. Aucun texte de certification n'est ajouté ni modifié.

La génération de la couronne complète a été écartée, car elle comportait onze étoiles ; seul le rendu d'étoile individuel sert au produit. Original conservé dans `artifacts/luminous-sync/rgpd-star-3d-source.png`, ressource publique `public/brand/rgpd-star-3d.png`.

La publication est préparée à partir de la version acceptée `artifacts/gdpr-mark-release/site`, sans compiler la source globale qui contient toujours l'import préexistant manquant `landing-relay.css`. Le script `prepare-luminous-shell-release.mjs` rend le composant de repère isolément, adapte uniquement les références et le composant de navigation partagé, et ajoute le style commun. Les modules modifiés et leurs importeurs reçoivent des URL versionnées pour éviter un mélange avec l'ancienne navigation en cache ; les anciennes URL de modules restent disponibles.

Vérifications locales : cinq pages (accueil, Sécurité, Tarifs, FAQ, Confidentialité), 1440 et 390 px, dimensions/couleur/arrondis/bouton de la barre au repos et après défilement, menu avec fermeture Échap, prix 149/299, absence de débordement et d'erreur JavaScript, chargement des douze étoiles, bleu uniforme mesuré sur les deux surfaces. TypeScript et syntaxe des modules vérifiés. Scan des ressources publiées contre 19 valeurs secrètes locales connues : aucune correspondance. Aucun backend, reçu d'accord ou donnée de cabinet modifié.

Comparaison réelle avec la version acceptée : 482 fichiers identiques, 30 modifiés (principalement HTML et styles), 16 ressources ajoutées, dont les modules versionnés. Rapports : `artifacts/luminous-sync/accepted-baseline-diff.json`, `cache-versions.json`, `qa/checks.json`.

Source de la référence physique : [WGSN — Luminous Blue](https://www.wgsn.com/en/wgsn/press/press-releases/wgsn-and-coloro-reveal-colour-year-2027-luminous-blue-and-s-s-27-key).


Publication finale : https://3adf2c6b.tacivora.pages.dev (branche main). Sur https://www.tacivora.com, les six cas Accueil/Sécurité/Tarifs × 1440/390 px passent : navigation au repos/après défilement, menu, étoiles et aplats. Rapport : artifacts/luminous-sync/production-qa/checks.json.

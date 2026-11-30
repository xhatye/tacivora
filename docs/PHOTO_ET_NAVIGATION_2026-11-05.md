# Photo réelle, menu et FAQ — 5 novembre 2026

## Présentation

La photographie `pexels-a-darmel-8133852.jpg`, fournie par le porteur, est copiée sans modification dans `public/brand/cabinet-real-hero.jpg` (4756 × 3171). Le cadrage responsive, la teinte bleue et les fondus sont des couches CSS dans `src/hero-photo.css`. Aucun visage ni élément de la photographie n’a été généré. Les photographies générées précédentes ne sont plus référencées dans les composants TSX.

Les flèches décoratives des boutons, liens et cartes sont retirées dans les pages et l’application. Les commandes précédent/suivant de la galerie conservent des libellés visibles. Les touches de navigation au clavier et les commandes fonctionnelles d’export sont conservées.

Le bouton à neuf points ouvre le même menu sur l’accueil et les pages publiques secondaires. Le panneau comporte les fonctionnalités, les étapes, les cas d’usage, la FAQ, les tarifs, la sécurité, les liens de démarrage et de contact. Le dialogue natif bloque l’arrière-plan, contient le focus, se ferme avec Échap, son bouton ou un clic sur le fond, et restitue le focus au déclencheur. Le panneau défile dans les petites hauteurs ; son en-tête reste visible. L’animation respecte la préférence de mouvement réduit.

La FAQ comporte neuf questions, dont quatre nouvelles sur les cabinets concernés, la transmission du savoir, le travail à plusieurs et les informations manquantes. Les liens d’ancrage fonctionnent aussi après un chargement depuis une page secondaire.

## Vérifications

- Compilation serveur, TypeScript et Vite réussie.
- Sept tests du guide public réussis ; aucun service de chat externe ajouté.
- Contrôle de 50 fichiers client contre 14 variables secrètes : aucun secret détecté.
- Rendu local inspecté sur ordinateur, à 1024 × 768 et à 390 × 844 ; pas de débordement horizontal observé.
- Menu, touche Échap, retour du focus, confinement du focus, fond cliquable, restauration du défilement et lien tarifs → FAQ vérifiés dans le navigateur.
- FAQ ouverte et texte vérifié ; ancrage positionné à 112 px sous le haut du viewport.
- Version publique : photographie chargée en 4756 px, neuf questions et zéro icône de flèche directionnelle décorative dans l’accueil inspecté ; aucune erreur console relevée.
- Santé HTTP 200, données privées HTTP 401 sans session, photographie HTTP 200. `realDataAllowed=false` conservé.

## Livraison

Déploiement `dpl_791BdA8Xadm6QxdnTKC2Ba7k3qdx`, état READY, puis promotion sur https://www.tacivora.com. Version précédente : `dpl_AyAMnGLqKDt6ch7bgT9rCw9YG6jk`.

Preuves visuelles dans `capture/proofs/real-photo-hero-live-2026-11-05.png` et `capture/proofs/nine-dot-menu-live-2026-11-05.png`.

Les tarifs, les paiements différés, les coordonnées de l’exploitant en attente et les conditions d’accès aux données réelles restent identiques. Aucun compte, droit de cabinet ou paramètre IA modifié.

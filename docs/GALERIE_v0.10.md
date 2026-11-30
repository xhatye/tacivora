# Tacivora — Galerie de vues entières v0.10

28 octobre 2026. Remplace les gros plans et compositions v0.9 refusés par le porteur.

Trois vues présentent le dossier client, l’entretien de passation et la fiche validée. Chaque image est affichée en entier, réduite proportionnellement, sans fenêtre SVG, masquage, découpe, superposition ou agrandissement des pixels. Les cartes ont des largeurs et hauteurs différentes. La galerie ordinateur est plafonnée à 1120 px ; le visuel d’ouverture ordinateur/téléphone approuvé est conservé. Les mentions « Le produit, en images », les légendes techniques et le texte expliquant les aperçus sont supprimés.

À 700 px et moins, chaque vue utilise une image mobile distincte, dans une colonne avec défilement normal. Les trois images peuvent s’ouvrir dans le dialogue accessible existant. Le bouton d’agrandissement occupe une marge sous l’image et ne la recouvre pas.

## Provenance des six fichiers

- Dossier ordinateur : capture complète de viewport existante 1120 × 800. Ce viewport n’est pas une capture de tout le document défilant.
- Dossier mobile : capture complète existante 390 × 850, sur la checklist du même dossier.
- Entretien ordinateur et mobile : nouveaux exports des panneaux entiers, respectivement 1044 × 995 et 464 × 1155.
- Fiche ordinateur et mobile : nouveaux exports des panneaux entiers, respectivement 1044 × 861 et 464 × 931.

Les exports JPEG ont été réencodés en PNG sans redimensionnement ni découpe ; cette conversion ne restaure pas de détail absent des originaux. Aucun visuel du produit n’a été inventé ou généré par IA. Le dossier et les personnes appartiennent à la démonstration fictive. L’essai de capture par tuiles a été abandonné ; il n’est pas utilisé dans le résultat livré.

## Vérification

Compilation TypeScript/Vite réussie. Contrôle de 34 fichiers compilés contre 12 variables privées : aucun secret détecté. Galerie mesurée à 490 px sur 1120 × 640, 524 px sur 1280 × 720 et 564 px sur 1366 × 768 et 1440 × 900, titre et marges compris. À ces tailles, la section tient dans un écran après défilement à son début. Sur 320 et 390 px, absence de débordement horizontal, proportions conservées et aucune image agrandie au-delà de sa résolution native. Les commandes des trois dialogues et la fermeture par Échap ont été contrôlées ; aucune erreur console observée lors du contrôle local.

Les sources de conformité, études, tarifs et protections du produit restent ceux des versions précédentes. Cette retouche ne lève aucun prérequis du pilote réel. Réimporter TACIVORA_SOURCE_v0.10.zip et TACIVORA_SPECIFICATION_PRODUIT_v1.10.md pour poursuivre.

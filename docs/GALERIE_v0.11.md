# Tacivora — Six illustrations produit v0.11

28 octobre 2026. Le porteur précise que sa référence Pennylane était dézoomée et remplace la demande de petites captures entières par six visuels de fonctions, avec une composition comparable à la référence à taille normale.

## Observation avant réalisation

La page https://www.pennylane.com/fr a été visitée dans le navigateur. La galerie observée utilise douze colonnes : 6/3/3, puis 4/4/4. Les cartes ont une hauteur de 490 px et un espacement de 20 px ; les deux rangées occupent environ 1000 px avant le titre et les marges. Leurs visuels mélangent PNG de grande résolution et SVG : par exemple la facturation utilise un PNG natif de 1697 × 828, les achats un SVG, et l’IA un PNG de 1200 × 1120. Ce ne sont pas six pages complètes réduites. Les illustrations mettent en scène des éléments d’interface sélectionnés. Aucun fichier, texte commercial ou code de Pennylane n’a été repris.

## Réalisation

Six illustrations SVG originales, dans ProductIllustrations.tsx, sont présentées par ProductFeatureGallery.tsx :

1. Dossier client : consigne, interlocutrice et point à reprendre.
2. Entretien guidé : question, explication et progression.
3. Validation : fiche, auteur et personne qui l’a relue.
4. Recherche sur mobile : question, passage retrouvé et référence à la fiche.
5. Sources : lien vers l’explication d’origine.
6. Reprise : liste des premières actions du collègue.

Les formes et les textes sont vectoriels, sans grossissement de fragments JPEG. L’illustration mobile utilise le contour raster fourni par le porteur, conservé à sa résolution d’origine ; l’intérieur et les cartes associées sont vectoriels. Le téléphone approuvé du héros reste inchangé. Aucun visuel généré par IA n’est nécessaire pour ces interfaces. Les illustrations simplifient les fonctions existantes ; ce ne sont pas des captures littérales de l’application.

Une nouvelle capture de contrôle du dossier réel de démonstration a été enregistrée à 1440 × 900 dans Tacivora-v011-source-dossier.jpg. Les repères de la galerie sont ceux d’Atelier Lumière et du cabinet fictif Horizon ; les formulations des illustrations sont condensées. Aucun gain financier ni résultat client n’est ajouté.

La grille reprend les proportions 6/3/3 et 4/4/4, avec une largeur maximale de 1280 px, des cartes de 480 px (504 sur grand écran), un espacement de 24 px et des titres de 22–24 px. Elle conserve le fond neutre, Mona Sans et les accents glacier. Une colonne est utilisée sur téléphone, deux sur tablette avec le dossier en largeur complète. La première illustration dispose d’une composition mobile distincte. Les titres et les visuels restent séparés. Les six cartes ouvrent la démonstration ou le parcours guidé, avec focus clavier visible et effets de survol désactivés en mouvement réduit. Les légendes techniques restent absentes.

## Vérification

Six cartes et un visuel actif par carte contrôlés sur 320 × 780, 390 × 844, 768 × 1024, 1280 × 720 et 1440 × 900. Aucun débordement horizontal ni chevauchement du titre avec le visuel n’a été relevé. Contrôles visuels des deux rangées et du mobile. Le premier essai de mesures après changement d’onglet avait conservé le viewport précédent ; il a été écarté et remplacé par les mesures effectives de TACIVORA_RESPONSIVE_v0.11.json. Ne pas prétendre que les deux rangées tiennent sur un écran standard : le défilement est désormais intentionnel et conforme à la clarification du porteur.

Voir TACIVORA_VERIFICATION_v0.11.json pour la compilation, la publication et les contrôles publics. Cette évolution de présentation ne modifie pas les conditions du pilote, les tarifs ou les décisions différées.

# Tacivora — Galerie de gros plans v0.9

28 octobre 2026. Remplace la galerie symétrique v0.8, refusée par le porteur : les aperçus étaient des bandes trop étroites pour comprendre l’interface.

## Composition

Six cartes présentent les fonctions existantes d’un même dossier fictif : consignes, entretien, relecture, recherche mobile, sources et checklist. Première rangée de largeurs 6/12, 3/12, 3/12 ; seconde rangée de trois cartes 4/12. Les deux rangées ont des hauteurs différentes, dans une grille adaptée à la hauteur de l’écran et plafonnée à 600 px. La galerie peut atteindre 1280 px de large. Le titre est raccourci et les textes secondaires sont retirés des cartes pour laisser la place aux visuels.

Les aperçus sont des compositions de gros plans de vraies captures, avec des cadrages propres à chaque fonction. La fiche du dossier est montrée comme une carte entière ; l’entretien expose sa question et son champ de réponse ; la relecture montre le titre, le statut Validée et la provenance ; le mobile utilise le contour fourni et des extraits de réponse/citation ; les sources et la checklist montrent leurs éléments utiles. Les fragments ne sont pas présentés comme de nouveaux écrans fonctionnels. Les captures complètes s’ouvrent au clic dans le dialogue existant. Les six fonctions existaient déjà dans le produit.

ProductBentoPreview.tsx affiche les fichiers JPEG d’origine dans des fenêtres SVG, avec masquage de débordement. Les pixels des captures ne sont ni redessinés ni modifiés. Les fonds et cadres de présentation utilisent le CSS de Tacivora ; ni code, ni assets, ni textes de Pennylane ne sont copiés. La référence guide la variété des formats et la place donnée à l’interface. Aucun visuel n’est généré par IA.

## Captures et contenu

Captures supplémentaires prises dans /demo?capture=clean, sans barres, au format 390 × 850 :

- fiche-mobile-detail.jpg : fiche publiée Collecte des justificatifs, version 1, auteur Camille Moreau et validation Léa Martin, avec référence à l’entretien.
- entretien-mobile-detail.jpg : question et réponse fictive sur l’interlocutrice Julie et la collecte des pièces.
- checklist-mobile-detail.jpg : trois actions de reprise, dont une cochée ; progression fictive à 33 %.

Les captures précédentes du dossier et de la recherche mobile restent utilisées. Les informations affichées sont celles du cabinet de démonstration, sans résultat client ni chiffre de performance ajouté. Les 33 % décrivent uniquement l’état de cette checklist fictive. La mention « Extraits de la démonstration · données fictives · recherche en mode documentaire » est visible sous les cartes.

Le héros ordinateur/téléphone approuvé reste celui de v0.7/v0.8. PhoneCapture.tsx et les styles communs de ce héros ne sont pas modifiés. Le fond neutre, Mona Sans et les accents glacier sont conservés. Études, références des prestataires, tarifs, comptes et IA restent hors de cette retouche.

## Vérification

Mesures locales, titre et pied de section compris, arrondies au pixel supérieur : 763 px sur 1920 × 1080 et 1440 × 900 ; 747 px sur 1366 × 768 ; 707 px sur 1280 × 720 ; 627 px sur 1120 × 640. La galerie tient dans ces viewports, après défilement à son début, sans modifier le zoom. Aucun débordement horizontal constaté. À largeur tablette, deux colonnes ; à 700 px et moins, une colonne avec défilement normal. Un gros plan mobile distinct remplace le cadrage large du dossier pour préserver la lecture.

Les six boutons d’agrandissement et leur fermeture Échap sont vérifiés. Rendus 390 et 320 px contrôlés ; aucune erreur console observée pendant ces vérifications. La compilation TypeScript/Vite et la recherche de secrets sont contrôlées. Pas de réexécution des suites backend pour cette modification de présentation.

Voir TACIVORA_VERIFICATION_v0.9.json pour le déploiement, les vérifications publiques et l’intégrité des fichiers. Réimporter TACIVORA_SOURCE_v0.9.zip et TACIVORA_SPECIFICATION_PRODUIT_v1.9.md pour continuer. Les prérequis de pilote réel et les décisions différées restent ceux des versions antérieures.

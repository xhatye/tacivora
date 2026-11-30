# Tacivora — Galerie compacte v0.8

28 octobre 2026. Retouche de la deuxième section de présentation, à partir de la comparaison fournie avec Pennylane. Le héros ordinateur/téléphone approuvé est conservé.

## Présentation livrée

- Galerie limitée à 1120 px de large, en quatre cartes égales sur deux colonnes et deux lignes sur ordinateur. Aperçus recadrés en CSS ; fichiers JPEG complets et contenu du produit inchangés.
- Hauteur des cartes adaptée à la hauteur du viewport, entre 192 et 240 px. Espacements et titres de section réduits ; titres et descriptions des aperçus raccourcis. Titres complets et images originales conservés dans le dialogue au clic.
- Hauteur totale mesurée, titre et pied de section compris : environ 702 px sur 1920 × 1080, 1440 × 900, 1366 × 768 et 1280 × 720 ; environ 622 px sur 1120 × 640 ; environ 593 px sur 800 × 600. La section tient dans ces viewports après défilement à son début, sans modifier le zoom navigateur.
- À 700 px de large et moins : une colonne lisible, avec défilement vertical normal. L’objectif « un écran » s’applique à la vue ordinateur ; le mobile ne compresse pas les quatre captures sur un seul écran.
- Le CSS de galerie est limité à .pc-gallery. Le héros, le cadre fourni, les captures sans barres, les études, le simulateur et le fonctionnement du produit sont conservés.

## Visuels officiels ISO et SOC

Des marques officielles existent ; leur présence publique ne donne pas un droit général de les afficher comme sceaux de Tacivora.

- [ISO — Certification](https://www.iso.org/certification.html) et [nom et logo](https://www.iso.org/iso-name-and-logo.html) : ISO ne réalise pas les certifications et n’autorise pas son logo à cette fin. Les marques d’organismes certificateurs ont leurs propres conditions.
- [AICPA — SOC Logos for Service Organizations](https://www.aicpa-cima.com/resources/download/soc-for-service-organizations-logo-guidelines-for-service-organization) : logo destiné aux organisations ayant reçu un rapport SOC admissible, avec conditions et inscription. Aucun rapport SOC propre à Tacivora ni droit d’utilisation correspondant n’est acquis.

Les références typographiques existantes sont donc conservées, attribuées aux prestataires, avec les liens vers leurs déclarations. Aucun sceau officiel copié ou reconstitué, fausse certification, inscription, achat ou acceptation de conditions n’est ajouté. Cette partie de la demande est traitée par vérification des droits et conservation des références vérifiables, plutôt que par l’ajout de logos sans droit établi.

## Vérification et reprise

TypeScript/Vite compilés ; formats ordinateur ci-dessus et mobiles 390/320 vérifiés sans débordement horizontal. Agrandissement d’une capture complète et du téléphone, fermeture Échap et absence d’erreur console contrôlés. Aucun test backend supplémentaire n’est exécuté pour ce changement de mise en page ; les résultats v0.7 restent historiques.

Voir TACIVORA_VERIFICATION_v0.8.json pour le déploiement et les contrôles publics. Réimporter TACIVORA_SOURCE_v0.8.zip et TACIVORA_SPECIFICATION_PRODUIT_v1.8.md pour poursuivre. Les conditions de pilote réel, tarifs approuvés, paiements reportés et précautions de confidentialité des versions antérieures restent applicables.

# Refonte du site public de Tacivora

## État initial

Le site français utilise React 19, TypeScript et Vite. Les pages publiques sont prérendues dans la compilation, avec leurs métadonnées, les données structurées et le plan de site. Cloudflare Pages sert ces pages. L’espace cabinet utilise Clerk, une API et une base Supabase. Stripe est utilisé pour les parcours de souscription existants. La démo est indépendante du cabinet et utilise des données fictives. L’accueil, l’aide et le site disposent déjà de chemins vers les fonctions de passation.

Les capacités à montrer sont l’entretien guidé, les documents sources, la validation par un autre membre autorisé, le chat sur les fiches accessibles, les droits par dossier, les actions de reprise et le suivi du portefeuille TVA. Les deux tarifs publics restent définis dans `src/commercial-offers.ts`, à 149 € et 299 € par mois. Les textes juridiques, l’authentification et le traitement des paiements restent dans leurs composants et services existants.

## Observation de Dovetail

La référence a été observée dans Chromium et avec Chrome DevTools MCP et REA. Les relevés comprennent les positions intermédiaires du défilement, le retour en arrière, les dimensions et styles calculés, les formats de ressources, les transitions et les compositions à sept largeurs comprises entre 360 et 1 920 px. Les données brutes, captures et vidéos sont dans `capture/marketing-reference/`. Les pages Chat, Digital Twins, AI Channels, AI Agents, Entreprise, Tarifs et plusieurs études de cas ont aussi servi à examiner l’application de la hiérarchie aux pages internes.

| Partie observée | Éléments constatés à 1 440 px | Application à Tacivora |
| --- | --- | --- |
| Accueil et navigation | Le titre de 160 px avec une hauteur de ligne de 140 px précède une introduction en plusieurs chapitres. Le menu mobile remplace la navigation horizontale. | Accueil en deux colonnes avec hiérarchie forte, et navigation mobile dans un panneau clavier. |
| Contexte et ingestion | Intertitres de 96 px avec hauteur de ligne de 100 px. Les compositions associent texte éditorial, images et éléments rendus dans le navigateur. | Une composition montre des documents qui convergent vers une fiche de passation. |
| Présentation de l’IA | Contrôles à côté d’un aperçu de conversation et d’éléments superposés. | Trois questions explorables font évoluer la réponse et la fiche citée dans un exemple fictif. |
| Défilement guidé | Un chapitre épinglé combine déplacement, superposition et changement de contenu lors du défilement. Plusieurs calques changent entre les positions capturées. | Trois étapes animent les feuilles et un tracé continu autour d’un dossier. Le défilement inverse ramène aux états précédents. Les boutons restent disponibles sur mobile et en mouvement réduit. |
| Présentation des offres et de la confiance | Les pages spécialisées ajustent la densité et l’ordre des contenus à leur objectif. | La page tarifs met les deux offres et leur comparaison au premier plan. Sécurité, guides, aide, contact, essai et documents légaux partagent les mêmes couleurs, espacements et navigation. |

Les scripts utilisent des données de démonstration du produit et des composants originaux. Les mises en scène n’effectuent ni modification de dossier ni requête au modèle. Le bouton d’accès à la démo ouvre le véritable espace d’essai.

## Mise en œuvre et vérification

- SVG et CSS pour les diagrammes, les feuilles superposées et les cartes de démonstration. Un écran existant de Reprise TVA est chargé à la demande. La carte de partage est générée par `scripts/render-marketing-social.mjs`.
- GSAP ScrollTrigger est chargé à l’approche du chapitre animé sur ordinateur et désactivé si le mouvement est réduit. Les menus, boutons et états du chat utilisent des transitions CSS.
- Le fichier de police destiné au site public pèse 50 456 octets. Il est généré à partir du fichier Mona Sans fourni par le projet, en limitant les variantes et les caractères aux besoins du site.
- `tests/marketing.browser.mjs` contrôle les routes publiques, les tailles d’écran, le clavier, la simulation, la progression et l’inversion du défilement, la présentation des offres et l’ouverture de la démo. `TACIVORA_PERFORMANCE=1` mesure la page d’accueil sur ordinateur et en profil mobile 4G simulé.
- `scripts/check-seo.mjs` contrôle les routes prérendues, les canoniques, le plan de site, les métadonnées, les liens et l’exclusion de l’espace authentifié.
- Le précédent déploiement Pages et son artefact `artifacts/cloudflare-usage-chart` permettent de rétablir la version antérieure du site public. La refonte ne comporte pas de déploiement de l’API ni de modification de la base ou de Stripe.

La vérification a couvert 17 pages publiques et 71 combinaisons page–largeur dans Chromium. WebKit a couvert 22 combinaisons sur ordinateur et mobile. La validation en ligne a parcouru la démo, les formulaires de connexion et d’inscription avec Google, ainsi que la redirection de l’offre Essentiel vers l’inscription. Les quatre contenus juridiques prérendus ont été comparés exactement aux fichiers du précédent déploiement. La suite en série compte 151 tests réussis et 5 ignorés. Un test TVA a donné un résultat intermittent lors de l’exécution parallèle et a réussi seul puis en série.

Sur la version finale de production, le LCP médian de l’accueil est de 312 ms sur ordinateur et de 688 ms en 4G mobile simulée avec processeur ralenti à ×4. Aucun décalage de mise en page n’a été mesuré sur ces six chargements. Les plus longues interactions observées durent 48 ms sur ordinateur et 160 ms sur mobile. Chaque profil compte trois chargements à froid. Ces résultats de laboratoire ne constituent pas des mesures d’INP auprès des visiteurs réels.

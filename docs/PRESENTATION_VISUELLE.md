# Tacivora - page de présentation visuelle

27 octobre 2026. Cette direction complète les règles de fond neutre et de dégradés glacier sélectifs.

## Intention

Faire comprendre la passation au premier regard avec des illustrations de produit et un texte court. Conserver Mona Sans locale, les quatre couleurs glacier, les deux gris de texte et les espacements fondés sur 8 px. Le fond global reste gris très clair. Certaines cartes et les illustrations portent les dégradés ; les surfaces de lecture restent principalement blanches.

## Parcours livré

1. Définition explicite : logiciel de passation des dossiers clients entre un collaborateur et son successeur. Exemple animé en quatre scènes : entretien, regroupement des sources, validation par Nora, reprise par Thomas. Une lecture dure environ 19 secondes, puis s’arrête ; pause, choix d’étape et relecture disponibles. Mise en pause hors champ ou lorsque l’onglet est masqué.
2. Exemple interactif en trois étapes : entretien guidé, relecture d’une fiche avec sa source, recherche d’une fiche validée et checklist de reprise. Sélection au clic ou au clavier, sans lecture automatique.
3. Trois exemples interactifs remplacent le précédent avant/après générique : habitude client, procédure récurrente et point ouvert. Pour chaque cas : explication du collaborateur, fiche après relecture, source et action du repreneur. Le premier résultat est directement visible ; la sélection change l’exemple et un bouton rejoue son apparition.
4. Trois cas d’usage illustrés : départ, absence, arrivée d’un collègue.
5. Accès à la démo depuis l’en-tête, le début et la fin de page.
6. Illustration vectorielle originale des deux collaborateurs à leur bureau et du dossier commun : qui explique, où le savoir est conservé, qui reprend.
7. Schéma du rôle prévu de l’IA : sources → proposition de brouillon → validation humaine. La fonction prévue et son absence dans la démo actuelle sont explicites.

L’exemple Atelier Nord est fictif et sert à expliquer le parcours ; il n’est pas présenté comme une capture exacte de l’application. Aucun client, témoignage, gain chiffré ou certificat n’est inventé. La note de bas de page précise que la démo utilise une recherche documentaire, des données fictives locales et que l’IA générative reste à intégrer.

## Implémentation et accessibilité

- `src/Landing.tsx` : présentation autonome, sélecteur d’étape avec rôles tab/tablist/tabpanel, libellés des schémas et liens internes. Révélation progressive des sections à leur entrée dans le champ.
- `src/PassationStory.tsx` : quatre scènes avec commandes, minuteur nettoyé, reprise après pause et respect du mouvement réduit.
- `src/HandoverScene.tsx` : illustration SVG des collaborateurs, dossier et échanges.
- `src/KnowledgeExamples.tsx` : cas concrets et résultats structurés ; bouton de relecture conservant le focus.
- `src/landing.css` et `src/landing-explainer.css` : règles limitées à la présentation ; fond neutre et composants adaptatifs.
- Les flèches du clavier, Début et Fin permettent de choisir une étape ; l’orientation annoncée suit la disposition à l’écran. Le focus reste visible.
- Les animations respectent `prefers-reduced-motion`. La lecture automatique est alors désactivée et les étapes restent sélectionnables. Aucun défilement automatique du document ni boucle de lecture permanente.
- Le démarrage de la démo remet le défilement en haut du tableau de bord.
- Illustrations originales en code, avec le monogramme déjà livré ; aucune dépendance visuelle distante ajoutée.

## Vérification

Construction TypeScript/Vite réussie. Contrôles navigateur sur ordinateur à 1440 px et mobile à 390 et 320 px : marges, lisibilité, étapes interactives, clavier, navigation interne et accès à la démo. Une correction à 320 px empêche le dernier onglet de dépasser. La vérification du déploiement et les preuves visuelles figurent dans `VERIFICATION_PRESENTATION.md`.

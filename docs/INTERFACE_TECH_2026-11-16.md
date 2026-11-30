# Interface de travail — 16 novembre 2026

## Résultat

Refonte de l’application et de la démonstration : navigation ardoise compacte, espace de travail clair, tableaux denses, panneau de détail et contrôles cohérents. La police Mona Sans et les accents glacier de Tacivora sont conservés. La page de présentation ne fait pas partie de cette refonte.

La référence utilisée est l’explorateur d’objets documenté par Palantir : https://www.palantir.com/docs/foundry/object-explorer/view-results . La logique de tableau, filtres et aperçu a été adaptée ; aucun élément de marque ou contenu de Palantir n’a été repris.

## Fonctions

- Accueil : compteurs calculés sur les données accessibles, liste des éléments à traiter, actions par dossier et dernières fiches sous forme de tableau.
- Passations : recherche sans accents sur dossier, référence, action et blocage ; filtre par responsable ; tri par échéance, nom ou relectures restantes.
- Les compteurs filtrent les dossiers à organiser, bloqués, à relire ou en retard.
- Le panneau de détail suit le dossier sélectionné et donne accès au plan de reprise, aux fiches et aux questions.
- Bibliothèques : tableaux par défaut, avec vue en grille conservée.
- Actualisation manuelle de l’état par le bouton de la barre supérieure.
- Paramètres, formulaires et recherche sourcée harmonisés avec le nouvel espace de travail.

## Périmètre et protections

Les contrôles de permissions serveur, les routes de mutation, la facturation et la base partagée n’ont pas été modifiés. Les nouvelles vues réutilisent les données autorisées et les opérations existantes. Aucun graphique de performance ou chiffre de gain commercial n’a été inventé.

Les essais d’édition ont porté uniquement sur les dossiers fictifs de la démonstration locale. Aucun nouveau test d’écriture dans la base de production n’était nécessaire pour cette refonte. Le contrôle de santé confirme toujours `realDataAllowed: false` ; la refonte ne constitue pas une validation des prérequis du pilote réel.

## Validation

- Suite : 108 tests, 103 réussis, 0 échec, 5 ignorés faute de configuration des services externes concernés.
- Compilation TypeScript et Vite réussie.
- Contrôle SEO : 11 pages indexables, 15 pages publiques vérifiées, 7 routes privées exclues.
- Vérification des fichiers clients : aucun secret détecté.
- Contrôles navigateur : accueil, tableaux et ouverture d’un dossier, recherche et ouverture de la source, recherche sans accents, filtre des responsables, panneau de détail, modification du plan fictif et actualisation des compteurs.
- Profil de reprise vérifié localement : actions réservées à l’administration absentes.
- Contrôles à 390, 820 et 1440 pixels : pas de débordement horizontal de la page. Les tableaux larges conservent leur propre défilement horizontal ; le détail peut être masqué.
- Vérification publiée : filtres et panneau des passations, paramètres d’équipe lisibles, menu et accueil mobile.
- Santé du déploiement : HTTP 200 ; lecture anonyme de l’état du cabinet : HTTP 401.

## Fichiers principaux

`src/workbench.css`, `src/WorkbenchHome.tsx`, `src/workbench-model.ts`, `src/CampaignWorkspace.tsx`, `src/WorkspaceLibrary.tsx`, `src/App.tsx`, `tests/workbench.test.mjs`.

Les journaux et captures sont dans `artifacts/tech-*` et sont exclus de l’envoi Vercel. Captures : `tech-live-home.jpg`, `tech-live-desktop.jpg`, `tech-live-mobile.jpg`.

## Retour arrière

Version publiée et vérifiée : `dpl_6R9WvhrTwjtwj3PXgDQ7RduZnr3P`, état Vercel `READY`, promue sur https://www.tacivora.com/ le 16 novembre 2026. La vérification finale a aussi confirmé un contour de focus unique sur le champ de recherche et l’absence d’erreur dans la console de cette session.

Sauvegarde des sources précédentes : `artifacts/tech-backup-2026-11-15/`.

Déploiement avant refonte : `dpl_7wzW86A5ASaQqjLehPU9fn9XQYuD`, https://tacivora-anhrvxf5b-eythaxeythube-7795s-projects.vercel.app . Le rétablir par promotion Vercel en cas de retour arrière demandé.

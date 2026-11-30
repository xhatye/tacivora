# Visite guidée — 16 novembre 2026

Visite interactive de l’application : accueil, dossiers, passations, imports, bibliothèque, relecture et recherche sourcée, puis retour à l’accueil. Huit étapes pour l’administration et les responsables ; les imports et la validation sont retirés du parcours des repreneurs, la validation de celui des contributeurs.

Chaque étape ouvre la vue concernée et encadre un outil. Si l’outil manque (par exemple une passation vide), la présentation s’ancre sur le titre de la page. Aucune donnée n’est créée ou modifiée par la visite.

La visite s’ouvre automatiquement à la première utilisation dans ce navigateur. Fermer, passer ou terminer enregistre ce choix localement, séparément par utilisateur, cabinet, rôle et mode démo. Pas de synchronisation entre appareils. En cas de stockage navigateur indisponible, la visite reste utilisable mais le choix ne peut pas être mémorisé. L’ouverture automatique est désactivée sur les retours de facturation pour préserver ce parcours.

Relance : bouton « Visite guidée » dans la navigation et icône d’aide dans la barre supérieure, disponible sur mobile. Boutons précédent/suivant, progression, fermeture et touche Échap. Le fond est rendu inerte au clavier et aux technologies d’assistance pendant la visite ; le focus reste dans la fenêtre. Les animations respectent la réduction des mouvements.

Validation : 111 tests, 106 réussis, aucun échec, 5 tests dépendant d’une configuration externe ignorés. Compilation, contrôle SEO et recherche de secrets dans les fichiers clients réussis. Vérifications locales : ouverture automatique, parcours des étapes, précédent/suivant, fin, persistance après rechargement, relance et fermeture par Échap. À 390 px : fenêtre entièrement dans l’écran, sans débordement horizontal.

Fichiers : `src/GuidedTour.tsx`, `src/tour-model.ts`, `src/guided-tour.css`, intégration dans `src/App.tsx`, tests `tests/tour.test.mjs`. Aucun service externe ajouté.

Retour arrière avant cette évolution : `dpl_3AtonjW3zBWS4RoVWYBvrKkDH2W9`.

Publication : déploiement `dpl_EvvcG7AYaHFAr6hGMwVgCqNtWg1Q`, READY et promu sur www.tacivora.com. Ouverture automatique et passage à l’étape dossiers vérifiés sur la version publique ; console sans erreur dans cette session. Captures : `artifacts/tour-live-desktop.jpg` et `artifacts/tour-live-mobile.jpg`. Le déplacement automatique attend la présence de l’outil dans le nouvel écran ; sur mobile, la fenêtre se place en haut si l’outil est en bas.

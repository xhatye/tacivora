# Tacivora — vérification du 29 novembre 2026

## Livraison

Site : https://www.tacivora.com. Version de la présente livraison : https://dcbb3c8b.tacivora.pages.dev. API existante `tacivora-api` sur Supabase, région Paris. Les neuf fichiers de l’espace logiciel correspondent à la livraison ; sept fichiers publics et pages marketing sont restés identiques à la référence approuvée.

La compilation utilisait la clé publique Clerk de développement alors que le serveur utilisait déjà la production. La clé publique de production existante a été récupérée depuis l’intégration du projet et rapprochée de l’empreinte de la clé configurée sur le serveur. Le site utilise maintenant cette clé. Une compilation vers l’API hébergée refuse désormais une clé Clerk de développement. La connexion réelle du compte choisi par le porteur et l’ouverture de son cabinet ont été vérifiées. Les retours de connexion ont aussi un repli explicite vers `/espace`.

## Connecteurs

- Gmail : nouveau flux OAuth serveur, renouvellement et chiffrement des accès, sélection d’un libellé personnel vérifié par Google, lecture bornée à vingt messages, sans pièces jointes. Connexion réelle du compte choisi par le porteur réussie. Après accord explicite, création d’un seul libellé vide « Tacivora — test fictif », sélection et lecture réussies : zéro message. Aucun message privé n’a été ouvert pour les besoins du test ni importé dans Tacivora. Les imports de messages non vides et leur déduplication sont testés avec un fournisseur simulé.
- Microsoft : application et secret existants configurés ; connexion Microsoft réelle du compte choisi réussie. Le consentement OneDrive est présenté, en attente de l’accord du porteur avant d’accepter. Aucun fichier externe lu ou importé à ce stade. Un site SharePoint professionnel et son autorisation restent à vérifier séparément.
- Pennylane : tests de validation de société, chiffrement, import et déconnexion avec fournisseur simulé. Aucun compte ou sandbox fourni, aucune autorisation externe réelle obtenue. La procédure officielle prévoit une demande de sandbox intégrateur auprès de Pennylane : https://pennylane.readme.io/docs/getting-started. Aucune demande envoyée ni aucun abonnement ouvert.
- BOFiP : accès public conservé ; aucun compte externe requis.

L’ancien dossier de test nommé explicitement par le porteur n’avait pas de classification `dataScope`, ce qui bloquait correctement ses connexions. Après accord, seul ce dossier a été classé fictif, avec incrément de version. Les autres dossiers restent inchangés et les restrictions sur les données réelles sont conservées. Une erreur de chargement des statuts reste désormais visible et ne se transforme plus en message trompeur d’application non configurée.

La clé de chiffrement a été remplacée après accord explicite et vérification qu’aucun accès externe n’était enregistré. Les secrets Google et de chiffrement ont été enregistrés directement dans Supabase, sans fichier de secret local. La validation Google et celle de l’éditeur Microsoft restent distinctes d’une connexion de test autorisée.

## IA et vérifications

Trois demandes réelles sur le corpus fictif ont été vérifiées : réponse courte sur le contact, synthèse de reprise avec titres et listes, et réponse indiquant qu’un mot de passe est absent des sources. Les passages cités correspondent exactement au corpus. Un autre appel réel a produit trois tâches étayées par des passages exacts. Le modèle existant n’a pas été remplacé.

Les citations groupées produites par le modèle, telles que `[source:0, 1]`, affichent désormais un bouton par source vérifiée. Les index inconnus sont ignorés et les index répétés ne créent pas de doublons. Le rendu reste composé de nœuds React, sans HTML exécutable fourni par le modèle.

- Suite générale : 178 tests réussis, zéro échec ; cinq tests PostgreSQL initialement ignorés dans cet environnement.
- Ces cinq scénarios PostgreSQL ont ensuite été exécutés sur une base locale isolée avec TLS : 43 tests et sous-tests réussis, zéro échec, zéro test ignoré. Ils couvrent plusieurs comptes, invitations simulées, retrait d’accès, isolation, sources retirées, quotas, passation, sauvegarde et restauration isolée. Aucun e-mail ni paiement externe n’est déclenché. La base locale et ses identifiants ont été supprimés après arrêt du service.
- TypeScript et compilations navigateur/serveur réussis.
- Moniteur privé réel : HTTP 200, service disponible, sauvegarde récente. Ce résultat ne remplace pas un nouvel exercice complet de reprise sur l’hébergement actuel.

Les autorisations externes manquantes et les validations des fournisseurs ne sont pas présentées comme terminées. Aucun nouveau paiement n’a été activé et aucun accord n’a été accepté pour un cabinet.

## Publication des outils sur dossiers réels — 29 novembre 2026

Cette évolution remplace la restriction fictif uniquement pour les cabinets éligibles ayant accepté la nouvelle annexe. Aucun accord existant ni consentement de cabinet n’a été accepté ou réécrit automatiquement. Le serveur et l’espace sont publiés : https://4a3bbcbb.tacivora.pages.dev. Compilation TypeScript réussie, 185 tests dont 180 réussis et 5 PostgreSQL ignorés faute de base locale configurée pour cette exécution, aucun échec. Contrôle visuel local avec dossier synthétique : activation puis apparition du bouton de dictée. Sept pages/ressources publiques conservées à l’identique ; neuf fichiers publiés vérifiés par empreinte. Serveur disponible (200), état privé refusé sans authentification (401), sauvegarde récente. Les imports externes et l’IA de ce parcours ont été testés avec fournisseurs simulés, sans données réelles de clients. Voir OUTILS_DOSSIERS_REELS_2026-11-29.md.

## Parité compte connecté / démonstration — seconde correction

Publication finale : https://65157fe3.tacivora.pages.dev. Le compte connecté de test avait son IA désactivée et un rôle de responsable. L’interface cachait les micros et réservait par erreur le micro du périmètre cabinet à la démo. Les micros sont désormais visibles pour les champs des dossiers classifiés et l’accès est vérifié avant l’ouverture du micro. Les essais personnels nécessitent une confirmation explicite, restent propres au membre et aux dossiers fictifs, et respectent une suspension globale par l’administration. Ils ne permettent pas d’ouvrir l’IA sur les dossiers réels.

L’activation personnelle du compte de test a été effectuée après autorisation explicite du porteur. Une demande réelle à Gemma sur le dossier entièrement fictif a retourné deux points lisibles (contact et contrôle) avec une fiche source. Les micros ont été observés dans l’accueil, le chat, les trois champs de l’entretien et le formulaire de questions de reprise ; le changement de rubrique conserve trois micros, sans accumulation. Aucun enregistrement du microphone de l’utilisateur n’a été réalisé. Le contrôle de transcription et des autorisations utilise les tests automatisés avec fournisseur simulé.

Le guide initial est replié par défaut. Les états vides utilisent une icône de 48 px sur une surface neutre ; les contrastes ont été inspectés dans le navigateur. La page d’import présente les documents et le portefeuille Excel ; les responsables peuvent préparer le tableur et accéder au modèle, l’administration conserve la confirmation de création des dossiers. Les formulaires de reprise ont été inspectés en thèmes clair et sombre sur le compte connecté. La tentative de changement de viewport dans le navigateur n’a pas modifié ses dimensions : aucune validation mobile en conditions réelles n’est revendiquée pour cette exécution.

186 tests : 181 réussis, aucun échec, 5 PostgreSQL ignorés. TypeScript et compilation réussis. Neuf fichiers en ligne correspondent à la version préparée ; les pages publiques sont conservées. Service disponible et sauvegarde récente.

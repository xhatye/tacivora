# Actions depuis le chat

Le chat et la recherche d’accueil sont les points d’entrée pour préparer le travail d’un dossier.

Exemple : « Prépare la reprise de Atelier Lumière avec trois tâches concrètes et attribue-les à Thomas. »

Le modèle sélectionne des passages numérotés dans les sources accessibles. Le serveur reconstruit les citations exactes ; le modèle ne choisit ni identifiants de dossiers ni chemins d’API. Une carte permet de modifier les tâches, de choisir le responsable et d’enregistrer une nouvelle reprise ou de compléter une passation ouverte. Une demande suivante commençant par « Ajoute une tâche à la reprise… » reprend la passation enregistrée dans le chat.

L’enregistrement utilise le service de passation partagé entre la démo et le cabinet connecté. La reprise et les tâches sont créées dans la même transaction, avec un identifiant de demande empêchant les doublons lors d’une nouvelle tentative. Les droits, l’accès du responsable et les versions des sources sont revérifiés. La reprise démarre en collecte avec son équipe de validation à compléter. La création n’accorde aucun accès supplémentaire.

Les tâches restent visibles dans les étapes de reprise du dossier avec leur responsable et leur provenance. Un extrait devenu inaccessible ou provenant d’une source retirée ou modifiée n’est plus envoyé dans l’état des tâches. L’historique du chat conserve les propositions et les résultats sur l’appareil, selon le fonctionnement existant.

## Périmètre des connexions

Les documents et fiches du dossier constituent le contexte exploitable. Les imports et sélections de documents SharePoint, OneDrive, Pennylane et Gmail existants restent les moyens d’alimenter ce contexte. La synchronisation automatique de comptes externes n’est pas incluse dans cette livraison : elle demande les autorisations et les connexions propres à ces comptes. Les règles actuelles d’activation de l’IA et de périmètre fictif restent appliquées par le serveur.

## Vérification et publication

- 156 tests exécutés avec succès ; 5 tests d’intégration externes non exécutés dans cet environnement.
- Parcours navigateur sur ordinateur et mobile en thèmes clair et sombre, puis avec le rôle chef de mission.
- Modèle réel en production : trois tâches proposées, citations exactes, attribution à Thomas, enregistrement et conservation après rechargement de la démo.
- Éléments de vérification dans `artifacts/agent-workflow-qa` ; manifeste de publication dans `artifacts/agent-workflow-release/release.json`.
- Le logiciel possède une entrée de compilation dédiée, `workspace.html`, pour publier ses fichiers sans reconstruire les pages publiques approuvées.
- Publication Cloudflare Pages : `8ffee505.tacivora.pages.dev` sur la branche principale. Neuf fichiers HTML de connexion et de logiciel actualisés ; pages publiques conservées à l’identique et vérifiées par empreinte.

Le script `scripts/build-workspace.mjs` compile le logiciel. `scripts/prepare-workspace-release.mjs` prépare cette publication avec l’artifact public de référence. Les scripts `scripts/verify-agent-live.mjs` et `scripts/smoke-agent-live.mjs` appellent le modèle réel sur des données fictives et consomment une demande du quota à chaque exécution.

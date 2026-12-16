# Vérification effective du 4 décembre 2026

Cette deuxième passe complète la préparation documentaire par des contrôles du projet Supabase actif `tacivora-shared` et de l'API publiée. Aucun dossier client n'a été lu ou modifié. Aucun certificat ni conformité générale n'est déclaré.

## Résultats effectivement observés

- Projet actif et sain, région `eu-west-3` (Paris), fonction `tacivora-api` version 53. L'absence de vérification JWT Supabase sur cette fonction ne signifie pas absence d'authentification : les routes privées utilisent Clerk. Les requêtes anonymes `/state` ont effectivement reçu 401.
- Les cinq tables métier du schéma `tacivora_private` ont RLS activé et aucun droit de lecture directe pour `anon` ou `authenticated`. L'absence de politique RLS sur ces tables privées correspond ici à un accès refusé par défaut ; l'API serveur contrôle les rôles et dossiers. Le rôle serveur dispose d'autres privilèges : ces observations ne prouvent pas à elles seules toutes les frontières applicatives.
- L'API publiée répond 200 à la santé, 401 à l'état privé sans authentification, 403 aux requêtes d'un site tiers ; pas d'autorisation CORS pour cette origine. En-têtes `no-store`, HSTS, `DENY`, `nosniff` et `no-referrer` observés.
- Le moniteur refuse une demande sans secret ; avec le secret distinct, il répond 200 et signale le service disponible, une copie récente et une ouverture documentaire. Ce résultat porte sur les contrôles du moniteur ; il ne remplace pas un exercice complet de reprise ni les conditions propres à chaque cabinet.
- L'API REST de données refuse les demandes avec la clé publique active et indique « Secret API key required ». Ce résultat montre un refus à la passerelle publique, pas une preuve d'exécution ou de validation des politiques de chaque schéma.
- Scan du répertoire de la version acceptée : 508 fichiers contrôlés, aucune correspondance avec les valeurs de 16 variables secrètes locales connues. Cela ne détecte pas tous les secrets possibles ou inconnus.

## Test PostgreSQL ajouté et exécuté

`tests/retention-isolated.test.mjs` crée uniquement des tables temporaires de session, sur le schéma des tables réelles. Les requêtes du module `server/retention.mjs` sont redirigées vers ces tables temporaires. Il vérifie aperçu sans suppression, effacement des seules traces expirées du cabinet visé, préservation de l'autre cabinet et des contenus métier/quotas, et préservation des compteurs actifs. La fermeture de la connexion détruit les fixtures temporaires.

Résultat de cette passe : **10 tests supplémentaires réussis, 0 échec, 0 ignoré** : conservation PostgreSQL isolée, état de préparation et passerelle Supabase. Ils complètent les 39 réussites précédentes. L'ancien test de conservation reste ignoré dans l'exécution initiale ; ce nouveau test couvre séparément la logique de conservation sans modifier de table persistante.

## Avertissement restant à traiter avec Supabase

Le contrôle Supabase signale `extension_in_public` pour `pg_net`. Le catalogue confirme `extrelocatable=false` et une appartenance au schéma public, tandis que ses fonctions sont dans `net`. Des droits d'utilisation et d'exécution sont présents pour les rôles publics ; la passerelle de données publique refuse toutefois nos demandes. La seule tâche planifiée observée s'exécute sous `postgres`.

Le rôle disponible ne peut ni gérer le propriétaire `supabase_admin`, ni retirer les droits d'usage du schéma `net`. Aucune tentative de contournement, suppression/recréation de l'extension ou interruption de tâche planifiée n'a été réalisée. Faire examiner par Supabase la restriction des rôles et le placement de l'extension, puis recontrôler le fonctionnement des tâches. Ne pas supprimer l'extension simplement pour faire disparaître l'avertissement.

Référence : [Supabase — pg_net](https://supabase.com/docs/guides/database/extensions/pg_net), [contrôle extension_in_public](https://supabase.com/docs/guides/database/database-linter?lint=0014_extension_in_public).

## Ce qui empêche encore une conclusion globale

Contrats réellement applicables aux comptes et transferts, MFA des comptes d'exploitation/postes, responsabilités et adoption du SMSI, inventaire complet, analyse d'impact/désignation DPO selon nécessité, exercice complet des droits/effacements et reprise, déclaration d'applicabilité exhaustive, audit interne et revue de direction restent à justifier. Les contrôles techniques supplémentaires ne permettent pas de les déclarer faits rétroactivement.

Pour ISO 27001, la décision de certification relève ensuite du tiers indépendant. Une demande concrète est préparée dans [DEMANDE_CERTIFICATION_ISO27001.md](DEMANDE_CERTIFICATION_ISO27001.md), sans envoi ni engagement financier.

Preuves : `artifacts/compliance-2026-12-04/live-http.json`, `additional-tests.txt`, `tests.txt`, `supabase-issues.json`, `supabase-functions.json`, `supabase-table-access.json`.

# Corrections RGPD — 4 décembre 2026

Historique de la première publication. La poursuite demandée par le porteur, la publication des informations complémentaires et la demande de DPA Checkly envoyée après autorisation figurent dans [la synthèse à jour](SYNTHESE_PORTEUR.md).

## Périmètre réalisé

L'utilisateur a demandé de poursuivre uniquement le RGPD, sans certification ISO payante. Aucun fournisseur n'a reçu de message, aucun contrat n'a été accepté et aucun service payant n'a été activé.

- Export complet du cabinet : les données métier restent exportées, mais les états OAuth et les identifiants des connexions externes sont exclus. Les métadonnées utiles du fournisseur et du périmètre restent présentes. Les autorisations stockées ne sont pas modifiées par l'export.
- Conservation : les états OAuth expirés depuis plus d'un jour deviennent nettoyables. Les états anciens dont l'expiration est mal formée sont également traités. Le nettoyage administratif reste limité au cabinet, exige sa confirmation et une connexion récente. Le nettoyage quotidien intervient après une sauvegarde vérifiée. Aucune connexion active ni fenêtre de quota en cours n'est supprimée.
- Notice : version du 4 décembre, distinguant le mode documentaire, l'annexe IA/dictée/connecteurs, les acteurs, les fondements, les durées, les droits et les limites de l'effacement. L'effacement d'un cabinet ne prétend pas supprimer le compte Clerk, les exports téléchargés ou immédiatement toutes les sauvegardes.
- Administration : compteur et commande de nettoyage complétés pour ces autorisations temporaires.

## Preuves

Site public publié sur la branche de production `main` : `https://c2e79761.tacivora.pages.dev`, accessible via `https://www.tacivora.com/confidentialite`. Les mêmes vérifications navigateur passent sur le domaine public à 1440 et 390 px, avec et sans JavaScript ; résultats dans `artifacts/compliance-2026-12-04/production-browser/checks.json`.

API Supabase `tacivora-api`, projet `otsaxjkftuqkphcbjnlu`, déployée en **version 54**, active. Le bundle avant correction correspondait octet pour octet à la version 53 publiée (hors saut de ligne du fichier de preuve). Les paramètres d'authentification existants restent identiques ; les routes continuent de vérifier les accès avec Clerk.

Après déploiement, le bundle récupéré de la version 54 est strictement identique au bundle corrigé envoyé.

Tests finaux : **28 réussis, aucun échec ni test ignoré**, rapport `artifacts/compliance-2026-12-04/gdpr-final-tests.txt`. Les tests PostgreSQL créent des tables temporaires sur une connexion dédiée, sans modifier les enregistrements persistants. Ils couvrent l'export, le refus aux lecteurs, l'isolation des cabinets, la confirmation et la connexion récente, le nettoyage et l'effacement. Tests complémentaires : sauvegarde chiffrée, stockage, autorisations des connecteurs, préparation et relais Supabase. Vérification TypeScript réussie.

Navigateur : 1440 et 390 px, notice actuelle avec et sans JavaScript, paramètres des cookies et navigation depuis l'accueil, sans débordement ni erreur JavaScript. Captures et résultats locaux dans `artifacts/compliance-2026-12-04/browser/` ; aperçu hébergé `https://4ae05941.tacivora.pages.dev`, résultats dans `hosted-browser/`.

Le contrôle HTTP après publication de l'API confirme `/health` 200, accès anonyme aux données 401, origine étrangère 403 et moniteur protégé 401 sans secret, 200 avec autorisation. Le moniteur signale un service disponible et une sauvegarde récente. Le test REST avec une ancienne clé retourne 401 « Invalid API key » : ce dernier refus ne démontre pas à lui seul les politiques RLS. Les vérifications ACL/RLS antérieures sont documentées séparément.

La publication statique part de la version déjà acceptée `artifacts/auth-facade-release/site`. 475 fichiers restent identiques, 33 sont adaptés et deux ressources sont ajoutées. Le contenu de la notice et trois fragments du composant administratif sont seuls modifiés ; le projet de section à défilement `.lr-start` n'est pas ajouté. La compilation complète de la landing locale est bloquée par un fichier préexistant manquant `src/landing-relay.css` : le rendu isolé de la notice et des modifications strictement vérifiées préservent la version validée. Détails : `artifacts/gdpr-release/preservation.json`.

## Suivi restant

La mise en conformité de l'entreprise ne peut pas être déclarée terminée par ces seuls changements. Les éléments suivants restent à établir avec les comptes et pratiques effectifs : DPA des prestataires et transferts hors EEE, destinataires et rétentions propres des fournisseurs, habilitations/MFA des comptes d'exploitation, adoption et application des procédures de droits et incidents, calendrier des revues et évaluation documentée du besoin de DPO/AIPD. Le registre de préparation liste ces éléments sans inventer leur validation.

La réception d'une nouvelle sauvegarde et le passage réel du nettoyage quotidien n'ont pas été provoqués par cette publication. La surveillance et le suivi des exceptions restent nécessaires. Le placement de l'extension `pg_net` signalé dans la revue précédente n'a pas été modifié, faute de droits du propriétaire ; aucun contournement ni arrêt des sauvegardes.

Sources : [CNIL — documenter la conformité](https://www.cnil.fr/fr/documenter-la-conformite), [CNIL — premières étapes](https://www.cnil.fr/fr/passer-laction/rgpd-les-premieres-etapes).

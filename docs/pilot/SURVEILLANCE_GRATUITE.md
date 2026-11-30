# Surveillance Checkly — activée et testée

4 novembre 2026. Les anciens fichiers GitHub Actions de monitoring restent une alternative préparée, non activée. La surveillance effective est Checkly, installé via Vercel après accord explicite du porteur sur ses conditions.

## Contrôles actifs

- Disponibilité : GET https://www.tacivora.com/api/health ; HTTP 200 et JSON ok=true.
- Base et copie récente : GET /api/internal/monitor ; HTTP 200 et ok=true ; échec si base inaccessible ou dernière copie/ restauration temporaire absente, invalide ou âgée de plus de 48 heures.
- Fréquence : toutes les 15 minutes, un emplacement Francfort, exécution non parallèle, aucune double vérification ni réparation automatique. Deux contrôles représentent 5 952 exécutions planifiées sur 31 jours, hors essais manuels et éventuelles évolutions du fournisseur.
- E-mail d’échec et rétablissement : tacivora@protonmail.com, seule destination active de ces deux contrôles. Le canal par défaut d’un compte n’est pas utilisé. Pas de rappel répétitif ni de SMS.

## Gratuité

Installation Vercel avec plan Hobby, pas de changement payant ni d’achat. L’interface Checkly affiche un essai Team gratuit de 14 jours, avec retour automatique au Hobby le 18 novembre 2026. Les deux contrôles utilisent les fonctions et volumes prévus pour l’offre gratuite. Surveiller les quotas et les changements de conditions ; ne pas activer de dépassement ou de passage payant. L’essai Team ne constitue pas un abonnement payant. Le tableau de bord et le forfait du compte priment sur un ancien texte de ce document.

## Preuve de fonctionnement

- 18:25:53 UTC : déclenchement du contrôle avant publication du nouveau secret ; réponse 401 attendue. L’application restait disponible ; aucune panne ni accès de dossier provoqué.
- 18:26 UTC : e-mail d’échec reçu dans la boîte Proton, destinataire et contenu vérifiés.
- Après publication : les deux contrôles ont réussi depuis Francfort à 18:34 UTC.
- 18:34 UTC : e-mail de rétablissement reçu dans la même boîte.
- Configuration active et seule destination vérifiées par l’API, preuve datée dans le stockage privé d’exploitation. Les autres prérequis ne sont pas marqués validés à cette occasion.

## Secrets et données

TACIVORA_MONITOR_SECRET est distinct de CRON_SECRET et de la clé des copies. Il permet seulement la lecture d’un état minimal, pas l’exécution d’une copie, sa lecture ou la consultation d’un cabinet. Secret dans Vercel et variable secrète chiffrée Checkly ; référence dans l’en-tête, jamais dans l’URL. TLS vérifié, redirections désactivées. Le fichier local de secours est ignoré et exclu du déploiement. Ne pas publier les environnements ni un résultat contenant des en-têtes.

## Réagir

À réception : ouvrir le contrôle dans Checkly et confirmer le service concerné ; inspecter la santé et la dernière copie ; corriger l’origine de l’échec ; vérifier une nouvelle exécution et le rétablissement. Ne pas simplement désactiver l’alerte. Une erreur d’authentification du moniteur peut empêcher la vérification d’une copie pourtant valide. Si le service Checkly ou Proton est indisponible, les alertes peuvent être retardées ; consulter le statut aussi dans les paramètres Tacivora.

Cette surveillance ne garantit pas une détection instantanée ni une permanence humaine. Le seuil de 48 heures tolère un décalage de la planification quotidienne. Le test ne couvre pas toutes les pannes possibles des prestataires.

Sources : [Checkly tarifs](https://www.checklyhq.com/pricing/), [OpenAPI officiel](https://api.checklyhq.com/openapi.json), [sécurité](https://www.checklyhq.com/security/). Configuration et réception constatées sur le compte le 4 novembre 2026.

# Outils des dossiers réels — 29 novembre 2026

Le chat, les brouillons de consignes, les relances d’entretien, la dictée et les connecteurs utilisent une autorisation commune. Les dossiers fictifs gardent leur parcours d’essai. Les dossiers réels disposent des mêmes outils lorsque le cabinet possède ses droits de service et une autorisation explicite de traitement.

L’administrateur active les outils dans **Paramètres du cabinet → IA & connecteurs → Activer sur les dossiers réels**. L’activation conserve les conditions existantes de mise en service, abonnement actif et accord principal. Elle exige la version et l’empreinte de l’annexe effectivement affichée. Aucune autorisation n’est acceptée automatiquement pour un cabinet existant.

L’accord principal et ses reçus historiques ne sont pas modifiés. Chaque acceptation de l’annexe produit un reçu distinct lié au cabinet, à l’administrateur, à l’accord principal et au prestataire configuré. Un changement d’accord ou de version exige une nouvelle autorisation. Le parcours actuel est prévu pour l’inférence Cloudflare Workers AI ; il n’autorise pas silencieusement un autre prestataire.

Les droits des membres, périmètres OAuth, chiffrement des accès, quotas et validations humaines sont conservés. Les contrôles sont répétés avant d’enregistrer le résultat des opérations longues. Une révocation pendant une lecture ou une réponse bloque son résultat. Désactiver les outils ne supprime pas les documents existants et ne révoque pas le consentement chez le fournisseur.

Les connecteurs nécessitent toujours un compte externe et les permissions adaptées : l’activation du cabinet ne crée pas de compte Pennylane ou de site SharePoint. Les limites de formats et de lecture restent celles de `CONNECTEURS_CONFIGURATION.md`.

Vérification automatisée avec données synthétiques classées réelles : refus sans droits ou annexe, refus de version périmée et de rôle insuffisant, activation, chat, classement de consigne, transcription et import Gmail simulés, révocation en cours d’opération, invalidation après changement d’accord. Les essais ne transmettent aucune donnée réelle de client et ne remplacent pas une vérification des comptes externes.

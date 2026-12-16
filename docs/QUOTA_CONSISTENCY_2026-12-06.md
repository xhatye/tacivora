# Compteur du chat et quotas — 6 décembre 2026

Publié : https://678a3f0e.tacivora.pages.dev ; logiciel a1e8c94bda ; API62 relue identique au bundle transmis.

## Cause confirmée

Le compteur utilisait les fenêtres cumulées des trois usages publics : total quotidien de30, semaine50. Le refus provenait du sous-quota dossier/chat :10 demandes sur une fenêtre glissante de24h. Le relevé réel reproduisait la capture : total12/30, semaine14/50, chat10/10, expiration2026-12-07T08:11:07.848Z. Le total donnait60% restants malgré un chat saturé ; la date affichée était celle de minuit UTC plutôt que celle du sous-quota.

## Correction

- /public/ai-usage renvoie par défaut les fenêtres du chat (daily10 etweekly50), avec la vraie expiration du sous-quota. Les totaux et tous les autres quotas restent disponibles séparément ; le paramètre scope accepte dossier/general/voice.
- Les éventuels blocages cumulés ou mensuels sont explicitement signalés sans révéler le solde partagé. Le libellé est Démo · chat.
- Toute requête publique IA réserve ses quatre contraintes dans une seule transaction et sous un verrou commun : vérification de toutes les limites avant la moindre incrémentation. Un refus ne consomme plus les autres compteurs. Pas de remise à zéro, de hausse ou de contournement des limites.
- L’interface actualise aussi le compteur après une réponse en erreur. Le composant de compteur du bundle restauré est remplacé isolément ; aucun retour à la refonte rejetée.

## Vérification

27 tests métier/API passent, dont régression12/30 contre10/10, expiration exacte, refus sans dépense et deux appels concurrents pour la dernière demande. TypeScript passe. Tests navigateur publiés1440/390 clair/sombre :0% et10/10 après429, semaine72%, même09:11 Europe/Paris, rafraîchissement et absence d’erreurs/débordement. Tests navigateur à interprétation simulée, aucune nouvelle génération IA réelle.

Test réel publié : GET usage → POST démo déjà saturée → GET usage ; le POST retourne429 et retryAt identique au compteur ; les deux relevés sont strictement égaux. Preuve artifacts/quota-consistency-release/live-api.json. Scan client819 fichiers/19 variables sans secret. Captures et rapport artifacts/software-rollback-release/quota-qa/. Source API précédente sauvegardée sous artifacts/quota-consistency-release/live-v61/.

Ce correctif ne valide pas davantage le parcours complet d’ontologie avec le vrai modèle : le quota atteint reste effectif, conformément à la limite consignée dans docs/ONTOLOGY_2026-12-06.md.

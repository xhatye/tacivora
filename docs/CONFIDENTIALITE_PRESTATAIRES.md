# Revue des prestataires et transferts — Tacivora

> Historique : la configuration décrite en novembre ne vaut pas preuve de la configuration active. La [revue du 4 décembre 2026](conformite/2026-12-04/ETAT_DES_PREUVES.md) et le [registre actualisé](conformite/2026-12-04/REGISTRE_RGPD.md) identifient les écarts et les justificatifs restant à réunir.

4 novembre 2026. Revue de préparation, pas une certification. Contact public actuel : contact@tacivora.com. Le dossier principal est [DOSSIER_CONFIDENTIALITE.md](pilot/DOSSIER_CONFIDENTIALITE.md).

| Prestataire / flux | Configuration et données | Accord / vérifications restant nécessaires |
| --- | --- | --- |
| Supabase / données du cabinet | PostgreSQL Paris, schéma privé, contrôle serveur, TLS vérifié ; contenus fictifs et appartenances | DPA public version du 1er août 2026 identifié ; confirmer l’entité contractante du compte, les prestataires ultérieurs, le support et les garanties de transfert applicables. Une base à Paris ne prouve pas que tout traitement reste en France |
| Vercel / application et copies | Application et API, région principale Paris ; Blob privé Paris, copies AES-256-GCM avec clé distincte | DPA public mis à jour le 17 mars 2026, effectif le 31 mars. Archiver la version applicable au compte. Hobby reste réservé à l’usage personnel non commercial ; aucun passage payant autorisé ici |
| Clerk / comptes | Instance de production et domaine final configurés ; e-mail vérifié, profil et sessions. Les comptes réels ne sont pas inclus dans les copies applicatives | DPA public daté du 26 novembre 2024 ; confirmer portée du compte, sous-traitants, transferts et durées. Ne pas promettre une résidence uniquement européenne |
| Vercel AI Gateway puis Google / IA facultative | Gemini 2.5 Flash Lite ; brouillons à partir des sources choisies, réponses à partir de fiches publiées et question, audio court facultatif. Pas de copie des prompts dans le journal applicatif | Filtre zéro conservation indisponible sur l’offre actuelle. La suppression par la passerelle ne vaut pas garantie de conservation du modèle. Garanties d’entraînement, lieux, durée et transferts à confirmer avant tout texte réel. IA inactive par défaut dans le cabinet ; essais fictifs seulement |
| Checkly / surveillance | Deux GET techniques depuis Francfort, un secret limité à l’état minimal, aucune source ni donnée de cabinet ; e-mail d’alerte public | Conditions acceptées sur accord explicite du porteur le 4 novembre via Vercel. Ressource créée avec plan Hobby ; interface affichant essai Team gratuit puis retour Hobby le 18 novembre. Conditions et politique à archiver avec l’entité exploitante. La politique du fournisseur peut inclure des prestataires hors EEE ; ne pas extrapoler la région d’exécution |
| Proton / contact | Adresse tacivora@protonmail.com, correspondance et alertes ; aucune demande de dossier par e-mail | Compte ouvert par le porteur ; règles de compte, prestataires et traitement de la messagerie à examiner. Aucune purge automatique de la boîte n’est déclarée. Revue manuelle et minimisation à appliquer |

## Décisions à documenter par compte

Identifier l’exploitant et le cabinet, les entités contractantes et versions acceptées, l’autorisation de sous-traitance, chaque flux hors EEE et son mécanisme de transfert applicable, les évaluations/mesures complémentaires nécessaires, le support, les durées et les procédures de retrait. Une page de conditions, un badge ISO ou SOC 2 et une ligne de catalogue ne prouvent pas la conformité de la configuration du client.

Les nouvelles pages décrivent les finalités, destinataires, droits, durées et limites. Le registre distingue les finalités propres de l’exploitant et la sous-traitance pour les cabinets. L’identité de l’exploitant reste à compléter aussi pour les comptes d’essai ; les adresses e-mail réelles sont des données personnelles.

## Sources primaires consultées

- [Supabase DPA](https://supabase.com/legal/customer-resources/data-processing-addendum).
- [Vercel DPA](https://vercel.com/legal/dpa), [Hobby](https://vercel.com/docs/plans/hobby), [sécurité AI Gateway](https://vercel.com/docs/ai-gateway/security-and-compliance).
- [Clerk DPA](https://clerk.com/legal/dpa).
- [Checkly conditions](https://www.checklyhq.com/terms/), [politique](https://www.checklyhq.com/privacy/), [sécurité](https://www.checklyhq.com/security/), [tarifs](https://www.checklyhq.com/pricing/).
- [Proton confidentialité](https://proton.me/legal/privacy).
- [CNIL — responsable et sous-traitant](https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4), [durées](https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees).

Ces références sont publiques. Les comptes et documents propres aux parties doivent être rapprochés de ces textes avant ouverture réelle ; aucun accord du cabinet n’est fabriqué par le logiciel.

## Évolution du 29 novembre 2026 — outils des dossiers réels

Le périmètre documentaire historique ci-dessus est complété par une annexe distincte pour l’IA, la dictée et les connecteurs. Les droits de service et l’accord principal restent requis. L’administrateur doit accepter la version affichée dans les paramètres du cabinet ; aucun accord signé n’est réécrit et aucune acceptation n’est automatique. Voir OUTILS_DOSSIERS_REELS_2026-11-29.md et shared/real-features-policy.json. L’inférence actuelle passe par Cloudflare Workers AI ; aucune localisation exclusivement européenne de l’inférence n’est promise. Les consentements aux fournisseurs externes restent séparés.

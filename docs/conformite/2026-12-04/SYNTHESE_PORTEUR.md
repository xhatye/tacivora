# Tacivora — état RGPD au 4 décembre 2026

## Réalisé

- Export du cabinet sans les identifiants des connecteurs ; nettoyage des autorisations temporaires expirées ; accès et effacement vérifiés avec des données de test isolées. API version 54 publiée.
- Notice complétée : droits, destinataires, durées, IA/connecteurs, mécanismes de connexion et cookies réellement observés. Page de sécurité harmonisée avec ces flux.
- Repère **« RGPD — Protection des données »** dans le pied de page, relié aux informations publiques. Aucune mention « certifié », « approuvé CNIL » ou conformité intégrale. Une certification formelle relève d'un mécanisme reconnu et d'une évaluation indépendante.
- MFA Cloudflare vérifiée active après son activation. Autres comptes administrateurs déclarés protégés par le porteur ; comptes confirmés exploités pour Marcus Bonnafis EI et administrés avec son habilitation.
- Contact RGPD confirmé consulté ; absence de dossier client réel confirmée. Registre, intérêts légitimes, procédures de droits/incidents et durées de revue de la boîte préparés ; registres de suivi privés prêts à utiliser.
- 20 sources officielles archivées avec date et empreinte, cartographie des fournisseurs et transferts, liste publique Clerk extraite du Trust Center. La plupart des DPA sont incorporés aux conditions ; ne pas demander une signature séparée lorsqu'elle n'est pas nécessaire.
- Analyse DPO et AIPD : aucun motif obligatoire de DPO établi pour la phase actuelle ; évaluation à reprendre avant extension. Les usages réels combinant IA et sources croisées nécessitent une analyse préalable avec le cabinet, pas seulement une annexe acceptée.

## Vérifications

28 tests techniques ciblés réussis lors de la publication de l'API ; tests PostgreSQL en tables temporaires uniquement. Contrôles de notice, cookies, navigation et lien RGPD réussis sur ordinateur et mobile, d'abord en local, puis sur l'aperçu et le domaine public. Version TypeScript contrôlée sans erreur.

Les parcours publics accueil, démonstration, connexion, inscription et notice ont été contrôlés dans des navigateurs neufs, sans compte ni formulaire envoyé. Aucun hôte parmi les traceurs facultatifs recherchés n'a été détecté. Les mécanismes de connexion et d'anti-abus de Clerk sont identifiés dans la notice. Ce contrôle ne prétend pas auditer tous les traitements internes des fournisseurs.

Le contrôle des fichiers publiés a été élargi aux identifiants locaux de relais IA et de sauvegarde : 511 fichiers, 19 variables secrètes connues contrôlées, aucune correspondance. Il ne garantit pas la détection de secrets inconnus.

Publication du site : `https://35c901b2.tacivora.pages.dev`, branche de production `main`, domaine `https://www.tacivora.com`. La version de la landing déjà acceptée est préservée ; la section à défilement non encore validée n'est pas introduite. Aucun nouveau paiement, abonnement ou changement d'offre.

## Point contractuel ouvert

Les conditions Checkly renvoient à un DPA à une adresse présentant actuellement une politique de confidentialité. La [demande précise de document](DEMANDE_DPA_CHECKLY.md) a été envoyée au support le 4 décembre après autorisation explicite du porteur ; Gmail confirme l'envoi. La réponse et les pièces restent à examiner. Les dispositions propres aux contrats des comptes et les mécanismes de transfert doivent rester documentés selon les usages, même lorsque le DPA standard est intégré aux conditions.

## À appliquer dans la durée et avant les premiers dossiers réels

Consulter la boîte, traiter les droits dans les délais, suivre les alertes et les incidents, appliquer les purges manuelles et les revues d'accès. Avant chaque cabinet réel : accord, finalités, données nécessaires, personnes informées, sous-traitants et transferts, habilitations, restitution/effacement et évaluation AIPD du cas d'usage. Réévaluer les fournisseurs à chaque changement et les mesures de reprise avec les effacements à réappliquer.

Le travail technique et documentaire ne permet pas de déclarer les pratiques futures exécutées ni les clauses inconnues acceptées. L'état global reste une mise en conformité suivie, avec ce point contractuel ouvert ; il n'est pas transformé en certification par l'affichage du repère.

Documents : [Organisation](EXPLOITATION_RGPD.md), [Fournisseurs/transferts](FOURNISSEURS_ET_TRANSFERTS.md), [DPO/AIPD](EVALUATION_DPO_AIPD.md), [Intérêts légitimes](INTERETS_LEGITIMES.md), [Registre](REGISTRE_RGPD.md).

Référence : [CNIL — portée d'une certification](https://www.cnil.fr/fr/quest-il-possible-de-faire-certifier).

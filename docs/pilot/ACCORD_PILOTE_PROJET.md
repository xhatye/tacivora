# Pilote : accord et traitement des données — projet à compléter

4 novembre 2026. Version de travail, non signée. Identité et adresse de l’exploitant à compléter ; contact public : contact@tacivora.com. Aucune ouverture aux données réelles. Voir aussi [accord de sous-traitance complet](ACCORD_SOUS_TRAITANCE.md).

## Parties et périmètre
Identifier les parties, signataires, contacts de sécurité et de droits. Le cabinet détermine finalités, personnes concernées, catégories de données et instructions. Formaliser les rôles de responsable de traitement et sous-traitant ; distinguer la gestion propre des comptes. Proposition : pilote de 30 jours, dossiers et membres désignés par écrit, sans paiement actif ni engagement de gain financier.

## Données et instructions
Consignes, explications, références et contacts professionnels strictement nécessaires. Exclure mots de passe de tiers, codes bancaires, pièces d’identité et données sensibles non nécessaires. Les originaux restent dans la GED/production comptable : Tacivora ne remplace pas l’archive légale. Attribuer chaque accès par dossier. Aucun connecteur Microsoft activé sans accord spécifique.

## IA facultative
Désactivée par défaut. Route actuelle : Vercel AI Gateway puis Google, Gemini 2.5 Flash Lite. Brouillons : sources du dossier ; réponses : fiches publiées et question ; dictée : extrait limité, sans conservation applicative de l’audio. Aucun outil web et aucune publication autonome. Citations contrôlées contre les textes et versions autorisés, validation humaine par une autre personne. Une citation exacte ne prouve pas que le passage sélectionné répond complètement à la question.
Avant données réelles : archiver les DPA réellement applicables au compte, sous-traitants, transferts, lieux et durées de traitement, règles d’entraînement et garanties du fournisseur de modèle. Le filtre fournisseur zéro conservation a été refusé lors du précédent essai Hobby ; ne pas déduire un engagement fournisseur de l’effacement des prompts par la passerelle.

## Conservation et sortie
- Contenus : durée du pilote à contractualiser, puis décision écrite de prolongation ou export/effacement administratif. Aucun effacement automatique au 30e jour actuellement.
- Invitations : validité 7 jours ; nettoyage manuel des invitations expirées depuis plus de 30 jours.
- Journal : nettoyage manuel des événements de plus de 180 jours. Durée de sécurité proposée à confirmer dans l’accord, pas une obligation légale universelle.
- Exécutions IA : conservées pour les quotas et l’idempotence ; incluses dans l’effacement du cabinet. Les compteurs globaux ont leur propre cycle ; les compteurs expirés depuis plus de sept jours sont nettoyés après une sauvegarde quotidienne réussie.
- Sauvegardes : objectif 7 jours, purge après nouvelle copie vérifiée ; les pannes peuvent prolonger ce délai. Les téléchargements et comptes Clerk restent distincts de l’effacement du cabinet.
- Après restauration : réappliquer les demandes de suppression postérieures à la copie avant remise en service.

## Sécurité et assistance
Accès contrôlés par serveur, relecture, contrôle des versions et copies privées chiffrées avec clé séparée. Export et effacement réservés à l’administration avec connexion récente. Définir destinataire et canal d’incident, assistance aux droits, notification au cabinet sans retard injustifié et procédure d’investigation. Organiser une copie de clé hors appareil et la récupération des comptes. Les badges des prestataires ne certifient pas Tacivora.

## Sous-traitants à annexer
Vercel (hébergement, passerelle et Blob), Supabase (base Paris), Clerk (identité et messages), Google (IA facultative), Checkly (états techniques seuls, alertes) et Proton (messagerie de contact). Archiver les accords applicables et mécanismes de transfert. Une base à Paris ne prouve pas que tous les traitements restent en France.

## Conditions avant ouverture
Accord signé, contacts fournis, hébergement adapté à l’usage, alerte reçue, récupération hors appareil, essai du domaine final à deux sessions et qualification des réponses avec le cabinet. La barrière `realDataAllowed=false` reste active.

Sources relues :
- https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees
- https://clerk.com/legal/dpa
- https://vercel.com/docs/ai-gateway/security-and-compliance
- https://vercel.com/docs/plans/hobby
Voir aussi CONFIDENTIALITE_PRESTATAIRES.md pour les vérifications restant propres aux comptes.

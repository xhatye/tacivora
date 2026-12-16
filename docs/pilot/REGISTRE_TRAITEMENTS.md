# Registre de travail — Tacivora

> Historique du 4 novembre : ce tableau contient d'anciens prestataires. Pour la préparation actuelle, consulter le [registre du 4 décembre 2026](../conformite/2026-12-04/REGISTRE_RGPD.md) et son état des preuves. Cette actualisation ne modifie aucun accord ni reçu accepté.

4 novembre 2026. Version à faire adopter par l’exploitant. Identité, adresse, représentant et responsable du suivi : **à renseigner**, sans reprendre une donnée privée d’une capture. Contact : tacivora@protonmail.com. Aucun DPO ni délégué suppléant n’est désigné par ce document ; évaluer si une désignation est nécessaire selon les traitements réellement ouverts.

## Traitements pour les finalités propres de l’exploitant

| Référence / finalité | Personnes et données | Base envisagée / nécessité | Destinataires | Conservation et contrôle |
| --- | --- | --- | --- | --- |
| R1 — compte et espace demandé | Utilisateurs : e-mail, profil, identifiant Clerk, cabinet, rôle, accès, sessions | Fourniture de l’essai et démarches précontractuelles ; les données nécessaires sont signalées à l’inscription | Exploitant habilité, Clerk ; Supabase pour l’appartenance ; Vercel pour le service | Profil jusqu’à suppression du compte selon règles Clerk ; appartenance jusqu’au retrait ou effacement. Revue des comptes inactifs à adopter avant extension de l’essai |
| R2 — sécurité et prévention des abus | Utilisateurs et visiteurs techniques : actions, identifiants, invitation, clé hachée de limitation, date et résultat technique | Intérêt légitime : protéger les espaces ; documenter nécessité, proportionnalité et possibilité d’opposition selon contexte | Exploitant habilité, Vercel, Supabase ; Clerk pour connexion | Journal >180 jours et invitations expirées >30 jours : nettoyage administratif. Compteurs expirés >7 jours : nettoyage après copie réussie. Traces fournisseur : vérifier leurs règles distinctes |
| R3 — surveillance | Contact d’alerte, URL du service, résultat HTTP minimal, durée de réponse, secret restreint | Intérêt légitime de continuité du service ; aucun dossier transmis | Checkly depuis Francfort ; Proton pour l’alerte | Historique Checkly selon forfait/accord à vérifier ; revue des alertes utiles, pas d’archive illimitée dans la messagerie |
| R4 — assistance et droits | Correspondants : e-mail, demande, réponse, preuve minimale de traitement | Démarches demandées, gestion du service ; obligation légale pour les droits | Exploitant habilité, Proton | Revue mensuelle manuelle proposée ; voir politique de conservation. Pièce d’identité uniquement si nécessaire et retrait après vérification, sans copie automatique |

## Traitements pour le compte des cabinets

| Référence / finalité instruite | Personnes et catégories | Opérations | Destinataires et limites |
| --- | --- | --- | --- |
| S1 — passation documentaire | Collaborateurs, contacts professionnels des clients ; consignes, pratiques, interlocuteurs et actions. Actuellement : exemples fictifs uniquement | Collecte, organisation, stockage, consultation, corrections, export, effacement ; relecture indépendante | Membres autorisés du même cabinet, exploitant pour assistance nécessaire, Supabase et Vercel. Pas de publication sur le Web |
| S2 — IA optionnelle | Sous-ensemble des textes de S1, question ; audio court facultatif pour la dictée | Transmission au modèle pour brouillon ou sélection de citations ; contrôle humain ; métadonnées de quotas | Vercel AI Gateway et Google uniquement. Activée par administrateur pour essais fictifs, aucune autorisation de dossier réel ; route sans filtre zéro conservation sur le forfait actuel |
| S3 — sauvegarde et reprise | Tables applicatives et compteurs ; les comptes Clerk restent séparés | Instantané cohérent, chiffrement AES-256-GCM, stockage privé, vérification, restauration isolée | Vercel Blob Paris ; copie chiffrée locale. Clé stockée séparément. Objectif 7 jours après copie vérifiée, exceptions en cas de panne à suivre |

Pour chaque cabinet réel, ajouter une ligne identifiée : nom et coordonnées du responsable de traitement, instruction et version contractuelle, finalités, personnes, catégories, sources, destinataires autorisés, date de début/fin, règles de restitution, éventuelle analyse d’impact et références des accords de transfert. Ces informations ne sont pas inventées ici. Le cabinet doit déterminer ses bases légales et informer les personnes concernées ; un clic d’activation IA ne remplace pas ces obligations.

## Transferts et mesures communes

La base et l’exécution principale sont configurées à Paris ; le moniteur à Francfort. Cela n’établit pas une résidence exclusivement française des données : identité, support, messagerie, sous-traitants et IA peuvent impliquer d’autres pays. Conserver une fiche par fournisseur : entité contractante, pays, sous-traitants, mécanisme de transfert applicable, mesures complémentaires et preuve de l’accord du compte. Voir la revue des prestataires ; ne pas cocher « aucun transfert » par défaut.

Mesures présentes : authentification et adresse vérifiée, contrôles serveur des appartenances et rôles, schéma privé, TLS vérifié, absence de secrets dans le client, réponses API non mises en cache, limitation des requêtes, IA inactive par défaut, références des sources et validation séparée, chiffrement des copies, garde de restauration contre une cible non vide. Les droits du navigateur ou le rôle déclaré par le client ne donnent pas d’autorisation.

Pas de catégories particulières de données ni de mots de passe de tiers autorisés pour la passation. Un ajout ultérieur exige une nouvelle analyse et une mise à jour du registre, des instructions et des protections.

Revue : à chaque nouveau prestataire, nouvelle finalité, changement de localisation, incident ou ouverture à un cabinet réel ; puis revue périodique à organiser par l’exploitant. Ce fichier contient un modèle sans données de clients ; le registre rempli doit rester privé.

Référence : [CNIL — article 30 et obligations du chapitre IV](https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4).

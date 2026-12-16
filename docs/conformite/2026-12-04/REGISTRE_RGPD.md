# Registre RGPD de préparation — version du 4 décembre 2026

Exploitant : Marcus Bonnafis EI, coordonnées dans README. Le porteur confirme le 4 décembre l'absence de dossier client réel et la consultation de `contact@tacivora.com` pour les demandes RGPD. Les procédures opérationnelles sont dans `EXPLOITATION_RGPD.md`, l'examen des fondements dans `INTERETS_LEGITIMES.md`, les prestataires et transferts dans `FOURNISSEURS_ET_TRANSFERTS.md`, et le besoin de DPO/AIPD dans `EVALUATION_DPO_AIPD.md`. Aucun DPO n'est désigné par leur rédaction. Les rôles peuvent différer par finalité : Tacivora sous-traite les dossiers mais détermine certaines finalités propres.

## Finalités propres — registre du responsable de traitement

| ID / finalité | Personnes et données nécessaires | Fondement à documenter | Destinataires / durée |
| --- | --- | --- | --- |
| R1 Comptes et accès | Utilisateurs : identité professionnelle, e-mail, identifiant, appartenance et rôle | Contrat ou mesures précontractuelles lorsque la personne est partie au contrat ; intérêt légitime à administrer les accès des salariés d'un client, avec analyse de mise en balance | Clerk et API/base du service ; profil et appartenance ont des cycles de suppression distincts à documenter |
| R2 Sécurité | Identifiants, actions techniques, dates, invitations, compteurs hachés | Intérêt légitime à protéger le service ; nécessité et proportionnalité à consigner | Exploitant habilité et prestataires pertinents ; journal nettoyable après 180 jours, invitations 30 jours après expiration, compteurs 7 jours après expiration suivant copie réussie ; ce ne sont pas des purges universelles automatiques |
| R3 Assistance et droits | Contact, demande, réponse, éléments strictement nécessaires | Intérêt légitime pour l'information sollicitée, contrat selon le contexte ; obligation légale pour les droits | Messagerie Proton et exploitant habilité ; revue mensuelle, demandes générales 90 jours après clôture, preuve minimale de droits 12 mois puis revue ; exceptions justifiées. Mise en œuvre manuelle à tracer, pas de purge automatique annoncée |
| R4 Disponibilité | URL, état HTTP, métadonnées et contact d'alerte | Intérêt légitime à assurer la continuité | Prestataire de surveillance effectivement actif à identifier ; les documents citent Checkly, ce qui ne prouve pas son activation actuelle |
| R5 Facturation si activée | Identifiants client, abonnement et pièces nécessaires | Contrat et obligations légales selon les données | Stripe et comptabilité uniquement si effectivement activés ; pas d'activation par ce registre ; durée légale des factures et prescriptions à appliquer selon les pièces |
| R6 Chat public | Texte saisi, contexte récent et métadonnées nécessaires | Intérêt légitime à répondre sur le service, examen dans `INTERETS_LEGITIMES.md` et information dans la notice | Cloudflare Workers AI ; inférence standard et exceptions selon les engagements publics, métadonnées opérationnelles distinctes. Pas de compte de conversation public ni d'accès aux cabinets |

## Traitements pour les cabinets — registre du sous-traitant

| ID | Objet et données | Opérations et destinataires | Durée / instructions |
| --- | --- | --- | --- |
| S1 Passation documentaire | Collaborateurs et contacts professionnels nécessaires ; consignes, sources, actions | Stockage, versionnage, lecture contrôlée, recherche et export ; membres habilités, Supabase, assistance strictement nécessaire | Instructions et accord du cabinet ; fin de contrat, restitution/effacement et sort des copies à fixer ; ne pas recopier une durée légale d'archivage comptable sur tout le contenu |
| S2 IA et dictée facultatives | Extraits autorisés, question et audio nécessaire | Annexe distincte ; Workers AI, modèles Gemma et Whisper d'après la politique locale actuelle | Garanties du compte et flux hors EEE à examiner ; pas de résidence exclusivement européenne déduite du lieu de la base ; ne pas envoyer de contenu réel hors périmètre autorisé |
| S3 Connecteurs facultatifs | Sources sélectionnées et jetons d'autorisation | Fournisseurs autorisés séparément ; SharePoint/OneDrive, Gmail, Pennylane selon activation effective | Le périmètre de consentement fournisseur peut être plus large que le filtre applicatif ; déconnexion, révocation externe et retrait des sources importées sont distincts |
| S4 Sauvegarde/reprise | Données applicatives incluses dans l'instantané, comptes d'identité séparés | Chiffrement applicatif et stockage privé séparé ; Netlify prévu dans le chemin Supabase actuel | Objectif de 7 jours selon politique existante ; vérifier purge réelle, exceptions et réapplication des effacements avant remise en service d'une copie |

## Annexe de suivi obligatoire par fournisseur et cabinet

Pour chaque fournisseur : entité contractante, fonction, catégories de données, pays d'hébergement/support/inférence, sous-traitants ultérieurs, version et preuve du DPA applicable au compte, mécanisme de transfert et analyse nécessaire, durées, droits d'accès, réversibilité et date de revue. Un lien public vers un DPA ne prouve pas son acceptation par le titulaire du compte. Les certifications du fournisseur restent attribuées au fournisseur.

Pour chaque cabinet : identité et coordonnées du responsable, contact, finalités et instructions, personnes/données, accès, accord et annexe acceptés, pays/transferts, début/fin, restitution/effacement et éventuelle AIPD. Ne pas mélanger le registre interne avec les contenus des dossiers.

## Droits et incidents

Appliquer la procédure existante `docs/pilot/DROITS_ET_INCIDENTS.md` : vérifier l'identité proportionnellement, distinguer demandes propres et demandes sous-traitées, tracer réception/décision/réponse. Le responsable de traitement répond en principe sous un mois ; extension motivée possible selon les conditions de l'article 12. Pour les dossiers sous-traités, transmettre sans retard indu au cabinet et l'assister selon ses instructions.

En cas de violation : conserver les faits utiles, contenir, informer le cabinet sans retard indu ; celui-ci apprécie ses notifications. Pour les finalités propres, apprécier le risque et la notification à l'autorité compétente dans les conditions de l'article 33, si possible sous 72 heures après connaissance ; examiner l'information des personnes en cas de risque élevé. Documenter aussi les décisions de non-notification et leurs motifs.

Sources : [RGPD — articles 28 à 34](https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4), [CNIL — violations](https://www.cnil.fr/fr/violations-de-donnees-personnelles-les-regles-suivre).

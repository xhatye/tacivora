# Tacivora — État de réalisation v0.15

Refonte v0.15 du 29 octobre : page d’accueil reconstruite à partir des principes de composition observés sur la page expert-comptable de Pennylane, avec l’identité propre de Tacivora. Diagramme interactif des six fonctions, onglets illustrés, cartes de situations asymétriques, exemples correspondants, chaîne de sources et validation, études visibles et navigation enrichie. Rapport et captures : [PARITY.md](../PARITY.md), dossier `capture/` exclu du déploiement. Déploiement courant `dpl_9onDKdMToCgoH7kCvqnUNCjuFhdh`, READY, promu sur https://www.tacivora.com. Repli v0.14 conservé : `dpl_GPznVN8JR3dbc8RdT59BYbAZY2bC`. Compilation et 93 tests réussis, zéro échec ou test ignoré. Contrôles locaux et publics à 390, 768 et 1440 px : onglets, clavier, menus, scénarios, sources, FAQ et calculateur ; aucun débordement horizontal, erreur console ou appel au domaine Pennylane détecté. Application de démonstration contrôlée à 1440/390 px. API santé 200, état privé 401 ; `realDataAllowed=false` conservé. Paiement, contrats et données réelles restent dans leur périmètre antérieur.


Refonte du 29 octobre : nouvel accueil, démonstration interactive à trois situations, consigne rapide enregistrée comme source et préparation du portefeuille filtrable. Voir [PASSATION_v0.14.md](PASSATION_v0.14.md). Déploiement courant `dpl_GPznVN8JR3dbc8RdT59BYbAZY2bC`, READY et promu sur https://www.tacivora.com ; repli `dpl_99kETvMii3M3FXuFc9Y7dQ6LJEAY`. Compilation réussie, 93 tests passés sans échec ni test ignoré, scan client sans secret détecté, API santé 200 et état privé 401. Contrôles navigateur ordinateur/mobile et ajout de consigne fictive vérifiés. Données réelles toujours désactivées. Les paragraphes suivants conservent l’historique des livraisons précédentes.


Badge d’origine, 29 octobre : `FR` remplacé par l’image fournie `public/brand/france-provided.png`, affichée en 16 × 16 dans un badge de 32 × 24. Déploiement courant `dpl_99kETvMii3M3FXuFc9Y7dQ6LJEAY`, READY et promu ; repli `dpl_AP4uxBNgRtkbHT6kaXhwRVJaMkzi`. Compilation et santé API vérifiées ; image chargée et taille confirmée sur le domaine public.

Correction de composition du 29 octobre : la capture du MacBook est désormais derrière le PNG (`z-index` 1/2), dans son ouverture transparente mesurée (x 75–724, y 21–438). Nouvelle capture 1600 × 1028, sans bandes ajoutées. Le contenu de l’iPhone est une illustration SVG de la recherche de démonstration, avec en-tête entier et textes vectoriels ; le contour fourni est conservé. Le cadre MacBook original reste limité à 800 × 489 : sa version HD officielle est payante, aucun achat effectué. Déploiement courant `dpl_AP4uxBNgRtkbHT6kaXhwRVJaMkzi`, READY et promu ; repli `dpl_DpJvNrcvdZkrTgb95vfYQJHUcnwQ`. Compilation et contrôle des secrets client réussis, santé 200 et état privé 401 ; contrôle à 390 px sans débordement horizontal ni texte SVG hors cadre, puis vérification du rendu public et capture du gros plan. Aucun changement de droits ni de traitement de données.

Accueil, 29 octobre : remplacement du cadre MacBook CSS par le PNG fourni `public/product/macbook-pro-16-provided.png`, identique à l’original (SHA-256 `0A06E623EAC595B8CE7286C8BDCB2E3494C40382016DD16D4D001236A15A506A`). Nouvelle capture réelle du dossier, 1600 × 938, affichée sans déformation avec `object-fit:contain`. iPhone conservé. Déploiement courant `dpl_DpJvNrcvdZkrTgb95vfYQJHUcnwQ`, READY et promu ; repli `dpl_ERALmZjqjmFNfWfkHuSNRt2j9UUv`. Compilation réussie, aperçu ordinateur et mobile sans débordement horizontal ; PNG et capture chargés sur le domaine public, aucune erreur console observée. API santé 200 et état privé 401 sur le déploiement préparé.

Correction rédactionnelle du 29 octobre : titres et textes repris dans le site public, les illustrations, la connexion/inscription, le démarrage, les invitations et les paramètres. Règles dans [REDACTION_INTERFACE.md](REDACTION_INTERFACE.md). Déploiement courant `dpl_ERALmZjqjmFNfWfkHuSNRt2j9UUv`, READY et promu ; repli avec connexion de production `dpl_6XEp2fM16ocehZp2kvXUsK7ff83e`. Compilation réussie, contrôle de 38 fichiers client contre 12 variables sensibles sans exposition détectée ; API santé 200, état privé 401. Textes vérifiés en ligne sur inscription, tarifs, parcours guidé et démonstration. Aucun changement fonctionnel des droits ou des traitements.

Mise à jour du 29 octobre : domaine principal https://www.tacivora.com et connexion Clerk de production configurés ; certificats et cinq CNAME validés. Déploiement courant `dpl_6XEp2fM16ocehZp2kvXUsK7ff83e`, READY et promu. La première inscription personnelle et le parcours authentifié de production restent à effectuer. Voir [DOMAINE_ET_COMPTES.md](DOMAINE_ET_COMPTES.md). Les résultats ci-dessous décrivent la livraison fonctionnelle du 28 octobre.

28 octobre 2026. Version publiée sur https://tacivora.vercel.app/demo.
Déploiement final : `dpl_Hg6fnpXEpM9a3ZUNyPNMnsqaJq12`, READY, promu sur l’adresse principale.
Repli conservé : `dpl_6yh2YWz1DxgdvUZdkxeq7otF21ag` (v0.12). Une version v0.13 intermédiaire fonctionnelle est également conservée.

## Fonctions ajoutées

- Entretien avec précisions par rubrique, relances IA facultatives accompagnées de citations exactes et récupération d’une réponse déjà obtenue sans nouvelle consommation de quota.
- Dictée de 20 secondes au maximum, consentement avant envoi, transcription relue avant ajout. Tacivora ne conserve pas l’audio.
- Contrôles des informations manquantes, des responsabilités et de certaines indications à comparer. Preuves consultables et vérification humaine consignée.
- Questions du repreneur, réponses de l’équipe transformées en brouillons à valider, résolution confirmée par l’auteur de la question.
- Réception avec mise en situation et versions reçues ; nouvelle confirmation après changement du dossier. Contrôle de réception avant clôture de passation.
- Imports TXT/Markdown/PDF texte/DOCX, extraction locale et rattachement vérifié avant enregistrement atomique.
- Remplacement et historique des sources ; fiches dépendantes retirées des réponses jusqu’à relecture ; archivage conservant la trace.
- Connecteur Microsoft 365 en lecture seule et à la demande : code et tests simulés. Aucun cabinet ni dossier Microsoft réellement connecté.

Les cinq extensions demandées sont décrites dans [PASSATION_v0.13.md](PASSATION_v0.13.md), avec limites et critères. [MICROSOFT_365.md](MICROSOFT_365.md) décrit l’autorisation à réaliser avec le futur cabinet pilote.

## Vérifications observées

- 93 tests réussis avec PostgreSQL, aucun échec ni test ignoré. Les 17 tests des routes IA et de passation ont aussi été rejoués après le dernier correctif de récupération des relances.
- Deux appels réels au fournisseur IA existant : relances avec preuves et transcription d’un audio synthétique. Aucun micro utilisateur utilisé ; transcription à corriger avant ajout.
- TypeScript/Vite compilés localement et sur Vercel. Une erreur de packaging détectée sur un déploiement préparatoire a été corrigée par l’émission des modules serveur ESM. Ce déploiement erroné n’a pas été promu sur l’adresse principale.
- Parcours navigateur sur le build compilé : entretien et compléments persistés, question visible au responsable, réponse créant un brouillon, trois formats extraits et importés.
- Contrôle public ordinateur/mobile : nouveaux onglets présents, formulaires utilisables, aucun débordement horizontal du document. Mona Sans et logo de 28 px observés. Aucune erreur console observée sur le parcours public contrôlé.
- API publique : santé 200, base partagée connectée, `realDataAllowed=false` ; état privé 401 sans session.
- Compilation client scannée contre les valeurs des 12 variables sensibles connues : aucune trouvée. Audit npm : aucune vulnérabilité connue signalée lors de l’installation.

## Périmètre conservé

Données fictives uniquement. IA désactivée par défaut dans chaque cabinet et quotas existants conservés. Pas de nouvel abonnement, paiement, domaine ou identité légale publiée. Tarifs 149/299 € HT inchangés. Les prérequis contractuels, d’exploitation et d’hébergement commercial du pilote restent à résoudre avec le porteur et le cabinet ; cette livraison ne les déclare pas satisfaits.

Mise à jour du 4 novembre : v0.16 publiée. Rapport de livraison et limites actuelles : [pilot/LIVRAISON_v0.16.md](pilot/LIVRAISON_v0.16.md). Le déploiement courant est dpl_DDLycDT864wxsmM7hjxJEGUD3o7W ; les paragraphes précédents conservent l’historique.
Déploiement final v0.16 du 4 novembre : dpl_D8iRsmUjuPjQcrbBLNepBKZXvhhe, READY et promu ; les références de déploiement précédentes sont historiques.

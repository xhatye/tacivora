# Tacivora — Dossier de préparation du pilote

Au 18 novembre 2026, le contrôle de mise en service s’applique par cabinet. L’offre Vercel Hobby a été vérifiée et réserve l’hébergement à l’usage non commercial. Les premiers essais utilisent des dossiers fictifs.

Le cabinet consulte les contrôles dans **Paramètres du cabinet → IA & préparation du pilote**. L’ouverture exige un hébergement autorisé pour cet usage, la version en vigueur de l’accord acceptée par le cabinet, des preuves opérationnelles à jour, une revue des prestataires et de la conservation, et la vérification du parcours avec deux comptes. La [CNIL décrit les engagements attendus entre le cabinet et son sous-traitant](https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4).

Pour les abonnements en libre-service, `TACIVORA_DOCUMENTARY_LAUNCH=true` sélectionne le parcours « abonnement réel actif, accord courant, création de dossiers ». Après vérification du service, `documentaryLaunch` dans la preuve privée enregistre le `provider`, le domaine `origin`, `agreementHash`, `providersVerified` et `journeyVerified`. L’hébergement, les sauvegardes et les preuves d’exploitation restent vérifiés. L’accord de chaque cabinet est accepté par son représentant. Les anciens tarifs de test et les abonnements non actifs ne donnent pas accès à la création de dossiers réels.

L’exploitant renseigne `TACIVORA_REAL_PILOT_CABINET` après la validation. Dans le stockage privé, la preuve `tacivora-operations/status.json` lie `hosting.provider` et `hosting.origin` à l’environnement effectivement utilisé. `commercialUseAllowed` atteste l’offre vérifiée. La preuve `pilot` lie `tenant`, `origin` et `agreementReceiptId` au cabinet. Elle contient `providersVerified`, `providersCheckedAt`, `journeyVerified`, `journeyCheckedAt` et `approvedAt`. Consigner ces éléments après leur vérification. Un nouveau reçu nécessite un nouveau rapprochement. Les justificatifs restent dans le dossier privé d’exploitation.

Une fois la création ouverte, le cabinet choisit **Dossier réel · mode documentaire** lors de la création. Ce type de dossier exclut l’IA, la transcription et Microsoft 365. Les contrôles portent sur le type déclaré. Les membres doivent saisir leurs données réelles uniquement dans un dossier identifié comme tel. Le périmètre convenu couvre les consignes nécessaires à la passation et les contacts professionnels utiles.

Les notes ci-dessous décrivent le point de départ du 28 octobre 2026.

## Ce qui fonctionne

Comptes personnels Clerk de développement, cabinets privés PostgreSQL à Paris, invitations et périmètres, collecte par entretien et import TXT/Markdown, brouillons documentaires ou IA, relecture par une autre personne, réponses citées limitées aux fiches publiées, export et effacement du cabinet. L’IA est optionnelle, activée par l’administrateur après information. La démo publique ne fait aucun appel IA.

## Responsabilités avant ouverture

| Prérequis | Situation vérifiée | Responsable et preuve attendue |
| --- | --- | --- |
| Hébergement commercial | Hobby exclut l’usage commercial ; aucun upgrade autorisé | Porteur : valider une offre autorisée avant lancement |
| Alertes d’incident | Notifications web/e-mail de déploiement actives ; pannes et retards non couverts | Porteur : choisir une solution d’alerte autorisée ; ne pas confondre avec les notifications de déploiement |
| Domaine propre | Achat reporté par le porteur au mois suivant | Porteur : domaine, DNS, HTTPS, APP_ORIGIN |
| Comptes de production | Clerk reste en développement | Technique après domaine : clés live, DNS, invitations, récupération et révocation testées |
| Exploitant et contact | Nom légal non publié sur instruction ; adresse et e-mail non fournis | Porteur : fournir les informations publiables et le canal des demandes de droits |
| Cadre du cabinet et des prestataires | À valider | Porteur et conseil compétent : finalités, responsabilités, contrats, transferts et conservation, notamment Vercel / Google pour l’IA |
| Conservation IA | Pas de filtre zéro conservation sur Hobby | Choisir et vérifier le traitement adapté aux données réelles avant tout envoi ; aucune migration payante implicite |
| Sauvegarde hors site | Stockage privé Paris, AES-256-GCM, copie distante relue et restauration temporaire réussie | Technique : vérifier le premier déclenchement quotidien et l’indicateur de fraîcheur |
| Continuité d’exploitation | Reprise applicative complète exercée sur données synthétiques ; alertes d’incident indisponibles gratuitement | Porteur : choisir un destinataire/canal ; technique : alerte de panne et de retard, exercice sur cible isolée, gestion des accès de secours |
| Clé de sauvegarde | Secret hors dépôt et hors Blob ; récupération par capsule Windows et copie chiffrée locale vérifiées | Porteur : copie contrôlée dans son gestionnaire de secrets, accès de secours et rotation éprouvés ; jamais joindre la clé aux exports |
| Essai métier | Exemples fictifs vérifiés ; aucun cabinet pilote réel recruté | Cabinet : jeu d’évaluation, deux participants et un responsable, périmètre minimal, accord et durée |
| Décision de lancement | Fermée | Porteur + cabinet : preuves relues, risques acceptés, décision datée |

Cette liste organise le travail ; elle ne vaut ni avis juridique ni certification. Le logiciel ne détecte pas automatiquement si les textes sont réels : la restriction actuelle doit être respectée par les utilisateurs.

## Proposition de pilote accompagné

Durée proposée : trois semaines, un cabinet, deux à quatre personnes et une seule passation ; volumes et rétention définitifs à convenir avec le cabinet. Utiliser d’abord un cas synthétique puis ouvrir le périmètre réel uniquement après la décision précédente.

1. Avant la séance : choisir contributeur, repreneur et validateur distinct, enregistrer leur périmètre, documenter la procédure habituelle et les difficultés de reprise.
2. Séance guidée : une explication de travail récurrent, une exception, un contrôle et un point en cours. Importer seulement les sources nécessaires. Aucun mot de passe ni code bancaire.
3. Préparation : choisir documentaire ou IA. Le validateur confronte chaque proposition aux citations, corrige les interprétations et publie les versions retenues.
4. Reprise : le repreneur répond à dix questions convenues. Il ouvre les citations et demande un complément lorsque la réponse manque ou se contredit.
5. Bilan : recueillir le temps passé, les erreurs, les demandes de précision, la satisfaction du repreneur et les freins. Ne pas présenter une économie de temps sans comparaison observée.
6. Sortie : exporter le cabinet, appliquer la conservation convenue et retirer les accès. L’effacement actif ne supprime pas les comptes Clerk, les copies téléchargées ou toutes les traces des prestataires ; les sauvegardes expirent selon leur rétention.

## Critères proposés, à accepter avant l’essai

- Zéro accès entre cabinets, zéro publication par l’auteur seul et zéro réponse à partir d’un brouillon lors des scénarios de contrôle.
- Toutes les citations retournées pointent vers une version publiée autorisée et contiennent un passage exact ; toute citation non vérifiable est rejetée côté serveur.
- Un jeu métier d’au moins 30 questions, comprenant manques, contradictions, négations et instructions malveillantes, est annoté par le cabinet. Cible proposée : au moins 90 % de réponses pertinentes ou d’abstentions appropriées ; aucune erreur critique non bloquée. Cette cible n’est pas un résultat déjà obtenu.
- Chaque proposition IA est relue ; les citations exactes ne prouvent pas automatiquement la justesse de la synthèse ou de la sélection.
- Une première fiche publiée par deux personnes en moins de 20 minutes et une note de clarté de reprise d’au moins 4/5 sont des objectifs à mesurer, pas des promesses.
- Restauration complète et alerte d’échec exercées ; objectif proposé RPO 24 h / RTO 4 h à confirmer par un vrai exercice, sans engagement commercial actuel.

## Incidents et arrêt

En cas de fuite présumée, retirer les accès concernés, désactiver les essais IA du cabinet (ou le commutateur serveur pour tous), conserver les seules traces nécessaires et contacter l’exploitant par le canal défini avant ouverture. Examiner la portée, les obligations applicables et les mesures de correction avec les personnes compétentes. Une panne fournisseur ne doit pas déclencher de bascule silencieuse vers un autre fournisseur. Le mode documentaire reste un choix explicite.

Ne pas ouvrir le pilote réel si les prérequis sont incomplets. Revenir au dernier déploiement stable en cas de défaut bloquant ; maintenir une sauvegarde lisible et sa clé séparée avant une opération de reprise.

# Conservation et effacement

Actualisation du 4 décembre 2026 : les autorisations OAuth temporaires expirées depuis plus d'un jour sont désormais nettoyables dans les paramètres et nettoyées après une sauvegarde vérifiée. Une expiration mal formée utilise une grâce d'un jour depuis la création. Les jetons des connexions actives ne sont pas concernés et ne figurent plus dans l'export du cabinet. Les données métier ne sont pas supprimées par ce nettoyage. Voir `docs/conformite/2026-12-04/MISE_EN_OEUVRE_RGPD.md` pour les tests et la publication ; les autres règles ci-dessous conservent leurs limites.

4 novembre 2026. Distinguer les durées appliquées par le code, les actions manuelles et les durées proposées à valider. Aucune durée d’archive comptable légale n’est transposée automatiquement à un outil de passation.

| Catégorie | Règle actuelle | Exécution / limite |
| --- | --- | --- |
| Dossier, entretien, source, fiche, versions, actions, questions | Jusqu’à effacement du cabinet ; essai fictif | L’administrateur exporte puis efface après connexion récente, confirmation et saisie du nom. La date de clôture d’un pilote réel et la revue des contenus restent à convenir |
| Invitation | Lien valable 7 jours ; trace éligible après expiration +30 jours | Aperçu et nettoyage dans les paramètres, confirmation et connexion récente, cabinet courant seulement. Aucun nettoyage automatique de toutes les invitations annoncé |
| Journal d’activité | Événements de plus de 180 jours éligibles | Même outil administratif. Les sources, fiches et métadonnées métier ne sont pas traitées comme des événements de journal |
| Compteurs anti-abus / budgets | Fenêtres existantes puis grâce de 7 jours après expiration | Suppression quotidienne seulement après une sauvegarde réussie. Préserve les compteurs actifs et leurs valeurs ; aucune remise à zéro du budget mensuel courant |
| Traces des demandes IA dans le cabinet | Jusqu’à effacement de l’espace, pour quota et idempotence | Ne pas y dupliquer les prompts. Une durée finale spécifique devra être convenue ; ne pas supprimer une fenêtre de quota en cours |
| Copies de sauvegarde | Objectif 7 jours | Suppression des copies plus anciennes après création, relecture et vérification d’une nouvelle copie. Un échec peut prolonger la présence de copies anciennes ; examiner l’alerte et documenter l’exception |
| Compte Clerk / sessions | Séparés du cabinet | Retirer ou révoquer les sessions pour un départ ; supprimer le profil séparément si approprié. Vérifier avec le fournisseur les journaux/rétentions propres ; l’effacement d’un cabinet ne le fait pas |
| Copie locale chiffrée / export téléchargé | Hors purge de la base | Garder seulement la copie de reprise choisie, contrôler les droits du dossier, supprimer les copies devenues inutiles. Le JSON utilisateur exporté doit être protégé par son destinataire |

## Messagerie et justificatifs : procédure manuelle proposée

La boîte Proton n’est pas pilotée par le nettoyage applicatif. L’exploitant doit adopter et appliquer une règle avant de conserver des échanges durablement. Proposition de travail : revue mensuelle ; supprimer les demandes générales clôturées après 90 jours, sauf besoin encore documenté ; pour une demande de droit, conserver uniquement la référence, les dates, l’objet général, la décision et la preuve minimale de réponse pendant 12 mois après clôture, puis revoir l’utilité. Ces durées sont des choix à justifier, pas des obligations légales universelles ni des purges déjà programmées.

Une pièce utilisée exceptionnellement pour lever un doute d’identité n’est pas recopiée dans le registre. La retirer dès que le contrôle est terminé, sauf obligation particulière identifiée et documentée. Ne jamais demander spontanément un dossier comptable par e-mail.

## Après retrait d’une source ou demande d’effacement

Le retrait d’une source vide son texte et invalide les fiches et réponses dépendantes. Il ne remplace pas l’examen d’un entretien, d’une autre source ou d’une version qui contiendrait la même donnée. Pour un droit individuel, déterminer le périmètre avec le cabinet, corriger/effacer les occurrences nécessaires, vérifier le profil et les prestataires, puis consigner le résultat minimal.

Tenir hors de la copie restaurée un suivi privé des effacements récents : identifiant technique, périmètre, date et instruction, sans recopier le contenu supprimé. Avant raccordement après une restauration, réappliquer les effacements et retraits intervenus depuis l’instantané ; vérifier les accès révoqués. Ne pas remettre en service une ancienne copie directement.

Les obligations justifiant une conservation exceptionnelle doivent être identifiées, la portée réduite et les accès limités. Noter la durée et sa révision ; « garder pour plus tard » n’est pas une justification.

Source : [CNIL — déterminer les durées selon la finalité](https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees).

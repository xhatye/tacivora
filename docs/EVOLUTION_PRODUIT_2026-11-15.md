# Évolution du produit — premier lot livré

15 novembre 2026. Périmètre : audit ciblé du parcours et premier lot du prompt directeur. Ce compte rendu ne signifie pas que toute la feuille de route est implémentée, ni que le produit est validé par des cabinets pilotes.

## Audit ciblé

| Fonction / problème | Écran, traitement, données | Droits et preuve | État / manque |
|---|---|---|---|
| Suivre plusieurs dossiers | Ancienne vue Passations : ouverture du premier dossier seulement. Nouvelle `CampaignWorkspace`, plans dans les records existants `handover-plans`. | Responsable / administration pour modifier ; périmètre contrôlé par `HandoverService` ; tests `workflow` et `workflow-cloud`. | Ajouté et vérifié avec PostgreSQL partagé. |
| Entretiens utiles selon la mission | `InterviewModal`, route entretien commune, `templateId` et `templateVersion` persistés. | Écriture contrôlée côté serveur ; modèles autorisés seulement. | Quatre modèles versionnés ; réponses conservées au changement. Pas encore de création de modèles par cabinet. |
| Relecture | Fiches, sources et versions existantes, validation par une autre personne, invalidation après changement de source. | Tests handover, documentary, grounded-ai, api. | Conservé ; pas de validation fiscale automatisée. |
| Mise à disposition et clôture | Le passage « prête » exigeait auparavant déjà une réception. Contrôles désormais séparés. | `campaignReady`, `canCloseCampaign` et transitions partagées ; réception liée au contenu courant. | Corrigé. Une modification du plan invalide la réception précédente. |
| Questions et premières actions | `HandoverDossier`, questions / réponses et tâches existantes. | Vérifications de rôle et dossier dans le service ; tests handover. | Conservé. La prochaine action du plan ne crée pas automatiquement une tâche en doublon. |
| Recherche et IA | Recherche documentaire, citations et abstention ; activation IA distincte existante. | Tests de permissions et de réponses de la suite ; aucun appel IA externe ajouté dans ce lot. | Socle conservé ; évaluation terrain encore nécessaire. |
| Imports et Microsoft 365 | Imports et connecteur existants inspectés comme dépendances. | Périmètre serveur existant ; aucune nouvelle autorisation externe accordée. | Connecteur à valider sur l’outil du premier pilote. Aucun connecteur annoncé opérationnel par cette livraison. |
| Bilan d’essai | Mesures et bilan enregistrés déjà présents. | Suite de tests existante. | Mesures à recueillir avec des utilisateurs ; aucun gain inventé. |
| Comptes et invitations | Clerk et membres PostgreSQL existants ; vérifications de membres actifs et droits réutilisées pour les plans. | Tests anonymes, rôle lecteur, autre cabinet, dossier interdit ; aucun accès de test ajouté à l’authentification publique. | Nouveau périmètre vérifié ; le parcours humain sur deux appareils reste à rejouer avec un cabinet pilote. |
| Paiements | Intégration Stripe existante. | Tests existants ; aucun achat, facture ou abonnement créé dans ce lot. | Préservé. Pas de changement des offres. |
| Données réelles et exploitation | `server/pilot-readiness.mjs` reste fermé aux données réelles. | Pas de remplacement des conditions contractuelles par un booléen favorable. | Validation contractuelle et preuves opérationnelles actuelles requises. |

## Les trois améliorations retenues

1. **Voir ce qui bloque la passation sans ouvrir chaque dossier.** Compteurs cliquables : dossiers, plans à compléter, blocages, relectures, dates dépassées. Responsable, prochaine action, date et blocage éditables par dossier. Échéance confirmée par le cabinet, aucun calendrier fiscal calculé.
2. **Poser des questions adaptées à la mission.** Passation générale, tenue/révision, clôture, collecte/relation client. Les six rubriques restent compatibles avec les fiches et les réponses antérieures. Le changement de trame est enregistré sans effacer la saisie.
3. **Clôturer seulement après une réception à jour.** Parcours `collecte → revue → prête → clôturée → archivée`. Retour possible de revue vers collecte, ou de prête vers revue. Archivage possible avant clôture ; pas de réouverture silencieuse d’une campagne clôturée ou archivée. La mise à disposition exige des participants actifs et autorisés, au moins une fiche validée par dossier, aucune fiche restante à relire, un responsable et une prochaine action, aucun blocage. La clôture exige en plus les questions résolues et la réception actuelle du repreneur.

## Architecture et retour arrière

Les trois modes — démo navigateur, API locale et API partagée — réutilisent les mêmes validations métier. Les plans utilisent le stockage générique existant ; aucune migration SQL, aucun nouveau droit de base, aucun nouveau fournisseur. Chaque plan porte cabinet, dossier, campagne, version et dates. La trace d’auteur passe par l’audit existant. Toute mise à jour exige la version attendue. La transaction par cabinet protège les modifications concurrentes dans l’espace partagé.

Les nouvelles propriétés sont additives. Un retour à la version précédant ce lot peut laisser les plans enregistrés sans les supprimer. Attention : les anciens reçus ne sont plus considérés actuels après l’ajout des plans dans l’empreinte de réception ; le repreneur doit confirmer de nouveau. Déploiement précédent connu avant intervention : `dpl_EcQ7qSFyCScwsHGgQa8UfCRT1GBx`.

## Validation effectuée

- Suite générale : **105 tests, 100 réussis, aucun échec, 5 ignorés car dépendants d’un environnement**. Journal : `artifacts/workflow-tests.log`.
- Test PostgreSQL partagé exécuté séparément avec `.env.local` : **1 réussi, aucun échec ni test ignoré**. Deux cabinets fictifs isolés, aucune donnée existante modifiée. Persistance, filtre cabinet/dossier, rôle lecteur, conflit concurrent (une réussite / un conflit), modèles et conservation des réponses. Nettoyage des seuls identifiants QA créés et vérification de leur absence. Aucun e-mail envoyé. Journal : `artifacts/workflow-cloud-tests.log`.
- Build TypeScript et Vite réussi. Vérifications SEO et absence de secret client exécutées avant publication.
- Contrôles navigateur : plan sauvegardé puis retrouvé après rechargement ; compteur et filtre de blocage ; trame changée puis retrouvée après fermeture/réouverture ; réponse existante conservée. Ordinateur et mobile 390 px ; dialogue contenu dans l’écran, défilement interne, aucun débordement horizontal global constaté sur les écrans testés.

Cette validation par tests et données fictives ne remplace pas un essai utilisateur réel, ni une validation juridique.

### Publication vérifiée

Version `dpl_7wzW86A5ASaQqjLehPU9fn9XQYuD`, état Vercel `READY`, promue sur `https://www.tacivora.com/`. Service partagé : `/api/health` HTTP 200, `storage:shared`, `accounts:clerk`, `realDataAllowed:false`. Nouvelle route d’écriture : HTTP 403 sans origine autorisée, HTTP 401 sans connexion depuis l’origine autorisée. Contrôle visuel du suivi et enregistrement d’un plan dans la démo publique ; aucune erreur de console relevée dans cette session. Captures : `artifacts/workflow-live-desktop.png` et `artifacts/workflow-live-mobile.png`. Les tests PostgreSQL utilisent le même serveur applicatif avec des identités QA injectées uniquement dans le processus de test local, pas un contournement d’authentification déployé.

## Backlog priorisé

Estimations indicatives en journées de travail, à réviser après chaque lot.

| Priorité | Utilisateur et résultat | Dépendance / effort / risque | Recette attendue |
|---|---|---|---|
| P0 | Porteur : autoriser un pilote réel sur un périmètre précis | Contrats, prestataires et preuves d’exploitation ; effort externe variable ; risque confidentialité | Annexe validée, conservation et transferts confirmés, restauration complète et alerte reçue avec preuves datées ; parcours de deux personnes. |
| P1 | Responsable : trier par personne / date et organiser dix dossiers | Plans de ce lot ; 1–2 j ; risque d’affectation erronée | Tri et filtres, aperçu des seules modifications autorisées, bilan des succès et conflits. |
| P1 | Responsable : distinguer départ, absence et arrivée | Campagnes existantes ; 1–2 j ; accès temporaires sensibles | Période et suppléant affichés, revue à la fin d’une absence, aucune révocation automatique arbitraire. |
| P1 | Équipe : rappels internes actionnables | Tâches et questions existantes ; 2–3 j ; bruit / divulgation | Une boîte de réception par membre, liens vers dossiers autorisés, aucun doublon ou contenu interdit. |
| P1 | Contributeur : réutiliser sans recopier | Entretiens, sources et modèles ; 2–3 j ; propagation d’erreurs | Proposition à confirmer vers fiche / tâche, provenance conservée, aucune publication automatique. |
| P2 | Cabinet : modèles d’entretien et fiches réutilisables | Retours d’usage des quatre modèles ; 2–4 j ; complexité de version | Création, version et choix explicite ; les dossiers antérieurs ne changent pas silencieusement. |
| P2 | Pilote : retrouver les documents dans son outil réel | Choix du cabinet pilote ; 3–5 j après accès ; risque externe | Un connecteur ciblé, révocation testée, permission du document recontrôlée avant consultation. |
| P2 | Acheteur : décider sur des observations | Trois pilotes et mesures initiales ; durée terrain ; biais d’échantillon | Temps de préparation/relecture/recherche mesurés, résultats négatifs visibles, décision de continuation documentée. |

## Protocole pilote à deux comptes

Utiliser un cabinet fictif et trois dossiers. Administration crée la passation et les plans. Le contributeur renseigne un entretien adapté et fournit une source. Une autre personne autorisée relit les fiches. Le responsable passe en revue puis met à disposition. Le repreneur recherche une consigne, ouvre sa source, termine ses actions et confirme la réception ; le responsable clôture après résolution des questions. Recharger les deux sessions, révoquer un accès de test et vérifier son effet. Modifier ensuite un plan dans une campagne encore ouverte : la réception doit être à renouveler.

Pour les entretiens terrain, demander de raconter la dernière reprise de dossiers, les outils employés, les informations manquantes, le temps passé et qui décide du budget. Ne contacter personne sans instruction d’envoi. Les objectifs du prompt directeur restent des hypothèses de test, pas des résultats acquis.

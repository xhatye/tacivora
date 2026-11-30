# Évolution de l’espace de travail Tacivora

## Cadre

L’objectif est d’appliquer les parcours utiles de Dovetail aux passations comptables. La référence étudiée est sa documentation publique, notamment les captures d’écran, les guides de workflow, les annonces et la documentation API. Aucun compte Dovetail autorisé n’était disponible pour tester un espace en session. Les détails d’implémentation, le stockage interne et la performance sous charge de Dovetail restent inconnus.

## Environnement

| Source demandée | Résultat de la vérification |
| --- | --- |
| [Stark Skills](https://github.com/wghust/stark-skills) | Les 22 compétences du projet étaient déjà présentes, dont `copy-web` et `openspec-design`. |
| [Website Replication Skill](https://github.com/leosssvip-dot/website-replication-skill) | Compétence installée pour la comparaison de parcours et la distinction entre preuve publique et inférence. Les scripts fournis n’ont pas été nécessaires. |
| [UI Reverse Engineering](https://github.com/voidmatcha/ui-clone-skills) | Dépôt accessible. Les outils de collecte des paramètres exacts des animations et de reconstruction par différences de pixels ne servent pas ce chantier dans l’interface existante. |
| [Software Designer](https://github.com/betterlmy/agent-skills/tree/main/skills/software-designer) | Compétence installée individuellement. |
| [Codex Website Cloner](https://github.com/MorganQuack/codex-website-cloner) | Dépôt accessible. Le projet possédait déjà une compétence de capture du même nom. |
| [Clone UI](https://github.com/santowilem/skills) | Dépôt accessible. Sa méthode de reproduction visuelle se recoupe avec les outils déjà présents. |
| [Playwright Interactive](https://github.com/openai/skills/tree/main/skills/.curated/playwright-interactive) | Compétence installée. Playwright et Chromium sont disponibles pour les tests isolés, avec les autorisations existantes. |
| [URL-to-Code](https://github.com/openai/plugins/tree/main/plugins/product-design/skills/url-to-code) | Dépôt accessible. Le parcours vise une reconstruction de frontend autonome. La recette de tests du projet couvre le besoin de vérification local. |
| [Frontend App Builder](https://github.com/openai/plugins/tree/main/plugins/build-web-apps/skills/frontend-app-builder) | Dépôt accessible. La base Tacivora définit déjà les composants, la typographie et le thème qui s’appliquent aux nouveaux écrans. |

Historique Git local initialisé à partir du code existant, avec `2219900` comme point de retour. L’environnement de travail, les secrets, les bases, les aperçus compilés et les données de prospection sont hors des commits.

## Architecture actuelle

Le client React/Vite sépare le site public et l’espace de travail. L’espace utilise les composants et thèmes existants, dont Mona Sans, les fonds neutres et les accents bleus. La démo publique charge un jeu fictif et garde la progression dans le navigateur. Le serveur local Express/SQLite et l’API hébergée Express/Supabase utilisent le service de passation partagé.

Dans PostgreSQL, le schéma privé contient les cabinets, les membres, les invitations, les enregistrements versionnés et les quotas. Les données opérationnelles utilisent des types d’enregistrements et un contenu JSON. Les permissions sont vérifiées à partir du cabinet, du dossier et du rôle. Les écritures de l’API hébergée prennent un verrou transactionnel par cabinet. La session hébergée repose sur Clerk. L’API locale de démo utilise des sessions SQLite et des cookies HttpOnly.

La recherche documentaire se fonde sur les fiches validées accessibles. Le service IA existant réserve des quotas, sélectionne des passages et valide la provenance avant d’afficher une citation. Le déploiement documenté utilise Cloudflare Pages, Supabase Edge à Paris et un relais Workers AI. L’IA générative et la dictée demeurent dans le périmètre fictif déjà configuré. Les nouveautés de ce chantier utilisent les routes et les mécanismes de version existants.

## Parcours de référence observés

| Surface | Observation publique | Transposition et cas limites |
| --- | --- | --- |
| Organisation | Un espace Dovetail contient des dossiers et projets. Le partage connaît des permissions explicites et héritées. Les clés d’API personnelles respectent les droits de leur créateur et peuvent être limitées par domaine. [Autorisations](https://docs.dovetail.com/help/access-and-permissions) · [API](https://docs.dovetail.com/integrations/dovetail-api) | Les références doivent rester attachées à un seul dossier autorisé. Une révocation ou une source retirée empêche une nouvelle lecture, même si l’identifiant est connu. L’héritage par dossiers imbriqués demanderait un modèle d’autorisations distinct. |
| Documents et passages | Sélection dans le texte, action d’annotation, liste latérale et retour à l’emplacement. Un extrait peut avoir plusieurs étiquettes. Audio et vidéo peuvent aussi être utilisés pour les extraits horodatés. [Highlights](https://docs.dovetail.com/help/projects/highlights) | Pour le texte, le contrat adopté est source + version + bornes UTF-16. Les retours à la ligne Windows sont pris en compte en sélection au clavier. Les bornes d’un extrait historique ne sont pas réutilisées pour une autre version. Le format de stockage interne de Dovetail reste inconnu. |
| Thèmes et canevas | Le canevas place les extraits et les groupes sur un espace libre. Il annonce la coédition, les curseurs et le regroupement automatique. Les droits de modification s’appliquent aux opérations du canevas. [Canvas](https://docs.dovetail.com/help/projects/canvas-view) | Tacivora peut classer des extraits dans un dossier sans agrandir le périmètre des membres. Un canevas spatial demanderait des positions, des objets, une stratégie de synchronisation et une validation serveur du périmètre de chaque référence. |
| Transcription | Le microphone peut créer une transcription au fil de la parole. Les docs présentent aussi la transcription de médias importés. [Dictée](https://dovetail.com/changelog/live-transcription/) · [Médias](https://docs.dovetail.com/help/projects/transcribe-and-translate) | Les fichiers courts passent par le même consentement et la même conversion que le micro. Pour les captures longues, il faudrait des tâches reprenables, des états d’échec, des limites de durée et la gestion de la conservation audio. La stratégie de stockage interne de Dovetail reste inconnue. |
| Recherche et preuves | La réponse citée donne accès à sa source sans abandonner la discussion. La documentation présente aussi le périmètre de recherche par objets et les réponses progressives. [Aperçu de source](https://dovetail.com/changelog/chat-updates/) · [Vérification](https://docs.dovetail.com/help/chat/verify-answers) | L’aperçu vérifie le dossier et la version déjà présents dans l’état autorisé du client. Une citation longue ou non contiguë ne produit pas de faux surlignage. Un index sémantique éventuel doit respecter la même frontière de dossier et exclure les fiches non validées. |
| Ingestion et tendances | Dovetail différencie les signaux originaux et les idées qui les synthétisent. Un administrateur configure la source. L’API d’ingestion documente l’horodatage, les champs et le retour d’identifiant. [Canaux](https://docs.dovetail.com/help/channels) · [Contrat API](https://docs.dovetail.com/integrations/dovetail-api) | Toute automatisation de cabinet devrait d’abord conserver des événements datés, dédupliquer les imports et respecter le périmètre de la source. Les séries historiques doivent provenir d’événements enregistrés. Les graphiques actuels décrivent l’état opérationnel du cabinet. |

## Matrice de parité

Les statuts décrivent le périmètre fonctionnel de Tacivora. Les liens donnent la preuve publique côté Dovetail.

| Capacité | Référence Dovetail | Statut Tacivora | Application, écart ou limite |
| --- | --- | --- | --- |
| Référentiel de recherche | [Projects](https://dovetail.com/product/ai-projects/) | Partiel | Dossiers, fiches, sources, interviews et tâches accessibles par rôle. Le référentiel est orienté passation comptable. |
| Projets et dossiers | [Folders](https://docs.dovetail.com/help/folders) | Partiel | Dossiers clients et campagnes de passation. Pas d’arborescence documentaire imbriquée. |
| Documents et versions | [Project docs](https://docs.dovetail.com/help/projects/project-docs) | Implémenté | Import, texte source, versions, historique et revalidation des fiches liées. |
| Transcription audio | [Live transcription](https://dovetail.com/changelog/live-transcription/) | Partiel | Dictée et import d’un fichier audio fictif, écoute locale et envoi après confirmation. Transcription différée et durée de 30 secondes. |
| Transcription vidéo | [Transcribe and translate](https://docs.dovetail.com/help/projects/transcribe-and-translate) | Manquant | Le traitement vidéo et les fichiers audio longs demandent un traitement asynchrone et une politique de stockage des médias. |
| Édition de texte enrichi | [Edit and format](https://docs.dovetail.com/help/projects/edit-and-format) | Partiel | Éditeur Tiptap des fiches avec intertitre, gras, italique, citation et listes. Le texte canonique continue d’alimenter recherche et exports. Édition simultanée et médias absents. |
| Annotations de passages | [Highlights](https://docs.dovetail.com/help/projects/highlights) | Implémenté | Sélection exacte dans une source versionnée, note, modification, suppression et retour au passage. Les anciennes annotations restent liées à leur version. |
| Étiquettes et taxonomie | [Project tags](https://docs.dovetail.com/help/projects/project-tags) | Partiel | Étiquettes de passages et filtre dans le dossier. Pas de taxonomie globale administrée ni de hiérarchie. |
| Extraction de preuves | [Highlights](https://docs.dovetail.com/help/projects/highlights) | Partiel | Extraits ancrés aux sources et preuves proposées pour les fiches fictives. Aucun découpage audio/vidéo. |
| Cartographie d’affinités | [Canvas view](https://docs.dovetail.com/help/projects/canvas-view) | Partiel | Tableau de thèmes avec classement des passages par glisser-déposer ou menu. Le thème principal est sauvegardé séparément des étiquettes. |
| Canevas interactif | [Canvas view](https://docs.dovetail.com/help/projects/canvas-view) | Manquant | Canevas spatial multi-utilisateur, objets libres et vues transverses absents. |
| Glisser-déposer | [Canvas view](https://docs.dovetail.com/help/projects/canvas-view) | Partiel | Import de fichiers existant et déplacement des passages entre thèmes. Le menu de thème offre la même action au clavier. |
| Analyse thématique IA | [Canvas view](https://docs.dovetail.com/help/projects/canvas-view) | Manquant | Brouillons et questions complémentaires existent. Le regroupement thématique automatique fondé sur les extraits reste à faire en périmètre fictif. |
| Recherche sémantique | [Search](https://docs.dovetail.com/help/search) | Partiel | La recherche de l’interface filtre lexicalement et le modèle fictif prend en charge les questions en langage naturel. Pas d’index vectoriel par dossier. |
| Réponses avec citations | [Verify answers](https://docs.dovetail.com/help/chat/verify-answers) | Implémenté | Questions écrites et vocales fictives, citations de versions validées, aperçu dans la conversation avec mise en évidence d’une citation exacte. |
| Insights automatiques | [Product research](https://dovetail.com/solutions/product-research/) | Partiel | Brouillons IA fictifs et points de reprise calculés. Pas d’analyse récurrente des retours clients. |
| Canaux d’ingestion | [Channels](https://docs.dovetail.com/help/channels) | Partiel | Import de documents, tableurs et synchronisation Microsoft si disponible. Pas de flux continus de feedback client. |
| Détection de tendances | [Dashboards](https://docs.dovetail.com/help/dashboards) | Partiel | Indicateurs et graphiques opérationnels du cabinet. Pas de séries historiques de thèmes alimentées par les sources. |
| Tableaux de bord et rapports | [Dashboards](https://docs.dovetail.com/help/dashboards) | Partiel | Accueil, échéances et indicateurs. Rapport de reprise, export et reçu documentés. Vues de rapports configurables absentes. |
| Collaboration simultanée | [Canvas view](https://docs.dovetail.com/help/projects/canvas-view) | Partiel | Contributions authentifiées, notes communes, relecture et verrouillage optimiste. Curseurs et édition concurrente en temps réel absents. |
| Permissions | [Access and permissions](https://docs.dovetail.com/help/access-and-permissions) | Implémenté | Accès par cabinet et dossier. Les annotations de travail exigent un rôle d’écriture. La lecture des sources publiées conserve ses règles. |
| Intégrations | [Dovetail API](https://docs.dovetail.com/integrations/dovetail-api) | Partiel | Intégration Microsoft limitée aux environnements applicables. Les connecteurs spécialisés de recherche utilisateur ne s’appliquent pas tous aux cabinets. |
| Import et export | [Download project data](https://docs.dovetail.com/help/projects/download-project-data) | Implémenté | Documents et portefeuilles, PDF/Markdown/JSON, périmètre de fiches validées. La mise en forme riche apparaît dans le JSON et dans la lecture des fiches. |
| Raccourcis clavier | [Canvas view](https://docs.dovetail.com/help/projects/canvas-view) | Partiel | Recherche globale, navigation et sélection des passages au clavier. Commandes d’édition fournies par Tiptap. |
| Menus contextuels | [Project views](https://docs.dovetail.com/help/projects/views) | Partiel | Actions visibles suivant les droits, menus d’ajout et filtres. Actions de masse contextuelles absentes. |
| Interface responsive | [Live transcription](https://dovetail.com/changelog/live-transcription/) | Implémenté | Espace adaptatif, aperçu de citation replié sous la conversation aux petites largeurs, annotations sur une colonne mobile. |
| Jumeaux numériques de clients | [Digital Twins](https://docs.dovetail.com/help/agents/digital-twins) | Hors périmètre | La passation exige des faits citables, des consignes validées et des droits, pas une simulation des personnes interrogées. |

## Dépendances

| Bibliothèque | Décision |
| --- | --- |
| [Tiptap](https://tiptap.dev/docs/editor/getting-started/overview) | Version 3.35.0 installée et chargée uniquement à l’édition. Les contrôles utilisent le système visuel Tacivora. |
| [React Flow](https://reactflow.dev/) | Utile pour un vrai graphe spatial. Le regroupement par étiquettes et le panneau de sources ne nécessitent pas de moteur de graphe. |
| [Yjs](https://docs.yjs.dev/) | Adapté à la coédition via document partagé. Il faudrait concevoir la synchronisation authentifiée, l’annulation de droits, les snapshots et la conservation. |
| [pgvector](https://supabase.com/docs/guides/database/extensions/pgvector) | Pertinent à volume significatif après évaluation de la qualité de recherche. La stratégie d’embeddings et le traitement des dossiers réels doivent respecter le cadre de confidentialité du cabinet. |
| [TanStack Table](https://tanstack.com/table/latest/docs/overview) | Le socle de tables existant couvre tri et filtres. Pour la volumétrie et les vues enregistrées, mesurer le besoin avant migration. |
| [dnd kit](https://dndkit.com/) | Version 6.3.1 installée pour les déplacements dans le tableau des thèmes, chargé à la demande. |
| [Vercel AI SDK](https://ai-sdk.dev/docs/introduction) | Déjà présent. Les approches d’IA fictive hébergées utilisent le relais et les validations existantes. |
| [Recharts](https://github.com/recharts/recharts) | Les indicateurs utilisent déjà des graphiques React/SVG. Ajouter cette dépendance seulement pour de nouveaux besoins de reporting. |
| [Playwright](https://playwright.dev/docs/browsers) | Version 1.64.1 épinglée dans les dépendances de développement. Chromium isolé avec la même version du navigateur pour les tests sur ordinateur et mobile. |

## Décisions de mise en œuvre

- Les citations ouvrent une fiche versionnée à côté de la conversation quand l’écran le permet. Le passage n’est surligné que s’il correspond littéralement à la version visible de la fiche.
- Une annotation contient des positions dans le texte, la version de sa source, des étiquettes et une note. L’extrait est reconstruit côté serveur à la lecture. Le changement de version ne déplace pas silencieusement une ancienne sélection sur le nouveau texte.
- Le tableau utilise la première étiquette comme thème par défaut. Un déplacement change le thème principal et conserve les étiquettes. Le serveur vérifie le dossier, l’auteur ou le rôle de responsable et la version de l’annotation.
- Le texte canonique d’une fiche reste consultable par la recherche et les exports. Le serveur vérifie que le texte calculé du document enrichi est identique et accepte uniquement des nœuds et styles connus. Aucun HTML libre ne passe dans le rendu.
- L’import audio réutilise le service de dictée existant. Le fichier est décodé dans le navigateur, limité à 30 secondes, converti en WAV mono et envoyé seulement après confirmation.
- Les dossiers, sessions, publications, historiques, sauvegardes et routes de démo sont conservés. Aucune modification du schéma SQL ni aucun déploiement ne sont nécessaires pour le chantier local.

## Vérification et écarts

- Suite Node locale, **143 tests réussis** et cinq intégrations PostgreSQL volontairement ignorées en l’absence d’une base de test dédiée. Aucun test d’écriture n’a visé la base en production.
- Vérification de persistance sur une vraie base SQLite temporaire réouverte après arrêt du serveur. Droits du lecteur, droit d’édition de l’auteur ou du responsable, invalidation de l’ancrage après nouvelle version et refus des documents enrichis non conformes.
- `npm run test:knowledge-ui` validé dans Chromium à 1 440 et 390 px. Aperçu de citation, fermeture et restauration du focus, sélection d’un passage, filtrage, déplacement à la souris et au menu, restauration après rechargement, mise en forme et import audio sans envoi avant consentement. Les réponses du fournisseur sont contrôlées dans ce test local pour vérifier l’interface sans requêtes facturables. Les captures sont dans `artifacts/knowledge-workspace-qa`.
- Vérifications TypeScript, compilation web, contrôle SEO et préparation du bundle Supabase réussis. Le projet ne définit pas de commande de lint. Le contrôle des différences Git est propre pour les fichiers modifiés.
- Les lots vidéo/longue durée, indexation sémantique, analyse thématique automatique, canaux continus, canevas spatial et coédition restent ouverts. Ils sont détaillés dans la matrice. Aucun déploiement ni changement de base hébergée n’a été effectué.

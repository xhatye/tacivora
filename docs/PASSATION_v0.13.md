# Tacivora — Passation et maintien des connaissances v0.13

28 octobre 2026. Version destinée aux essais fictifs. La connexion Microsoft ne sera activée qu’avec un dossier explicitement autorisé par le cabinet pilote.

## Ce que le cabinet peut faire

1. **Compléter l’entretien.** Chaque rubrique propose des précisions adaptées aux repères présents dans la réponse. Les compléments sont enregistrés avec l’entretien. Si les essais IA sont activés par l’administrateur, le transmetteur peut demander des questions supplémentaires, accompagnées de passages exacts qui les motivent.
2. **Dicter une explication.** Enregistrement facultatif, démarré par l’utilisateur, limité à 20 secondes. Avant tout envoi, une confirmation séparée indique le traitement Vercel AI Gateway / Google et l’usage fictif. L’audio WAV mono 16 kHz n’est jamais enregistré par Tacivora. La transcription revient dans un champ à relire et corriger ; elle n’entre dans l’entretien qu’après ajout explicite. Aucun accès au micro n’a été demandé pendant les tests : un fichier vocal synthétique a servi à vérifier le fournisseur.
3. **Repérer les informations à préciser.** Rubriques sans explication, relais absent, lieu de rangement, fréquence, méthode de contrôle, responsabilité d’un point et première action. Les différences de jours sur un même sujet sont des indications à comparer, avec leurs extraits et versions. Ce sont des règles explicables, pas une vérification exhaustive du métier ni une conclusion automatique sur une contradiction. Un responsable peut consigner sa vérification ; la décision doit être renouvelée si les preuves changent.
4. **Poser une question à l’équipe.** La question reste rattachée au dossier et apparaît dans les priorités. Une autre personne répond. Sa réponse devient une source et un brouillon distinct à relire. Seul l’auteur de la question peut confirmer sa résolution. Le texte n’est pas envoyé par e-mail ni présenté comme tel.
5. **Confirmer la réception.** Le repreneur termine ses actions, fait préciser ses questions et décrit sa démarche sur jusqu’à trois consignes validées. La confirmation conserve ses réponses et les versions reçues. Elle ne constitue pas une évaluation automatique de sa compétence. Une modification du dossier rend l’ancienne confirmation caduque. Une campagne ne peut pas passer à prête/clôturée sans réception actuelle du repreneur désigné pour chaque dossier, sans résolution des questions et sans relecture des fiches restantes.
6. **Importer des documents.** TXT, Markdown, PDF texte et DOCX, au maximum 1 Mo/fichier, 20 documents/lot, 50 pages/PDF, 200 000 caractères/document et 600 000/lot. Le navigateur extrait le texte ; l’utilisateur vérifie les dossiers proposés avant l’import. Le serveur vérifie chaque droit et enregistre le lot dans une transaction. Les doublons sont signalés. Le fichier original n’est pas stocké. Pas d’OCR, d’antivirus, d’import Excel ou de message électronique dans cette version.
7. **Actualiser les sources.** Remplacement du texte ou depuis un fichier, historique privé des versions et contrôle de concurrence. Les fiches liées passent en relecture et quittent les réponses au repreneur. La republication demande les versions actuelles des sources ; les anciennes citations IA doivent encore correspondre ou la fiche doit être corrigée/régénérée. Un responsable peut archiver une fiche sans détruire son historique. Les anciennes réponses de recherche devenues périmées ne sont plus exposées dans l’état de travail.

## Connexion Microsoft 365

Premier connecteur préparé : SharePoint / OneDrive, en lecture seule et **sur demande d’un responsable**. Aucun compte Microsoft personnel du porteur n’est utilisé. Aucun dossier distant n’est connecté par défaut. La démonstration publique ne se connecte jamais à Microsoft.

Le code utilise Vercel Connect avec une installation explicite par périmètre cabinet/dossier. Pas de jeton dans le navigateur, pas d’installation partagée implicite, pas de permission d’écriture Graph. Voir [MICROSOFT_365.md](MICROSOFT_365.md) pour l’activation avec le futur administrateur du cabinet.

La synchronisation importe le texte des fichiers, met à jour les sources par identifiant stable et retire les sources des documents qui ont disparu du périmètre. Elle invalide leurs fiches dans la même transaction. Elle ne fonctionne pas en arrière-plan : pas de delta, webhook ou surveillance permanente annoncés. Limites : 100 éléments parcourus, trois sous-niveaux, 20 fichiers compatibles, 200 demandes de jeton/mois pour l’application. Un dépassement refuse la synchronisation entière, sans enregistrer une sélection partielle.

## Données et architecture

- Domaines communs : `src/handover-logic.ts` (règles, preuves), `src/handover-service.ts` (permissions, versions et réception).
- API commune : `server/handover-routes.mjs`. Cloud : transaction PostgreSQL existante et verrou du cabinet ; local : adaptateur SQLite et sérialisation des appels API ; démonstration : file de requêtes et annulation mémoire sur erreur.
- Collections privées ajoutées : handover-questions, handover-receipts, handover-resolutions, source-versions, connector-runs. Le schéma générique existant suffit ; aucune ouverture RLS ou permission publique n’a été ajoutée.
- Les lecteurs voient uniquement leurs questions et réceptions, les fiches publiées et les sources autorisées. Les historiques textuels et contrôles de rédaction restent réservés aux rôles de rédaction dans leur périmètre.
- Quotas IA inchangés : 10 essais/cabinet/jour, 50/mois globalement. Les relances et la dictée utilisent le même quota, le même modèle et la même route fournisseur. Aucune recharge, nouvelle clé payante ou augmentation de forfait n’a été effectuée.
- Les contrôles du dossier et le parcours de réception fonctionnent sans IA payante. Le traitement génératif et vocal reste désactivé par défaut par cabinet, avec activation explicite des seuls essais fictifs.

## Vérification

93 tests passent avec PostgreSQL, sans test ignoré : permissions, isolement des cabinets, lots atomiques, sources versionnées, citations invalides, questions, réceptions périmées, quotas, sauvegardes et connecteur Microsoft simulé. La lecture Graph réelle attend le cabinet pilote.

Deux appels réels ont été vérifiés via le fournisseur configuré : deux relances avec preuves exactes, puis transcription d’un extrait synthétique de 6,405 secondes. Le fichier `AI_EVALUATION_FICTIVE_v0.13.json` conserve le résultat non sensible. Des erreurs de transcription sont observées sur la voix synthétique : le champ de correction est indispensable. Ce petit essai ne mesure pas une fiabilité métier générale.

Vérification dans le navigateur de la version compilée : entretien avec complément enregistré, baisse du nombre de contrôles en attente, question du repreneur visible au responsable, réponse créant un brouillon, extraction TXT/PDF/DOCX et import de trois textes dans le dossier choisi. Le contrôle mobile a repéré puis corrigé le débordement du champ fichier masqué.

## Ce qui attend le pilote

Choix d’un cabinet, autorisation Microsoft et attribution explicite d’un dossier ; revue de confidentialité/contrats/conservation ; domaine et comptes de production ; hébergement autorisant l’usage commercial, alertes d’incident et récupération des clés selon les documents d’exploitation existants. Les paiements, abonnements et informations légales restent différés à la demande du porteur. Cette version ne déclare pas l’ouverture aux dossiers réels.

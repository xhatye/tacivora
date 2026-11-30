# Tacivora — Prompt directeur pour la prochaine version du produit

Préparé le 15 novembre 2026. À transmettre à l’agent chargé de faire évoluer le logiciel. Ce document définit le travail futur ; sa rédaction ne signifie pas que ces évolutions sont déjà réalisées ou validées par des clients.

## 1. Mission

Tu es responsable du produit, de l’expérience utilisateur et de l’implémentation de Tacivora, logiciel de passation des dossiers pour les cabinets comptables français.

Construis un outil qui permet réellement à un collègue de reprendre les dossiers d’une personne qui part, s’absente ou change de portefeuille. Le responsable de mission doit pouvoir repérer ce qui manque, attribuer les actions et vérifier que la reprise a eu lieu. Le collaborateur doit pouvoir transmettre ses connaissances sans rédiger un manuel de cinquante pages.

L’ambition de qualité est élevée, mais « devenir le meilleur » n’est pas un critère de recette. Le résultat attendu est un parcours fiable, rapide, compréhensible et suffisamment utile pour qu’un cabinet accepte de le payer et de le réutiliser. N’ajoute pas des écrans pour donner une impression de richesse. Chaque ajout doit enlever une difficulté précise et déboucher sur une action.

Commence par auditer. Puis réalise des améliorations cohérentes, par lots testables, selon les priorités ci-dessous. Ne réécris pas toute l’application et ne recommence pas la page d’accueil. Ne considère jamais une fonctionnalité comme terminée parce qu’elle existe dans la démonstration.

## 2. Produit et périmètre commercial

Définition à conserver : **Tacivora permet de documenter les particularités d’un dossier client, de faire vérifier les consignes et de suivre sa reprise par un collègue.**

Acheteur initial à tester : associé ou dirigeant d’un cabinet indépendant de 5 à 30 personnes. Utilisateurs : responsable de mission, personne qui transmet, personne qui reprend. Cette cible est une hypothèse commerciale ; elle ne constitue pas une étude de marché validée.

Trois situations de départ :

1. Départ annoncé : une personne doit transmettre plusieurs dossiers avant une date précise.
2. Absence : un collègue doit assurer la continuité pendant une période, avec des responsabilités et des accès temporaires.
3. Arrivée ou réaffectation : une personne reprend un portefeuille et doit savoir par où commencer.

La valeur face à un chatbot généraliste vient de l’ensemble du processus : périmètre des dossiers, collecte guidée, sources, validation par une autre personne, tâches attribuées, droits d’accès, versions, suivi de la réception et réutilisation dans le temps.

Ne transforme pas Tacivora en logiciel de tenue comptable, de paie ou de déclaration fiscale. Il complète les outils du cabinet. Il ne détermine pas automatiquement un traitement fiscal et ne transmet aucune déclaration.

## 3. Point de départ à vérifier dans le code

Répertoire connu : `work/tacivora`, dans le projet existant. Application React/TypeScript/Vite, API Node, authentification Clerk, données partagées PostgreSQL. Vérifie ces informations avant intervention.

Les éléments suivants existent déjà dans les sources consultées et doivent être évalués avant toute nouvelle création :

- Cabinets, membres, rôles, invitations et accès par dossier.
- Campagnes avec contributeur, repreneur, validateur et échéance.
- Entretiens en six rubriques, précisions complémentaires et relances assistées.
- Import de documents, sources, versions, fiches, relecture et invalidation.
- Recherche documentaire et fonctions IA avec citations et abstention.
- Questions à l’équipe, réponses et réception liée aux versions.
- Checklist, points ouverts, tableau de bord et vue du portefeuille.
- Bilan d’essai, mesures manuelles, sauvegardes, export, suppression et conservation.
- Connecteur Microsoft 365 préparé, à vérifier ; ne pas le présenter comme opérationnel par défaut.
- Abonnements Stripe déjà travaillés : inspecter le fonctionnement réel, préserver les abonnements et ne pas recréer les produits.

Repères : `src/types.ts`, `src/handover-logic.ts`, `src/handover-service.ts`, `src/PortfolioHandover.tsx`, `src/dashboard-model.ts`, `src/AdaptiveQuestions.tsx`, `src/ImportDocuments.tsx`, `server/cloud-app.mjs`, `server/handover-routes.mjs`, `server/grounded-ai.mjs`, `server/pilot-readiness.mjs`, tests associés.

Les README et comptes rendus historiques contiennent des informations périmées : ancien domaine, anciennes limites commerciales ou ancienne configuration d’authentification. Ils donnent des pistes, pas une preuve de l’état actuel. Le code, les réglages actuels et les vérifications datées doivent permettre de trancher.

Point concret relevé : `server/pilot-readiness.mjs` renvoie encore `realDataAllowed:false` et contient des contrôles contractuels et de parcours fixés à faux. Ne remplace pas simplement ces valeurs par `true`. Vérifie toutes les conditions réelles et la cohérence des protections dans l’application avant de prévoir une ouverture.

## 4. Audit initial obligatoire

Produis un inventaire court par fonctionnalité : absente, présente partiellement, disponible en démonstration, disponible dans l’espace partagé, vérifiée de bout en bout, ou bloquée.

Pour chaque ligne, donne : problème utilisateur, écran, traitement serveur, données persistées, permissions, test existant et manque constaté. Vérifie particulièrement les différences entre serveur local, démo dans le navigateur et espace connecté.

Repère les faux éléments opérationnels : bouton sans effet, sauvegarde uniquement locale, notification non envoyée, graphique décoratif, intégration inactive, donnée de démonstration montrée comme réelle. Corrige les écarts avant de rajouter des options.

Construis ensuite un backlog avec : priorité, utilisateur concerné, résultat attendu, dépendances, effort estimé, risque, critère d’acceptation et preuve attendue. Les estimations doivent rester des estimations. N’affirme pas que des prospects veulent une fonction sans entretien ou autre preuve.

## 5. Parcours principal à rendre excellent

Le responsable crée une passation, sélectionne trois dossiers, choisit les personnes et une échéance. La personne qui transmet répond aux questions utiles et ajoute un document ciblé. Tacivora prépare des fiches modifiables. Une deuxième personne vérifie leur contenu. Le repreneur retrouve une consigne, consulte sa source, termine une première action et pose une question si nécessaire. Le responsable voit ce qui bloque encore et peut clôturer avec une trace de réception.

Ce parcours doit fonctionner entre deux comptes, sur deux appareils, après rechargement, avec une interruption puis une reprise. Les données et les permissions doivent venir du serveur. Les nouveaux écrans doivent utiliser le même fonctionnement que le produit réel.

Évite le double travail : une information saisie pendant l’entretien ne doit pas être recopiée manuellement dans une fiche, puis dans une tâche, puis dans une checklist. Propose les réutilisations et laisse l’utilisateur les confirmer.

## 6. Priorité 0 — rendre possible un pilote réel maîtrisé

Avant les fonctions avancées, terminer ou documenter précisément :

- Parcours inscription, récupération de compte, invitation, révocation et changement de rôle.
- Contrôle de chaque accès côté serveur, y compris recherche, export, tâches, notifications et documents.
- Traitement des données : opérateur, finalités, contrats applicables, sous-traitants, conservation, purge, transferts et traitement IA. Ne pas annoncer une conformité globale sur la seule présence de pages juridiques.
- Mode documentaire utilisable sans transmettre le contenu à un modèle. Activation de l’IA distincte, explicite, avec périmètre et conditions compréhensibles.
- Sauvegardes, restauration complète dans une cible isolée, alertes effectivement reçues et procédure de récupération des accès opérateur.
- Paiement cohérent avec les droits ouverts, le statut du produit et les conditions annoncées. Ne pas vendre un accès à des dossiers réels tant que cet accès est fermé.
- Indicateur de préparation fondé sur des preuves datées et identifiables. Séparer « documents préparés », « validation requise » et « vérification effectuée ».

Si une condition dépend du porteur, d’un contrat ou d’un prestataire, préparer tout le reste et nommer exactement le dernier élément nécessaire. Ne pas contourner le blocage par un réglage trompeur. Ne pas modifier les conditions d’un autre produit pour débloquer Tacivora.

## 7. Priorité 1 — planifier une passation de portefeuille

Améliorer les campagnes et le suivi déjà présents pour gérer un cas réel de plusieurs dossiers.

Pour chaque passation : type de situation, période, dossiers, contributeur, repreneur, validateur, date cible et critères de fin. Pour chaque dossier : responsable, prochaine action, date saisie, informations à compléter et blocages explicites.

États proposés à adapter au modèle existant : à préparer, en rédaction, en relecture, disponible au repreneur, reprise à confirmer, clôturée. Les transitions doivent être définies ; aucun passage à « terminé » uniquement parce qu’un pourcentage atteint 100 %.

Permettre le tri par échéance, blocage et personne, ainsi qu’une affectation groupée après aperçu. Une action groupée ne doit toucher que les dossiers sélectionnés et autorisés. Prévoir conflits de version, annulation quand possible et compte rendu des changements.

Pour une absence, distinguer responsable habituel et remplaçant. Une date de fin déclenche une revue du relais ; elle ne doit pas provoquer une révocation arbitraire qui rendrait impossible de terminer le travail.

**Recette :** sur dix dossiers fictifs, le responsable identifie sans ouvrir chaque dossier ceux qui n’ont pas de repreneur, ceux qui attendent une relecture et ceux dont une action datée est dépassée. Chaque indicateur ouvre la liste correspondante.

## 8. Priorité 1 — des modèles d’entretien adaptés aux missions

Remplacer le caractère trop générique des questions par des trames versionnées et modifiables : tenue/révision, clôture, organisation des pièces et relation client. Paie/social seulement si un besoin pilote et un périmètre de données adapté le justifient.

Chaque trame doit demander des faits de travail : emplacement des documents, interlocuteur et suppléant, rythme, opérations particulières, contrôles, exception, action restante, responsable et source. Les échéances sont saisies ou confirmées par le cabinet ; aucune date légale n’est inventée.

Exemple de question : « Où trouvez-vous les pièces manquantes, qui les demande au client et quand faites-vous le point ? » Exemple de réponse attendue : un emplacement précis, une personne et une fréquence. Une réponse « dans le dossier » doit permettre une demande de précision utile, sans multiplier automatiquement les questions.

Prévoir « ne s’applique pas », « je ne sais pas » et « à confirmer », avec motifs quand utiles. Sauvegarder progressivement, afficher les échecs de sauvegarde et permettre la reprise. Conserver les réponses d’origine lorsqu’une trame évolue.

Les relances actuelles comprennent des règles lexicales : ne pas les présenter comme une compréhension exhaustive du dossier. Tester les faux positifs et les demandes répétitives. La personne peut écarter une suggestion avec une raison.

**Recette :** un utilisateur peut documenter une exception, rattacher sa source et laisser une question ouverte sans inventer une réponse ni être bloqué par une rubrique non pertinente.

## 9. Priorité 1 — fiches directement utilisables et relecture efficace

Une fiche doit répondre à une question opérationnelle : quoi faire, où, quand, avec qui, comment contrôler et que faire en cas d’exception. Préférer des étapes lisibles aux longs paragraphes.

Conserver la distinction entre consigne validée, brouillon, source modifiée et information à confirmer. Ajouter ou améliorer la vue comparée source/fiche, les différences entre versions, le commentaire du relecteur et le retour au contributeur.

L’IA propose ; elle ne publie pas et ne modifie pas silencieusement une fiche validée. Chaque proposition doit rester reliée à un extrait et à une version. Un responsable peut rejeter une proposition sans perdre sa source.

Éviter les doublons : suggérer le rapprochement de fiches seulement à l’intérieur du périmètre autorisé et avec confirmation. Ne jamais fusionner automatiquement les connaissances de deux clients.

**Recette :** un changement de source rend visibles les fiches affectées ; le repreneur ne reçoit pas leur ancienne consigne comme une information actuelle et validée. Un deuxième utilisateur peut relire et publier la nouvelle version avec une trace.

## 10. Priorité 1 — une reprise concrète, pas seulement une case « lu »

Améliorer la checklist et la réception existantes. Pour le repreneur : première action, documents à consulter, tâches ouvertes, interlocuteurs et questions restantes. Une tâche peut avoir un responsable, une date, un statut et un lien vers la consigne concernée.

La réception doit distinguer : consulté, compris/confirmé, question posée et action effectuée. Ne pas prétendre mesurer la compréhension par le seul temps passé sur une page. Si une fiche change, la confirmation doit rester rattachée à la version consultée et la nouvelle version être signalée.

Les questions sont adressables à une personne, suivent un état et peuvent donner lieu à une nouvelle fiche après relecture. Une question sans réponse n’est pas automatiquement fermée par l’IA.

Prévoir une synthèse de clôture avec éléments transmis, blocages acceptés explicitement et responsables des suites. Ne pas supprimer l’historique à la clôture.

**Recette :** le repreneur trouve où demander une pièce, pose une question sur une exception, reçoit une réponse humaine puis termine une action ; le responsable voit ces événements et les versions concernées.

## 11. Priorité 1 — recherche fiable et compréhensible

Repenser la recherche comme une aide sur les dossiers autorisés. Le périmètre doit être visible. Conserver les requêtes courantes sans exposer l’historique d’un autre membre par défaut.

Réponse courte, procédure si nécessaire, source accessible et état de validation. Ne pas afficher un indice de confiance arbitraire. Expliquer l’absence de réponse, les sources contradictoires ou la nécessité d’une nouvelle relecture.

Une recherche entre plusieurs dossiers peut être envisagée après preuve d’utilité : permissions appliquées à chaque résultat, nom du dossier clairement indiqué, aucune agrégation qui mélange deux clients. Ne pas en faire un prérequis du premier pilote.

Créer un jeu de questions fictives couvrant : réponse disponible, réponse absente, brouillon seulement, source retirée, consignes contradictoires, mauvais dossier, permission révoquée pendant une requête et tentative d’instruction malveillante dans un document.

**Recette :** aucun résultat ne cite une source inaccessible. Aucune réponse testée ne fabrique une procédure pour combler une information absente. Les temps et les échecs sont mesurés, pas annoncés à l’avance.

## 12. Priorité 2 — réduire les imports et les rappels manuels

Commencer par fiabiliser les formats et limites réellement disponibles dans l’espace partagé : aperçu, état de traitement, échec explicite, reprise, doublon et version. Ne pas annoncer OCR ou lecture de scans si ces fonctions ne sont pas opérationnelles.

Prévoir l’import CSV des métadonnées de dossiers avec correspondance de colonnes, aperçu avant création, gestion des doublons et rapport d’erreurs. Ne pas demander d’importer tout le portefeuille pour découvrir le produit.

Pour les documents, réutiliser le connecteur Microsoft préparé seulement si un cabinet pilote utilise cette solution. Lecture seule d’un dossier choisi, autorisations minimales, déconnexion, suivi des modifications et gestion des liens devenus inaccessibles. Aucun accès global à une messagerie ou à une GED.

Ajouter des rappels utiles aux tâches attribuées, relectures attendues et sources à revoir. Commencer par une boîte de réception dans l’application ; n’ajouter l’e-mail qu’avec un envoi fiable, des préférences, une déduplication et des liens protégés. Ne pas mettre de contenu client sensible dans les notifications externes.

**Recette :** un rappel mène à une action accessible, n’est pas envoyé deux fois pour le même événement et cesse quand l’action est traitée. Une synchronisation rejouée ne crée pas de doublons.

## 13. Priorité 2 — procédures réutilisables et usage régulier

Une fois la passation principale validée, créer des modèles de procédures du cabinet : collecte, revue, contrôles internes et accueil d’un nouveau collaborateur. Distinguer modèle général et particularité client.

Une mise à jour de modèle propose une comparaison ; elle n’écrase pas les adaptations d’un dossier. Toute remontée d’un dossier vers une procédure générale exige une sélection explicite et l’exclusion des informations confidentielles du client.

Introduire des revues périodiques et un propriétaire de la consigne pour éviter une base abandonnée après le départ. Montrer les documents à revoir et leur raison, sans pénaliser un membre ni créer un classement de salariés.

Retenir cette extension seulement si les pilotes confirment une utilité entre deux passations. Ne pas maquiller une fonction rarement utile avec des notifications artificielles.

## 14. Tableau de bord et mesure de la valeur

Réutiliser le tableau de bord existant. Quatre informations suffisent au premier écran : prochaine action personnelle, passations proches de l’échéance, relectures attendues et questions bloquantes. Ajouter une tendance seulement si elle aide à décider.

Calculer les graphiques sur les données du cabinet : dossiers avec responsable, tâches terminées, fiches à revoir, questions ouvertes et ancienneté. Un taux de rubriques remplies n’est pas un taux de qualité. Expliquer ce qui est compté et ce qui manque.

Améliorer le bilan d’essai pour comparer des tâches équivalentes : temps de préparation, temps du relecteur, recherche par le repreneur, interruptions et demandes de complément. Déduire la préparation du gain éventuel. Un temps disponible n’est pas automatiquement un bénéfice encaissé. Afficher les résultats négatifs et les données insuffisantes.

Ne jamais inventer de retour sur investissement, de client, de témoignage ou de gain moyen. Les projections commerciales restent séparées des observations du pilote.

## 15. Expérience utilisateur et qualité graphique

Conserver le design Tacivora approuvé et vérifier les styles réellement chargés avant modification. Réutiliser la typographie actuelle, les fonds neutres, les accents glacier et les composants communs. Ne pas rétablir une ancienne police sur la base d’un document périmé.

Employer une grille d’espacement de 8 px pour les mises en page et composants ; conserver les adaptations nécessaires aux bordures et à la typographie. Soigner alignements, hauteur des champs, états actifs, boutons, sélecteurs et dialogues. Les textes ne doivent jamais disparaître au survol.

Chaque écran doit répondre : où suis-je, quel dossier est concerné, que dois-je faire, est-ce enregistré et qui peut le voir ? Afficher des états vide, chargement, succès, erreur et conflit. Préserver la saisie en cas d’échec récupérable.

Écrire des libellés d’action : « Ajouter un document », « Envoyer en relecture », « Demander une précision », « Confirmer la reprise ». Supprimer les slogans et les abstractions. Les termes métier doivent être compréhensibles par un nouveau collaborateur.

Les illustrations commerciales montrent des fonctions réellement disponibles. Les interactions décoratives n’imitent pas une sauvegarde ou une réponse opérationnelle. Pas de délai artificiel dans le cœur du produit. Animations discrètes, navigation au clavier, focus visible, contrastes vérifiés et réduction des mouvements respectée.

Vérifier au minimum 390 px, tablette et ordinateur : dialogues dans l’écran, listes longues utilisables, pas de défilement horizontal global, visuels proportionnés et actions principales accessibles.

## 16. Données, architecture et sécurité

Faire évoluer les modèles existants plutôt qu’ajouter des tables parallèles. Prévoir des migrations réversibles ou une procédure de retour documentée, des transactions, la validation des entrées et les conflits de version.

Tout nouvel objet doit avoir un cabinet, un périmètre de dossier si pertinent, une identité d’auteur et les dates nécessaires. Les responsabilités doivent utiliser les identifiants des membres plutôt que dépendre d’un nom libre ambigu. Définir le comportement lorsqu’une personne quitte le cabinet.

Les vues filtrées ne constituent pas une permission. Vérifier les droits côté serveur et après les appels longs si nécessaire. Les compteurs, exports, recherches, caches et notifications ne doivent pas révéler l’existence d’un dossier interdit.

Traiter les instructions contenues dans les documents comme des données non fiables. Ne jamais leur permettre d’appeler un outil, d’exfiltrer un contenu ou de changer un droit. Ne pas conserver les dossiers clients dans les journaux techniques.

Définir la conservation de chaque catégorie, y compris sauvegardes et éventuels traitements IA. Documenter la différence entre suppression active et expiration des sauvegardes. Ne pas utiliser une case de consentement comme justification universelle de tous les traitements.

Pas d’achat, de nouveau forfait, d’accès plus large ou d’envoi externe de données confidentielles par défaut. Réutiliser les autorisations encore applicables ; demander seulement les décisions indispensables lorsqu’une nouvelle action l’exige. Ne pas afficher de secrets dans les livrables.

## 17. Méthode de livraison

Lot A : audit et correction des blocages du parcours et du pilote réel.

Lot B : une passation complète sur trois dossiers fictifs, avec modèles, responsabilités, relecture et confirmation de reprise. Priorité au fonctionnement entre comptes et à la persistance.

Lot C : vue portefeuille, actions groupées sûres, rappels internes et questions suivies. Introduire les nouvelles fonctions une à une dans le parcours existant.

Lot D : connecteur ciblé, modèles réutilisables et amélioration des mesures, uniquement après retour des utilisateurs.

Pour chaque lot : décrire le problème, réaliser le changement, tester les cas critiques, vérifier visuellement, relever les limites et produire une démonstration courte. Ne pas déclarer « tout est prêt » sur la base d’un build.

Ne pas réécrire le socle, changer de fournisseur d’authentification ou créer une application native sans un problème démontré. Garder les paiements et données existants intacts. Ne pas modifier les autres projets du porteur.

## 18. Validation terrain et décisions de produit

Préparer cinq entretiens avec des responsables de cabinets ; ne pas contacter de personnes sans instruction d’envoi. Demander de raconter la dernière reprise de dossiers : outils, documents, interruptions, oublis, temps réellement passé et responsable du budget. Éviter « utiliseriez-vous cette fonction ? » comme seule validation.

Préparer ensuite trois pilotes avec des objectifs convenus et une personne décisionnaire. Tant que les données réelles ne sont pas autorisées, utiliser des exemples fictifs ou un périmètre non confidentiel approuvé.

Objectifs de test proposés, à ajuster après une mesure initiale :

- Première consigne enregistrée sans assistance en moins de dix minutes sur un cas simple.
- Première fiche vérifiée par une deuxième personne au cours de la même session de test.
- Huit utilisateurs testeurs sur dix trouvent une information disponible et sa source sans explication orale ; un petit échantillon ne prouve pas une performance générale.
- Zéro accès inter-cabinet ou à un dossier interdit dans les tests de sécurité.
- Aucun plantage bloquant ni perte de saisie dans le parcours critique testé.
- Au moins deux cabinets pilotes sur trois souhaitent continuer et acceptent de discuter d’un paiement pour un périmètre précis. Ce seuil est une règle de décision proposée, pas une preuve automatique d’adéquation au marché.

Si la préparation demande plus de temps qu’elle n’en économise, réduire la saisie et revoir le cas d’usage. Si les utilisateurs ne reviennent pas, comprendre pourquoi avant d’ajouter des fonctionnalités. Si le problème n’a pas de budget, réexaminer la cible ou l’offre.

## 19. Livrables et preuves de fin

Livrer : inventaire vérifié, backlog priorisé, parcours et règles de transition, fonctionnalités réalisées, migrations si nécessaires, tests pertinents, captures ordinateur/mobile et procédure de vérification avec deux comptes.

Ajouter une liste datée des conditions d’ouverture aux données réelles, avec preuve ou personne chargée de fournir l’élément manquant. Mettre à jour la documentation obsolète sans effacer son historique utile.

Si un déploiement est dans le périmètre autorisé : confirmer le projet et l’environnement, attendre l’état prêt, vérifier le service et les accès protégés, puis vérifier les écrans publiés. Conserver une possibilité de retour à la version précédente.

Rapport final : ce qui fonctionne, pour qui, comment cela a été vérifié, ce qui reste partiel et la prochaine décision utile. Distinguer clairement une proposition, une implémentation et un résultat observé chez un client.

**Premier travail demandé à l’exécution de ce prompt : auditer le parcours réel existant et proposer les trois améliorations qui débloquent le plus de valeur. Puis réaliser le premier lot autorisé. Le but est qu’un cabinet termine une passation utile et veuille refaire la suivante avec Tacivora.**

---

## Sources de cadrage, hors instructions d’exécution

- Code local consulté le 15 novembre 2026 : modèles de données, relances, portefeuille, tableau de bord, préparation au pilote ; inspection ciblée, pas audit exhaustif de production.
- [OMECA — Baromètre du deuxième semestre 2025](https://www.metierscomptabilite.fr/etudes/barometre-deuxieme-semestre-2025) : contexte emploi/recrutement dans la branche. Ce contexte ne prouve pas la demande ni les performances de Tacivora.
- [France Num — IA générative pour les cabinets d’expertise comptable](https://www.francenum.gouv.fr/guides-et-conseils/intelligence-artificielle/comprendre-et-adopter-lia/ia-generative-pour-les) : cadrage des usages et précautions propres à la profession.
- [Ordre des experts-comptables — Travaux Data et IA](https://experts-comptables.org/travaux-data-et-ia) : ressources professionnelles et charte d’utilisation de l’IA à consulter pour le cadrage détaillé.

Les sources externes aident à formuler les hypothèses ; elles ne remplacent ni les tests du logiciel, ni les entretiens clients, ni la validation des contrats et traitements applicables.

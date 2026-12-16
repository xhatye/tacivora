# Accueil centré sur l’agent — 5 décembre 2026

## Comportement livré

Le chat existant devient l’accueil par défaut. L’ancien accueil opérationnel reste disponible sous « Activité » ; son second champ de conversation a été retiré. La navigation principale contient Accueil, Dossiers, Passations, Consignes et Activité. TVA, matrice, import et relecture restent dans « Outils ». Les préférences d’accueil v2 conservent les choix explicites ; l’ancien « Accueil » migre vers l’agent.

L’accueil présente une salutation, un champ de commande, trois suggestions et trois dossiers récents. L’historique s’ouvre à la demande. Les réponses et leurs sources restent consultables ; un aperçu de fiche s’ouvre à côté sur ordinateur. Le chat latéral reste disponible sur les autres vues. Le micro réutilise l’enregistrement/transcription existant, avec ses permissions et consentements. Il n’y a pas de panneau permanent de dictée.

Les outils secondaires sont regroupés sous +. Le contrôle de contexte affiche le périmètre et les documents explicitement choisis (maximum réel de quatre). Il ne prétend pas mesurer les tokens du modèle. Le menu IA affiche le modèle configuré ; les administrateurs peuvent ouvrir les réglages existants du cabinet pour le modifier. Les limites d’usage proviennent des compteurs existants et restent distinctes du contexte. Aucun modèle ou crédit fictif n’est proposé.

Les thèmes utilisent des fonds unis #fafaf9 / #ffffff en clair et #191919 / #222222 en sombre. Les textures, glyphes et grain sont supprimés dans le logiciel, y compris les propositions de l’agent. Les couleurs de statut sont conservées. Mona Sans, marges régulières et champ à 16 px sur mobile.

## Inscription et démarrage

L’en-tête public partagé propose Connexion, Essayer gratuitement (vers /inscription) et Contact sur grand écran. La démo existante reste accessible depuis le contenu de la landing. Les changements publics se limitent à cette navigation ; la séquence Headroom, le footer, le logo RGPD, les textes juridiques et les prix sont conservés.

Après l’inscription et la création du cabinet viennent les cartes Essai gratuit, Essentiel (149 € HT/mois) et Équipe (299 € HT/mois). Les offres payantes ouvrent la finalisation existante ; aucun abonnement, paiement ou fournisseur n’est activé par ce travail. L’essai affiche une bienvenue puis permet de préparer le premier dossier ou d’explorer l’espace. Le guide de cinq étapes reste disponible et reprenable. Aucun téléphone ni nouvelle collecte de profil n’a été ajouté.

## Capacités et limites

Cette livraison réorganise l’interface autour des capacités existantes : recherche, réponses sourcées, propositions de consignes, préparation de tâches de reprise, validation et enregistrement. Elle ne constitue pas un nouveau moteur d’ontologie général ni une capacité à exécuter toute commande. Aucun changement de serveur, de droits d’accès, de fournisseur IA ou de traitement des données. Les actions importantes restent à valider.

## Construction et vérification

Le code source public contient toujours des refontes anciennes non publiées : ne pas lancer une publication globale de Vite. La base est artifacts/guided-onboarding-release/site (8ec488ae). scripts/prepare-agent-home-release.mjs compile App et CabinetOnboarding avec découpage des modules, réutilise le runtime React et les fonctions API authentifiées existants, puis remplace précisément les entrées App et onboarding. Les exports de transfert de fichier et d’état conservent la session existante. Les ressources déjà publiées doivent être conservées via published-versions.json.

scripts/prepare-agent-entry-navigation.mjs modifie les deux variantes du même en-tête public, leurs dépendances et le HTML initial, avec de nouvelles URL de cache. Le HTML initial et le rendu interactif utilisent donc la même entrée d’inscription.

tests/agent-home.browser.mjs vérifie les huit combinaisons 1440/768/390/320 px et clair/sombre, la migration d’accueil, les marges du champ, l’absence de texture/débordement, le titre hors du champ, le micro, les menus, l’historique, la navigation et le chat latéral. Une demande de reprise reçoit une réponse IA simulée et sourcée ; l’application réelle de démonstration n’enregistre aucune tâche avant validation, puis enregistre exactement une tâche. Aucun vrai compte ou dossier client n’est utilisé.

TACIVORA_AGENT_RELEASE=1 node tests/guided-onboarding.browser.mjs vérifie le parent Workspace compilé et le guide réel, les cartes, la bienvenue, la transition 2→3, l’audio, le refus du micro, la proposition IA, l’enregistrement avec reprise après erreur, l’invitation simulée et le test de source.

tests/agent-auth.browser.mjs contrôle les vrais formulaires Clerk sans soumission sur l’origine de production, d’abord avec les ressources candidates, puis en ligne. Les rapports et captures sont dans artifacts/agent-home-release.

## Publication vérifiée

Production : https://4afeca85.tacivora.pages.dev et https://www.tacivora.com ; clé logiciel bfdf646fc7, navigation 602345f400. Huit ressources/entrées correspondent aux SHA256 du candidat. Quatre combinaisons ordinateur/mobile et clair/sombre passent en ligne, ainsi que les formulaires Clerk connexion/inscription1440/390 et les en-têtes Accueil/Tarifs/Sécurité. TypeScript et scan668 fichiers contre19 valeurs secrètes connues passent. 63 nouvelles ressources sont conservées dans published-versions.json pour les prochaines préparations.

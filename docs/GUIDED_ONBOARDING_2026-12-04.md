# Démarrage guidé, dictée et IA — 4 décembre 2026

Demande : mettre en œuvre les cinq jalons recommandés, permettre la dictée pour les explications longues et proposer une réorganisation IA contextualisée, avec une interface minimaliste et explicite.

Parcours : cabinet ; dossier et situation de passation ; consigne et origine ; rôles/invitation facultative ; test personnel de recherche avec ouverture de l’origine enregistrée. Une action principale par écran. Couleurs gris clair/blanc et bleu uni. Les écrans déjà renseignés réutilisent les données du cabinet. La consigne reste un brouillon ; une invitation ne signifie ni acceptation ni validation de la passation.

Le texte peut être saisi, collé, dicté ou issu d’un exemple modifiable. La dictée réutilise VoiceInput : un clic sur Dicter démarre la demande de micro, arrêt/réécoute, consentement avant transcription et relecture avant ajout au champ. Saisie au clavier si le micro est refusé. Navigation, IA et enregistrement bloqués pendant une capture non terminée pour éviter la perte d’un extrait. Nouvelles options VoiceInput facultatives ; les consommateurs existants gardent leur fonctionnement.

IA : activation personnelle existante des essais, puis source de travail Markdown contenant seulement le contexte du cabinet/dossier d’essai, situation, échéance, origine et texte saisi. Le bouton explique cette conservation. Appel existant /chat/context avec une seule source versionnée modifiable. La proposition before/after est contrôlée : source/version concordantes, passage exact et unique du texte courant, taille limitée. Aucun remplacement avant Utiliser cette proposition ; rejet ou panne conserve le texte. Les vérifications serveur d’accès, consentement, modèle et quotas restent inchangées.

Reprise : métadonnées de jalon/identifiants, isolées par cabinet/utilisateur, en stockage local. Les brouillons textuels sont conservés comme sources du cabinet lors de Continuer plus tard ou de la préparation IA, jamais comme audio dans le stockage local. Le texte restauré ne remplace pas une nouvelle saisie en cours. Un rappel permet de reprendre depuis le logiciel et peut être masqué. Après un choix explicite de pause/fin, l’ancienne visite générale reste accessible manuellement sans nouvelle ouverture automatique sur cet appareil.

Le test final est une recherche locale dans la consigne nouvellement enregistrée et une ouverture réelle de sa source par l’API ; pas une preuve de reprise par un collègue. Il faut ouvrir la source avant de terminer le démarrage.

Services existants vérifiés dans la fonction déployée tacivora-api v54 : création du cabinet/première passation, sources, instructions, chat contextuel et transcription. Aucun changement de backend, schéma, droits, abonnement ou fournisseur. Aucune invitation réelle envoyée pendant les tests. Les invitations produit ne partent qu’après le clic Envoyer l’invitation par l’utilisateur.

Construction isolée : scripts/prepare-guided-onboarding-release.mjs, depuis cabinet-entry-release/site ; le logiciel complet reste hors recompilation car une source de landing antérieure est incomplète. Les seuls composants remplacés sont le guide et son rappel ; authentification et navigation précédemment acceptées restent. Modules versionnés et anciennes URL publiées conservées pour les onglets ouverts.

Vérifications : TypeScript ; six tests serveur locaux de contexte/capture ; parcours navigateur du composant réellement livré à1440/390px avec React de production. Micro simulé, consentement puis transcription de test éditable, refus de micro/clavier, panne IA/rejet/application, reprise du brouillon, réessai idempotent, invitation simulée sur clic, recherche sans résultat, ouverture de source, fin et disparition du rappel. Aucun compte réel créé et aucun appel réel au modèle pour ces tests. Authentification réelle vérifiée sans soumettre les formulaires en servant la version locale sur son origine autorisée. Scan des ressources publiées contre19 valeurs secrètes locales. Rapports dans artifacts/guided-onboarding-release/qa.

Publication finale : https://38e87f97.tacivora.pages.dev, main, clé f8f00cdab1. Ressources contrôlées sur www.tacivora.com ; écrans de connexion/inscription, menu, footer44px et présence de la séquence de landing vérifiés à1440/390px. Rapport qa/production.json.


## Correction du 4 décembre après essai utilisateur

La première vérification avait exercé le guide seul et manqué une sortie déclenchée par son parent : après création du dossier, le serveur indique onboardingStep4, interprété à tort comme une raison d’ouvrir App. Le parent conserve maintenant le guide actif pendant ses mises à jour ; seule une sortie explicite le quitte. Test de régression avec le contrôleur parent compilé, entrée normale et état serveur2→4, pour cabinet nouveau et existant.

Le panneau permanent de dictée est retiré. DictationField commun au logiciel est réutilisé : mic seul dans le champ, commandes audio au clic, activation de traitement uniquement sur demande si nécessaire. La préférence utilisateur a été enregistrée en mémoire à sa demande.

Final compact microphone correction published on main: https://8ec488ae.tacivora.pages.dev (key075625c81d). Browser suite passes1440/390; client scan605 files/19 known secret variables clean. Production SHA256 matches for guide JS/CSS, account and workspace runtime; /espace uses current references. Compact first-use activation details use a vertical grid on mobile.

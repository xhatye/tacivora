# Entrée dans Tacivora — 4 décembre 2026

La demande porte sur l’inscription, la connexion, la configuration du cabinet, le menu public et la taille du repère RGPD. Le visuel de façade approuvé reste en place.

Référence de parcours consultée : [Notion — créer ou rejoindre un espace](https://www.notion.com/help/create-delete-and-switch-workspaces). Application à Tacivora : distinguer la création d’un cabinet de l’accès par invitation, demander seulement les informations nécessaires et conduire vers une première action concrète.

L’authentification Clerk conserve ses vérifications, mots de passe, récupération et destinations. Le contexte “Pour les cabinets comptables” et une explication pour les personnes invitées sont ajoutés. Boutons bleu uni et fonds gris clair.

La configuration reste en deux étapes : nom du cabinet et nom dans l’équipe ; puis situation de passation, dossier d’essai et date cible. Le catalogue NAF et les exemples boulangerie/restaurant sont retirés de ce parcours. Ils décrivaient les clients du cabinet, et non le métier de l’utilisateur. Le catalogue existant des dossiers clients reste disponible ailleurs. La situation choisie est enregistrée dans le nom de la passation via le champ name déjà pris en charge par l’API ; aucune nouvelle donnée de profil non enregistrée. Les accès restent privés (shareWithTeam:false). Création du dossier reportable, prochaine étape d’invitation expliquée sans envoyer d’invitations.

Menu : fond gris clair, Mona Sans, CTA bleu, espacement régulier, comportement modal/Escape conservé. Footer : zone du repère RGPD44px, couronne32px, étoiles7px, label9px ; le repère Sécurité garde112px.

Version construite depuis artifacts/ending-cta-release/site (4e34c9c3), avec compilation isolée des deux composants et réutilisation du React et de l’API acceptés. Aucun remplacement du logiciel entier, backend ou dossier réel. Les modules et leurs importeurs reçoivent des URL nouvelles ; anciennes URL conservées. Rapport preservation.json :501 fichiers identiques,29 modifiés,15 ajoutés.

Contrôles : TypeScript, scan545 fichiers/19 valeurs secrètes locales sans correspondance, création cabinet/passation sur données locales, scénario d’erreur conservant les saisies, report du dossier, nom de passation enregistré, rendu du composant livré avec son runtime réel et sa CSS, menu/Escape, footer44px,1440/390px. La séquence animée est revérifiée sur mobile. Aucun compte réel créé et aucun formulaire de connexion soumis pendant ces tests.

Autre référence primaire : [Slack — créer un espace](https://slack.com/help/articles/206845317-Create-a-Slack-workspace), pour séparer validation du compte, création de l’espace et invitation des collègues.

Aperçu dee1dedc : le prestataire de connexion ne monte pas son formulaire sur ce domaine de prévisualisation. Comparaison avec le site existant sans erreur JavaScript. Les nouveaux fichiers ont donc été contrôlés dans le navigateur sur l’origine de production autorisée, sans les publier : quatre formulaires1440/390px affichés, boutons bleus, contexte comptable et explication des invitations présents, aucun débordement/erreur. Rapport qa/domain-auth.json.

Publication finale : https://060deb31.tacivora.pages.dev (main). Contrôles sur https://www.tacivora.com validés1440/390px : formulaires réels, thème, menu, footer44px et présence de la séquence animée. Rapport qa/production.json.

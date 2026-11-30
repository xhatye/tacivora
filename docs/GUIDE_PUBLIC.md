# Assistant de présentation Tacivora

4 novembre 2026. Choix explicite du porteur : guide gratuit, sans service externe. Présentation inspirée du panneau fourni en référence, avec les couleurs, le logo et les textes propres à Tacivora.

## Comportement

Un bouton « Une question ? » ouvre le guide en bas à droite des pages de présentation. Le panneau sombre propose quatre sujets initiaux, une saisie libre, des liens vers les pages utiles et des suggestions de suite. Il peut être réduit sans perdre la discussion en cours ou remis à zéro. Il ne s’ouvre pas automatiquement.

Le catalogue couvre le produit, le parcours de passation, les tarifs, le démarrage, les invitations, la validation, la sécurité, l’IA du produit, les documents, les différences avec un chatbot généraliste, le contact, le guide lui-même et les conditions des dossiers réels. La recherche utilise des règles locales ; les réponses sont préparées, pas générées par un modèle. Une question hors périmètre reçoit une réponse explicite et le contact, sans invention.

## Données et périmètre

- Aucun appel d’API, modèle, service de chat, traceur, cookie ou stockage persistant ajouté par le guide.
- Messages conservés uniquement dans l’état React de la page, douze échanges maximum ; fermeture simple conservant cet état, remise à zéro ou rechargement l’effaçant.
- Saisie limitée à 600 caractères, texte rendu par React sans HTML interprété.
- Le lien de contact ouvre la messagerie sur contact@tacivora.com, sans incorporer la conversation ni envoyer de message automatiquement.
- Aucun accès au cabinet, aux comptes ou aux dossiers. Le widget est monté par PublicApp, pas dans l’application authentifiée ou la démonstration de travail.
- La notice publique comporte une rubrique « Guide automatique du site ». Son lien direct est vérifié après chargement du composant.

Les tarifs 149/299 € HT et le statut des données fictives restent ceux des pages publiques. La fonction n’active ni paiements ni usage réel de l’IA du produit.

## Interface et accessibilité

Bouton d’ouverture nommé, état développé annoncé, fenêtre de dialogue non modale, journal de conversation annoncé poliment, champ étiqueté, boutons nommés, focus vers la saisie et retour au bouton après fermeture au clavier. Entrée envoie, Maj+Entrée conserve une nouvelle ligne ; la composition de caractères n’envoie pas la question prématurément. Le journal est parcourable au clavier et reste défilable sans barre visuelle. Les animations respectent la préférence de mouvement réduit.

Le panneau est limité à la hauteur visible et s’adapte aux petits écrans ; le champ mobile conserve une taille de texte de 16 px. La hauteur visuelle est recalculée lorsque le clavier du navigateur modifie la zone visible. Cela ne remplace pas un essai sur chaque clavier de téléphone physique.

## Vérification

- Sept tests ciblés : formulations FR/EN, tarifs différés, limites d’utilisation réelle et certifications, validation séparée, distinction guide/IA, questions hors sujet/instructions injectées, liens de contact sans transcript et relance dans le sujet.
- Compilation TypeScript, serveur et Vite réussie ; aucun secret détecté dans les 49 fichiers client contrôlés.
- Parcours navigateur local : ouverture, choix d’un tarif, question d’invitation saisie librement, fermeture par Échap, conservation lors d’une réouverture, remise à zéro, question de TVA hors périmètre et accès à la rubrique de confidentialité.
- Rendu desktop inspecté ; rendu mobile inspecté à 390 × 844, panneau dans le viewport et sans débordement horizontal.

Sources à modifier : `src/public-guide.ts` pour les réponses, `src/PublicAssistant.tsx` pour les interactions et `src/public-assistant.css` pour le rendu. L’adresse publique commune est dans `src/public-information.ts`. Les preuves de publication sont ajoutées après contrôle de la version en ligne.

## Publication vérifiée

Déploiement dpl_AyAMnGLqKDt6ch7bgT9rCw9YG6jk : READY puis promu sur https://www.tacivora.com. Ouverture et réponse saisie librement « Est-ce gratuit ? » vérifiées sur le domaine public ; aucune erreur console dans la page contrôlée. Mobile vérifié localement à 390 × 844 et sur le domaine public à une largeur CSS effective de 433 px (zoom du navigateur existant). Les contrôles API restent HTTP 200 pour la santé avec realDataAllowed=false et HTTP 401 sans session pour les données privées.

La version précédente dpl_A31jcQ8ooBXENvc2AjJE92w91MJ7 reste disponible pour retour arrière. Aucun forfait, variable IA, compte utilisateur, permission ou donnée de cabinet modifié par cette livraison.

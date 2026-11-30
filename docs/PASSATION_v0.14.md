# Tacivora v0.14 — Expérience et suivi du portefeuille

Livraison du 29 octobre 2026, publiée sur https://www.tacivora.com.

## Accueil

- Nouvelle composition avec navigation compacte, aperçu de portefeuille en HTML/CSS, six illustrations fonctionnelles vectorielles, schéma des sources et des consignes, et sections alternant texte et visuels.
- Démonstration interactive de quatre étapes : documenter, préparer, relire, reprendre. Trois exemples fictifs : départ, absence et arrivée d’un collègue. Source consultable dans la réponse, lecture automatique facultative et animations réduites selon la préférence système.
- Illustration éditoriale générée pour la section de collaboration. Elle illustre une situation, sans être présentée comme un témoignage ou une équipe cliente.
- Contours MacBook/iPhone et icône France fournis conservés. Les études et le calculateur restent accessibles dans des panneaux dépliables, avec leurs sources et leurs limites.
- Textes centrés sur les actions, sans chiffres de gain propres à Tacivora ni fausse certification.

## Fonctions dans l’application

### Consigne rapide

Le bouton « Consigne » de la barre supérieure et le bouton « Ajouter une consigne » dans les sources permettent de choisir un dossier, donner un titre et saisir une explication. Trois amorces guident la rédaction : habitude client, contrôle à effectuer et point à reprendre.

La saisie utilise l’import sécurisé existant : elle enregistre une source Markdown rattachée au dossier. Elle ne publie aucune fiche et ne déclenche aucun appel IA. Une fiche doit ensuite être préparée et relue selon le parcours existant. Le rôle lecteur ne dispose pas de cette commande ; le serveur contrôle toujours les droits d’import et le périmètre du dossier.

### Préparation du portefeuille

La vue d’ensemble affiche les dossiers accessibles et peut les limiter à une passation. Les filtres montrent les dossiers à documenter, à relire et ceux ayant des questions ouvertes. Chaque ligne présente les six rubriques documentées par une fiche publiée non invalidée, ainsi que les relectures et questions ouvertes. Les liens conduisent au dossier concerné. Les décomptes utilisent les données reçues dans le périmètre de l’utilisateur.

Cette vue remplace l’ancienne liste redondante de couverture. Les priorités, le graphique d’état des fiches et les échéances sont conservés.

## Vérifications

- Compilation serveur, TypeScript et Vite réussie.
- 93 tests réussis, zéro échec et zéro test ignoré, y compris les tests PostgreSQL sur cabinets fictifs temporaires nettoyés après exécution. Les réponses IA de ces tests sont simulées.
- Scan de 44 fichiers client contre 12 valeurs sensibles connues : aucune exposition trouvée.
- Navigateur local compilé : trois situations, quatre étapes, ouverture de source, navigation mobile ; consigne enregistrée et retrouvée après rechargement ; filtrage du portefeuille et ouverture du dossier ; rôle lecteur sans commande de saisie.
- Vérification du domaine public : accueil et nouvelles commandes présents, consigne fictive ajoutée dans la démo, API santé 200 et état privé 401 sans session.
- Contrôles à 1440 px et à 390 px ; débordement horizontal de l’illustration éditoriale détecté puis corrigé.

## Déploiement

Déploiement `dpl_GPznVN8JR3dbc8RdT59BYbAZY2bC`, état READY, contrôlé avant promotion sur le domaine.

URL du déploiement : https://tacivora-949igne3e-eythaxeythube-7795s-projects.vercel.app

Repli conservé : `dpl_99kETvMii3M3FXuFc9Y7dQ6LJEAY`.

## Périmètre

`realDataAllowed=false` demeure actif. La livraison améliore le produit d’essai ; elle ne valide pas les prérequis contractuels et opérationnels du pilote réel. Tarifs 149/299 € HT conservés, sans activation de paiement, de facturation ou d’abonnement. Aucun nom légal publié, aucun nouvel accès Microsoft accordé. Les données de démonstration restent fictives.

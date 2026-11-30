# Tacivora — État de réalisation v0.6

28 octobre 2026. Mise à jour de présentation et de preuve documentaire ; le cœur applicatif, les permissions, l’IA et les sauvegardes v0.5 sont conservés.

## Livré

- Titre principal concret : « Facilitez la reprise des dossiers dans votre cabinet. » Texte et métadonnées réécrits ; fond blanc/gris, Mona Sans, accents glacier conservés.
- Mention « Conçu en France », conformément à la confirmation explicite du porteur. La localisation de la base et les traitements des prestataires sont décrits séparément.
- Quatre captures réelles de la démo sur données fictives, cadres CSS ordinateur et téléphone, galerie agrandissable en dialogue et fermeture Échap. L’interface mobile est une application web dans le navigateur, pas une application native annoncée.
- Deux méta-analyses et une étude de terrain présentées avec graphiques, DOI, liens primaires, effectifs et limites. Corrélations et intervalles à 90 %, ou indices illustratifs explicitement identifiés ; aucun faux résultat client ni cumul des effets.
- Simulateur de valeur du temps paramétrable, à zéro minute par défaut, avec coût horaire et offres de référence 149/299 € HT. Calcul séparé du profit et des économies encaissées ; pas de paiement activé.
- Cartes de confiance : conception française, base à Paris, accès par dossier, relecture indépendante. Cartes ISO/IEC 27001:2022 attribuées à Supabase et Vercel avec liens ; absence de certification propre à Tacivora explicitée sur l’accueil et la page sécurité.
- Animation explicative existante conservée avec contrôle de lecture et mouvement réduit. Le schéma avant/après a été retiré de l’accueil pour éviter la répétition ; son composant reste dans les sources.

## Vérifications

Compilation TypeScript/Vite réussie. Tests : 37 réussis, aucun échec, 2 suites de base partagée ignorées dans cette exécution sans connexion PostgreSQL. Quatre tests de calcul ajoutés : zéro gain présumé, conversion temps/coût, seuil des deux prix, entrées invalides. Les 64 contrôles avec base de la version v0.5 constituent une preuve historique, non une nouvelle exécution de v0.6. Aucun parcours d’authentification ou backend n’a été modifié.

Contrôles navigateur local et public : quatre captures chargées, dialogues et Échap, trois études, flèches du clavier, simulation (5 personnes × 20 jours × 5 minutes à 45 €/h = 375 € de temps), changement de prix et saisie invalide. Mise en page vérifiée sur ordinateur, 390 et 320 pixels, sans débordement horizontal. Les graphiques possèdent descriptions accessibles ; les corrélations ont un tableau numérique lisible. Aucun message d’erreur console observé dans les contrôles finaux.

Déploiement Vercel READY : dpl_HvgVbpHf6taLrz2uDA2QyHU7V73s. Alias : https://tacivora.vercel.app. Point de retour : dpl_Fo6WFdaYXn2BiGjhPQdbzZdxNrgn. Les quatre JPEG renvoient HTTP 200 et image/jpeg ; /api/health renvoie 200, /api/state sans session renvoie 401, realDataAllowed reste false.

Voir RECHERCHE_v0.6.md pour la provenance, les dénominateurs et les limites. Voir les rapports JSON de vérification et les captures fournis avec cette version pour les contrôles enregistrés.

## Conditions inchangées avant dossiers réels

La version reste réservée aux données fictives. Le souhait de lancement du porteur est conservé, mais cette refonte n’achève pas les prérequis : hébergement autorisant l’usage commercial (Hobby actuel incompatible), domaine et Clerk production, coordonnées d’édition reportées, contrats et conservation des données/route IA, surveillance effective des incidents et retards de sauvegarde, organisation de récupération de clé hors appareil, puis validation du pilote. Les notifications d’échec de déploiement ne sont pas des alertes de panne. Le présent travail n’a souscrit aucun service payant ni accepté de nouvelles conditions.

Paiement/facturation, achat du domaine, adresse/e-mail et nom légal restent reportés selon les instructions du porteur. Aucun nom légal n’est publié. Les dossiers de confidentialité et d’exploitation v0.5 restent applicables ; aucune certification RGPD ou ISO de Tacivora n’est revendiquée.

## Réimportation

Utiliser TACIVORA_SOURCE_v0.6.zip et TACIVORA_SPECIFICATION_PRODUIT_v1.6.md. L’archive contient le code, les captures de démo et les documents de préparation. Elle exclut secrets, fichiers d’environnement privés, données de travail, clés, capsules DPAPI et sauvegardes ; rétablir les environnements par les canaux prévus. Les fichiers PDF historiques ne décrivent pas cette version.

# Abonnements clients — contrôle du 18 novembre 2026

Le propriétaire demande les abonnements clients Stripe ; il refuse un abonnement Vercel Pro. Aucun changement d’offre d’hébergement effectué.

- Catalogue Stripe réel relu : Essentiel 149 EUR/mois et Équipe 299 EUR/mois, actifs. Portail réel actif, résiliation en fin de période. Aucun abonnement réel recensé au contrôle.
- Serveur Vercel sur le domaine final : événement de contrôle signé en mode réel ignoré avec HTTP 200 ; contenu altéré rejeté HTTP 400. Cela vérifie la configuration active et la validation de signature ; ce contrôle ne simule pas un achat ni un renouvellement.
- Les variables sensibles Vercel sont présentes mais masquées à la lecture. Des valeurs masquées ne constituent pas une configuration vide ou un retour au mode test.
- Le navigateur montre le compte marchand Tacivora réel et les deux produits actifs. La session du cabinet est déconnectée ; le parcours humain connecté n’a pas été répété.
- Le contrôle automatique a refusé une nouvelle création de clients et sessions Checkout QA réels. La commande n’a pas été exécutée ; aucun nouveau client, paiement ou abonnement créé par ce contrôle.
- Les pages Checkout avaient été vérifiées le 12 novembre : voir LAUNCH_REMAINING.md. Cette preuve antérieure est distinguée des contrôles du jour.

Accès client : /tarifs puis /espace?billing=offers ; administrateur du cabinet, onglet Abonnement & factures. Conditions de vente exigées avant Checkout, paiements mensuels et portail Stripe. TVA : traitement existant documenté dans FISCAL_PREPARATION.md, sans ajout de TVA, article 293 B.

Les dossiers réels restent hors du périmètre activé : realDataAllowed:false. Le raccordement Stripe ne démontre pas la préparation complète du service aux données réelles, ni l’adéquation contractuelle de l’hébergement Hobby à l’usage commercial.

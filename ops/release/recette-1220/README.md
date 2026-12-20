# Recette commerciale du 20 décembre 2026

La version publiée sur Pages est e6e1dff8. La fonction tacivora-api est en version 91. Les réglages de paiement, les identifiants, les consentements et les fichiers de contrôle Pages sont inchangés.

## Reproduire la correction

Les scripts s’appliquent à la livraison précédente, pas à une copie arbitraire de main. Utiliser Node 24, les dépendances du projet et une copie de travail jetable.

1. Reconstituer l’espace du 20 décembre selon ../clarity-1220/README.md. Les fichiers d’entrée sont les répertoires src, server, shared et tests du projet préparé. Conserver une copie intacte et une copie de travail.
2. Exécuter `node apply.mjs <entrée> <copie>`. Régénérer uniquement handover-service.mjs avec les options TypeScript de scripts/build-server.mjs. Le modèle de facturation électronique est repris du serveur. Lancer les tests du répertoire tests dans la copie, avec un PostgreSQL local isolé pour les scénarios partagés.
3. Copier build-recette.mjs dans qa. Vérifier `tsc --noEmit -p tsconfig.review.json`, puis lancer le script de compilation avec les mêmes références AccountApp et wrapper que clarity-1220. Dupliquer la version Pages 87cdd5d3 et lancer `node install.mjs <pages-original> <pages-copie> <qa>`. Seuls les deux documents de démarrage et 21 nouvelles ressources doivent changer. Les scénarios workspace.browser.mjs et test.mjs de clarity-1220 lisent PAGES_TREE.
4. Utiliser `node build-edge.mjs <app-v90.mjs> <copie> <app-v91.mjs>`. Les empreintes vérifient les deux versions. Conserver index.ts et deno.json tels quels. Lancer `node verify-edge.mjs <copie> <app-v91.mjs>`, puis `node --test tests/*.edge.mjs` depuis la copie. Le script ajoute des exports uniquement au module local de test. Ne jamais déployer ce module.
5. Le test verify-widget.mjs utilise Playwright et CHROMIUM_PATH depuis la copie. Il pose une question de démonstration au guide public. Les tests de connecteurs et de facturation emploient des fournisseurs simulés. Ils ne prouvent ni le consentement chez le fournisseur ni la livraison des événements Stripe.

## Repli

Revenir au déploiement Pages 87cdd5d3 pour l’interface et redéployer les trois fichiers d’origine de la fonction v90 pour l’API si nécessaire. Aucune migration de données.

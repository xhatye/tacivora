# Preuves contrôlées et écarts ouverts

**Historique de la première revue.** Les tests et publications ultérieurs du 4 décembre figurent dans [Mise en œuvre RGPD](MISE_EN_OEUVRE_RGPD.md) ; les mentions « non exécuté » ou « à réaliser » ci-dessous décrivent cette première revue, pas le dernier état. ISO est reporté par l'utilisateur.

Revue du dépôt local du 4 décembre 2026, pas audit exhaustif ni pentest. Aucun secret ou contenu client n'a été extrait. Ne pas confondre les tests de l'application locale avec l'API cloud actuellement déployée.

| Sujet | Preuve locale | État et preuve manquante |
| --- | --- | --- |
| Exploitant | Capture du porteur et `shared/data-agreement.json` concordants | Justificatif officiel actuel et contact à archiver ; aucune réécriture de reçu signé |
| Accord article 28 | `server/data-agreement.mjs`, document versionné, empreinte et reçu ; tests dédiés | Preuve d'acceptation du cabinet concerné et adéquation à son périmètre réel |
| IA, dictée, connecteurs | `shared/real-features-policy.json`, annexe distincte | Contrats des comptes, destinations, garanties de transfert et autorisations effectives à rapprocher de la configuration réelle |
| Habilitations | `tests/security.test.mjs` : refus d'accès, rôles, retrait d'accès, exports | Tests locaux réussis ; parcours cloud multi-cabinets dans une base isolée et revue des comptes d'administration à produire |
| Chiffrement des sauvegardes | `server/backup.mjs` utilise AES-256-GCM ; tests de déchiffrement, clé erronée et altération | Contrôle d'une copie distante récente et récupération de la clé à documenter |
| Stockage des copies | `server/backup-storage.mjs` prévoit un stockage privé Netlify eu-central-1 ; chemin Vercel alternatif | Fournisseur réellement sélectionné, droits du compte, localisation et versions contractuelles à vérifier |
| Conservation | `server/retention.mjs` : 180 jours pour le journal, 30 jours après expiration des invitations ; nettoyage administratif | Un test PostgreSQL non exécuté dans cette revue ; preuve de passage du nettoyage et traitement des exceptions à produire |
| Effacement | Route de suppression du cabinet dans `server/cloud-app.mjs` ; réauthentification, contrôle administrateur et nom requis | Effacement de la base active distinct des comptes Clerk, sauvegardes, exports et traces fournisseurs ; exercice complet à réaliser sur données de test |
| Aptitude à l'ouverture | `server/pilot-readiness.mjs` exige des preuves datées et liées au contexte | Ne pas forger les preuves ni changer un indicateur pour faire passer le contrôle ; inspecter son état réel séparément |
| Documents | Ancien registre et revue fournisseurs de novembre | Ils mentionnent encore Vercel AI Gateway/Google dans certains tableaux ; les sources locales récentes décrivent Workers AI, Supabase et Netlify |
| ISO 27001 | Nouveau dossier SMSI préparatoire | Adoption, actifs complets, analyse des risques approuvée, déclaration d'applicabilité exhaustive, preuves d'exploitation, audit interne et revue de direction manquants |

## Vérification exécutée

Commande Node : tests `security`, `backup`, `backup-storage`, `retention`, `data-agreement`, `pilot-review`. Variable `POSTGRES_URL` retirée du processus de test pour empêcher des écritures sur une base distante.

Résultat final : **40 tests recensés, 39 réussis, 0 échec, 1 ignoré**. Le test ignoré exige PostgreSQL (`tests/retention.test.mjs`). Compte rendu : `artifacts/compliance-2026-12-04/tests.txt`. Une première exécution a été empêchée par les restrictions réseau locales ; la réexécution autorisée a réussi.

Ces résultats ne couvrent pas les comptes fournisseurs, postes de travail, contrats, configuration de production, toute l'API cloud, ni les vulnérabilités non testées. Ils ne constituent pas une certification ou une attestation d'audit indépendant.

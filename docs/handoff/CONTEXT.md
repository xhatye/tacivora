# Passation Codex — développement et staging

## État de référence — 1er décembre 2026

- Dépôt privé : https://github.com/xhatye/tacivora
- Branche de travail : `setup/local-preview`. Ne pas écraser `main`, ni remplacer le dossier de travail original de Codex sans réconciliation.
- Le code source du logiciel est dans `src/`, le backend dans `server/`. La landing publique récente a été récupérée sous forme de fichiers compilés dans `site-baseline/` ; ce n'est pas la source React équivalente. Ne pas reconstruire la landing avec l'ancien `PremiumLanding.tsx` sans réconciliation (import `landing-relay.css` manquant constaté auparavant).
- Production : projet Cloudflare Pages `tacivora`, www.tacivora.com. Ne pas modifier ni déployer sans accord explicite.
- Staging : projet Pages distinct `tacivora-staging`, branche Cloudflare `staging`, https://tacivora-staging.pages.dev/. Premier déploiement manuel `e2ed1186`.
- Staging exclusivement fictif : pas de comptes clients, données réelles, paiements réels ni intégrations de production. `scripts/prepare-staging.mjs` construit uniquement le workspace et applique les protections au dossier `artifacts/staging-release/site`. Ne jamais publier ce dossier vers la production.
- Le domaine principal du staging a été testé en navigation privée puis avec un code e-mail par le propriétaire. La protection des URL secondaires (`*.tacivora-staging.pages.dev`) a été réactivée ; la redirection vers le formulaire e-mail a été confirmée en navigation privée. Les deux politiques Access ont été vérifiées en lecture via API : seul l'e-mail du propriétaire est autorisé.
- Supabase : projet `tacivora-shared`, Paris, fonction `tacivora-api` ; Stripe : environnement de test uniquement, accès lecture. Cloudflare Worker `tacivora-ai`, Clerk, Netlify, Checkly restent des services distincts. Aucune modification de ces services n'est nécessaire pour les builds statiques.
- Test local : Node 24, `npm ci`, `npm test` ; résultat rapporté 197 réussis, 0 échec, 5 ignorés (à examiner séparément). La compilation staging a réussi sur Windows.
- Développement local : double-cliquer sur `Lancer-Tacivora.cmd` ; http://127.0.0.1:4174/ et /demo/. Les anciens serveurs 4173/5173 sont inutiles pour ce parcours.

## Automatisation proposée

Workflow `.github/workflows/staging.yml` : déclenché uniquement par les pushes sur `setup/local-preview` touchant le code, la baseline, les tests, les scripts ou le workflow. Job de compilation sans jeton : Node 24, installation verrouillée, tests, préparation staging, archive temporaire. Job distinct de déploiement : récupère seulement l'archive et appelle Wrangler pour le projet `tacivora-staging`, branche Cloudflare `staging`. Jamais de déploiement vers `tacivora`.
Secret GitHub Actions `CLOUDFLARE_STAGING_API_TOKEN` créé par le propriétaire dans les paramètres du dépôt après validation des deux protections Access. Jeton Cloudflare Pages Edit restreint au compte concerné, avec expiration ; cette permission peut couvrir d'autres projets du compte, ce n'est pas une restriction par projet. Ne jamais copier le jeton dans le dépôt, le chat ou les logs. Si absent, le workflow doit s'arrêter avant le déploiement.
Vérifier le quota GitHub Actions et le budget avant activation complète ; pas de service payant supplémentaire sans accord.
Après chaque modification, documenter le commit, les fichiers affectés, les tests effectués, les limites et le statut du staging. La production reste manuelle et soumise à autorisation. Ne pas fusionner automatiquement vers main.

## Reste à valider

- [x] Premier déploiement automatisé validé : commit `8c25f69daef834929a13d731b642a783c2c1f794`, workflow #2 réussi en 1 min 25 s (capture du propriétaire). Cloudflare confirme le déploiement `b6fd7cf9` réussi le 1er décembre 2026 à 02:49 heure de Paris. Production `008cd0d6` inchangée.
- Vérifier le quota GitHub Actions et le budget du compte.
- Tester fonctionnellement le staging après chaque modification.
- Réconciliation finale avec le dossier Codex, notamment le code source de la landing et les cinq tests ignorés.

## Journal CI — 1er décembre 2026

- Premier workflow sans secret : succès (1 min 02 s, capture GitHub Actions du propriétaire). Compilation et tests Linux réussis ; publication volontairement ignorée.
- Le propriétaire a enregistré un jeton Pages Edit avec portée compte, durée recommandée 30 jours. Vérifier sa date d'expiration dans Cloudflare ; remplacer ou révoquer lors de la reprise Codex si nécessaire. Sa valeur n'a jamais été communiquée à ChatGPT.
- Le workflow vérifie maintenant la redirection Access du domaine principal avant publication, puis du domaine principal et de la nouvelle URL de déploiement. Ce contrôle HTTP ne remplace pas un test de connexion authentifié ni un audit d'isolation.
- Production avant déclenchement CI : `008cd0d6` ; staging : `e2ed1186`. Les deux étaient inchangés lors de la première vérification après le commit CI.

- Validation CI/CD : le workflow #2 est vert (1 min 25 s), le déploiement `b6fd7cf9` est actif sur `tacivora-staging`, et le projet de production conserve `008cd0d6`. Vérification Cloudflare API effectuée. L'accès authentifié et les fonctionnalités de ce nouveau build restent à vérifier visuellement ; le quota/budget GitHub Actions n'a pas encore été vérifié.

## Production — préparation du 1er décembre 2026

- Workflow de compilation sans déploiement `.github/workflows/production-candidate.yml` créé sur `setup/local-preview` (commit `d6cb2d6e8a12270a7edbc24aea90db98db65e38f`). Le résultat initial reste à confirmer dans Actions.
- Voir [DEPLOYMENT.md](DEPLOYMENT.md) pour les prérequis, la procédure d'approbation et le rollback. Aucune publication en production n'est activée ; ne pas confondre compilation candidate et déploiement. Aucun nouveau jeton demandé.

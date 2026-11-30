# Retour sur Vercel — 18 novembre 2026

À la demande du porteur, Tacivora.com revient sur le déploiement Vercel conservé `dpl_EMAgMHTF31zbKW56e8kSmWRTv3Ap`. Aucun nouveau déploiement ni changement d’offre payante. Équipe et projet vérifiés ; offre Hobby active.

## Domaine

Les deux enregistrements web ont été remis chez Namecheap : `@` A `216.198.79.1` et `www` CNAME `efb2a975d77d580e.vercel-dns-017.com.`. Les cinq CNAME Clerk et le réglage de messagerie sont conservés. Les serveurs autoritaires, Cloudflare 1.1.1.1 et Google 8.8.8.8 renvoient les valeurs Vercel après la modification.

Le résolveur habituel de cet ordinateur servait encore la réponse Netlify en cache au dernier contrôle. La propagation n’est donc pas présentée comme achevée pour tous les réseaux. La cible Vercel a été contrôlée sur le nom HTTPS final en résolvant uniquement ces requêtes vers son adresse vérifiée ; validation du certificat conservée.

## Vérifications

- Accueil, connexion, accord et santé : HTTP 200 sur Vercel. Le module public `/.netlify/scripts/hud?variant=public` est présent sur l’ancienne réponse Netlify et absent de l’accueil Vercel restauré.
- API privée et sauvegarde interne : HTTP 401 sans authentification. Écriture depuis une origine tierce : HTTP 403.
- Notification Stripe réelle signée de type fictif ignoré : HTTP 200 ; contenu altéré : HTTP 400. Aucun paiement ni client Stripe créé par ce contrôle.
- Contrôle protégé de fraîcheur des sauvegardes Vercel : HTTP 200, copie récente. Les contrôles d’exploitation et d’authentification n’accordent pas l’usage de dossiers réels : `realDataAllowed:false` conservé.
- Les quatre fichiers locaux d’information d’hébergement ont été restaurés depuis les sources exactes du déploiement Vercel, avec contrôle SHA-1. Leurs variantes Netlify sont archivées dans `artifacts/netlify-source-archive/`.
- Compilation réussie ; 116 tests réussis, aucun échec, cinq tests ignorés. Pas de nouveau parcours de connexion humaine ni de prélèvement réel effectué.

Preuves : `artifacts/vercel-return-verification.json`, `artifacts/vercel-return-tests.log`, `artifacts/vercel-return-build.log`, `artifacts/namecheap-dns-vercel-restored.jpg`.

## Ancien hébergement

L’ancien projet Netlify et ses copies restent conservés pendant la propagation pour éviter d’interrompre les visiteurs utilisant encore un ancien cache DNS. Le domaine ne doit plus être redirigé vers Netlify sans nouvelle instruction. Les fonctions de compatibilité Netlify présentes dans le dossier de travail ne sont pas la cible de publication actuelle ; la configuration Vercel reste celle de `.vercel/project.json` et `vercel.json`.

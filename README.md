# Tacivora

**The current Cloudflare frontend is at the repository root.** `index.html`, `workspace.html`, `assets/`, `demo/`, `tarifs/` and the other public directories use copies of the live release, not the rejected redesign. The [verified archive and checksums](cloudflare-published/6e22ea24/README.md) remain available. No deploy pipeline is enabled.

The root web files are compiled release files. The older `src/`, `public/`, API, server and build settings are retained where Cloudflare had no editable replacements. Do not use the legacy build below to publish the live site. The original pre-recovery repository is preserved in the backup branch.

<details>
<summary>Previous project documentation (legacy source)</summary>

> **Current published-site reference:** [198 verified public files copied from Cloudflare](cloudflare-published/6e22ea24/README.md), including the current homepage, pricing, demo and guides. The archived frontend is not the old editable build below, and is not an automatic deploy input.

# Tacivora — état courant

Interface actuelle : [refonte de l’espace de travail du 16 novembre 2026](docs/INTERFACE_TECH_2026-11-16.md), avec tableaux, filtres, panneau de détail et navigation compacte aux couleurs de Tacivora.

Dernière évolution produit : [premier lot du 15 novembre 2026](docs/EVOLUTION_PRODUIT_2026-11-15.md). Suivi multi-dossiers avec plans persistés, quatre trames d’entretien et contrôles de mise à disposition / réception. Site actuel : https://www.tacivora.com/.

Les sections ci-dessous sont un historique. Leurs domaines, polices, paramètres Clerk, paiements et blocages anciens ne constituent pas une preuve des réglages actuels. Le mode données réelles demeure fermé dans le code tant que les conditions du pilote ne sont pas validées.

---

# Tacivora · v0.13

Passation de connaissances pour cabinets comptables français. Interface française, Mona Sans locale, fonds blancs et gris, accents glacier. Site : https://tacivora.vercel.app.

**Bêta de préparation : dossiers fictifs uniquement.** Comptes et base partagée fonctionnent. Clerk reste une instance de développement. Les essais IA fictifs sont optionnels ; la commercialisation et les conditions du pilote réel restent à finaliser. Voir `docs/ETAT_REALISATION.md` et `docs/SPECIFICATION_PRODUIT.md`.

## Nouveautés v0.13

Entretiens enrichis de précisions et de relances IA sourcées, dictée facultative à relire, contrôles explicables des informations manquantes, questions à l’équipe et réception liée aux versions des fiches. Imports TXT/Markdown/PDF texte/DOCX, historique des sources et invalidation des consignes dépendantes. Premier connecteur Microsoft 365 préparé, inactif jusqu’à l’autorisation d’un dossier par le cabinet pilote. Voir `docs/PASSATION_v0.13.md` et `docs/MICROSOFT_365.md`.

Le build commence par `npm run build:server`, qui émet les modules partagés TypeScript en ESM dans `server/generated/` pour les fonctions Vercel. Modifier les sources dans `src/`, jamais les fichiers générés. Pour lancer directement le serveur cloud après une modification des modules partagés, exécuter ce script avant le démarrage.

## Historique v0.5

Accueil illustré animé en quatre scènes et schéma avant/après. Tarifs 149/299 € HT retenus, paiement différé. Revue de confidentialité et projet d’annexe préparés, préférences et notifications Vercel vérifiées. Capsule DPAPI et sauvegarde chiffrée locale, reprise complète des tables applicatives avec redémarrage de l’API dans une base distincte. Consulter docs/EXPLOITATION_v0.5.md et docs/CONFIDENTIALITE_PRESTATAIRES.md.

**Blocage commercial :** l’équipe Vercel est Hobby, dont les conditions excluent l’usage commercial. Les alertes d’incident ne sont pas gratuites ; les notifications de déploiement ne les remplacent pas. Aucun changement de forfait ni ouverture aux données réelles n’a été activé.

## Fonctions v0.4 conservées

IA réelle Gemini 2.5 Flash Lite via AI Gateway, activation explicite, brouillons avec preuves et demandes de clarification, sélection de citations sur les seules fiches publiées, abstention et contradiction. Quotas et revalidation des droits après appel. Sauvegarde quotidienne chiffrée vers un stockage privé distinct à Paris, copie relue et restauration temporaire contrôlée ; indicateur de fraîcheur réservé à l’administrateur. Voir docs/PILOTE_REEL.md : domaine, authentification de production, cadre contractuel IA, contacts, alerte et reprise complète restent nécessaires.

## Fonctions antérieures conservées

Présentation et exemple de produit revus, parcours `/decouvrir` sans compte, démarrage connecté en deux étapes, progression vers une première fiche publiée, aide et sécurité. Export complet et effacement du cabinet avec reconnexion récente. Outils de sauvegarde chiffrée et répétition de restauration en tables temporaires. Lire `docs/EXPLOITATION.md` avant toute utilisation opérateur.

## Trois exécutions

- `/demo` : démonstration publique, données fictives dans le navigateur, profils de découverte. Aucun accès aux cabinets privés.
- `/espace` : compte Clerk individuel, cabinet et données partagés dans PostgreSQL privé. Invitations liées à une adresse vérifiée et aux dossiers autorisés, contrôle serveur de chaque accès.
- Ancien serveur local SQLite : `npm run dev`. Conservé pour les essais de la première démonstration ; profils fictifs ouverts, sans authentification Clerk. Les données sont dans `data/` ignoré.

## Développement de l’espace partagé

Node.js 24 ; installer les dépendances avec `npm ci`. Lier le bon projet Vercel puis récupérer ses variables dans `.env.local` ignoré. Ne jamais distribuer ces fichiers.

Variables nécessaires, noms uniquement : `POSTGRES_URL`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`. `VITE_CLERK_PUBLISHABLE_KEY` est une alternative publique pour le client. `APP_ORIGIN` définit l’origine autorisée (par défaut `https://tacivora.vercel.app`). Seule la clé Clerk publique est livrée au navigateur. L’IA utilise TACIVORA_AI_ENABLED et le jeton OIDC Vercel rafraîchi par vercel env pull. Les sauvegardes nécessitent BLOB_READ_WRITE_TOKEN, TACIVORA_BACKUP_KEY et CRON_SECRET. Les valeurs ne sont jamais jointes à l’archive.

Dans deux terminaux :

```sh
npm run build:server
node --env-file=.env.local scripts/cloud-dev.mjs
npm run dev:ui
```

Interface `http://127.0.0.1:5173`, API `http://127.0.0.1:3017`. Origines locales autorisées uniquement hors `NODE_ENV=production`. La migration administrative, déjà appliquée sur la base liée, est `node --env-file=.env.local scripts/cloud-migrate.mjs`. Vérifier la cible avant de la relancer. Aucune initialisation automatique des cabinets partagés avec la démo.

## Vérification

```sh
npm run build:server
node --env-file=.env.local --test tests/*.test.mjs
npm run build
node scripts/check-client-secrets.mjs
```

Les tests PostgreSQL sont ignorés sans `POSTGRES_URL` ; `npm test` sans environnement ne valide donc pas la base partagée. Ils créent et nettoient des cabinets fictifs isolés et injectent les identités ; le parcours Clerk réel est vérifié séparément au navigateur. Si nécessaire, ajouter `--use-system-ca` à Node pour HTTPS. PostgreSQL utilise la CA publique dans `server/certs/` et vérifie son certificat ; ne pas désactiver cette vérification.

## Architecture et publication

React/Vite → API Node Express (`api/handler.mjs`) → Clerk et PostgreSQL Supabase Paris. Fonction Vercel à Paris (`cdg1`). Schéma `tacivora_private` hors Data API, RLS active et droits retirés aux rôles publics. L’API utilise une connexion serveur privilégiée : ses contrôles de cabinet, rôle et dossier sont indispensables. SQL paramétré, transactions et conflits de version.

Imports cloud TXT/Markdown, 1 Mo par fichier, conservés comme texte privé dans PostgreSQL. Aucun bucket public. L’ancien serveur local accepte aussi PDF texte/DOCX ; cette fonction n’est pas annoncée dans le cloud.

`vercel.json` publie le frontal et l’API dans le projet existant `tacivora`, équipe `eythaxeythube-7795s-projects`. Après déploiement, attendre READY puis contrôler API, accès anonymes et parcours desktop/mobile. Ne pas considérer BUILDING comme terminé.

## Limites avant commercialisation

- Instance Clerk de production et domaine adapté à configurer.
- Identité légale, adresse, e-mail public et canal d’exercice des droits à fournir par le porteur. Aucun nom légal publié.
- Conservation, purge, sauvegardes/restauration, cadre contractuel, transferts et exploitation à finaliser et vérifier. Aucune certification RGPD annoncée.
- Invitation à usage unique, sept jours, révocable. L’acceptation de l’envoi par le fournisseur ne garantit pas la réception ; lien privé disponible à la création.
- Contact en attente, sans formulaire ni faux envoi. Prix 149/299 € HT mensuels hypothétiques, aucun paiement actif.
- IA limitée aux essais fictifs : pas de filtre zéro conservation sur le forfait actuel, pas de garantie de résidence européenne du traitement IA. Mode documentaire disponible sans envoi au modèle.

L’archive source exclut secrets, `.vercel`, dépendances, compilation, bases et journaux. Récupérer les variables via le compte du porteur, jamais depuis l’archive.

Le rapport de comparaison Hebbia/Pennylane est inclus dans `docs/COMPARAISON_HEBBIA_PENNYLANE.md`. Il décrit les observations publiques et un plan proposé pour acquérir les premiers cabinets ; aucune prospection n’a été envoyée.


</details>

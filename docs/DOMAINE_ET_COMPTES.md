# Domaine et connexion de production — 29 octobre 2026

## État vérifié

- Adresse principale : https://www.tacivora.com.
- `tacivora.com` et l’ancienne adresse `tacivora.vercel.app` redirigent en 308 vers cette adresse, en conservant le chemin.
- Clerk est administré depuis la ressource **tacivora-auth** du Marketplace Vercel. Aucun compte Clerk distinct à créer : utiliser **Open in Clerk** depuis la ressource Vercel.
- Offre Clerk Hobby conservée. Les trois options payantes sont désactivées.
- Instance Clerk de production : `ins_3LHhbFvrfrRATRfe7uc736RaHFn` ; application : `app_3LHhb9aSxaFoAxzrPJtZQcULbK2`.
- Domaine Clerk `tacivora.com` vérifié ; cinq CNAME vérifiés ; certificats Frontend API et Account portal émis.
- Clés de production synchronisées par l’intégration Vercel, exclusivement pour l’environnement production. Aucun secret dans ce document.
- `APP_ORIGIN=https://www.tacivora.com` en production ; pas d’élargissement de la liste des origines autorisées.

## DNS conservés chez Namecheap

TTL Automatic. Garder les autres enregistrements d’e-mail existants.

| Type | Hôte | Valeur |
| --- | --- | --- |
| A | @ | 216.198.79.1 |
| CNAME | www | efb2a975d77d580e.vercel-dns-017.com. |
| CNAME | clerk | frontend-api.clerk.services. |
| CNAME | accounts | accounts.clerk.services. |
| CNAME | clkmail | mail.9rk6egytwqtr.clerk.services. |
| CNAME | clk._domainkey | dkim1.9rk6egytwqtr.clerk.services. |
| CNAME | clk2._domainkey | dkim2.9rk6egytwqtr.clerk.services. |

## Déploiement et contrôles

Déploiement `dpl_6XEp2fM16ocehZp2kvXUsK7ff83e`, READY puis promu après contrôle API. Version fonctionnelle du produit inchangée (0.13.0). Repli historique `dpl_Hg6fnpXEpM9a3ZUNyPNMnsqaJq12` : utilise les anciennes clés de développement ; ce n’est pas un repli conservant la connexion de production.

- Compilation serveur, TypeScript et Vite réussie.
- 43 tests de sécurité et de parcours PostgreSQL réussis, sans test ignoré ; authentification simulée pour les tests de rôles et invitations.
- Santé publique 200 avec base partagée, `realDataAllowed=false` ; état privé 401 sans connexion ; origine tierce rejetée en 403.
- 11 fichiers publics de la compilation parcourus : clé publique de production présente, aucune des 12 valeurs sensibles connues trouvée.
- Formulaires connexion et inscription affichés sur le domaine principal, sans erreur console observée ; inscription contrôlée à 390 px sans débordement horizontal.

## Première utilisation personnelle à terminer

Ouvrir https://www.tacivora.com/inscription, choisir son mot de passe personnel et confirmer l’adresse e-mail. L’inscription exige une adresse vérifiée ; la connexion par code e-mail est aussi activée dans Clerk.

Les utilisateurs de l’ancienne instance de développement ne deviennent pas automatiquement des utilisateurs de production. Ne jamais transférer de droits en se basant sur un prénom ou une adresse déclarée. Le cabinet se crée par le parcours normal après authentification vérifiée.

Pas de compte personnel créé à la place du porteur, pas de mot de passe choisi, pas de réception réelle de code vérifiée et pas de parcours authentifié de production effectué à ce stade. Le prochain contrôle est l’inscription personnelle, puis un cabinet et une invitation avec données fictives.

Cette mise en service de la connexion ne lève pas le blocage des dossiers réels. Hébergement commercial, informations d’édition, contrats/confidentialité, conservation IA et préparation opérationnelle du pilote restent à finaliser. Paiements et facturation restent reportés.

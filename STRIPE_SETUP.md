# Paiements Tacivora — production active

État vérifié le 12 novembre 2026 : compte réel acct_1UYk4SCaLbW3L449, nom commercial Tacivora, libellé bancaire TACIVORA.

| Offre | Tarif réel | Montant mensuel |
|---|---|---|
| Essentiel | price_1UadEBCaLbW3L449DPbY2oTZ | 149 EUR |
| Équipe | price_1UadE8CaLbW3L449GxZo0ncc | 299 EUR |

Les deux produits utilisent txcd_10103001 (SaaS professionnel). Franchise en base documentée, sans automatic_tax : voir FISCAL_PREPARATION.md. Les paramètres actifs sont STRIPE_MODE=live, STRIPE_LIVE_READY=true, STRIPE_TAX_MODE=not_required_confirmed ; clés secrètes exclusivement côté serveur Vercel.

Webhook we_1UadUqCaLbW3L449xGPCMzz3 actif : https://www.tacivora.com/api/billing/webhook. Portail bpc_1UadSSCaLbW3L449JKdX2tS6 actif, résiliation en fin de période. Dix événements : BILLING_EVENTS dans server/billing.mjs.

Le pied de facture des nouveaux clients comprend l’identité professionnelle autorisée, SIREN/SIRET, adresse, contact, mention TVA et pénalités B2B. L’acceptation des CGV version 2026-11-12 est enregistrée côté serveur avant Checkout. Aucun achat réel effectué pour les contrôles.

Voir LAUNCH_REMAINING.md pour les preuves et limites. Le cadre des données réelles reste distinct du paiement.

## Architecture et routes

## Routes

- `GET /api/billing` : statut et offres pour l’administrateur connecté.
- `POST /api/billing/checkout` : seul le nom d’offre est accepté ; prix et client Stripe sont déterminés côté serveur. Réutilisation du paiement ouvert et clé d’idempotence stable.
- `POST /api/billing/portal` : session du client Stripe associé au cabinet connecté, jamais un identifiant fourni par le navigateur.
- `POST /api/billing/refresh` : relit l’état courant dans Stripe.
- `POST /api/billing/webhook` : corps brut, vérification cryptographique de signature avant toute mutation. Route placée avant le parseur JSON et la vérification d’origine navigateur.

Abonner le webhook aux événements exportés dans `BILLING_EVENTS` de `server/billing.mjs`. Le traitement relit les abonnements courants du client Stripe pour résister aux événements reçus dans le désordre. Un reçu par identifiant d’événement et verrou par cabinet empêchent les doubles traitements. Les événements de remboursement, litige et alerte de fraude créent un drapeau de vérification dans les paramètres et un signal de log. Ils ne provoquent pas automatiquement de remboursement ou de résiliation.

L’association cabinet/client et les reçus sont des enregistrements privés `billing` et `billing_event`, couverts par les sauvegardes existantes ; aucune carte bancaire n’y est stockée. La suppression d’un cabinet vérifie d’abord l’état Stripe et ferme un Checkout ouvert ; un abonnement en cours bloque l’effacement.


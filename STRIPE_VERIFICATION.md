# Vérification Stripe Tacivora

Vérifié le 2026-11-06T11:42:24.822Z. Environnement de test dédié uniquement.

- Les offres Essentiel (149 EUR/mois) et Équipe (299 EUR/mois) existent dans le catalogue Stripe.
- Paiement Essentiel effectué dans Checkout avec la carte fictive Stripe 4242. Aucun débit réel.
- Webhooks authentiques reçus sur https://www.tacivora.com/api/billing/webhook : checkout.session.completed, invoice.paid, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted.
- L’abonnement a été enregistré comme actif, offre Essentiel, dans la base du cabinet fictif.
- Le portail généré par la route serveur affiche l’abonnement et une facture de test payée.
- Résiliation en fin de période effectuée dans le portail et synchronisée. Correction vérifiée : cancel_at représente aussi une résiliation programmée, même si cancel_at_period_end est faux.
- Abonnement fictif ensuite clôturé immédiatement pour nettoyer le test ; webhook customer.subscription.deleted reçu ; état final canceled.
- Signature fausse : HTTP 400 ; notification signée sans client associé : HTTP 200, ignorée.
- Les tests de permissions, d’idempotence, de prix imposés côté serveur, de notifications répétées ou désordonnées et de reprise après résiliation passent.

La création de session a été testée via le serveur local avec un administrateur QA fictif ; les notifications Stripe ont été reçues par le serveur public. Le parcours de facturation dans une session Clerk réelle et les vérifications visuelles mobile de ce nouvel écran restent à faire.

Encaissements réels bloqués. Avant ouverture : identité et compte marchand, régime de TVA, conditions de vente et limites commerciales appliquées côté serveur.

Version publiée : dpl_6MrjDJeYwCyvjrNBUPzSMgsQKiQj, https://www.tacivora.com. Le serveur public répond 200 sur /api/health avec realDataAllowed:false et refuse la facturation anonyme.

# Préparation commerciale — 16 novembre 2026

## Résultat

Parcours de démonstration publié sur https://www.tacivora.com/pilote, avec demande directe par messagerie, description de vingt minutes, gratuité explicite et absence de réservation automatique. Formulaire détaillé existant conservé. Accès ajouté depuis les tarifs et appels à l’action de l’accueil, sans refonte du design ni des animations.

La phrase obsolète « Aucun paiement réel activé » a été retirée de la page pilote. Cela ne constitue pas un nouveau contrôle de débit réel ni une ouverture des dossiers clients réels.

## Offre et paiement

Tableau de bord Stripe Tacivora consulté en lecture seule : catalogue réel avec deux produits actifs, Tacivora Essentiel à 149 €/mois et Tacivora Équipe à 299 €/mois. Tableau d’accueil affichant 0 € de volume sur ses sept derniers jours ; aucun revenu n’est inféré des fiches clients présentes. Variables de production Stripe présentes dans Vercel ; valeurs sensibles non affichées ni modifiées. Le connecteur Stripe était indisponible ; consultation effectuée dans le navigateur. L’API Stripe directe n’a pas été revérifiée, les secrets de production ne sont pas récupérables par le fichier local.

Régime de facturation existant conservé : pas de TVA ajoutée, mention article 293 B selon les justificatifs consignés dans FISCAL_PREPARATION.md. Aucun nouveau choix fiscal, achat, abonnement ou débit.

## Kit privé

commercial/DEMARRER.html : dix pistes, message individuel, sources, hypothèse de besoin, statut manuel, prochaine action, export CSV et sauvegarde/import JSON. Neuf pistes documentées sur les pages officielles consultées ; EMEXCO identifié dans le résultat indexé de son site mais lecture directe expirée, explicitement marqué à reconfirmer. Aucun besoin, budget ou intérêt n’a été confirmé avec ces cabinets. Aucun contact envoyé.

commercial/PLAN_PREMIERS_CLIENTS.md : offre, objectifs sous sept jours, déroulé de démonstration, qualification, relance, objections, instructions pour la suite et conditions de passage aux données réelles. Coordonnées publiques et sources dans PROSPECTS.csv et prospects.json. Le répertoire commercial est exclu de Vercel.

## Vérification

- Compilation TypeScript/Vite et pré-rendu réussis localement et chez Vercel.
- 19 tests existants guide public et facturation simulée réussis, aucun échec. Le premier essai sans autorisation réseau locale a été refusé ; les tests ont ensuite passé avec accès au serveur de simulation.
- SEO : 11 pages indexables, 15 publiques vérifiées, 7 privées exclues. Scan : 82 fichiers, 16 variables sensibles, aucun secret client détecté.
- Navigateur : demande détaillée préparée et lien mailto correct sans envoi ; parcours à 390 px sans débordement. Kit : dix fiches, refus désactivant la copie, statut remis à « À contacter », compteur de paiements à zéro. Export téléchargé : BOM UTF-8 et onze lignes. Import JSON non exercé dans cette session.
- Domaine public après promotion : /pilote et /tarifs 200, appel démo présent et prix conservés ; /api/health 200, /api/state et /api/billing/status 401 sans connexion ; fichiers commerciaux demandés en public 404. Aucune erreur console observée sur la page pilote finale.
- Capture publique : artifacts/commercial-live.jpg ; contrôle mobile : artifacts/commercial-mobile.jpg ; journal : artifacts/commercial-live-check.json.

Déploiement : dpl_F8zj2ioH8Qhba2ZeD5sCdfVKeXJc, READY, promu sur www.tacivora.com. Repli : dpl_E8x9HYX9ZDikn2fmeu2hhkt655xF.

## Ce qui reste

Contacter les prospects avec une autorisation explicite d’envoi, obtenir des échanges, qualifier une passation et le décideur. Finaliser avec le premier cabinet les accords de traitement, les données, les durées, les prestataires et les preuves opérationnelles avant usage réel. Le serveur confirme encore realDataAllowed:false ; aucun changement de ce cadre n’a été fait. Aucun rendez-vous, accord client ou revenu obtenu par cette intervention.

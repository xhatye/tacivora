# Tacivora — Tableau de bord opérationnel v0.12

Statut : version 0.12 publiee et verifiee sur https://tacivora.vercel.app/demo ; deploiement dpl_6yh2YWz1DxgdvUZdkxeq7otF21ag READY.

28 octobre 2026. Le porteur demande une application plus utile au cabinet, un en-tête et un logo plus compacts, des textes directs et des graphiques utiles. Cette version remplace le grand bandeau promotionnel de l’accueil applicatif par une vue de travail.

## Fonctions livrées

- En-tête de 56 px, navigation latérale de 232 px et symbole de logo de 28 px. Styles limités à l’application ; le héros public approuvé reste inchangé.
- Quatre indicateurs calculés sur l’état accessible : dossiers, fiches à relire (ou consultables pour le repreneur), points ouverts et actions non terminées.
- File de priorités avec catégories, recherche par dossier/consigne/personne et chargement des éléments suivants. Les fiches ouvrent leur dialogue, les points ouvrent leur dossier et les actions ouvrent directement la checklist.
- Priorisation des sources invalidées, des échéances dépassées, des relectures puis des autres points/actions. Une échéance du jour n’est pas considérée en retard. Les éléments sans date sont conservés.
- Répartition actuelle des fiches : validées, à relire, source à vérifier. Aucune tendance historique n’est inventée.
- Échéances des passations actives, triées par date. Campagnes transmises ou archivées exclues.
- Tableau de suivi par dossier, avec rubriques couvertes, nombre de fiches validées et points ouverts. Une rubrique est couverte si au moins une fiche publiée et non invalidée correspond à l’une des six catégories d’entretien. Plusieurs fiches dans une même catégorie ne multiplient pas la couverture. Ce compteur ne déclare pas une passation prête.
- Textes concrets dans la navigation, les passations, la bibliothèque, la recherche, les formulaires et le démarrage guidé. Suppression du bloc de slogans latéral et du bandeau décoratif du tableau de bord.

## Données et permissions

dashboard-model.ts dérive les indicateurs de State déjà filtré par le serveur (ou du cabinet fictif en démonstration). Aucun nouvel endpoint, droit ou accès à la base n’est ajouté. Les fiches invalidées sont exclues des fiches valides et des rubriques couvertes ; elles réapparaissent dans les relectures pour les rôles de rédaction. Les données rattachées à un dossier absent du périmètre reçu ne sont pas agrégées. Le repreneur n’a ni file de validation, ni bouton de création de passation, ni notification de relecture ; ses fiches consultables sont validées et non invalidées. La protection et la validation côté serveur existantes restent applicables.

Les chiffres de démonstration ne sont pas des résultats clients. Aucun gain de temps, revenu ou profit n’est calculé ou affiché dans ce tableau de bord. Aucun paiement, domaine, abonnement ou détail légal différé n’est activé.

## Vérification

Sept tests ciblés vérifient les sources invalidées, les catégories distinctes, les échéances du jour, les éléments sans date, le repreneur, les dossiers hors périmètre, les tâches terminées, les campagnes closes et les données vides. Tous passent. Compilation TypeScript/Vite et recherche de secrets effectuées.

Contrôles navigateur locaux : filtres des points (3 résultats), recherche Atelier (1 résultat), ouverture du bon dossier ; une action cochée fait passer le compteur des actions de reprise de 3 à 2 ; une entrée de reprise ouvre directement l’onglet checklist ; une fiche de la file ouvre son dialogue et ses sources. Le profil fictif Thomas ne voit que 3 dossiers et 5 fiches consultables, sans commande de validation. Le changement de module réinitialise le filtre de la vue comme prévu.

Tailles 320 × 780, 390 × 844, 768 × 1024, 1280 × 720 et 1440 × 900 contrôlées sans débordement horizontal. En-tête mesuré à 56 px et symbole à 28 px dans les cinq formats. Menu mobile ouvert puis refermé par navigation vers les dossiers. Aucune erreur console observée pendant ces contrôles. L’assertion immédiate de l’outil sur une checkbox asynchrone a expiré avant le retour de l’API ; la capture d’état suivante et le compteur ont confirmé l’enregistrement. Pas de relance des tests backend non concernés.

## Suite du produit

Valider les priorités métier avec un cabinet : préparation d’un départ, remplacement temporaire et reprise d’un portefeuille. Mesurer les points encore manquants à la reprise et l’utilité des réponses sourcées. Les prochaines fonctions doivent découler de ces essais ; une nouvelle courbe décorative ne remplace pas une donnée disponible.

Le pilote réel conserve ses prérequis : contrats/confidentialité/conservation IA, exploitation et alertes, récupération, domaine et authentification de production, hébergement adapté à l’usage commercial. L’ouverture aux données réelles reste désactivée ; les éléments différés du porteur sont conservés. Voir PILOTE_REEL.md et DECISIONS_PORTEUR.md.

Réimporter TACIVORA_SOURCE_v0.12.zip et TACIVORA_SPECIFICATION_PRODUIT_v1.12.md pour poursuivre. Voir TACIVORA_VERIFICATION_v0.12.json pour les preuves de publication et de contrôle public.


## Verification de publication

Apres reconnexion au compte Vercel et verification du projet existant, le premier deploiement chargeait le code mais omettait la feuille CSS propre a AccountApp. La branche conditionnelle de lazy() dans main.tsx produisait une liste de prechargement commune incomplete. Les deux imports paresseux ont ete separes. La version compilee sur le port 5174 puis la version publique confirment le chargement de la feuille AccountApp, une barre de 56 px, un logo de 28 px et les indicateurs en grille. Le deploiement final READY est dpl_6yh2YWz1DxgdvUZdkxeq7otF21ag.

Controles publics : filtre points ouverts (3 resultats), recherche Atelier (1 resultat), ouverture du bon dossier, acces direct a la checklist et affichage a 390 x 844 sans debordement. Les six cartes de la page publique sont preservees. API health 200, etat sans connexion 401, donnees reelles toujours desactivees. Les captures publiques sont Tacivora-v012-public-desktop.jpg et Tacivora-v012-public-mobile.jpg.

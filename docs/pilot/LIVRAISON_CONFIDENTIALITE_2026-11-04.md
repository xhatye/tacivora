# Livraison confidentialité, contact et exploitation — 4 novembre 2026

## État publié

Déploiement final : dpl_A31jcQ8ooBXENvc2AjJE92w91MJ7, READY et promu sur https://www.tacivora.com. Déploiement précédent conservé pour retour arrière : dpl_HkDsuFidS4JhSD2iHPqNZnNo8wWX.

- Contact : https://www.tacivora.com/contact avec tacivora@protonmail.com, liens d’assistance et de droits. Boutons mailto, pas de message automatiquement envoyé.
- Notice : https://www.tacivora.com/confidentialite, finalités, bases, droits, destinataires, transferts, cookies essentiels, IA et conservation. Information ajoutée à l’inscription et dans les paramètres.
- Sécurité : https://www.tacivora.com/securite, surveillance et restauration mises à jour. Liens du pied de page corrigés pour revenir aux bonnes sections de l’accueil.
- Nettoyage des anciens compteurs après une sauvegarde réussie ; garde de sept jours après expiration. Invitations et journal restent nettoyés après aperçu et confirmation par l’administration, sans suppression des données métier.
- Aucun changement de tarif, paiement ou autorisation de dossier réel.

## Vérifications

| Contrôle | Résultat observé |
| --- | --- |
| Compilation TypeScript, serveur et Vite | Réussie localement et sur Vercel |
| Suite complète après changements applicatifs | 106 tests réussis, aucun échec ni test ignoré |
| Récupération portable ajoutée ensuite | 2 tests réussis : authentification, altération, phrase erronée, déchiffrement d’une copie fictive sans DPAPI et absence de secret dans le résultat |
| Secrets dans le client | Aucun trouvé, 49 fichiers et 14 variables secrètes contrôlés |
| Santé publique | HTTP 200, stockage partagé, Clerk, realDataAllowed=false |
| État privé sans session | HTTP 401 ; réponses API no-store |
| Moniteur privé | HTTP 200 avec secret distinct, sans données métier |
| Contrôles Checkly extérieurs | 2 réussites depuis Francfort, toutes les 15 minutes |
| Acheminement des alertes | Échec reçu à 18:26 UTC puis rétablissement reçu à 18:34 UTC, boîte Proton authentifiée et destinataire vérifiés |
| Copie quotidienne / restauration temporaire | Copie fraîche vérifiée à 18:41 UTC après activation de la purge limitée |
| Reprise applicative complète | Exercice isolé du 4 novembre à 18:17 UTC, redémarrage API et contrôles d’accès, aucune donnée de production modifiée |
| Pages publiques | Texte et liens vérifiés sur la version publiée ; rendu desktop inspecté. Contact et notice contrôlés à largeur mobile effective 433 px, sans débordement horizontal (contenu 416 px). La capture mobile a échoué dans l’outil ; aucune validation visuelle sur un téléphone physique annoncée |
| Rapport connecté de préparation | 5/8 observé le 4 novembre à 19:47 heure de Paris : domaine, Clerk production, copie, reprise et alertes renseignés ; hébergement, accords et parcours du cabinet pilote restent à finaliser |

Le rapport connecté est l’autorité sur la configuration de production. Les téléchargements Vercel laissent les variables sensibles vides ; un rapport lancé avec un environnement local de développement n’est pas une preuve de panne en production. Les preuves de chaque contrôle ont leur date, sans renouveler artificiellement les autres.

## Livrables et limites

Le [dossier principal](DOSSIER_CONFIDENTIALITE.md) relie registre, conservation, accord article 28, procédures droits/incidents, prestataires, monitoring et reprise. Les documents sont des projets opérationnels, pas des accords signés.

Le kit de récupération portable est prêt : création avec phrase masquée et vérification indépendante. La phrase et la copie hors appareil doivent être réalisées par l’exploitant, puis contrôlées ; aucune clé n’est publiée et aucune récupération hors appareil n’est marquée faite.

L’identité et l’adresse de l’exploitant restent inconnues. Elles sont aussi nécessaires pour compléter l’information sur les comptes d’essai réels. Les accords du cabinet, durées finales, garanties des fournisseurs et des transferts ne sont pas validés. Le filtre zéro conservation IA reste indisponible. Vercel Hobby reste non commercial ; aucun forfait payant n’a été activé. L’usage des dossiers réels reste fermé.

Paiements, facturation, nouveaux développements produit, acquisition et référencement restent différés selon la demande du porteur.

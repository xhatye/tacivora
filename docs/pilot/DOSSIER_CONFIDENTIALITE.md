# Tacivora — dossier de confidentialité et d’exploitation

État du 4 novembre 2026. Contact public : **contact@tacivora.com**.

## Utilisation de ce dossier

Ce dossier rassemble les documents et contrôles nécessaires pour préparer un pilote. Il ne constitue pas une certification RGPD ni un contrat signé. Les comptes d’essai contiennent de véritables adresses e-mail : leurs données personnelles restent concernées par le RGPD, même lorsque les dossiers sont fictifs.

L’identité et l’adresse de l’exploitant n’ont pas été fournies. Aucun détail privé d’une capture n’est réutilisé. Ces renseignements doivent être définis et la notice complétée pour les traitements actuels ; le blocage des dossiers réels reste maintenu.

| Document | Usage |
| --- | --- |
| [Registre des traitements](REGISTRE_TRAITEMENTS.md) | Cartographie des finalités, données, destinataires et durées |
| [Projet d’annexe de sous-traitance](ACCORD_SOUS_TRAITANCE.md) | Accord entre le cabinet et l’exploitant identifié, à compléter et approuver |
| [Droits et incidents](DROITS_ET_INCIDENTS.md) | Procédures opérationnelles et modèles de suivi minimaux |
| [Conservation](CONSERVATION.md) | Fonctionnement technique et décisions à prendre |
| [Prestataires](../CONFIDENTIALITE_PRESTATAIRES.md) | Sources officielles, transferts et vérifications contractuelles |
| [Surveillance](SURVEILLANCE_GRATUITE.md) | Contrôles Checkly, destinataire et limites du forfait gratuit |
| [Reprise et accès](REPRISE_ET_ACCES.md) | Restauration testée et sauvegarde des accès à organiser |

## Déjà mis en place

- Notice publique enrichie, liens à l’inscription et dans les paramètres, contact direct par e-mail pour l’assistance et les droits.
- Comptes individuels, permissions vérifiées sur le serveur et par dossier, export et effacement réservés à l’administration avec confirmation et connexion récente.
- IA facultative, désactivée par défaut dans le cabinet ; essais fictifs uniquement. Réponses sourcées, validation par une autre personne et refus d’accès hors dossier conservés.
- Nettoyage des invitations et journaux accessible après aperçu et confirmation ; purge des anciens compteurs après une sauvegarde réussie. Les contenus métier ne sont pas purgés par ces opérations.
- Copies privées chiffrées, relecture distante et essai de restauration avant confirmation d’une sauvegarde. Une copie locale chiffrée distincte est disponible.
- Exercice de reprise complet du 4 novembre : nouvelle base isolée, redémarrage de l’application, contrôle des accès et écritures, suppression des seuls essais. Aucune donnée de production modifiée par l’exercice.

## Conditions qui restent à remplir

1. Identifier l’exploitant et son adresse, compléter les mentions publiques et nommer le responsable opérationnel. Le contact e-mail seul ne suffit pas.
2. Compléter et accepter les accords applicables aux comptes et au cabinet pilote ; fixer les durées réelles et examiner les transferts. La présence de conditions publiques ne prouve pas leur applicabilité à chaque compte.
3. Garder les données réelles hors IA tant que la route fournisseur et les conditions de conservation ne conviennent pas. Le filtre zéro conservation n’est pas disponible sur l’offre actuelle.
4. Choisir un hébergement autorisant l’usage commercial. Vercel Hobby demeure réservé à un usage personnel non commercial ; aucune offre payante n’a été activée.
5. Conserver hors de cet ordinateur les moyens de récupération des comptes et de la clé de sauvegarde, puis tester cette récupération. La capsule DPAPI locale n’est pas une solution en cas de perte de l’ordinateur.
6. Réaliser le parcours final avec un cabinet pilote et consigner l’accord de ses responsables. Les tests fictifs à deux comptes ne valent pas validation par un client réel.

**Le code continue de renvoyer `realDataAllowed=false`.** Les paiements, la facturation, l’acquisition et les autres développements différés restent hors de cette livraison.

## Sources de référence

- [CNIL — responsabilité, sous-traitance, registre et sécurité](https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4).
- [CNIL — durées de conservation](https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees).
- [Vercel — limites du forfait Hobby](https://vercel.com/docs/plans/hobby).

Les preuves techniques datées sont consignées dans le rapport de livraison associé. Une preuve ancienne ou une configuration qui change doit être revue avant de s’y fier.

# Microsoft 365 — activation du connecteur préparé

Statut : code et tests simulés disponibles ; aucune installation Microsoft de cabinet autorisée au 28 octobre 2026. Ne pas confondre ce statut avec une connexion en production.

## Périmètre prévu

Un responsable synchronise un dossier SharePoint / OneDrive depuis les sources du dossier client. Le connecteur lit les fichiers et importe leur texte, sans modifier Microsoft. Il ne lit pas les e-mails, agendas ou autres dossiers. Il ne réutilise jamais l’installation d’un autre cabinet en secours.

## Préparation avec le cabinet pilote

1. L’administrateur choisit un dossier de test ne contenant que des documents fictifs et approuve le périmètre de lecture. Faire vérifier les conditions du prestataire avant toute acceptation au nom du cabinet.
2. Configurer une connexion Microsoft dans Vercel Connect pour le projet Tacivora existant, sans offre payante ni augmentation de quota. Utiliser une installation dédiée au périmètre approuvé. Le serveur appelle `getToken` avec le nom du connecteur, le sujet application et l’`installationId` explicitement enregistré. Ne jamais utiliser le compte personnel du porteur comme source commune à des cabinets.
3. Limiter les autorisations Microsoft à `Files.SelectedOperations.Selected`, avec attribution de ressource au dossier choisi et rôle `read`, selon les capacités du tenant et la documentation Microsoft. Faire vérifier le périmètre effectif par l’administrateur. Refuser une demande générique de `Files.Read.All` ou une autorisation d’écriture non nécessaire.
4. Un opérateur autorisé renseigne la variable serveur `TACIVORA_M365_FOLDERS` avec une liste de correspondances, sans jeton d’accès. Ne pas saisir ces identifiants dans un formulaire public ni les exposer au navigateur.

```json
[
  {
    "tenantId": "ID_INTERNE_CABINET",
    "clientId": "ID_INTERNE_DOSSIER",
    "connector": "microsoft/NOM_CONFIGURE",
    "installationId": "INSTALLATION_DEDIEE",
    "driveId": "DRIVE_AUTORISE",
    "folderId": "DOSSIER_AUTORISE",
    "displayName": "Procédures fictives du cabinet",
    "enabled": true,
    "fictionalOnly": true
  }
]
```

5. Redéployer, vérifier l’étiquette du dossier côté sources puis synchroniser. Contrôler les textes importés, les formats ignorés et les droits depuis un second cabinet fictif. Modifier puis retirer un fichier de test et vérifier l’invalidation des fiches liées. Vérifier aussi une révocation Microsoft avant de conclure l’activation.
6. Révoquer l’installation ou désactiver la correspondance pour interrompre les lectures. L’absence de correspondance serveur désactive le bouton de synchronisation.

La vérification de configuration et des droits est répétée après téléchargement avant toute écriture. Les eTags sont relus pour refuser un fichier modifié pendant sa lecture. Le jeton Graph n’est pas transmis à l’URL de téléchargement SharePoint. Les raccourcis externes ne sont pas suivis. Si l’autorisation, le format, la taille ou le quota échoue, aucun lot partiel n’est enregistré.

## Limites

Lecture à la demande seulement, pas de surveillance continue. 1 Mo/document, 20 documents, 100 éléments parcourus, trois sous-niveaux, 50 pages/PDF. Aucun OCR ni antivirus. Les sources restent des données fictives pour cette version. Le serveur limite les demandes de jeton à 200/mois ; vérifier également les conditions et quotas inclus du compte avant l’installation réelle.

## Documentation de référence

- [Permissions Microsoft Selected](https://learn.microsoft.com/en-us/graph/permissions-selected-overview)
- [Contenu d’un fichier Microsoft Graph](https://learn.microsoft.com/en-us/graph/api/driveitem-get-content)
- [Vercel Connect](https://vercel.com/docs/vercel-connect)

Ces liens décrivent des possibilités techniques ; ils ne prouvent pas l’accord d’un cabinet ni la conformité du traitement de ses documents réels.

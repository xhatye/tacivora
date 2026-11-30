# Configuration des connexions Tacivora

## Connexion depuis le dossier

Dans **Dossier → Documents de référence → Connecteurs du dossier**, le responsable peut autoriser Microsoft, Gmail ou Pennylane, choisir le périmètre, lancer une lecture et déconnecter le compte. Les accès sont chiffrés en AES-256-GCM dans la base privée, liés au cabinet et au dossier ; ils ne sont jamais renvoyés dans l’état de l’interface. Le retrait bloque les prochaines lectures et conserve les sources déjà importées. Il ne révoque pas les consentements chez le fournisseur : cela se fait dans les paramètres du compte externe.

Secrets serveur nécessaires :

- `TACIVORA_CONNECTION_KEY` : 32 octets aléatoires, encodés en base64. Ne jamais remplacer une clé existante sans migration des accès chiffrés. Conserver cette clé dans le gestionnaire de secrets et dans le plan de reprise du serveur.
- `TACIVORA_MICROSOFT_CLIENT_ID` et `TACIVORA_MICROSOFT_CLIENT_SECRET` : application Web Entra, comptes de tous les annuaires et comptes Microsoft personnels pour OneDrive. SharePoint utilise le point d’accès professionnel `organizations`.
- `TACIVORA_GOOGLE_CLIENT_ID` et `TACIVORA_GOOGLE_CLIENT_SECRET` : client Google Web distinct de la connexion Clerk, avec le retour `https://www.tacivora.com/espace`.
- `TACIVORA_PENNYLANE_CLIENT_ID` et `TACIVORA_PENNYLANE_CLIENT_SECRET` : application OAuth enregistrée auprès de Pennylane. Leur accord partenaire reste nécessaire ; le code seul ne crée pas cette application.
- `APP_ORIGIN=https://www.tacivora.com` : URI Web de retour exacte à enregistrer chez chaque fournisseur : `https://www.tacivora.com/espace`.

Microsoft demande `offline_access` et `Files.Read` pour OneDrive, `Files.Read.All` et `Sites.Read.All` pour SharePoint. Ces droits de consentement peuvent couvrir davantage de fichiers que le périmètre ensuite choisi dans Tacivora. Le serveur limite ses imports à ce dossier et ne suit pas les raccourcis externes. L’administrateur du cabinet peut devoir approuver le consentement SharePoint.

Les codes de retour sont liés au membre, au cabinet, à une valeur aléatoire à usage unique et à une expiration de dix minutes. Microsoft utilise PKCE. Les accès OAuth expirés sont renouvelés dans la transaction sérialisée du cabinet pour éviter les renouvellements Pennylane concurrents. Une modification ou une déconnexion pendant la lecture empêche son enregistrement.

**Pennylane sans application partenaire** : le cabinet peut saisir une clé API société, son identifiant et accorder `supplier_invoices:readonly` (ainsi que l’accès `/me` si requis par son type de jeton). Le serveur vérifie `/me`, exige que la société retournée corresponde et teste la lecture d’une facture avant d’enregistrer la clé. Un jeton sans société identifiable est refusé. Utiliser un compte de test, pas un parcours d’ouverture de compte ou de dépôt de capital.

**Hébergement actuel Supabase** : le téléchargement automatique Microsoft importe TXT et Markdown. Les autres formats sont signalés comme fichiers à joindre manuellement avec l’import du navigateur. Le traitement PDF/DOCX serveur n’est pas disponible dans cette fonction ; le lecteur local peut les prendre en charge. Pennylane importe des instantanés textuels des factures, sans PDF.

La démo publique reste simulée et ne collecte aucune clé. Depuis le 29 novembre 2026, les dossiers réels des cabinets éligibles disposent aussi des connecteurs après acceptation par un administrateur de l’annexe dans **Paramètres du cabinet → IA & connecteurs**. Le serveur vérifie les droits du cabinet et cette autorisation avant chaque lecture et avant son enregistrement. Les dossiers sans classification restent bloqués. L’application OAuth Pennylane reste à enregistrer ; la présence des boutons n’est pas une preuve d’autorisation externe.

### Configuration Microsoft vérifiée le 29 novembre 2026

L’application **Tacivora**, identifiant public `55078873-ff08-4ec9-8f22-e5adca12780e`, est enregistrée pour les comptes professionnels et personnels, avec un retour Web `https://www.tacivora.com/espace`. Microsoft refuse une chaîne de requête dans ce retour pour cette audience. Le logiciel détecte le code et la valeur `state` puis vérifie l’autorisation à usage unique côté serveur avant de stocker un accès.

Le client et son secret ont été enregistrés directement dans les secrets Supabase de `tacivora-api`, sans fichier local contenant la clé. Le secret expire le **28 mai 2027** et doit être renouvelé avant cette date. Le site et le serveur corrigés sont publiés ; les tests automatisés de connexion passent. Le consentement utilisateur, le choix d’un dossier Microsoft et une première lecture avec un compte externe restent à effectuer. L’enregistrement de l’application ne constitue pas cette validation de bout en bout. Les annuaires clients peuvent demander l’approbation d’un administrateur pour une application sans éditeur vérifié.

### Gmail vérifié le 29 novembre 2026

Le client Google « Tacivora Gmail — lecture seule » et son retour Web sont configurés. Son secret est enregistré directement dans Supabase, sans fichier local. L’autorisation réelle du compte choisi par le porteur a abouti et l’accès renouvelable est chiffré dans le dossier fictif approuvé. Le libellé vide « Tacivora — test fictif » a été créé après accord du porteur, sélectionné dans Tacivora et relu avec succès. Le résultat réel est de zéro message, conforme au libellé vide ; aucun message privé n’a été importé. Le traitement de messages non vides, leur contrôle de libellé et la déduplication sont vérifiés par les tests automatisés avec fournisseur simulé, et ne constituent pas une lecture réelle de messages.

Le flux demande seulement `gmail.readonly`, avec accès hors ligne, état à usage unique lié au membre et PKCE. Google accorde un droit de lecture de la boîte entière ; Tacivora limite ses imports au libellé personnel choisi et vérifie que chaque message y appartient encore. Les libellés système ne sont pas proposés. Au plus vingt messages textuels sont importés par lecture, sans pièces jointes. Aucun droit d’envoi, modification ou suppression n’est demandé. L’application reste à faire valider par Google pour retirer son avertissement.

Les dossiers anciens sans `dataScope` explicite restent bloqués. Ne pas les classer automatiquement comme fictifs. Le dossier « Atelier Démo — test du parcours » a été classé fictif après accord explicite du porteur. Les erreurs de chargement des connexions sont désormais conservées et affichées, au lieu de présenter à tort une application fournisseur non configurée. La clé de chiffrement a été remplacée après accord et vérification qu’aucun accès externe n’était enregistré. Les clés base64 de 32 octets et hexadécimales de 64 caractères sont prises en charge.

Les sections suivantes décrivent le mode de configuration serveur historique, conservé pour les accès déjà préparés.

Le logiciel prépare des lectures à la demande. Aucun envoi de mail, écriture Microsoft ou paiement Pennylane. Les imports restent soumis aux accès du dossier et à la validation des fiches existante. Les accès historiques ci-dessous suivent la même autorisation du cabinet pour les dossiers réels que le parcours OAuth actuel.

## État et parcours

- Dans chaque dossier : Documents de référence → Connecteurs du dossier.
- Dans le chat : Sources et connecteurs → fournisseur → Gérer les connexions du dossier. Choisir d'abord un dossier si le chat est au niveau du cabinet.
- « À configurer » : aucune autorisation serveur complète. « Accès configuré » : configuration présente, à tester avec le compte externe. Seule une lecture réussie confirme la connexion.
- Dans la démo publique, « Essayer » ajoute un exemple fictif aux sources locales, sans accéder à un compte externe. Les sources ajoutées sont ensuite sélectionnables dans le chat.
- BOFiP : références publiques existantes dans le chat et accès au site officiel, sans identifiants.

## Configuration serveur

Définir `TACIVORA_CONNECTIONS` avec la liste ci-dessous, en remplaçant les identifiants du cabinet et des dossiers par les identifiants internes réels. Une seule entrée par fournisseur et dossier. Les noms `credentialEnv` désignent d'autres secrets serveur, jamais des variables `VITE_`.

```json
[
 {"tenantId":"CABINET_ID","clientId":"DOSSIER_ID","provider":"sharepoint","credentialEnv":"M365_CABINET","driveId":"DRIVE_ID","folderId":"FOLDER_ID"},
 {"tenantId":"CABINET_ID","clientId":"DOSSIER_ID","provider":"onedrive","credentialEnv":"M365_CABINET","driveId":"DRIVE_ID","folderId":"FOLDER_ID"},
 {"tenantId":"CABINET_ID","clientId":"DOSSIER_ID","provider":"gmail","credentialEnv":"GMAIL_CABINET","labelId":"Label_ID"},
 {"tenantId":"CABINET_ID","clientId":"DOSSIER_ID","provider":"pennylane","credentialEnv":"PENNYLANE_CABINET","companyId":"12345"}
]
```

Définir les secrets dans l'hébergement du serveur, par exemple dans les secrets de la fonction `tacivora-api` sur Supabase. Aucun secret ne doit être collé dans le chat, enregistré dans Git, dans un fichier public ou dans le navigateur. Utiliser des noms différents pour les comptes de cabinets différents.

## SharePoint et OneDrive professionnel

1. Créer une application dans Microsoft Entra pour le cabinet.
2. Autoriser la lecture Microsoft Graph des seuls sites/fichiers dédiés, avec consentement de l'administrateur et attribution explicite au site concerné lorsque des permissions sélectionnées sont utilisées.
3. Identifier le `driveId` et le `folderId` du dossier autorisé. OneDrive personnel n'est pas couvert par le flux applicatif utilisé ici.
4. Secret `M365_CABINET` : JSON avec `directoryId`, `applicationId`, `applicationSecret`.
5. Cliquer sur « Lire les documents ». Comparer le résultat avec le dossier Microsoft choisi.

Lecture TXT, Markdown, PDF et DOCX, au plus 20 fichiers compatibles / 100 éléments parcourus et trois sous-niveaux, 1 Mo par fichier. Les raccourcis externes ne sont pas suivis. Les changements de version pendant une lecture annulent cette lecture.

Documentation : [flux applicatif Microsoft](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow), [lecture des dossiers Graph](https://learn.microsoft.com/en-us/graph/api/driveitem-list-children?view=graph-rest-1.0).

## Gmail

1. Créer un projet Google Cloud, activer Gmail API et configurer l'écran de consentement OAuth.
2. Créer un client OAuth serveur et son URI de retour dans le flux d'autorisation utilisé pour obtenir les identifiants. Le logiciel utilise ensuite un refresh token préautorisé ; il ne fournit pas encore de parcours OAuth en libre-service.
3. Obtenir une autorisation hors ligne avec `https://www.googleapis.com/auth/gmail.readonly`. Suivre les exigences Google de publication et de vérification de l'application selon le type d'utilisateurs.
4. Créer un libellé Gmail exclusivement réservé au dossier. Relever son identifiant API `Label_…`, pas seulement son nom visible.
5. Secret `GMAIL_CABINET` : JSON avec `clientId`, `clientSecret`, `refreshToken`.
6. Lire les documents et vérifier qu'aucun message hors du libellé n'a été importé.

Lecture des 20 messages retournés par le fournisseur pour ce libellé. Texte MIME uniquement ; les pièces jointes ne sont pas importées automatiquement. Un message retiré du libellé pendant sa lecture est refusé. Les messages déjà importés restent dans les sources : cette lecture ne les supprime pas si le libellé change.

Documentation : [autorisation Gmail côté serveur](https://developers.google.com/workspace/gmail/api/auth/web-server), [lecture des messages](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/get).

## Pennylane

1. Déterminer l'API et le type de jeton accessibles au cabinet avec Pennylane.
2. Autoriser `supplier_invoices:readonly`. Fournir un jeton encore valide ; son renouvellement OAuth n'est pas automatisé dans cet adaptateur.
3. Relever l'identifiant numérique de la société. Avec un jeton cabinet, le serveur transmet `X-Company-Id`. Avec un jeton société, vérifier qu'il appartient bien à cette société (le fournisseur ignore ce header pour ce type de jeton).
4. Secret `PENNYLANE_CABINET` : JSON avec `accessToken`.
5. Lire les documents et comparer les factures retournées à la société attendue.

Le connecteur importe un instantané textuel des champs des 20 factures fournisseurs retournées (identifiant, numéro, date, échéance, montant, devise et état de paiement disponibles). Il ne récupère pas les PDF ni toutes les écritures comptables. Relancer la lecture met à jour les instantanés identifiés et déclenche la relecture habituelle des fiches liées lorsque leur source change.

Documentation : [choix de l'API](https://pennylane.readme.io/docs/what-apis-are-available), [factures fournisseurs v2](https://pennylane.readme.io/reference/getsupplierinvoices).

## Validation avant activation

Exécuter `node --test tests/connections.test.mjs tests/connection-routes.test.mjs` puis, avec les comptes de test autorisés : tester lecture, jeton expiré, refus de permissions, autre cabinet et autre dossier. Vérifier une seconde lecture sans doublons, une modification de source et son effet sur les fiches. Les tests simulés ne constituent pas une validation des comptes externes.

Pour retirer une connexion, supprimer son entrée et son secret du serveur. Cela bloque les prochaines lectures ; les sources déjà importées suivent leur gestion habituelle dans le dossier.

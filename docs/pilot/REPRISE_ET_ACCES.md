# Reprise applicative et récupération des accès

4 novembre 2026. Responsable et suppléant à nommer. Aucun secret ne figure dans ce document.

## Preuves réalisées

- Capsule locale vérifiée : clé de copie protégée avec Windows DPAPI, liée au profil Windows de cet ordinateur, sans affichage de clé.
- Copie privée téléchargée, déchiffrée pour vérification en mémoire, puis conservée chiffrée dans `.recovery/offline/latest.enc.json` (dossier exclu du déploiement).
- Exercice du 4 novembre à 18:17 UTC, identifiant `888f7e14d2669bd7` : restauration engagée des cinq tables applicatives dans une nouvelle base isolée, redémarrage API, intégrité et écritures après reprise, permissions lecteur et autre cabinet, refus des accès anonymes, contraintes et compteurs. Base et copie fictives retirées ensuite. Aucune donnée de production modifiée par l’exercice.
- Nouvelle copie distante avec déchiffrement et restauration temporaire vérifiés le 4 novembre à 18:41 UTC.

Cet exercice ne restaure ni les comptes Clerk ni les comptes Vercel, Supabase, Proton et Checkly. Ses quelques secondes sur un petit jeu fictif ne sont pas un RTO contractuel ni une estimation fiable pour un incident réel. La périodicité quotidienne donne un objectif de perte maximale d’environ un jour lorsque les copies fonctionnent ; ce n’est pas une garantie de RPO.

## Préparer une copie récupérable sans cet ordinateur

Le code est prêt et testé sur données fictives. L’exploitant doit encore créer sa phrase secrète, conserver le kit sur un support distinct et vérifier cette copie. Ne jamais envoyer la phrase, les codes de secours ou la clé dans le chat.

Dans PowerShell, depuis le dossier de Tacivora :

```powershell
pwsh -NoProfile -File scripts/recovery-key.ps1 -Mode OfflineBackup
pwsh -NoProfile -File scripts/recovery-key.ps1 -Mode PortableBackup
```

Le second contrôle demande une phrase de 14 caractères minimum, saisie masquée deux fois. Il crée une capsule AES-256-GCM dérivée par PBKDF2-SHA256 (600 000 tours, sel aléatoire), vérifie la clé et la copie, puis refuse d’écraser une capsule existante. La clé et la phrase ne sont pas écrites en clair dans le kit. Choisir une phrase longue et unique, la conserver dans un gestionnaire ou un emplacement physique protégé, séparé du kit.

Copier le dossier `.recovery/offline` vers un support de secours protégé **hors de cet ordinateur**, avec le code de reprise et le verrouillage des dépendances nécessaires. Ne pas placer de fichier `.env` dans le kit. Sur le support choisi, exécuter la vérification suivante avec son vrai chemin :

```powershell
pwsh -NoProfile -File scripts/verify-portable-recovery.ps1 -Directory 'X:\Tacivora-secours'
```

Le chemin ci-dessus est un exemple à remplacer. La vérification demande la phrase, déchiffre en mémoire et confirme l’intégrité sans utiliser le profil Windows d’origine ni afficher la clé. Une réussite sur ce même ordinateur ne prouve pas la récupération des comptes externes. Consigner la date, le support, son détenteur et le résultat d’un essai sur un autre environnement autorisé ; ne pas inscrire le secret dans la fiche.

Ne jamais changer la clé active pour réparer une sauvegarde illisible. Conserver les clés historiques nécessaires aux copies retenues avant toute rotation. Le kit doit être actualisé et sa restauration retestée après changement de format ou de clé.

## Accès aux prestataires

L’exploitant doit vérifier personnellement ses moyens de connexion et second facteur pour Vercel, Supabase, Clerk, Proton, Checkly et Namecheap. Ranger les codes de récupération de chaque compte séparément, sous protection, dans le gestionnaire ou support choisi ; aucun export de session de navigateur. Organiser l’accès d’un suppléant uniquement avec autorisation explicite et droits limités.

Fiche privée, sans mots de passe : service ; propriétaire du compte ; méthode de secours ; emplacement protégé ; date du dernier test ; détenteur autorisé. Ne pas attribuer un rôle administrateur à quelqu’un simplement pour remplir cette fiche.

## Décision de reprise

Geler les écritures si nécessaire ; sélectionner une copie et sa clé ; restaurer vers une cible vide explicitement isolée ; vérifier schéma, données et permissions après redémarrage ; reconstruire séparément les identités et accès prestataires ; réappliquer effacements et retraits récents ; vérifier avec deux rôles ; décider du raccordement et surveiller les nouvelles alertes. La cible active et une cible non vide sont refusées par le script de restauration.

**État : reprise applicative testée, récupération locale vérifiée ; copie et récupération hors appareil encore à effectuer par l’exploitant.** Ne pas remplacer cet état par une validation fictive dans le rapport.

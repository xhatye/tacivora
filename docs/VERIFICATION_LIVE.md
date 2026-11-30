# Vérification du site Tacivora

27 octobre 2026. URL : https://tacivora.vercel.app

- État Vercel observé : READY ; aucun domaine acheté.
- HTTP 200 pour la page, la police Mona Sans (532 968 octets) et le monogramme SVG.
- Métadonnée noindex/nofollow pour cette démonstration.
- Parcours public exécuté : entrée dans l'espace, tableau de bord, liste des dossiers, recherche documentaire, réponse avec citation, abstention sur une information absente.
- Export PDF téléchargé depuis le site : 2 pages, nom du client et procédure présents, brouillon absent lors de l'extraction de contrôle.
- Contrôle desktop : 1440 px, Mona Sans observée dans les styles calculés, aucun défilement horizontal du document.
- Contrôle mobile : tableau de bord et menu à 390 px ; vérification du flux d'entretien sur la version serveur locale, sauvegarde et réouverture observées.
- Console navigateur publique : aucune erreur observée lors du contrôle initial et du tableau de bord.
- Tests serveur : 24 réussis ; compilation TypeScript et Vite réussie ; audit npm sans vulnérabilité signalée.

Ces vérifications portent sur une version de démonstration et des données fictives. Elles ne prouvent ni une conformité RGPD, ni l'aptitude à recevoir des données réelles, ni l'absence de toute erreur.

## Livraison v0.13 — 28 octobre 2026

Déploiement final READY : dpl_Hg6fnpXEpM9a3ZUNyPNMnsqaJq12. Contrôle de santé avant promotion : HTTP 200, base partagée, comptes Clerk, realDataAllowed=false. Contrôle de l’état privé sur le déploiement v0.13 corrigé : HTTP 401 sans session. La version actuelle a été promue après ces contrôles.

Parcours sur https://tacivora.vercel.app/demo : onglet Préparer la reprise, contrôles du dossier, questions et réception visibles ; police Mona Sans, logo 28 px. Mobile 390×844 : formulaire de question contenu dans le document, largeur du document 375 px avec barre verticale (aucun débordement), puis remise à zéro du viewport. Console : aucune erreur capturée. Captures : outputs/Tacivora-v013-reprise-desktop.jpg et outputs/Tacivora-v013-reprise-mobile.jpg.

Voir PASSATION_v0.13.md pour les tests PostgreSQL, le connecteur simulé et les limites des essais IA réels. Aucun raccordement Microsoft réel ni utilisation de dossier réel n’a été effectué.

# Découverte et cohérence visuelle — 30 novembre 2026

Version publiée : https://617bff10.tacivora.pages.dev, domaine https://www.tacivora.com.
Base complète à conserver pour la prochaine intervention : `artifacts/discovery-release/site`.

- `SectionGuide` remplace le contenu principal à la première ouverture d’une rubrique. Préférence locale versionnée, isolée par cabinet, utilisateur, rôle et vue. Le bouton d’aide permet de revoir la présentation. Les liens vers un dossier ou une action précise restent directs.
- La visite guidée comporte 15 étapes pour un administrateur, dont la matrice, les sources, le partage optionnel et les paramètres. Elle contourne les écrans de découverte pendant son déroulement.
- Les thèmes utilisent désormais le bleu du logo. Le sombre utilise un fond #08090a et des surfaces #101113. Les icônes de navigation restent monochromes et sans fond.
- Les 14 pages publiques statiques chargent `brand-harmony.css` et `brand-harmony.js` : police Inter, surfaces cohérentes et gradient grainé du hero. Illustrations existantes conservées.
- Les repères de confiance décrivent HTTPS, les droits par dossier, la traçabilité et les droits RGPD. Aucune certification ISO, SOC ou RGPD n’a été ajoutée.
- Correction d’une erreur préexistante de nettoyage de `landing-matrix.js` : deux callbacks supprimés sous des noms inexistants empêchaient parfois le remontage après le rendu initial de React. Les imports sont versionnés `discovery-2`.

Vérifications : TypeScript, cinq tests ciblés API/matrice, puis `tests/discovery.browser.mjs` en local et en production. Parcours à 1440 et 390 px, dix rubriques, mémorisation, réouverture de l’aide, thèmes clair/sombre, quatre pages publiques, absence d’erreurs navigateur, montage/démontage de la matrice et visite complète. Neuf fichiers en ligne correspondent à la version préparée. L’écran de connexion canonique affiche Google et l’e-mail ; l’API protégée répond en JSON avec 401 sans session. Aucune connexion à un compte privé ni requête IA payante réalisée.

Preuves : `artifacts/discovery-qa/checks.json`, `release-live.json`, `deployment.json` et captures de contrôle. Ces captures ne remplacent pas les images de présentation marketing reportées par l’utilisateur.

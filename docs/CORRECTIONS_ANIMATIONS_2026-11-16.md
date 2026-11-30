# Transitions — 16 novembre 2026

- Visite guidée : conservation du dernier ancrage pendant le changement de page ; suppression de la position temporaire sans cible ; calcul systématique d’une coordonnée verticale (plus de bascule top/bottom). Déplacement court entre les ancrages, sans mouvement d’entrée vertical supplémentaire. Réduction des mouvements respectée.
- Le lancement manuel annule désormais le démarrage automatique différé : il ne peut plus ramener la visite à la première étape après un clic rapide.
- Accueil : la page publique pré-rendue puis remplacée par l’arbre interactif pouvait relancer l’animation CSS. Le temps écoulé de l’animation initiale est conservé dans une variable CSS sur le conteneur racine ; les délais du nouvel arbre reprennent cette horloge au lieu de redémarrer. La police publique Inter est préchargée pour réduire les changements typographiques au début de l’animation.
- Deux tests ajoutés pour le passage d’horloge, y compris une animation initiale terminée et des valeurs absentes ou invalides.
- Suite : 113 tests, 108 réussis, aucun échec, 5 tests externes ignorés. Compilation et contrôles SEO/secrets réussis.
- Contrôles locaux : transitions entre accueil/dossiers/passations ; version compilée de l’accueil avec police chargée, préchargement présent et titre visible. Aucun changement de contenu, des accès, des paiements ou du parcours métier.

Retour arrière avant ces corrections : `dpl_EvvcG7AYaHFAr6hGMwVgCqNtWg1Q`.

Publication finale : `dpl_E8x9HYX9ZDikn2fmeu2hhkt655xF`, état READY, promue sur https://www.tacivora.com/. Santé vérifiée : stockage partagé et authentification Clerk disponibles.

Vérification sur le domaine public : passage à l’étape 2 de la visite, cible surlignée et fenêtre visible avec transition top/left de 180 ms ; accueil avec titre visible, police chargée et préchargement actif. Aucune erreur console observée sur ces deux pages. Captures : `artifacts/motion-live-tour.jpg` et `artifacts/motion-live-home.jpg`. Le navigateur ne permet pas un enregistrement image par image ; les observations visuelles et les styles calculés complètent les tests d’horloge.

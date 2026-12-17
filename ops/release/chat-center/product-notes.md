# Tacivora : le chat au centre du cabinet

## Ce qu’on reprend, et ce qu’on ne copie pas

- [Dovetail : chat à côté du travail](https://dovetail.com/changelog/side-by-side-chat/) : garder le dossier visible et conserver la conversation quand on change de vue. Reprendre ce principe, sans reproduire leurs écrans.
- [Dovetail : recherche approfondie](https://dovetail.com/changelog/deep-research-mode-in-chat/) : le sélecteur documenté distingue Fast et Deep research. Il ne prouve pas que tel modèle est accessible avec tel abonnement.
- [Palantir : actions de l’ontologie](https://www.palantir.com/docs/foundry/action-types/overview) et [permissions](https://www.palantir.com/docs/foundry/action-types/permissions) : séparer les objets réels (dossier, période, passation, tâche, pièce) des actions autorisées qui les lisent ou les modifient.
- [Pennylane : dossier de travail](https://help.pennylane.com/fr/articles/18699-utiliser-le-dossier-de-travail) : ancrer les échanges, pièces et points en suspens dans un dossier et une période. La priorité pour Tacivora est de faciliter la reprise par un collègue.

## Parcours cible

1. Depuis un dossier ou une passation, ouvrir le chat avec la cible visible. Si la demande est ambiguë, choisir le dossier ou la période plutôt que les deviner. On peut continuer la même conversation à côté de la page, sans perdre ce qu’on a tapé.
2. Lire sans modifier : résumer les changements, les blocages et le travail à reprendre. Montrer les justificatifs accessibles et leur version. Un dossier ou justificatif inaccessible ne doit pas revenir dans le contexte.
3. Écrire sur demande : présenter un brouillon avec le dossier, la période, l’objet et les champs précis à modifier. Confirmer ou annuler. Au moment d’écrire, le serveur vérifie de nouveau le cabinet, l’accès, la version et l’état. Le deuxième clic ne réécrit pas le même changement. La dictée ne confirme jamais une action.
4. Démo publique : conserver le parcours fictif et signaler les simulations. Ne jamais mêler son historique, ses fichiers et ses autorisations à ceux du cabinet connecté.

## Modèles et quota

- Base : conserver le chemin existant Gemma 4 là où il est déjà configuré. Ne pas promettre une capacité illimitée. La démo ne bascule pas silencieusement sur un fournisseur réel.
- Standard et Premium : afficher uniquement les modèles effectivement disponibles à ce cabinet, sur le bon abonnement et fournisseur approuvé. Afficher nom, fournisseur et coût avant l’envoi ; aucun remplacement silencieux par un modèle plus cher.
- Le serveur, et non le navigateur, détermine les droits, réserve un plafond avant l’appel et enregistre la consommation constatée par le fournisseur. Les crédits et les abonnements ne sont pas modifiés par une simple publication d’interface.
- Aucun nouveau fournisseur ne reçoit de données client sans validation du chemin de traitement, des permissions, de la rétention et du coût.

## Ordre de mise en service

Publier d’abord le panneau et la confirmation qui sait afficher une suppression
d’échéance, puis seulement l’API qui peut la proposer. Les anciennes
sessions ne peuvent ni proposer ni confirmer une suppression sans la
capacité de prévisualisation explicite. Le retour arrière du serveur est
distinct du retour arrière de l’interface. Ces changements ne doivent ni
réutiliser des données de clients pour les tests, ni modifier les plans Stripe.

Après activation du nouveau serveur, restaurer immédiatement le **lecteur
compatible tiré de ce même serveur**, pas un ancien binaire qui ignorerait le
nouveau signal. Dans une copie dédiée du commit publié : appliquer
`git apply ops/release/chat-center/edge-reader-rollback.patch`, exécuter
`TACIVORA_RESUMPTION_AI_PROFILE=opt-in npm run build:supabase`, puis contrôler
`sha256sum --strict -c ops/release/chat-center/edge-reader-opt-in.sha256`. Cette
version bloque les suppressions d’échéance en attente, sans désactiver le brief
ni modifier les données.

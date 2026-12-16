# Évaluation du besoin de DPO et d'AIPD

Version initiale du 4 décembre 2026. Analyse fondée sur le fonctionnement inspecté et la déclaration du porteur : aucun dossier client réel à cette date. Elle doit être réexaminée avant un nouveau périmètre, pas seulement après un incident.

## DPO — article 37

Tacivora est une activité privée, pas un organisme public. Le service décrit n'effectue pas de profilage commercial, de notation des personnes ou de suivi comportemental systématique à grande échelle. Les pièces d'identité, données bancaires détaillées et catégories particulières sont exclues du périmètre documentaire contractuel ; l'exclusion écrite ne remplace pas un contrôle des usages effectifs.

**Conclusion pour la phase actuelle : aucun des motifs obligatoires n'est établi sur les éléments examinés.** Aucun DPO n'est désigné par ce document. Le suivi RGPD reste à la charge de l'exploitant. Il faut revoir cette conclusion si l'activité devient du suivi de personnes à grande échelle, ou traite à grande échelle des données sensibles/relatives aux infractions. Les personnes salariées pouvant être vulnérables dans une relation de travail, ne pas détourner Tacivora vers l'évaluation de leurs performances.

## Analyse préalable AIPD

Une absence de clients aujourd'hui ne dispense pas d'étudier un traitement prévu. Les cabinets sont responsables de leur traitement métier et déterminent avec l'assistance de Tacivora si leur usage impose une AIPD. Pour les traitements propres de Tacivora, l'exploitant conduit l'analyse.

| Critère CNIL | Comptes, contact et sécurité | Passation documentaire limitée | IA et sources croisées sur données réelles |
| --- | --- | --- | --- |
| Évaluation/scoring | Pas de profilage prévu | Pas de notation des personnes | Ne pas utiliser les réponses pour noter des personnes |
| Décision à effet légal/similaire | Pas de décision métier automatisée | Relecture humaine, pas de décision automatisée sur une personne | Ne pas automatiser de décision ayant cet effet |
| Surveillance systématique | Compteurs de protection, pas de suivi publicitaire | Journal d'actions pour la sécurité | Rechercher toute dérive vers la surveillance des salariés |
| Données sensibles/hautement personnelles | Identifiants et correspondance à minimiser | Possible selon le texte importé ; exclusion contractuelle et revue requises | Risque accru des e-mails et données financières |
| Large échelle | Pas établie | Pas établie au stade actuel | À réévaluer selon volumes, durée, périmètre et personnes |
| Croisement de données | Pas de rapprochement à des fins commerciales | Sources sélectionnées d'un même dossier ; portée à qualifier | Critère à retenir dans l'analyse des connecteurs et de la recherche croisée |
| Personnes vulnérables | Utilisateurs salariés : apprécier le contexte, sans les noter | Possibles personnes salariées ou tiers dans les contenus | Évaluer les personnes présentes dans les sources, pas seulement les utilisateurs |
| Usage innovant | Authentification standard | Traitement documentaire standard | Critère à retenir pour l'IA et ses nouveaux usages |
| Exclusion d'un droit/contrat | Contrôle d'accès au service, pas d'évaluation d'éligibilité métier | Non prévu | Non autorisé dans le périmètre décrit |

**Décision de préparation :** pas de motif de risque élevé identifié pour le seul site d'information, la gestion limitée des comptes et la correspondance, sous réserve de minimisation et de protections effectives. La passation de chaque cabinet doit être examinée selon ses contenus et personnes. Pour les usages réels combinant IA et croisement de sources, traiter l'AIPD comme une étape préalable à la mise en service : plusieurs critères sont plausibles, et les garanties d'un fournisseur ne les annulent pas. L'acceptation d'une annexe n'est pas une AIPD.

## Base d'analyse d'impact pour les usages envisagés

Finalité : permettre à un collègue habilité de retrouver une consigne, sa source et les actions, en limitant les interruptions. Données nécessaires : identifiants professionnels, consignes et extraits strictement utiles ; pas de copie générale de la comptabilité ou des boîtes e-mail. Opérations : collecte guidée, import sélectif, versionnage, revue, recherche, export et effacement. Hébergement et flux : voir `FOURNISSEURS_ET_TRANSFERTS.md`.

Nécessité/proportionnalité : utiliser d'abord les consignes sans pièces originales, limiter les dossiers attribués, sélectionner les sources, vérifier les brouillons, retirer les contenus devenus inutiles. Le cabinet documente sa base légale et informe ses collaborateurs et tiers lorsque nécessaire ; le consentement de l'administrateur à un connecteur ne vaut pas consentement de toutes les personnes contenues dans une boîte.

| Risque pour les personnes | Mesures existantes vérifiées | Point restant avant validation de l'usage réel |
| --- | --- | --- |
| Divulgation entre cabinets ou membres | Rôles/dossiers côté serveur, tests d'isolation, absence de secrets des connecteurs dans les exports | Revue des habilitations du cabinet et des comptes fournisseurs |
| Collecte excessive d'e-mails, données financières ou sensibles | Import au périmètre choisi et annexe, limites de taille, retrait de source | Vérifier les permissions exactes accordées, catégories et règles d'exclusion à l'entrée |
| Consigne erronée ou attribution inexacte par l'IA | Brouillon, sources, relecture humaine, versions et invalidation après retrait | Évaluer erreurs, recours et conséquences du cas d'usage, aucune décision automatisée sur une personne |
| Accès d'un prestataire ou transfert international | DPA publics, mesures annoncées, base Paris, copies chiffrées séparées, absence de journal de prompts dans le relais inspecté | Applicabilité au compte, pays/sous-traitants, mécanisme de transfert et mesures complémentaires |
| Perte ou réintroduction de données effacées | Copies chiffrées, restauration isolée testée, procédure de réapplication des effacements | Exercice du cabinet et suivi hors de la copie restaurée |
| Atteinte aux droits des salariés/tiers | Information, contact droits, assistance au cabinet, pas de scoring prévu | Information et consultation des personnes/représentants ou motifs documentés de non-consultation |

Cette base d'analyse n'est **pas une AIPD validée** pour des dossiers non encore connus. Le cabinet complète description, personnes/volumes, nécessité, risques et mesures puis évalue le risque résiduel. Un risque résiduel élevé exige les démarches préalables appropriées auprès de la CNIL avant le traitement concerné ; aucune acceptation de ce risque ni notification n'est simulée ici.

Sources : [CNIL — DPO obligatoire](https://cnil.fr/fr/cnil-direct/question/reglement-europeen-le-delegue-la-protection-des-donnees-cest-obligatoire), [CNIL — AIPD](https://www.cnil.fr/fr/ce-quil-faut-savoir-sur-lanalyse-dimpact-relative-la-protection-des-donnees-aipd).

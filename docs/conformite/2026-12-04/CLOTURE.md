# Critères de clôture et préparation de l'audit indépendant

| Priorité | Travail restant | Preuve nécessaire pour clôturer |
| --- | --- | --- |
| P0 | Confirmer l'exploitant et le contact | Justificatif actuel, coordonnées et validation du périmètre par l'exploitant |
| P0 | Rapprocher les fournisseurs des comptes et des flux réels | Inventaire daté, DPA applicable, transferts et analyses nécessaires, autorisations, durées et accès |
| P0 | Vérifier les protections cloud et les postes | MFA, habilitations, secrets et chiffrement effectifs ; aucune collecte de secrets dans le dossier |
| P0 | Exercices cloud isolés | Isolation multi-cabinets, accès lecteur, export, retrait, effacement, copie distante et reprise avec réapplication des effacements |
| P0 | Contrats et notices | Accord article 28 et annexe correspondant à chaque usage, reçus effectifs, notice correspondant au registre et aux services réellement actifs |
| P1 | Adopter et faire fonctionner le SMSI | Politiques approuvées, responsabilités, inventaire, objectifs, preuves datées et suivi des exceptions |
| P1 | Compléter risques et déclaration d'applicabilité | Référentiel complet utilisé, examen exhaustif des contrôles, justification des décisions et acceptation humaine des risques résiduels |
| P1 | Audit interne et revue de direction | Rapports objectifs, non-conformités traitées, vérification d'efficacité et décisions de direction |
| Externe | Certification ISO/IEC 27001 | Organisme indépendant choisi, accréditation/périmètre vérifiés, devis accepté par le porteur, audits et décision de certification |

## Questions à poser au certificateur

Communiquer le périmètre SaaS, les activités, effectifs réels, prestataires et sites de travail, l'état du SMSI et les fonctions IA/connecteurs. Demander l'édition et les amendements applicables, le programme d'audit, les justificatifs d'accréditation, les critères de préparation, le coût initial et de surveillance, les règles de communication et les modalités de correction. Ce document prépare la demande ; aucun message n'est envoyé.

## Lecture de la capture fournie

| Mention | Nature | Décision proposée |
| --- | --- | --- |
| ISO/IEC 27001:2022 | Certification du SMSI sur un périmètre déterminé | Priorité de certification ; afficher uniquement après décision et avec périmètre exact |
| ISO/IEC 42001:2023 | Management de l'IA | Complément ultérieur selon usages et demandes clients ; ne remplace pas 27001 ou le RGPD |
| SOC 2 Type 2 | Rapport d'assurance sur des contrôles et leur fonctionnement sur une période | À évaluer selon les exigences commerciales ; pas un badge gratuit ni une certification ISO |
| GDPR / RGPD | Réglementation sur les données personnelles | Appliquer et documenter ; une éventuelle certification RGPD relève d'un mécanisme reconnu et d'un périmètre évalué |
| Encrypted at rest & in transit | Caractéristique technique | Vérifier chaque stockage et chaque flux avant une formule générale ; seul le chiffrement applicatif des copies est confirmé ici dans le code/tests |
| CCPA | Réglementation californienne | Évaluer l'applicabilité selon activités et critères légaux ; pas une priorité déduite de la seule présence d'un site Web |

Sources : [ISO 42001](https://www.iso.org/standard/42001), [AICPA — rapports SOC](https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services), [California DOJ — CCPA](https://oag.ca.gov/privacy/ccpa), [CNIL — certification](https://www.cnil.fr/fr/quest-il-possible-de-faire-certifier).

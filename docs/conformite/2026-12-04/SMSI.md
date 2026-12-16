# Système de management de la sécurité — proposition à adopter

Référence : ISO/IEC 27001:2022 et amendements applicables à examiner avec l'organisme retenu. Ce document prépare le SMSI ; il ne remplace ni le texte normatif, ni sa mise en œuvre, ni une déclaration d'applicabilité exhaustive. Ne pas le présenter comme une certification du logiciel.

## Gouvernance et objectifs

Direction proposée : l'exploitant Marcus Bonnafis EI, sous réserve d'adoption écrite. Désigner un responsable sécurité opérationnel, un contact données et un suppléant apte à déclencher la reprise. Ne pas inventer une équipe, un DPO, un audit ou une permanence. Cartographier les parties intéressées : cabinets, personnes concernées, prestataires et autorités ; consigner leurs exigences et les obligations contractuelles. Examiner les enjeux internes/externes, y compris la pertinence du changement climatique dans le contexte du SMSI.

Objectifs proposés à approuver : comptes privilégiés individuels et protégés par MFA lorsque disponible ; revue mensuelle de ces accès et revue lors de tout départ ; suivi de chaque vulnérabilité critique et décision datée de traitement ; preuve de sauvegarde/reprise selon les seuils réellement supportés ; registre des incidents et demandes de droits ; formation des intervenants avant accès aux données. Mesurer chaque objectif, son propriétaire et les exceptions. RTO/RPO et délais de correction restent à convenir après exercice, sans annoncer de SLA inventé.

## Politiques opérationnelles

- Accès : moindre privilège, comptes nominatifs, interdiction du partage, validation des habilitations, retrait immédiat au départ, séparation des accès client et administration. Tester les réauthentifications et scénarios de récupération ; conserver la preuve de revue.
- Postes et secrets : inventaire des appareils, mises à jour, verrouillage et chiffrement du disque ; secrets dans les coffres dédiés, jamais dans le dépôt, les tickets ou les copies de rapports ; récupération des clés distincte des copies, exercice documenté.
- Développement : modifications revues et traçables, contrôles des dépendances, tests de frontières d'accès et environnement de vérification séparé. Aucune donnée client réelle dans les fixtures. Documenter la mise en production, le retour arrière et l'accès exceptionnel.
- Données : minimisation, classification public/interne/confidentiel, accès limité, transport sécurisé ; portée de chaque chiffrement vérifiée sur base, copies, fichiers, jetons et journaux. Ne pas généraliser le chiffrement des copies à tout le service.
- Fournisseurs : revue avant activation et lors des changements, accord adapté, examen des lieux/transferts, droits du compte et réversibilité. Évaluer leurs preuves de sécurité sans hériter de leurs certifications.
- Exploitation : surveillance effectivement active, réception d'alertes testée, sauvegardes contrôlées et restaurations en cible isolée ; aucun écrasement de production par un exercice. Appliquer les effacements intervenus depuis une copie avant reprise.
- Incidents : canal, responsable et suppléant, qualification, confinement, chronologie, notification appropriée, reprise et retour d'expérience. Protéger les preuves sans conserver indéfiniment des données inutiles.

Ces politiques sont des exigences proposées. Leur rédaction ne prouve pas que les comptes et appareils y satisfont déjà.

## Risques et applicabilité

Méthode proposée : vraisemblance 1–5 × impact 1–5 ; 15–25 prioritaire, 8–14 significatif, 1–7 à suivre. Les valeurs initiales de `RISQUES.csv` sont des hypothèses de travail, non des mesures statistiques. Le propriétaire valide chaque scénario, traitement et échéance ; le risque résiduel est évalué après preuve de mise en œuvre et accepté explicitement par une personne habilitée. Aucune acceptation automatique par seuil.

Inventorier aussi les actifs hors code : domaines, messagerie, appareils, comptes cloud, données, clés, personnes et contrats. Évaluer les risques confidentialité/intégrité/disponibilité et les obligations applicables. Pour la déclaration d'applicabilité : examiner l'ensemble de l'annexe A à partir de l'édition normative autorisée, justifier inclusions/exclusions, traitements, état et preuves. Les services externalisés doivent être examinés, pas exclus automatiquement. Ce dossier ne contient pas une fausse SoA marquée « tout conforme ».

## Audit, revue et amélioration

Programme proposé : revue des accès/indicateurs mensuelle, exercice de reprise et incidents selon criticité et changements, revue des risques/fournisseurs trimestrielle et à chaque changement majeur. Ces fréquences sont des choix proposés, pas des fréquences universelles imposées par ISO.

Avant certification : audit interne planifié couvrant le périmètre et les exigences, avec objectivité et impartialité ; compétences et indépendance à organiser pour une petite structure. Rapport de constats, causes, corrections et vérification d'efficacité. Revue de direction documentée : résultats, incidents, indicateurs, risques, fournisseurs, ressources et décisions d'amélioration. Conserver les preuves datées de fonctionnement ; ne pas créer rétroactivement des comptes rendus fictifs.

L'exploitant approuve le périmètre et les politiques, obtient l'accès au référentiel complet, puis sélectionne un organisme de certification indépendant dont l'accréditation et le périmètre sont vérifiés. Les modalités et coûts d'audit sont à obtenir par devis ; aucun engagement financier n'est pris ici.

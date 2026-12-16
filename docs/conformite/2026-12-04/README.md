# Tacivora — mise en œuvre RGPD

État au 4 décembre 2026 : corrections RGPD implémentées et API publiée en version 54. Voir le [compte rendu de mise en œuvre](MISE_EN_OEUVRE_RGPD.md) pour les publications, les tests et les limites. Aucune certification obtenue ni déclaration globale de conformité. L'utilisateur a reporté ISO 27001 : aucune demande de devis envoyée, aucun achat ni acceptation contractuelle effectué. Les documents ISO ci-dessous sont conservés comme préparation historique.

## Identité et périmètre

Exploitant renseigné d'après la capture fournie par le porteur : Marcus Bonnafis, entrepreneur individuel, SIREN 940355274, 27 rue de la Paix, 95870 Bezons, France. Ces éléments concordent avec `shared/data-agreement.json`. Les tentatives de consultation du registre public n'ont pas abouti pendant cette revue ; cette concordance n'est pas une vérification officielle de situation actuelle. Tacivora est le nom du service. Le contact juridique effectif et l'identité des titulaires des comptes fournisseurs restent à confirmer.

Périmètre proposé : développement, exploitation, assistance et protection des données de Tacivora, y compris comptes, dossiers, IA/dictée/connecteurs lorsqu'activés, sauvegardes, prestataires et postes de travail administratifs. L'hébergement sous-traité reste dans l'analyse des risques et la gestion des fournisseurs. Ce périmètre devra être adopté par l'exploitant et convenu avec le certificateur.

## Documents préparés

- [Organisation et procédures opérationnelles](EXPLOITATION_RGPD.md) : responsabilités, droits, incidents, conservation de la boîte et contrôles récurrents ; registres CSV privés prêts à utiliser.
- [Synthèse pour le porteur](SYNTHESE_PORTEUR.md) : travail réalisé, publication, preuves et point contractuel ouvert.
- [Examen des fournisseurs et transferts](FOURNISSEURS_ET_TRANSFERTS.md) : garanties publiques, configuration, pièces manquantes et demande Checkly envoyée après autorisation.
- [Analyse DPO/AIPD](EVALUATION_DPO_AIPD.md) : phase actuelle et étapes préalables aux usages IA/croisés sur des dossiers réels.
- [Mise en balance des intérêts légitimes](INTERETS_LEGITIMES.md) : comptes professionnels, protection du service et demandes d'information.

- [Vérification effective de production](VERIFICATION_PRODUCTION.md) : contrôles de la base/API publiées et tests PostgreSQL temporaires, avec limites explicites.
- [Demande concrète de certification ISO 27001](DEMANDE_CERTIFICATION_ISO27001.md) : prête à compléter avant autorisation d'envoi et devis.
- [État des preuves et écarts](ETAT_DES_PREUVES.md) : distinction code, tests, production et contrats.
- [Registre RGPD actualisé](REGISTRE_RGPD.md) : responsable de traitement et sous-traitant, flux actuels déclarés et preuves à réunir.
- [Politique et fonctionnement du SMSI](SMSI.md) : règles à adopter, risques, responsabilités, audits et revue de direction.
- [Registre initial des risques](RISQUES.csv) : traitement proposé ; aucune acceptation fictive des risques résiduels.
- [Clôture et passage à la certification](CLOTURE.md) : critères de fermeture des écarts et étapes externes.

Documents existants à intégrer : `shared/data-agreement.json`, `shared/real-features-policy.json`, `docs/pilot/DROITS_ET_INCIDENTS.md`, `docs/pilot/CONSERVATION.md`, `docs/pilot/REPRISE_ET_ACCES.md`. Les reçus d'accords déjà acceptés ne sont pas modifiés. Le registre de novembre reste un historique ; ce nouveau registre corrige sa description ancienne des prestataires.

## Conclusion de la revue

Les bases techniques sont présentes, mais les preuves d'exploitation, l'examen des contrats/transferts et le fonctionnement effectif du SMSI restent nécessaires. Le service ne doit pas afficher « certifié ISO 27001 », « certifié RGPD », « SOC 2 Type 2 » ou un logo de certification sur la base de ce dossier. Les certificats d'un hébergeur ne sont pas ceux de Tacivora.

Sources : [CNIL — sous-traitance](https://www.cnil.fr/fr/securite-gerer-la-sous-traitance), [CNIL — portée d'une certification](https://www.cnil.fr/fr/quest-il-possible-de-faire-certifier), [ISO — ISO/IEC 27001](https://www.iso.org/standard/27001).

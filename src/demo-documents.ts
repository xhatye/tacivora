const documents=[
  ['atelier-releve', 'client-atelier', 'Atelier Lumière — Relance des pièces de novembre',
    'Le relevé de novembre est classé dans « Atelier Lumière / Pièces à recevoir ». La facture fournisseur AL-042 et le justificatif de l’avoir AL-017 sont encore attendus. Julie transmet les pièces le vendredi via le portail du cabinet. Thomas vérifie ensuite que chaque règlement figure en face de sa facture dans le tableau de suivi.'],
  ['atelier-controle', 'client-atelier', 'Atelier Lumière — Compte rendu du rapprochement TVA',
    'Le premier rapprochement TVA a couvert les factures déjà reçues et leurs règlements. Les opérations AL-042 et AL-017 restent à revoir après la relance de Julie. Avant de clôturer le contrôle, noter le résultat de la vérification dans la fiche du dossier et faire relire les écarts par Léa.'],
  ['studio-projets', 'client-studio', 'Studio Boréal — Contrôle des situations de projets',
    'À la fin du mois, Camille compare le tableau d’avancement des projets à la liste des acomptes facturés. Pour le projet Horizon, vérifier que l’acompte figure dans la dernière situation approuvée. Si un écart demeure, joindre la dernière situation signée avant de demander une relecture à Léa.'],
  ['studio-cloture', 'client-studio', 'Studio Boréal — Points à reprendre en décembre',
    'La passation de décembre commence par la revue des situations de projets. Le dossier partagé « Studio Boréal / Suivi mensuel » contient la dernière synthèse. Camille transmet la liste des écarts non résolus au responsable de mission lors du point de reprise.'],
  ['maison-passation', 'client-maison', 'Maison Rivage — Note de reprise du dossier',
    'Le contact administratif de Maison Rivage doit être confirmé lors du prochain échange. Le compte rendu et les pièces déjà reçues se trouvent dans « Maison Rivage / Suivi TVA ». Consulter ce tableau avant la relance pour éviter de redemander des documents déjà reçus.'],
  ['maison-calendrier', 'client-maison', 'Maison Rivage — Vérification du calendrier TVA',
    'L’échéance TVA est à confirmer avec le chef de mission. Thomas lui transmet la dernière liste des pièces reçues et signale les écarts de rapprochement encore ouverts. Une fois la date confirmée, l’inscrire dans Reprise TVA avec la prochaine action.'],
  ['jardin-collecte', 'client-jardin', 'Les Jardins d’Alba — Procédure de collecte de fin de mois',
    'La responsable administrative dépose les justificatifs dans le portail du cabinet. Le dernier jour ouvré du mois, rapprocher la liste annoncée des pièces déposées. Nommer chaque pièce manquante et son responsable dans le suivi, puis envoyer une seule relance récapitulative.'],
  ['nova-fournisseurs', 'client-nova', 'Nova Conseil — Revue des factures fournisseurs',
    'Avant la revue mensuelle, comparer le relevé fournisseurs au journal des achats. Le contrôle porte sur le montant, la date et la présence du justificatif. En cas de doublon apparent, vérifier le numéro de facture et signaler l’écart au responsable avant toute correction.'],
];

export const demoReferenceDocuments=documents.map(([slug,client,name,text])=>({
  id:'demo-ref-'+slug,tenant:'demo-conseil',client,name,text,type:'txt',status:'ready',
  authorId:'user-camille',hash:'demo-ref-'+slug,deleted:false,version:1,
  created:'2026-11-24T10:00:00.000Z',updated:'2026-11-24T10:00:00.000Z',
}));

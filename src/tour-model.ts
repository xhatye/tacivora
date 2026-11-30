import type {Role,View} from './types.ts';

export type TourStep={
  view:View;
  target:string;
  fallback?:string;
  location:string;
  title:string;
  text:string;
  example:string;
  tab?:'home'|'calendar';
  prompts?:string[];
};

export function tourSteps(role:Role):TourStep[]{
  const isReader=role==='reader';
  const canValidate=role==='admin'||role==='manager';
  return [
    {
      view:'dashboard',
      tab:'home',
      target:'.home-search-composer textarea',
      location:'Accueil',
      title:'Commencer par une recherche',
      text:'Saisissez un nom de dossier, le titre d’une fiche ou une question. Vous pouvez aussi toucher une suggestion sous le champ pour préparer votre question.',
      example:'Thomas cherche Atelier Lumière, le dossier que Camille lui transmet.',
      prompts:['Atelier Lumière','Collecte des justificatifs','Où sont les pièces manquantes ?'],
    },
    {
      view:'clients',
      target:'.desk-client-library button.tw-td-title',
      fallback:'.desk-client-library input[type="search"]',
      location:'Dossiers clients',
      title:isReader?'Retrouver les repères du dossier':'Consigner les habitudes du client',
      text:isReader?'Cherchez le dossier par son nom. Dans la checklist de reprise, retrouvez les premières actions à faire.':'Ouvrez le dossier et complétez l’entretien guidé. Ajoutez les documents qui expliquent vos habitudes de travail et vos contrôles.',
      example:isReader?'Dans la checklist d’Atelier Lumière, Thomas retrouve le contrôle des justificatifs à effectuer chaque vendredi.':'Camille note où le client dépose ses justificatifs et qui vérifie les pièces manquantes le vendredi.',
    },
    ...(!isReader?[{
      view:'imports' as const,
      target:'[data-tour="import-documents"] button',
      location:'Importer',
      title:'Rattacher les pièces au bon dossier',
      text:'Choisissez des documents dans l’espace d’import, puis vérifiez le dossier proposé avant de confirmer l’import.',
      example:'Camille rattache le tableau de suivi des pièces au dossier Atelier Lumière.',
    }]:[]),
    ...(role==='admin'?[{
      view:'imports' as const,
      target:'[data-tour="import-tva"] button',
      location:'Importer',
      title:'Importer le portefeuille TVA',
      text:'Ouvrez « Importer un tableur TVA » dans l’espace d’import. Vérifiez les colonnes et les dossiers avant de confirmer.',
      example:'Léa reprend la liste des dossiers TVA depuis un fichier Excel.',
    }]:[]),
    {
      view:'knowledge',
      target:'.desk-sheet-library button.tw-td-title',
      fallback:'.desk-sheet-library input[type="search"]',
      location:'Bibliothèque de fiches',
      title:'Retrouver une consigne et sa source',
      text:'Filtrez les fiches par dossier. Ouvrez la consigne, puis consultez le document ou l’entretien qui l’explique.',
      example:'La fiche « Collecte des justificatifs » explique où trouver les pièces d’Atelier Lumière.',
    },
    ...(canValidate?[{
      view:'review' as const,
      target:'.desk-sheet-library button.tw-td-title',
      location:'À valider',
      title:'Vérifier avant de transmettre',
      text:'Ouvrez une fiche à relire et comparez-la à sa source. Un autre membre autorisé la valide avant que le repreneur puisse l’utiliser.',
      example:'Léa vérifie la consigne de Camille dans l’entretien, puis valide la fiche pour Thomas.',
    }]:[]),
    {
      view:'assistant',
      target:'.chat-compose-field textarea',
      location:'Chat',
      title:'Poser une question et vérifier la réponse',
      text:'Saisissez votre question après avoir choisi un dossier ou tout le cabinet. Les fiches citées s’ouvrent depuis la réponse. Retrouvez vos conversations dans l’historique.',
      example:'Thomas demande où sont rangés les justificatifs d’Atelier Lumière.',
      prompts:['Où sont les justificatifs ?','Quels contrôles effectuer ?','Par quoi commencer la reprise ?'],
    },
    {
      view:'assistant',target:'[data-tour="chat-add"]',location:'Chat',
      title:'Ajouter une source à la question',
      text:'Le bouton + donne accès aux documents et aux connecteurs. Choisissez une source, puis posez votre question. Le BOFiP ouvre les références fiscales publiques.',
      example:'Thomas joint un document avant de demander la liste des pièces manquantes.',
    },
    {
      view:'campaigns',target:'[data-tour="campaign-select"]',location:'Passations',
      title:'Voir où en est la passation',
      text:'Choisissez la passation dans le menu. Chaque ligne ouvre le détail du dossier, avec son responsable et la prochaine action.',
      example:'Léa repère les dossiers qui restent à préparer avant la transmission.',
    },
    {
      view:'vat',target:'.vd-list .vd-row',location:'Reprise TVA',
      title:'Vérifier la prochaine échéance TVA',
      text:'Ouvrez un dossier TVA pour retrouver le responsable, la date et les pièces manquantes.',
      example:'Thomas vérifie les pièces à obtenir pour Atelier Lumière avant la déclaration.',
    },
    {
      view:'matrix',target:'.mx-actions',fallback:'.mx-workspace',location:'Matrice',
      title:'Comparer plusieurs dossiers',
      text:'Ajoutez des dossiers ou des documents en lignes, puis choisissez un modèle. Personnalisez les colonnes et la densité de lecture selon le travail à préparer.',
      example:'Comparez les contacts, les pièces manquantes et les prochaines actions de vos dossiers.',
    },
    {
      view:'matrix',target:'.mx-options',fallback:'.mx-workspace',location:'Matrice',
      title:'Vérifier et partager les résultats',
      text:'Après l’analyse, ouvrez les sources d’une cellule et marquez-la comme vérifiée. L’enregistrement conserve l’auteur des modifications. Le partage est optionnel et reste limité aux membres autorisés sur tous les dossiers concernés.',
      example:'Enregistrez votre matrice pour la reprendre avec les membres habilités du cabinet.',
    },
    ...(role==='admin'?[{
      view:'settings' as const,target:'.workspace-icon-settings',fallback:'.page-heading',location:'Paramètres du cabinet',
      title:'Personnaliser le cabinet et ses accès',
      text:'Choisissez un logo ou importez le vôtre. Retrouvez ensuite les membres, les droits par dossier, les connecteurs et le suivi de l’usage de l’IA.',
      example:'Attribuez à chaque membre les dossiers et les actions qui le concernent.',
    }]:[]),
    {
      view:'dashboard',tab:'calendar',target:'.cabinet-calendar button[data-has-deadlines]',fallback:'.cabinet-calendar button[aria-current="date"]',location:'Calendrier',
      title:'Planifier le travail restant',
      text:'Choisissez une date pour afficher les échéances du jour. Les jours qui en contiennent sont marqués d’un point.',
      example:'Léa ouvre la reprise TVA depuis le jour de son échéance.',
    },
    {
      view:'dashboard',
      tab:'home',
      target:'.home-search .search-scope-trigger',
      location:'Accueil',
      title:isReader?'Ouvrez votre premier dossier':'Préparez votre premier dossier',
      text:isReader?'Choisissez le dossier qui vous est confié pour le retrouver plus vite dans le chat. Vous pouvez aussi ouvrir la liste de vos dossiers.':'Choisissez le dossier sur lequel concentrer vos premières recherches, puis ouvrez ses fiches pour faire le point.',
      example:'Vous pouvez relancer la visite depuis le menu « Visite guidée ».',
    },
  ];
}

export function tourStorageKey(userId:string,tenantId:string,role:Role,demo:boolean){
  return `tacivora:tour:v1:${demo?'demo':'cabinet'}:${tenantId}:${userId}:${role}`;
}

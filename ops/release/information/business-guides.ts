import {publicCapabilities} from '../../../shared/public-capabilities.mjs';

export const auditGuides=[
 {slug:'modele-fiche-passation',title:'Modèle de fiche de passation en cabinet comptable',intro:'Une fiche doit permettre au repreneur d’effectuer sa première action et de retrouver la preuve sur laquelle elle repose.',sections:[
  ['Renseignez le contexte','Indiquez le dossier, la mission, les interlocuteurs et la date de mise à jour. Pour chaque tâche, consignez le responsable, la prochaine échéance et la source.'],
  ['Testez la fiche avec le repreneur','Demandez à un collègue de retrouver une pièce, de nommer la prochaine relance et d’expliquer le contrôle à effectuer. Reprenez uniquement les points qui restent ambigus.']]},
 {slug:'reprise-portefeuille-tva',title:'Reprendre un portefeuille TVA après un départ',intro:'Séparez ce qui doit être contrôlé immédiatement de ce qui relève de la documentation à long terme.',sections:[
  ['Priorisez par échéance','Recensez les dossiers, les échéances confirmées par le cabinet, les pièces attendues et les contrôles qui restent ouverts. Attribuez chaque action à une personne.'],
  ['Vérifiez les sources','Pour chaque exception, indiquez où retrouver la note de revue et qui peut l’expliquer. Conservez un point ouvert si la règle ou l’échéance doit être confirmée.']]},
 {slug:'reprise-portefeuille-rachat-cabinet',title:'Intégrer un portefeuille après le rachat d’un cabinet',intro:'Le rapprochement doit transmettre les habitudes et exceptions autant que les fichiers et les accès.',sections:[
  ['Délimitez les dossiers à reprendre','Séparez les échéances proches, les contrôles délicats et les interlocuteurs à connaître. Désignez les personnes qui transmettent, relisent et reprennent chaque groupe.'],
  ['Vérifiez le transfert','Faites exécuter un scénario simple au repreneur sur un petit groupe. Repérez les points qui dépendent encore du cabinet cédant et attribuez-les avant d’élargir le périmètre.']]},
 {slug:'documenter-facturation-electronique-client',title:'Documenter la facturation électronique de chaque client',intro:'Établissez une fiche de fonctionnement par client pour transmettre ses circuits de facturation et ses contrôles.',sections:[
  ['Décrivez les flux','Indiquez la plateforme, les flux entrants et sortants, les outils reliés, les exceptions et le circuit manuel de secours. Notez qui émet, reçoit et valide chaque flux.'],
  ['Documentez les contrôles','Précisez où consulter les rejets, qui les traite, quels accès tester et où conserver la preuve de résolution. Faites relire la fiche, puis essayez le parcours avec le repreneur.']]},
 {slug:'ia-et-relecture-en-cabinet',title:'IA et relecture en cabinet comptable',intro:'Comment la démarche Tacivora se situe par rapport aux recommandations du livre blanc IA et data de l’Ordre Paris Île-de-France.',sections:[
  ['Outil métier et test sur exemples','Le parcours couvre les passations et la reprise TVA. La démo permet de tester les étapes sur des dossiers fictifs avant de solliciter une mise en service.'],
  ['Relecture et sources','Les consignes restent reliées à leurs sources. Une autre personne vérifie la fiche avant publication. Le repreneur peut signaler les éléments à préciser.'],
  ['Confidentialité et prestataires',publicCapabilities.tools+' Le choix d’un prestataire et ses engagements contractuels doivent être vérifiés avant une ouverture plus large.']]},
 {slug:'continuite-et-export',title:'Continuité du service et export des dossiers',intro:publicCapabilities.continuity,sections:[
  ['Préparez votre export','Dans les paramètres, utilisez l’export du cabinet avec un compte administrateur. Testez la lecture des fichiers et gardez votre copie dans un espace contrôlé par votre cabinet.'],
  ['Organisez une reprise','Désignez un administrateur suppléant. Vérifiez avec lui comment récupérer les consignes, leurs sources et les tâches depuis l’export. Adressez les demandes de continuité à contact@tacivora.com.']]},
];

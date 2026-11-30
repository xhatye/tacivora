import {answerForTopic,normalizeGuideText} from './public-guide';

export type ChatHelpTopic='product'|'workflow'|'invitation'|'review';
export type ChatHelp={topic:ChatHelpTopic;variant?:'plain'|'example'|'first-step'};
const productName='(?:tacivora|tasivora|tassivora)';
const productQuestion=new RegExp(`^(?:(?:bonjour|salut) )?(?:a quoi sert|c est quoi|qu est ce que|que fait|what is|what does) (?:l outil |le logiciel )?${productName}(?: exactement| do)?$`);
const productFollowup=new RegExp(`^${productName} (?:c est quoi|a quoi ca sert|ca sert a quoi)$`);
const workflowQuestion=new RegExp(`^(?:comment fonctionne ${productName}|comment (?:ca marche|faire une passation) (?:avec|dans|sur) ${productName})$`);

export function resolveChatHelp(question:string,previous?:ChatHelp):ChatHelp|undefined{
  const text=normalizeGuideText(question);
  if(productQuestion.test(text)||productFollowup.test(text))return {topic:'product'};
  if(workflowQuestion.test(text))return {topic:'workflow'};
  if(/^(?:comment |ou puis je )(?:inviter|ajouter) (?:un|une|mon|ma|des) (?:collegue|collegues|collaborateur|collaboratrice)(?: (?:dans|sur) tacivora)?$/.test(text))return {topic:'invitation'};
  if(/^(?:qui (?:peut )?valid(?:e|er) (?:une fiche|les fiches)|comment valider une fiche dans tacivora)$/.test(text))return {topic:'review'};
  if(!previous)return;

  const followup=text.replace(/^(?:ok |d accord |mais |et |du coup )+/,'').replace(/ (?:stp|s il te plait|svp|s il vous plait)$/,'');
  const {topic,variant}=previous;
  if(/^(?:comment (?:je commence|commencer|je demarre|demarrer|je fais pour commencer)|par quoi (?:je commence|commencer)|(?:je )?fais quoi (?:maintenant|apres)|premiere etape)$/.test(followup))return {topic,variant:'first-step'};
  if(/^(?:un exemple(?: concret)?|(?:donne|montre)(?: moi)? un exemple(?: concret)?|(?:tu peux|peux tu) (?:me )?donner un exemple(?: concret)?|concretement|en pratique|par exemple)$/.test(followup))return {topic,variant:'example'};
  if(/^(?:(?:je |j |moi je )?(?:ne |n )?(?:comprends?|capte|ai compris|ai pas compris|ai rien compris)(?: pas| rien| toujours pas| pas bien| pas trop)?|c est pas clair|(?:tu peux |peux tu )?(?:reformuler|(?:m )?expliquer(?: autrement| plus simplement)?)|(?:plus simple|plus simplement|en clair|ca veut dire quoi|c est a dire|comment ca|comment ca marche))$/.test(followup)){
    return {topic,variant:variant==='plain'||variant==='first-step'?'example':'plain'};
  }
}

const explanations:Record<ChatHelpTopic,Record<NonNullable<ChatHelp['variant']>,string[]>>={
  product:{
    plain:['Imagine que tu reprends un dossier comptable. Tacivora te montre ce que ton collègue faisait, où trouver les documents et ce qu’il reste à faire.','Par exemple, ton collègue note « le client dépose ses factures dans le Drive chaque vendredi ». Une fois la consigne vérifiée, tu peux la retrouver en posant cette question dans le Chat.'],
    example:['Prenons une boulangerie fictive. La personne qui s’en occupait note où sont déposées les factures et quelles pièces manquent encore.','Quand tu reprends le dossier, tu peux demander « Où sont les factures de la boulangerie ? » et retrouver la consigne validée avec sa source.'],
    'first-step':['Ouvre un dossier fictif dans « Dossiers clients » et ajoute une consigne simple, par exemple l’endroit où retrouver les factures.','Une fois la fiche validée par un collègue habilité, pose une question dessus dans le Chat.'],
  },
  workflow:{
    plain:['La passation se fait en trois temps. Une personne explique le dossier, une autre vérifie ses consignes, puis le collègue qui reprend peut les retrouver.'],
    example:['Camille note où trouver les factures et signale les pièces manquantes. Léa vérifie la fiche. Thomas, qui reprend le dossier, peut ensuite retrouver ces informations dans le Chat.'],
    'first-step':['Ouvre « Passations », crée une passation et sélectionne un dossier fictif. Indique qui transmet le dossier, qui le reprend et qui valide les consignes.'],
  },
  invitation:{
    plain:['Un administrateur invite ton collègue par e-mail et choisit les dossiers qu’il peut consulter. Ton collègue ouvre le lien avec la même adresse.'],
    example:['Si un collègue reprend seulement un dossier, invite-le en lui donnant accès à ce dossier. Il le retrouvera après avoir accepté l’invitation.'],
    'first-step':['Dans les paramètres du cabinet, ouvre « Équipe & accès », puis « Inviter un collègue ». Renseigne son adresse, son rôle et les dossiers concernés.'],
  },
  review:{
    plain:['L’auteur prépare la fiche. Une autre personne habilitée vérifie la consigne et sa source, puis la valide. La fiche devient alors consultable dans le Chat.'],
    example:['Camille rédige une fiche sur la collecte des factures. Léa vérifie que le document joint confirme la consigne, puis valide la fiche dans « À valider ».'],
    'first-step':['Ouvre « À valider », choisis une fiche rédigée par un collègue et vérifie son contenu et ses sources avant de confirmer la validation.'],
  },
};

export function chatHelpAnswer({topic,variant}:ChatHelp){
  const {paragraphs,links}=answerForTopic(topic);
  return {paragraphs:variant?explanations[topic][variant]:paragraphs,
    links:topic==='product'?[{label:'Lire le guide de passation',href:'/aide'},...links]:links};
}

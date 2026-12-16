import type {RichCardNode} from '../shared/card-content.mjs';

export type Role='admin'|'manager'|'contributor'|'reader';
export type RecordBase={id:string;tenant:string;client:string|null;version:number;created:string;updated:string};
export type User={id:string;name:string;email?:string;role:Role;initials:string;tenant?:string;access?:string[];version?:number};
export type Client=RecordBase&{name:string;initials:string;sector:string;legal:string;owner:string;status:string;reference:string;dataScope?:'fictional'|'real'};
export type Campaign=RecordBase&{name:string;description:string;clientIds:string[];contributorId:string;readerId:string;validatorId:string;due:string;status:string;teamPending?:boolean};
export type Card=RecordBase&{title:string;category:string;content:string;richContent?:RichCardNode|null;status:string;authorId:string;author:string;validator?:string;validatorId?:string;sourceIds:string[];reviewDue?:string;publishedAt?:string;invalidated?:boolean;generated?:boolean;engine?:string;model?:string;evidence?:{id:string;quote:string}[]};
export type Source=RecordBase&{name:string;type:string;status:string;text?:string;deleted?:boolean;authorId?:string};
export type SourcePassage=RecordBase&{sourceId:string;sourceVersion:number;start:number;end:number;tags:string[];theme?:string|null;note:string;authorId:string;author:string;sourceName:string;current:boolean;excerpt:string|null};
export type Interview=RecordBase&{authorId:string;answers:Record<string,string>;followupAnswers?:Record<string,string>;templateId?:string;templateVersion?:number};
export type Task=RecordBase&{title:string;done:boolean;ownerId:string;campaignId?:string;agentRequestId?:string;
  evidence?:{id:string;version:number;kind:'source'|'card';quote:string}};
export type Point=RecordBase&{title:string;owner:string;due:string|null;status:string};
export type Citation={cardId:string;version:number;title:string;excerpt:string;sourceIds:string[]};
export type Answer=RecordBase&{question:string;answer:string;status:string;citations:Citation[];engine:string;model?:string;authorId:string;aiLimitReached?:boolean};
export type Audit=RecordBase&{actor:string;action:string;target:string;detail:string};
export type HandoverQuestion=RecordBase&{authorId:string;author:string;ownerId?:string;question:string;status:string;answer?:string};
export type VatHandover={period:string;deadline:string|null;missingDocuments:string;lastCheck:string;lastCheckDate?:string|null;watchPoint?:string;documentStatus?:'expected'|'received'|'review'|null;cardId:string|null;completed:boolean};
export type HandoverPlan=RecordBase&{campaignId:string;ownerId:string;nextAction:string;due:string|null;blocker:string;vat?:VatHandover|null};
export type State={demoAiClients?:string[];demoAiContext?:string[];handoverPlans?:HandoverPlan[];vatCovers?:VatCover[];handoverQuestions?:HandoverQuestion[];ai?:{chatModels?:import("./chat-model").ChatModel[];available:boolean;enabled:boolean;cabinetEnabled?:boolean;trialEnabled?:boolean;model:string;models:{id:string;label:string}[];mode:string;realDataEnabled?:boolean;realDataEligible?:boolean;realFeaturesPolicyHash?:string;realFeaturesVersion?:string;zeroRetention:boolean;dailyLimit:number;monthlyGlobalLimit:number};user:User;tenant:{id?:string;name:string;description:string;onboardingStep?:number};clients:Client[];campaigns:Campaign[];cards:Card[];sources:Source[];interviews:Interview[];tasks:Task[];points:Point[];questions:Answer[];members:User[];audit:Audit[];invitations:{id:string;email:string;role:string;status:string;expires:string;delivery?:string;access?:string[]}[];usage:{questions:number;generations:number};engine:string;demo:boolean;realDataAllowed:boolean;realDataAccess?:'ready'|'preparing'|'subscription-required'|'agreement-required'};
export type View='matrix'|'vat'|'imports'|'dashboard'|'campaigns'|'clients'|'knowledge'|'review'|'assistant'|'settings'|'profile';
export const BLOCKS=[{key:'context',name:'Contexte',question:'Que faut-il savoir sur ce dossier et ses interlocuteurs ?'},{key:'cycle',name:'Cycle de travail',question:'Comment se déroule le travail récurrent sur ce dossier ?'},{key:'specifics',name:'Particularités',question:'Quelles exceptions votre successeur doit-il connaître ?'},{key:'controls',name:'Contrôles',question:'Quels contrôles permettent de vérifier que tout est en ordre ?'},{key:'ongoing',name:'En cours',question:'Quels points restent ouverts et qui doit les reprendre ?'},{key:'handover',name:'Reprise',question:'Par quoi votre successeur devrait-il commencer ?'}];
export const ROLE_LABELS:Record<Role,string>={admin:'Administration',manager:'Responsable de mission',contributor:'Transmission',reader:'Reprise'};
export type VatCoverEntry = {id:string; text:string; done:boolean; author:string; at:string};
export type VatCover = RecordBase & {
  campaignId:string; planId:string; ownerId:string; replacementId:string; start:string; end:string;
  acknowledgedAt:string|null; returnedAt:string|null; entries:VatCoverEntry[];
};

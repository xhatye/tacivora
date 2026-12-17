import assert from 'node:assert/strict';

export const tenant='cabinet-fictif-r17';
export const foreign='cabinet-etranger-r17';
export const dossier='dossier-atelier-r17';
export const neighbor='dossier-voisin-r17';
export const outsider='dossier-etranger-r17';
export const primaryCampaign='passation-novembre-r17';
export const laterCampaign='passation-decembre-r17';
export const selectedPlan='plan-novembre-r17';
export const sisterPlan='plan-meme-passation-r17';
export const laterPlan='plan-decembre-r17';
export const neighborPlan='plan-voisin-r17';
export const selectedCard='fiche-novembre-r17';
export const staleCard='fiche-ancienne-novembre-r17';
export const neighborCard='fiche-interdite-autre-dossier-r17';
export const foreignCard='fiche-interdite-autre-cabinet-r17';
export const validSource='preuve-novembre-r17';
export const staleSource='preuve-ancien-indice-r17';
export const laterSource='preuve-autre-mois-r17';
export const invalidSource='preuve-brouillon-r17';
export const coverId='remplacement-novembre-r17';
export const entryId='journal-novembre-r17';
export const period='novembre 2026';
export const laterPeriod='décembre 2026';
export const today='2026-12-17';
export const confirmedAt='2026-12-09T15:22:13.000Z';
export const selectedCardTitle='Consigne TVA actuelle, dossier fictif';
export const selectedSourceTitle='Justificatif vérifiable, dossier fictif';
export const REDACT=['NE_PAS_AFFICHER','scope-etranger-r17','extrait-confidentiel'];
export const contributor={id:'titulaire-r17',tenant,name:'Camille Fictive',role:'contributor',access:[dossier],active:true};
export const reader={id:'remplacant-r17',tenant,name:'Alex Fictif',role:'reader',access:[dossier],active:true};
export const colleague={id:'autre-alex-r17',tenant,name:'Alex Fictif',role:'reader',access:[dossier,neighbor],active:true};
export const manager={id:'manager-r17',tenant,name:'Nora Fictive',role:'manager',access:[dossier],active:true};
export const scope={clientId:dossier,campaignId:primaryCampaign,planId:selectedPlan,today};
export const viaSameMonth={clientId:dossier,campaignId:primaryCampaign,planId:sisterPlan,today};
export const viaOtherMonth={clientId:dossier,campaignId:laterCampaign,planId:laterPlan,today};

export function row(id,client,fields={},ownerTenant=tenant,version=1){
 return {id,tenant:ownerTenant,client,version,created:'2026-12-02T00:00:00Z',updated:'2026-12-15T00:00:00Z',...fields};
}
const vat=(period,cardId,completed=false)=>({period,completed,cardId,documentStatus:'expected',missingDocuments:'Avoir fictif',deadline:'2026-12-20',lastCheck:'Vérification fictive'});
const plan=(id,client,campaignId,vatFields,version=1)=>row(id,client,{campaignId,ownerId:contributor.id,nextAction:'Vérifier le justificatif fictif.',due:'2026-12-20',blocker:'',vat:vatFields},tenant,version);
const source=(id,client,name,version,srcTenant=tenant,fields={})=>row(id,client,{name,status:'ready',deleted:false,text:'NE_PAS_AFFICHER_extrait-confidentiel',...fields},srcTenant,version);
const card=(id,client,title,version,cardTenant=tenant,fields={})=>row(id,client,{title,status:'published',invalidated:false,content:'NE_PAS_AFFICHER_extrait-confidentiel',...fields},cardTenant,version);
const task=(id,client,campaignId,evidence,fields={})=>row(id,client,{campaignId,title:'NE_PAS_AFFICHER_texte_de_tâche',done:false,ownerId:contributor.id,evidence,...fields});

export const oldReceipt=(overrides={})=>row('ancienne-reception-r17',dossier,{
 authorId:reader.id,author:reader.name,confirmedAt,
 snapshot:'ancienne-empreinte-dossier-et-non-pas-mois',
 answers:[{id:'pratique-fictive-r17',answer:'NE_PAS_AFFICHER_ancienne-réponse'}],
 cardVersions:[{id:selectedCard,version:4}],
 ...overrides
});
// New explicit shape to adapt if implementation chooses a separate record kind.
export const exactReceipt=(overrides={})=>oldReceipt({
 id:'confirmation-periode-r17',
 campaignId:primaryCampaign,planId:selectedPlan,period,planVersion:4,
 ...overrides
});

export function fixture({actor=reader,unfiltered=false}={}){
 const data={
  clients:[
   row(dossier,dossier,{name:'Atelier Fictif',status:'active',dataScope:'fictional'}),
   row(neighbor,neighbor,{name:'NE_PAS_AFFICHER_Autre dossier',status:'active',dataScope:'fictional'}),
   row(outsider,outsider,{name:'NE_PAS_AFFICHER_Autre cabinet',status:'active',dataScope:'fictional'},foreign),
  ],
  campaigns:[
   row(primaryCampaign,null,{name:'Relais TVA novembre',status:'revue',clientIds:[dossier,neighbor],readerId:reader.id}),
   row(laterCampaign,null,{name:'Relais TVA décembre',status:'collecte',clientIds:[dossier],readerId:reader.id}),
  ],
  'handover-plans':[
   plan(selectedPlan,dossier,primaryCampaign,vat(period,selectedCard),6),
   plan(sisterPlan,dossier,primaryCampaign,vat(period,null),2),
   plan(laterPlan,dossier,laterCampaign,vat(laterPeriod,null),2),
   plan(neighborPlan,neighbor,primaryCampaign,vat(period,neighborCard),2),
  ],
  cards:[
   card(selectedCard,dossier,selectedCardTitle,5,tenant,{sourceIds:[validSource,staleSource,invalidSource],sourceVersions:{[validSource]:3,[staleSource]:4,[invalidSource]:2}}),
   card(staleCard,dossier,'NE_PAS_AFFICHER_fiche retirée',2,tenant,{status:'archived'}),
   card(neighborCard,neighbor,'NE_PAS_AFFICHER_Fiche hors dossier',2),
   card(foreignCard,dossier,'NE_PAS_AFFICHER_Fiche hors cabinet',2,foreign),
  ],
  sources:[
   source(validSource,dossier,selectedSourceTitle,3),
   source(staleSource,dossier,'NE_PAS_AFFICHER_Preuves obsolètes',4),
   source(laterSource,dossier,'NE_PAS_AFFICHER_Preuve du mois suivant',1),
   source(invalidSource,dossier,'NE_PAS_AFFICHER_Brouillon de preuve',2,tenant,{status:'draft'}),
  ],
  tasks:[
   task('task-current-fixture',dossier,primaryCampaign,{kind:'source',id:validSource,version:3},{vatFollowUp:{coverId,entryId,planId:selectedPlan},evidenceList:[{kind:'source',id:staleSource,version:3},{kind:'source',id:invalidSource,version:2}]}),
   task('task-later-fixture',dossier,laterCampaign,{kind:'source',id:laterSource,version:1}),
   task('task-different-dossier-fixture',neighbor,primaryCampaign,{kind:'card',id:neighborCard,version:2}),
   task('task-sister-plan-fixture',dossier,primaryCampaign,{kind:'source',id:laterSource,version:1},{vatFollowUp:{coverId,entryId,planId:sisterPlan}}),
  ],
  'vat-covers':[
   row(coverId,dossier,{campaignId:primaryCampaign,planId:selectedPlan,ownerId:contributor.id,replacementId:reader.id,start:'2026-12-01',end:'2026-12-20',acknowledgedAt:confirmedAt,returnedAt:null,entries:[{id:entryId,text:'NE_PAS_AFFICHER_journal non demandé',done:false,author:'Alex Fictif',at:confirmedAt}]}),
  ],
  'handover-receipts':[],
  audit:[]
 };
 const members=[contributor,reader,colleague,manager].map(item=>structuredClone(item));
 let actorNow=structuredClone(actor), allow=true;
 const reads=[],writes=[];
 const getKind=kind=>data[kind]??[];
 const passthrough=(row,wanted)=>unfiltered||row.tenant===wanted;
 const snapshot=()=>structuredClone({data,members});
 const authorize=async(_store,user,client)=>{
  reads.push(['authorize',user.id,client.id]);
  if(!allow||user.active!==true)throw Object.assign(Error('Option indisponible pour ce dossier.'),{status:403});
 };
 const store={
  async get(id,kind,wanted){reads.push(['get',kind,id,wanted]);return structuredClone(getKind(kind).find(row=>passthrough(row,wanted)&&row.id===id)??null);},
  async list(kind,wanted){reads.push(['list',kind,wanted]);return structuredClone(getKind(kind).filter(row=>passthrough(row,wanted)));},
  async member(id,wanted){reads.push(['member',id,wanted]);return structuredClone(members.find(row=>passthrough(row,wanted)&&row.id===id&&row.active===true)??null);},
 };
 for(const method of ['put','update','remove','audit','reserve','upsert','query'])store[method]=async(...args)=>{writes.push([method,...args]);assert.fail('read-only QA: unexpected '+method);};
 return {data,members,reads,writes,authorize,store,snapshot,actor:()=>actorNow,
  setActor(value){actorNow=structuredClone(value);},setAuthorize(value){allow=value;}};
}

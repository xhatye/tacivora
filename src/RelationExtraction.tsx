import {useRef,useState} from 'react';
import {api} from './api';
import {askPublicAi} from './public-ai-client';
import AgentPlanCard from './AgentPlanCard';
import {canUseDossierAi} from './feature-access';
import {extractionDocuments,extractedTasks,extractionCurrent} from './relation-extraction';
import type {AgentAnswer,AgentDraft} from './agent-workflow';
import type {State,Card} from './types';
import type {ChatContextRef} from './chat-workspace';
type Props={embedded?:boolean;initialDocumentId?:string;onDocumentsChange?:(ids:string[])=>void;onApplied?:(ids:string[])=>void;onBusyChange?:(busy:boolean)=>void;data:State;clientId:string;onCard:(card:Card)=>void;onSource:(id:string)=>void;onSteps:()=>void;mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<unknown>};
export default function RelationExtraction({data,clientId,onCard,onSource,onSteps,mutate,embedded=false,initialDocumentId,onDocumentsChange,onApplied,onBusyChange}:Props){
 const docs=extractionDocuments(data,clientId),client=data.clients.find(c=>c.id===clientId);
 const [selected,setSelected]=useState<string[]>(()=>initialDocumentId&&docs.some(d=>d.id===initialDocumentId)?[initialDocumentId]:[]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[draft,setDraft]=useState<AgentDraft>(),[context,setContext]=useState<ChatContextRef[]>([]);
 const lock=useRef(false),latest=useRef(data);latest.current=data;
 const allowed=['admin','manager'].includes(data.user.role),enabled=allowed&&(data.demo||canUseDossierAi(data,client));
 async function extract(){
  if(lock.current||!enabled)return;lock.current=true;setBusy(true);onBusyChange?.(true);setError('');setDraft(undefined);
  const refs=docs.filter(s=>selected.includes(s.id)).map(s=>({id:s.id,version:s.version,kind:'source' as const}));
  try{
   if(!refs.length||refs.length>4)throw Error('Sélectionnez entre un et quatre documents.');
   const body={plan:true,context:refs,question:'Extrais uniquement les actions explicitement demandées dans ces documents pour la reprise du dossier. Chaque action doit citer le passage exact qui la justifie. Ne propose ni nouvelle règle, ni tâche générique, ni personne ou échéance supposée.'};
   const result=data.demo?await askPublicAi<AgentAnswer>('demo-context-chat',{...body,persona:data.user.id},AbortSignal.timeout(30000)):await api<AgentAnswer>('/chat/context','POST',body);
   if(latest.current.user.id!==data.user.id||latest.current.user.role!==data.user.role||!extractionCurrent(latest.current,refs,clientId))throw Error('Les documents ou les droits ont changé. Relancez l’extraction.');
   const tasks=extractedTasks(result,refs,latest.current,clientId);
   if(!tasks.length)throw Error('Les actions proposées existent déjà dans ce dossier. Aucun doublon ajouté.');
   const campaign=data.campaigns.find(c=>c.clientIds.includes(clientId)&&['collecte','revue'].includes(c.status));
   setContext(refs);setDraft({requestId:crypto.randomUUID(),clientId,summary:result.summary,tasks,ownerId:'',campaignId:campaign?.id,create:!campaign});
  }catch(e){setError((e as Error).message)}finally{lock.current=false;setBusy(false);onBusyChange?.(false)}
 }
 if(!allowed)return null;
 const content=<section className="relation-extraction-body" aria-label="Extraction par IA"><p>L’IA lit les documents sélectionnés et propose des actions avec leurs passages sources. Vérifiez les propositions avant de les ajouter.</p>
 {!enabled?<p role="status">Activez l’IA du dossier dans les paramètres du cabinet.</p>:<>
 <fieldset disabled={busy}><legend>Documents à analyser · 4 maximum</legend>{docs.map(s=><label key={s.id}><input type="checkbox" checked={selected.includes(s.id)} disabled={!selected.includes(s.id)&&selected.length>=4} onChange={e=>{const next=e.target.checked?[...selected,s.id]:selected.filter(id=>id!==s.id);setSelected(next);onDocumentsChange?.(next);setDraft(undefined);setError('')}}/>{s.name}</label>)}{!docs.length&&<p>{data.demo?'L’essai IA utilise les documents d’origine de la démo.':'Ajoutez un document de référence au dossier.'}</p>}</fieldset>
 <button className="button secondary" disabled={busy||!selected.length} onClick={()=>void extract()}>{busy?'Extraction en cours…':'Extraire par IA'}</button>{busy&&<p role="status">Lecture des documents et vérification des références…</p>}
 {error&&<p role="alert">{error}</p>}
 {draft&&<AgentPlanCard draft={draft} data={data} current={extractionCurrent(data,context,clientId)} onChange={setDraft} followupLabel="Extraire d’autres actions" onSource={(id,kind)=>{if(kind==='source')onSource(id);else{const c=data.cards.find(c=>c.id===id);if(c)onCard(c)}}} onOpen={onSteps} onFollowup={()=>{setDraft(undefined);setError('')}} onApply={async value=>{
  if(!extractionCurrent(latest.current,context,clientId))throw Error('Une source a changé. Relancez l’extraction.');
  if(!latest.current.tasks.some(t=>t.agentRequestId===value.requestId)&&extractedTasks({engine:'ai',summary:value.summary,tasks:value.tasks},context,latest.current,clientId).length!==value.tasks.length)throw Error('Une action existe déjà. Relancez l’extraction pour éviter les doublons.');
  const result=await mutate('/clients/'+clientId+'/agent-actions','POST',value,'Actions et références ajoutées au dossier.') as {campaignId:string;tasks:{id:string}[]};setDraft({...value,saved:{campaignId:result.campaignId,taskIds:result.tasks.map(t=>t.id)}});onApplied?.(result.tasks.map(t=>t.id));
 }}/>}</>}
 </section>;return embedded?content:<details className="relation-extraction"><summary>Extraire des actions et leurs liens par IA</summary>{content}</details>;
}

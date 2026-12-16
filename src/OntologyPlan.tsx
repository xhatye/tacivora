import {useEffect,useState} from 'react';
import {api} from './api';
import type {HandoverPlan,State} from './types';
import type {HomeQuestion} from './home-search';
import type {VisibleChatTurn} from './chat-history';
import './ontology-plan.css';

type Action={type:string;clientId:string;campaignId?:string|null;title:string;content:string;ownerId:string|null;targetId:string|null;due:string|null;contributorId:string|null;clientIds:string[];done:boolean;blocker:string;evidence:{id:string;quote:string}[]};
export type OntologyAnswer={engine:'ai';runId:string;answer:string;questions:string[];actions:Action[];references:{id:string;kind:'source'|'card';version:number;quote:string}[]};
const labels:Record<string,string>={import_document:'Classer le document',create_instruction:'Créer une consigne',create_task:'Créer une action',update_task:'Modifier l’action',create_point:'Ajouter un point',close_point:'Clore le point',prepare_handover:'Préparer la passation',update_handover_plan:'Organiser la reprise',revise_document:'Modifier le document'};

export async function askOntology(request:HomeQuestion,turns:VisibleChatTurn[]):Promise<OntologyAnswer>{
 const history=turns.slice(-6).flatMap(turn=>{
  const ontology='kind' in turn&&turn.kind==='context'?turn.ontology:undefined;
  const answer='answer' in turn?turn.answer:'';
  return [
   {role:'user',text:String('kind' in turn?turn.text:turn.question).slice(0,2000)},
   {role:'assistant',text:String(ontology?JSON.stringify({answer,questions:ontology.questions,actions:ontology.actions}):answer).slice(0,5000)},
  ];
 }).filter(turn=>turn.text.trim());
 const context=request.documents.filter(doc=>doc.id&&doc.kind&&doc.version).map(doc=>({id:doc.id,kind:doc.kind,version:doc.version}));
 const uploads=request.documents.filter(doc=>!doc.id).map(doc=>({name:doc.name,text:doc.text}));
 return api('/ontology/chat','POST',{question:request.text,scope:request.clientId,context,uploads,history});
}

const shortDate=new Intl.DateTimeFormat('fr-FR',{timeZone:'UTC'});
function planDate(value:string|null){
 if(!value)return 'Aucune';
 const date=new Date(value+'T00:00:00Z');
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?shortDate.format(date):'Date indisponible';
}

export function HandoverReview({action,previous,data,compare}:{action:Action;previous:Action[];data:State;compare:boolean}){
 const {clientId,campaignId}=action;
 const client=data.clients.find(c=>c.id===clientId);
 const unavailable=<p className="ontology-action-meta">Passation indisponible. Actualisez le dossier.</p>;
 if(!client||!campaignId)return unavailable;
 let title:string;
 let current:HandoverPlan|undefined;
 if(campaignId==='@new'){
  // A new plan is linked to an earlier preparation, not to an existing campaign for this client.
  const preparations=previous.filter(a=>a.type==='prepare_handover'&&Array.isArray(a.clientIds)&&a.clientIds.includes(clientId));
  const preparation=preparations[0];
  if(preparations.length!==1||!preparation.title||!preparation.clientIds.every(id=>data.clients.some(c=>c.id===id)))return unavailable;
  title=preparation.title;
 }else{
  const campaign=data.campaigns.find(c=>c.id===campaignId&&c.clientIds.includes(clientId));
  if(!campaign)return unavailable;
  title=campaign.name;
  const plans=data.handoverPlans?.filter(p=>p.client===clientId&&p.campaignId===campaignId)??[];
  if(plans.length>1)return unavailable;
  // A replayed conversation is not an audit trail: today's values aren't "before" values.
  if(compare)current=plans[0];
 }
 const member=(id:string|null)=>id?data.members.find(m=>m.id===id&&
  (m.role==='admin'||!m.access||m.access.includes(clientId)))?.name??'Membre indisponible':'Non attribué';
 const fields=[
  {label:'Prochaine action',before:current?.nextAction||'Aucune',after:action.content,changed:current?.nextAction!==action.content},
  {label:'Responsable',before:member(current?.ownerId??null),after:member(action.ownerId),changed:current?.ownerId!==action.ownerId},
  {label:'Échéance',before:planDate(current?.due??null),after:planDate(action.due),changed:current?.due!==action.due},
  {label:'Blocage',before:current?.blocker||'Aucun',after:action.blocker?.trim()||'Aucun',changed:current?.blocker!==action.blocker?.trim()},
 ];
 return <div className="ontology-handover">
  <div className="ontology-action-heading"><strong>{client.name}</strong><span>{labels.update_handover_plan}</span></div>
  <div className="ontology-handover-name">{campaignId==='@new'?'Nouvelle passation':'Passation'} : {title}</div>
  <dl>{fields.map(field=><div key={field.label}>
   <dt>{field.label}</dt>
   <dd>{current&&field.changed?<><span>Actuel : {field.before}</span><strong>Proposé : {field.after}</strong></>:field.after}</dd>
  </div>)}</dl>
  {action.evidence.length>0&&<details><summary>Sources</summary>{action.evidence.map((e,j)=><blockquote key={j}>{e.quote}</blockquote>)}</details>}
 </div>;
}

export default function OntologyPlan({result,data,mutate}:{result:OntologyAnswer;data:State;mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<unknown>}){
 const [status,setStatus]=useState(''),[error,setError]=useState('');
 const [proposedRun,setProposedRun]=useState<string|null>(null);
 useEffect(()=>{
  let mounted=true;
  api('/ontology/runs/'+result.runId).then(r=>{
   if(!mounted)return;
   if(r.status==='applied')setStatus('applied');
   if(r.status==='proposed')setProposedRun(result.runId);
  }).catch(()=>{});
  return()=>{mounted=false};
 },[result.runId]);
 const name=(id:string|null)=>data.clients.find(c=>c.id===id)?.name??data.members.find(m=>m.id===id)?.name??data.sources.find(s=>s.id===id&&!s.deleted)?.name??data.tasks.find(t=>t.id===id)?.title??data.points.find(p=>p.id===id)?.title??'';
 async function apply(){if(status==='saving'||status==='applied')return;setStatus('saving');setError('');try{await mutate('/ontology/runs/'+result.runId+'/apply','POST',{confirmed:true},'Modifications enregistrées');setStatus('applied')}catch(e){setStatus('');setError((e as Error).message)}}
 return <section className="ontology-plan" aria-label="Réponse et modifications proposées">
  {result.questions.length>0&&<ul className="ontology-questions">{result.questions.map(q=><li key={q}>{q}</li>)}</ul>}
  {result.references.length>0&&<details><summary>Sources</summary>{result.references.map((r,i)=><blockquote key={i}>{r.quote}</blockquote>)}</details>}
  {result.actions.length>0&&<><ol>{result.actions.map((a,i)=>a.type==='update_handover_plan'?
   <li key={i}><HandoverReview action={a} previous={result.actions.slice(0,i)} data={data} compare={proposedRun===result.runId&&status!=='applied'}/></li>:
   <li key={i}>
   <div className="ontology-action-heading"><strong>{a.title||name(a.targetId)||labels[a.type]}</strong><span>{labels[a.type]}</span></div>
   <p className="ontology-action-meta">{[a.type==='prepare_handover'?a.clientIds.map(id=>name(id)).join(', '):name(a.clientId),a.type==='prepare_handover'&&a.contributorId?'Sortant : '+name(a.contributorId):'',a.ownerId?'Responsable : '+name(a.ownerId):'',a.due?new Intl.DateTimeFormat('fr-FR').format(new Date(a.due+'T12:00:00')):'',a.type==='update_task'?(a.done?'Terminée':'À faire'):''].filter(Boolean).join(' · ')}</p>
   {a.content&&<details><summary>{a.type==='revise_document'?'Voir le nouveau texte':'Voir le contenu'}</summary><p className="ontology-action-content">{a.content}</p></details>}
   {a.blocker&&<p>{a.blocker}</p>}
   {a.evidence.length>0&&<details><summary>Sources</summary>{a.evidence.map((e,j)=><blockquote key={j}>{e.quote}</blockquote>)}</details>}
  </li>)}</ol>
  {error&&<p role="alert">{error}</p>}
  <button type="button" className="button" onClick={apply} disabled={status==='saving'||status==='applied'}>{status==='applied'?'Enregistré':status==='saving'?'Enregistrement…':`Enregistrer ${result.actions.length>1?'les '+result.actions.length+' modifications':'la modification'}`}</button></>}
 </section>;
}

import {useEffect,useState} from 'react';
import {api} from './api';
import type {State} from './types';
import type {HomeQuestion} from './home-search';
import type {VisibleChatTurn} from './chat-history';
import './ontology-plan.css';

type Action={type:string;clientId:string;title:string;content:string;ownerId:string|null;targetId:string|null;due:string|null;contributorId:string|null;clientIds:string[];done:boolean;blocker:string;evidence:{id:string;quote:string}[]};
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

export default function OntologyPlan({result,data,mutate}:{result:OntologyAnswer;data:State;mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<unknown>}){
 const [status,setStatus]=useState(''),[error,setError]=useState('');
 useEffect(()=>{let mounted=true;api('/ontology/runs/'+result.runId).then(r=>{if(mounted&&r.status==='applied')setStatus('applied')}).catch(()=>{});return()=>{mounted=false}},[result.runId]);
 const name=(id:string|null)=>data.clients.find(c=>c.id===id)?.name??data.members.find(m=>m.id===id)?.name??data.sources.find(s=>s.id===id&&!s.deleted)?.name??data.tasks.find(t=>t.id===id)?.title??data.points.find(p=>p.id===id)?.title??'';
 async function apply(){if(status==='saving'||status==='applied')return;setStatus('saving');setError('');try{await mutate('/ontology/runs/'+result.runId+'/apply','POST',{confirmed:true},'Modifications enregistrées');setStatus('applied')}catch(e){setStatus('');setError((e as Error).message)}}
 return <section className="ontology-plan" aria-label="Réponse et modifications proposées">
  {result.questions.length>0&&<ul className="ontology-questions">{result.questions.map(q=><li key={q}>{q}</li>)}</ul>}
  {result.references.length>0&&<details><summary>Sources</summary>{result.references.map((r,i)=><blockquote key={i}>{r.quote}</blockquote>)}</details>}
  {result.actions.length>0&&<><ol>{result.actions.map((a,i)=><li key={i}>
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

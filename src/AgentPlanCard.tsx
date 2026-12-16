import {useEffect,useId,useRef,useState} from 'react';
import {Check,ClipboardCheck,FileText,LoaderCircle} from 'lucide-react';
import type {State,User} from './types';
import {api} from './api';
import {agentMembers,type AgentDraft} from './agent-workflow';
import DictationField from './DictationField';
import {canDictate} from './VoiceInput';
import './agent-workflow.css';

type Props={draft:AgentDraft;data:State;current:boolean;onChange:(draft:AgentDraft)=>void;
  onApply:(draft:AgentDraft)=>Promise<void>;onOpen:()=>void;onSource:(id:string,kind:'source'|'card')=>void;
  onFollowup:()=>void;followupLabel?:string};

export default function AgentPlanCard({draft,data,current,onChange,onApply,onOpen,onSource,onFollowup,followupLabel='Ajouter des tâches dans le chat'}:Props){
  const id=useId(),lock=useRef(false);
  const [saving,setSaving]=useState(false),[error,setError]=useState('');
  const client=data.clients.find(client=>client.id===draft.clientId);
  const [participants,setParticipants]=useState<User[]|null>(null);
  const members=participants??agentMembers(data,draft.clientId);
  useEffect(()=>{
    if(data.user.role!=='manager')return;
    let active=true;
    api<User[]>('/clients/'+draft.clientId+'/agent-participants').then(members=>{if(active)setParticipants(members)}).catch(error=>{if(active)setError(error.message)});
    return ()=>{active=false};
  },[data.user.role,draft.clientId]);
  const campaigns=data.campaigns.filter(campaign=>campaign.clientIds.includes(draft.clientId)&&['collecte','revue'].includes(campaign.status));
  const allowed=['admin','manager'].includes(data.user.role);
  async function save(){
    if(lock.current)return;
    lock.current=true;setSaving(true);setError('');
    try{await onApply(draft)}catch(error){setError((error as Error).message)}
    finally{lock.current=false;setSaving(false)}
  }
  if(draft.saved)return <section className="agent-plan agent-plan-saved" aria-label="Reprise enregistrée">
    <div className="agent-plan-heading"><span className="agent-plan-symbol"><Check size={19}/></span><div>
      <h3>{draft.tasks.length} {draft.tasks.length===1?'tâche enregistrée':'tâches enregistrées'}</h3>
      <p>{client?.name} · {members.find(member=>member.id===draft.ownerId)?.name??'Responsable attribué'}</p>
    </div></div>
    <div className="agent-plan-actions"><button type="button" className="button secondary" onClick={onOpen}>Ouvrir les étapes de reprise</button>
      <button type="button" className="text-button" onClick={onFollowup}>{followupLabel}</button></div>
  </section>;
  return <section className="agent-plan" aria-labelledby={id+'-title'}>
    <div className="agent-plan-heading"><span className="agent-plan-symbol"><ClipboardCheck size={19}/></span><div>
      <h3 id={id+'-title'}>{draft.create?'Nouvelle reprise':'Tâches à ajouter'}</h3><p>{client?.name}</p>
    </div></div>
    <fieldset disabled={saving||!current||!allowed}>
      <legend className="sr-only">Tâches proposées et attribution</legend>
      <ol className="agent-task-list">{draft.tasks.map((task,index)=>{
        const row=(task.evidence.kind==='card'?data.cards:data.sources).find(row=>row.id===task.evidence.id);
        return <li key={index}><span className="agent-task-number">{index+1}</span><div>
          <DictationField clientId={draft.clientId} voiceEnabled={canDictate(data,client)} aria-label={'Tâche '+(index+1)} rows={2} maxLength={300} value={task.title} disabled={saving} onValueChange={value=>onChange({...draft,tasks:draft.tasks.map((item,i)=>i===index?{...item,title:value}:item)})}/>
          <details><summary><FileText size={13}/>{row?('title' in row?row.title:row.name):'Passage source'}</summary>
            <blockquote>{task.evidence.quote}</blockquote>
            <button type="button" className="text-button" onClick={()=>onSource(task.evidence.id,task.evidence.kind)}>Ouvrir la source</button>
          </details>
        </div><button type="button" className="agent-task-remove" disabled={draft.tasks.length===1} aria-label={'Retirer la tâche '+(index+1)} onClick={()=>onChange({...draft,tasks:draft.tasks.filter((_,i)=>i!==index)})}>×</button></li>;
      })}</ol>
      <div className="agent-plan-fields"><label>Responsable<select aria-label="Responsable" value={draft.ownerId} onChange={event=>onChange({...draft,ownerId:event.target.value})}>
        <option value="">Choisir une personne</option>{members.map(member=><option key={member.id} value={member.id}>{member.name}</option>)}
      </select></label><label>Passation<select aria-label="Passation" value={draft.create?'new':draft.campaignId??''} onChange={event=>onChange({...draft,create:event.target.value==='new',campaignId:event.target.value==='new'?undefined:event.target.value})}>
        <option value="new">Créer une nouvelle reprise</option>{!draft.create&&!draft.campaignId&&<option value="">Choisir une passation</option>}
        {campaigns.map(campaign=><option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
      </select></label></div>
    </fieldset>
    {!current&&<p role="status">Une source a changé. Relancez la préparation dans le chat.</p>}
    {error&&<p className="agent-plan-error" role="alert">{error}</p>}
    <div className="agent-plan-actions"><button type="button" className="button" disabled={saving||!current||!allowed||!draft.ownerId||!draft.tasks.every(task=>task.title.trim())||!draft.create&&!draft.campaignId} onClick={()=>void save()}>
      {saving&&<LoaderCircle size={16} className="agent-spin"/>}{saving?'Enregistrement…':draft.create?'Créer la reprise et ses tâches':'Ajouter les tâches'}
    </button></div>
  </section>;
}

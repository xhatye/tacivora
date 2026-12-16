import {useEffect,useId,useRef,useState} from 'react';
import {FolderOpen,Search,ListFilter,FileText,MessageSquare,PanelRightClose,Check,AlertCircle,Timer} from 'lucide-react';
import type {State,HandoverPlan,VatHandover,Card} from './types';
import {campaignRows} from './workflow-model';
import {portfolioRows,vatMissingDetails,vatSourceCard,vatStatus,type WorkbenchFilter} from './workbench-model';
import {Button,Modal,dateFr} from './ui';
import {emptyVat,VatFields,VatSummary} from './VatHandover';
import {VatNoteSuggestions} from './VatNoteSuggestions';
import DictationField from './DictationField';
import {canDictate} from './VoiceInput';
import PilotControls from './PilotControls';
import {api,hostedDemo} from './api';
import {eligiblePriorOwner,priorVatPlans} from './vat-prior-plan';
import './workflow-workspace.css';
type Props={data:State;initialCampaign?:string;initialVat?:boolean;initialPlan?:Pick<HandoverPlan,'client'|'campaignId'>;onCard:(card:Card)=>void;onCreate:()=>void;onOpen:(client:string,tab:string)=>void;mutate:(path:string,method:string,body:unknown,message?:string)=>Promise<any>};
const FILTERS=[['missing','À organiser'],['blocked','Blocages'],['review','À relire'],['late','Dates dépassées']] as const;
const VAT_FILTERS=[['vat','Dossiers TVA'],['vat-priority','TVA à traiter en priorité'],['vat-incomplete','TVA à compléter']] as const;
const CAMPAIGN_STATUS:Partial<Record<string,string>>={
 collecte:'Préparation',revue:'Relecture',prête:'Disponible',clôturée:'Réception confirmée',archivée:'Archivée',
};
export default function CampaignWorkspace({data,initialCampaign,initialVat,initialPlan,onCard,onCreate,onOpen,mutate}:Props){
 const vatCampaigns=initialVat?data.campaigns.filter(item=>!['clôturée','archivée'].includes(item.status)&&data.handoverPlans?.some(plan=>plan.campaignId===item.id&&plan.vat)):[];
 const priorityCampaign=vatCampaigns.find(item=>data.handoverPlans?.some(plan=>plan.campaignId===item.id&&vatStatus(plan)));
 const [dialog,setDialog]=useState<'filters'|'campaign'|'measure'|null>(null);
 const [selected,setSelected]=useState(initialPlan?.campaignId||initialCampaign||'');
 const [filter,setFilter]=useState<WorkbenchFilter>(initialVat?(priorityCampaign?'vat-priority':'vat'):'all');
 const [query,setQuery]=useState(''),[owner,setOwner]=useState('all'),[sort,setSort]=useState('due');
 const [activeId,setActiveId]=useState(initialPlan?.client||'');
 const [edit,setEdit]=useState<{client:string;name:string;plan?:HandoverPlan}|null>(null);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const activeRow=useRef<HTMLButtonElement>(null);
 const inspectorTitle=useRef<HTMLHeadingElement>(null);
 const campaign=data.campaigns.find(c=>c.id===selected)||priorityCampaign||vatCampaigns[0]||data.campaigns[0];
 const campaignStatus=campaign?(CAMPAIGN_STATUS[campaign.status]??campaign.status):'';
 const manager=['admin','manager'].includes(data.user.role),closed=!!campaign&&['clôturée','archivée'].includes(campaign.status);
 const all=campaign?campaignRows(data,campaign):[];
 const rows=campaign?portfolioRows(data,campaign,{query,owner,filter,sort}):[];
 const active=rows.find(r=>r.client.id===activeId);
 const vatView=filter==='vat'||filter==='vat-priority'||filter==='vat-incomplete';
 const vatCard=vatSourceCard(active?.plan,data.cards);
 const member=(id:string)=>data.members.find(m=>m.id===id)?.name||'À attribuer';
 const counts={
  missing:all.filter(r=>r.missing).length,blocked:all.filter(r=>r.blocked).length,
  review:all.filter(r=>r.review).length,late:all.filter(r=>r.overdue).length,
  vat:all.filter(r=>r.plan?.vat).length,'vat-priority':all.filter(r=>vatStatus(r.plan)).length,
  'vat-incomplete':all.filter(r=>vatMissingDetails(r.plan,vatSourceCard(r.plan,data.cards)).length>0).length,
 };
 const filterCount=Number(filter!=='all')+Number(owner!=='all')+Number(sort!=='due');
 const canMeasure=data.user.role==='admin'&&counts.vat>0&&(!data.demo||hostedDemo);
 const status=(r:typeof all[number])=>r.blocked?'Blocage signalé':r.missing?'Plan à compléter':r.review?'Relecture requise':r.published?'Consignes validées':'À documenter';
 useEffect(()=>{
  if(activeId)inspectorTitle.current?.focus();
 },[activeId]);
 function closeInspector(){
  activeRow.current?.focus({preventScroll:true});
  setActiveId('');
 }
 function clearFilters(){
  setFilter('all');
  setOwner('all');
  setSort('due');
 }
 function selectCampaign(id:string){
  setSelected(id);
  setFilter('all');
  setOwner('all');
  setQuery('');
  setActiveId('');
  setError('');
 }
 async function advance(){if(!campaign)return;setBusy(true);setError('');try{await mutate('/campaigns/'+campaign.id,'PATCH',{version:campaign.version,status:campaign.status==='collecte'?'revue':campaign.status==='revue'?'prête':'clôturée'},'État de la passation enregistré.')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <div className="ww tw-portfolio page-enter">
 <header className="page-heading tw-passation-heading">
   <h1>Passations de dossiers</h1>
   {manager&&<Button onClick={onCreate}>Créer une passation</Button>}
 </header>
 {!campaign?<div className="ww-empty"><FolderOpen size={24}/><h2>Aucune passation</h2><p>Sélectionnez les dossiers et les personnes qui vont les transmettre et les reprendre.</p></div>:<>
 <div className="tw-passation-context">
   <select data-tour="campaign-select" aria-label="Passation" value={campaign.id} onChange={event=>selectCampaign(event.target.value)}>
     {data.campaigns.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}
   </select>
   <button type="button" className="tw-passation-details" aria-label={campaignStatus+' — Détails de la passation'} aria-haspopup="dialog" onClick={()=>setDialog('campaign')}>
     <span className="tw-status"><i/>{campaignStatus}</span>
     <span>Détails</span>
   </button>
 </div>
 <div className="tw-data-toolbar tw-passation-toolbar">
   <label className="tw-search"><Search size={16}/><input type="search" aria-label="Rechercher dans la passation" placeholder="Dossier, référence ou action…" value={query} onChange={event=>setQuery(event.target.value)}/></label>
   <button type="button" className="button secondary tw-passation-filters" aria-haspopup="dialog" onClick={()=>setDialog('filters')}>
     <ListFilter size={16}/>Filtres{filterCount>0&&<span className="tw-passation-filter-count">{filterCount}</span>}
   </button>
 </div>
 <div className={'tw-explorer'+(active?' with-inspector':'')}><section className="tw-results" aria-label="Dossiers de la passation"><header><strong>{rows.length} dossier{rows.length>1?'s':''}</strong><span>sur {all.length} accessible{all.length>1?'s':''}</span>{(query||filterCount>0)&&<button type="button" onClick={()=>{setQuery('');clearFilters()}}>Effacer les filtres</button>}</header><div className="tw-table-scroll" tabIndex={0} role="region" aria-label="Tableau des dossiers"><table className="tw-dossier-table"><thead><tr><th scope="col">Dossier client</th><th scope="col">État du dossier</th><th scope="col">Responsable</th><th scope="col">{vatView?'Échéance TVA':'Échéance'}</th><th scope="col">Fiches</th></tr></thead><tbody>{rows.map(r=><tr key={r.client.id} className={active?.client.id===r.client.id?'selected':''} onClick={event=>{
   if(event.target instanceof Element&&!event.target.closest('button,a,input,select'))setActiveId(r.client.id);
 }}><td><button className="tw-row-name" aria-label={'Sélectionner '+r.client.name} ref={active?.client.id===r.client.id?activeRow:undefined} aria-pressed={active?.client.id===r.client.id} onClick={()=>setActiveId(r.client.id)}><FolderOpen size={16}/><span><strong>{r.client.name}</strong><small>{r.client.reference}</small>{vatView&&r.plan?.nextAction&&<span className="tw-vat-row-action">{r.plan.nextAction}</span>}</span></button></td><td><span className={'tw-status '+(r.blocked?'blocked':r.review?'review':'')}><i/>{vatView?(r.plan?.vat?.completed?'TVA traitée':vatStatus(r.plan)?.label||'TVA à suivre'):status(r)}</span></td><td>{r.plan?.ownerId?member(r.plan.ownerId):<span className="tw-unassigned">À attribuer</span>}</td><td className={'tw-date'+(!vatView&&r.overdue?' overdue':'')}>{vatView?(r.plan?.vat?.deadline?dateFr(r.plan.vat.deadline):'À confirmer'):dateFr(r.due)}{!vatView&&r.overdue&&<small>Dépassée</small>}</td><td><span className="tw-number">{r.published}</span><small> validée{r.published>1?'s':''}</small></td></tr>)}</tbody></table></div>{!rows.length&&<div className="tw-no-results"><Search size={24}/><h3>Aucun dossier pour ces critères</h3><p>{vatView?'Ouvrez Dossiers et organisez la reprise d’un client pour ajouter son suivi TVA.':'Modifiez la recherche ou effacez les filtres.'}</p></div>}</section>
 {active&&<aside className="tw-inspector" aria-label={'Détail de '+active.client.name}><header><span className="tw-object-icon"><FolderOpen size={20}/></span><div><small>Dossier sélectionné</small><h2 ref={inspectorTitle} tabIndex={-1}>{active.client.name}</h2></div><button aria-label="Masquer le détail du dossier" onClick={closeInspector}><PanelRightClose size={16}/></button></header><div className="tw-inspector-body"><span className="tw-reference">{active.client.reference}</span><span className={'tw-status '+(active.blocked?'blocked':active.review?'review':'')}><i/>{status(active)}</span>{vatView&&active.plan?.vat&&<VatSummary plan={active.plan} card={vatCard} onCard={onCard}/>}<section><h3>Prochaine action</h3><p>{active.plan?.nextAction||'Aucune action définie pour ce dossier.'}</p><dl><div><dt>Responsable</dt><dd>{active.plan?.ownerId?member(active.plan.ownerId):'À attribuer'}</dd></div><div><dt>Échéance</dt><dd>{dateFr(active.due)}</dd></div></dl></section>{!vatView&&active.plan?.vat&&<VatSummary plan={active.plan} card={vatCard} onCard={onCard}/>}
 {active.blocked&&<div className="tw-blocker"><AlertCircle size={16}/><div><strong>Point bloquant</strong><p>{active.plan?.blocker}</p></div></div>}<section className="tw-inspector-links"><h3>Informations du dossier</h3><button onClick={()=>onOpen(active.client.id,'cards')}><FileText size={16}/><span>Consignes validées</span><strong>{active.published}</strong></button><button onClick={()=>onOpen(active.client.id,'cards')}><Check size={16}/><span>Fiches à relire</span><strong>{active.review}</strong></button><button onClick={()=>onOpen(active.client.id,'handover')}><MessageSquare size={16}/><span>Questions ouvertes</span><strong>{active.questions}</strong></button></section><div className="tw-inspector-actions">{manager&&!closed&&<Button onClick={()=>setEdit({client:active.client.id,name:active.client.name,plan:active.plan})}>Organiser ce dossier</Button>}<Button variant="secondary" onClick={()=>onOpen(active.client.id,'handover')}>Vérifier la reprise</Button></div></div></aside>}
 </div>
 {dialog==='filters'&&<Modal title="Filtres des dossiers" onClose={()=>setDialog(null)}
   footer={<><Button variant="secondary" onClick={clearFilters} disabled={!filterCount}>Réinitialiser</Button><Button onClick={()=>setDialog(null)}>Voir les dossiers ({rows.length})</Button></>}>
   <div className="form-stack">
     <label>État du dossier<select value={filter} onChange={event=>{
       const value=event.target.value as WorkbenchFilter;
       setFilter(value);
       if(value.startsWith('vat'))setSort('due');
     }}>
       <option value="all">Tous les états</option>
       <optgroup label="Passation">{FILTERS.map(([id,label])=><option key={id} value={id}>{label} ({counts[id]})</option>)}</optgroup>
       <optgroup label="Reprise TVA">{VAT_FILTERS.map(([id,label])=><option key={id} value={id}>{label} ({counts[id]})</option>)}</optgroup>
     </select></label>
     <label>Responsable<select value={owner} onChange={event=>setOwner(event.target.value)}>
       <option value="all">Tous les responsables</option><option value="unassigned">Sans responsable</option>
       {data.members.filter(member=>all.some(row=>row.plan?.ownerId===member.id)).map(member=><option key={member.id} value={member.id}>{member.name}</option>)}
     </select></label>
     <label>Trier par<select value={sort} onChange={event=>setSort(event.target.value)}>
       <option value="due">Échéance</option><option value="name">Nom du dossier</option><option value="review">Relectures restantes</option>
     </select></label>
   </div>
 </Modal>}
 {dialog==='campaign'&&<Modal title="Détails de la passation" subtitle={campaign.name} onClose={()=>{if(!busy)setDialog(null)}}
   footer={manager&&!closed&&<Button disabled={busy} onClick={advance}>
     {busy?'Enregistrement…':campaign.status==='collecte'?'Passer en relecture':campaign.status==='revue'?'Mettre à disposition':'Clôturer après réception'}
   </Button>}>
   <dl className="tw-passation-info">
     <div><dt>État</dt><dd>{campaignStatus}</dd></div>
     <div><dt>Date cible</dt><dd>{dateFr(campaign.due)}</dd></div>
     <div><dt>Transmet</dt><dd>{member(campaign.contributorId)}</dd></div>
     <div><dt>Reprend</dt><dd>{member(campaign.readerId)}</dd></div>
     <div><dt>Valide</dt><dd>{member(campaign.validatorId)}</dd></div>
   </dl>
   {canMeasure&&<Button variant="secondary" disabled={busy} onClick={()=>setDialog('measure')}><Timer size={16}/>Mesurer la reprise TVA</Button>}
   {error&&<p role="alert" className="form-error">{error}</p>}
 </Modal>}
 {dialog==='measure'&&<Modal title="Mesurer la reprise TVA" wide className="tw-vat-measure-dialog" onClose={()=>setDialog(null)}>
   <PilotControls vat demo={data.demo}/>
 </Modal>}
 {edit&&<PlanEditor data={data} clientId={edit.client} campaignId={campaign.id} key={campaign.id+':'+edit.client} clientName={edit.name} plan={edit.plan} defaultDue={campaign.due} members={data.members} cards={data.cards.filter(card=>card.client===edit.client&&card.status==='published'&&!card.invalidated)} onClose={()=>setEdit(null)} onSave={async value=>{await mutate('/clients/'+edit.client+'/handover-plan','PUT',{...value,campaignId:campaign.id,version:edit.plan?.version},'Plan de reprise enregistré.');setEdit(null)}}/>}
 </>}
 </div>
}
export function PlanEditor({data,clientId,campaignId,clientName,plan,defaultDue,members,cards,onClose,onSave}:{
 campaignId?:string;
 data:State;clientId:string;
 clientName:string;
 plan?:HandoverPlan;
 defaultDue:string;
 members:State['members'];
 cards:Card[];
 onClose:()=>void;
 onSave:(value:{ownerId:string;nextAction:string;due:string|null;blocker:string;vat?:VatHandover|null})=>Promise<void>;
}){
 const formId=useId();
 const [ownerId,setOwner]=useState(plan?.ownerId||'');
 const [nextAction,setAction]=useState(plan?.nextAction||'');
 const [due,setDue]=useState(plan?plan.due||'':defaultDue);
 const [vat,setVat]=useState<VatHandover|null>(plan?.vat||null);
 const [blocker,setBlocker]=useState(plan?.blocker||'');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');

 return <Modal title="Organiser la reprise du dossier" subtitle={clientName} className="tw-plan-dialog" onClose={onClose}
   footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><button className="button" type="submit" form={formId} disabled={busy}>{busy?'Enregistrement…':'Enregistrer le plan'}</button></>}>
   <form id={formId} className="form-stack" onSubmit={async event=>{
     event.preventDefault();
     if(busy)return;
     setBusy(true);
     setError('');
     try{
       await onSave({ownerId,nextAction,due:due||null,blocker,...(vat||plan?.vat?{vat}:{})});
     }catch(error){
       setError((error as Error).message);
     }finally{
       setBusy(false);
     }
   }}>
     <div className="tw-plan-fields">
       <label>Responsable de la prochaine action<select value={ownerId} onChange={event=>setOwner(event.target.value)}><option value="">À attribuer</option>{members.map(member=><option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
       <label>Date confirmée par le cabinet<input type="date" value={due} onChange={event=>setDue(event.target.value)}/></label>
     </div>
     {vat&&<VatNoteSuggestions clientId={clientId} voiceEnabled={canDictate(data,data.clients.find(c=>c.id===clientId))} onApply={({target,value})=>{
       if(target==='action')setAction(value);
       else if(target==='documents')setVat(current=>({...current||emptyVat,missingDocuments:value,documentStatus:'expected',completed:false}));
       else setVat(current=>({...current||emptyVat,watchPoint:value}));
     }}/>}
     <DictationField clientId={clientId} voiceEnabled={canDictate(data,data.clients.find(c=>c.id===clientId))} label="Prochaine action" rows={2} disabled={busy} value={nextAction} maxLength={600} onValueChange={setAction} placeholder="Ex. Confirmer avec Julie le second envoi de pièces."/>
     <DictationField clientId={clientId} voiceEnabled={canDictate(data,data.clients.find(c=>c.id===clientId))} label="Point qui bloque la transmission" rows={2} disabled={busy} value={blocker} maxLength={1000} onValueChange={setBlocker} placeholder="Laissez vide si rien ne bloque la transmission."/>
     <VatFields vat={vat} cards={cards} onChange={setVat} clientId={clientId} voiceEnabled={canDictate(data,data.clients.find(c=>c.id===clientId))} disabled={busy}>
       {!plan&&campaignId&&<PreviousPeriod key={JSON.stringify([data.tenant.id,data.user.id,clientId,campaignId])}
         data={data} clientId={clientId} campaignId={campaignId}
         ownerId={ownerId} onPick={setOwner} disabled={busy}/>}
     </VatFields>
     <p className="muted">Le responsable choisi doit déjà avoir accès au dossier.</p>
     {error&&<p className="form-error" role="alert">{error}</p>}
   </form>
 </Modal>;
}

function PreviousPeriod({data,clientId,campaignId,ownerId,onPick,disabled}:{
 data:State; clientId:string; campaignId:string; ownerId:string; onPick:(id:string)=>void; disabled:boolean;
}){
 const previous=priorVatPlans(data,clientId,campaignId);
 const [selected,setSelected]=useState('');
 const [participants,setParticipants]=useState<State['members']|null>(null);
 const needOwner=previous.some(item=>item.ownerId);
 useEffect(()=>{
   if(!needOwner)return;
   let active=true;
   api<State['members']>('/clients/'+encodeURIComponent(clientId)+'/agent-participants')
     .then(list=>{if(active)setParticipants(Array.isArray(list)?list:[])})
     .catch(()=>{if(active)setParticipants([])});
   return ()=>{active=false};
 },[clientId,needOwner]);
 if(needOwner&&!participants)return null;
 const choices=previous.map(item=>({...item,owner:eligiblePriorOwner(participants??[],clientId,item.ownerId)}))
   .filter(item=>item.owner||item.instruction);
 if(!choices.length)return null;
 const prior=choices.length===1 ? choices[0] : choices.find(item=>item.id===selected);
 const owner=prior?.owner;
 return <section className="vd-field-proposal" aria-label="Passation précédente" style={{minWidth:0,overflowWrap:'anywhere'}}>
   {choices.length===1 ? <strong>Passation précédente : {prior?.label}</strong> :
     <label>Passation précédente à consulter<select disabled={disabled} value={selected} onChange={event=>setSelected(event.target.value)}>
       <option value="">Choisir une passation</option>
       {choices.map(item=><option value={item.id} key={item.id}>{item.label}</option>)}
     </select></label>}
   {owner&&!ownerId&&<button type="button" disabled={disabled} onClick={()=>onPick(owner.id)}>Reprendre {owner.name} comme responsable</button>}
   {owner&&ownerId===owner.id&&<span role="status">Responsable : {owner.name}</span>}
   {prior?.instruction&&<details key={prior.id}>
     <summary>Relire la consigne : {prior.instruction.title}</summary>
     <p style={{whiteSpace:'pre-line'}}>{prior.instruction.content}</p>
   </details>}
   <small>Aucune date ni pièce n’est reprise. Vérifiez les informations de la nouvelle période.</small>
 </section>;
}

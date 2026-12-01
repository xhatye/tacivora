import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {ArrowDown,ArrowUp,CalendarDays,Check,CheckCircle2,ChevronDown,ChevronLeft,ChevronRight,ClipboardList,Download,FileText,FolderClosed,LayoutTemplate,ListChecks,LoaderCircle,MoreHorizontal,Play,Plus,RotateCw,Save,Search,Square,UserRound,X,AlertCircle} from 'lucide-react';
import {Modal} from './ui';
import {api} from './api';
import {compactMatrixValue,matrixPrompt} from '../shared/matrix-values.mjs';
import {matrixCellStatus,visibleMatrixProofs} from './matrix-review';
import {accessibleRow,cellKey,cleanMatrixResults,needsAnalysis,newColumns,normalize,resultLabel,rowKey,templates,type Column,type Config,type DocumentRef,type Proof,type Result,type Row} from './matrix-model';
import {extractMatrixCell} from './matrix-extract';
import EvidenceReader from './EvidenceReader';
import type {State,Source,Card} from './types';
import './matrix.css';

const initial=():Config=>({name:'Ma matrice',rows:[],columns:templates[0].columns.map((col,i)=>({...col,id:'c'+i}))});
const statusIcon=(status:ReturnType<typeof matrixCellStatus>)=>status==='verified'?<Check size={13}/>:status==='error'||status==='stale'?<AlertCircle size={13}/>:status==='unproven'?<span className="mx-status-hollow"/>:status==='pending'?<span className="mx-status-dot"/>:null;
type Selection={row:string;column:string|null};
export default function MatrixWorkspace({data,onSource,onCard,onImport}:{data:State;onSource:(id:string)=>void;onCard:(card:Card)=>void;onImport:()=>void}){
 const scope=JSON.stringify([data.tenant.id??data.tenant.name,data.user.id,data.user.role]);
 const [config,setConfig]=useState<Config>(initial),[saved,setSaved]=useState<Config[]>([]),[results,setResults]=useState<Record<string,Result>>({});
 const [engine,setEngine]=useState<'documentary'|'ai'>(!data.demo&&data.ai?.enabled?'ai':'documentary');
 const [running,setRunning]=useState(false),[progress,setProgress]=useState(0),[total,setTotal]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
 const [chooser,setChooser]=useState(false),[lineType,setLineType]=useState<'client'|'source'>('client'),[query,setQuery]=useState('');
 const [search,setSearch]=useState(''),[filter,setFilter]=useState('all'),[sort,setSort]=useState<'default'|'asc'|'desc'>('default');
 const [editor,setEditor]=useState<Column|null>(null),[selection,setSelection]=useState<Selection|null>(null),[proofIndex,setProofIndex]=useState(0);
 const [editing,setEditing]=useState(false),[editText,setEditText]=useState(''),[density,setDensity]=useState<'compact'|'standard'|'expanded'>('standard');
 const generation=useRef(0),active=useRef(true),scopeRef=useRef(scope),table=useRef<HTMLTableElement>(null),panel=useRef<HTMLElement>(null);
 const visibleRows=config.rows.filter(row=>accessibleRow(row,data));
 const published=data.cards.filter(c=>c.status==='published'&&!c.invalidated&&data.clients.some(client=>client.id===c.client));
 const sources=data.sources.filter(s=>!s.deleted&&data.clients.some(c=>c.id===s.client)&&(data.user.role!=='reader'||published.some(c=>c.client===s.client&&c.sourceIds.includes(s.id))));
 const rowName=(row:Row)=>row.kind==='client'?data.clients.find(c=>c.id===row.id)?.name:row.kind==='source'?sources.find(s=>s.id===row.id)?.name:published.find(c=>c.id===row.id)?.title;
 const sourceRows=(row:Row):Proof[]=>{
  const ss=sources.filter(s=>s.client===row.clientId&&(row.kind==='client'||row.kind==='source'&&s.id===row.id));
  const cc=published.filter(c=>c.client===row.clientId&&(row.kind==='client'||row.kind==='card'&&c.id===row.id));
  return [...ss.map(s=>({id:s.id,version:s.version,name:s.name,kind:'source' as const,quote:''})),...cc.map(c=>({id:c.id,version:c.version,name:c.title,kind:'card' as const,quote:''}))];
 };
 const status=(row:Row,col:Column)=>matrixCellStatus(row,results[cellKey(row,col)],data);
 const cells=visibleRows.flatMap(row=>config.columns.map(col=>({row,col,key:cellKey(row,col),status:status(row,col)})));
 const pending=cells.filter(item=>item.status==='pending'),verified=cells.filter(item=>item.status==='verified'),incomplete=cells.filter(item=>needsAnalysis(item.status));
 const filtered=visibleRows.filter(row=>{
  if(search.trim()&&!normalize(rowName(row)||'').includes(normalize(search.trim()))&&!config.columns.some(col=>{const st=status(row,col);return st!=='stale'&&normalize(results[cellKey(row,col)]?.answer||'').includes(normalize(search.trim()))}))return false;
  const states=config.columns.map(col=>status(row,col));
  return filter==='all'||filter==='review'&&states.some(s=>s==='pending')||filter==='incomplete'&&states.some(needsAnalysis)||filter==='verified'&&states.every(s=>s==='verified');
 });
 const rows=sort==='default'?filtered:[...filtered].sort((a,b)=>(rowName(a)||'').localeCompare(rowName(b)||'','fr')*(sort==='asc'?1:-1));
 const selectedRow=selection?visibleRows.find(r=>rowKey(r)===selection.row):undefined,selectedCol=selection?.column?config.columns.find(c=>c.id===selection.column):undefined;
 const selectedKey=selectedRow&&selectedCol?cellKey(selectedRow,selectedCol):'',selectedResult=selectedKey?results[selectedKey]:undefined;
 const selectedStatus=selectedRow&&selectedCol?status(selectedRow,selectedCol):'empty';
 const proofs=selectedRow&&selectedResult&&selectedStatus!=='stale'?visibleMatrixProofs(selectedRow,selectedResult,data):[];
 const proof=proofs[proofIndex]??proofs[0];
 const currentScope=scopeRef.current===scope;
 const fingerprint=JSON.stringify([data.clients.map(c=>c.id),sources.map(s=>[s.id,s.version]),published.map(c=>[c.id,c.version])]);
 const lastFingerprint=useRef(fingerprint);
 useEffect(()=>{
  active.current=true;
  const changed=scopeRef.current!==scope;
  scopeRef.current=scope;generation.current++;setRunning(false);setSaved([]);
  if(changed){setConfig(initial());setResults({});setSelection(null);setEditor(null);setEditing(false);setChooser(false);setError('');setNotice('');setFilter('all');setSearch('')}
  const key='matrix-demo:'+data.user.id;
  let alive=true;
  if(data.demo){try{const stored=JSON.parse(sessionStorage.getItem(key)||'[]');if(Array.isArray(stored))setSaved(stored)}catch{}}
  else api<Config[]>('/matrices').then(v=>{if(alive)setSaved(v)}).catch(e=>{if(alive)setError(e.message)});
  return()=>{alive=false;active.current=false;generation.current++};
 },[scope,data.demo]);
 useEffect(()=>{
  if(lastFingerprint.current===fingerprint)return;
  lastFingerprint.current=fingerprint;generation.current++;setRunning(false);setSelection(null);setEditing(false);
  setResults(old=>Object.fromEntries(visibleRows.flatMap(row=>config.columns.flatMap(col=>{
   const key=cellKey(row,col),value=old[key];if(!value)return [];
   if(!value.evidence.length||matrixCellStatus(row,value,data)==='stale')return [[key,{answer:'À actualiser',evidence:[],engine:value.engine,stale:true}]];
   return [[key,value]];
  }))));
  if(config.rows.length!==visibleRows.length)setConfig(old=>({...old,rows:old.rows.filter(r=>accessibleRow(r,data))}));
 },[fingerprint]);
 function select(row:Row,col:Column|null){setSelection({row:rowKey(row),column:col?.id??null});setEditing(false);setProofIndex(0);}
 function closeSelection(){setSelection(null);setEditing(false)}
 useEffect(()=>{if(selection&&matchMedia('(max-width: 760px)').matches)panel.current?.scrollIntoView({block:'nearest'})},[selection?.row,selection?.column]);
 function change(next:Config,restore=false){generation.current++;setRunning(false);closeSelection();setConfig({...next,rows:next.rows.filter(r=>accessibleRow(r,data)),results:undefined});setResults(old=>restore?cleanMatrixResults(next,next.results||{},data):Object.fromEntries(next.rows.flatMap(row=>next.columns.flatMap(col=>{
  const previous=config.columns.find(c=>c.id===col.id),key=cellKey(row,col);return previous?.question===col.question&&(previous.type||'text')===(col.type||'text')&&old[key]?[[key,old[key]]]:[];
 }))));setNotice('');setError('')}
 function applyTemplate(name:string,columns:Omit<Column,'id'>[]){if(running)return;if(Object.keys(results).length&&!window.confirm('Changer les colonnes effacera les résultats de cette matrice. Continuer ?'))return;
  change({name,rows:visibleRows,columns:newColumns(columns)});setFilter('all');
 }
 async function documents(row:Row):Promise<DocumentRef[]>{
  if(!accessibleRow(row,data))throw Error('Dossier inaccessible.');
  const run=generation.current,refs:DocumentRef[]=[];
  for(const s of sources.filter(s=>s.client===row.clientId&&(row.kind==='client'||row.kind==='source'&&row.id===s.id))){
   if(generation.current!==run)throw Error('Analyse arrêtée.');
   const current=await api<Source>('/sources/'+encodeURIComponent(s.id));
   if(current.deleted||current.client!==row.clientId||current.version!==s.version)throw Error('Une source a changé. Actualisez le dossier.');
   if(current.text?.trim())refs.push({id:current.id,kind:'source',version:current.version,name:current.name,text:current.text});
  }
  for(const c of published.filter(c=>c.client===row.clientId&&(row.kind==='client'||row.kind==='card'&&row.id===c.id)))refs.push({id:c.id,kind:'card',version:c.version,name:c.title,text:c.content});
  return refs;
 }
 async function analyze(mode:'all'|'remaining'|'visible'|'cell',target?:Selection){
  if(running||!visibleRows.length||config.columns.some(c=>!c.question.trim()))return;
  const jobs=cells.filter(item=>mode==='all'||mode==='remaining'&&needsAnalysis(item.status)||mode==='visible'&&rows.some(r=>rowKey(r)===rowKey(item.row))||mode==='cell'&&target?.row===rowKey(item.row)&&target.column===item.col.id);
  if(!jobs.length){setNotice('Aucune cellule à analyser dans cette sélection.');return;}
  const run=++generation.current;setRunning(true);setProgress(0);setTotal(jobs.length);setError('');setNotice('');
  try{
   const byRow=new Map<string,typeof jobs>();for(const job of jobs){const key=rowKey(job.row);byRow.set(key,[...(byRow.get(key)??[]),job])}
   for(const list of byRow.values()){
    const row=list[0].row;let docs:DocumentRef[]=[],failure='';try{docs=await documents(row)}catch(e){failure=(e as Error).message}
    for(const {col,key} of list){
     if(generation.current!==run||!active.current)return;
     let result:Result={answer:'Non trouvé',evidence:[],engine};
     try{
      if(failure)throw Error(failure);
      if(!docs.length)result.answer='Aucun document exploitable';
      else if(engine==='documentary')result=extractMatrixCell(col,docs);
      else {
       const answers:string[]=[],citations:Proof[]=[];
       for(let i=0;i<docs.length;i+=4){
        if(generation.current!==run||!active.current)return;
        const batch=docs.slice(i,i+4),response=await api<{answer:string;references:{id:string;kind:'source'|'card';version:number;quote:string}[]}>('/chat/context','POST',{question:matrixPrompt(col),context:batch.map(({id,version,kind})=>({id,version,kind}))});
        const valid=response.references.flatMap(ref=>{const doc=batch.find(d=>d.id===ref.id&&d.kind===ref.kind&&d.version===ref.version);return doc&&ref.quote.length>=12&&doc.text.includes(ref.quote)?[{id:doc.id,kind:doc.kind,version:doc.version,name:doc.name,quote:ref.quote}]:[]});
        if(valid.length){answers.push(response.answer);citations.push(...valid)}
       }
       result={...compactMatrixValue(answers.join('\n\n')||'Aucun passage trouvé.',col.type),evidence:citations.slice(0,12),engine};
      }
     }catch(e){if([403,429,503].includes((e as {status?:number}).status||0)){setError((e as Error).message);return}result={answer:'Analyse non effectuée',evidence:[],error:(e as Error).message,engine}}
     if(generation.current!==run||!active.current)return;
     setResults(old=>({...old,[key]:result}));setProgress(n=>n+1);
    }
   }
   if(generation.current===run&&active.current)setNotice('Analyse terminée. Relisez les résultats et leurs sources.');
  }finally{if(generation.current===run&&active.current)setRunning(false)}
 }
 async function save(){
  if(saving||running||!visibleRows.length)return;setSaving(true);setError('');
  const current=scope;try{
   const safe=cleanMatrixResults(config,results,data),value=data.demo?{...config,rows:visibleRows,results:safe,id:config.id||crypto.randomUUID()}:await api<Config>('/matrices','POST',{...config,rows:visibleRows,results:safe});
   if(!active.current||scopeRef.current!==current)return;
   setConfig({...value,results:undefined});setResults(value.results||{});
   setSaved(old=>{const next=[...old.filter(c=>c.id!==value.id),value];if(data.demo)try{sessionStorage.setItem('matrix-demo:'+data.user.id,JSON.stringify(next))}catch{}return next});
   setNotice(data.demo?'Matrice enregistrée pour cette session de démonstration.':'Matrice enregistrée.');
  }catch(e){if(active.current&&scopeRef.current===current)setError((e as Error).message)}finally{if(active.current&&scopeRef.current===current)setSaving(false)}
 }
 function csv(){
  const quote=(value:string)=>'"'+(/^[=+@\-\t\r]/.test(value)?"'":'')+value.replaceAll('"','""')+'"';
  const lines=[['Dossier / document',...config.columns.flatMap(c=>[c.label||c.question,'Sources et versions','Vérification'])],...rows.map(row=>[rowName(row)||'Indisponible',...config.columns.flatMap(col=>{const value=results[cellKey(row,col)],st=status(row,col);return [st==='stale'?'À actualiser':value?.error||value?.answer||'',st==='stale'?'':visibleMatrixProofs(row,value,data).map(e=>e.name+' · v'+e.version+' · '+e.quote).join('\n'),resultLabel(st)]})])];
  const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='matrice-tacivora.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 function review(approved:boolean){
  if(!selectedKey||data.user.role==='reader'||running||approved&&selectedStatus!=='pending'||!approved&&selectedStatus!=='verified')return;
  setResults(old=>({...old,[selectedKey]:{...old[selectedKey],reviewed:approved,reviewedBy:approved?data.user.name:undefined,reviewedAt:approved?new Date().toISOString():undefined}}));
 }
 function moveReview(step:number){
  const list=cells.filter(c=>c.status==='pending'||c.key===selectedKey);if(!list.length)return;
  const index=list.findIndex(c=>c.key===selectedKey);const next=list[(index+step+list.length)%list.length];select(next.row,next.col);
 }
 function keyboard(event:KeyboardEvent<HTMLButtonElement>,r:number,c:number){
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();const rr=Math.max(0,Math.min(rows.length-1,r+(event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0))),cc=Math.max(0,Math.min(config.columns.length,c+(event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0)));
  const next=event.key==='Home'?0:event.key==='End'?config.columns.length:cc;
  table.current?.querySelector<HTMLButtonElement>('[data-mx-cell="'+rr+':'+next+'"]')?.focus();
 }
 const options:Row[]=lineType==='client'?data.clients.map(c=>({id:c.id,clientId:c.id,kind:'client'})):sources.map(s=>({id:s.id,clientId:s.client!,kind:'source'}));
 if(!currentScope)return null;
 return <section className="mx-workspace" data-density={density}><header className="mx-heading"><div><h1>{config.name==='Ma matrice'?'Matrice':config.name}</h1><p>Comparez les dossiers, vérifiez les réponses à partir de leurs sources.</p></div><div className="mx-heading-actions"><details className="mx-options mx-templates"><summary><LayoutTemplate size={15}/> Modèles <ChevronDown size={12}/></summary><div className="mx-options-panel"><strong>Modèles d’analyse</strong>{templates.map(t=><button key={t.name} type="button" disabled={running} onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');applyTemplate(t.name,t.columns)}}><span>{t.name}<small>{t.description}</small></span></button>)}{saved.length>0&&<><strong>Réutiliser les colonnes</strong>{saved.map(t=><button key={t.id} type="button" disabled={running} onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');applyTemplate(t.name+' · copie',t.columns.map(({id,...col})=>col))}}>{t.name}</button>)}</>}</div></details><button type="button" disabled={saving||running||!visibleRows.length} onClick={()=>void save()}><Save size={15}/> Enregistrer</button></div></header>
 <div className="mx-frame"><div className="mx-actions"><button className="mx-add" type="button" onClick={()=>setChooser(!chooser)} aria-expanded={chooser} disabled={running||visibleRows.length>=30}><Plus size={15}/> Dossier</button><button className="mx-add" type="button" aria-label="Ajouter une colonne" disabled={running||config.columns.length>=8} onClick={()=>setEditor({id:crypto.randomUUID(),label:'',question:'',type:'text'})}><Plus size={15}/> Colonne</button><span className="mx-divider"/>
 <label className="mx-search"><Search size={14}/><input aria-label="Rechercher dans la matrice" placeholder="Rechercher…" value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button type="button" aria-label="Effacer la recherche" onClick={()=>setSearch('')}><X size={13}/></button>}</label>
 <select aria-label="Filtrer les résultats" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tous les résultats</option><option value="review">À vérifier ({pending.length})</option><option value="incomplete">À compléter ({incomplete.length})</option><option value="verified">Dossiers vérifiés</option></select>
 <span className="mx-spacer"/>{running?<button type="button" className="mx-primary" onClick={()=>{generation.current++;setRunning(false)}}><Square size={13}/> Arrêter</button>:<button type="button" className="mx-primary" disabled={!visibleRows.length||!incomplete.length} onClick={()=>void analyze('remaining')}><Play size={14}/> Analyser</button>}
 <details className="mx-options"><summary aria-label="Options de la matrice"><MoreHorizontal size={19}/></summary><div className="mx-options-panel"><label>Nom de la matrice<input value={config.name} maxLength={100} onChange={e=>setConfig({...config,name:e.target.value})}/></label>
 <label>Hauteur des lignes<select value={density} onChange={e=>setDensity(e.target.value as typeof density)}><option value="compact">Compacte</option><option value="standard">Standard</option><option value="expanded">Détaillée</option></select></label>
 <label>Mode d’analyse<select value={engine} disabled={running} onChange={e=>setEngine(e.target.value as typeof engine)}><option value="documentary">Documentaire</option>{!data.demo&&data.ai?.enabled&&<option value="ai">Synthèse IA</option>}</select></label>
 {!data.demo&&<label className="mx-share"><input type="checkbox" checked={config.shared||false} disabled={running||Boolean(config.authorId&&config.authorId!==data.user.id)} onChange={e=>setConfig({...config,shared:e.target.checked})}/> Partager avec les membres autorisés</label>}
 <button type="button" disabled={running||!rows.length} onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');void analyze('visible')}}><RotateCw size={14}/> Analyser les dossiers affichés</button>
 <button type="button" disabled={running||!visibleRows.length} onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');if(!Object.keys(results).length||window.confirm('Relancer toutes les cellules, y compris les résultats vérifiés ?'))void analyze('all')}}><RotateCw size={14}/> Tout réanalyser</button>
 <button type="button" disabled={running||!Object.keys(results).length} onClick={csv}><Download size={14}/> Exporter les dossiers affichés</button>
 {saved.length>0&&<><strong>Matrices enregistrées</strong>{saved.map(value=><button key={value.id} type="button" disabled={running} onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');change(value,true)}}>{value.name}</button>)}</>}
 </div></details>
 {chooser&&<div className="mx-picker" role="dialog" aria-modal="false" aria-label="Ajouter des lignes" onKeyDown={e=>{if(e.key==='Escape'){setChooser(false);e.stopPropagation()}}}><header><div className="mx-picker-tabs"><button type="button" aria-pressed={lineType==='client'} onClick={()=>setLineType('client')}>Dossiers</button><button type="button" aria-pressed={lineType==='source'} onClick={()=>setLineType('source')}>Documents</button></div><button type="button" aria-label="Fermer le choix des lignes" onClick={()=>setChooser(false)}><X size={16}/></button></header><input autoFocus aria-label="Rechercher une ligne" placeholder="Rechercher…" value={query} onChange={e=>setQuery(e.target.value)}/><div className="mx-picker-list">{options.filter(r=>normalize(rowName(r)||'').includes(normalize(query))).map(row=><label key={rowKey(row)}><input type="checkbox" checked={visibleRows.some(r=>rowKey(r)===rowKey(row))} disabled={running||visibleRows.length>=30&&!visibleRows.some(r=>rowKey(r)===rowKey(row))} onChange={e=>change({...config,rows:e.target.checked?[...visibleRows,row]:visibleRows.filter(r=>rowKey(r)!==rowKey(row))})}/>{row.kind==='client'?<FolderClosed size={15}/>:<FileText size={15}/>}<span>{rowName(row)}{row.kind==='source'&&<small>{data.clients.find(c=>c.id===row.clientId)?.name}</small>}</span></label>)}{!options.length&&<p>Aucun document ou dossier disponible.</p>}</div><footer><button type="button" onClick={onImport}>Importer des documents</button><button type="button" onClick={()=>setChooser(false)}>Terminer</button></footer></div>}
 </div>
 {(error||notice)&&<p role={error?'alert':'status'} className={error?'mx-error':'mx-notice'}>{error||notice}</p>}
 {running&&<div className="mx-progress" role="status"><LoaderCircle size={14} className="spin"/><span>{progress} / {total} cellules analysées</span><progress max={total||1} value={progress}/></div>}
 <div className={'mx-body'+(selectedRow?' mx-has-inspector':'')}>
 <div className="mx-table-scroll"><table ref={table} aria-label="Matrice des dossiers" style={{minWidth:Math.max(640,190+config.columns.length*158)}}><colgroup><col style={{width:190}}/>{config.columns.map(col=><col key={col.id}/>)}</colgroup><thead><tr><th scope="col"><button className="mx-column-heading" type="button" onClick={()=>setSort(sort==='asc'?'desc':'asc')}><FolderClosed size={14}/> Dossier <span className="mx-spacer"/>{sort==='desc'?<ArrowDown size={12}/>:<ArrowUp size={12}/>}</button></th>{config.columns.map(col=><th key={col.id} scope="col"><button type="button" className="mx-column-heading" disabled={running} title={col.question} onClick={()=>setEditor({...col,label:col.label||col.question,type:col.type||'text'})}>{col.type==='person'?<UserRound size={13}/>:col.type==='date'?<CalendarDays size={13}/>:col.type==='list'||col.type==='action'?<ListChecks size={13}/>:<FileText size={13}/>}<span>{col.label||col.question}</span><ChevronDown size={12}/></button></th>)}</tr></thead><tbody>
 {rows.map((row,r)=>{const count=sourceRows(row).length;return <tr key={rowKey(row)}><th scope="row"><button type="button" className="mx-row-button" data-selected={selection?.row===rowKey(row)&&selection.column===null} data-mx-cell={r+':0'} onKeyDown={event=>keyboard(event,r,0)} onClick={()=>select(row,null)}><FolderClosed size={15}/><span><strong>{rowName(row)||'Dossier indisponible'}</strong><small>{count} source{count===1?'':'s'}</small></span></button></th>{config.columns.map((col,c)=>{const key=cellKey(row,col),value=results[key],st=status(row,col),answer=st==='stale'?'À actualiser':value?.error?'Analyse échouée':value?.answer||'—';return <td key={col.id}><button type="button" className="mx-cell" aria-label={(rowName(row)||'Dossier')+' · '+(col.label||col.question)+' · '+resultLabel(st)} data-mx-cell={r+':'+(c+1)} data-selected={selectedKey===key} data-status={st} onKeyDown={event=>keyboard(event,r,c+1)} onClick={()=>select(row,col)} title={resultLabel(st)}>
 <span className="mx-cell-answer">{answer.replace(/\n+/g,' · ')}</span><span className="mx-cell-status" aria-hidden="true">{value?.conflict&&st!=='stale'?<AlertCircle size={13}/>:statusIcon(st)}</span></button></td>})}</tr>})}
 </tbody></table>
 {!visibleRows.length?<div className="mx-empty"><span><ClipboardList size={23}/></span><h2>Composez votre matrice</h2><p>Ajoutez des dossiers ou choisissez un modèle de questions.</p><button type="button" onClick={()=>setChooser(true)}><Plus size={14}/> Ajouter des dossiers</button></div>:!rows.length?<div className="mx-empty"><h2>Aucun résultat</h2><p>Essayez un autre filtre ou une autre recherche.</p><button type="button" onClick={()=>{setFilter('all');setSearch('')}}>Réinitialiser les filtres</button></div>:null}
 </div>
 {selectedRow&&<aside ref={panel} className="mx-inspector" aria-label="Inspection de la cellule" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();closeSelection()}}}><header><div><small>{rowName(selectedRow)}</small><h2>{selectedCol?.label||selectedCol?.question||'Sources du dossier'}</h2></div><button type="button" aria-label="Fermer l’inspection" onClick={closeSelection}><X size={17}/></button></header>
 {selectedCol?<><div className="mx-inspector-summary"><span className="mx-review-state" data-status={selectedStatus}>{statusIcon(selectedStatus)} {resultLabel(selectedStatus)}</span>{pending.length>0&&<div className="mx-review-nav"><button type="button" aria-label="Cellule précédente à vérifier" onClick={()=>moveReview(-1)}><ChevronLeft size={15}/></button><button type="button" aria-label="Cellule suivante à vérifier" onClick={()=>moveReview(1)}><ChevronRight size={15}/></button></div>}</div><p className="mx-question">{selectedCol.question}</p>
 <div className="mx-answer">{editing?<><label>Modifier la réponse<textarea aria-label="Réponse de la cellule" maxLength={2000} value={editText} onChange={e=>setEditText(e.target.value)} rows={5}/></label><div className="mx-edit-actions"><button type="button" onClick={()=>setEditing(false)}>Annuler</button><button type="button" className="mx-primary" disabled={!editText.trim()||running} onClick={()=>{setResults(old=>({...old,[selectedKey]:{...old[selectedKey],answer:editText.trim(),items:[],reviewed:false,reviewedAt:undefined,reviewedBy:undefined,updatedBy:data.user.name,updatedAt:new Date().toISOString()}}));setEditing(false)}}>Appliquer</button></div></>:<><h3>Réponse</h3><p>{selectedStatus==='stale'?'Une source a changé. Relancez l’analyse.':selectedResult?.error||selectedResult?.answer||'Cette cellule n’a pas encore été analysée.'}</p>{selectedResult?.conflict&&selectedStatus!=='stale'&&<small>Plusieurs valeurs différentes sont présentes dans les sources.</small>}</>}</div>
 <div className="mx-inspector-actions">{data.user.role!=='reader'&&selectedStatus==='pending'&&<button type="button" className="mx-primary" disabled={running||editing} onClick={()=>review(true)}><CheckCircle2 size={14}/> Vérifier</button>}{data.user.role!=='reader'&&selectedStatus==='verified'&&<button type="button" disabled={running} onClick={()=>review(false)}>Rouvrir</button>}<button type="button" disabled={running||editing} onClick={()=>void analyze('cell',selection!)}><RotateCw size={14}/> Relancer</button>{data.user.role!=='reader'&&selectedResult&&!['stale','error'].includes(selectedStatus)&&!editing&&<button type="button" disabled={running} onClick={()=>{setEditText(selectedResult.answer);setEditing(true)}}>Modifier</button>}</div>
 <section className="mx-proofs" aria-label="Sources utilisées"><header><h3>Sources</h3><small>{proofs.length} passage{proofs.length===1?'':'s'}</small></header>{proof?<><div className="mx-proof-nav">{proofs.map((ref,i)=><button type="button" key={ref.kind+ref.id+i} aria-label={'Passage '+(i+1)+' : '+ref.name} aria-pressed={i===proofIndex} onClick={()=>setProofIndex(i)}>{i+1}</button>)}</div><EvidenceReader proof={proof} data={data} clientId={selectedRow.clientId} onSource={onSource} onCard={onCard}/></>:<p className="mx-muted">Aucun passage source vérifiable pour cette cellule.</p>}</section></>:<><div className="mx-source-list">{sourceRows(selectedRow).map(ref=><button key={ref.kind+ref.id} type="button" onClick={()=>{if(ref.kind==='source')onSource(ref.id);else{const card=published.find(c=>c.id===ref.id);if(card)onCard(card)}}}><FileText size={15}/><span>{ref.name}<small>Version {ref.version}</small></span><ChevronRight size={13}/></button>)}{!sourceRows(selectedRow).length&&<p className="mx-muted">Aucune source disponible.</p>}</div><button type="button" disabled={running} onClick={()=>change({...config,rows:visibleRows.filter(r=>rowKey(r)!==rowKey(selectedRow))})}>Retirer de la matrice</button></>}
 </aside>}
 </div>
 <footer className="mx-footer"><span>{rows.length} / {visibleRows.length} dossier{visibleRows.length===1?'':'s'} · {config.columns.length} colonnes</span><span className="mx-footer-spacer"/><span><Check size={13}/> {verified.length} vérifié{verified.length===1?'':'s'}</span><button type="button" disabled={!pending.length} onClick={()=>{setFilter('review');const first=pending[0];if(first)select(first.row,first.col)}}><span className="mx-status-dot"/> {pending.length} à vérifier</button><span>{incomplete.length} à compléter</span></footer>
 </div>
 {editor&&<Modal title="Colonne" onClose={()=>setEditor(null)} footer={<><button className="mx-editor-delete" disabled={running||config.columns.length===1||!config.columns.some(c=>c.id===editor.id)} onClick={()=>{change({...config,columns:config.columns.filter(c=>c.id!==editor.id)});setEditor(null)}}>Supprimer</button><button disabled={running||!editor.label?.trim()||!editor.question.trim()} onClick={()=>{change({...config,columns:config.columns.some(c=>c.id===editor.id)?config.columns.map(c=>c.id===editor.id?editor:c):[...config.columns,editor]});setEditor(null)}}>Appliquer</button></>}><div className="mx-column-editor"><label>Nom<input autoFocus maxLength={80} value={editor.label||''} onChange={e=>setEditor({...editor,label:e.target.value})}/></label><label>Type<select aria-label="Type de colonne" value={editor.type||'text'} onChange={e=>setEditor({...editor,type:e.target.value as Column['type']})}><option value="text">Texte court</option><option value="person">Contact</option><option value="date">Date</option><option value="list">Liste</option><option value="action">Actions</option></select></label><label>Question<textarea rows={3} maxLength={300} value={editor.question} onChange={e=>setEditor({...editor,question:e.target.value})}/></label></div></Modal>}
 </section>
}

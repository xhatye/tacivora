import {useMemo,useState,useSyncExternalStore} from 'react';
import {ReactFlow,Background,Controls,Panel,Position,type Node,type Edge} from '@xyflow/react';
import dagre from '@dagrejs/dagre';
import {dossierRelations,downstreamObjects,type RelationKind} from './dossier-relations';
import type {Card,State} from './types';
import RelationExtraction from './RelationExtraction';
import '@xyflow/react/dist/style.css';
import './dossier-relations.css';

const mobileQuery='(max-width:760px)';
function subscribeWidth(cb:()=>void){const query=matchMedia(mobileQuery);query.addEventListener('change',cb);return ()=>query.removeEventListener('change',cb)}
const names:Record<RelationKind,string>={client:'Dossier',source:'Document',card:'Consigne',task:'Action',point:'Point à clarifier'};
type Props={data:State;clientId:string;onCard:(card:Card)=>void;onSource:(id:string)=>void;onSteps:()=>void;onSummary:()=>void;mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<unknown>};
export default function DossierRelations(props:Props){return <Relations key={props.clientId+':'+props.data.user.id+':'+props.data.user.role} {...props}/>}
function Relations({data,clientId,onCard,onSource,onSteps,onSummary,mutate}:Props){
 const mobile=useSyncExternalStore(subscribeWidth,()=>matchMedia(mobileQuery).matches,()=>false);
 const model=useMemo(()=>dossierRelations(data,clientId),[data,clientId]);
 const [selected,setSelected]=useState(()=>model.nodes.find(n=>n.kind==='source')?.id||''),[query,setQuery]=useState(''),[limit,setLimit]=useState(60);
 const [extracting,setExtracting]=useState(false),[extractingBusy,setExtractingBusy]=useState(false);
 const current=model.nodes.find(n=>n.id===selected),downstream=useMemo(()=>downstreamObjects(selected,model.edges),[selected,model.edges]);
 const matches=model.nodes.filter(n=>(n.title+' '+names[n.kind]).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()));
 const graph=useMemo(()=>{
  const focus=new Set([selected,...downstream]);for(let changed=true;selected&&changed;){changed=false;for(const e of model.edges)if(focus.has(e.target)&&!focus.has(e.source)){focus.add(e.source);changed=true}}
  const visible=(selected?model.nodes.filter(n=>focus.has(n.id)):model.nodes).slice(0,limit),ids=new Set(visible.map(n=>n.id));
  if(selected){const n=model.nodes.find(n=>n.id===selected);if(n&&!ids.has(n.id)){visible.push(n);ids.add(n.id)}}
  const links=model.edges.filter(e=>ids.has(e.source)&&ids.has(e.target));
  const layout=new dagre.graphlib.Graph().setDefaultEdgeLabel(()=>({}));layout.setGraph({rankdir:mobile?'TB':'LR',nodesep:28,ranksep:mobile?60:110,marginx:24,marginy:24});
  visible.forEach(n=>layout.setNode(n.id,{width:224,height:86}));links.forEach(e=>layout.setEdge(e.source,e.target));dagre.layout(layout);
  const nodes:Node[]=visible.map(n=>{const p=layout.node(n.id);return {id:n.id,position:{x:p.x-112,y:p.y-43},sourcePosition:mobile?Position.Bottom:Position.Right,targetPosition:mobile?Position.Top:Position.Left,draggable:false,connectable:false,data:{label:<><small>{names[n.kind]}</small><strong>{n.title}</strong></>},className:'relation-node'+(n.id===selected?' selected':downstream.has(n.id)?' downstream':''),style:{width:224,height:86}}});
  const edges:Edge[]=links.map(e=>({id:e.id,source:e.source,target:e.target,type:'smoothstep',className:e.source===selected||downstream.has(e.source)?'relation-edge selected':'relation-edge',data:{relationship:e.label}}));return {nodes,edges};
 },[model,selected,downstream,limit,mobile]);
 function open(){if(!current)return;if(current.kind==='source')onSource(current.recordId);else if(current.kind==='card'){const card=data.cards.find(c=>c.id===current.recordId);if(card)onCard(card)}else if(current.kind==='task')onSteps();else if(current.kind==='point')onSummary()}
 const related=model.edges.filter(e=>e.source===selected||e.target===selected);
 return <section className="dossier-relations" aria-label="Relations du dossier"><header><div><h2>Ontologie du dossier</h2><p>Voyez quels documents sont cités par les consignes et quelles références appuient les actions.</p></div><span>{model.nodes.length} éléments · {model.edges.length} liens</span></header>
 <div className={'relations-layout'+(extracting?' extracting':'')}><div className="relations-canvas" aria-label="Carte interactive des relations"><ReactFlow key={limit+selected+mobile+extracting} nodes={graph.nodes} edges={graph.edges} fitView fitViewOptions={{padding:{top:"70px",bottom:"30px",left:"24px",right:"24px"}}} minZoom={0.15} maxZoom={1.6} nodesDraggable={false} nodesConnectable={false} edgesFocusable={false} deleteKeyCode={null} onNodeClick={(_,n)=>setSelected(n.id)} onPaneClick={()=>setSelected('')} preventScrolling={false}><Background gap={24} size={1}/><Controls showInteractive={false}/><Panel position="top-right" className="relations-tools"><button type="button" className="button secondary" onClick={()=>setSelected('')}>Tout voir</button>{['admin','manager'].includes(data.user.role)&&<button type="button" className="button" disabled={extractingBusy} onClick={()=>setExtracting(!extracting)}>{extracting?'Inspecter la carte':'Extraire par IA'}</button>}</Panel></ReactFlow></div>
 <aside className="relations-inspector">{extracting?<><h3>Extraction par IA</h3><RelationExtraction embedded initialDocumentId={current?.kind==='source'?current.recordId:undefined} data={data} clientId={clientId} onCard={onCard} onSource={onSource} onSteps={onSteps} mutate={mutate} onBusyChange={setExtractingBusy} onDocumentsChange={ids=>setSelected(ids.length===1?'source:'+ids[0]:'')} onApplied={ids=>{setSelected('task:'+ids[0]);setExtracting(false)}}/></>:<><label>Rechercher un élément<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Document, consigne, action…"/></label>
 {current?<div className="relation-detail"><small>{names[current.kind]}</small><h3>{current.title}</h3><p>{current.detail}</p>{current.kind!=='client'&&<button className="button secondary" onClick={open}>{current.kind==='source'?'Consulter le document':current.kind==='card'?'Ouvrir la consigne':current.kind==='point'?'Voir le point à clarifier':'Voir les étapes de reprise'}</button>}
 <h4>Liens enregistrés</h4>{related.map(e=>{const n=model.nodes.find(n=>n.id===(e.source===selected?e.target:e.source))!;return <button className="relation-neighbor" key={e.id} onClick={()=>setSelected(n.id)}><small>{e.label} · {names[n.kind]}</small><span>{n.title}</span></button>})}
 {current.kind==='source'&&<p className="relation-footnote">{downstream.size} élément{downstream.size!==1?'s':''} relié{downstream.size!==1?'s':''} en aval. Ces liens indiquent les références à examiner si le document change.</p>}<button className="text-button" onClick={()=>setSelected('')}>Tous les éléments</button></div>:<p className="relation-hint">Sélectionnez un élément pour consulter ses liens et ouvrir sa fiche.</p>}
 {(!current||query)&&<div className="relations-object-list" aria-label="Éléments du dossier">{matches.slice(0,limit).map(n=><button key={n.id} onClick={()=>setSelected(n.id)}><small>{names[n.kind]}</small><span>{n.title}</span></button>)}{!matches.length&&<p>Aucun élément pour cette recherche.</p>}</div>}
 </>}</aside></div>{model.nodes.length>limit&&<button className="button secondary" onClick={()=>setLimit(n=>n+60)}>Afficher davantage d’éléments ({Math.min(limit,model.nodes.length)}/{model.nodes.length})</button>}
 </section>;
}

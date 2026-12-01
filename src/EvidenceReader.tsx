import {useEffect,useRef,useState} from 'react';
import {FileText,ArrowUpRight,AlertCircle} from 'lucide-react';
import type {Card,Source,State} from './types';
import type {Proof} from './matrix-model';
import {api} from './api';
import './evidence-reader.css';
type Props={proof:Proof;data:State;clientId:string;onSource:(id:string)=>void;onCard:(card:Card)=>void;onQuote?:()=>void};
export function evidenceAccessible(proof:Proof,data:State,clientId:string){
 if(!data.clients.some(c=>c.id===clientId))return false;
 if(proof.kind==='card')return data.cards.some(c=>c.id===proof.id&&c.client===clientId&&c.version===proof.version&&c.status==='published'&&!c.invalidated);
 return data.sources.some(s=>s.id===proof.id&&s.client===clientId&&s.version===proof.version&&!s.deleted)&&(data.user.role!=='reader'||data.cards.some(c=>c.client===clientId&&c.status==='published'&&!c.invalidated&&c.sourceIds.includes(proof.id)));
}
export default function EvidenceReader({proof,data,clientId,onSource,onCard,onQuote}:Props){
 const allowed=evidenceAccessible(proof,data,clientId);
 const key=JSON.stringify([data.tenant.id??data.tenant.name,data.user.id,data.user.role,clientId,proof.kind,proof.id,proof.version,proof.quote]);
 const [loaded,setLoaded]=useState<{key:string;text?:string;error?:string}>(),[full,setFull]=useState(false),[retry,setRetry]=useState(0);
 const mark=useRef<HTMLElement>(null);
 useEffect(()=>{
  let active=true;setFull(false);setLoaded(undefined);
  if(!allowed)return;
  async function load(){
   try{
    let content:string|undefined;
    if(proof.kind==='card'){const card=data.cards.find(c=>c.id===proof.id&&c.version===proof.version&&c.client===clientId&&c.status==='published'&&!c.invalidated);content=card?.content}
    else{const source=await api<Source>('/sources/'+encodeURIComponent(proof.id));if(source.id!==proof.id||source.client!==clientId||source.version!==proof.version||source.deleted)throw Error('La source a changé. Relancez l’analyse.');content=source.text}
    if(!content||!proof.quote.trim()||!content.includes(proof.quote))throw Error('Le passage exact ne correspond plus au texte de la source.');
    if(active)setLoaded({key,text:content})
   }catch(error){if(active)setLoaded({key,error:(error as Error).message})}
  }
  void load();return()=>{active=false};
 },[key,allowed,retry]);
 const record=allowed&&loaded?.key===key?loaded:undefined;
 const text=record?.text,offset=text?.indexOf(proof.quote)??-1,verified=offset>=0;
 useEffect(()=>{if(verified&&full)mark.current?.scrollIntoView({block:'nearest',inline:'nearest'})},[key,verified,full]);
 const pageLabel=verified?text!.slice(0,offset).match(/\[Pages? [\d, ]+\]/g)?.at(-1)?.replace(/[\[\]]/g,''):undefined;
 const start=full?0:Math.max(0,offset-800),end=full?text?.length:Math.min(text?.length??0,offset+proof.quote.length+900);
 const matches=verified&&text!.indexOf(proof.quote,offset+1)!==-1;
 return <section className="evidence-reader" aria-label="Passage source">
  <header><span><FileText size={14}/>{proof.name}</span><small>v{proof.version}{pageLabel?' · '+pageLabel:''}</small></header>
  {!allowed?<p role="status">Source indisponible ou version modifiée.</p>:!record?<p role="status">Vérification du passage…</p>:record.error?<div role="alert" className="evidence-error"><AlertCircle size={15}/><p>{record.error}</p><button type="button" onClick={()=>setRetry(n=>n+1)}>Réessayer</button></div>:verified&&<>
    <div className="evidence-context" tabIndex={0} aria-label="Texte de la source surligné"><p>{start>0?'…\n':''}{text!.slice(start,offset)}<mark ref={mark}>{proof.quote}</mark>{text!.slice(offset+proof.quote.length,end)}{end!<text!.length?'\n…':''}</p></div>
    {matches&&<small>Ce passage apparaît plusieurs fois ; première occurrence affichée.</small>}
    <div className="evidence-footer">{onQuote&&<button type="button" onClick={onQuote}>Préciser ce passage</button>}<button type="button" onClick={()=>setFull(v=>!v)}>{full?'Réduire le texte':'Lire le texte complet'}</button><button type="button" onClick={()=>{if(proof.kind==='source')onSource(proof.id);else{const card=data.cards.find(c=>c.id===proof.id&&c.version===proof.version&&c.client===clientId&&c.status==='published'&&!c.invalidated);if(card)onCard(card)}}}>Ouvrir {proof.kind==='source'?'le document':'la fiche'} <ArrowUpRight size={13}/></button></div>
  </>}
 </section>
}

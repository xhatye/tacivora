import {useRef,useState} from 'react';
import {Check,FileSpreadsheet,FileText,LoaderCircle,Trash2,Upload} from 'lucide-react';
import {extractDocument} from './document-input';
import {portfolioFormats} from './portfolio-workbook';
import {Button,Heading} from './ui';
import type {State} from './types';
import './import-choices.css';
type Entry={id:string;name:string;type:string;content:string;clientId:string;error?:string;suggested?:boolean};
type Props={data:State;clientId?:string;compact?:boolean;mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<any>;onDone?:()=>void;onImportPortfolio?:()=>void};
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export default function ImportDocuments({data,clientId='',compact=false,mutate,onDone,onImportPortfolio}:Props){const[entries,setEntries]=useState<Entry[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState<any>(null);const input=useRef<HTMLInputElement>(null);
 async function choose(files:FileList|null){if(!files?.length)return;if(files.length+entries.length>20){setError('La limite est de 20 documents par lot.');return}setBusy(true);setError('');setResult(null);const added:Entry[]=[];for(const f of Array.from(files)){try{if(portfolioFormats.some(format=>f.name.toLowerCase().endsWith(format)))throw new Error(onImportPortfolio?'Pour ajouter une liste de dossiers TVA, choisissez « Importer un tableur TVA ».':'Un administrateur peut importer ce tableur depuis Reprise TVA.');const doc=await extractDocument(f);const candidates=data.clients.filter(c=>normalize(c.name).length>=4&&normalize(f.name).includes(normalize(c.name)));added.push({...doc,id:crypto.randomUUID(),clientId:clientId||(candidates.length===1?candidates[0].id:''),suggested:!clientId&&candidates.length===1})}catch(e){added.push({id:crypto.randomUUID(),name:f.name,type:'',content:'',clientId,error:(e as Error).message})}}setEntries(old=>[...old,...added]);setBusy(false);if(input.current)input.current.value=''}
 async function upload(){setError('');setBusy(true);try{const response=await mutate('/imports','POST',{documents:entries.map(({name,type,content,clientId})=>({name,type,content,clientId}))},'Documents ajoutés aux dossiers sélectionnés.');setResult(response);setEntries([]);onDone?.()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 const chars=entries.reduce((n,d)=>n+d.content.length,0),ready=entries.length>0&&entries.every(e=>!e.error&&e.clientId)&&chars<=600000;
 return <div className="hw-import">
 {!compact&&<Heading eyebrow="" title="Importer des fichiers"/>}
 <div className={'hw-import-choices'+(compact?'':' import-choice-grid')}>
   <section className="hw-import-choice import-clickable" data-tone="blue" data-tour="import-documents" aria-label="Documents pour un dossier client"
     onClick={event=>{if(!busy&&event.target instanceof Element&&!event.target.closest('button,input,details,a'))input.current?.click()}}>
     {!compact&&<span className="import-choice-icon" aria-hidden="true"><FileText size={25}/></span>}
     <div>
       <h2>Ajouter des documents à un dossier</h2>
       <p>Rattachez vos procédures, notes de passation ou comptes rendus à un dossier client.</p>
       <p className="muted">DOCX, PDF avec texte sélectionnable, TXT, Markdown ou JSON Docling. Jusqu’à 20 fichiers de 1 Mo chacun.</p><details className="import-docling-help"><summary>Documents scannés ou tableaux complexes</summary><p>Convertissez le fichier localement avec Docling, puis importez son export JSON. Les pages et les lignes de tableaux sont conservées dans le texte source. Aucun service externe n’est appelé par cet import.</p><a href="https://docling-project.github.io/docling/" target="_blank" rel="noopener noreferrer" onClick={event=>event.stopPropagation()}>Documentation Docling</a></details>
     </div>
     <input hidden style={{display:'none'}} type="file" aria-label="Documents à joindre à un dossier" accept=".txt,.md,.pdf,.docx,.json" multiple ref={input} onChange={e=>{void choose(e.target.files)}}/>
     <Button variant="secondary" disabled={busy} onClick={()=>input.current?.click()}>{busy?<LoaderCircle size={16} className="spin"/>:<Upload size={16}/>}Choisir des documents</Button>
   </section>
   {onImportPortfolio&&<section className="hw-import-choice import-clickable" data-tone="green" data-tour="import-tva" aria-label="Tableur pour la reprise TVA"
     onClick={event=>{if(event.target instanceof Element&&!event.target.closest('button,input,details,a'))onImportPortfolio()}}>
     {!compact&&<span className="import-choice-icon" aria-hidden="true"><FileSpreadsheet size={25}/></span>}
     <div>
       <h2>Importer une liste de dossiers TVA</h2>
       <p>Ajoutez votre portefeuille TVA depuis un tableau contenant une ligne par dossier.</p>
       <p className="muted">Excel, ODS, CSV ou TSV. Un modèle Excel est disponible à l’étape suivante.</p>
     </div>
     <Button variant="secondary" onClick={onImportPortfolio}><Upload size={16}/>Importer un tableur TVA</Button>
   </section>}
 </div>
 {(data.demo||data.realDataAllowed===false)&&<p className="hw-note">Utilisez des fichiers fictifs dans cet espace.</p>}
 {!!entries.length&&<section className="hw-panel"><h3>Choisissez le dossier de chaque document</h3>{entries.map(entry=><div className="hw-import-row" key={entry.id}><FileText size={20}/><div><strong>{entry.name}</strong>{entry.error?<p className="form-error">{entry.error}</p>:<small>{entry.content.length.toLocaleString('fr-FR')} caractères lus{entry.suggested?' · dossier proposé depuis le nom du fichier':''}</small>}</div><label><span>Dossier de {entry.name}</span><select aria-label={'Dossier de '+entry.name} value={entry.clientId} disabled={busy||!!entry.error} onChange={e=>setEntries(old=>old.map(x=>x.id===entry.id?{...x,clientId:e.target.value,suggested:false}:x))}><option value="">Choisir un dossier</option>{data.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button className="icon-button" disabled={busy} aria-label={'Retirer '+entry.name} onClick={()=>setEntries(old=>old.filter(x=>x.id!==entry.id))}><Trash2 size={16}/></button></div>)}<p className="hw-note">{chars.toLocaleString('fr-FR')} / 600 000 caractères dans ce lot.</p><Button disabled={busy||!ready} onClick={()=>{void upload()}}>{busy?<LoaderCircle className="spin" size={16}/>:null}Importer {entries.length} document{entries.length===1?'':'s'}</Button></section>}
 {result&&<div className="hw-success" role="status"><Check size={20}/><div><strong>Import terminé</strong><p>{result.documents.filter((d:any)=>d.status==='imported').length} document(s) ajouté(s), {result.documents.filter((d:any)=>d.status==='unchanged').length} déjà présent(s). Retrouvez les documents dans l’onglet Sources du dossier client.</p></div></div>}{error&&<p className="form-error" role="alert">{error}</p>}
 </div>
}

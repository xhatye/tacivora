import {useState} from 'react';
import {Mic,Sparkles} from 'lucide-react';
import {api} from './api';
import {Button} from './ui';
import type {State} from './types';

export default function TrialAiActivation({data,onEnabled,compact=false}:{data:State;onEnabled:()=>Promise<unknown>;compact?:boolean}){
 const [open,setOpen]=useState(compact),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 if(data.demo||data.ai?.enabled||!data.ai?.available||data.user.role==='reader'||!data.clients.some(client=>client.dataScope==='fictional'))return null;
 async function activate(){setBusy(true);setError('');try{await api('/ai/trial','POST',{processorAcknowledged:confirmed});await onEnabled();setOpen(false)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <section className="trial-ai-activation" aria-label="Activer mes essais IA">{!compact&&<><div><Sparkles size={17}/><span>L’IA et la dictée sont désactivées pour vos essais.</span></div><Button variant="secondary" onClick={()=>setOpen(!open)}><Mic size={15}/>Activer pour mes essais</Button></>}{open&&<div className="trial-ai-details"><p>Vos textes et extraits audio seront envoyés à Cloudflare, qui héberge Gemma et Whisper. Cette activation personnelle concerne uniquement les dossiers fictifs ; les dossiers clients restent soumis à l’autorisation du cabinet.</p><label><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/>J’ai lu ces informations et j’utilise uniquement des données fictives pour ces essais.</label><Button disabled={!confirmed||busy} onClick={()=>void activate()}>{busy?'Activation…':'Activer l’IA et la dictée'}</Button><a href="/confidentialite">Informations de traitement</a>{error&&<p role="alert">{error}</p>}</div>}</section>;
}

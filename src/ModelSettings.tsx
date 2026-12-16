import {useState} from 'react';
import {Modal} from './ui';
import {byProvider,modelsFor,type ChatModel} from './chat-model';
import type {State} from './types';
import './chat-model.css';

type Props={data:State;mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<unknown>;go:(tab:string)=>void};
type Change={models:ChatModel[];enable:boolean;euOnly:boolean};
function Toggle({label,checked,disabled,click}:{label:string;checked:boolean;disabled:boolean;click:()=>void}){
 return <button type="button" className="tc-switch" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={click}><span/></button>;
}
export default function ModelSettings({data,mutate,go}:Props){
 const [pending,setPending]=useState<Change|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[limits,setLimits]=useState(false);
 const models=data.ai?.chatModels??[],euOnly=models[0]?.euOnly??false;
 const available=models.filter(m=>!euOnly||m.eu);
 const enabled=(items:ChatModel[])=>items.length>0&&items.every(m=>m.enabled);
 async function save(change:Change){
  if(busy)return;
  setBusy(true);setError('');
  try{
   const changes=change.models.map(m=>({modelId:m.id,enabled:change.enable,binding:m.binding}));
   await mutate('/settings/chat-model','PATCH',{changes,euOnly:change.euOnly,accepted:change.enable,revision:models[0]?.revision},'Modèles mis à jour.');
   setPending(null);
  }catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 function request(items:ChatModel[]){
  const enable=!enabled(items);
  const change={models:items.filter(m=>m.enabled!==enable),enable,euOnly};
  setError('');
  if(enable)setPending(change);else void save(change);
 }
 return <div className="tc-settings">
 <h2>Modèles IA</h2>
 <nav aria-label="Modèles IA">{['Fournisseurs','Limites'].map((name,i)=><button type="button" key={name} aria-pressed={limits===!!i} onClick={()=>setLimits(!!i)}>{name}</button>)}<button type="button" onClick={()=>go('team')}>Membres</button><button type="button" onClick={()=>go('ai')}>Paramètres</button></nav>
 {limits?<><div className="tc-providers">
 <div><span>Chat du cabinet<small>Plafond commun à tous les modèles</small></span><strong>{data.ai?.dailyLimit??0} / jour</strong></div>
 {models.map(m=><div key={m.id}><span>{m.label}<small>{m.enabled?'Autorisé':'Désactivé'}</small></span><strong>{m.limit} / mois</strong></div>)}</div>
 <button className="text-button" onClick={()=>go('usage')}>Consulter l’utilisation</button></>:<>
 <div className="tc-providers">
 <div><img src="/model-icons/Google.svg" width="30" height="30" alt=""/><span>Google<small>{modelsFor(data).base.label.replace(' de Google','')} · Modèle par défaut</small></span><button type="button" className="text-button" onClick={()=>go('ai')}>Gérer</button></div>
 </div>
 <h3>Modèles supplémentaires</h3>
 {models.length?<div className="tc-providers">
 <div><span>Hébergement dans l’UE uniquement<small>Limite les modèles supplémentaires du chat. Le modèle par défaut et la dictée restent inchangés.</small></span><Toggle label="Hébergement dans l’UE uniquement" checked={euOnly} disabled={busy} click={()=>void save({models:[],enable:false,euOnly:!euOnly})}/></div>
 <div><span>Tous les fournisseurs disponibles</span><Toggle label="Tous les fournisseurs disponibles" checked={enabled(available)} disabled={busy||!available.length} click={()=>request(available)}/></div>
 {byProvider(models).map(({name,models:group})=>{
  const items=group.filter(m=>available.includes(m));
  return <div key={name}><img src={'/model-icons/'+name+'.svg'} width="30" height="30" alt=""/><span>{name}<small>{group.map(m=>m.label).join(', ')}{group.every(m=>m.eu)?' · UE':!items.length?' · Hors sélection UE':''}</small></span>
  <Toggle label={name} checked={enabled(items)} disabled={busy||!items.length} click={()=>request(items)}/></div>
 })}
 </div>:<p>{data.ai?.realDataEnabled?'Aucun fournisseur supplémentaire configuré pour cet abonnement.':'Activez les outils des dossiers réels dans IA & connecteurs pour accéder aux fournisseurs configurés.'}</p>}
 </>}
 {error&&!pending&&<p role="alert">{error}</p>}
 {pending&&<Modal title="Autoriser ces modèles pour le cabinet ?" onClose={()=>{if(!busy){setPending(null);setError('')}}}>
 <p>Lorsqu’un membre choisit un de ces modèles, le prestataire reçoit sa demande, l’historique associé au modèle, les informations des dossiers accessibles dans le périmètre choisi et les documents retenus.</p>
 {byProvider(pending.models).map(({name,models:[m]})=><p key={name}><a href={m.policyUrl} target="_blank" rel="noopener noreferrer">{name} · {m.host} · conditions {m.version}</a></p>)}
 {error&&<p role="alert">{error}</p>}
 <button type="button" className="button primary" disabled={busy} onClick={()=>void save(pending)}>Accepter les conditions et autoriser</button>
 </Modal>}
 </div>
}

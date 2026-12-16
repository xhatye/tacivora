import {useState,type FormEvent} from 'react';
import {Bug,Building2,ExternalLink,HelpCircle,Monitor,UserRound} from 'lucide-react';
import {Avatar,Button,Heading} from './ui';
import {ROLE_LABELS,type State} from './types';
import type {AppearanceMode} from './WorkspaceAppearance';
import {PUBLIC_CONTACT} from './public-information';
import {WorkspaceIconPicker} from './WorkspaceIcons';
import './workspace-settings.css';

type Mutation=(path:string,method:string,body:unknown,message:string)=>Promise<unknown>;
const startViews={assistant:'Accueil · Agent',dashboard:'Pilotage',vat:'Reprise TVA',clients:'Dossiers'};
type StartView=keyof typeof startViews;
const startKey='tacivora:workspace-home:v2';

export function getStartView():StartView{
  try{
    const saved=localStorage.getItem(startKey);
    if(saved&&Object.hasOwn(startViews,saved))return saved as StartView;
    const previous=localStorage.getItem('tacivora:workspace-home');
    if(previous&&previous!=='dashboard'&&Object.hasOwn(startViews,previous))return previous as StartView;
  }catch{}
  return 'assistant';
}

export function CabinetIdentity({data,mutate}:{data:State;mutate:Mutation}){
  const [name,setName]=useState(data.tenant.name);
  const [description,setDescription]=useState(data.tenant.description||'');
  const [busy,setBusy]=useState(false);
  const admin=data.user.role==='admin';
  async function save(event:FormEvent){
    event.preventDefault();setBusy(true);
    try{await mutate('/settings/cabinet','PATCH',{name:name.trim(),description:description.trim()},'Informations du cabinet enregistrées.');setName(name.trim());setDescription(description.trim())}catch{}finally{setBusy(false)}
  }
  return <div className="ws-settings-grid"><section className="panel ws-settings-card">
    <h2><Building2 size={20}/> Identité du cabinet</h2>
    <p>Ces informations apparaissent dans l’espace de travail partagé.</p>
    <div className="workspace-icon-settings"><WorkspaceIconPicker className="workspace-icon" initials={data.tenant.name[0]?.toUpperCase()}/><span>Icône du cabinet</span></div>
    {admin?<form className="form-stack" onSubmit={save}>
      <label>Nom affiché<input value={name} maxLength={120} required autoComplete="organization" onChange={event=>setName(event.target.value)}/></label>
      <label>Description du cabinet<textarea value={description} maxLength={240} rows={3} onChange={event=>setDescription(event.target.value)}/></label>
      <Button type="submit" disabled={busy||!name.trim()||(name.trim()===data.tenant.name&&description.trim()===(data.tenant.description||''))}>Enregistrer le cabinet</Button>
    </form>:<dl><dt>Nom affiché</dt><dd>{data.tenant.name}</dd><dt>Description</dt><dd>{data.tenant.description||'À renseigner'}</dd></dl>}
  </section><SupportCard/></div>;
}

export function PersonalSettings({data,mutate,mode,chooseMode,onCabinet,sidebarHidden,onSidebar,onTour}:{data:State;mutate:Mutation;mode:AppearanceMode;
  chooseMode:(mode:AppearanceMode)=>void;onCabinet:()=>void;sidebarHidden:boolean;onSidebar:()=>void;onTour:()=>void}){
  const [name,setName]=useState(data.user.name);
  const [busy,setBusy]=useState(false);
  const [start,setStart]=useState(getStartView);
  const [status,setStatus]=useState('');
  async function save(event:FormEvent){
    event.preventDefault();setBusy(true);
    try{await mutate('/settings/profile','PATCH',{name:name.trim()},'Nom affiché enregistré.');setName(name.trim())}catch{}finally{setBusy(false)}
  }
  return <div className="page-enter ws-personal"><Heading eyebrow="" title="Mon compte" description="Votre nom dans l’équipe et vos préférences sur cet appareil."/>
    <div className="ws-settings-grid"><section className="panel ws-settings-card">
      <h2><UserRound size={20}/> Mon profil</h2><div className="ac-profile-summary"><Avatar user={data.user}/><div><strong>{data.user.name}</strong><p>{ROLE_LABELS[data.user.role]} · {data.tenant.name}</p></div></div>
      <form className="form-stack" onSubmit={save}><label>Nom affiché dans Tacivora<input value={name} autoComplete="name" maxLength={120} required onChange={event=>setName(event.target.value)}/></label>
      <Button type="submit" disabled={busy||!name.trim()||name.trim()===data.user.name}>Enregistrer mon profil</Button></form>
      {!data.demo&&<a className="text-button" href="/compte">Adresse e-mail et sécurité de connexion <ExternalLink size={15}/></a>}
    </section><section className="panel ws-settings-card">
      <h2><Monitor size={20}/> Préférences de cet appareil</h2>
      <div className="form-stack"><label>Apparence<select aria-label="Apparence" value={mode} onChange={event=>chooseMode(event.target.value as AppearanceMode)}><option value="system">Suivre le système</option><option value="light">Clair</option><option value="dark">Sombre</option></select></label>
      <label>Page à l’ouverture<select aria-label="Page à l’ouverture" value={start} onChange={event=>{const value=event.target.value as StartView;try{localStorage.setItem(startKey,value);setStart(value);setStatus('Page d’ouverture enregistrée.')}catch{setStatus('Les préférences ne peuvent pas être enregistrées dans ce navigateur.')}}}>{Object.entries(startViews).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label className="ws-preference-check"><input type="checkbox" checked={sidebarHidden} onChange={onSidebar}/>Masquer le menu sur ordinateur</label>
      <Button variant="secondary" onClick={onTour}>Relancer la visite guidée</Button></div><span className="ws-pref-status" role="status">{status}</span>
    </section><SupportCard/><section className="panel ws-settings-card"><h2><Building2 size={20}/> Votre espace de travail</h2><p>Pour l’équipe, les accès et les informations partagées, ouvrez les paramètres du cabinet.</p><Button variant="secondary" onClick={onCabinet}>Paramètres du cabinet</Button></section></div>
  </div>;
}

function SupportCard(){
  const subject=encodeURIComponent('Tacivora — signalement d’un problème');
  const body=encodeURIComponent('Bonjour,\n\nPage concernée :\nÉtapes pour reproduire le problème :\nRésultat obtenu :\nRésultat attendu :\n\n');
  return <section className="panel ws-settings-card"><h2><HelpCircle size={20}/> Aide et assistance</h2><p>Décrivez le problème et les étapes qui permettent de le reproduire. Évitez d’inclure des données de dossier.</p>
    <div className="ws-support-actions"><a className="button secondary" href={'mailto:'+PUBLIC_CONTACT+'?subject='+subject+'&body='+body}><Bug size={16}/> Signaler un bug</a><a className="text-button" href="/aide" target="_blank" rel="noreferrer">Ouvrir l’aide <ExternalLink size={15}/></a></div></section>;
}

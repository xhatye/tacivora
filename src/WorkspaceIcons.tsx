import {createContext,useContext,useState,type ReactNode} from 'react';
import {Building2,Compass,FolderOpen,Gem,House,Landmark,Leaf,Palette,Rocket,Shield,Sparkles,Sun,Wrench} from 'lucide-react';
import {Modal} from './ui';
import type {State} from './types';
import './workspace-icons.css';

const options=[
  ['cabinet','Immeuble',Building2,'blue'],
  ['maison','Maison',House,'amber'],
  ['institution','Institution',Landmark,'blue'],
  ['jardin','Feuille',Leaf,'green'],
  ['atelier','Palette',Palette,'violet'],
  ['outil','Outil',Wrench,'amber'],
  ['etoile','Étoiles',Sparkles,'violet'],
  ['soleil','Soleil',Sun,'amber'],
  ['gemme','Gemme',Gem,'blue'],
  ['boussole','Boussole',Compass,'green'],
  ['bouclier','Bouclier',Shield,'green'],
  ['fusee','Fusée',Rocket,'violet'],
] as const;
type IconId=(typeof options)[number][0];
const CABINET='@cabinet';
type Selection=Record<string,string|undefined>;
type IconPreferences={selections:Selection;choose:(target:string,choice:string|undefined)=>void};
const IconContext=createContext<IconPreferences>({selections:{},choose:()=>{}});

function readSelections(key:string):Selection{
  try{return JSON.parse(localStorage.getItem(key)??'{}')??{}}catch{return {}}
}

export function WorkspaceIconProvider({data,children}:{data:State;children:ReactNode}){
  const key='tacivora:workspace-icons:v1:'+JSON.stringify([data.tenant.id??data.tenant.name,data.user.id]);
  const [selections,setSelections]=useState(()=>readSelections(key));
  function choose(target:string,choice:string|undefined){
    const next={...selections,...readSelections(key)};
    if(choice)next[target]=choice;
    else delete next[target];
    localStorage.setItem(key,JSON.stringify(next));
    setSelections(next);
  }
  return <IconContext.Provider value={{selections,choose}}>{children}</IconContext.Provider>;
}

export function WorkspaceIcon({clientId=CABINET,initials,size=18}:{clientId?:string;initials?:string;size?:number}){
  const {selections}=useContext(IconContext);
  const selected=selections[clientId];
  if(selected?.startsWith('image:data:image/png;base64,')&&selected.length<100000)return <img src={selected.slice(6)} alt="" className="workspace-uploaded-logo" width={size} height={size}/>;
  if(selected&&brandMarks[selected])return <CabinetMark id={selected} size={size}/>;
  const choice=options.find(([id])=>id===selections[clientId]);
  if(!choice&&initials)return <span aria-hidden="true">{initials}</span>;
  const Icon=choice?.[2]??(clientId===CABINET?Building2:FolderOpen);
  return <Icon aria-hidden="true" size={size} className={choice?'workspace-custom-icon icon-'+choice[3]:undefined} strokeWidth={1.8}/>;
}

const brandMarks:Record<string,{label:string;paths:string}>={
 aurore:{label:'Aurore',paths:'<circle cx="18" cy="18" r="12" fill="#e9a34d"/><path d="M18 6a12 12 0 0 1 0 24Z" fill="#f3cb75"/><path d="M5 18h26" stroke="#fff2d4" stroke-width="3"/>'},
 rivage:{label:'Rivage',paths:'<path d="M4 11c7-8 13 8 21 0s8 0 8 0v8c-8-6-12 8-21 0s-8 0-8 0Z" fill="#ce789d"/><path d="M5 26c7-6 14 6 23-1" fill="none" stroke="#ecb5c9" stroke-width="4" stroke-linecap="round"/>'},
 boreal:{label:'Boréal',paths:'<path d="m18 2 5 11 11 5-11 5-5 11-5-11L2 18l11-5Z" fill="#a78bd5"/><path d="m18 10 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#d7c6f1"/>'},
 nova:{label:'Nova',paths:'<path d="M6 29V7h8l10 15V7h6v22h-8L12 14v15Z" fill="#7dbda6"/>'},
};
function CabinetMark({id,size=24}:{id:string;size?:number}){return <svg aria-hidden="true" viewBox="0 0 36 36" width={size} height={size} dangerouslySetInnerHTML={{__html:brandMarks[id].paths}}/>}

export function WorkspaceIconPicker({clientId=CABINET,initials,className,size}:{
  clientId?:string;initials?:string;className?:string;size?:number;
}){
  const {selections,choose}=useContext(IconContext);
  const [open,setOpen]=useState(false);
  const [error,setError]=useState('');
  const label=clientId===CABINET?'Icône du cabinet':'Icône du dossier';
  function select(choice?:string){
    try{choose(clientId,choice);setOpen(false)}
    catch{setError('Impossible d’enregistrer l’icône dans ce navigateur.')}
  }
  async function upload(file?:File){if(!file)return;setError('');if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2*1024*1024){setError('Choisissez une image PNG, JPG ou WebP de moins de 2 Mo.');return}const url=URL.createObjectURL(file);try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d');if(!ctx)throw Error();const scale=Math.min(128/image.width,128/image.height),w=image.width*scale,h=image.height*scale;ctx.drawImage(image,(128-w)/2,(128-h)/2,w,h);select('image:'+canvas.toDataURL('image/png'))}catch{setError('Cette image ne peut pas être ouverte.')}finally{URL.revokeObjectURL(url)}}
  return <>
    <button type="button" className={`workspace-icon-picker ${className??''}`} aria-label={`Changer l’${label.toLowerCase()}`}
      title={`Changer l’${label.toLowerCase()}`} aria-haspopup="dialog" onClick={()=>{setError('');setOpen(true)}}>
      <WorkspaceIcon clientId={clientId} initials={initials} size={size}/>
    </button>
    {open&&<Modal title={label} subtitle="Visible sur cet appareil." className="workspace-icon-dialog" onClose={()=>setOpen(false)}>
      <div className="workspace-icon-options">
        <button type="button" aria-pressed={!selections[clientId]} onClick={()=>select()}>
          {clientId===CABINET?<Building2 size={22} aria-hidden="true"/>:<FolderOpen size={22} aria-hidden="true"/>}
          Par défaut
        </button>
        {Object.entries(brandMarks).map(([id,mark])=><button type="button" key={id} aria-pressed={selections[clientId]===id} onClick={()=>select(id)}>
          <CabinetMark id={id} size={30}/>
          {mark.label}
        </button>)}
      </div>
      <label className="workspace-logo-upload">Importer mon logo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>void upload(e.target.files?.[0])}/></label>
      {error&&<p role="alert" className="form-error">{error}</p>}
    </Modal>}
  </>;
}

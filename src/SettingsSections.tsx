import {Cpu,Activity,Archive,Building2,ClipboardCheck,CreditCard,FileCheck2,Gauge,LockKeyhole,Repeat2,ShieldCheck,Sparkles,Users} from 'lucide-react';
import {useId,type ReactNode} from 'react';
import './cabinet-settings.css';

const sections=[
  {title:'Cabinet',items:[
    {id:'general',label:'Général',icon:Building2},
    {id:'team',label:'Équipe & accès',icon:Users},
    {id:'dossier-access',label:'Droits par dossier',icon:ShieldCheck},
    {id:'campaigns',label:'Participants des passations',icon:Repeat2},
  ]},
  {title:'Données et sécurité',items:[
    {id:'security',label:'Accès & données',icon:LockKeyhole},
    {id:'data',label:'Export & effacement',icon:Archive},
    {id:'activity',label:'Journal d’activité',icon:Activity},
    {id:'agreement',label:'Accord de traitement',icon:FileCheck2},
  ]},
  {title:'Outils et abonnement',items:[
    {id:'ai',label:'IA & connecteurs',icon:Sparkles},
    {id:'models',label:'Modèles IA',icon:Cpu},
    {id:'usage',label:'Usage de l’IA',icon:Gauge},
    {id:'pilot',label:'Bilan d’essai',icon:ClipboardCheck},
    {id:'billing',label:'Abonnement & factures',icon:CreditCard},
  ]},
];

export default function SettingsSections({active,onChange,allowed,children}:{
  active:string;onChange:(id:string)=>void;allowed:readonly string[];children:ReactNode;
}){
  const selectId=useId();
  const label=sections.flatMap(group=>group.items).find(item=>item.id===active)?.label;
  return <div className="cabinet-settings-layout">
    <div className="cabinet-settings-select">
      <label htmlFor={selectId}>Section</label>
      <select id={selectId} value={active} onChange={event=>onChange(event.target.value)}>
        {sections.map(group=>{
          const items=group.items.filter(item=>allowed.includes(item.id));
          return items.length>0&&<optgroup key={group.title} label={group.title}>
            {items.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
          </optgroup>;
        })}
      </select>
    </div>
    <nav className="cabinet-settings-nav" aria-label="Sections des paramètres">
      {sections.map(group=>{
        const items=group.items.filter(item=>allowed.includes(item.id));
        return items.length>0&&<div key={group.title}>
          <p>{group.title}</p>
          {items.map(({id,label,icon:Icon})=><button key={id} type="button" aria-current={active===id?'page':undefined}
            onClick={()=>onChange(id)}><Icon size={16} aria-hidden="true"/><span>{label}</span></button>)}
        </div>;
      })}
    </nav>
    <section key={active} className="cabinet-settings-content" aria-label={label}>{children}</section>
  </div>;
}

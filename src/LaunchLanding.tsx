import HandoverStory from './HandoverStory';
import ResearchEvidence,{CapacityEstimator} from './ResearchEvidence';
import {DeviceShowcase,ProductGallery,AssuranceSection} from './ProductShowcase';
import {useState} from 'react';
import {BookOpen,Check,CheckCheck,ChevronRight,FileText,FolderOpen,Link2,LockKeyhole,MessageSquare,ShieldCheck,Users} from 'lucide-react';
import {Brand} from './ui';
import './launch.css';
import './evidence-launch.css';
import './presentation-refinements.css';
import './feature-gallery.css';

export const SCENARIOS=[
 {id:'depart',label:'Un départ',title:'Camille quitte le cabinet.',client:'Atelier Nord',question:'Que vérifier avant la clôture ?',note:'Le client transmet ses pièces en deux envois. Confirmer la réception du second envoi avant la clôture.',result:'Confirmer les deux envois de pièces',action:'Vérifier la réception du second envoi',context:'Les habitudes et les exceptions restent accessibles au collègue qui reprend.'},
 {id:'absence',label:'Une absence',title:'Nora s’absente trois semaines.',client:'Studio Rivage',question:'Quel point reprendre cette semaine ?',note:'Le justificatif de la dépense de septembre reste à recevoir. Recontacter le client mardi et consigner sa réponse dans le dossier.',result:'Relancer le justificatif manquant',action:'Recontacter le client mardi',context:'L’équipe retrouve les points ouverts, leurs responsables et la prochaine action.'},
 {id:'arrivee',label:'Une arrivée',title:'Thomas reprend un portefeuille.',client:'Maison Alba',question:'Par quoi commencer sur ce dossier ?',note:'Commencer par rapprocher les ventes du mois avec le relevé de caisse. Les écarts doivent être expliqués avant la revue par le responsable.',result:'Commencer par le rapprochement des ventes',action:'Expliquer les écarts avant la revue',context:'Le nouvel arrivant sait par où commencer et quelles sources consulter.'},
];
export function ProductPreview({scenario=SCENARIOS[0]}:{scenario?:typeof SCENARIOS[number]}){
 const[view,setView]=useState('fiche');
 return <div className="nv-product"><div className="nv-product-bar"><span><img src="/brand/tacivora-symbol.svg" alt=""/>Cabinet Horizon</span><span>Exemple fictif</span></div><div className="nv-product-body"><aside aria-hidden="true"><span><FolderOpen size={16}/>Dossiers</span><span className="selected"><BookOpen size={16}/>Passation</span><span><Users size={16}/>Équipe</span></aside><div className="nv-product-main"><div className="nv-crumb">Dossiers<ChevronRight size={12}/>{scenario.client}</div><div className="nv-product-title"><h3>Consignes de passation</h3><span><CheckCheck size={12}/>Relu</span></div><div className="nv-preview-tabs" aria-label="Explorer l’exemple">{[['source','La source'],['fiche','La fiche'],['reprise','La reprise']].map(([id,label])=><button type="button" key={id} onClick={()=>setView(id)} aria-pressed={view===id}>{label}</button>)}</div><div className="nv-document" key={view+scenario.id}><span className="nv-mini-label">{view==='source'?'ENTRETIEN DE TRANSMISSION':view==='fiche'?'FICHE VALIDÉE':'REPÈRE POUR THOMAS'}</span><h4>{view==='source'?'Ce qu’il faut savoir.':view==='fiche'?scenario.result:scenario.question}</h4><p>{scenario.note}</p><div className="nv-citation"><Link2 size={16}/><span>Entretien de passation<small>Source consultable · version 1</small></span></div></div><div className="nv-next-action"><span><Check size={16}/></span><div><small>PROCHAINE ACTION</small><strong>{scenario.action}</strong></div></div><div className="nv-reviewed"><span>NP</span><p>Relue par un responsable<small>Exemple du résultat après validation humaine</small></p></div></div></div></div>
}
export {default} from './ReferenceLanding';

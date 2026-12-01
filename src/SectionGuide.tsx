import {useEffect,useRef,useState,type ReactNode} from 'react';
import {CircleHelp,FolderOpen,FileText,Layers,Check} from 'lucide-react';
import type {View} from './types';
import './section-guide.css';
const guides:Partial<Record<View,[string,string,string,string]>>={
 dashboard:['Accueil','Posez une question au cabinet, au clavier ou à la voix.','Choisissez un dossier pour limiter la recherche.','Retrouvez ensuite les actions et échéances à suivre.'],
 matrix:['Matrice','Ajoutez les dossiers ou documents à comparer.','Choisissez un modèle ou ajoutez vos propres colonnes.','Analysez les cellules à compléter, ouvrez une réponse pour vérifier son passage source, puis enregistrez.'],
 campaigns:['Passations','Ouvrez une passation ou créez-en une pour votre équipe.','Choisissez les dossiers et les responsables.','Suivez les points ouverts jusqu’à la réception.'],
 vat:['Reprise TVA','Sélectionnez la période et les dossiers à reprendre.','Renseignez les pièces manquantes et la prochaine action.','Ouvrez les justificatifs avant de terminer le contrôle.'],
 clients:['Dossiers clients','Ouvrez un dossier ou créez une nouvelle fiche client.','Ajoutez les documents, contacts et consignes.','Préparez la reprise depuis le dossier.'],
 imports:['Importer','Choisissez les documents à ajouter.','Rattachez-les au bon dossier client.','Retrouvez les fichiers dans les sources du dossier.'],
 knowledge:['Bibliothèque de fiches','Recherchez une consigne par sujet ou dossier.','Ouvrez la fiche pour lire son contenu et ses sources.','Modifiez-la si votre rôle vous le permet.'],
 review:['À valider','Ouvrez une fiche en attente de relecture.','Comparez le contenu avec les sources.','Validez ou demandez une correction.'],
 assistant:['Chat','Posez une question ou dictez-la.','Choisissez les dossiers et documents à consulter.','Ouvrez les citations pour vérifier la réponse.'],
 settings:['Paramètres du cabinet','Retrouvez les membres et les autorisations du cabinet.','Configurez les connecteurs et l’IA selon vos besoins.','Consultez les usages et l’activité.'],
 profile:['Mon compte','Personnalisez votre profil et votre affichage.','Choisissez le thème et la navigation.','Relancez la visite guidée à tout moment.']};
const descriptions:Partial<Record<View,string>>={dashboard:'Retrouvez une consigne, préparez une reprise et suivez ce qui reste à faire.',matrix:'Comparez les mêmes informations dans plusieurs dossiers, avec des colonnes adaptées à votre travail.',campaigns:'Gardez les responsables, les points ouverts et les prochaines actions ensemble.',vat:'Retrouvez les pièces attendues et la prochaine échéance de chaque dossier.',clients:'Documents, contacts et consignes restent attachés à leur dossier.',imports:'Ajoutez les sources qui permettront de comprendre et de reprendre le travail.',knowledge:'Consultez les fiches avec leur contexte et les sources qui les expliquent.',review:'Relisez les consignes en les comparant à leurs sources.',assistant:'Choisissez le contexte, puis consultez les sources de la réponse.',settings:'Retrouvez l’équipe, les accès, les outils et l’activité au même endroit.',profile:'Réglez votre profil et l’affichage de votre espace.'};
const eventName='tacivora:discover-section';
export function SectionGuideButton(){return <button className="icon-button" aria-label="Découvrir cette rubrique" onClick={()=>window.dispatchEvent(new Event(eventName))}><CircleHelp size={16}/></button>}
export default function SectionGuide({view,scope,bypass=false,tourActive,children}:{view:View;scope:string;bypass?:boolean;tourActive:boolean;children:ReactNode}){
 const key='tacivora:section-welcome:v2:'+scope+':'+view;
 const [dismissed,setDismissed]=useState(()=>{try{return localStorage.getItem(key)==='done'}catch{return false}});
 const title=useRef<HTMLHeadingElement>(null),guide=guides[view],visible=!dismissed&&!bypass&&!tourActive;
 function begin(){try{localStorage.setItem(key,'done')}catch{}setDismissed(true)}
 useEffect(()=>{const show=()=>setDismissed(false);window.addEventListener(eventName,show);return ()=>window.removeEventListener(eventName,show)},[]);
 useEffect(()=>{if(tourActive){try{localStorage.setItem(key,'done')}catch{}setDismissed(true)}},[key,tourActive]);
 useEffect(()=>{if(visible)title.current?.focus({preventScroll:true})},[visible]);
 if(!guide||!visible)return children;
 return <section className="section-intro" aria-labelledby="section-intro-title"><div className="section-intro-copy"><span className="section-intro-label">DÉCOUVRIR VOTRE ESPACE</span><h1 id="section-intro-title" ref={title} tabIndex={-1}>{guide[0]}</h1><p>{descriptions[view]}</p><ol>{guide.slice(1).map((text,i)=><li key={text}><span>{i+1}</span>{text}</li>)}</ol><button className="button" onClick={begin}>Commencer</button><small>Cette présentation reste disponible depuis le bouton d’aide.</small></div><div className="section-intro-preview" aria-hidden="true"><img src="/brand/tacivora-symbol.svg" alt=""/><div className="section-intro-sheet"><span><FolderOpen size={19}/>Atelier Lumière</span><div><FileText size={17}/><span>Les sources du dossier<small>Documents et consignes</small></span></div><div><Layers size={17}/><span>Le travail à reprendre<small>Responsable et prochaine action</small></span></div><div><Check size={17}/><span>Des repères vérifiés<small>Relecture et passages cités</small></span></div></div><span className="section-intro-note">Le contexte reste lié au dossier.</span></div></section>;
}

import {useEffect,useRef,useState} from 'react';
import {CalendarDays,ClipboardCheck,FileSearch,FileText,FolderOpen,Mic,Pencil,Search} from 'lucide-react';
import type {Card,State,View} from './types';
import {CABINET_SCOPE,type HomeQuestion} from './home-search';
import {searchRelevance,suggestQuestions} from './workspace-search';
import SearchSurface from './SearchSurface';
import SearchComposer,{type SearchComposerHandle,type SearchSuggestion} from './SearchComposer';
import ChatConnectorIcon from './ChatConnectorIcon';

type Props={
  data:State;
  navigate:(view:View,client?:string,tab?:string)=>void;
  onCard:(card:Card)=>void;
  onSource:(id:string)=>void;
  onAsk:(question:HomeQuestion)=>void;
};

const shortcuts:{label:string;view:View;keywords:string}[]=[
  {label:'Reprise TVA',view:'vat',keywords:'tva échéances déclaration'},
  {label:'Passations',view:'campaigns',keywords:'passation transmission remplacer'},
  {label:'Dossiers clients',view:'clients',keywords:'dossiers portefeuille'},
  {label:'Importer des fichiers',view:'imports',keywords:'importer fichier excel tableur ajouter'},
  {label:'Bibliothèque de fiches',view:'knowledge',keywords:'consignes fiches procédures'},
];
type Match=SearchSuggestion&{keywords?:string};

function isEvening(){
  const hour=new Date().getHours();
  return hour>=18||hour<6;
}

export default function HomeSearch({data,navigate,onCard,onSource,onAsk}:Props){
  const [question,setQuestion]=useState('');
  const [selected,setSelected]=useState(data.clients.length===1?data.clients[0].id:CABINET_SCOPE);
  const [dictating,setDictating]=useState(false);
  const [voiceAvailable,setVoiceAvailable]=useState(false);
  const [evening,setEvening]=useState(isEvening);
  const composer=useRef<SearchComposerHandle>(null);
  const writable=data.user.role!=='reader';
  useEffect(()=>{
    const update=()=>setEvening(isEvening());
    const timer=window.setInterval(update,60_000);
    document.addEventListener('visibilitychange',update);
    return ()=>{
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange',update);
    };
  },[]);

  function getSuggestions(text:string):SearchSuggestion[]{
    const candidates:Match[]=[
      ...data.clients.map((item):Match=>({key:item.id,text:item.name,kind:'Dossier',keywords:item.reference,run:()=>navigate('clients',item.id,'summary')})),
      ...shortcuts.filter(item=>item.view!=='imports'||writable)
        .map((item):Match=>({key:item.view,text:item.label,kind:'Page',keywords:item.keywords,run:()=>navigate(item.view)})),
      ...data.cards.filter(item=>item.status!=='archived')
        .map((item):Match=>({key:item.id,text:item.title,kind:'Fiche',run:()=>onCard(item)})),
      ...data.sources.map((item):Match=>({key:item.id,text:item.name,kind:'Document',run:()=>onSource(item.id)})),
    ];
    const matches=candidates.map(match=>({match,score:searchRelevance(text,match.text,match.keywords)}))
      .filter(item=>item.score>0).sort((a,b)=>b.score-a.score).slice(0,5).map(item=>item.match);
    if(selected){
      const cards=data.cards.filter(card=>(selected===CABINET_SCOPE||card.client===selected)&&card.status==='published'&&!card.invalidated);
      for(const suggestion of suggestQuestions(text,cards).slice(0,matches.length?1:2)){
        matches.push({key:suggestion,text:suggestion,kind:'Question'});
      }
      if(!matches.length&&text.trim().length>=4){
        matches.push({key:'ask',text:'Poser cette question',kind:'Question',run:()=>composer.current?.submit(text)});
      }
    }
    return matches;
  }

  function prepare(prompt:string,publicTax=false){
    setQuestion(prompt);
    composer.current?.focusDraft(publicTax);
  }

  return <SearchSurface className="home-chat-overview" title={(evening?'Bonsoir':'Bonjour')+', '+data.user.name.split(' ')[0]}
    description="Échangez avec vos consignes, documents et dossiers."
    image={evening?'/greeting/moon.webp':'/greeting/sun.webp'}>
    <SearchComposer ref={composer} data={data} clientId={selected} onClientChange={setSelected} question={question} setQuestion={setQuestion}
      label="Votre question au cabinet" layout="overview" onAsk={onAsk} getSuggestions={getSuggestions} navigate={navigate} onVoiceChange={setDictating} onVoiceAvailabilityChange={setVoiceAvailable}/>
    {!dictating&&<div className="home-search-shortcuts" role="group" aria-label="Suggestions pour le chat">
      {voiceAvailable&&<button type="button" className="overview-voice-shortcut" onClick={()=>composer.current?.startVoice()}><Mic size={15}/>Démarrer la dictée</button>}
      {['admin','manager'].includes(data.user.role)&&<button type="button" onClick={()=>prepare('Prépare la reprise'+(data.clients.find(client=>client.id===selected)?' de '+data.clients.find(client=>client.id===selected)!.name:'')+' avec les tâches à effectuer et les sources utiles.')}><ClipboardCheck size={15}/>Préparer la reprise</button>}
      {writable&&<button type="button" onClick={()=>prepare('Propose un brouillon de consigne pour la collecte des justificatifs. Indique où les trouver, les vérifications à faire et les informations à confirmer.')}><Pencil size={15}/>Écrire une consigne</button>}
      <button type="button" data-tone="blue" onClick={()=>prepare('Quelles consignes validées expliquent où trouver les justificatifs et comment les vérifier ? Cite les fiches utiles.')}><Search size={15}/> Rechercher une consigne</button>
      <button type="button" data-tone="violet" onClick={()=>prepare('Où trouver les justificatifs en attente ?')}><FileSearch size={15}/> Pièces manquantes</button>
      <button type="button" data-tone="amber" onClick={()=>prepare('Pour la reprise TVA, quels contrôles dois-je effectuer, quelles pièces manquent et quelles échéances dois-je confirmer ?')}><ChatConnectorIcon id="pennylane"/><CalendarDays size={15}/> Reprise TVA</button>
      <button type="button" onClick={()=>prepare('Retrouve les publications du BOFiP sur les justificatifs à conserver pour la déduction de la TVA. Donne les liens et les références.',true)}><ChatConnectorIcon id="bofip"/> Consulter le BOFiP</button>
      <button type="button" onClick={()=>prepare('À partir de l’e-mail que je joins avec le bouton +, relève les pièces demandées, les échéances et les actions à prévoir.')}><ChatConnectorIcon id="gmail"/> Résumer un e-mail</button>
      <button type="button" onClick={()=>prepare('Résume les consignes des documents que je sélectionne et cite les passages utiles.')}><ChatConnectorIcon id="sharepoint"/><FileText size={15}/>Résumer les documents</button>
      <button type="button" onClick={()=>navigate('clients')}><FolderOpen size={15}/>Ouvrir un dossier</button>
    </div>}
  </SearchSurface>;
}

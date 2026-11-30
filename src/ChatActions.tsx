import {useState} from 'react';
import {Check,Copy,FilePlus2,MessageSquare,ThumbsDown,ThumbsUp} from 'lucide-react';

type Vote='useful'|'not-useful';

export default function ChatActions({text,feedbackKey,onDraft,onFollowup,notify}:{
  text:string;feedbackKey:string;onDraft?:()=>void;onFollowup?:()=>void;notify:(text:string,error?:boolean)=>void;
}){
  const [vote,setVote]=useState<Vote|null>(()=>{
    try{
      const saved=localStorage.getItem(feedbackKey);
      return saved==='useful'||saved==='not-useful'?saved:null;
    }catch{return null}
  });
  const [copied,setCopied]=useState(false);

  function rate(value:Vote){
    const next=vote===value?null:value;
    setVote(next);
    try{
      if(next)localStorage.setItem(feedbackKey,next);
      else localStorage.removeItem(feedbackKey);
    }catch{/* The choice remains visible in the current chat. */}
  }
  async function copy(){
    try{
      await navigator.clipboard.writeText(text);
      setCopied(true);
      notify('Réponse copiée.');
    }catch{notify('La copie est indisponible dans ce navigateur.',true)}
  }

  return <div className="chat-answer-tools" role="group" aria-label="Actions sur la réponse">
    {onDraft&&<button type="button" onClick={onDraft} title="Créer une consigne à partir de la réponse" aria-label="Créer une consigne à partir de la réponse"><FilePlus2 size={16}/></button>}
    <button type="button" onClick={()=>void copy()} title="Copier le texte" aria-label="Copier le texte">{copied?<Check size={16}/>:<Copy size={16}/>}</button>
    <button type="button" onClick={()=>rate('useful')} title="Utile" aria-label="Utile" aria-pressed={vote==='useful'}><ThumbsUp size={16}/></button>
    <button type="button" onClick={()=>rate('not-useful')} title="Peu utile" aria-label="Peu utile" aria-pressed={vote==='not-useful'}><ThumbsDown size={16}/></button>
    {onFollowup&&<button type="button" className="chat-clarify" onClick={onFollowup} aria-haspopup="dialog">
      <MessageSquare size={16} aria-hidden="true"/> Ajouter un point à clarifier
    </button>}
  </div>;
}

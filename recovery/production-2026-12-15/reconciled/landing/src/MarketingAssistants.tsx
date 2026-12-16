import {useRef,useState} from 'react';
import {Check,Copy} from 'lucide-react';
import './marketing-assistants.css';

const question='Parle-moi de Tacivora.com';
const query=encodeURIComponent(question);
const assistants=[
 {name:'Mistral',icon:'mistral.png',href:'https://chat.mistral.ai/chat?q='+query},
 {name:'Claude',icon:'claude.svg',href:'https://claude.ai/new?q='+query},
 {name:'Gemini',icon:'gemini.png',href:'https://www.google.com/search?udm=50&q='+query,title:'Gemini · Mode IA de Google'},
 {name:'Grok',icon:'grok.svg',href:'https://grok.com/?q='+query},
 {name:'ChatGPT',icon:'chatgpt.svg',href:'https://chatgpt.com/?q='+query},
];

export default function MarketingAssistants(){
 const [copyState,setCopyState]=useState<'idle'|'copied'|'manual'>('idle');
 const fallback=useRef<HTMLInputElement>(null);

 async function copyQuestion(){
  try{
   await navigator.clipboard.writeText(question);
   setCopyState('copied');
  }catch{
   setCopyState('manual');
   requestAnimationFrame(()=>{fallback.current?.focus();fallback.current?.select()});
  }
 }

 return <section className="pv-assistant-links" id="interroger-une-ia" aria-labelledby="pv-ai-links-title">
   <h3 id="pv-ai-links-title">Interroger une IA sur Tacivora</h3>
   <ul>{assistants.map(({name,icon,href,title})=><li key={name}>
    <a href={href} target="_blank" rel="noopener noreferrer" title={title||name} aria-label={'Poser la question avec '+name+' (nouvel onglet)'}>
     <span className="pv-assistant-mark"><img src={'/brand/assistants/'+icon} alt="" width={25} height={25} loading="lazy" decoding="async"/></span>
    </a>
   </li>)}</ul>
   <button type="button" className="pv-assistant-copy" onClick={copyQuestion}>
    {copyState==='copied'?<Check size={12} aria-hidden="true"/>:<Copy size={12} aria-hidden="true"/>}
    {copyState==='copied'?'Question copiée':'Copier la question'}
   </button>
   <span className="pv-assistant-status" role="status">{copyState==='copied'?'Question copiée dans le presse-papiers.':''}</span>
   {copyState==='manual'&&<input ref={fallback} type="text" readOnly value={question} aria-label="Question à copier"/>}
 </section>;
}

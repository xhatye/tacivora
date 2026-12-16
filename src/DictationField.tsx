import {useEffect,useId,useRef,useState,type ReactNode,type Ref,type TextareaHTMLAttributes} from 'react';
import {Mic} from 'lucide-react';
import VoiceInput,{type VoiceInputHandle} from './VoiceInput';

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>,'value'|'onChange'|'children'> & {
  clientId:string;
  value:string;
  onValueChange:(value:string)=>void;
  voiceEnabled:boolean;
  label?:string;
  fieldRef?:Ref<HTMLTextAreaElement>;
  startWithVoice?:boolean;
  onActivityChange?:(active:boolean)=>void;
  onRequestVoice?:()=>boolean;
  children?:ReactNode;
};

/** One recorder per field; mounting a different field also cancels pending audio. */
export default function DictationField({clientId,value,onValueChange,voiceEnabled,label,fieldRef,startWithVoice=false,onActivityChange,onRequestVoice,children,...props}:Props) {
  const id=useId();
  const voice=useRef<VoiceInputHandle>(null);
  const field=useRef<HTMLTextAreaElement|null>(null);
  const [recording,setRecording]=useState(false);
  const started=useRef(false);
  function start(){if(onRequestVoice?.()===false)return;setRecording(true);voice.current?.start()}
  useEffect(()=>{
    if(!startWithVoice||!voiceEnabled||started.current)return;
    const timer=window.setTimeout(()=>{started.current=true;setRecording(true);voice.current?.start()},0);
    return ()=>window.clearTimeout(timer);
  },[startWithVoice,voiceEnabled]);
  return <div className="dictation-field" data-recording={recording||undefined}>
    {label&&<label htmlFor={id}>{label}</label>}
    <div className="dictation-field-surface">
      {children??<textarea {...props} id={id} ref={node=>{
        field.current=node;
        if(typeof fieldRef==='function')fieldRef(node);else if(fieldRef)fieldRef.current=node;
      }} value={value} onChange={event=>onValueChange(event.target.value)}/>}
      {voiceEnabled&&!recording&&<button type="button" className="field-mic" disabled={props.disabled}
        aria-label="Dicter dans ce champ" title="Dicter dans ce champ" onClick={start}><Mic size={16} aria-hidden="true"/></button>}
      {voiceEnabled&&<VoiceInput ref={voice} mode="question" onActivityChange={onActivityChange} clientId={clientId} value={value}
        maxLength={props.maxLength??10000} onAppend={onValueChange}
        onClose={()=>{setRecording(false);field.current?.focus({preventScroll:true})}}/>}
    </div>
  </div>;
}

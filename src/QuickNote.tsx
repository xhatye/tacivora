import {useRef,useState,type FormEvent} from 'react';
import {Check,ChevronDown,FileText,LoaderCircle} from 'lucide-react';
import {api,hostedDemo} from './api';
import {INSTRUCTION_ACTION_LIMIT,INSTRUCTION_LIMIT,INSTRUCTION_TITLE_LIMIT,suggestInstruction,type InstructionSuggestion} from './instruction';
import {askPublicAi} from './public-ai-client';
import {BLOCKS,type Card,type State} from './types';
import {Button,Modal} from './ui';
import {canDictate} from './VoiceInput';
import DictationField from './DictationField';
import './instruction-capture.css';

type Props = {
  data:State;
  clientId?:string;
  initialText?:string;
  openDictation?:boolean;
  mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<{card:Card}>;
  onClose:()=>void;
  onSaved:(card:Card)=>void;
  onSourceSaved:(clientId:string)=>void;
};

export default function QuickNote({data,clientId,initialText='',openDictation=false,mutate,onClose,onSaved,onSourceSaved}:Props) {
  const [client,setClient] = useState(clientId || (data.clients.length===1 ? data.clients[0].id : ''));
  const [content,setContent] = useState(initialText.slice(0,INSTRUCTION_LIMIT));
  const [title,setTitle] = useState<string|null>(null);
  const [category,setCategory] = useState<string|null>(null);
  const [action,setAction] = useState<string|null>(null);
  const [withAction,setWithAction] = useState(false);
  const [aiSuggestion,setAiSuggestion] = useState<InstructionSuggestion|null>(null);
  const [organizing,setOrganizing] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const contentField = useRef<HTMLTextAreaElement>(null);
  const captureId = useRef<string>(null);
  const dossier = data.clients.find(item => item.id===client);
  const aiTools = canDictate(data,dossier);
  const instructionApi = !import.meta.env.VITE_TACIVORA_EDGE_URL || import.meta.env.VITE_TACIVORA_INSTRUCTION_API === 'true';
  const createsCard = hostedDemo || instructionApi;
  const ready = content.trim().length>=20;
  const suggestion = aiSuggestion ?? suggestInstruction(content);
  const proposedTitle = title ?? suggestion.title;
  const proposedCategory = category ?? suggestion.category;
  const proposedAction = action ?? suggestion.action;
  const busy = saving || organizing;

  function updateContent(value:string) {
    setContent(value);
    setAiSuggestion(null);
    setError('');
  }

  async function organize() {
    if(busy || !ready || !aiTools) return;
    setError('');
    setOrganizing(true);
    const body = {content:content.trim(),fictionalConsent:dossier?.dataScope==='fictional',processingConsent:true};
    try {
      const result = hostedDemo
        ? await askPublicAi<InstructionSuggestion>('demo-instruction',{...body,client,persona:data.user.id})
        : await api<InstructionSuggestion>('/clients/'+client+'/instruction-suggestion','POST',body);
      setAiSuggestion(result);
    } catch(error) {
      setError((error as Error).message);
    } finally {
      setOrganizing(false);
    }
  }

  async function save(event:FormEvent) {
    event.preventDefault();
    if(busy || !dossier || !ready || !proposedTitle.trim() || (withAction&&!proposedAction.trim())) return;
    setSaving(true);
    setError('');
    try {
      if(!createsCard) {
        const name = proposedTitle.trim().replace(/[\\/:*?"<>|]/g,'-').slice(0,110)+'.md';
        await mutate('/imports','POST',{
          documents:[{name,type:'md',content:content.trim(),clientId:client}],
        },'Consigne enregistrée dans les sources du dossier.');
        onClose();
        onSourceSaved(client);
        return;
      }
      captureId.current ??= crypto.randomUUID();
      const {card} = await mutate('/clients/'+client+'/instructions','POST',{
        captureId:captureId.current,content:content.trim(),title:proposedTitle.trim(),category:proposedCategory,
        ...(withAction?{action:proposedAction.trim()}:{}),
      },withAction?'Fiche à relire et action de reprise enregistrées.':'Fiche à relire enregistrée.');
      onClose();
      onSaved(card);
    } catch(error) {
      setError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return <Modal title="Ajouter une consigne" className="instruction-modal" onClose={()=>{if(!saving) onClose()}}
    footer={<div className="modal-actions">
      <Button variant="secondary" type="button" disabled={saving} onClick={onClose}>Annuler</Button>
      <button className="button" type="submit" form="instruction-form" disabled={busy||!dossier||!ready||!proposedTitle.trim()||(withAction&&!proposedAction.trim())}>
        {saving&&<LoaderCircle size={16} className="spin"/>}{createsCard?'Enregistrer la fiche':'Enregistrer la consigne'}
      </button>
    </div>}>
    <form id="instruction-form" className="form-stack instruction-form" onSubmit={save}>
      <label>Dossier<select required value={client} disabled={busy} data-modal-focus={!client||undefined} onChange={event=>{
        setClient(event.target.value);
        setAiSuggestion(null);
        setError('');
      }}>
        <option value="">Choisir un dossier</option>
        {data.clients.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}
      </select></label>
      <DictationField key={client} clientId={client} label="Consigne à transmettre" fieldRef={contentField} required minLength={20} maxLength={INSTRUCTION_LIMIT}
        data-modal-focus={Boolean(client&&!openDictation)||undefined} rows={4} value={content} disabled={busy}
        voiceEnabled={aiTools} onValueChange={updateContent} startWithVoice={openDictation&&client===clientId}
        placeholder="Chaque vendredi, vérifier les justificatifs reçus avant la revue du dossier."/>
      {content.length>0&&!ready&&<small>Précisez la consigne (20 caractères minimum).</small>}
      {ready&&<details className="instruction-fields">
        <summary>
          <FileText size={17}/>
          <span><strong>{proposedTitle || 'Consigne'}</strong><small>{createsCard?BLOCKS.find(block=>block.key===proposedCategory)?.name+' · À relire':'Source du dossier'}</small></span>
          <span className="instruction-edit">Modifier</span><ChevronDown size={16}/>
        </summary>
        <div className="instruction-options">
          <label>Titre<input required maxLength={INSTRUCTION_TITLE_LIMIT} value={proposedTitle} disabled={busy}
            onChange={event=>setTitle(event.target.value)}/></label>
          {createsCard&&<label>Rubrique<select value={proposedCategory} disabled={busy} onChange={event=>setCategory(event.target.value)}>
            {BLOCKS.map(block=><option value={block.key} key={block.key}>{block.name}</option>)}
          </select></label>}
        </div>
      </details>}
      {ready&&createsCard&&<div className="instruction-review">
        <p>Le texte original est joint à la fiche. Un collègue doit la valider pour qu’elle soit disponible dans la recherche.</p>
        <label className="instruction-action-toggle"><input type="checkbox" checked={withAction} disabled={busy}
          onChange={event=>setWithAction(event.target.checked)}/>Ajouter une action à la checklist du dossier, à mon nom</label>
        {withAction&&<label>Action à faire<input required maxLength={INSTRUCTION_ACTION_LIMIT}
          value={proposedAction} disabled={busy} onChange={event=>setAction(event.target.value)}/></label>}
      </div>}
      {ready&&aiTools&&instructionApi&&<div className="instruction-ai">
        <Button variant="secondary" type="button" onClick={organize} disabled={busy||Boolean(aiSuggestion)} aria-describedby="instruction-ai-help">
          {organizing&&<LoaderCircle size={14} className="spin"/>}{aiSuggestion&&<Check size={14}/>}
          {organizing?'Classement en cours…':aiSuggestion?'Classement IA proposé':'Classer avec l’IA'}
        </Button>
        <small id="instruction-ai-help">Envoie cette consigne au service IA du cabinet.</small>
      </div>}
      {error&&<p className="form-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

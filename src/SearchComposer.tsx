import {useEffect,useId,useImperativeHandle,useLayoutEffect,useRef,useState,type Ref} from 'react';
import {ArrowLeft,ArrowRight,ArrowUp,Check,FileText,FolderOpen,Globe,LayoutTemplate,Link2,MessageSquare,Mic,Paperclip,Plus,Search,SlidersHorizontal,Upload,X} from 'lucide-react';
import {api} from './api';
import {canUseDossierAi} from './feature-access';
import {chatAttachment,connectorName,connectors,demoConnectorDocument,type ConnectorId} from './chat-connectors';
import ChatConnectorIcon from './ChatConnectorIcon';
import {CABINET_SCOPE,type HomeQuestion,type SearchDocument} from './home-search';
import {WorkspaceIcon} from './WorkspaceIcons';
import {normalizeSearch} from './workspace-search';
import {focusSearchSuggestion,useSearchExample} from './SearchSurface';
import type {Source,State,View} from './types';
import VoiceInput,{canDictate,type VoiceInputHandle} from './VoiceInput';
import './search-composer.css';

const icons={Dossier:FolderOpen,Page:LayoutTemplate,Fiche:FileText,Document:Paperclip,Question:MessageSquare};
export type SearchSuggestion={key:string;text:string;kind:keyof typeof icons;run?:()=>void};
export type SearchComposerHandle={focusDraft:(publicTax:boolean)=>void;submit:(text:string)=>void;startVoice:()=>void;attachEvidence:(id:string,kind:'source'|'card',version:number)=>Promise<boolean>};
type Menu='add'|'documents'|'options'|'scope'|'catalog'|'connector'|'mention';
type Mention={start:number;end:number;query:string};
const contextLimit=4;
const defaultAttachmentTypes='.txt,.md,.pdf,.docx';
const overviewExamples=['Prépare la reprise de mon dossier…','Retrouve les justificatifs en attente…','Résume les consignes de mes documents…','@ pour ajouter un document ou une fiche…'];
type Props={
  ref?:Ref<SearchComposerHandle>;
  data:State;clientId:string;onClientChange:(id:string)=>void;
  question:string;setQuestion:(text:string)=>void;label:string;
  onAsk:(question:HomeQuestion)=>void;getSuggestions?:(text:string)=>SearchSuggestion[];
  navigate:(view:View,client?:string,tab?:string)=>void;
  footer?:boolean;pending?:boolean;voiceEnabled?:boolean;initialWeb?:boolean;onVoiceChange?:(active:boolean)=>void;
  layout?:'default'|'overview';onVoiceAvailabilityChange?:(available:boolean)=>void;
  initialContext?:SearchDocument[];
};

export default function SearchComposer({ref,data,clientId,onClientChange,question,setQuestion,label,onAsk,getSuggestions,navigate,
  footer=false,pending=false,voiceEnabled=true,initialWeb=false,onVoiceChange,initialContext,layout='default',onVoiceAvailabilityChange}:Props){
  const overview=layout==='overview';
  const popupId=useId(),resultsId=useId(),lengthId=useId();
  const [menu,setMenu]=useState<Menu|null>(null);
  const [web,setWeb]=useState(initialWeb);
  const [scopeQuery,setScopeQuery]=useState('');
  const [provider,setProvider]=useState<ConnectorId>('bofip');
  const [taxSource,setTaxSource]=useState<'manual'|'suggestion'|null>(null);
  const publicTax=taxSource!==null;
  const [attachments,setAttachments]=useState<SearchDocument[]>(()=>initialContext?.slice(0,contextLimit)??[]);
  const [mention,setMention]=useState<Mention|null>(null);
  const [mentionIndex,setMentionIndex]=useState(0);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [dictating,setDictating]=useState(false),[show,setShow]=useState(false);
  const input=useRef<HTMLTextAreaElement>(null),scope=useRef<HTMLButtonElement>(null),file=useRef<HTMLInputElement>(null);
  const plus=useRef<HTMLButtonElement>(null),options=useRef<HTMLButtonElement>(null),mic=useRef<HTMLButtonElement>(null);
  const connectorGroup=useRef<HTMLDivElement>(null);
  const connectorAnchor=useRef<HTMLButtonElement|null>(null);
  const uploadProvider=useRef<ConnectorId|undefined>(undefined);
  const popup=useRef<HTMLDivElement>(null),results=useRef<HTMLUListElement>(null),voice=useRef<VoiceInputHandle>(null);
  const client=data.clients.find(item=>item.id===clientId);
  const cabinet=clientId===CABINET_SCOPE;
  const inScope=(id?:string|null)=>cabinet?data.clients.some(dossier=>dossier.id===id):id===client?.id;
  const sources=data.sources.filter(item=>!item.deleted&&inScope(item.client));
  const cards=data.cards.filter(item=>item.status==='published'&&!item.invalidated&&inScope(item.client));
  const documents=attachments.filter(item=>!item.id||(item.kind==='card'?cards:sources).some(row=>row.id===item.id&&row.version===item.version));
  const contextItems=[
    ...sources.map(source=>({id:source.id,name:source.name,client:source.client,kind:'source' as const})),
    ...cards.map(card=>({id:card.id,name:card.title,client:card.client,kind:'card' as const})),
  ];
  const mentionQuery=normalizeSearch(mention?.query??'').split(/\s+/).filter(Boolean);
  const mentionItems=menu==='mention'?contextItems.filter(item=>!documents.some(doc=>doc.id===item.id&&doc.kind===item.kind))
    .filter(item=>{
      const label=normalizeSearch(item.name+' '+(data.clients.find(dossier=>dossier.id===item.client)?.name??''));
      return mentionQuery.every(word=>label.includes(word));
    }).slice(0,8):[];
  const voiceClient=client||(cabinet?(data.clients.find(item=>canDictate(data,item)&&canUseDossierAi(data,item))||data.clients.find(item=>canDictate(data,item))):undefined);
  const allowedVoice=voiceEnabled&&canDictate(data,voiceClient);
  const example=useSearchExample(overviewExamples,!overview||pending||dictating||!!question.trim()||!!menu);
  const scopeName=cabinet?'Tout le cabinet':client?.name??'Choisir un dossier';
  const filteredClients=menu==='scope'?data.clients.filter(item=>normalizeSearch(item.name+' '+item.reference).includes(normalizeSearch(scopeQuery))):[];
  const tooLong=question.trim().length>1000;
  const matches=show&&!menu&&!busy&&!dictating&&!pending&&!tooLong&&question.trim()?getSuggestions?.(question)??[]:[];

  useEffect(()=>{onVoiceAvailabilityChange?.(allowedVoice)},[allowedVoice,onVoiceAvailabilityChange]);

  function startVoice(){
    if(!allowedVoice||!voiceClient||busy||pending||dictating)return;
    setMenu(null);setShow(false);setDictating(true);onVoiceChange?.(true);voice.current?.start();
  }

  useEffect(()=>{
    if(menu==='mention')popup.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  },[menu,mentionIndex,mention]);

  function open(next:Menu){
    connectorAnchor.current=null;
    setMention(null);
    setShow(false);
    if(next==='scope')setScopeQuery('');
    setMenu(menu===next?null:next);
  }

  function chooseScope(id:string){
    if(id!==clientId){
      onClientChange(id);
      setAttachments(items=>items.filter(item=>!item.id));
    }
    setError('');
    setMenu(null);
    (scope.current??options.current)?.focus({preventScroll:true});
  }

  function submit(text:string){
    const value=text.trim();
    if(!value||value.length>1000||busy||dictating||pending)return;
    if(!client&&!cabinet){setError(data.clients.length?'Choisissez le dossier de votre question.':'Ajoutez un dossier pour lancer la recherche.');scope.current?.focus();return}
    setMenu(null);
    setShow(false);
    setError('');
    onAsk({clientId,text:value,documents,publicTax,web});
  }

  function pickConnector(id:ConnectorId,anchor=connectorAnchor.current){
    connectorAnchor.current=anchor;
    setProvider(id);
    setMenu('connector');
    setShow(false);
  }

  function updateMention(text:string,position:number){
    const prefix=text.slice(0,position);
    const match=prefix.match(/(?:^|[\s(])@([^@\n,;?!]{0,80})$/u);
    if(!match||documents.length>=contextLimit){
      if(menu==='mention')setMenu(null);
      setMention(null);
      return;
    }
    setMention({start:position-match[1].length-1,end:position,query:match[1]});
    setMentionIndex(0);
    setMenu('mention');
  }

  function attachFile(id?:ConnectorId){
    if(!file.current)return;
    uploadProvider.current=id;
    file.current.accept=['gmail','outlook'].includes(id||'')?'.eml,.txt,.pdf':id==='pennylane'?'.csv,.tsv,.pdf,.txt':defaultAttachmentTypes;
    setMenu(null);
    file.current.click();
  }

  useImperativeHandle(ref,()=>({
    focusDraft:(includePublicTax)=>{
      input.current?.focus({preventScroll:true});
      setMenu(null);
      setShow(false);
      setError('');
      setTaxSource(current=>current==='manual'?'manual':includePublicTax?'suggestion':null);
    },
    submit,
    startVoice,
    attachEvidence:async(id,kind,version)=>{
      if(busy||pending||dictating)return false;
      if(documents.some(doc=>doc.id===id&&doc.kind===kind&&doc.version===version))return true;
      if(kind==='card'){
        const card=cards.find(c=>c.id===id&&c.version===version);
        if(!card)return false;
        return loadDocument(async()=>({id:card.id,name:card.title,text:card.content,clientId:card.client??undefined,version:card.version,kind:'card'}));
      }
      if(!sources.some(s=>s.id===id&&s.version===version))return false;
      return loadDocument(async()=>{
        const source=await api<Source>('/sources/'+encodeURIComponent(id));
        if(source.id!==id||source.version!==version||source.deleted||!source.text||!inScope(source.client))throw Error('Le document a changé ou n’est plus accessible.');
        return {id:source.id,name:source.name,text:source.text,clientId:source.client??undefined,version:source.version,kind:'source'};
      });
    },
  }));

  useLayoutEffect(()=>{
    if(!menu)return;
    const panel=popup.current;
    const anchor=menu==='mention'?input.current:menu==='options'?options.current:menu==='scope'?scope.current??options.current:connectorAnchor.current??plus.current;
    if(!panel||!anchor)return;
    panel.showPopover?.();
    function position(){
      if(!panel||!anchor)return;
      const bounds=anchor.getBoundingClientRect();
      const width=panel.offsetWidth;
      const above=bounds.top-16,below=window.innerHeight-bounds.bottom-16;
      const natural=Math.min(panel.scrollHeight+2,384);
      const upwards=(footer&&above>=natural)||(below<natural&&above>below);
      panel.style.maxHeight=Math.max(0,Math.min(384,upwards?above:below))+'px';
      panel.style.left=Math.max(8,Math.min(window.innerWidth-width-8,menu==='options'?bounds.right-width:bounds.left))+'px';
      panel.style.top=(upwards?Math.max(8,bounds.top-panel.offsetHeight-8):bounds.bottom+8)+'px';
    }
    position();
    if(menu!=='mention')panel.querySelector<HTMLElement>('button:not(:disabled), input:not(:disabled)')?.focus({preventScroll:true});
    const resize=new ResizeObserver(position);
    resize.observe(panel);
    window.addEventListener('scroll',position,true);
    window.addEventListener('resize',position);
    return()=>{
      resize.disconnect();
      window.removeEventListener('scroll',position,true);
      window.removeEventListener('resize',position);
      if(typeof panel.hidePopover==='function'&&panel.matches(':popover-open'))panel.hidePopover();
    };
  },[menu,footer]);

  useEffect(()=>{
    if(!menu)return;
    function closeOnPointer(event:PointerEvent){
      const target=event.target;
      if(target instanceof Node&&[popup.current,plus.current,options.current,scope.current,connectorGroup.current,menu==='mention'?input.current:null].some(node=>node?.contains(target)))return;
      setMenu(null);
    }
    function closeOnEscape(event:KeyboardEvent){
      if(event.key!=='Escape')return;
      event.preventDefault();
      setMenu(null);
      (menu==='mention'?input.current:menu==='options'?options.current:menu==='scope'?scope.current:connectorAnchor.current??plus.current)?.focus({preventScroll:true});
    }
    window.addEventListener('pointerdown',closeOnPointer);
    window.addEventListener('keydown',closeOnEscape);
    return()=>{window.removeEventListener('pointerdown',closeOnPointer);window.removeEventListener('keydown',closeOnEscape)};
  },[menu]);

  async function loadDocument(read:()=>Promise<SearchDocument>,selection?:Mention){
    if(documents.length>=contextLimit){
      setError('Vous pouvez ajouter jusqu’à quatre éléments de contexte.');
      return false;
    }
    setMenu(null);
    setMention(null);
    setError('');
    setBusy(true);
    try{
      const document=await read();
      setAttachments([...documents.filter(item=>document.id?item.id!==document.id||item.kind!==document.kind:item.name!==document.name),document]);
      if(selection){
        const value=question.slice(0,selection.start)+question.slice(selection.end);
        setQuestion(value);
        requestAnimationFrame(()=>input.current?.setSelectionRange(selection.start,selection.start));
      }
      return true;
    }
    catch(error){setError((error as Error).message);return false}
    finally{setBusy(false);input.current?.focus({preventScroll:true})}
  }

  function selectContext(item:typeof contextItems[number],selection?:Mention){
    void loadDocument(async()=>{
      if(item.kind==='card'){
        const card=cards.find(card=>card.id===item.id);
        if(!card)throw new Error('Cette fiche n’est plus disponible.');
        return {id:card.id,name:card.title,text:card.content,clientId:card.client??undefined,version:card.version,kind:'card'};
      }
      const source=await api<Source>('/sources/'+item.id);
      if(!source.text)throw new Error('Ce document ne contient pas de texte consultable.');
      return {id:source.id,name:source.name,text:source.text,clientId:source.client??undefined,version:source.version,kind:'source'};
    },selection);
  }

  return <>
    <form className={'home-search-form search-composer'+(footer?' chat-compose bottom-search':'')+(overview?' search-composer-overview':'')} onSubmit={event=>{event.preventDefault();submit(question)}}
      onBlur={event=>{
        if(event.currentTarget.contains(event.relatedTarget))return;
        setShow(false);
        if(menu==='mention')setMenu(null);
      }}
      onKeyDown={event=>{
        if(event.key==='Escape'&&matches.length){
          if(results.current?.contains(window.document.activeElement))input.current?.focus({preventScroll:true});
          setShow(false);
          return;
        }
        focusSearchSuggestion(event,input.current,results.current);
      }}>
      <div className={'home-search-composer'+(footer?' chat-compose-field':'')}>
        {!dictating&&<>
          <div className="search-composer-field">
            <textarea ref={input} rows={1} maxLength={1000} value={question} aria-label={label} placeholder={overview?example.current:'Recherchez une consigne ou demandez une action…'}
              disabled={pending} aria-invalid={tooLong||undefined} aria-describedby={tooLong?lengthId:undefined}
              aria-controls={menu==='mention'?popupId:matches.length?resultsId:undefined}
              aria-autocomplete="list"
              aria-activedescendant={menu==='mention'&&mentionItems[mentionIndex]?popupId+'-'+mentionIndex:undefined}
              onFocus={()=>setShow(true)}
              onClick={event=>updateMention(event.currentTarget.value,event.currentTarget.selectionStart)}
              onChange={event=>{
                setQuestion(event.target.value);
                if(menu!=='mention')setMenu(null);
                updateMention(event.target.value,event.target.selectionStart);
                setShow(true);
                setError('');
              }}
              onKeyDown={event=>{
                if(menu==='mention'&&!event.nativeEvent.isComposing){
                  if(['ArrowDown','ArrowUp'].includes(event.key)&&mentionItems.length){
                    event.preventDefault();
                    setMentionIndex(index=>(index+mentionItems.length+(event.key==='ArrowDown'?1:-1))%mentionItems.length);
                    return;
                  }
                  if(event.key==='Enter'&&!event.shiftKey){
                    event.preventDefault();
                    if(mention&&mentionItems[mentionIndex])selectContext(mentionItems[mentionIndex],mention);
                    return;
                  }
                }
                if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();submit(question)}
              }}/>
          </div>
          {!!documents.length&&<div className="composer-context" aria-label="Contexte sélectionné">
            {documents.map(document=><span key={document.kind+':'+(document.id??document.name)} className="home-search-file">
              <FileText size={14}/><span>{document.name}</span>
              <button type="button" aria-label={'Retirer '+document.name} disabled={busy||pending}
                onClick={()=>setAttachments(current=>current.filter(item=>item!==document))}><X size={14}/></button>
            </span>)}
          </div>}
          {publicTax&&<span className="home-search-file"><ChatConnectorIcon id="bofip"/><span>BOFiP · Références TVA</span>
            <button type="button" aria-label="Retirer le BOFiP" disabled={busy||pending} onClick={()=>setTaxSource(null)}><X size={15}/></button>
          </span>}
          <div className="home-search-controls">
            <div className="search-composer-start">
              <button ref={plus} className="search-composer-tool" type="button" data-tour="chat-add" aria-label="Ajouter" title="Ajouter" aria-haspopup="dialog"
                aria-expanded={Boolean(!connectorAnchor.current&&(menu==='add'||menu==='documents'||menu==='connector'))}
                aria-controls={!connectorAnchor.current&&(menu==='add'||menu==='documents'||menu==='connector')?popupId:undefined}
                disabled={busy||pending} onClick={()=>open(menu==='documents'?'documents':'add')}><Plus size={18}/></button>
              <div className="composer-connectors" ref={connectorGroup} role="group" aria-label="Connecteurs">
                <button type="button" className="search-sources-trigger" aria-label="Sources et connecteurs" title="Sources et connecteurs"
                  aria-haspopup="dialog" aria-expanded={menu==='catalog'} disabled={busy||pending}
                  onClick={event=>{connectorAnchor.current=event.currentTarget;setShow(false);setMenu(menu==='catalog'?null:'catalog')}}>{overview?<><span className="overview-connector-logos">{connectors.slice(0,3).map(({id})=><ChatConnectorIcon key={id} id={id}/>)}</span><span className="overview-connector-count">+{connectors.length-3}</span></>:<><Link2 size={16}/><span>Sources</span></>}</button>
              </div>
              {overview&&!footer&&<button ref={scope} type="button" className="overview-scope-tag" aria-label={'Périmètre du chat : '+scopeName}
                aria-haspopup="dialog" aria-expanded={menu==='scope'} aria-controls={menu==='scope'?popupId:undefined}
                disabled={busy||pending} onClick={()=>open('scope')}>{cabinet?<WorkspaceIcon size={13}/>:<FolderOpen size={13}/>}<span>{scopeName}</span></button>}
            </div>
            <div className="home-search-actions">
              {(!overview||footer)&&<button className="search-composer-tool search-scope-trigger" ref={scope} type="button"
                title={scopeName} aria-label={'Périmètre du chat : '+scopeName}
                aria-haspopup="dialog" aria-expanded={menu==='scope'} aria-controls={menu==='scope'?popupId:undefined}
                disabled={busy||pending} onClick={()=>open('scope')}>
                {cabinet?<WorkspaceIcon size={16}/>:client?<WorkspaceIcon clientId={client.id} size={16}/>:<FolderOpen size={16} aria-hidden="true"/>}
                <span className="search-scope-name">{scopeName}</span>
              </button>}
              <input type="file" ref={file} hidden style={{display:'none'}} aria-label="Fichier pour cette question" accept={defaultAttachmentTypes}
                onChange={event=>{
                  const upload=event.target.files?.[0];
                  event.target.value='';
                  const id=uploadProvider.current;
                  if(upload)void loadDocument(()=>chatAttachment(upload,id));
                }}/>
              <button ref={options} className="search-composer-tool" type="button" title="Options de recherche" aria-haspopup="dialog"
                aria-label="Options de recherche" aria-expanded={menu==='options'} aria-controls={menu==='options'?popupId:undefined}
                data-web={web||undefined} disabled={busy||pending} onClick={()=>open('options')}>{web?<Globe size={16}/>:<SlidersHorizontal size={16}/>}</button>
              {allowedVoice&&<button ref={mic} className="search-dictate" type="button" title="Dicter une question" aria-label="Dicter une question" disabled={busy||pending}
                onClick={startVoice}><Mic size={18}/>{!overview&&<span>Dicter</span>}</button>}
              {(!overview||!!question.trim())&&<button type="submit" className="home-search-send" aria-label="Envoyer la question"
                disabled={busy||pending||!question.trim()||tooLong}><ArrowUp size={19}/></button>}
            </div>
          </div>
        </>}
        {allowedVoice&&voiceClient&&<VoiceInput key={voiceClient.id} ref={voice} mode="question" clientId={voiceClient.id} value={question} maxLength={1000}
          onAppend={setQuestion} onClose={transcribed=>{
            setDictating(false);onVoiceChange?.(false);
            requestAnimationFrame(()=>{(transcribed?input:mic).current?.focus({preventScroll:true});setShow(false)});
          }}/>}
        {!!matches.length&&<ul id={resultsId} className="home-search-matches" ref={results} aria-label={footer?'Suggestions de questions':'Suggestions dans le cabinet'}>
          {matches.map(item=>{
            const Icon=icons[item.kind];
            return <li key={item.key}><button type="button" onClick={()=>{
              if(item.run)item.run();
              else{setQuestion(item.text);input.current?.focus({preventScroll:true})}
              setShow(false);
            }}><Icon size={15} aria-hidden="true"/><span>{item.text}</span><small>{item.kind}</small>
              <ArrowRight size={14} className="home-search-result-arrow" aria-hidden="true"/></button></li>;
          })}
        </ul>}
      </div>
      {busy&&<p className="home-search-status" role="status">Lecture du document…</p>}
      {error&&<p className="home-search-status" role="alert">{error}</p>}
      {tooLong&&!dictating&&<p id={lengthId} className="home-search-status" role="alert">Raccourcissez la question à 1 000 caractères.</p>}
    </form>
    {menu&&<div ref={popup} id={popupId} popover="manual" className="search-composer-popup"
      role={menu==='mention'?'listbox':'dialog'} onKeyDown={event=>{
      if(menu!=='scope'||!['ArrowDown','ArrowUp'].includes(event.key))return;
      const controls=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('input, .search-popup-row'));
      const index=controls.indexOf(event.target as HTMLElement);
      if(index<0)return;
      event.preventDefault();
      const next=index+(event.key==='ArrowDown'?1:-1);
      controls[(next+controls.length)%controls.length]?.focus();
    }}
      aria-label={menu==='mention'?'Contexte à mentionner':menu==='options'?(overview?'Options du chat':'Sources publiques'):menu==='scope'?'Périmètre du chat':menu==='documents'?'Documents à ajouter':menu==='catalog'?'Sources et connecteurs':menu==='connector'?connectorName(provider):'Ajouter à la recherche'}>
      {menu==='mention'&&<>
        {!mentionItems.length&&<p role="status">Aucun document ni fiche correspondant.</p>}
        {mentionItems.map((item,index)=><button key={item.kind+item.id} id={popupId+'-'+index} type="button" role="option"
          aria-selected={index===mentionIndex} tabIndex={-1} className="search-popup-row"
          onPointerDown={event=>event.preventDefault()} onMouseEnter={()=>setMentionIndex(index)}
          onClick={()=>{if(mention)selectContext(item,mention)}}>
          {item.kind==='source'?<Paperclip size={15}/>:<FileText size={15}/>}
          <span>{item.name}<small>{item.kind==='source'?'Document':'Fiche validée'}{cabinet&&item.client?' · '+data.clients.find(dossier=>dossier.id===item.client)?.name:''}</small></span>
        </button>)}
      </>}
      {menu==='scope'&&<>
        <label className="search-scope-filter"><Search size={15} aria-hidden="true"/><input type="search" aria-label="Filtrer les dossiers" placeholder="Rechercher un dossier…"
          value={scopeQuery} onChange={event=>setScopeQuery(event.target.value)} onKeyDown={event=>{
            if(event.key==='Enter'&&filteredClients.length===1)chooseScope(filteredClients[0].id);
          }}/></label>
        <button type="button" className="search-popup-row" aria-pressed={cabinet} onClick={()=>chooseScope(CABINET_SCOPE)}>
          <WorkspaceIcon size={17}/><span>Tout le cabinet<small>{data.clients.length} dossier{data.clients.length===1?' accessible':'s accessibles'}</small></span>{cabinet&&<Check size={16}/>}
        </button>
        {filteredClients.map(item=><button key={item.id} type="button" className="search-popup-row" aria-pressed={item.id===clientId} onClick={()=>chooseScope(item.id)}>
          <WorkspaceIcon clientId={item.id} size={17}/><span>{item.name}</span>{item.id===clientId&&<Check size={16}/>}
        </button>)}
        {!filteredClients.length&&<p>Aucun dossier trouvé.</p>}
      </>}
      {menu==='options'&&<>
        <button type="button" className="search-popup-row" role="switch" aria-checked={web} onClick={()=>setWeb(current=>!current)}>
          <Globe size={16}/><span>Rechercher sur le Web<small>La question est envoyée à Wikipédia. Les pièces jointes restent dans Tacivora.</small></span><i className="search-popup-switch" aria-hidden="true"/>
        </button>
      </>}
      {menu==='add'&&<>
        <button type="button" className="search-popup-row" disabled={!contextItems.length||documents.length>=contextLimit} onClick={()=>setMenu('documents')}>
          <FileText size={17}/><span>Ajouter du contexte<small>Choisir un document ou une fiche</small></span><ArrowRight size={15}/>
        </button>
        <button type="button" className="search-popup-row" onClick={()=>attachFile()}>
          <Paperclip size={17}/><span>Joindre un fichier</span>
        </button>
        {footer&&data.user.role!=='reader'&&<button type="button" className="search-popup-row search-popup-divider" onClick={()=>navigate('imports',client?.id)}>
          <Upload size={17}/><span>Importer dans le dossier</span>
        </button>}
      </>}
      {menu==='catalog'&&connectors.map(({id,name,description})=>
        <button key={id} type="button" className="search-popup-row" onClick={()=>pickConnector(id)}>
          <ChatConnectorIcon id={id}/><span>{name}<small>{description}</small></span><ArrowRight size={14}/>
        </button>)}
      {menu==='connector'&&<>
        <button type="button" className="search-popup-row" onClick={()=>setMenu('catalog')}><ArrowLeft size={16}/><span>Connecteurs</span></button>
        <div className="connector-details"><ChatConnectorIcon id={provider}/><strong>{connectorName(provider)}</strong>
          <p>{provider==='bofip'?'Rechercher dans les publications TVA de la DGFiP. La question reste sur cet appareil.':
            provider==='outlook'?'Connectez Outlook depuis le dossier ou joignez un message téléchargé au format .eml.':
            provider==='googledrive'?'Connectez Google Drive depuis le dossier pour lire les documents du dossier choisi.':
            provider==='gmail'?'Dans Gmail, ouvrez le message puis choisissez Télécharger le message. Le Chat lit uniquement le fichier .eml sélectionné.':
            provider==='pennylane'?'Joignez un export CSV ou PDF du dossier que vous souhaitez consulter.':
            'Choisissez un document importé dans Tacivora ou joignez un fichier téléchargé depuis Microsoft.'}</p>
        </div>
        {provider==='bofip'?<button type="button" className="search-popup-row" aria-pressed={publicTax} onClick={()=>{
          setTaxSource(publicTax?null:'manual');setMenu(null);input.current?.focus();
        }}><ChatConnectorIcon id={provider}/><span>{publicTax?'Retirer les références TVA':'Activer les références TVA'}</span>{publicTax&&<Check size={15}/>}</button>:<>
          {data.demo&&<button type="button" className="search-popup-row" onClick={()=>{
            const sample=demoConnectorDocument(provider,client?.name??data.clients[0]?.name??'Cabinet Horizon');
            void loadDocument(async()=>sample);
          }}><ChatConnectorIcon id={provider}/><span>Essayer avec un exemple fictif</span></button>}
          <button type="button" className="search-popup-row" onClick={()=>attachFile(provider)}>
            <Paperclip size={16}/><span>{['gmail','outlook'].includes(provider)?'Choisir un message .eml':'Joindre un export ou un document'}</span>
          </button>
          {['admin','manager'].includes(data.user.role)&&<button type="button" className="search-popup-row" onClick={()=>client?navigate('clients',client.id,'sources'):open('scope')}><Link2 size={15}/><span>{client?'Gérer les connexions du dossier':'Choisir un dossier à connecter'}</span></button>}
          {(['sharepoint','onedrive','googledrive'].includes(provider))&&<>
            {sources.length>0&&<button type="button" className="search-popup-row" onClick={()=>setMenu('documents')}><FileText size={15}/><span>Choisir un document du dossier</span></button>}
                      </>}
        </>}
      </>}
      {menu==='documents'&&<>
        <button type="button" className="search-popup-row" onClick={()=>setMenu('add')}><ArrowLeft size={17}/><span>{cabinet?'Documents du cabinet':'Documents du dossier'}</span></button>
        {contextItems.map(item=><button key={item.kind+item.id} type="button" className="search-popup-row"
          disabled={documents.length>=contextLimit||documents.some(doc=>doc.id===item.id&&doc.kind===item.kind)}
          onClick={()=>selectContext(item)}><FileText size={17}/><span>{item.name}
          {cabinet&&<small>{data.clients.find(dossier=>dossier.id===item.client)?.name}</small>}</span></button>)}
      </>}
    </div>}
  </>;
}

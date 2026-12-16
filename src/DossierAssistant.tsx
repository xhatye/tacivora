import {dashboardModel} from './dashboard-model';
import {operationalQueue} from './operational-queue';
import {canUseDossierAi} from './feature-access';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,Check,ChevronRight,FileText,ListChecks,Globe,History,Pencil,Plus,X} from 'lucide-react';
import {Button,Heading,Modal,dateFr} from './ui';
import type {Answer,Card,Citation,State,User,View} from './types';
import {CABINET_SCOPE,compareCards,matchingPassages,type HomeQuestion,type SearchDocument} from './home-search';
import SearchComposer,{type SearchComposerHandle} from './SearchComposer';
import ChatActions from './ChatActions';
import {INSTRUCTION_LIMIT} from './instruction';
import {WorkspaceGlyphs} from './WorkspaceGlyphs';
import {appendChatTurn,changeChatThread,chatHistoryKey,helpInConversation,markChatActionSaved,readChatThreads,updateAgentTurn,visibleChatThreads,type ChatSettings,type HistoryChat,type SearchTurn} from './chat-history';
import AgentPlanCard from './AgentPlanCard';
import OntologyPlan,{askOntology} from './OntologyPlan';
import {WorkspaceIcon} from './WorkspaceIcons';
import ChatConnectorIcon from './ChatConnectorIcon';
import {findTaxReferences} from './bofip-references';
import {searchPublicWeb} from './public-web-search';
import {chatHelpAnswer,resolveChatHelp} from './chat-product-help';
import {normalizeGuideText} from './public-guide';
import {askPublicAi,type PublicAiAnswer} from './public-ai-client';
import {api} from './api';
import {chatDestination,chatPoint,chatWantsRevision,literalRevision,type ChatContextAnswer,type ChatContextRef,type ChatRevision} from './chat-workspace';
import ChatHistoryList from './ChatHistoryList';
import DictationField from './DictationField';
import {canDictate} from './VoiceInput';
import ChatAnswer from './ChatAnswer';
import './sourced-search.css';

type RevisionDraft={name:string;id:string;version:number;before:string;content:string};

type Props={
  data:State;
  initialClientId?:string;
  homeQuestion?:HomeQuestion|null;
  onCard:(card:Card)=>void;
  onSource?:(id:string)=>void;
  navigate:(view:View,client?:string,tab?:string)=>void;
  mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<unknown>;
  notify:(message:string,error?:boolean)=>void;
  onDraft?:(text:string,clientId?:string)=>void;
  onRefresh?:()=>Promise<unknown>;
  command?:{id:number;kind:'new'|'history'|'thread';scope?:string;threadId?:string};
  onHistoryChange?:(items:{id:string;scope:string;title:string}[])=>void;
};

type Passage={name:string;id?:string;kind?:'source'|'card';excerpt:string};

function CitedText({card,citation}:{card:Card;citation:Citation}){
  const quote=citation.excerpt.trim();
  const start=quote&&quote!==card.content.trim()?card.content.indexOf(quote):-1;
  if(start<0)return <p>{card.content}</p>;
  return <p>{card.content.slice(0,start)}<mark>{quote}</mark>{card.content.slice(start+quote.length)}</p>;
}

export default function DossierAssistant({data,initialClientId,homeQuestion,onCard,onSource,navigate,mutate,notify,onDraft,onRefresh,command,onHistoryChange}:Props){
  const storageKey=chatHistoryKey(data);
  const [threads,setThreads]=useState(()=>readChatThreads(storageKey));
  const history=visibleChatThreads(threads,data);
  const recentHistory=history.filter(thread=>!thread.archived);
  const [selection,setSelection]=useState<{scope:string;id:string|null}>(()=>{
    return {scope:homeQuestion?.clientId??initialClientId??CABINET_SCOPE,id:null};
  });
  const [showHistory,setShowHistory]=useState(false);
  const [historyQuery,setHistoryQuery]=useState('');
  const [historyFolder,setHistoryFolder]=useState('');
  const [showArchived,setShowArchived]=useState(false);
  const [composerRevision,setComposerRevision]=useState(0);
  const [question,setQuestion]=useState('');
  const [pending,setPending]=useState('');
  const [pendingStage,setPendingStage]=useState('');
  const [proposals,setProposals]=useState<Record<string,RevisionDraft>>({});
  const [editing,setEditing]=useState<{turnId:string;draft:RevisionDraft}|null>(null);
  const [savingRevision,setSavingRevision]=useState(false);
  const [revisionError,setRevisionError]=useState('');
  const [assistantError,setAssistantError]=useState('');
  const [dictating,setDictating]=useState(false);
  const [livePassages,setLivePassages]=useState<Record<string,Passage[]>>({});
  const [citation,setCitation]=useState<Citation|null>(null);
  const [pointDraft,setPointDraft]=useState<{clientId:string;clientName:string;title:string;turnId?:string}|null>(null);
  const [savingPoint,setSavingPoint]=useState(false);
  const [pointError,setPointError]=useState('');
  const messages=useRef<HTMLDivElement>(null);
  const composer=useRef<SearchComposerHandle>(null);
  const citationTrigger=useRef<HTMLButtonElement>(null);
  const previewTitle=useRef<HTMLHeadingElement>(null);
  const received=useRef<HomeQuestion|null>(null);
  const client=data.clients.find(item=>item.id===selection.scope);
  const cabinet=selection.scope===CABINET_SCOPE||!client;
  const clientId=client?.id??CABINET_SCOPE;
  const clients=new Map(data.clients.map(item=>[item.id,item]));
  const cards=data.cards.filter(card=>card.client&&clients.has(card.client)&&(cabinet||card.client===clientId)&&card.status==='published'&&!card.invalidated);
  const previewCard=citation?cards.find(card=>card.id===citation.cardId&&card.version===citation.version):undefined;
  const answers=history.find(thread=>thread.id===selection.id&&thread.scope===clientId)?.turns??[];
  const conversations=helpInConversation(answers);
  const demoAi=Boolean(client&&data.demoAiClients?.includes(client.id));
  const useAi=demoAi||canUseDossierAi(data,client);
  const feedbackPrefix='tacivora:chat-feedback:'+JSON.stringify([data.tenant.id??data.tenant.name,data.user.id])+':';
  const emptyChat=!answers.length&&!pending;
  const priority=useMemo(()=>{
    if(!emptyChat)return;
    const queue=operationalQueue(data,dashboardModel(data));
    return queue.find(item=>item.clientId&&(cabinet||item.clientId===clientId));
  },[emptyChat,data,cabinet,clientId]);
  const filteredHistory=history.filter(thread=>(showArchived||!thread.archived)&&
    (!historyFolder||(thread.folder??thread.scope)===historyFolder)&&
    normalizeGuideText(thread.title).includes(normalizeGuideText(historyQuery)));
  const historySummary=JSON.stringify(recentHistory.slice(0,5).map(thread=>({id:thread.id,scope:thread.scope,title:thread.title})));
  useEffect(()=>{onHistoryChange?.(JSON.parse(historySummary))},[historySummary,onHistoryChange]);
  useEffect(()=>{
    if(!command)return;
    if(command.kind==='history'){setShowHistory(true);return}
    selectThread(command.scope||CABINET_SCOPE,command.kind==='thread'?command.threadId||null:null);
  },[command?.id]);

  useEffect(()=>{
    if(!homeQuestion||homeQuestion.clientId!==clientId||homeQuestion===received.current)return;
    received.current=homeQuestion;
    void ask(homeQuestion);
  },[homeQuestion,clientId]);

  useEffect(()=>{
    if(!messages.current||(!answers.length&&!pending))return;
    if(matchMedia('(max-height: 559px)').matches){
      messages.current.closest('.assistant-chat')?.scrollIntoView({block:'end'});
    }else{
      messages.current.scrollTop=messages.current.scrollHeight;
    }
  },[answers.length,selection.id,clientId,pending]);

  useEffect(()=>{
    const sync=(event:StorageEvent)=>{if(event.key===storageKey)setThreads(readChatThreads(storageKey))};
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[storageKey]);

  useEffect(()=>{
    if(citation&&previewCard)previewTitle.current?.focus();
  },[citation,previewCard?.id]);

  function closePreview(){
    setCitation(null);
    citationTrigger.current?.focus({preventScroll:true});
  }

  function selectThread(scope:string,id:string|null,resetComposer=true){
    if(pending)return;
    setSelection({scope,id});
    setQuestion('');
    setAssistantError('');
    setCitation(null);
    setShowHistory(false);
    if(resetComposer)setComposerRevision(revision=>revision+1);
  }

  function beginReply(value:string,stage:string){
    setPendingStage(stage);
    setPending(value);
  }

  function saveContextTurn(threadId:string,value:string,answer:string,context:ChatContextRef[],
    engine:'workspace'|'ai',references:ChatContextAnswer['references']=[],proposal?:RevisionDraft,
    destination?:{view:View;label:string;clientId?:string},point?:{clientId:string;title:string}){
    const id=crypto.randomUUID();
    setThreads(appendChatTurn(storageKey,threads,threadId,clientId,{
      kind:'context',id,text:value,created:new Date().toISOString(),answer,context,references,engine,destination,point,
      revision:proposal?'proposed':undefined,
    }));
    if(proposal)setProposals(current=>({...current,[id]:proposal}));
    setSelection({scope:clientId,id:threadId});
  }

  async function ask(request:HomeQuestion){
    const value=request.text.trim();
    if(request.clientId!==clientId||!value||value.length>1000||pending)return;
    const threadId=selection.id??crypto.randomUUID();
    setAssistantError('');setQuestion('');beginReply(value,'Préparation de la réponse');
    try{
      const result=await askOntology(data,request,answers);
      setThreads(current=>appendChatTurn(storageKey,current,threadId,clientId,{kind:'context',id:crypto.randomUUID(),text:value,
        created:new Date().toISOString(),answer:result.answer,engine:'ai',context:[],references:[],ontology:result}));
      setSelection({scope:clientId,id:threadId});
    }catch(error){setQuestion(value);setAssistantError((error as Error).message)}
    finally{setPending('')}
  }
  function sourceLink(cite:Citation,showDossier=false){
    const card=cards.find(item=>item.id===cite.cardId&&item.version===cite.version);
    if(!card)return null;
    return <button type="button" className="citation chat-source-link" aria-expanded={citation===cite&&!!previewCard}
      aria-controls={citation===cite&&previewCard?'citation-preview':undefined} onClick={event=>{
        citationTrigger.current=event.currentTarget;setCitation(cite);
      }}>
      <FileText size={15} aria-hidden="true"/>
      <span><strong>{cite.title}</strong>{showDossier&&card.client&&<small>{clients.get(card.client)?.name}</small>}</span>
      <ChevronRight size={14} aria-hidden="true"/>
    </button>;
  }

  function replyActions(id:string,text:string,dossier?:string,onFollowup?:()=>void){
    return <ChatActions text={text} feedbackKey={feedbackPrefix+id} notify={notify} onFollowup={onFollowup}
      onDraft={onDraft?()=>text.length<=INSTRUCTION_LIMIT?onDraft(text,dossier):notify('La réponse est trop longue pour une consigne. Copiez le passage à conserver.',true):undefined}/>;
  }

  function contextRow(ref:ChatContextRef,exact=true){
    return (ref.kind==='source'?data.sources.filter(source=>!source.deleted):cards).find(row=>row.id===ref.id&&(!exact||row.version===ref.version)&&
      row.client&&clients.has(row.client)&&(cabinet||row.client===clientId));
  }

  async function saveRevision(){
    if(!editing||savingRevision)return;
    setSavingRevision(true);
    setRevisionError('');
    try{
      const {draft,turnId}=editing;
      const result=await mutate('/sources/'+draft.id+'/content','PATCH',{version:draft.version,content:draft.content}) as {affected:number;unchanged:boolean};
      if(!result.unchanged)setThreads(current=>markChatActionSaved(storageKey,current,turnId,'revision'));
      setProposals(current=>Object.fromEntries(Object.entries(current).filter(([id])=>id!==turnId)));
      setEditing(null);
      notify(result.unchanged?'Le texte est identique.':'Nouvelle version enregistrée'+(result.affected?' · '+result.affected+' fiche(s) à relire.':'.'));
    }catch(error){setRevisionError((error as Error).message)}
    finally{setSavingRevision(false)}
  }

  function manageThread(thread:HistoryChat,settings:ChatSettings|'delete'){
    try{
      setThreads(changeChatThread(storageKey,threads,thread,settings));
    }catch{
      notify('L’historique n’a pas pu être mis à jour sur cet appareil.',true);
      return false;
    }
    if(settings==='delete'&&selection.id===thread.id){
      selectThread(thread.scope,null);
      if(showHistory)setShowHistory(true);
    }
    if(settings==='delete')notify('Chat supprimé de cet historique.');
    return true;
  }

  function historyList(items:HistoryChat[]){
    return <ChatHistoryList items={items} clients={data.clients} selected={selection.id}
      disabled={!!pending||dictating} onSelect={thread=>selectThread(thread.scope,thread.id)} onChange={manageThread}/>;
  }

  return <div className={'page-enter dossier-assistant agent-home'+(emptyChat?' is-empty':'')}>
    <Heading eyebrow="" title="Agent Tacivora" action={<div className="chat-history-mobile">
      <Button variant="secondary" onClick={()=>setShowHistory(true)}><History size={16}/>Historique</Button>
      <button type="button" className="button secondary" disabled={!!pending||dictating}
        onClick={()=>selectThread(clientId,null)} aria-label="Nouveau chat" title="Nouveau chat"><Plus size={17} aria-hidden="true"/></button>
    </div>}/>
    <div className={'assistant-layout'+(previewCard?' has-citation-preview':'')}>
      <section className="assistant-chat" aria-label="Conversation">
        <WorkspaceGlyphs className="chat-glyphs-left"/>
        <WorkspaceGlyphs className="chat-glyphs-right"/>
        <div className="chat-messages" ref={messages} aria-live="polite">
          {emptyChat&&
            <div className="chat-welcome">
              <h2>{cabinet?'Sur quoi travaillons-nous, '+data.user.name.split(' ')[0]+' ?':client?.name}</h2>
              {client&&<button type="button" className="ops-context" onClick={()=>navigate('clients',client.id)}>
                <FileText size={15}/> Ouvrir le dossier
              </button>}
            </div>
          }
          {answers.map((answer,index)=>{
            const questionText='kind' in answer?answer.text:answer.question;
            const help=conversations[index];
            if('kind' in answer&&answer.kind==='context'){
              const available=answer.context.every(ref=>contextRow(ref,false));
              const isCurrent=available&&answer.context.every(ref=>contextRow(ref));
              const references=answer.references.flatMap(ref=>{
                const row=contextRow(ref);
                return row?[{ref,row}]:[];
              });
              const proposal=proposals[answer.id];
              const dossier=answer.context.length?contextRow(answer.context[0])?.client??undefined:client?.id;
              const destination=answer.destination;
              const pointDossier=answer.point&&clients.get(answer.point.clientId);
              const answerText=!available?'Le contexte de cette réponse n’est plus accessible.':
                answer.revision==='saved'?'La nouvelle version du document a été enregistrée.':
                answer.revision==='proposed'&&(!proposal||!isCurrent)?'Relancez la demande pour préparer une nouvelle proposition.':answer.answer;
              return <div key={answer.id} className="exchange">
                <div className="user-question"><p>{questionText}</p></div>
                <div className="chat-reply">
                  {answer.engine==='ai'&&available&&<p className="answer-limit-note">Réponse générée par l’IA</p>}
                  {available&&!isCurrent&&!answer.revision&&<p className="answer-limit-note">Contexte antérieur à la version actuelle</p>}
                  <ChatAnswer text={answerText} sources={references.map(({ref,row})=>({index:answer.context.findIndex(item=>item.id===ref.id&&item.kind===ref.kind),label:'title' in row?row.title:row.name,open:()=>{'title' in row?onCard(row):onSource?.(row.id)}}))}/>
                  {answer.ontology&&<OntologyPlan result={answer.ontology} data={data} mutate={mutate}/>}{available&&answer.agent&&clients.has(answer.agent.clientId)&&<AgentPlanCard draft={answer.agent} data={data} current={isCurrent}
                    onChange={agent=>setThreads(current=>updateAgentTurn(storageKey,current,answer.id,agent))}
                    onApply={async agent=>{
                      const result=await mutate('/clients/'+agent.clientId+'/agent-actions','POST',agent) as {campaignId:string;tasks:{id:string}[]};
                      setThreads(current=>updateAgentTurn(storageKey,current,answer.id,{...agent,saved:{campaignId:result.campaignId,taskIds:result.tasks.map(task=>task.id)}}));
                    }}
                    onOpen={()=>navigate('clients',answer.agent!.clientId,'checklist')}
                    onSource={(id,kind)=>{if(kind==='source')onSource?.(id);else{const card=data.cards.find(card=>card.id===id);if(card)onCard(card)}}}
                    onFollowup={()=>{setQuestion('Ajoute une tâche à la reprise de '+clients.get(answer.agent!.clientId)!.name+' pour ');composer.current?.focusDraft(false)}}/>}
                  {available&&references.length>0&&<ul className="chat-sources" aria-label="Sources de la réponse">
                    {references.map(({ref,row})=><li key={ref.kind+ref.id}><button type="button" className="citation chat-source-link"
                      onClick={()=>{'title' in row?onCard(row):onSource?.(row.id)}}>
                      <FileText size={15}/><span>{'title' in row?row.title:row.name}</span><ChevronRight size={14}/>
                    </button></li>)}
                  </ul>}
                  {isCurrent&&proposal&&<Button variant="secondary" onClick={()=>{setRevisionError('');setEditing({turnId:answer.id,draft:proposal})}}>
                    <Pencil size={15}/>Relire la modification
                  </Button>}
                  {destination&&<Button variant="secondary" onClick={()=>navigate(destination.view,destination.clientId)}>
                    {destination.label}<ArrowUpRight size={15}/>
                  </Button>}
                  {pointDossier&&answer.point&&data.user.role!=='reader'&&<Button variant="secondary" onClick={()=>{
                    if(!answer.point)return;
                    setPointError('');
                    setPointDraft({clientId:pointDossier.id,clientName:pointDossier.name,title:answer.point.title,turnId:answer.id});
                  }}>Relire le point</Button>}
                  {isCurrent&&answer.engine==='ai'&&!answer.revision&&!answer.agent&&replyActions(answer.id,answer.answer,dossier)}
                </div>
              </div>;
            }
            if('kind' in answer&&answer.kind==='assistant'){
              return <div key={answer.id} className="exchange">
                <div className="user-question"><p>{questionText}</p></div>
                <div className="chat-reply">
                  <p className="answer-limit-note">Réponse générée par l’IA</p>
                  {answer.response.paragraphs.map((paragraph,index)=><ChatAnswer key={index} text={paragraph}/>)}
                  {!!answer.response.links.length&&<ul className="chat-sources" aria-label="Pages d’aide">
                    {answer.response.links.map((link,index)=>/^\/(?:[a-z][a-z0-9-]*|#[a-z][a-z0-9-]*)$/.test(link.href)&&
                      <li key={index}><a className="citation chat-source-link" href={link.href}>
                        <FileText size={15} aria-hidden="true"/><span>{link.label}</span><ArrowUpRight size={14} aria-hidden="true"/>
                      </a></li>)}
                  </ul>}
                  {replyActions(answer.id,answer.response.paragraphs.join('\n\n'),client?.id)}
                </div>
              </div>;
            }
            if(help){
              const {paragraphs,links}=chatHelpAnswer(help);
              return <div key={answer.id} className="exchange">
                <div className="user-question"><p>{questionText}</p></div>
                <div className="chat-reply">
                  <p className="answer-limit-note">Aide Tacivora · réponse préparée</p>
                  {paragraphs.map(paragraph=><ChatAnswer key={paragraph} text={paragraph}/>)}
                  <ul className="chat-sources" aria-label="Pages d’aide">
                    {links.map(link=><li key={link.href}><a className="citation chat-source-link" href={link.href}>
                      <FileText size={15} aria-hidden="true"/><span>{link.label}</span><ArrowUpRight size={14} aria-hidden="true"/>
                    </a></li>)}
                  </ul>
                </div>
              </div>;
            }
            if('kind' in answer){
              if(answer.kind==='help')return null;
              const referenced=cards.filter(card=>answer.cards.some(cite=>card.id===cite.cardId&&card.version===cite.version));
              const modelReply=answer.grounded?.engine==='ai'?answer.grounded:undefined;
              const modelCitations=modelReply?.citations.filter(cite=>cards.some(card=>card.id===cite.cardId&&card.version===cite.version))??[];
              const citations=compareCards(answer.text,referenced,cabinet?new Map(data.clients.map(item=>[item.id,item.name])):undefined)
                .filter(cite=>!modelCitations.some(modelCite=>modelCite.cardId===cite.cardId));
              const passages=(livePassages[answer.id]??[]).filter(passage=>!passage.id||(passage.kind==='card'?cards:data.sources)
                .some(source=>source.id===passage.id&&source.client&&clients.has(source.client)&&(cabinet||source.client===clientId)));
              const documentUnavailable=answer.documentMatches&&!passages.length;
              const empty=documentUnavailable?'Les extraits des documents joints ne sont plus disponibles.':cards.length
                ?"Je n’ai pas trouvé de passage correspondant dans les fiches consultées."
                :cabinet?'Le cabinet ne contient encore aucune fiche validée.':'Ce dossier ne contient encore aucune fiche validée.';
              const references=(answer.taxReferences??[]).filter(reference=>reference.url.startsWith('https://bofip.impots.gouv.fr/bofip/'));
              const webReferences=(answer.webReferences??[]).filter(reference=>/^https:\/\/fr\.wikipedia\.org\/\?curid=\d+$/.test(reference.url));
              const text=[modelReply?.answer,...passages.map(passage=>passage.name+'\n'+passage.excerpt),...citations.map(cite=>cite.title+'\n'+cite.excerpt),
                ...references.map(reference=>reference.reference+' · '+reference.title+'\n'+reference.url),
                ...webReferences.map(reference=>reference.title+'\n'+reference.excerpt+'\n'+reference.url)].filter(Boolean).join('\n\n')||empty;
              const dossiers=new Set(citations.map(cite=>cards.find(card=>card.id===cite.cardId)?.client));
              const draftClient=client?.id||(dossiers.size===1?[...dossiers][0]??undefined:undefined);
              return <div className="exchange" key={answer.id}>
                <div className="user-question"><p>{answer.text}</p></div>
                <div className="chat-reply">
                  {modelReply&&<><p className="answer-limit-note">Réponse IA{cabinet&&modelReply.client?' · '+clients.get(modelReply.client)?.name:''}</p>
                    <ChatAnswer text={modelReply.answer}/>
                    {!!modelCitations.length&&<ul className="chat-sources" aria-label="Sources de la réponse">
                      {modelCitations.map((cite,index)=><li key={cite.cardId+':'+index}>{sourceLink(cite,cabinet)}</li>)}
                    </ul>}
                  </>}
                  {!citations.length&&!passages.length?!modelReply&&((answer.taxReferences===undefined&&answer.webReferences===undefined)||documentUnavailable)&&<ChatAnswer text={empty}/>:
                    <ul className="chat-passages" aria-label="Passages trouvés">
                      {passages.map(passage=><li key={passage.id??passage.name}><strong>{passage.name}</strong><p>{passage.excerpt}</p></li>)}
                      {citations.map(cite=><li key={cite.cardId}><p>{cite.excerpt}</p>{sourceLink(cite,cabinet)}</li>)}
                    </ul>}
                  {documentUnavailable&&citations.length>0&&<p className="answer-limit-note">Les extraits des documents joints ne sont plus disponibles.</p>}
                  {answer.taxReferences!==undefined&&<section className="chat-tax-references" aria-label="Références BOFiP">
                    <h3>Références BOFiP</h3>
                    {references.length?<ul>{references.map(reference=><li key={reference.url}>
                      <a href={reference.url} target="_blank" rel="noopener noreferrer" title={reference.title}><ChatConnectorIcon id="bofip"/>
                        <span>{reference.title.split(' - ').slice(-2).join(' · ')}<small>{reference.reference} · {dateFr(reference.date)}</small></span><ArrowUpRight size={15} aria-hidden="true"/>
                      </a>
                    </li>)}</ul>:<p>Aucune référence correspondante dans l’index TVA. <a href="https://bofip.impots.gouv.fr/" target="_blank" rel="noopener noreferrer">Ouvrir le BOFiP</a></p>}
                  </section>}
                  {answer.webReferences!==undefined&&<section className="chat-tax-references chat-web-references" aria-label="Sources Web">
                    <h3>Sources Web · Wikipédia</h3>
                    {webReferences.length?<ul>{webReferences.map(reference=><li key={reference.url}>
                      <a href={reference.url} target="_blank" rel="noopener noreferrer"><Globe size={16} aria-hidden="true"/>
                        <span>{reference.title}{reference.excerpt&&<small>{reference.excerpt}</small>}</span><ArrowUpRight size={15} aria-hidden="true"/>
                      </a>
                    </li>)}</ul>:<p>{answer.webUnavailable?'La recherche Web est indisponible pour le moment.':'Aucun article correspondant sur Wikipédia.'}</p>}
                  </section>}
                  {replyActions(answer.id,text,draftClient)}
                </div>
              </div>;
            }
            const citations=answer.citations.filter(cite=>cards.some(card=>card.id===cite.cardId&&card.version===cite.version));
            return <div className="exchange" key={answer.id}>
              <div className="user-question"><p>{answer.question}</p></div>
              <div className="chat-reply">
                {(answer.engine==='ai'||cabinet&&answer.client)&&<p className="answer-limit-note">
                  {answer.engine==='ai'?'Réponse IA':'Recherche documentaire'}{cabinet&&answer.client?' · '+clients.get(answer.client)?.name:''}
                </p>}
                <ChatAnswer text={answer.status==='insufficient'&&!cards.length?(cabinet?'Le cabinet ne contient encore aucune fiche validée.':'Ce dossier ne contient encore aucune fiche validée.'):answer.answer}/>
                {answer.aiLimitReached&&<p className="answer-limit-note">Recherche limitée aux fiches validées pour cette question.</p>}
                {!!citations.length&&<ul className="chat-sources" aria-label="Sources de la réponse">
                  {citations.map((cite,index)=><li key={cite.cardId+':'+index}>{sourceLink(cite,cabinet)}</li>)}
                </ul>}
                {replyActions(answer.id,answer.answer,client?.id,client?()=>{
                  setPointError('');
                  setPointDraft({
                    clientId:client.id,clientName:client.name,
                    title:(answer.status==='insufficient'?answer.question:'À vérifier : '+answer.question).slice(0,500),
                  });
                }:undefined)}
              </div>
            </div>;
          })}
          {pending&&<div className="exchange" data-pending="true">
            <div className="user-question"><p>{pending}</p></div>
            <div className="chat-progress" role="status">
              <span className="chat-progress-dots" aria-hidden="true"><i/><i/><i/></span>
              {pendingStage}…
            </div>
          </div>}
          <div className="workspace-glyph-region chat-blank-space">
            <WorkspaceGlyphs className={`workspace-glyph-fill${emptyChat?' chat-glyphs-empty':''}`}/>
          </div>
        </div>
        <SearchComposer key={composerRevision} ref={composer} layout="overview" footer data={data} clientId={clientId} onClientChange={id=>selectThread(id,null,false)}
          question={question} setQuestion={text=>{setQuestion(text);setAssistantError('')}} label={cabinet?'Votre question au cabinet':'Votre question sur le dossier'}
          pending={!!pending} initialWeb={composerRevision===0&&homeQuestion?.web}
          initialContext={composerRevision===0?homeQuestion?.documents:undefined}
          voiceEnabled={!!data.ai?.enabled||!!data.demo} onVoiceChange={setDictating} navigate={navigate} onAsk={ask} onRefresh={onRefresh}/>
        {emptyChat&&!dictating&&!!data.clients.length&&<div className="chat-agent-starters" aria-label="Suggestions de demandes">
          {priority&&!question&&<button type="button" className="ops-priority-link" onClick={()=>navigate('dashboard',undefined,'operations')}>
            <ListChecks size={17} aria-hidden="true"/>
            <span><small>Pilotage · {priority.clientName}{priority.due?' · '+dateFr(priority.due):''}</small>{priority.title}</span>
          </button>}
          {['admin','manager'].includes(data.user.role)&&<button type="button" onClick={()=>{setQuestion('Prépare la reprise'+(client?' de '+client.name:'')+' avec les tâches à effectuer et les sources utiles.');composer.current?.focusDraft(false)}}><FileText size={17}/><span>Préparer la reprise d’un dossier</span></button>}
          <button type="button" onClick={()=>{setQuestion('Quelles pièces restent à vérifier'+(client?' pour '+client.name:'')+' ?');composer.current?.focusDraft(false)}}><Check size={17}/><span>Retrouver les pièces à vérifier</span></button>
          <button type="button" onClick={()=>{setQuestion('Résume les consignes des documents que je sélectionne et cite les passages utiles.');composer.current?.focusDraft(false)}}><FileText size={17}/><span>Résumer mes documents</span></button>
        </div>}
        {emptyChat&&!data.clients.length&&data.user.role==='admin'&&<div className="agent-first-step"><a href="/demarrer">Préparer mon premier dossier</a></div>}
        {emptyChat&&!!data.clients.length&&<div className="agent-recent"><span>Dossiers récents</span>{data.clients.slice().sort((a,b)=>b.updated.localeCompare(a.updated)).slice(0,3).map(dossier=><button type="button" key={dossier.id} onClick={()=>navigate('clients',dossier.id)}><FileText size={15}/><span>{dossier.name}</span></button>)}</div>}
        {assistantError&&<p className="home-search-status" role="alert">{assistantError}</p>}
      </section>
      {previewCard&&citation&&<aside id="citation-preview" className="citation-preview" aria-label="Fiche citée"
        onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();closePreview()}}}>
        <header className="citation-preview-heading">
          <span><FileText size={16} aria-hidden="true"/> Fiche citée · v{previewCard.version}</span>
          <button type="button" className="icon-button" onClick={closePreview} aria-label="Fermer l’aperçu"><X size={18} aria-hidden="true"/></button>
        </header>
        <h3 ref={previewTitle} tabIndex={-1}>{previewCard.title}</h3>
        <div className="citation-preview-content" tabIndex={0} aria-label="Texte de la fiche"><CitedText card={previewCard} citation={citation}/></div>
        <Button variant="secondary" onClick={()=>onCard(previewCard)}>Ouvrir la fiche <ChevronRight size={16} aria-hidden="true"/></Button>
      </aside>}
    </div>
    {showHistory&&<Modal title="Historique des chats" className="chat-history-modal" onClose={()=>setShowHistory(false)}>
      <div className="chat-history-filters">
        <label>Rechercher un chat<input data-modal-focus type="search" value={historyQuery} onChange={event=>setHistoryQuery(event.target.value)}/></label>
        <label>Dossier<select aria-label="Dossier" value={historyFolder} onChange={event=>setHistoryFolder(event.target.value)}>
          <option value="">Tous les dossiers</option>
          {data.clients.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label className="chat-include-archived"><input type="checkbox" checked={showArchived} onChange={event=>setShowArchived(event.target.checked)}/>Inclure les chats archivés</label>
      </div>
      {filteredHistory.length?historyList(filteredHistory):<p className="muted">Aucun chat correspondant.</p>}
    </Modal>}
    {editing&&<Modal title="Relire la modification" subtitle={editing.draft.name+' · version '+editing.draft.version}
      wide onClose={()=>{if(!savingRevision)setEditing(null)}}
      footer={<>
        <Button variant="secondary" disabled={savingRevision} onClick={()=>setEditing(null)}>Annuler</Button>
        <Button disabled={savingRevision||editing.draft.content.trim().length<20} onClick={()=>void saveRevision()}>
          {savingRevision?'Enregistrement…':'Enregistrer la nouvelle version'}
        </Button>
      </>}>
      <details className="chat-revision-before"><summary>Voir le passage d’origine</summary><p>{editing.draft.before}</p></details>
      <DictationField clientId={data.sources.find(source=>source.id===editing.draft.id)?.client??''} voiceEnabled={canDictate(data,data.clients.find(client=>client.id===data.sources.find(source=>source.id===editing.draft.id)?.client))} label="Texte de la nouvelle version" rows={9} value={editing.draft.content} maxLength={200000} disabled={savingRevision} onValueChange={value=>setEditing({...editing,draft:{...editing.draft,content:value}})}/>
      <p className="muted">Les fiches qui citent ce document seront à relire.</p>
      {revisionError&&<p className="form-error" role="alert">{revisionError}</p>}
    </Modal>}
    {pointDraft&&<Modal title="Ajouter un point à clarifier" subtitle={pointDraft.clientName}
      onClose={()=>{if(!savingPoint)setPointDraft(null)}}
      footer={<>
        <Button variant="secondary" disabled={savingPoint} onClick={()=>setPointDraft(null)}>Annuler</Button>
        <Button disabled={!pointDraft.title.trim()||savingPoint} onClick={async()=>{
          setSavingPoint(true);
          setPointError('');
          try{
            await mutate('/clients/'+pointDraft.clientId+'/points','POST',{title:pointDraft.title.trim()},'Point ajouté au suivi du dossier.');
            const turnId=pointDraft.turnId;
            if(turnId)setThreads(current=>markChatActionSaved(storageKey,current,turnId,'point'));
            setPointDraft(null);
          }catch(error){
            setPointError(error instanceof Error?error.message:'Le point n’a pas pu être enregistré.');
          }
          finally{setSavingPoint(false);}
        }}>{savingPoint?'Enregistrement…':'Ajouter au dossier'}</Button>
      </>}>
      <div className="form-stack">
        <p>Ce point apparaîtra dans les points ouverts du dossier pour que l’équipe puisse le reprendre.</p>
        <DictationField clientId={pointDraft.clientId} voiceEnabled={canDictate(data,data.clients.find(client=>client.id===pointDraft.clientId))} label="Question à clarifier" rows={3} maxLength={500} disabled={savingPoint} value={pointDraft.title} onValueChange={value=>setPointDraft({...pointDraft,title:value})}/>
        {pointError&&<p className="form-error" role="alert">{pointError}</p>}
      </div>
    </Modal>}
  </div>;
}

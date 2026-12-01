import {canUseDossierAi} from './feature-access';
import {useEffect,useRef,useState} from 'react';
import {AssistantRuntimeBridge,AssistantViewport,AssistantSelectionTools} from './AssistantRuntimeBridge';
import {ArrowUpRight,ChevronRight,FileText,Globe,History,Pencil,Plus,X} from 'lucide-react';
import {Button,Heading,Modal,dateFr} from './ui';
import type {Answer,Card,Citation,State,User,View} from './types';
import {CABINET_SCOPE,compareCards,matchingPassages,type HomeQuestion,type SearchDocument} from './home-search';
import SearchComposer,{type SearchComposerHandle} from './SearchComposer';
import ChatActions from './ChatActions';
import {INSTRUCTION_LIMIT} from './instruction';
import {WorkspaceGlyphs} from './WorkspaceGlyphs';
import {appendChatTurn,changeChatThread,chatHistoryKey,helpInConversation,markChatActionSaved,readChatThreads,updateAgentTurn,visibleChatThreads,type ChatSettings,type HistoryChat,type SearchTurn} from './chat-history';
import AgentPlanCard from './AgentPlanCard';
import {agentDossier,agentIntent,agentOwner,type AgentAnswer,type AgentDraft} from './agent-workflow';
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
import EvidenceReader,{evidenceAccessible} from './EvidenceReader';
import type {Proof} from './matrix-model';
import AiUsageMeter from './AiUsageMeter';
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
};

type Passage={name:string;id?:string;kind?:'source'|'card';excerpt:string};

function CitedText({card,citation}:{card:Card;citation:Citation}){
  const quote=citation.excerpt.trim();
  const start=quote&&quote!==card.content.trim()?card.content.indexOf(quote):-1;
  if(start<0)return <p>{card.content}</p>;
  return <p>{card.content.slice(0,start)}<mark>{quote}</mark>{card.content.slice(start+quote.length)}</p>;
}

export default function DossierAssistant({data,initialClientId,homeQuestion,onCard,onSource,navigate,mutate,notify,onDraft}:Props){
  const storageKey=chatHistoryKey(data);
  const [threads,setThreads]=useState(()=>readChatThreads(storageKey));
  const history=visibleChatThreads(threads,data);
  const recentHistory=history.filter(thread=>!thread.archived);
  const [selection,setSelection]=useState(()=>{
    const last=recentHistory.find(thread=>!initialClientId||thread.scope===initialClientId);
    return {scope:homeQuestion?.clientId??initialClientId??last?.scope??CABINET_SCOPE,id:homeQuestion?null:last?.id??null};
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
  const [documentProof,setDocumentProof]=useState<{proof:Proof;clientId:string}|null>(null);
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
  const filteredHistory=history.filter(thread=>(showArchived||!thread.archived)&&
    (!historyFolder||(thread.folder??thread.scope)===historyFolder)&&
    normalizeGuideText(thread.title).includes(normalizeGuideText(historyQuery)));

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
    if(citation&&previewCard||documentProof)previewTitle.current?.focus();
  },[citation,previewCard?.id,documentProof]);

  function closePreview(){
    setCitation(null);
    setDocumentProof(null);
    citationTrigger.current?.focus({preventScroll:true});
  }

  function selectThread(scope:string,id:string|null,resetComposer=true){
    if(pending)return;
    setSelection({scope,id});
    setQuestion('');
    setAssistantError('');
    setCitation(null);
    setDocumentProof(null);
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
    const intent=agentIntent(value);
    if(intent){
      setAssistantError('');
      const previous=[...answers].reverse().find(turn=>'kind' in turn&&turn.kind==='context'&&turn.agent);
      const prior=previous&&'kind' in previous&&previous.kind==='context'?previous.agent:undefined;
      const dossier=agentDossier(data,request,prior);
      if(!['admin','manager'].includes(data.user.role)){
        setAssistantError('Un responsable doit créer la reprise et attribuer les tâches.');return;
      }
      if(!dossier){setAssistantError('Choisissez un dossier dans le chat ou indiquez son nom dans votre demande.');return;}
      if(intent==='add'&&!prior?.saved&&!data.campaigns.some(c=>c.clientIds.includes(dossier.id)&&['collecte','revue'].includes(c.status))){
        setAssistantError('Créez d’abord la reprise, puis ajoutez ses tâches dans la conversation.');return;
      }
      if(request.documents.some(doc=>!doc.id||!doc.kind||!doc.version)){
        setAssistantError('Ajoutez ces documents au dossier, puis sélectionnez-les avec @ pour conserver les sources des tâches.');return;
      }
      beginReply(value,'Lecture des sources et préparation des tâches');
      try{
        const members=data.user.role==='manager'?await api<User[]>('/clients/'+dossier.id+'/agent-participants'):data.members;
        let docs:SearchDocument[]=request.documents;
        if(!docs.length){
          docs=[...data.cards.filter(c=>c.client===dossier.id&&c.status==='published'&&!c.invalidated)
            .map(c=>({id:c.id,kind:'card' as const,version:c.version,clientId:dossier.id,name:c.title,text:c.content})),
          ...data.sources.filter(s=>s.client===dossier.id&&!s.deleted)
            .map(s=>({id:s.id,kind:'source' as const,version:s.version,clientId:dossier.id,name:s.name,text:s.text??''}))]
            .filter(doc=>!data.demo||data.demoAiContext?.includes(doc.kind+':'+doc.id+':'+doc.version)).slice(0,4);
        }
        if(!docs.length)throw Error('Ajoutez une consigne ou un document au dossier pour préparer ses tâches.');
        if(docs.some(doc=>doc.clientId!==dossier.id))throw Error('Sélectionnez les sources d’un seul dossier pour cette reprise.');
        const context=docs.map(doc=>({id:doc.id!,kind:doc.kind!,version:doc.version!}));
        const body={question:value,context,plan:true};
        const result=data.demo?await askPublicAi<AgentAnswer>('demo-context-chat',{...body,persona:data.user.id},AbortSignal.timeout(30000)):
          await api<AgentAnswer>('/chat/context','POST',body);
        if(!Array.isArray(result.tasks)||!result.tasks.length||result.tasks.length>8||result.tasks.some(task=>
          !task?.title||!task.evidence||!context.some(ref=>ref.id===task.evidence.id&&ref.kind===task.evidence.kind&&ref.version===task.evidence.version)))throw Error('La préparation n’a pas produit de tâches avec des sources vérifiables.');
        const samePrior=prior?.clientId===dossier.id?prior:undefined;
        const campaignId=intent==='add'?samePrior?.saved?.campaignId??data.campaigns.find(c=>c.clientIds.includes(dossier.id)&&['collecte','revue'].includes(c.status))?.id:undefined;
        const agent:AgentDraft={requestId:crypto.randomUUID(),clientId:dossier.id,summary:result.summary,tasks:result.tasks,
          ownerId:agentOwner({...data,members},dossier.id,value)||samePrior?.ownerId||'',create:intent==='create',campaignId};
        const turnId=crypto.randomUUID();
        setThreads(current=>appendChatTurn(storageKey,current,threadId,clientId,{kind:'context',id:turnId,text:value,
          created:new Date().toISOString(),answer:result.summary,engine:'ai',context,references:[],agent}));
        setQuestion('');setSelection({scope:clientId,id:threadId});
      }catch(error){setQuestion(value);setAssistantError((error as Error).message)}
      finally{setPending('')}
      return;
    }
    const point=chatPoint(value);
    if(point){
      const documentClients=new Set(request.documents.flatMap(doc=>doc.clientId?[doc.clientId]:[]));
      const dossier=client??(documentClients.size===1?clients.get([...documentClients][0]):undefined);
      const allowed=data.user.role!=='reader';
      setQuestion('');
      setAssistantError('');
      saveContextTurn(threadId,value,!allowed?'Votre rôle ne permet pas d’ajouter un point à clarifier.':
        dossier?'Vérifiez ce point avant de l’ajouter au suivi.':'Choisissez un dossier ou mentionnez un de ses documents avec @.',
        [],'workspace',[],undefined,undefined,allowed&&dossier?{clientId:dossier.id,title:point}:undefined);
      return;
    }
    const destination=!request.documents.length&&!request.web&&!request.publicTax?chatDestination(value):undefined;
    const visibleDocument=data.sources.find(source=>source.client&&clients.has(source.client)&&(cabinet||source.client===clientId)&&
      !source.deleted&&normalizeGuideText(source.name).length>3&&normalizeGuideText(value).includes(normalizeGuideText(source.name)));
    const wantsRevision=chatWantsRevision(value)&&(request.documents.some(doc=>doc.kind==='source')||
      Boolean(visibleDocument)||/\b(?:document|source|texte du document)\b/.test(normalizeGuideText(value)));
    if(destination&&(destination.view!=='settings'||data.user.role==='admin')){
      setQuestion('');
      setAssistantError('');
      saveContextTurn(threadId,value,'Ouvrez cette page pour continuer.',[],'workspace',[],undefined,destination);
      return;
    }
    let docs=request.documents;
    if(wantsRevision&&!docs.length&&visibleDocument){
      beginReply(value,'Ouverture du document');
      try{
        const source=await api<typeof visibleDocument>('/sources/'+visibleDocument.id);
        if(source.text)docs=[{id:source.id,version:source.version,kind:'source',clientId:source.client??undefined,name:source.name,text:source.text}];
      }catch(error){
        setAssistantError((error as Error).message);
        setPending('');
        setQuestion(value);
        return;
      }
    }
    const context:ChatContextRef[]=docs.flatMap(doc=>doc.id&&doc.version&&doc.kind?[{id:doc.id,version:doc.version,kind:doc.kind}]:[]);
    const isolatedDemo=data.demo&&!import.meta.env.DEV&&!import.meta.env.VITE_TACIVORA_EDGE_URL;
    const usesContextAi=!isolatedDemo&&context.length>0&&context.length===docs.length&&docs.every(doc=>
      doc.clientId&&(data.demo?data.demoAiContext?.includes(doc.kind+':'+doc.id+':'+doc.version)
        :canUseDossierAi(data,clients.get(doc.clientId))));
    if(wantsRevision||usesContextAi&&!request.publicTax&&!request.web){
      setQuestion('');
      setAssistantError('');
      const target=docs.length===1&&docs[0].kind==='source'?docs[0]:undefined;
      const source=target&&data.sources.find(item=>item.id===target.id&&!item.deleted&&item.version===target.version);
      const mayEdit=source&&(['admin','manager'].includes(data.user.role)||data.user.role==='contributor'&&source.authorId===data.user.id);
      try{
        if(wantsRevision&&(!target||!source||!mayEdit)){
          saveContextTurn(threadId,value,!target?'Mentionnez un seul document avec @ pour proposer une modification.':
            !source?'Ce document a changé. Ajoutez-le à nouveau avec @.':'Votre rôle ne permet pas de modifier ce document.',context,'workspace');
          return;
        }
        const literal=wantsRevision&&target?literalRevision(value,target):undefined;
        let generated:ChatContextAnswer|undefined;
        if(!literal&&usesContextAi){
          beginReply(value,wantsRevision?'Préparation de la modification':'Lecture du contexte et préparation de la réponse');
          const body={question:value,context,edit:wantsRevision};
          generated=data.demo
            ?await askPublicAi<ChatContextAnswer>('demo-context-chat',{...body,persona:data.user.id},AbortSignal.timeout(25000))
            :await api<ChatContextAnswer>('/chat/context','POST',body);
        }
        const revision:ChatRevision|undefined=literal??generated?.revision;
        const offset=target&&revision?target.text.indexOf(revision.before):-1;
        const valid=revision&&target&&revision.id===target.id&&revision.version===target.version&&
          revision.before&&offset>=0&&offset===target.text.lastIndexOf(revision.before);
        const proposal=target&&wantsRevision&&mayEdit&&valid&&revision?{
          name:target.name,id:revision.id,version:revision.version,before:revision.before,
          content:target.text.slice(0,offset)+revision.after+target.text.slice(offset+revision.before.length),
        }:undefined;
        const answer=proposal?'Relisez la modification proposée avant de l’enregistrer.':wantsRevision
          ?usesContextAi?'La demande n’a pas produit de modification vérifiable. Précisez le passage ou le changement attendu.':
            'Pour proposer un changement dans ce document, indiquez « Remplace “texte exact” par “nouveau texte” ».'
          :generated?.answer??'Ajoutez un document ou une fiche à votre question.';
        saveContextTurn(threadId,value,answer,context,generated&&(!wantsRevision||proposal)?'ai':'workspace',generated?.references,proposal);
      }catch(error){
        setQuestion(value);
        setAssistantError(error instanceof Error&&error.name==='TimeoutError'?'Le modèle met trop de temps à répondre. Réessayez.':(error as Error).message);
      }finally{setPending('')}
      return;
    }
    // Real local documentary answers with citations when the isolated demo has
    // no AI endpoint (and for explicit authorized contexts without model access).
    if(context.length>0&&context.length===docs.length&&!request.publicTax&&!request.web&&!usesContextAi){
      const current=docs.filter(doc=>{const row=contextRow({id:doc.id!,kind:doc.kind!,version:doc.version!});return row&&row.client&&evidenceAccessible({id:doc.id!,kind:doc.kind!,version:doc.version!,name:doc.name,quote:''},data,row.client)});
      if(current.length!==docs.length){setAssistantError('Une source a changé ou n’est plus accessible. Sélectionnez-la de nouveau.');return;}
      const hits=matchingPassages(value,current,4).filter(hit=>hit.excerpt.length>=12&&hit.document.text.includes(hit.excerpt));
      const refs=hits.map(({document,excerpt})=>({id:document.id!,kind:document.kind!,version:document.version!,quote:excerpt.slice(0,800)}));
      const answer=refs.length?'**Recherche documentaire — sans génération IA**\n\n'+refs.map(ref=>ref.quote+' [source:'+context.findIndex(item=>item.id===ref.id&&item.kind===ref.kind)+']').join('\n\n'):'Aucun passage correspondant dans les sources sélectionnées. Reformulez votre question.';
      setQuestion('');setAssistantError('');saveContextTurn(threadId,value,answer,context,'workspace',refs);return;
    }
    const hasExtraSources=request.documents.length>0||request.publicTax||request.web;
    const dossierNames=cabinet?new Map(data.clients.map(item=>[item.id,item.name])):undefined;
    const ranked=compareCards(value,cards,dossierNames);
    const leadDossier=cards.find(card=>card.id===ranked[0]?.cardId)?.client;
    const spansDossiers=cabinet&&ranked.some(cite=>cards.find(card=>card.id===cite.cardId)?.client!==leadDossier);
    const activeTurn=answers.at(-1);
    const priorDossierAnswer=activeTurn&&('kind' in activeTurn
      ?activeTurn.kind==='search'?activeTurn.grounded:undefined
      :activeTurn);
    const normalized=normalizeGuideText(value);
    const contextualDemo=Boolean(data.demo&&priorDossierAnswer?.citations.length&&priorDossierAnswer.client&&
      (!leadDossier||leadDossier===priorDossierAnswer.client)&&
      /^(?:et\b|donne\b|explique\b|reformule\b|resume\b|simplifie\b|peux tu\b|tu peux\b|pourquoi\b|comment ca\b|c est a dire\b|je (?:ne )?comprends?\b)/.test(normalized));
    const namedDossier=cabinet?data.clients.find(item=>(' '+normalized+' ').includes(' '+normalizeGuideText(item.name)+' '))?.id:clientId;
    const demoDossier=namedDossier??(contextualDemo?priorDossierAnswer?.client:leadDossier);
    const demoGrounded=Boolean(data.demo&&demoDossier&&data.demoAiClients?.includes(demoDossier));
    const help=hasExtraSources?undefined:resolveChatHelp(value,conversations.at(-1));
    const mentionsDossier=Boolean(cabinet&&namedDossier)||
      /\b(?:justificatifs?|factures?|pieces? manquantes?|echeances?|(?:ce|du|mon|quel) dossier)\b/.test(normalized);
    const publicFollowup=activeTurn&&'kind' in activeTurn&&activeTurn.kind==='assistant'&&
      (data.demo&&!mentionsDossier||/^(?:ok(?: je vois)?|d accord|merci|compris|c est clair)$/.test(normalized));
    const demoProductQuestion=data.demo&&!mentionsDossier&&/\b(?:tacivora|tasivora)\b/.test(normalized);
    const usePublicAssistant=!hasExtraSources&&(help||publicFollowup||demoProductQuestion||data.demo&&!demoGrounded&&!ranked.length);
    if(usePublicAssistant&&value.length>600){
      setQuestion(value);
      setAssistantError('Raccourcissez votre question à 600 caractères.');
      return;
    }
    setQuestion('');
    setAssistantError('');
    if(usePublicAssistant){
      beginReply(value,'Préparation de la réponse');
      try{
        const history:{question:string;answer:string}[]=[];
        for(let index=answers.length-1;index>=0&&history.length<3;index--){
          const turn=answers[index];
          const previous=conversations[index];
          if(data.demo&&!previous&&'kind' in turn&&turn.kind==='search'&&!turn.cards.length&&!turn.documentMatches
            &&!turn.webReferences?.length&&!turn.taxReferences?.length&&!turn.grounded)continue;
          if(!('kind' in turn)||turn.kind!=='assistant'){
            if(!previous)break;
          }
          if(!data.demo&&!previous)break;
          const paragraphs='kind' in turn&&turn.kind==='assistant'?turn.response.paragraphs:
            previous?chatHelpAnswer(previous).paragraphs:[];
          if(!paragraphs.length)break;
          history.unshift({
            question:('kind' in turn?turn.text:turn.question).slice(0,600),
            answer:paragraphs.join(' ').slice(0,1800),
          });
        }
        const response=await askPublicAi<PublicAiAnswer>('assistant',{question:value,history,structured:true},AbortSignal.timeout(25000));
        if(!Array.isArray(response.paragraphs)||!response.paragraphs.length||!response.paragraphs.every(p=>typeof p==='string'&&p.trim())){
          throw new Error('Le modèle n’a pas renvoyé de réponse lisible.');
        }
        const links=(Array.isArray(response.links)?response.links:[]).filter(link=>
          typeof link?.label==='string'&&typeof link?.href==='string'&&/^\/(?:[a-z][a-z0-9-]*|#[a-z][a-z0-9-]*)$/.test(link.href));
        setThreads(appendChatTurn(storageKey,threads,threadId,clientId,{
          kind:'assistant',id:crypto.randomUUID(),text:value,created:new Date().toISOString(),
          response:{engine:'ai',paragraphs:response.paragraphs,links},helpContext:help??conversations.at(-1),
        }));
        setSelection({scope:clientId,id:threadId});
      }catch(error){
        setQuestion(value);
        setAssistantError(error instanceof Error&&error.name==='TimeoutError'
          ?'L’IA met trop de temps à répondre. Ta question est prête à être renvoyée.'
          :error instanceof TypeError?'Le service IA est momentanément inaccessible. Réessaie dans quelques instants.'
          :(error as Error).message);
      }finally{setPending('')}
      return;
    }
    if(!hasExtraSources&&demoGrounded&&demoDossier){
      beginReply(value,'Lecture des fiches et préparation de la réponse');
      try{
        const priorContext=contextualDemo&&priorDossierAnswer?.client===demoDossier
          ?(activeTurn&&'kind' in activeTurn?activeTurn.text:priorDossierAnswer.question)+'\n'+priorDossierAnswer.answer
          :'';
        const prompt=priorContext&&value.length<720
          ?'Échange précédent : '+priorContext.slice(0,1000-value.length-34)+'\nRelance : '+value
          :value;
        const answer=await mutate('/clients/'+demoDossier+'/questions','POST',{question:prompt,engine:'ai',requireAi:true}) as Answer;
        const otherDossierPassages=spansDossiers&&!namedDossier&&!priorContext
          ?ranked.filter(cite=>cards.find(card=>card.id===cite.cardId)?.client!==demoDossier)
            .map(({cardId,version})=>({cardId,version}))
          :[];
        const turn=prompt===value&&!otherDossierPassages.length
          ?{kind:'saved' as const,id:answer.id}
          :{kind:'search' as const,id:crypto.randomUUID(),text:value,created:new Date().toISOString(),
            cards:otherDossierPassages,documentMatches:false,answerId:answer.id};
        setThreads(appendChatTurn(storageKey,threads,threadId,clientId,turn));
        setSelection({scope:clientId,id:threadId});
      }catch(error){
        setQuestion(value);
        setAssistantError(error instanceof Error&&error.name==='TimeoutError'
          ?'L’IA met trop de temps à répondre. Ta question est prête à être renvoyée.'
          :error instanceof TypeError?'Le service IA est momentanément inaccessible. Réessaie dans quelques instants.'
          :(error as Error).message);
      }finally{setPending('')}
      return;
    }
    const cabinetAllowsAi=data.demo
      ?!!leadDossier&&data.demoAiClients?.includes(leadDossier)
      :data.clients.length>0&&data.clients.every(item=>canUseDossierAi(data,item));
    const aiCandidate=cabinet?cabinetAllowsAi?leadDossier:undefined:useAi&&cards.length?clientId:undefined;
    if(cabinet&&aiCandidate&&!hasExtraSources&&!spansDossiers){
      beginReply(value,'Lecture des fiches et préparation de la réponse');
      try{
        const answer=await mutate('/clients/'+aiCandidate+'/questions','POST',{question:value,engine:'ai'}) as Answer;
        setThreads(appendChatTurn(storageKey,threads,threadId,clientId,{kind:'saved',id:answer.id}));
        setSelection({scope:clientId,id:threadId});
        return;
      }catch{
        // The cabinet search can still return passages from its accessible cards.
      }finally{
        setPending('');
      }
    }
    if(cabinet||hasExtraSources){
      const passages=matchingPassages(value,request.documents,3).map(({document,excerpt})=>({name:document.name,id:document.id,kind:document.kind,excerpt}));
      if(!passages.length&&request.documents.length)passages.push(...request.documents.slice(0,3).map(document=>({
        name:document.name,id:document.id,kind:document.kind,excerpt:document.text.slice(0,420),
      })));
      const citations=ranked;
      let external:Pick<SearchTurn,'taxReferences'|'webReferences'|'webUnavailable'>={};
      let answerId:string|undefined;
      if(hasExtraSources||spansDossiers&&aiCandidate){
        beginReply(value,'Consultation des sources');
        const [tax,web,model]=await Promise.allSettled([
          request.publicTax?findTaxReferences(value):undefined,
          request.web?searchPublicWeb(value):undefined,
          aiCandidate&&ranked.length?mutate('/clients/'+aiCandidate+'/questions','POST',{question:value,engine:'ai'}) as Promise<Answer>:undefined,
        ]);
        if(tax.status==='rejected')notify('Les références BOFiP n’ont pas pu être chargées.',true);
        external={taxReferences:tax.status==='fulfilled'?tax.value:[],webReferences:web.status==='fulfilled'?web.value:[],
          webUnavailable:web.status==='rejected'};
        if(model.status==='fulfilled')answerId=model.value?.id;
        setPending('');
      }
      const result:SearchTurn={
        kind:'search',id:crypto.randomUUID(),text:value,created:new Date().toISOString(),
        cards:citations.map(({cardId,version})=>({cardId,version})),documentMatches:passages.length>0,answerId,...external,
      };
      if(passages.length)setLivePassages(current=>({...current,[result.id]:passages}));
      setThreads(appendChatTurn(storageKey,threads,threadId,clientId,result));
      setSelection({scope:clientId,id:threadId});
      return;
    }
    beginReply(value,useAi?'Lecture des fiches et préparation de la réponse':'Consultation des fiches');
    try{
      const answer=await mutate('/clients/'+clientId+'/questions','POST',{question:value,engine:useAi?'ai':'documentary'}) as Answer;
      setThreads(appendChatTurn(storageKey,threads,threadId,clientId,{kind:'saved',id:answer.id}));
      setSelection({scope:clientId,id:threadId});
    }catch(error){
      const status=(error as {status?:number})?.status;
      if(useAi&&(status===429||status===503||status===502)){
        try{
          const fallback=await mutate('/clients/'+clientId+'/questions','POST',{question:value,engine:'documentary'}) as Answer;
          setThreads(appendChatTurn(storageKey,threads,threadId,clientId,{kind:'saved',id:fallback.id}));
          setSelection({scope:clientId,id:threadId});
          notify('IA momentanément indisponible. Les fiches validées restent consultables.');
        }catch{setQuestion(value)}
      }else setQuestion(value);
    }finally{
      setPending('');
    }
  }

  function sourceLink(cite:Citation,showDossier=false){
    const card=cards.find(item=>item.id===cite.cardId&&item.version===cite.version);
    if(!card)return null;
    return <button type="button" className="citation chat-source-link" aria-expanded={citation===cite&&!!previewCard}
      aria-controls={citation===cite&&previewCard?'citation-preview':undefined} onClick={event=>{
        citationTrigger.current=event.currentTarget;setDocumentProof(null);setCitation(cite);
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

  function inspectDocument(ref:ChatContextRef&{quote:string},row:Card|import('./types').Source){
    if(!row.client||pending)return;
    const proof:Proof={id:ref.id,kind:ref.kind,version:ref.version,name:'title' in row?row.title:row.name,quote:ref.quote};
    if(!evidenceAccessible(proof,data,row.client))return;
    if(document.activeElement instanceof HTMLButtonElement)citationTrigger.current=document.activeElement;
    setCitation(null);setDocumentProof({proof,clientId:row.client});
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

  return <div className="page-enter dossier-assistant">
    <Heading eyebrow="" title="Chat" action={<div className="chat-history-mobile">
      <Button variant="secondary" onClick={()=>setShowHistory(true)}><History size={16}/>Historique</Button>
      <button type="button" className="button secondary" disabled={!!pending||dictating}
        onClick={()=>selectThread(clientId,null)} aria-label="Nouveau chat" title="Nouveau chat"><Plus size={17} aria-hidden="true"/></button>
    </div>}/>
    <div className={'assistant-layout'+(previewCard||documentProof&&evidenceAccessible(documentProof.proof,data,documentProof.clientId)?' has-citation-preview':'')}>
      <div className="chat-context-column">
        <nav className="chat-history" aria-label="Historique des chats">
          <Button variant="secondary" disabled={!!pending||dictating} onClick={()=>selectThread(clientId,null)}><Plus size={16}/> Nouveau chat</Button>
          <h2>Historique</h2>
          {historyList(recentHistory.slice(0,4))}
          {!recentHistory.length&&<p>Aucune conversation récente.</p>}
          {!!history.length&&<button type="button" className="chat-history-more" onClick={()=>setShowHistory(true)}>Tout l’historique <ChevronRight size={14}/></button>}
        </nav>
        {client&&<aside className="assistant-context" aria-label="Fiches du dossier">
          <p className="chat-context-name"><WorkspaceIcon clientId={client.id} size={16}/>{client.name}</p>
          <div className="context-info">
            <h3>Fiches validées</h3>
            {cards.slice(0,4).map(card=><button type="button" className="context-source" key={card.id} onClick={()=>onCard(card)}>
              <FileText size={16}/><span>{card.title}</span><ChevronRight size={14}/>
            </button>)}
            {!cards.length&&<p>Aucune fiche validée pour ce dossier.</p>}
          </div>
        </aside>}
        <AiUsageMeter demo={data.demo} cabinet={data.tenant.name} refreshKey={answers.length+':'+pending+':'+dictating} onManage={()=>navigate('settings',undefined,'usage')}/>
        <div className="workspace-glyph-region chat-context-blank">
          <WorkspaceGlyphs className="workspace-glyph-fill"/>
        </div>
      </div>
      <AssistantRuntimeBridge ids={answers.map(answer=>answer.id)} running={!!pending}>
      <section className="assistant-chat" aria-label="Conversation">
        <WorkspaceGlyphs className="chat-glyphs-left"/>
        <WorkspaceGlyphs className="chat-glyphs-right"/>
        <AssistantViewport messagesRef={messages}>
          {emptyChat&&
            <div className="chat-welcome">
              <h2>{cabinet?'Sur quoi travaillons-nous ?':'Que souhaitez-vous préparer ?'}</h2>
              <div className="chat-agent-starters">
                {['admin','manager'].includes(data.user.role)&&<button type="button" onClick={()=>{setQuestion('Prépare la reprise'+(client?' de '+client.name:'')+' avec les tâches à effectuer.');composer.current?.focusDraft(false)}}>Préparer une reprise</button>}
                <button type="button" onClick={()=>{setQuestion('Quelles pièces restent à vérifier'+(client?' pour '+client.name:'')+' ?');composer.current?.focusDraft(false)}}>Vérifier les pièces</button>
                <button type="button" onClick={()=>{setQuestion('Résume les consignes des documents que je sélectionne.');composer.current?.focusDraft(false)}}>Croiser les documents</button>
              </div>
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
              return <div key={answer.id} className="exchange" data-message-id={answer.id}>
                <div className="user-question"><p>{questionText}</p></div>
                <div className="chat-reply">
                  {answer.engine==='ai'&&available&&<p className="answer-limit-note">Réponse générée par l’IA</p>}
                  {available&&!isCurrent&&!answer.revision&&<p className="answer-limit-note">Contexte antérieur à la version actuelle</p>}
                  <ChatAnswer text={answerText} sources={references.map(({ref,row})=>({index:answer.context.findIndex(item=>item.id===ref.id&&item.kind===ref.kind),label:'title' in row?row.title:row.name,open:()=>inspectDocument(ref,row)}))}/>
                  {available&&answer.agent&&clients.has(answer.agent.clientId)&&<AgentPlanCard draft={answer.agent} data={data} current={isCurrent}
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
                      onClick={()=>inspectDocument(ref,row)}>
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
              return <div key={answer.id} className="exchange" data-message-id={answer.id}>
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
              return <div key={answer.id} className="exchange" data-message-id={answer.id}>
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
              return <div className="exchange" key={answer.id} data-message-id={answer.id}>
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
            return <div className="exchange" key={answer.id} data-message-id={answer.id}>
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
        </AssistantViewport>
        <AssistantSelectionTools disabled={!!pending||dictating} onQuote={text=>{const next=[question.trim(),'Précise ce passage : « '+text+' »'].filter(Boolean).join('\n\n');if(next.length>1000){notify('La question ne doit pas dépasser 1 000 caractères.',true);return;}setQuestion(next);setAssistantError('');composer.current?.focusDraft(false);}}/>
        <SearchComposer key={composerRevision} ref={composer} layout="overview" footer data={data} clientId={clientId} onClientChange={id=>selectThread(id,null,false)}
          question={question} setQuestion={text=>{setQuestion(text);setAssistantError('')}} label={cabinet?'Votre question au cabinet':'Votre question sur le dossier'}
          pending={!!pending} initialWeb={composerRevision===0&&homeQuestion?.web}
          initialContext={composerRevision===0?homeQuestion?.documents:undefined}
          voiceEnabled={useAi||(cabinet&&data.demo)} onVoiceChange={setDictating} navigate={navigate} onAsk={ask}/>
        {assistantError&&<p className="home-search-status" role="alert">{assistantError}</p>}
        <p className="sourced-search-note">
          {data.demo&&<span>Utilisez uniquement des données fictives dans cet espace.</span>}
          <button className="text-button chat-usage-link" onClick={()=>navigate('settings',undefined,'usage')}>Usage et limites de l’IA</button>
        </p>
      </section>
      </AssistantRuntimeBridge>
      {documentProof&&evidenceAccessible(documentProof.proof,data,documentProof.clientId)&&<aside className="citation-preview" aria-label="Document cité" onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();closePreview()}}}><header className="citation-preview-heading"><span><FileText size={16}/> Document cité</span><button type="button" className="icon-button" onClick={closePreview} aria-label="Fermer l’aperçu"><X size={18}/></button></header><h3 ref={previewTitle} tabIndex={-1}>{documentProof.proof.name}</h3><EvidenceReader proof={documentProof.proof} data={data} clientId={documentProof.clientId} onSource={id=>onSource?.(id)} onCard={onCard} onQuote={pending||dictating?undefined:()=>{const {proof}=documentProof;void (async()=>{if(!await composer.current?.attachEvidence(proof.id,proof.kind,proof.version)){notify('Le passage n’a pas pu être ajouté au contexte.',true);return;}const text='Précise ce passage : « '+proof.quote.slice(0,500)+' »';setQuestion(text);setAssistantError('');composer.current?.focusDraft(false)})()}}/></aside>}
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

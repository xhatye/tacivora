import {ProductIcon} from './ProductIcon';
import './workbench-panels.css';
import MatrixWorkspace from './MatrixWorkspace';
import TrialAiActivation from './TrialAiActivation';
import './workspace-parity.css';
import {canUseDossierAi} from './feature-access';
import SettingsSections from './SettingsSections';
import {DossierAccess,MemberAccessDialog} from './MemberAccess';
import AiUsage from './AiUsage';
import GuidedTour from './GuidedTour';
import CampaignWorkspace from './CampaignWorkspace';
import VatDesk, {initialVatView, type VatViewState} from './VatDesk';
import {hasPersonalVat} from './workbench-model';
import {INTERVIEW_TEMPLATES,type TemplateId} from './workflow-model';
import DossierAssistant from './DossierAssistant';
import {WorkspaceGlyphs,moveWorkspaceGlow} from './WorkspaceGlyphs';
import {WorkspaceIcon,WorkspaceIconProvider} from './WorkspaceIcons';
import type {HomeQuestion} from './home-search';
import {canDictate} from './VoiceInput';
import DictationField from './DictationField';
import QuickNote from './QuickNote';
import './experience-workspace.css';
import ImportDocuments from './ImportDocuments';
import ClientDossier from './ClientDossier';
import {SourceDocument} from './SourcePassages';
import CardRichContent from './CardRichContent';
import {plainCardDocument,richCardText,type RichCardNode} from '../shared/card-content.mjs';
import AdaptiveQuestions from './AdaptiveQuestions';
import {interviewText} from './handover-logic';
import './handover.css';
import Dashboard from './WorkbenchHome';
import Clients from './DossierViews';
import Knowledge from './KnowledgeWorkspace';
import WorkspaceCreateMenu from './WorkspaceCreateMenu';
import WorkspaceSearch from './WorkspaceSearch';
import './workspace-polish.css';
import './workspace-library.css';
import './workspace-system.css';
import './review-corrections.css';
import "./search-polish.css";
import "./workbench.css";
import "./workspace-appearance.css";
import "./workspace-controls.css";
import './workspace-redesign.css';
import './workspace-density.css';
import './card-review-dialog.css';
import './workspace-navigation.css';
import './workspace-minimal.css';
import './home-chat-overview.css';
import './interview-workspace.css';
import './workspace-status.css';
import './product-workspace.css';
import './agent-workspace.css';
import './dust-home.css';
import './operations-system.css';
import './operations-workspace.css';
import {WorkspaceAppearance,useWorkspaceAppearance} from "./WorkspaceAppearance";
import {lazy,Suspense,useState,useEffect,useLayoutEffect,useCallback,useMemo,useRef,type FormEvent} from 'react';
import {House,Repeat2,FolderClosed,BookText,LibraryBig,Grid3X3,ShieldCheck,Sparkles,Sparkle,Settings2,Search,Plus,ChevronRight,ChevronDown,CalendarCheck2,Clock3,FileText,Check,CheckCheck,MoreHorizontal,Menu,X,Send,Paperclip,LogOut,CheckCircle2,Link2,LockKeyhole,Users,Activity,SlidersHorizontal,ArrowDownToLine,LoaderCircle,Info,Trash2,ListChecks,AlertCircle,RefreshCw,Target,Map} from 'lucide-react';
import {api,loadState,hostedDemo} from './api';
import Landing from './Landing';
import CloudSettings from './CloudSettings';
import {CabinetIdentity,PersonalSettings,getStartView} from './WorkspaceSettings';
import {Brand,Avatar,Badge,Button,Empty,Modal,Heading,Progress,Loading,SectionTitle,dateFr,moveBetweenTabs} from './ui';
import {BLOCKS,ROLE_LABELS,type State,type View,type Client,type Campaign,type Card,type Source,type Interview,type User} from './types';

type Nav=(view:View,client?:string,tab?:string,planId?:string)=>void;
const NAV_ITEMS=[{key:'assistant',label:'Accueil',icon:House},{key:'dashboard',label:'Pilotage',icon:Activity},{key:'clients',label:'Dossiers',icon:FolderClosed},{key:'campaigns',label:'Passations',icon:Repeat2},{key:'knowledge',label:'Consignes',icon:LibraryBig},{key:'vat',label:'Reprise TVA',icon:CalendarCheck2},{key:'matrix',label:'Matrice',icon:Grid3X3},{key:'imports',label:'Importer',icon:ArrowDownToLine},{key:'review',label:'À valider',icon:ListChecks}] as const;
const CardRichEditor=lazy(()=>import('./CardRichEditor'));
const canWrite=(u:User)=>u.role!=='reader';
const canValidate=(u:User)=>u.role==='admin'||u.role==='manager';
const percent=(cards:Card[])=>cards.length?Math.round(cards.filter(c=>c.status==='published'&&!c.invalidated).length/cards.length*100):0;

export default function App({initialState,exerciseState,onExit}:{initialState?:State;exerciseState?:State;onExit?:()=>void}={}){
  const[state,setState]=useState<State|null>(initialState||null),[boot,setBoot]=useState(!initialState),[view,setView]=useState<View>(()=>!initialState?.demo&&(new URLSearchParams(window.location.search).has('billing')||new URLSearchParams(window.location.search).has('agreement'))?'settings':new URLSearchParams(window.location.search).get('vue')==='tva'||exerciseState||(initialState&&initialState.user.role==='reader'&&hasPersonalVat(initialState)&&getStartView()==='dashboard')?'vat':getStartView()),[clientId,setClientId]=useState<string|null>(null),[clientTab,setClientTab]=useState('summary'),[mobileNav,setMobileNav]=useState(false),[toast,setToast]=useState<{text:string;error?:boolean}|null>(null),[modal,setModal]=useState<'campaign'|'client'|'search'|'profiles'|null>(null),[selectedCard,setSelectedCard]=useState<Card|null>(null),[selectedSource,setSelectedSource]=useState<(Source & {passageId?:string})|null>(null),[interviewClient,setInterviewClient]=useState<Client|null>(null),[interviewCategory,setInterviewCategory]=useState('context'),[busy,setBusy]=useState(false);
  const [vatView,setVatView]=useState<VatViewState>(()=>{
    const id=new URLSearchParams(window.location.search).get('reprise');
    const plan=initialState?.handoverPlans?.find(item=>item.id===id&&item.vat);
    return plan?{...initialVatView,campaign:plan.campaignId,selected:plan.client||'',owner:'all'}:initialVatView;
  });
  const [sideChat,setSideChat]=useState(false);
  const [chatCommand,setChatCommand]=useState<{id:number;kind:'new'|'history'|'thread';scope?:string;threadId?:string}>();
  const [chatHistory,setChatHistory]=useState<{id:string;scope:string;title:string}[]>([]);
  const chatSerial=useRef(0);
  function openConversation(kind:'new'|'history'|'thread',scope?:string,threadId?:string){if(view!=='assistant')navigate('assistant');else setMobileNav(false);setChatCommand({id:++chatSerial.current,kind,scope,threadId})}

  const [fromVat,setFromVat]=useState(false);
  const [openVatImport,setOpenVatImport]=useState(false);
  const [homeQuestion,setHomeQuestion]=useState<HomeQuestion|null>(null);
  const [noteDraft,setNoteDraft]=useState<{text:string;clientId:string}|null>(null);
  const [exercise,setExercise]=useState(Boolean(exerciseState));
  const appearance=useWorkspaceAppearance();
  const [sidebarHidden,setSidebarHidden]=useState(()=>{
    try{return localStorage.getItem('tacivora:hide-sidebar')==='1'}catch{return false}
  });
  function toggleSidebar(){
    const next=!sidebarHidden;
    setSidebarHidden(next);
    try{localStorage.setItem('tacivora:hide-sidebar',next?'1':'0')}catch{}
  }
  const menuButton=useRef<HTMLButtonElement>(null);
  const closeNavButton=useRef<HTMLButtonElement>(null);
  const navPanel=useRef<HTMLElement>(null);
  const main=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    if(boot||!main.current||matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('.gt-layer[open]'))return;
    const motion=main.current.animate([{opacity:.7,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:220,easing:'cubic-bezier(.2,.75,.25,1)'});
    return ()=>motion.cancel();
  },[view,clientId,clientTab,boot]);
  const[tourRequest,setTourRequest]=useState(0);
  const[dictationEntry,setDictationEntry]=useState(()=>Boolean(initialState?.demo&&new URLSearchParams(window.location.search).get('dictee')==='1'));
  const[noteOpen,setNoteOpen]=useState(dictationEntry),[syncing,setSyncing]=useState(false);
  const notify=useCallback((text:string,error=false)=>setToast({text,error}),[]);
  const refresh=useCallback(async()=>{const next=await loadState();setState(next);return next},[]);
  const connectionReturn=useRef(false);
  useEffect(()=>{
    if(!state||state.demo||connectionReturn.current)return;
    const url=new URL(window.location.href);
    const returned=url.searchParams.has('state')&&(url.searchParams.has('code')||url.searchParams.has('error'));
    if(!url.searchParams.has('connection_callback')&&!returned)return;
    connectionReturn.current=true;
    const code=url.searchParams.get('code'),nonce=url.searchParams.get('state'),denied=url.searchParams.has('error');
    for(const key of ['connection_callback','code','state','error','error_description','error_uri','session_state'])url.searchParams.delete(key);
    window.history.replaceState(null,'',url.pathname+url.search+url.hash);
    if(denied||!code||!nonce){notify('Connexion annulée ou refusée par le fournisseur.',true);return}
    notify('Finalisation de la connexion…');
    api<{clientId:string}>('/connections/complete','POST',{code,state:nonce}).then(result=>{
      setView('clients');setClientId(result.clientId);setClientTab('sources');
      notify('Compte autorisé. Choisissez maintenant le dossier ou la société à lire.');
    }).catch(error=>notify(error.message,true));
  },[state,notify]);
  useEffect(()=>{
    if(!mobileNav)return;
    closeNavButton.current?.focus();
    function keepNavigationFocus(event:KeyboardEvent){
      if(document.querySelector('dialog[open]'))return;
      if(event.key==='Escape'){
        event.preventDefault();
        setMobileNav(false);
        return;
      }
      if(event.key!=='Tab')return;
      const controls=Array.from(navPanel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')??[])
        .filter(control=>control.getClientRects().length&&control.tabIndex>=0);
      const first=controls[0],last=controls.at(-1);
      if(!navPanel.current?.contains(document.activeElement)||document.activeElement===(event.shiftKey?first:last)){
        event.preventDefault();
        (event.shiftKey?last:first)?.focus();
      }
    }
    const desktop=window.matchMedia('(min-width: 901px)');
    function closeOnDesktop(){if(desktop.matches)setMobileNav(false)}
    window.addEventListener('keydown',keepNavigationFocus);
    desktop.addEventListener('change',closeOnDesktop);
    return ()=>{
      window.removeEventListener('keydown',keepNavigationFocus);
      desktop.removeEventListener('change',closeOnDesktop);
      if(!desktop.matches&&!document.querySelector('dialog[open]'))menuButton.current?.focus({preventScroll:true});
    };
  },[mobileNav]);
  useEffect(()=>{if(initialState)return;let active=true;api('/session').then(async r=>{if(r.user){const next=await loadState();if(active)setState(next)}}).catch(e=>{if(active)notify(e.message,true)}).finally(()=>{if(active)setBoot(false)});return()=>{active=false}},[notify]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(null),5000);return()=>clearTimeout(t)},[toast]);
  useEffect(()=>{const h=(e:KeyboardEvent)=>{if(e.defaultPrevented||document.querySelector('.gt-layer'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(state&&!document.querySelector('dialog.workspace-dialog[open]'))setModal('search')}};window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)},[state]);
  useEffect(()=>{if(!initialState||initialState.demo)return;const update=()=>{if(document.visibilityState==='visible')loadState().then(setState).catch(e=>{if([401,403].includes(e.status))onExit?.();else notify('Le partage n’a pas pu être actualisé. Réessayez.',true)})};const timer=setInterval(update,30000);window.addEventListener('focus',update);return()=>{clearInterval(timer);window.removeEventListener('focus',update)}},[initialState,onExit,notify]);
  const navigate:Nav=useCallback((v,c,tab,planId)=>{
    const destination=v==='campaigns'&&tab==='vat'?'vat':v;
    if(destination==='assistant')setChatCommand(undefined);
    if(planId){
      const plan=state?.handoverPlans?.find(item=>item.id===planId);
      if(plan)setVatView(previous=>({...previous,campaign:plan.campaignId,selected:plan.client||'',filter:'all',query:'',owner:'all'}));
    }
    setFromVat(destination==='clients'&&!!c&&view==='vat');
    setOpenVatImport(destination==='vat'&&tab==='import-tableur');
    setHomeQuestion(null);
    if(destination!=='vat')setExercise(false);
    setView(destination);setClientId(c||null);setClientTab(tab||'summary');setMobileNav(false);window.scrollTo(0,0);
  },[state?.handoverPlans,view]);
  async function persona(id='user-lea'){setBusy(true);try{await api('/demo','POST',{persona:id});const next=await refresh();setModal(null);setMobileNav(false);setClientId(null);setHomeQuestion(null);setNoteDraft(null);setOpenVatImport(false);setVatView(initialVatView);setExercise(false);setView(next.user.role==='reader'&&hasPersonalVat(next)&&getStartView()==='dashboard'?'vat':getStartView());window.scrollTo(0,0)}catch(e){notify((e as Error).message,true)}finally{setBusy(false)}}
  const mutate=useCallback(async(path:string,method:string,body?:unknown,message?:string)=>{try{const result=await api(path,method,body);await refresh();if(message)notify(message);return result}catch(e){notify((e as Error).message,true);throw e}},[refresh,notify]);
  async function source(id:string,passageId?:string){try{setSelectedSource({...await api<Source>('/sources/'+id),passageId})}catch(e){notify((e as Error).message,true)}}
  if(boot)return <div className="boot"><Brand/><Loading/></div>;
  if(!state)return <Landing onStart={()=>persona()} busy={busy} error={toast?.error?toast.text:null}/>;
  const pending=state.cards.filter(c=>c.status==='review'||c.status==='draft'||c.invalidated).length;
  const selectedClient=view==='clients'?state.clients.find(c=>c.id===clientId):undefined;
  function openCapturedCard(card:Card){navigate('clients',card.client||undefined,'cards');setSelectedCard(card)}
  function openNote(){if(!state?.clients.length){if(state&&canValidate(state.user))setModal('client');else{navigate('clients');notify('Demandez à votre responsable de créer un dossier.')}return}setNoteOpen(true)}
  function closeNote(){setNoteOpen(false);setDictationEntry(false);setNoteDraft(null)}
  const noteClient=dictationEntry?(state.clients.find(c=>c.id==='client-atelier')||state.clients[0]):selectedClient;
  return <WorkspaceIconProvider key={JSON.stringify([state.tenant.id??state.tenant.name,state.user.id])} data={state}><div className="app-shell sw-workspace tc-workbench agent-workspace dust-workspace" data-theme={appearance.theme} data-view={view} data-sidebar-hidden={sidebarHidden||undefined}><a className="skip-link" href="#main-content" tabIndex={mobileNav?-1:undefined}>Aller au contenu</a>
    {mobileNav&&<button className="sidebar-scrim" tabIndex={-1} aria-label="Fermer la navigation" onClick={()=>setMobileNav(false)}/>}
    <aside ref={navPanel} id="workspace-sidebar" onPointerMove={moveWorkspaceGlow} onPointerLeave={moveWorkspaceGlow} className={'sidebar'+(mobileNav?' open':'')}>
      <button ref={closeNavButton} className="icon-button sidebar-close" onClick={()=>setMobileNav(false)} aria-label="Fermer le menu"><X size={16}/></button>
      <div className="agent-sidebar-heading"><a href="#assistant" className="brand-link" onClick={e=>{e.preventDefault();navigate('assistant')}} aria-label="Tacivora, accueil"><Brand/></a><button type="button" className="agent-sidebar-fold" aria-label="Masquer la navigation" onClick={toggleSidebar}><Menu size={17}/></button></div><div className="agent-sidebar-shortcuts"><button type="button" onClick={()=>openConversation('new')}><Plus size={17}/><span>Nouvelle conversation</span></button><button type="button" onClick={()=>setModal('search')}><Search size={17}/><span>Rechercher</span><kbd>{/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd></button></div>
      <div className="workspace-switch"><span className="workspace-icon"><WorkspaceIcon initials={state.tenant.name[0]?.toUpperCase()}/></span><div><strong>{state.tenant.name}</strong><span>{state.demo?'Espace de démonstration':'Espace du cabinet'}</span></div><LockKeyhole size={16}/></div>
      <nav aria-label="Navigation principale">
        {[{label:'Cabinet',items:NAV_ITEMS.filter(i=>['clients','campaigns','knowledge','dashboard'].includes(i.key))}].map(group=>
          <div className="desk-nav-group" key={group.label}>
            <span className="nav-caption">{group.label}</span>
            {group.items.filter(item=>(item.key!=='review'||canValidate(state.user))&&(item.key!=='imports'||canWrite(state.user))).map(item=>
              <button type="button" key={item.key} onClick={()=>navigate(item.key)} aria-current={view===item.key?'page':undefined}
                className={'nav-item'+(view===item.key?' active':'')}>
                <ProductIcon icon={item.icon} tone={item.key==='matrix'?'violet':item.key==='review'?'amber':item.key==='clients'?'blue':'neutral'}/><span>{item.label}</span>
                {item.key==='review'&&pending>0&&<span className="nav-count">{pending}</span>}
              </button>)}
          </div>)}
        <details className="agent-nav-tools"><summary>Outils</summary><div>{NAV_ITEMS.filter(i=>['vat','matrix','imports','review'].includes(i.key)).filter(item=>(item.key!=='review'||canValidate(state.user))&&(item.key!=='imports'||canWrite(state.user))).map(item=><button type="button" key={item.key} onClick={()=>navigate(item.key)} aria-current={view===item.key?'page':undefined} className={'nav-item'+(view===item.key?' active':'')}><item.icon size={18}/><span>{item.label}</span>{item.key==='review'&&pending>0&&<span className="nav-count">{pending}</span>}</button>)}</div></details>
      </nav>
      <div className="agent-sidebar-history"><button type="button" onClick={()=>openConversation('history')}>Conversations</button>{chatHistory.map(item=><button type="button" key={item.id} title={item.title} onClick={()=>openConversation('thread',item.scope,item.id)}>{item.title}</button>)}</div>
      <div className="workspace-glyph-region"><WorkspaceGlyphs className="workspace-glyph-fill"/></div>
      <div className="sidebar-lower"><div className="tw-scope"><span>VOTRE PÉRIMÈTRE</span><strong>{state.clients.length} dossiers accessibles</strong><small>{state.demo?'Données de démonstration':'Accès contrôlés par le serveur'}</small></div>{view==='assistant'&&<WorkspaceAppearance theme={appearance.theme} onToggle={appearance.toggle}/>}<button className="nav-item" onClick={()=>setTourRequest(n=>n+1)}><Map size={18} strokeWidth={1.65} aria-hidden="true"/><span>Visite guidée</span></button><a className="workspace-help" href="/aide"><BookText size={18} strokeWidth={1.65} aria-hidden="true"/><span>Guide de passation</span></a>
      <button className={'nav-item'+(view==='settings'?' active':'')} onClick={()=>navigate('settings')} aria-current={view==='settings'?'page':undefined}><Settings2 size={18} strokeWidth={1.65} aria-hidden="true"/><span>Paramètres du cabinet</span></button>
      <button className="profile" onClick={()=>setModal('profiles')}><Avatar user={state.user}/><span><strong>{state.user.name}</strong><small>{ROLE_LABELS[state.user.role]}</small></span><ChevronDown size={16}/></button></div>
    </aside>
    <div className="workspace-main" data-side-chat={sideChat&&view!=='assistant'||undefined} inert={mobileNav} onPointerMove={moveWorkspaceGlow} onPointerLeave={moveWorkspaceGlow}>
      {view!=='assistant'&&<div className="topbar"><div className="breadcrumbs"><button ref={menuButton} className="icon-button menu-toggle" aria-label="Ouvrir la navigation" aria-controls="workspace-sidebar" aria-expanded={mobileNav} onClick={()=>setMobileNav(true)}><Menu size={20}/></button><button type="button" className="icon-button desktop-sidebar-toggle" aria-controls="workspace-sidebar" aria-expanded={!sidebarHidden} aria-label={sidebarHidden?'Afficher la navigation':'Masquer la navigation'} title={sidebarHidden?'Afficher la navigation':'Masquer la navigation'} onClick={toggleSidebar}><Menu size={16}/><span>Menu</span></button><span>{state.tenant.name}</span><ChevronRight className="desk-breadcrumb-chevron" size={14}/><strong>{selectedClient?.name||NAV_ITEMS.find(i=>i.key===view)?.label||(view==='profile'?'Mon compte':'Paramètres du cabinet')}</strong></div><div className="topbar-actions">{<button className="icon-button" aria-label="Ouvrir le chat latéral" aria-pressed={sideChat} onClick={()=>setSideChat(!sideChat)}><Sparkle size={17}/></button>}<WorkspaceAppearance theme={appearance.theme} onToggle={appearance.toggle}/><button className="icon-button tw-refresh" disabled={syncing} aria-label="Actualiser les données" title="Actualiser les données" onClick={async()=>{setSyncing(true);try{await refresh();notify('Données actualisées.')}catch(e){notify((e as Error).message,true)}finally{setSyncing(false)}}}><RefreshCw size={16} className={syncing?'spin':''}/></button>{canWrite(state.user)&&<WorkspaceCreateMenu canManage={canValidate(state.user)} onNote={openNote} onDossier={()=>setModal('client')} onCampaign={()=>setModal('campaign')} onImport={()=>navigate('imports')}/>} <button className="search-trigger" aria-label="Rechercher dans votre cabinet" aria-keyshortcuts="Control+K Meta+K" onClick={()=>setModal('search')}><Search size={16}/><span>Rechercher dans votre cabinet</span><kbd aria-hidden="true">Ctrl / <span>⌘</span><strong>K</strong></kbd></button><span className="demo-chip"><i/>{state.demo?'Démo':state.realDataAllowed?'Mode documentaire':'Essai fictif'}</span></div></div>}
      <WorkspaceGlyphs className="workspace-glyph-gutter start"/>
      <WorkspaceGlyphs className="workspace-glyph-gutter end"/>
      {view==='assistant'&&<div className="agent-corner-tools"><button ref={menuButton} type="button" className="icon-button" aria-label={sidebarHidden?'Afficher la navigation':'Ouvrir la navigation'} aria-controls="workspace-sidebar" aria-expanded={mobileNav} onClick={()=>matchMedia('(max-width:900px)').matches?setMobileNav(true):toggleSidebar()}><Menu size={19}/></button></div>}
      <main id="main-content" ref={main}>
        {selectedClient?<ClientDossier onConfigureAi={()=>navigate('settings',undefined,'ai')} key={selectedClient.id+':'+clientTab} initialTab={clientTab} data={state} client={selectedClient} backLabel={fromVat?'Retour à la reprise TVA':'Dossiers clients'} onBack={()=>fromVat?navigate('vat'):setClientId(null)} onAsk={()=>navigate('assistant',selectedClient.id)} onBrief={question=>{navigate('assistant',question.clientId);setHomeQuestion(question)}} mutate={mutate} notify={notify} onCard={setSelectedCard} onSource={source} onInterview={category=>{setInterviewCategory(category||'context');setInterviewClient(selectedClient)}}/>:<>
          {view==='dashboard'&&<Dashboard key={state.user.id+':'+clientTab} initialTab={clientTab} data={state}
            onAsk={question=>{navigate('assistant',question.clientId);setHomeQuestion(question)}} onSource={source}
            onNewClient={()=>canValidate(state.user)?setModal('client'):navigate('clients')} navigate={navigate} onCreate={()=>setModal('campaign')} onCard={setSelectedCard} onInterview={client=>{setInterviewCategory('context');setInterviewClient(client)}} mutate={mutate}/>}
          {view==='campaigns'&&<CampaignWorkspace key={clientTab} initialCampaign={clientTab} data={state} onCard={setSelectedCard} onOpen={(id,tab)=>navigate('clients',id,tab)} onCreate={()=>setModal('campaign')} mutate={mutate}/>}
          {view==='vat'&&<VatDesk key={state.user.id+(exercise?'-exercise':'')} data={exercise&&exerciseState?exerciseState:state} view={vatView}
            update={patch=>setVatView(previous=>({...previous,...patch}))} exercise={exercise}
            initialImportOpen={openVatImport}
            onOverview={()=>navigate('campaigns')} onCard={setSelectedCard} onSource={source}
            onOpen={(id,tab)=>navigate('clients',id,tab)} openProofOnLoad={new URLSearchParams(window.location.search).get('preuve')==='1'&&Boolean(vatView.selected)} onInterview={id=>{
              const client=state.clients.find(item=>item.id===id);
              if(client){setInterviewCategory('cycle');setInterviewClient(client)}
            }} onRefresh={refresh} mutate={mutate}/>} 
          {view==='imports'&&canWrite(state.user)&&<ImportDocuments data={state} clientId={clientId??undefined} mutate={mutate}
            onImportPortfolio={()=>navigate('vat',undefined,'import-tableur')}/>}
          {view==='matrix'&&<MatrixWorkspace data={state} onSource={source} onCard={setSelectedCard} onImport={()=>navigate('imports')}/>}
          {view==='clients'&&<Clients data={state} navigate={navigate} onCreate={()=>setModal('client')}/>}
          {(view==='knowledge'||view==='review')&&<Knowledge key={view} data={state} review={view==='review'} onCard={setSelectedCard} onSource={source} navigate={navigate}/>}
          {view==='assistant'&&<DossierAssistant key={state.user.id+':'+(clientId||'assistant')} initialClientId={clientId||undefined} homeQuestion={homeQuestion} command={chatCommand} onHistoryChange={setChatHistory} onRefresh={refresh} data={state} onCard={setSelectedCard} onSource={source} navigate={navigate} mutate={mutate} notify={notify}
            onDraft={canWrite(state.user)?(text,id)=>{setNoteDraft({text,clientId:id??''});openNote()}:undefined}/>}
          {view==='profile'&&<PersonalSettings key={state.user.id} data={state} mutate={mutate} mode={appearance.mode} chooseMode={appearance.chooseMode} onCabinet={()=>navigate('settings')} sidebarHidden={sidebarHidden} onSidebar={toggleSidebar} onTour={()=>setTourRequest(value=>value+1)}/>}
          {view==='settings'&&(state.demo?<SettingsView key={clientTab} initialTab={clientTab} data={state} mutate={mutate} notify={notify}/>:<CloudSettings key={clientTab} initialTab={clientTab} data={state} mutate={mutate} notify={notify}/>)}
        </>}
        <footer className="workspace-footer"><span><LockKeyhole size={12}/>{state.demo?`Données fictives · ${hostedDemo?'sauvegardées sur cet appareil':'serveur local de démonstration'}`:'Données partagées · accès contrôlés par le serveur'}</span><span>Tacivora <span className="footer-dot">✦</span> Suivi des passations</span></footer>
      </main>
      {view!=='assistant'&&<div className="workspace-glyph-region"><WorkspaceGlyphs className="workspace-glyph-fill"/></div>}
    </div>
    {sideChat&&view!=='assistant'&&<aside className="workspace-side-chat" aria-label="Chat latéral"><header><strong>Chat</strong><button aria-label="Fermer le chat latéral" onClick={()=>setSideChat(false)}><X size={18}/></button></header><DossierAssistant key={'side:'+state.user.id+':'+(clientId||'cabinet')} data={state} initialClientId={clientId||undefined} onRefresh={refresh} onCard={setSelectedCard} onSource={source} navigate={navigate} mutate={mutate} notify={notify}/></aside>}
    <GuidedTour key={state.user.id+state.user.role+(state.tenant.id||state.tenant.name)} data={state} request={tourRequest} navigate={navigate} mode={appearance.mode} chooseMode={appearance.chooseMode}/>
    {toast&&<div role={toast.error?'alert':'status'} className={'toast'+(toast.error?' error':'')} aria-live="polite">{toast.error?<AlertCircle size={20}/>:<CheckCircle2 size={20}/>}<span>{toast.text}</span><button onClick={()=>setToast(null)} aria-label="Fermer"><X size={16}/></button></div>}
    {modal==='campaign'&&<CampaignModal data={state} onClose={()=>setModal(null)} mutate={mutate}/>}
    {modal==='client'&&<ClientModal onClose={()=>setModal(null)} mutate={mutate} realDataAllowed={state.realDataAllowed}/>}
    {modal==='search'&&<WorkspaceSearch data={state} onClose={()=>setModal(null)} onClient={client=>{setModal(null);navigate('clients',client.id)}} onCard={card=>{setModal(null);setSelectedCard(card)}}/>}
    {noteOpen&&canWrite(state.user)&&<QuickNote data={state} clientId={noteDraft?.clientId||noteClient?.id} initialText={noteDraft?.text} openDictation={dictationEntry} mutate={mutate} onClose={closeNote} onSaved={openCapturedCard} onSourceSaved={id=>navigate('clients',id,'sources')}/>}
    {noteOpen&&dictationEntry&&!canWrite(state.user)&&<Modal title="Essayer la dictée" subtitle="Votre profil actuel est en lecture seule. Passez au profil de démonstration de Léa Martin pour ajouter une consigne." onClose={closeNote}>
      <div className="modal-actions"><Button variant="secondary" onClick={closeNote}>Annuler</Button><Button disabled={busy} onClick={()=>void persona()}>Continuer avec Léa Martin</Button></div>
    </Modal>}
    {modal==='profiles'&&state.demo&&<Modal title="Votre compte de démonstration" subtitle="Les profils et leurs données sont fictifs." onClose={()=>setModal(null)}><Button variant="secondary full" onClick={()=>{setModal(null);navigate('profile')}}>Modifier mon profil et mes préférences</Button><h3 className="ws-persona-label">Explorer les rôles</h3><div className="persona-list">{state.members.filter(member=>['user-lea','user-camille','user-thomas','user-nora'].includes(member.id)).map(u=><button key={u.id} onClick={()=>persona(u.id)} disabled={busy}><Avatar user={u}/><span><strong>{u.name}</strong><small>{ROLE_LABELS[u.role]}</small></span>{state.user.id===u.id?<Check size={20}/>:null}</button>)}</div><Button variant="ghost full" onClick={async()=>{await api('/logout','POST');window.location.assign('/')}}><LogOut size={16}/>Quitter l’espace démo</Button></Modal>}
    {modal==='profiles'&&!state.demo&&<Modal title="Votre compte personnel" subtitle={state.tenant.name} onClose={()=>setModal(null)}><div className="ac-profile-summary"><Avatar user={state.user}/><div><strong>{state.user.name}</strong><p>{state.user.email}</p></div></div><Button variant="secondary full" onClick={()=>{setModal(null);navigate('profile')}}>Modifier mon profil et mes préférences</Button><Button variant="ghost full" onClick={onExit}><LogOut size={16}/>Se déconnecter</Button></Modal>}
    {selectedCard&&!selectedSource&&<CardModal card={state.cards.find(c=>c.id===selectedCard.id)||selectedCard} data={state} onClose={()=>setSelectedCard(null)} mutate={mutate} onSource={source}/>}
    {selectedSource&&<SourceDocument key={selectedSource.id+':'+selectedSource.version} source={selectedSource} voiceEnabled={canDictate(state,state.clients.find(c=>c.id===selectedSource.client))} initialPassageId={selectedSource.passageId} user={state.user} mutate={mutate} onClose={()=>setSelectedSource(null)}/>}
    {interviewClient&&<InterviewModal initialCategory={interviewCategory} data={state} client={interviewClient} mutate={mutate} onClose={()=>setInterviewClient(null)} notify={notify}/>}
  </div></WorkspaceIconProvider>
}





type Mutation=(path:string,method:string,body?:unknown,message?:string)=>Promise<any>;

function CardModal({card:c,data,onClose,mutate,onSource}:{card:Card;data:State;onClose:()=>void;mutate:Mutation;onSource:(id:string)=>void}){
  const[editing,setEditing]=useState(false),[title,setTitle]=useState(c.title),[content,setContent]=useState(c.content),[confirmed,setConfirmed]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState('');
  const [richContent,setRichContent]=useState<RichCardNode>(()=>c.richContent??plainCardDocument(c.content));
  const [editorKey,setEditorKey]=useState(0);
  function changeContent(document:RichCardNode,value:string){setRichContent(document);setContent(value)}
  function editCard(){
    setTitle(c.title);
    changeContent(c.richContent??plainCardDocument(c.content),c.content);
    setError('');
    setEditing(true);
  }
  function appendVoice(value:string){
    const appended=value.slice(content.length).trim();
    if(!appended)return;
    const document=content
      ?{type:'doc',content:[...(richContent.content??[]),...(plainCardDocument('\n'+appended).content??[])]}
      :plainCardDocument(appended);
    changeContent(document,richCardText(document).trim());
    setEditorKey(key=>key+1);
  }
  const client=data.clients.find(f=>f.id===c.client);const allowedPublish=canValidate(data.user)&&c.authorId!==data.user.id;
  async function save(){setSaving(true);try{await mutate('/cards/'+c.id,'PATCH',{version:c.version,title,content,richContent},'Brouillon enregistré. Une autre personne devra le valider.');setEditing(false)}catch(e){setError((e as Error).message)}finally{setSaving(false)}}
  async function publish(){setSaving(true);try{await mutate('/cards/'+c.id+'/publish','POST',{version:c.version,confirmed,sourceVersions:Object.fromEntries(c.sourceIds.map(id=>[id,data.sources.find(s=>s.id===id)?.version]))},'Cette version est validée et accessible au repreneur.');onClose()}catch(e){setError((e as Error).message)}finally{setSaving(false)}}
  async function archive(){
    setSaving(true);
    try{await mutate('/cards/'+c.id+'/archive','POST',{version:c.version},'Fiche archivée.');onClose()}
    catch(e){setError((e as Error).message)}finally{setSaving(false)}
  }
  const footer=<div className="card-review-actions">
    {!editing&&canValidate(data.user)&&c.status!=='archived'&&<Button variant="ghost" disabled={saving} onClick={archive}>Archiver cette fiche</Button>}
    <div>
      {editing?<><Button variant="secondary" onClick={()=>setEditing(false)}>Annuler</Button>
        <Button onClick={save} disabled={saving||!title.trim()||!content.trim()||content.length>10000}>{saving?<LoaderCircle className="spin" size={16}/>:<Check size={16}/>}Enregistrer le brouillon</Button></>:<>
        {canWrite(data.user)&&(data.user.role!=='contributor'||c.authorId===data.user.id)&&<Button variant="secondary" onClick={editCard}>Modifier la fiche</Button>}
        {c.status!=='published'&&allowedPublish&&<Button onClick={publish} disabled={!confirmed||saving}><ShieldCheck size={16}/>Valider cette version</Button>}
        {c.status==='published'&&!c.invalidated&&<span className="validation-date"><CheckCircle2 size={16}/>Revue prévue : {dateFr(c.reviewDue)}</span>}
      </>}
    </div>
  </div>;
  return <Modal title={editing?'Modifier la fiche':c.title} subtitle={(client?.name??'Cabinet')+' · version '+c.version} onClose={onClose} wide
    className="card-review-dialog" footer={footer}>
    <div className="card-review-layout">
      <div className="card-review-reading">
        <div className="card-detail-status"><Badge status={c.invalidated?'invalidated':c.status}/><span>{BLOCKS.find(b=>b.key===c.category)?.name||'Connaissance'}</span></div>
        {editing?<div className="form-stack">
          <label>Titre<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={180}/></label>
          <DictationField key={c.id} clientId={client?.id??''} value={content} maxLength={10000} voiceEnabled={Boolean(client&&canDictate(data,client))} onValueChange={appendVoice}><Suspense fallback={<Loading text="Chargement de l’éditeur…"/>}><CardRichEditor key={editorKey} initial={richContent} onChange={changeContent}/></Suspense></DictationField>
          {content.length>10000&&<p className="form-error" role="alert">Le contenu est limité à 10 000 caractères.</p>}
        </div>:<CardRichContent card={c}/>}
        {c.engine==='ai'&&<div className="inline-notice"><Sparkles size={19}/><p>Proposition rédigée avec l’IA. Vérifiez l’interprétation et les citations avant validation.</p></div>}
        {c.evidence?.map((e,i)=><blockquote key={i} className="ac-ai-proof">{e.quote}</blockquote>)}
        {c.invalidated&&<div className="hw-warning">Une source a changé. Consultez sa version actuelle avant de republier la fiche.</div>}
        <div className="card-provenance"><Avatar user={{name:c.author,initials:c.author.split(' ').map(x=>x[0]).join('')}} small/>
          <span>Documentée par <strong>{c.author}</strong>{c.validator&&<> · Validée par <strong>{c.validator}</strong></>}</span></div>
      </div>
      <section className="modal-sources" aria-label="Sources de la fiche">
        <h3><Link2 size={17}/> Sources <small>{c.sourceIds.length}</small></h3>
        {c.sourceIds.map(id=>{const source=data.sources.find(item=>item.id===id);return <button type="button" key={id} disabled={!source} onClick={()=>onSource(id)}>
          <FileText size={16} aria-hidden="true"/><span>{source?.name||'Source supprimée ou inaccessible'}</span><ChevronRight size={15} aria-hidden="true"/>
        </button>})}
        {!c.sourceIds.length&&<p className="muted">Aucune source associée.</p>}
      </section>
    </div>
    {error&&<p className="form-error" role="alert">{error}</p>}
    {!editing&&c.status!=='published'&&canValidate(data.user)&&<div className="validation-box">{allowedPublish?
      <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
        <span>J’ai vérifié le contenu, ses sources et son périmètre d’application.</span></label>:
      <p><Info size={16}/>Votre fiche doit être relue par une autre personne. {data.demo?'Changez de profil de démo pour tester la validation.':'Invitez un responsable autorisé à relire votre fiche.'}</p>
    }</div>}
  </Modal>
}

function InterviewModal({data,client,mutate,onClose,notify,initialCategory='context'}:{initialCategory?:string;data:State;client:Client;mutate:Mutation;onClose:()=>void;notify:(t:string,e?:boolean)=>void}){
  const existing=data.interviews.find(i=>i.client===client.id&&i.authorId===data.user.id);const [template,setTemplate]=useState<TemplateId>(existing?.templateId&&Object.hasOwn(INTERVIEW_TEMPLATES,existing.templateId)?existing.templateId as TemplateId:'general');const templateRef=useRef(template);templateRef.current=template;const[structuring,setStructuring]=useState(false);
  const[answers,setAnswers]=useState<Record<string,string>>(existing?.answers||{}),[step,setStep]=useState(Math.max(0,BLOCKS.findIndex(b=>b.key===initialCategory))),[followupAnswers,setFollowupAnswers]=useState<Record<string,string>>(existing?.followupAnswers||{}),[saving,setSaving]=useState(false),[saved,setSaved]=useState('Tout est enregistré'),[error,setError]=useState('');
  const version=useRef(existing?.version);const dirty=useRef(false);const queue=useRef<Promise<unknown>>(Promise.resolve());const latest=useRef(answers);latest.current=answers;const latestDetails=useRef(followupAnswers);latestDetails.current=followupAnswers;
  const save=useCallback(()=>{
    const snapshot={...latest.current};const detailSnapshot={...latestDetails.current};const templateSnapshot=templateRef.current;if(!dirty.current)return queue.current;
    dirty.current=false;setSaving(true);setSaved('Enregistrement…');
    const promise=queue.current.catch(()=>{}).then(async()=>{const r=await mutate('/clients/'+client.id+'/interview','PUT',{answers:snapshot,followupAnswers:detailSnapshot,templateId:templateSnapshot,version:version.current});version.current=r.version;setSaved('Enregistré à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));setError('');return r}).catch(e=>{dirty.current=true;setError((e as Error).message);setSaved('Enregistrement à réessayer');throw e}).finally(()=>setSaving(false));queue.current=promise;return promise;
  },[client.id,mutate]);
  useEffect(()=>{if(!dirty.current)return;const t=setTimeout(()=>{save().catch(()=>{})},1200);return()=>clearTimeout(t)},[answers,followupAnswers,template,save]);
  async function close(){try{await save();onClose()}catch{}}
  async function structure(){if(structuring)return;setStructuring(true);try{await save();const r=await mutate('/clients/'+client.id+'/generate','POST',{engine:canUseDossierAi(data,client)?'ai':'documentary'},'Brouillons prêts à relire.');notify(`${r.cards.length} fiches structurées. La validation humaine reste nécessaire.`);onClose()}catch(e){setError((e as Error).message)}finally{setStructuring(false)}}
  const complete=BLOCKS.filter(b=>interviewText({answers,followupAnswers},b.key).trim().length>=30).length;
  const category=BLOCKS[step].key;
  function updateAnswer(value:string){dirty.current=true;setSaved('Modifications en cours');setAnswers(old=>({...old,[category]:value}))}
  const actions=<div className="interview-footer"><span className="save-status" role="status">{saving?<LoaderCircle className="spin" size={13}/>:<CheckCheck size={13}/>} {saved}</span><div className="modal-actions"><Button variant="secondary" onClick={()=>updateAnswer('À confirmer avec le chef de mission.')}>À confirmer</Button>{step<5?<Button onClick={()=>{save().catch(()=>{});setStep(step+1)}}>Continuer</Button>:<Button disabled={saving||structuring} onClick={structure}>{structuring?<LoaderCircle className="spin" size={15}/>:<Sparkles size={15}/>} {structuring?'Préparation…':'Structurer les brouillons'}</Button>}</div></div>;
  return <Modal title="Compléter l’entretien de passation" subtitle={client.name} onClose={close} wide className="interview-dialog" footer={actions}>
    <div className="interview-toolbar"><label className="ww-template">Mission<select value={template} onChange={e=>{dirty.current=true;setSaved('Modifications en cours');setTemplate(e.target.value as TemplateId)}}>{Object.entries(INTERVIEW_TEMPLATES).map(([id,t])=><option key={id} value={id}>{t.label}</option>)}</select></label><Progress value={Math.round(complete/6*100)} label={complete+' bloc'+(complete===1?'':'s')+' documenté'+(complete===1?'':'s')+' sur 6'}/></div>
    <nav className="interview-steps" aria-label="Blocs de l’entretien">{BLOCKS.map((block,index)=><button type="button" key={block.key} onClick={()=>setStep(index)} aria-current={step===index?'step':undefined} className={step===index?'active':''}><span>{interviewText({answers,followupAnswers},block.key).trim().length>=30?<Check size={13}/>:String(index+1).padStart(2,'0')}</span>{block.name}</button>)}</nav>
    <div className="interview-layout">
      <section className="interview-question" aria-labelledby="interview-question-title"><span className="eyebrow">{BLOCKS[step].name}</span><h3 id="interview-question-title">{INTERVIEW_TEMPLATES[template].questions[step]}</h3><p>Indiquez les repères utiles, les exceptions et les contacts.</p>
        <DictationField key={'answer-'+category} clientId={client.id} value={answers[category]||''} maxLength={10000} rows={7} voiceEnabled={canDictate(data,client)} onValueChange={updateAnswer} aria-label={INTERVIEW_TEMPLATES[template].questions[step]} placeholder="Ce qu’il faut savoir pour reprendre ce dossier…"/>
        <div className="interview-tip"><LockKeyhole size={13}/><span>Consignes professionnelles uniquement · Aucun mot de passe.</span></div>
      </section>
      <AdaptiveQuestions key={'details-'+category} answers={answers} details={followupAnswers} category={category} clientId={client.id} voiceEnabled={canDictate(data,client)} onChange={(id,value)=>{dirty.current=true;setSaved('Modifications en cours');setFollowupAnswers(old=>({...old,[id]:value}))}} onAppend={(target,value)=>{dirty.current=true;setSaved('Modifications en cours');setAnswers(old=>({...old,[target]:[old[target],value].filter(Boolean).join('\n\n')}))}} onAI={canUseDossierAi(data,client)?async()=>{await save();const r=await api('/clients/'+client.id+'/followup-ai','POST',{engine:'ai'});return r.questions}:undefined}/>
    </div>
    {error&&<p role="alert" className="form-error">{error}</p>}
  </Modal>
}

function CampaignModal({data,onClose,mutate}:{data:State;onClose:()=>void;mutate:Mutation}){
  const[name,setName]=useState(''),[selected,setSelected]=useState<string[]>([]),[due,setDue]=useState(()=>new Date(Date.now()+14*86400000).toISOString().slice(0,10)),[contributor,setContributor]=useState(data.members.find(m=>m.role==='contributor')?.id||data.user.id),[reader,setReader]=useState(data.members.find(m=>m.role==='reader')?.id||data.members.find(m=>m.id!==data.user.id)?.id||''),[validator,setValidator]=useState(data.members.find(m=>canValidate(m)&&m.id!==data.user.id)?.id||data.user.id),[error,setError]=useState(''),[saving,setSaving]=useState(false);
  async function submit(e:FormEvent){e.preventDefault();setSaving(true);try{await mutate('/campaigns','POST',{name,clientIds:selected,due,contributorId:contributor,readerId:reader,validatorId:validator},'Votre nouvelle passation est prête à démarrer.');onClose()}catch(e){setError((e as Error).message)}finally{setSaving(false)}}
  return <Modal title="Préparer une nouvelle passation" subtitle="Choisissez les dossiers, les participants et la date cible." onClose={onClose}><form className="form-stack" onSubmit={submit}><label>Nom de la passation<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Ex. Reprise du portefeuille artisanat" maxLength={140}/></label><label>Date cible<input type="date" required value={due} onChange={e=>setDue(e.target.value)}/></label><fieldset><legend>Dossiers à transmettre</legend><div className="client-checkboxes">{data.clients.map(c=><label key={c.id}><input type="checkbox" checked={selected.includes(c.id)} onChange={()=>setSelected(s=>s.includes(c.id)?s.filter(id=>id!==c.id):[...s,c.id])}/><span>{c.name}</span></label>)}</div></fieldset><div className="form-grid"><label>Qui transmet ?<select value={contributor} onChange={e=>setContributor(e.target.value)}>{data.members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label><label>Qui reprend ?<select value={reader} onChange={e=>setReader(e.target.value)}>{data.members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label></div><label>Qui valide ?<select value={validator} onChange={e=>setValidator(e.target.value)}>{data.members.filter(m=>canValidate(m)).map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label><p className="muted"><Info size={14}/>Le validateur doit être distinct du contributeur. Tous doivent avoir accès aux dossiers.</p>{error&&<p role="alert" className="form-error">{error}</p>}<div className="modal-actions"><Button variant="secondary" onClick={onClose}>Annuler</Button><Button type="submit" disabled={saving||!selected.length}>{saving?<LoaderCircle className="spin" size={16}/>:<Plus size={16}/>}Créer la passation</Button></div></form></Modal>
}

function ClientModal({onClose,mutate,realDataAllowed}:{onClose:()=>void;mutate:Mutation;realDataAllowed:boolean}){
 const [name,setName]=useState(''),[sector,setSector]=useState(''),[legal,setLegal]=useState('SAS');
 const [dataScope,setDataScope]=useState<'fictional'|'real'>(realDataAllowed?'real':'fictional');
 const [error,setError]=useState(''),[saving,setSaving]=useState(false);
 async function create(event:React.FormEvent){
  event.preventDefault();
  setSaving(true);setError('');
  try{
   await mutate('/clients','POST',{name,sector,legal,dataScope},'Dossier créé dans votre périmètre.');
   onClose();
  }catch(error){setError((error as Error).message)}
  finally{setSaving(false)}
 }
 return <Modal title="Créer un dossier client" subtitle={realDataAllowed?'Choisissez le type de dossier avant de saisir son contenu.':'Renseignez un dossier fictif pour préparer votre passation.'} onClose={onClose}>
  <form className="form-stack" onSubmit={create}>
   {realDataAllowed&&<label>Type de dossier
    <select value={dataScope} onChange={event=>setDataScope(event.target.value==='real'?'real':'fictional')}>
     <option value="fictional">Dossier fictif</option>
     <option value="real">Dossier réel</option>
    </select>
    <small>{dataScope==='real'?'Ajoutez uniquement les informations utiles à la passation.':'Utilisez un exemple inventé pour essayer le logiciel.'}</small>
   </label>}
   <label>Nom du dossier<input required value={name} onChange={event=>setName(event.target.value)} placeholder={dataScope==='fictional'?'Ex. Atelier Démo':undefined} maxLength={120}/></label>
   <label>Secteur d’activité<input required value={sector} onChange={event=>setSector(event.target.value)} placeholder="Ex. Artisanat & création" maxLength={100}/></label>
   <label>Forme juridique<select value={legal} onChange={event=>setLegal(event.target.value)}>{['SAS','SARL','SASU','EURL','Association','À renseigner'].map(type=><option key={type}>{type}</option>)}</select></label>
   {error&&<p role="alert" className="form-error">{error}</p>}
   <div className="modal-actions"><Button variant="secondary" onClick={onClose}>Annuler</Button><Button type="submit" disabled={saving}><Plus size={16}/>Créer le dossier</Button></div>
  </form>
 </Modal>
}


function SettingsView({data,mutate,notify,initialTab}:{data:State;mutate:Mutation;notify:(t:string,e?:boolean)=>void;initialTab?:string}){
  const[tab,setTab]=useState(initialTab==='usage'?'usage':'general'),[invite,setInvite]=useState(false),[email,setEmail]=useState(''),[role,setRole]=useState('contributor'),[selectedMember,setSelectedMember]=useState<User|null>(null);
  return <div className="page-enter"><Heading eyebrow="GESTION DU CABINET" title="Paramètres du cabinet" description="Gérez les membres, les autorisations et le journal des modifications."/><SettingsSections active={tab} onChange={setTab} allowed={['general','team','security','activity','usage',...(data.user.role==='admin'?['dossier-access']:[])]}>
    {tab==='general'&&<CabinetIdentity data={data} mutate={mutate}/>}
    {tab==='usage'&&<AiUsage data={data}/>}
    {tab==='dossier-access'&&data.user.role==='admin'&&<DossierAccess data={data} mutate={mutate}/>}
    {tab==='team'&&<><SectionTitle title="Votre équipe" count={data.members.length} action={data.user.role==='admin'?'Préparer une invitation':undefined} onClick={()=>setInvite(true)}/><div className="members-table"><div className="member-header"><span>Membre</span><span>Rôle</span><span>Périmètre</span></div>{data.members.map(m=><div key={m.id} className="member-row"><div><Avatar user={m}/><span><strong>{m.name}</strong><small>{m.email||'Membre du cabinet'}</small></span></div><span>{ROLE_LABELS[m.role]}</span><span>{m.access?`${m.access.length} dossiers`:'Dossiers attribués'}{data.user.role==='admin'&&m.id!==data.user.id&&m.role!=='admin'&&<button className="text-button" onClick={()=>setSelectedMember(m)}>Gérer<ChevronRight size={14}/></button>}</span></div>)}</div><div className="inline-notice"><Info size={18}/><p>La démo n’envoie aucun e-mail. Gérez les invitations réelles depuis votre cabinet connecté.</p></div>{data.invitations.length>0&&<div className="panel"><h3>Invitations préparées</h3>{data.invitations.map(i=><div className="invitation-row" key={i.id}><span>{i.email}</span><span>Non envoyée · expire le {dateFr(i.expires)}</span></div>)}</div>}</>}
    {tab==='security'&&<div className="security-grid"><div className="panel"><ShieldCheck size={24}/><h3>La démonstration est isolée.</h3><p>Cette version est réservée aux données fictives. La mise en service sur des données réelles est volontairement bloquée.</p><dl><div><dt>{hostedDemo?'Mode de démonstration':'Authentification locale'}</dt><dd>{hostedDemo?'Navigateur · données fictives publiques':'Sessions serveur et cookies HttpOnly'}</dd></div><div><dt>Accès</dt><dd>{hostedDemo?'Parcours de rôles simulés':'Cabinet, rôle et dossier'}</dd></div><div><dt>IA générative</dt><dd>IA disponible pour les exemples fictifs, dans la limite du quota</dd></div><div><dt>Police et logo</dt><dd>Hébergés avec l’application</dd></div></dl></div><div className="panel"><LockKeyhole size={24}/><h3>Avant une utilisation réelle</h3><ul className="requirement-list">{['Authentification de production et MFA','Contrat et sous-traitants validés','Stockage durable sécurisé et sauvegardes','Antivirus et analyse des fichiers','Politique de conservation et purge','Revue sécurité et obligations RGPD'].map(t=><li key={t}><Clock3 size={16}/>{t}</li>)}</ul></div></div>}
    {tab==='activity'&&(data.user.role==='admin'?<div className="activity-list">{data.audit.map(a=><div className="activity-row" key={a.id}><span className="activity-dot"/><div><strong>{a.action}</strong><p>{a.actor} · {a.target}</p>{a.detail&&<small>{a.detail}</small>}</div><span>{dateFr(a.created)}</span></div>)}</div>:<Empty icon={<LockKeyhole/>} title="Journal réservé à l’administration" description="Votre rôle ne donne pas accès au journal global du cabinet."/>)}
    </SettingsSections>
  {invite&&<Modal title="Préparer une invitation" subtitle="Brouillon uniquement : aucun message ne sera envoyé." onClose={()=>setInvite(false)}><form className="form-stack" onSubmit={async e=>{e.preventDefault();try{await mutate('/invitations','POST',{email,role},'Invitation préparée. Aucun e-mail envoyé.');setInvite(false)}catch{}}}><label>Adresse professionnelle<input required type="email" placeholder="prenom@cabinet.demo" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Rôle<select value={role} onChange={e=>setRole(e.target.value)}><option value="contributor">Contributeur</option><option value="reader">Repreneur</option><option value="manager">Chef de mission</option></select></label><div className="modal-actions"><Button variant="secondary" onClick={()=>setInvite(false)}>Annuler</Button><Button type="submit">Préparer l’invitation</Button></div></form></Modal>}
    {selectedMember&&<MemberAccessDialog member={selectedMember} data={data} mutate={mutate} onClose={()=>setSelectedMember(null)}/>}
  </div>
}

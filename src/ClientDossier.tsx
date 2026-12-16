import {canUseDossierAi} from './feature-access';
import {lazy,Suspense,useEffect, useId, useRef, useState, type FormEvent} from 'react';
import {ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, Download, FileText, LoaderCircle, MessageSquare, Plus, Sparkles} from 'lucide-react';
import {exportFile} from './api';
import DictationField from './DictationField';
import {canDictate} from './VoiceInput';
import HandoverPanel from './HandoverPanel';
import SourceWorkspace from './SourceWorkspace';
import {Badge, Button, Progress, dateFr, moveBetweenTabs} from './ui';
import {WorkspaceIconPicker} from './WorkspaceIcons';
import {BLOCKS, type Card, type Client, type State} from './types';
import type {HomeQuestion} from './home-search';
import './client-dossier.css';
const DossierRelations=lazy(()=>import('./DossierRelations'));

type Props = {
  data: State;
  client: Client;
  initialTab: string;
  backLabel: string;
  onBack: () => void;
  onConfigureAi?: () => void;
  onAsk: () => void;
  onBrief: (question:HomeQuestion) => void;
  onCard: (card: Card) => void;
  onSource: (id: string, passageId?: string) => void;
  onInterview: (category?: string) => void;
  mutate: (path: string, method: string, body?: unknown, message?: string) => Promise<unknown>;
  notify: (text: string, error?: boolean) => void;
};

const tabs = [
  ['summary', 'Vue d’ensemble'],
  ['ontology', 'Ontologie du dossier'],
  ['cards', 'Consignes'],
  ['sources', 'Documents de référence'],
  ['checklist', 'Étapes de reprise'],
  ['handover', 'Préparer la reprise'],
] as const;
const formats = [['pdf', 'PDF'], ['md', 'Markdown'], ['json', 'JSON']] as const;
type Tab = (typeof tabs)[number][0];

export default function ClientDossier({data, client, initialTab, backLabel, onBack,onConfigureAi, onAsk, onBrief, onCard, onSource, onInterview, mutate, notify}: Props) {
  const id = useId();
  const [tab, setTab] = useState<Tab>(() => tabs.find(([key]) => key === initialTab)?.[0] ?? 'summary');
  const [task, setTask] = useState('');
  const [addingTask, setAddingTask] = useState(false);
  const [generating, setGenerating] = useState(false);
  const exportMenu = useRef<HTMLDetailsElement>(null);
  const writable = data.user.role !== 'reader';
  const cards = data.cards.filter(item => item.client === client.id && item.status !== 'archived');
  const published = cards.filter(item => item.status === 'published' && !item.invalidated);
  const briefCards=published.filter(card=>data.demo
    ?data.demoAiContext?.includes('card:'+card.id+':'+card.version)
    :canUseDossierAi(data,client));
  const points = data.points.filter(item => item.client === client.id && item.status === 'open');
  const tasks = data.tasks.filter(item => item.client === client.id);
  const completed = tasks.filter(item => item.done).length;
  const nextTask = tasks.find(item => !item.done);
  const identity = [client.sector, client.legal, client.reference].filter(Boolean);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const menu = exportMenu.current;
      if (menu?.open && !menu.contains(event.target as Node)) menu.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  function openTab(next: Tab) {
    setTab(next);
    const button = document.getElementById(id+'-'+next);
    button?.focus({preventScroll:true});
    button?.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  async function exportAs(format: string) {
    const menu = exportMenu.current;
    if (menu) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
    try {
      await exportFile(client.id, format);
      notify('Export prêt. Il contient les consignes validées du dossier.');
    } catch (error) {
      notify((error as Error).message, true);
    }
  }

  async function generate() {
    setGenerating(true);
    try {
      await mutate('/clients/'+client.id+'/generate', 'POST', {
        engine: canUseDossierAi(data,client) ? 'ai' : 'documentary',
      }, 'Brouillons préparés. Vérifiez les consignes et les documents cités avant de les valider.');
    } catch {
      // The shared mutation handler displays the error.
    } finally {
      setGenerating(false);
    }
  }

  async function addTask(event: FormEvent) {
    event.preventDefault();
    const title = task.trim();
    if (!title || addingTask) return;
    setAddingTask(true);
    try {
      await mutate('/clients/'+client.id+'/tasks', 'POST', {title}, 'Étape ajoutée.');
      setTask('');
    } catch {
      // The shared mutation handler displays the error.
    } finally {
      setAddingTask(false);
    }
  }

  return <div className="client-dossier">
    <button type="button" className="dossier-back" onClick={onBack}><ArrowLeft size={16}/>{backLabel}</button>
    <header className="dossier-header">
      <div className="dossier-identity">
        <WorkspaceIconPicker className="dossier-monogram" clientId={client.id} initials={client.initials || client.name.slice(0, 2).toUpperCase()} size={29}/>
        <div>
          <h1>{client.name}</h1>
          <div className="dossier-meta">
            {identity.length>0&&<p>{identity.join(' · ')}</p>}
            <Badge status={client.status}/>
          </div>
        </div>
      </div>
      <div className="dossier-actions">
        <details className="dossier-export" ref={exportMenu} onKeyDown={event => {
          if (event.key !== 'Escape' || !event.currentTarget.open) return;
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }}>
          <summary><Download size={16}/>Exporter<ChevronDown size={14}/></summary>
          <div>{formats.map(([format, label]) => <button type="button" key={format} onClick={() => void exportAs(format)}>{label}</button>)}</div>
        </details>
        {writable
          ? <Button onClick={() => onInterview()}>Compléter l’entretien</Button>
          : <Button onClick={onAsk}>Poser une question</Button>}
      </div>
    </header>
    {client.dataScope==='real'&&!data.ai?.realDataEnabled&&<p className="hw-note" role="status">L’IA, la dictée et les connecteurs nécessitent l’autorisation du cabinet. {data.user.role==='admin'&&onConfigureAi&&<button type="button" className="text-button" onClick={onConfigureAi}>Configurer les outils</button>}</p>}

    <div className="dossier-tabs" role="tablist" aria-label="Sections du dossier" onKeyDown={moveBetweenTabs}>
      {tabs.map(([key, label]) => <button type="button" role="tab" key={key} id={id+'-'+key} aria-label={label}
        aria-controls={id+'-panel'} aria-selected={tab===key} tabIndex={tab===key?0:-1} onClick={() => setTab(key)}>
        {key==='sources'
          ? <><span className="dossier-tab-full">{label}</span><span className="dossier-tab-short">Documents</span></>
          : label}
      </button>)}
    </div>

    <div className="dossier-body" role="tabpanel" id={id+'-panel'} aria-labelledby={id+'-'+tab}>
      {tab==='ontology'&&<Suspense fallback={<p className="op-skeleton" role="status">Chargement des relations…</p>}><DossierRelations data={data} clientId={client.id} onCard={onCard} onSource={onSource} onSteps={()=>openTab('checklist')} onSummary={()=>openTab('summary')} mutate={mutate}/></Suspense>}
      {tab==='summary'&&<div className="dossier-overview">
        <section className="ops-links" aria-label="Personnes et éléments liés au dossier">
          <div><small>Responsable du dossier</small><strong>{data.members.find(m=>m.id===client.owner)?.name||client.owner||'À attribuer'}</strong></div>
          <button onClick={()=>openTab('sources')}>Documents <strong>{data.sources.filter(s=>s.client===client.id&&!s.deleted).length}</strong></button>
          <button onClick={()=>openTab('cards')}>Consignes validées <strong>{published.length}</strong></button>
          <button onClick={()=>openTab('checklist')}>Actions restantes <strong>{tasks.length-completed}</strong></button>
          <button onClick={()=>openTab('ontology')}>Voir les relations</button>
        </section>
        <section className="dossier-surface dossier-priority" aria-labelledby={id+'-priority'}>
          <div className="dossier-section-heading">
            <h2 id={id+'-priority'}>À reprendre</h2>
            {!!briefCards.length&&<button type="button" className="dossier-link" onClick={()=>onBrief({
              clientId:client.id,
              text:['admin','manager'].includes(data.user.role)?'Prépare la reprise de '+client.name+' avec les tâches à effectuer et leurs sources.':'Résume les premières étapes et les contrôles de ce dossier. Cite tes sources.',
              documents:briefCards.slice(0,4).map(card=>({id:card.id,version:card.version,kind:'card',name:card.title,text:card.content,clientId:client.id})),
            })}><Sparkles size={16}/>{['admin','manager'].includes(data.user.role)?'Préparer avec l’IA':'Faire un point de reprise'}</button>}
          </div>
          <div className="dossier-next">
            {nextTask
              ? <><span>Prochaine étape</span><strong>{nextTask.title}</strong></>
              : <p>{tasks.length ? 'Toutes les étapes sont terminées.' : 'Aucune étape de reprise n’est renseignée.'}</p>}
            <button type="button" className="dossier-link" onClick={() => openTab('checklist')}>
              Voir les étapes{tasks.length>0&&<span>({completed}/{tasks.length})</span>}
            </button>
          </div>
          <div className="dossier-points">
            <h3>Points à clarifier{points.length>0&&<span>{points.length}</span>}</h3>
            {points.length>0
              ? <ul>{points.map(point => <li key={point.id}>
                <strong>{point.title}</strong>
                <small>{[point.owner || 'À attribuer', point.due && dateFr(point.due)].filter(Boolean).join(' · ')}</small>
                {writable&&<button type="button" className="dossier-link" aria-label={'Résoudre le point : '+point.title}
                  onClick={() => void mutate('/points/'+point.id,'PATCH',{version:point.version,status:'closed'},'Point marqué comme résolu.').catch(() => {})}>
                  <Check size={14}/>Marquer comme résolu
                </button>}
              </li>)}</ul>
              : <p className="dossier-muted">Aucun point ouvert.</p>}
          </div>
        </section>

        <section className="dossier-surface" aria-labelledby={id+'-validated'}>
          <div className="dossier-section-heading">
            <h2 id={id+'-validated'}>Consignes validées <span>{published.length}</span></h2>
            {writable&&<button type="button" className="dossier-link" onClick={onAsk}><MessageSquare size={16}/>Poser une question</button>}
          </div>
          {published.length>0
            ? <>
              <ul className="dossier-instructions">{published.slice(0,4).map(card => <li key={card.id}>
                <InstructionRow card={card} onOpen={onCard}/>
              </li>)}</ul>
              {cards.length>Math.min(published.length,4)&&<div className="dossier-section-footer"><button type="button" className="dossier-link" onClick={() => openTab('cards')}>Voir toutes les consignes </button></div>}
            </>
            : <div className="dossier-empty">
              <p>Aucune consigne validée pour ce dossier.</p>
              {writable&&<button type="button" className="dossier-link" onClick={() => openTab('cards')}>Voir les brouillons et préparer des consignes <ArrowRight size={14}/></button>}
            </div>}
        </section>
      </div>}

      {tab==='cards'&&<section className="dossier-surface" aria-labelledby={id+'-instructions'}>
        <div className="dossier-section-heading">
          <div><h2 id={id+'-instructions'}>Consignes du dossier <span>{cards.length}</span></h2>
          {writable&&<p>Relisez les brouillons et leurs documents avant de les valider.</p>}</div>
          {writable&&<Button variant="secondary" disabled={generating} onClick={() => void generate()}>{generating&&<LoaderCircle size={16} className="spin"/>}Préparer des brouillons</Button>}
        </div>
        {cards.length
          ? <ul className="dossier-instructions">{cards.map(card => <li key={card.id}><InstructionRow card={card} onOpen={onCard} showStatus/></li>)}</ul>
          : <div className="dossier-empty"><p>Aucune consigne dans ce dossier.</p></div>}
      </section>}

      {tab==='sources'&&<SourceWorkspace data={data} client={client} onSource={onSource} mutate={mutate} notify={notify}/>}
      {tab==='handover'&&<HandoverPanel data={data} client={client} mutate={mutate} onInterview={onInterview} onChecklist={() => openTab('checklist')} onCard={onCard}/>}

      {tab==='checklist'&&<section className="dossier-surface dossier-checklist" aria-labelledby={id+'-steps'}>
        <div className="dossier-section-heading">
          <div><h2 id={id+'-steps'}>Étapes de reprise</h2>
          <p>{tasks.length ? completed+' sur '+tasks.length+' terminées' : 'Ajoutez la première étape à effectuer sur ce dossier.'}</p></div>
        </div>
        {tasks.length>0&&<>
          <div className="dossier-progress"><Progress value={Math.round(completed/tasks.length*100)} label="Votre prise en main"/></div>
          <ul>{tasks.map(item => <li key={item.id}>
            <label className="dossier-task"><input type="checkbox" checked={item.done}
              onChange={() => void mutate('/tasks/'+item.id,'PATCH',{version:item.version,done:!item.done}).catch(() => {})}/><span>{item.title}</span></label>
            {item.evidence&&<div className="dossier-task-evidence"><span>{data.members.find(member=>member.id===item.ownerId)?.name}</span>
              <details><summary>Source de cette tâche</summary><blockquote>{item.evidence.quote}</blockquote>
                <button type="button" className="text-button" onClick={()=>{const ref=item.evidence!;if(ref.kind==='source')onSource(ref.id);else{const card=data.cards.find(card=>card.id===ref.id);if(card)onCard(card)}}}>Ouvrir la source</button>
              </details></div>}
          </li>)}</ul>
        </>}
        <form className="dossier-task-form" onSubmit={addTask}>
          <DictationField clientId={client.id} voiceEnabled={canDictate(data,client)} aria-label="Nouvelle étape de reprise" rows={1} placeholder="Ex. Vérifier les pièces reçues" value={task} maxLength={300} onValueChange={setTask}/>
          <button className="button secondary" type="submit" disabled={!task.trim()||addingTask}><Plus size={16}/>Ajouter</button>
        </form>
      </section>}
    </div>
  </div>;
}

function InstructionRow({card, onOpen, showStatus=false}: {card: Card; onOpen: (card: Card) => void; showStatus?: boolean}) {
  return <button type="button" className="dossier-instruction" onClick={() => onOpen(card)}>
    <FileText size={18} className="dossier-instruction-icon"/>
    <span className="dossier-instruction-text">
      <span className="dossier-instruction-title">{card.title}</span>
      <span className="dossier-instruction-meta">{BLOCKS.find(item => item.key===card.category)?.name || 'Consigne'}{showStatus&&' · Version '+card.version}</span>
      <span className="dossier-instruction-preview">{card.content}</span>
    </span>
    {showStatus&&<Badge status={card.invalidated?'invalidated':card.status}/>}
    <ChevronRight size={16} className="dossier-instruction-arrow"/>
  </button>;
}

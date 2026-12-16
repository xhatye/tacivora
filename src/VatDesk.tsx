import {lazy, Suspense, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, ChevronRight, CircleAlert, ClipboardList, FileCheck2, FileQuestion,
  FileSpreadsheet, FolderOpen, ListFilter, Mail, Search, Timer, UserRound, Users,
} from 'lucide-react';
import {api, hostedDemo} from './api';
import {askPublicAi} from './public-ai-client';
import {vatDraftExamples} from '../shared/vat-draft-examples.mjs';
import {PlanEditor} from './CampaignWorkspace';
import {vatDocumentStatus} from './VatHandover';
import DictationField from './DictationField';
import {canDictate} from './VoiceInput';
import PilotControls from './PilotControls';
import type {Card, HandoverPlan, State, Task} from './types';
import {Button, Modal} from './ui';
import {portfolioRows, vatCardExcerpt, vatMissingDetails, vatSourceCard, vatStatus} from './workbench-model';
import {CoverJournal, CoverPlanner, readinessItems, VatParticipants, type ReadinessFilter} from './VatContinuity';
import {parisToday, type PortfolioImportResult} from './vat-portfolio';
import {vatChecklistTasks, vatCoverIndex, vatDateLabel} from './vat-desk-model';
import './vat-desk.css';
import './vat-continuity.css';

const VatPortfolioImport = lazy(() => import('./VatPortfolioImport'));
type StandardFilter = 'all' | 'priority' | 'incomplete' | 'review';
type Filter = StandardFilter | ReadinessFilter;
export type VatViewState = {
  campaign: string;
  filter: Filter;
  owner: string;
  query: string;
  sort: string;
  selected: string;
};
export const initialVatView: VatViewState = {
  campaign: '', filter: 'all', owner: '', query: '', sort: 'due', selected: '',
};

type VatRow = ReturnType<typeof portfolioRows>[number];
type Props = {
  data: State;
  view: VatViewState;
  update: (patch: Partial<VatViewState>) => void;
  exercise: boolean;
  openProofOnLoad: boolean;
  initialImportOpen?: boolean;
  onOverview: () => void;
  onCard: (card: Card) => void;
  onSource: (id: string) => void;
  onOpen: (id: string, tab: string) => void;
  onInterview: (id: string) => void;
  onRefresh: () => Promise<State>;
  mutate: (path: string, method: string, body?: unknown, message?: string) => Promise<unknown>;
};

const closed = (status: string) => ['clôturée', 'archivée'].includes(status);
const filterLabels: Record<StandardFilter, string> = {
  all: 'Tous', priority: 'Prioritaires', incomplete: 'À compléter', review: 'À relire',
};

export default function VatDesk({data, view, update, exercise, openProofOnLoad, initialImportOpen=false, onOverview, onCard, onSource, onOpen, onInterview, onRefresh, mutate}: Props) {
  const [filtersOpen,setFiltersOpen] = useState(false);
  const actionMenu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const menu = actionMenu.current;
      if (menu?.open && !menu.contains(event.target as Node)) menu.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);
  const manager = data.user.role === 'admin' || data.user.role === 'manager';
  const owner = view.owner || (!manager && !exercise ? 'mine' : 'all');
  const campaigns = data.campaigns;
  const today = parisToday();
  const covers = vatCoverIndex(data, today);
  const covering = (plan?: HandoverPlan) => plan && covers.get(plan.id)?.journal.some(cover =>
    cover.replacementId === data.user.id && !cover.returnedAt);
  const candidates = campaigns.filter(campaign => !closed(campaign.status) && data.handoverPlans?.some(plan =>
    plan.campaignId === campaign.id && plan.vat &&
    (owner !== 'mine' || plan.ownerId === data.user.id || campaign.readerId === data.user.id || covering(plan))));
  const campaign = campaigns.find(item => item.id === view.campaign) ||
    (exercise ? campaigns.find(item => item.id === 'campaign-main') : undefined) || candidates[0] || campaigns[0];
  const all = campaign ? portfolioRows(data, campaign, {filter: 'vat', sort: view.sort}) : [];
  const matchesOwner = (row: VatRow) => {
    if (owner === 'all') return true;
    const assigned = row.plan?.ownerId;
    const replacement = row.plan && covers.get(row.plan.id)?.active?.replacementId;
    return owner === 'mine' ? assigned === data.user.id || campaign?.readerId === data.user.id || Boolean(covering(row.plan)) :
      assigned === owner || replacement === owner;
  };
  const ownerRows = all.filter(matchesOwner);
  const incomplete = (row: VatRow) => vatMissingDetails(row.plan, vatSourceCard(row.plan, data.cards)).length > 0;
  const matchesFilter = (row: VatRow, filter: Filter) => {
    switch (filter) {
      case 'priority': return Boolean(vatStatus(row.plan) || row.blocked);
      case 'incomplete': return incomplete(row);
      case 'review': return row.review > 0 || Boolean(row.plan?.vat && !vatSourceCard(row.plan, data.cards));
      case 'unassigned': return !row.plan?.vat?.completed && !data.members.some(member => member.id === row.plan?.ownerId);
      case 'date': return !row.plan?.vat?.completed && (!row.plan?.vat?.period || !row.plan?.vat?.deadline);
      case 'source': return !row.plan?.vat?.completed && !vatSourceCard(row.plan, data.cards);
      case 'blocked': return row.blocked;
      default: return true;
    }
  };
  const rows = (campaign ? portfolioRows(data, campaign, {filter: 'vat', query: view.query, sort: view.sort}) : [])
    .filter(row => matchesOwner(row) && matchesFilter(row, view.filter));
  const active = rows.find(row => row.client.id === view.selected) || (!exercise ? rows[0] : undefined);
  const chosen = active?.plan;
  const linkedCard = vatSourceCard(chosen, data.cards);
  const chosenCovers = chosen && covers.get(chosen.id);
  const replacement = chosenCovers?.active;
  const editable = manager && campaign && !closed(campaign.status);
  const [edit, setEdit] = useState<VatRow>();
  const [importOpen, setImportOpen] = useState(initialImportOpen);
  const [coverOpen, setCoverOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [flowNotice, setFlowNotice] = useState('');
  const [measure, setMeasure] = useState(false);
  const [proofOpen, setProofOpen] = useState(openProofOnLoad);
  const [linkStatus,setLinkStatus] = useState('');
  const [draft, setDraft] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [marked, setMarked] = useState<string[]>([]);
  const [bulk, setBulk] = useState(false);
  const [exerciseDone, setExerciseDone] = useState(false);
  const [exerciseProof, setExerciseProof] = useState('');
  const [pickedDocuments,setPickedDocuments] = useState('');
  const [documentFeedback,setDocumentFeedback] = useState('');
  const [fictionalDraft,setFictionalDraft] = useState<keyof typeof vatDraftExamples>();
  const [batchNotice, setBatchNotice] = useState('');
  const detail = useRef<HTMLElement>(null);
  const selection = ownerRows.filter(row => marked.includes(row.client.id) && row.plan);
  const exerciseReady = Boolean(active && linkedCard && exerciseProof === linkedCard.id);
  const step = exerciseDone ? 4 : exerciseReady ? 3 : active ? 2 : 1;
  const nameOf = (id?: string) => data.members.find(person => person.id === id)?.name || 'À attribuer';
  const readinessCounts = {
    unassigned: all.filter(row => matchesFilter(row, 'unassigned')).length,
    date: all.filter(row => matchesFilter(row, 'date')).length,
    source: all.filter(row => matchesFilter(row, 'source')).length,
    blocked: all.filter(row => matchesFilter(row, 'blocked')).length,
  };

  function changeView(patch: Partial<VatViewState>) {
    setProofOpen(false);
    setLinkStatus('');
    setExerciseProof('');
    setPickedDocuments('');
    setDocumentFeedback('');
    update(patch);
  }

  function openRow(row: VatRow) {
    changeView({selected: row.client.id});
    if (window.matchMedia('(max-width: 1120px)').matches) {
      requestAnimationFrame(() => {
        detail.current?.focus({preventScroll: true});
        detail.current?.scrollIntoView({block: 'start'});
      });
    }
  }

  async function imported(result: PortfolioImportResult) {
    setImportOpen(false);
    const parts = [
      result.updated ? result.updated+' suivi(s) TVA ajoutés ou complétés' : '',
      result.created ? result.created+' nouveau(x) dossier(s)' : '',
      result.unchanged ? result.unchanged+' suivi(s) déjà à jour' : '',
      result.unassigned ? result.unassigned+' responsable(s) du fichier à attribuer' : '',
    ].filter(Boolean);
    setFlowNotice(parts.join(' · ')+'.');
    try {
      await onRefresh();
      changeView({campaign:result.campaignId,owner:'all',filter:'all',query:'',selected:''});
    } catch {
      setFlowNotice(parts.join(' · ')+'. Actualisez la page pour voir le portefeuille importé.');
    }
  }

  async function assign(ownerId: string) {
    const results = [];
    for (const row of selection) {
      const plan = row.plan!;
      try {
        await api('/clients/'+row.client.id+'/handover-plan', 'PUT', {
          campaignId: plan.campaignId, version: plan.version, ownerId,
          due: plan.due, nextAction: plan.nextAction, blocker: plan.blocker,
        });
        results.push({row, error: ''});
      } catch (error) {
        results.push({row, error: (error as Error).message});
      }
    }
    const failed = results.filter(item => item.error);
    setMarked(failed.map(item => item.row.client.id));
    const successes = results.length - failed.length;
    setBatchNotice(successes ? successes+' dossier'+(successes > 1 ? 's réattribués.' : ' réattribué.') : '');
    try {
      await onRefresh();
    } catch {
      setMarked([]);
      setBatchNotice((successes ? successes+' dossier(s) réattribué(s). ' : '')+'Actualisez la page pour retrouver les derniers états.');
      return [...failed.map(item => item.row.client.name+' — '+item.error), 'Les données du portefeuille n’ont pas pu être actualisées.'];
    }
    if (!failed.length) setBulkMode(false);
    return failed.map(item => item.row.client.name+' — '+item.error);
  }

  return <div className="vat-desk page-enter">
    <header className="vd-heading">
      <div>
        <h1>{exercise ? 'Votre première reprise TVA' : owner === 'mine' ? 'Mes reprises TVA' : 'Reprise TVA'}</h1>
      </div>
      {!exercise && <div className="vd-heading-actions">
        <details className="vd-actions" ref={actionMenu} onKeyDown={event => {
          if (event.key !== 'Escape' || !event.currentTarget.open) return;
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }}>
          <summary>Actions</summary>
          <div onClick={event => {
            if ((event.target as HTMLElement).closest('button')) event.currentTarget.closest('details')?.removeAttribute('open');
          }}>
            <Button variant="ghost" onClick={onOverview}><ArrowLeft size={15}/> Toutes les passations</Button>
            {data.user.role === 'admin' && (!data.demo || hostedDemo) && <Button variant="ghost" onClick={() => setMeasure(true)}><Timer size={16}/> Mesurer la reprise</Button>}
            {editable && all.some(row => row.plan?.ownerId) && <Button variant="ghost" onClick={() => setCoverOpen(true)}><CalendarDays size={16}/> Planifier un remplacement</Button>}
          </div>
        </details>
        {data.user.role === 'admin' && <Button onClick={() => setImportOpen(true)}><FileSpreadsheet size={16}/> Importer un tableur TVA</Button>}
      </div>}
    </header>

    {exercise && <section className="vd-exercise" aria-label="Exercice de reprise TVA">
      <div><strong>{exerciseDone ? 'Exercice terminé' : 'Exercice sur données fictives'}</strong>
        <p>{exerciseDone ? 'Vous avez repéré la prochaine action et vérifié sa source.' :
          step === 1 ? 'Ouvrez un dossier du portefeuille.' : step === 2 ? 'Ouvrez la source validée à côté de la prochaine action.' : 'Identifiez les pièces à réclamer, puis confirmez la prise en charge.'}</p></div>
      <ol>{['Ouvrir le dossier', 'Vérifier la source', 'Prendre en charge'].map((label, index) =>
        <li key={label} aria-current={index+1 === step ? 'step' : undefined}>
          <span>{index+1 < step ? <Check size={14}/> : index+1}</span>{label}
        </li>)}</ol>
      {exerciseDone && <Button variant="secondary" onClick={onOverview}>Explorer les passations <ArrowRight size={16}/></Button>}
    </section>}

    {flowNotice && <p className="vd-flow-notice" role="status"><Check size={16}/>{flowNotice}</p>}

    {campaign ? <>
      {editable && !exercise && campaign.teamPending && <div className="vd-participants-notice">
        <p><strong>Participants à compléter.</strong> Désignez qui transmet, qui reprend et qui valide cette passation.</p>
        <Button variant="secondary" onClick={() => setParticipantsOpen(true)}><Users size={16}/> Choisir les participants</Button>
      </div>}
      <section className="vd-controls" aria-label="Filtrer le portefeuille">
        <div className="vd-controls-top">
          <label className="vd-campaign"><span>Passation</span><select value={campaign.id} onChange={event => {
            setMarked([]); setBulkMode(false);
            changeView({campaign: event.target.value, selected: ''});
          }}>{campaigns.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label className="vd-search"><div><Search size={17}/><input type="search" aria-label="Rechercher un dossier TVA" placeholder="Dossier, référence, action…" value={view.query} onChange={event => changeView({query: event.target.value})}/></div></label>
          <Button variant="secondary" className="vd-filters-entry" onClick={() => setFiltersOpen(true)}><ListFilter size={16}/>Filtres</Button>
        </div>
      </section>
      {filtersOpen && <Modal title="Filtres TVA" onClose={() => setFiltersOpen(false)}
        footer={<Button onClick={() => setFiltersOpen(false)}>Voir les dossiers ({rows.length})</Button>}>
        <div className="form-stack vd-filter-form">
          <label><span>Responsable</span><select value={owner} onChange={event => {
            setMarked([]);
            changeView({owner: event.target.value});
          }}>
            <option value="all">Toute l’équipe</option><option value="mine">Mes dossiers</option>
            {data.members.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
          </select></label>
          <label>État des reprises<select value={view.filter} onChange={event => {
            const filter = event.target.value as Filter;
            if (Object.hasOwn(readinessCounts, filter)) changeView({filter, owner:'all', query:'', selected:''});
            else changeView({filter});
          }}>
            <optgroup label="État">{(Object.keys(filterLabels) as StandardFilter[]).map(filter =>
              <option key={filter} value={filter}>{filterLabels[filter]} ({ownerRows.filter(row => matchesFilter(row, filter)).length})</option>)}</optgroup>
            {editable && !exercise && <optgroup label="À régler avant la reprise">{readinessItems.map(({id,label}) =>
              <option key={id} value={id}>{label} ({readinessCounts[id]})</option>)}</optgroup>}
          </select></label>
          <label>Trier les dossiers TVA<select value={view.sort} onChange={event => update({sort: event.target.value})}>
            <option value="due">Priorité et échéance</option><option value="name">Nom du dossier</option><option value="review">Relectures</option>
          </select></label>
        </div>
      </Modal>}

      <div className="vd-body">
        <section className="vd-list" aria-label="Dossiers TVA">
          <header>
            <div><h2>Dossiers TVA</h2><span>{rows.length} dossier{rows.length > 1 ? 's' : ''}</span></div>
            {editable && !exercise && ownerRows.length > 0 && <Button variant="secondary" onClick={() => {setMarked([]);setBulkMode(!bulkMode);setBatchNotice('')}}>{bulkMode ? 'Annuler la sélection' : 'Sélectionner'}</Button>}
          </header>
          {bulkMode && <div className="vd-batch"><span>{selection.length} sélectionné{selection.length > 1 ? 's' : ''}</span><Button disabled={!selection.length} onClick={() => setBulk(true)}><Users size={16}/> Réattribuer</Button></div>}
          {batchNotice && <p role="status" className="vd-batch-notice">{batchNotice}</p>}
          {rows.length ? <ul>{rows.map(row => {
            const plan = row.plan!;
            const flag = vatStatus(plan, today);
            const cover = covers.get(plan.id)?.active;
            const proof = vatSourceCard(plan, data.cards);
            const summaryId = 'vat-row-' + plan.id;
            const isActive = row.client.id === active?.client.id;
            return <li key={row.client.id} className={isActive ? 'is-selected' : undefined}>
              {bulkMode && <input type="checkbox" aria-label={'Sélectionner '+row.client.name+' pour la réattribution'}
                checked={marked.includes(row.client.id)} onChange={event => {
                  const checked = event.target.checked;
                  setMarked(previous => checked ? [...previous,row.client.id] : previous.filter(id => id !== row.client.id));
                }}/>}
              <button className="vd-row" type="button" aria-label={'Ouvrir '+row.client.name} aria-controls="vat-desk-detail"
                aria-describedby={summaryId+' '+summaryId+'-state'} aria-pressed={isActive} onClick={() => openRow(row)}>
                <span className="vd-row-main" id={summaryId}>
                  <span className="vd-row-title"><FolderOpen size={17}/><strong>{row.client.name}</strong></span>
                  <span className="vd-row-action">{plan.nextAction || 'Prochaine action à définir'}</span>
                  {plan.blocker && <span className="vd-row-blocker"><CircleAlert size={14} aria-hidden="true"/><span>Blocage : {plan.blocker}</span></span>}
                  <span className="vd-row-owner"><UserRound size={14} aria-hidden="true"/>{cover ? nameOf(cover.replacementId)+' · Remplacement' : nameOf(plan.ownerId)}</span>
                </span>
                <span className="vd-row-state" id={summaryId+'-state'}>
                  <strong>{vatDateLabel(plan.vat?.deadline)}</strong>
                  <span className={'vd-tag'+(flag ? ' is-warning' : '')}>{flag?.label || (plan.vat?.completed ? 'Traitée' : incomplete(row) ? 'À compléter' : row.blocked ? 'Bloquée' : 'À suivre')}</span>
                  <span className="vd-row-proof">{proof ? <><FileCheck2 size={14} aria-hidden="true"/>Fiche validée</> : <><FileQuestion size={14} aria-hidden="true"/>Fiche à lier</>}</span>
                </span>
                <ChevronRight size={16} className="vd-row-chevron"/>
              </button>
            </li>;
          })}</ul> : <div className="vd-empty"><FolderOpen size={23}/><h3>Aucun dossier dans cette vue</h3><p>{all.length ? 'Essayez un autre filtre ou élargissez la recherche.' : 'Le suivi TVA s’active depuis le plan de reprise d’un dossier.'}</p>
            {all.length ? <Button variant="secondary" onClick={() => changeView({filter:'all',query:'',owner:'all',selected:''})}>Voir tous les dossiers</Button> :
              <Button variant="secondary" onClick={onOverview}>Ouvrir les passations</Button>}</div>}
        </section>

        <section className="vd-detail" aria-label="Détail de la reprise TVA" id="vat-desk-detail" ref={detail} tabIndex={-1}>
          {active && chosen?.vat ? <>
            <header className="vd-detail-header">
              <div className="vd-icon"><FolderOpen size={22}/></div>
              <div><h2>{active.client.name}</h2><span>{active.client.reference}</span></div>
              {editable && !exercise && <Button variant="secondary" onClick={() => setEdit(active)}>Organiser</Button>}
            </header>
            <div className="vd-detail-inner">
              <section className="vd-next">
                <h3>Prochaine action</h3>
                <p>{chosen.nextAction || 'Prochaine action à définir'}</p>
                <dl className="vd-next-meta">
                  <div><dt>{replacement ? 'En remplacement' : 'Responsable'}</dt>
                    <dd>{nameOf(replacement ? replacement.replacementId : chosen.ownerId)}
                      {replacement && <small>Titulaire : {nameOf(chosen.ownerId)}</small>}
                    </dd>
                  </div>
                  <div><dt>Échéance TVA</dt><dd>{vatDateLabel(chosen.vat.deadline)}
                    <small>Période : {chosen.vat.period || 'À confirmer'}</small>
                  </dd></div>
                </dl>
                {chosen.blocker && <div className="vd-blocker"><CircleAlert size={16} aria-hidden="true"/><span><strong>Blocage : </strong>{chosen.blocker}</span></div>}
                {linkedCard && !proofOpen && <div className="vd-proof-label">Fiche validée · {linkedCard.title}</div>}
                {linkedCard && <button className="vd-proof-trigger" type="button" aria-expanded={proofOpen} aria-controls="vat-inline-source" onClick={() => {
                  setProofOpen(!proofOpen);
                  if (!proofOpen) setExerciseProof(linkedCard.id);
                }}><FileCheck2 size={16}/>{proofOpen ? 'Masquer la source' : 'Voir la source'}<ChevronRight size={15}/></button>}
                {proofOpen && linkedCard && <div id="vat-inline-source" className="vd-proof">
                  <span>Fiche validée · version {linkedCard.version}{linkedCard.validator ? ' · '+linkedCard.validator : ''}</span>
                  <strong>{linkedCard.title}</strong>
                  <blockquote>{vatCardExcerpt(linkedCard.content, [chosen.nextAction,chosen.vat.missingDocuments])}</blockquote>
                  {!exercise && <div className="vd-source-links"><button type="button" onClick={() => onCard(linkedCard)}>Ouvrir la fiche <ArrowRight size={14}/></button>
                    {data.sources.filter(source => !source.deleted && source.client === active.client.id && linkedCard.sourceIds.includes(source.id)).map(source =>
                      <button type="button" key={source.id} onClick={() => onSource(source.id)}>{source.name} <ArrowRight size={14}/></button>)}
                    <button type="button" onClick={async () => {
                      const link=new URL(data.demo?'/demo/':'/espace',window.location.origin);
                      link.searchParams.set('vue','tva');
                      link.searchParams.set('reprise',chosen.id);
                      link.searchParams.set('preuve','1');
                      try {await navigator.clipboard.writeText(link.href);setLinkStatus('Lien copié. Il reste soumis aux accès au dossier.');}
                      catch {setLinkStatus('Le lien n’a pas pu être copié.');}
                    }}>Copier le lien de cette consigne</button>
                    {linkStatus && <small role="status">{linkStatus}</small>}
                  </div>}
                </div>}
                {!linkedCard && <p className="vd-proof-missing">Une fiche validée doit être associée à cette reprise.</p>}
              </section>

              <dl className="vd-facts">
                <div><dt>{chosen.vat.documentStatus?'Pièces à suivre':'Pièces manquantes'}</dt><dd>
                  {chosen.vat.documentStatus&&<span className="vd-tag">{vatDocumentStatus[chosen.vat.documentStatus]}</span>}
                  {chosen.vat.missingDocuments&&<span className="vd-documents">{chosen.vat.missingDocuments}</span>}
                  {!chosen.vat.documentStatus&&!chosen.vat.missingDocuments&&'Aucune signalée'}
                </dd></div>
                <div><dt>Dernier contrôle{chosen.vat.lastCheckDate ? ' · '+vatDateLabel(chosen.vat.lastCheckDate) : ''}</dt><dd>{chosen.vat.lastCheck || 'À renseigner'}</dd></div>
                {chosen.vat.watchPoint && <div><dt>Point de vigilance</dt><dd>{chosen.vat.watchPoint}</dd></div>}
              </dl>

              {incomplete(active) && <div className="vd-missing"><strong>À vérifier avant la reprise</strong>
                <ul>{vatMissingDetails(chosen,linkedCard).map(item => <li key={item}>{item}</li>)}</ul></div>}

              {exercise ? <>
                  {exerciseReady && !exerciseDone && <form className="vd-exercise-answer" onSubmit={event=>{
                    event.preventDefault();
                    if (pickedDocuments==='correct')setExerciseDone(true);
                    else setDocumentFeedback('Vérifiez la rubrique « Pièces manquantes », puis réessayez.');
                  }}>
                    <label>Que devez-vous demander à Julie ?<select value={pickedDocuments} required onChange={event=>{
                      setPickedDocuments(event.target.value);setDocumentFeedback('');
                    }}>
                      <option value="">Sélectionner les pièces</option>
                      <option value="statement">Le relevé bancaire de la période</option>
                      <option value="correct">La facture fournisseur et le justificatif de l’avoir</option>
                      <option value="none">Aucune pièce</option>
                    </select></label>
                    {documentFeedback&&<p role="alert">{documentFeedback}</p>}
                    <Button type="submit" disabled={!pickedDocuments}><Check size={16}/> Confirmer la prise en charge</Button>
                  </form>}
                  {exerciseDone && <section className="vd-example-drafts">
                    <h3><Check size={16}/> Prise en charge confirmée</h3>
                    <div className="vd-detail-actions">
                      <Button variant="secondary" onClick={()=>setFictionalDraft('relance')}><Mail size={16}/> Essayer un brouillon de relance</Button>
                      <Button variant="secondary" onClick={()=>setFictionalDraft('fiche')}><ClipboardList size={16}/> Essayer une fiche de passation</Button>
                      <Button variant="secondary" onClick={()=>setFictionalDraft('plan')}><FileCheck2 size={16}/> Proposer un plan depuis une note</Button>
                    </div>
                  </section>}
                </> :
                <>
                  <VatChecklist key={'checklist-'+chosen.id} tasks={vatChecklistTasks(data,chosen)} mutate={mutate}/>
                  <CoverJournal key={'journal-'+chosen.id} covers={chosenCovers?.journal || []} plan={chosen} campaign={campaign} tasks={data.tasks}
                    followUpWriteEnabled={data.vatFollowUpWriteEnabled}
                    user={data.user} members={data.members} mutate={mutate} client={active.client} voiceEnabled={canDictate(data,active.client)}/>
                  <div className="vd-detail-actions">
                    {chosen.vat.missingDocuments && chosen.vat.documentStatus!=='received' && <Button variant="secondary" onClick={() => setDraft(true)}><Mail size={16}/> Préparer la relance</Button>}
                    <Button variant="secondary" onClick={() => onOpen(active.client.id,'handover')}><ArrowRight size={16}/> Vérifier la reprise</Button>
                    {data.user.role !== 'reader' && <Button variant="secondary" onClick={() => onInterview(active.client.id)}><ClipboardList size={16}/> Préparer une fiche</Button>}
                  </div>
                </>}
            </div>
          </> : <div className="vd-empty vd-empty-detail"><div className="vd-icon"><ClipboardList size={23}/></div><h2>Ouvrez un dossier</h2><p>Retrouvez la prochaine action, les pièces et la source qui accompagne la reprise.</p></div>}
        </section>
      </div>
    </> : <div className="vd-list vd-empty"><FolderOpen size={24}/><h2>Aucune passation à afficher</h2><p>Les dossiers TVA apparaissent ici après l’organisation de leur reprise.</p><Button variant="secondary" onClick={onOverview}>Ouvrir les passations</Button></div>}
    {importOpen && <Suspense fallback={<p role="status">Ouverture de l’import du portefeuille…</p>}><VatPortfolioImport data={data} campaignId={campaign?.id}
      onClose={() => setImportOpen(false)} onImported={result => void imported(result)}/></Suspense>}
    {participantsOpen && campaign && <VatParticipants campaign={campaign} members={data.members} mutate={mutate} onClose={()=>setParticipantsOpen(false)}/>}
    {coverOpen && campaign && <CoverPlanner members={data.members}
      options={all.flatMap(row => row.plan ? [{id:row.plan.id,clientId:row.client.id,name:row.client.name,ownerId:row.plan.ownerId}] : [])}
      onClose={() => setCoverOpen(false)} onSave={async value => {
        await mutate('/campaigns/'+campaign.id+'/vat-covers','POST',value,'Remplacement planifié.');
        setCoverOpen(false);
      }}/>}
    {measure && <Modal title="Mesurer la reprise TVA" wide className="tw-vat-measure-dialog" onClose={() => setMeasure(false)}><PilotControls vat demo={data.demo}/></Modal>}
    {edit && campaign && <PlanEditor data={data} clientId={edit.client.id} key={edit.client.id} clientName={edit.client.name} plan={edit.plan} defaultDue={campaign.due}
      members={data.members} cards={data.cards.filter(card => card.client === edit.client.id && card.status === 'published' && !card.invalidated)}
      onClose={() => setEdit(undefined)} onSave={async value => {
        await mutate('/clients/'+edit.client.id+'/handover-plan','PUT',{...value,campaignId:campaign.id,version:edit.plan?.version},'Plan de reprise enregistré.');
        setEdit(undefined);
      }}/>}
    {draft && chosen?.vat?.missingDocuments && active && <Reminder data={data} clientId={active.client.id} key={chosen.id} name={active.client.name}
      documents={chosen.vat.missingDocuments} onClose={() => setDraft(false)}/>}
    {fictionalDraft && exerciseDone && <FictionalDraft data={data} kind={fictionalDraft} onClose={()=>setFictionalDraft(undefined)}/>}
    {bulk && <AssignDialog members={data.members} count={selection.length} onClose={() => setBulk(false)} onAssign={assign}/>}
  </div>;
}

function VatChecklist({tasks, mutate}: {tasks: Task[]; mutate: Props['mutate']}) {
  const [pending, setPending] = useState<{id:string;done:boolean}>();
  if (!tasks.length) return null;
  const isDone=(task:Task)=>pending?.id===task.id?pending.done:task.done;
  return <section className="vd-checklist" aria-busy={Boolean(pending)}>
    <h3>Mes premières actions <span>{tasks.filter(isDone).length}/{tasks.length}</span></h3>
    {tasks.map(task => <label key={task.id}><input type="checkbox" checked={isDone(task)} disabled={Boolean(pending)} onChange={async () => {
      const done=!task.done;
      setPending({id:task.id,done});
      try { await mutate('/tasks/'+task.id,'PATCH',{version:task.version,done}); }
      catch { /* La notification du cabinet présente l’erreur. */ }
      finally { setPending(undefined); }
    }}/><span>{task.title}</span></label>)}
  </section>;
}

function Reminder({data,clientId,name,documents,onClose}: {data:State;clientId:string;name: string; documents: string; onClose: () => void}) {
  const [message, setMessage] = useState(() => 'Bonjour,\n\nPour poursuivre la préparation de la TVA du dossier '+name+', pourriez-vous nous transmettre les pièces suivantes ?\n\n'+documents+'\n\nMerci pour votre aide.\nBien cordialement,');
  const [copyStatus, setCopyStatus] = useState('');
  return <Modal title="Préparer la relance" subtitle={name} onClose={onClose}>
    <div className="form-stack vd-reminder">
      <p>Relisez le brouillon et vérifiez le destinataire avant de l’utiliser. Le message est à copier dans votre messagerie.</p>
      <DictationField clientId={clientId} voiceEnabled={canDictate(data,data.clients.find(c=>c.id===clientId))} label="Texte du brouillon" rows={9} value={message} onValueChange={value=>{setMessage(value);setCopyStatus('')}}/>
      <Button disabled={!message.trim()} onClick={async () => {
        try { await navigator.clipboard.writeText(message); setCopyStatus('Brouillon copié.'); }
        catch { setCopyStatus('Sélectionnez le texte pour le copier.'); }
      }}>Copier le brouillon</Button>
      {copyStatus && <p role="status">{copyStatus}</p>}
    </div>
  </Modal>;
}

function FictionalDraft({data,kind,onClose}:{data:State;kind:keyof typeof vatDraftExamples;onClose:()=>void}){
 const voiceClient=data.clients.find(c=>canDictate(data,c));
  const example=vatDraftExamples[kind];
  const [message,setMessage]=useState(example.example);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [model,setModel]=useState('');
  const title={relance:'Brouillon de relance',fiche:'Brouillon de fiche',plan:'Brouillon du plan de reprise'}[kind];
  return <Modal title={title} subtitle="Atelier Lumière · dossier fictif" onClose={onClose}>
    <div className="form-stack vd-reminder">
      <div className="vd-proof"><strong>{example.sourceTitle}</strong><blockquote>{example.source}</blockquote></div>
      <DictationField clientId={voiceClient?.id??''} voiceEnabled={Boolean(voiceClient)} label={model?'Brouillon · '+model:'Brouillon modifiable'} rows={kind==='plan'?12:8} disabled={busy} value={message} onValueChange={setMessage}/>
      <div className="vd-detail-actions">
        <Button variant="secondary" disabled={busy} onClick={async()=>{
          setBusy(true);setNotice('');
          try{
            const result=await askPublicAi<{text:string;model:string}>('demo-vat-draft',{kind});
            setMessage(result.text);setModel(result.model);
          }catch{setNotice('L’IA est momentanément indisponible. Vous pouvez utiliser le brouillon affiché.');}
          finally{setBusy(false);}
        }}>{busy?'Préparation…':'Proposer avec Gemma'}</Button>
        <Button disabled={!message.trim()||busy} onClick={async()=>{
          try{await navigator.clipboard.writeText(message);setNotice('Brouillon copié.');}
          catch{setNotice('Sélectionnez le texte pour le copier.');}
        }}>Copier le brouillon</Button>
      </div>
      {notice&&<p role="status">{notice}</p>}
    </div>
  </Modal>;
}

function AssignDialog({members,count,onClose,onAssign}: {
  members: State['members']; count: number; onClose: () => void; onAssign: (owner: string) => Promise<string[]>;
}) {
  const [owner, setOwner] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  return <Modal title="Réattribuer les dossiers" onClose={() => {if (!busy) onClose()}}>
    <form className="form-stack" onSubmit={async event => {
      event.preventDefault();
      if (!owner || !count || busy) return;
      setBusy(true);
      try {
        const failed = await onAssign(owner);
        setErrors(failed);
        if (!failed.length) onClose();
      } finally { setBusy(false); }
    }}>
      <p>Le responsable doit avoir accès à chacun des {count} dossier(s) sélectionné(s). La réattribution concerne la prochaine action.</p>
      <label>Nouveau responsable<select value={owner} required onChange={event => setOwner(event.target.value)}>
        <option value="">Choisir un membre du cabinet</option>
        {members.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
      </select></label>
      {errors.length > 0 && <ul className="form-error" role="alert">{errors.map(error => <li key={error}>{error}</li>)}</ul>}
      <div className="modal-actions"><Button variant="secondary" disabled={busy} onClick={onClose}>Fermer</Button>
        <Button type="submit" disabled={busy || !owner || !count}>{busy ? 'Réattribution…' : errors.length ? 'Réessayer la sélection restante' : 'Confirmer la réattribution'}</Button></div>
    </form>
  </Modal>;
}


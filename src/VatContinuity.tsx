import DictationField from './DictationField';
import {useId, useState, type FormEvent} from 'react';
import {CalendarDays, Check} from 'lucide-react';
import {Button, Modal} from './ui';
import type {State, VatCover} from './types';
import {coverIsActive, parisToday, validPortfolioDate} from './vat-portfolio';

type Mutate = (path: string, method: string, body?: unknown, message?: string) => Promise<unknown>;
type PlanOption = {id: string; clientId: string; name:string; ownerId:string};

export function CoverPlanner({options, members, onClose, onSave}: {
  options: PlanOption[];
  members: State['members'];
  onClose: () => void;
  onSave: (value: {planIds:string[]; replacementId:string; start:string; end:string}) => Promise<void>;
}) {
  const id = useId();
  const today = parisToday();
  const [selected, setSelected] = useState<string[]>([]);
  const [replacementId, setReplacement] = useState('');
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const replacing = members.find(person => person.id === replacementId);
  const eligible = (option: PlanOption) => Boolean(option.ownerId && replacing &&
    option.ownerId !== replacing.id && (replacing.role === 'admin' || !replacing.access || replacing.access.includes(option.clientId)));
  const canSubmit = selected.length > 0 && Boolean(replacementId && start && end && start >= today && end >= start);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !canSubmit) return;
    setBusy(true);
    setError('');
    try { await onSave({planIds:selected, replacementId, start, end}); }
    catch (problem) { setError((problem as Error).message); }
    finally { setBusy(false); }
  }

  return <Modal title="Planifier un remplacement" subtitle="Sur les dossiers de cette passation" wide className="vd-flow-dialog"
    onClose={() => {if (!busy) onClose();}} footer={<>
      <Button variant="secondary" onClick={onClose} disabled={busy}>Annuler</Button>
      <button type="submit" form={id} className="button" disabled={busy || !canSubmit}><CalendarDays size={16}/>{busy?'Enregistrement…':'Planifier'}</button>
    </>}>
    <form id={id} className="vd-flow-form" onSubmit={event => void submit(event)}>
      <div className="vd-flow-fields">
        <label className="vd-field-wide">Qui prend le relais ?<select value={replacementId} required disabled={busy}
          onChange={event => {setReplacement(event.target.value);setSelected([]);}}>
          <option value="">Choisir un remplaçant</option>
          {members.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
        </select></label>
        <label>Du<input type="date" min={today} value={start} required disabled={busy} onChange={event => {
          const next = event.target.value;
          setStart(next);
          if (next && next > end) setEnd(next);
        }}/></label>
        <label>Au (inclus)<input type="date" min={start || today} value={end} required disabled={busy} onChange={event => setEnd(event.target.value)}/></label>
      </div>
      <fieldset className="vd-cover-picker" disabled={busy}>
        <legend>Dossiers à reprendre <span>{selected.length}</span></legend>
        <p>Choisissez des dossiers avec un titulaire. Le remplaçant doit avoir les accès nécessaires.</p>
        {options.length ? <ul>{options.map(option => <li key={option.id}>
          <label><input type="checkbox" checked={selected.includes(option.id)} disabled={!eligible(option)} onChange={event => {
            const checked = event.target.checked;
            setSelected(current => checked ? [...current, option.id] : current.filter(item => item !== option.id));
          }}/><span><strong>{option.name}</strong><small>{members.find(person => person.id === option.ownerId)?.name || 'Titulaire à attribuer'}
            {replacing && option.ownerId && !eligible(option) ? ' · Indisponible pour ce remplaçant' : ''}</small></span></label>
        </li>)}</ul> : <p>Aucun dossier TVA dans cette passation.</p>}
      </fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

export function CoverJournal({covers, user, members, mutate,clientId,voiceEnabled}: {
 clientId:string;voiceEnabled:boolean;
  covers:VatCover[]; user:State['user']; members:State['members']; mutate:Mutate;
}) {
  if (!covers.length) return null;
  return <section className="vd-cover-journal" aria-label="Remplacements">
    <h3><CalendarDays size={17}/> Remplacements</h3>
    {[...covers].sort((first,second) => second.start.localeCompare(first.start)).map(cover =>
      <CoverRecord clientId={clientId} voiceEnabled={voiceEnabled} key={cover.id} cover={cover} user={user} members={members} mutate={mutate}/>)}
  </section>;
}

// A cover uses calendar days; activity timestamps belong to the cabinet's Paris day.
const parisDay = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Paris'});
const dayLabel = new Intl.DateTimeFormat('fr-FR', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
function coverDate(day:string) {
  return validPortfolioDate(day) ? dayLabel.format(new Date(day)) : 'À confirmer';
}
function activityDay(timestamp:string) {
  const time = Date.parse(timestamp);
  return Number.isFinite(time) ? parisDay.format(time) : '';
}

function CoverRecord({cover, user, members, mutate,clientId,voiceEnabled}: {
 clientId:string;voiceEnabled:boolean;
  cover:VatCover; user:State['user']; members:State['members']; mutate:Mutate;
}) {
  const [text, setText] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [returning, setReturning] = useState(false);
  const manager = ['manager','admin'].includes(user.role);
  const isReplacement = cover.replacementId === user.id;
  const active = coverIsActive(cover);
  const canLog = active && (isReplacement || manager);
  const canReturn = !cover.returnedAt && (manager || cover.ownerId === user.id);
  const person = members.find(member => member.id === cover.replacementId)?.name ?? 'Ancien membre';
  const today = parisToday();
  const returnedDay = cover.returnedAt && activityDay(cover.returnedAt);
  const status = cover.returnedAt ? (returnedDay && cover.start > returnedDay ? 'Annulé' : 'Retour confirmé') :
    active ? (cover.acknowledgedAt ? 'Prise en charge confirmée' : 'En cours') : cover.start > today ? 'Planifié' : 'Retour à confirmer';
  const openEntries = cover.entries.filter(entry => !entry.done).length;

  async function change(value: {action:string; text?:string; done?:boolean; entryId?:string}) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await mutate('/vat-covers/' + cover.id, 'PATCH', {...value,version:cover.version});
      if (value.action === 'add') {setText('');setDone(false);}
      if (value.action === 'return') setReturning(false);
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <details className="vd-cover-record" open={!cover.returnedAt || openEntries > 0}>
    <summary>
      <span>
        <strong>{person}</strong>
        <small>Du {coverDate(cover.start)} au {coverDate(cover.end)}</small>
        {cover.returnedAt && openEntries > 0 && <small><span className="vd-tag is-warning">
          {openEntries} point{openEntries > 1 ? 's' : ''} à reprendre au retour
        </span></small>}
      </span>
      <span className="vd-flow-tag">{status}</span>
    </summary>
    <div className="vd-cover-body">
      {cover.entries.length ? <ul className="vd-cover-entries">{cover.entries.map(entry => <li key={entry.id}>
        <div><strong>{entry.text}</strong><small>{entry.author} · {coverDate(activityDay(entry.at))}</small></div>
        {canLog && !entry.done ? <Button variant="secondary" disabled={busy} onClick={() => void change({action:'resolve',entryId:entry.id})}>Marquer fait</Button> :
          <span className="vd-flow-tag">{entry.done ? 'Fait' : 'À reprendre'}</span>}
      </li>)}</ul> : <p>Aucune action consignée.</p>}
      {active && isReplacement && !cover.acknowledgedAt && <Button variant="secondary" disabled={busy}
        onClick={() => void change({action:'acknowledge'})}><Check size={16}/> Confirmer la prise en charge</Button>}
      {canLog && <form className="vd-cover-log" onSubmit={event => {event.preventDefault();void change({action:'add',text,done});}}>
        <DictationField clientId={clientId} voiceEnabled={voiceEnabled} label="Action ou point à transmettre" value={text} rows={2} maxLength={600} disabled={busy} required onValueChange={setText} placeholder="Ex. Julie a été relancée. Attendre le justificatif de l’avoir."/>
        <div><label><input type="checkbox" checked={done} disabled={busy} onChange={event => setDone(event.target.checked)}/> Action réalisée</label>
          <Button type="submit" variant="secondary" disabled={busy || !text.trim()}>Ajouter au journal</Button></div>
      </form>}
      {canReturn && !returning && <Button variant="secondary" disabled={busy} onClick={() => setReturning(true)}>
        {cover.start > today ? 'Annuler le remplacement' : 'Confirmer le retour du titulaire'}
      </Button>}
      {returning && <div className="vd-cover-confirm">
        <p>{cover.start > today ? 'Annuler ce remplacement planifié ?' : openEntries ?
          openEntries + (openEntries === 1 ? ' point reste' : ' points restent') + ' à reprendre. Ces informations resteront visibles dans le journal.' :
          'Le journal restera consultable après le retour.'}</p>
        <div><Button variant="secondary" onClick={() => setReturning(false)} disabled={busy}>Revenir</Button>
          <Button onClick={() => void change({action:'return'})} disabled={busy}>Confirmer</Button></div>
      </div>}
      {error && <p role="alert" className="form-error">{error}</p>}
    </div>
  </details>;
}

export const readinessItems = [
  {id:'unassigned', label:'Responsable à attribuer'},
  {id:'date', label:'Date à confirmer'},
  {id:'source', label:'Fiche à valider ou à lier'},
  {id:'blocked', label:'Blocage signalé'},
] as const;
export type ReadinessFilter = typeof readinessItems[number]['id'];

export function VatParticipants({campaign, members, mutate, onClose}: {
  campaign:State['campaigns'][number]; members:State['members']; mutate:Mutate; onClose:()=>void;
}) {
  const id = useId();
  const [values,setValues] = useState({contributorId:campaign.contributorId||'',readerId:campaign.readerId||'',validatorId:campaign.validatorId||''});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const roles = [
    ['contributorId','Qui transmet ?'],
    ['readerId','Qui reprend ?'],
    ['validatorId','Qui valide les consignes ?'],
  ] as const;
  const eligible = members.filter(member=>member.role==='admin'||!member.access||campaign.clientIds.every(client=>member.access?.includes(client)));
  const ready = Object.values(values).every(value=>Boolean(value)) && values.contributorId!==values.validatorId;
  async function save(event:FormEvent){
    event.preventDefault();
    if(!ready||busy)return;
    setBusy(true);
    setError('');
    try {
      await mutate('/campaigns/'+campaign.id+'/participants','PATCH',{...values,version:campaign.version},'Participants enregistrés.');
      onClose();
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <Modal title="Choisir les participants" subtitle={campaign.name} className="vd-flow-dialog"
    onClose={()=>{if(!busy)onClose();}} footer={<>
      <Button variant="secondary" disabled={busy} onClick={onClose}>Annuler</Button>
      <button className="button" type="submit" form={id} disabled={!ready||busy}>Enregistrer</button>
    </>}>
    <form id={id} className="vd-flow-form" onSubmit={event=>void save(event)}>
      <p>Chaque participant doit avoir accès aux dossiers. Une autre personne que celle qui transmet doit valider les consignes.</p>
      <div className="vd-flow-fields">{roles.map(([key,label])=><label className="vd-field-wide" key={key}>{label}
        <select value={values[key]} disabled={busy} required onChange={event=>setValues(current=>({...current,[key]:event.target.value}))}>
          <option value="">Choisir un membre</option>
          {eligible.filter(member=>key==='validatorId'?['admin','manager'].includes(member.role)&&member.id!==values.contributorId:true)
          .map(member=><option value={member.id} key={member.id}>{member.name}</option>)}
        </select></label>)}</div>
      {eligible.length<2&&<p>Donnez accès aux dossiers à un collègue depuis les paramètres du cabinet avant de définir les participants.</p>}
      {error&&<p className="form-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

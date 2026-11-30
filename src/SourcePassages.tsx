import DictationField from './DictationField';
import {lazy, Suspense, useEffect, useRef, useState, type FormEvent} from 'react';
import {FileText, Highlighter, Pencil, Tag, Trash2} from 'lucide-react';
import {api} from './api';
import type {Source, SourcePassage, State, User} from './types';
import {Button, Loading, Modal} from './ui';
import './source-passages.css';

type Mutation = (path: string, method: string, body?: unknown, message?: string) => Promise<unknown>;
type Span = {start: number; end: number};
const PassageBoard = lazy(() => import('./PassageBoard'));

function sourceOffset(text: string, offset: number) {
  let index = 0;
  // A textarea presents CRLF as one character. The source retains its original offsets.
  for (let position = 0; position < offset && index < text.length; position++) {
    if (text[index] === '\r' && text[index + 1] === '\n') index++;
    index++;
  }
  return index;
}

function usePassages(path: string | null, refreshKey?: unknown) {
  const [result, setResult] = useState<{path: string; entries: SourcePassage[]; error?: string}>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;
    let active = true;
    api<SourcePassage[]>(path).then(entries => {
      if (active) setResult({path, entries});
    }).catch(error => {
      if (active) setResult({path, entries: [], error: (error as Error).message});
    });
    return () => {active = false};
  }, [path, attempt, refreshKey]);

  return {result: result?.path === path ? result : undefined, reload: () => setAttempt(previous => previous + 1)};
}

function PassageTags({tags}: {tags: string[]}) {
  return <ul className="source-passage-tags" aria-label="Étiquettes">{tags.map(tag => <li key={tag}>{tag}</li>)}</ul>;
}

export function DossierPassages({data, clientId, onSource, mutate}: {
  data: State; clientId: string; onSource: (id: string, passageId?: string) => void; mutate: Mutation;
}) {
  const [open, setOpen] = useState(false);
  const [tag, setTag] = useState('');
  const [grouped, setGrouped] = useState(false);
  const {result, reload} = usePassages(open ? '/clients/' + clientId + '/source-passages' : null, data);
  const entries = result?.entries ?? [];
  const labels = (entry: SourcePassage) => entry.theme ? [entry.theme,...entry.tags] : entry.tags;
  const tags = [...new Set(entries.flatMap(labels))].sort((a, b) => a.localeCompare(b, 'fr'));
  const filter = tags.includes(tag) ? tag : '';
  const visible = filter ? entries.filter(entry => labels(entry).includes(filter)) : entries;

  return <details className="dossier-passages" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><Highlighter size={17} aria-hidden="true"/> Passages annotés</summary>
    {open && <div className="dossier-passages-body">
      {!result && <Loading text="Chargement des passages…"/>}
      {result?.error && <div role="alert"><p>{result.error}</p><Button variant="secondary" onClick={reload}>Réessayer</Button></div>}
      {result && !result.error && <>
        {entries.length > 0 && <div className="passage-view-switch" aria-label="Affichage des passages">
          <button type="button" className="button secondary" aria-pressed={!grouped} onClick={()=>setGrouped(false)}>Liste</button>
          <button type="button" className="button secondary" aria-pressed={grouped} onClick={()=>setGrouped(true)}>Par thème</button>
        </div>}
        {!grouped && tags.length > 0 && <label className="passage-filter"><Tag size={16} aria-hidden="true"/>
          <select aria-label="Filtrer les passages par étiquette" value={filter} onChange={event => setTag(event.target.value)}>
            <option value="">Toutes les étiquettes</option>
            {tags.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>}
        {entries.length === 0 && <p className="muted">Ouvrez une source et sélectionnez le texte à annoter.</p>}
        {grouped && entries.length > 0 && <Suspense fallback={<Loading text="Chargement des thèmes…"/>}>
          <PassageBoard entries={entries.filter(passage => passage.current)} user={data.user} onSource={onSource} mutate={mutate}/>
        </Suspense>}
        {!grouped && visible.length > 0 && <ul className="source-passage-list">{visible.map(passage => <li key={passage.id}>
          <button type="button" className="text-button passage-link" onClick={() => onSource(passage.sourceId, passage.id)}>
            <FileText size={16} aria-hidden="true"/> {passage.sourceName} · v{passage.sourceVersion}
          </button>
          {passage.excerpt ? <blockquote>{passage.excerpt}</blockquote> : <small>Version précédente</small>}
          {passage.note && <p>{passage.note}</p>}
          {passage.tags.length > 0 && <PassageTags tags={passage.tags}/>}
        </li>)}</ul>}
      </>}
    </div>}
  </details>;
}

export function SourceDocument({source, initialPassageId, user, mutate, onClose,voiceEnabled=false}: {
  source: Source; initialPassageId?: string; user: User; mutate: Mutation; onClose: () => void;voiceEnabled?:boolean;
}) {
  const writable = user.role !== 'reader';
  const content = source.text ?? '';
  const path = '/sources/' + source.id + '/passages';
  const {result,reload} = usePassages(writable ? path : null);
  const [activeId, setActiveId] = useState(initialPassageId ?? '');
  const [selection, setSelection] = useState<Span>();
  const [form, setForm] = useState<{range: Span; existing?: SourcePassage}>();
  const [tags, setTags] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const documentText = useRef<HTMLParagraphElement>(null);
  const highlighted = useRef<HTMLElement>(null);
  const annotations = result?.entries ?? [];
  const active = annotations.find(item => item.id === activeId);
  const mark = active?.current ? active : undefined;

  function captureKeyboardSelection({currentTarget}: {currentTarget: HTMLTextAreaElement}) {
    const {selectionStart,selectionEnd}=currentTarget;
    setSelection(selectionEnd>selectionStart
      ? {start:sourceOffset(content,selectionStart),end:sourceOffset(content,selectionEnd)}
      : undefined);
  }

  useEffect(() => {
    if (!writable) return;
    function captureSelection() {
      const paragraph = documentText.current;
      const selected = document.getSelection();
      if (!paragraph || !selected?.rangeCount || selected.isCollapsed) return;
      const range = selected.getRangeAt(0);
      if (!paragraph.contains(range.startContainer) || !paragraph.contains(range.endContainer)) return;
      const prefix = range.cloneRange();
      prefix.selectNodeContents(paragraph);
      prefix.setEnd(range.startContainer, range.startOffset);
      const start = prefix.toString().length;
      setSelection({start, end: start + range.toString().length});
    }
    document.addEventListener('selectionchange', captureSelection);
    return () => document.removeEventListener('selectionchange', captureSelection);
  }, [writable]);

  useEffect(() => {
    highlighted.current?.scrollIntoView({block:'nearest'});
  }, [mark?.id]);

  function startEdit(range: Span, existing?: SourcePassage) {
    setForm({range, existing});
    setTags(existing?.tags.join(', ') ?? '');
    setNote(existing?.note ?? '');
    setError('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy || !form) return;
    setError('');
    setBusy(true);
    const details = {note, tags: tags.split(',').map(tag => tag.trim()).filter(Boolean)};
    try {
      const existing = form.existing;
      const saved = (existing
        ? await mutate('/source-passages/' + existing.id, 'PATCH', {version: existing.version, ...details})
        : await mutate(path, 'POST', {sourceVersion: source.version, ...form.range, ...details})) as SourcePassage;
      setSelection(undefined);
      setForm(undefined);
      setActiveId(saved.id);
      reload();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(passage: SourcePassage) {
    if (busy || !window.confirm('Retirer cette annotation ?')) return;
    setBusy(true);
    setError('');
    try {
      await mutate('/source-passages/' + passage.id, 'PATCH', {version: passage.version, remove: true});
      if (activeId === passage.id) setActiveId('');
      if (form?.existing?.id === passage.id) setForm(undefined);
      reload();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const validSelection = selection && selection.end - selection.start <= 1200 && content.slice(selection.start, selection.end).trim();
  return <Modal title={source.name} subtitle={'Texte source · version ' + source.version} wide onClose={onClose}>
    <div className={'source-reading' + (writable ? ' source-reading-annotate' : '')}>
      <div className="source-document">
        <div className="source-document-label"><FileText size={16} aria-hidden="true"/>Source {source.type.toUpperCase()}<span>v{source.version}</span></div>
        <p ref={documentText} className="source-reading-text">{mark
          ? <>{content.slice(0, mark.start)}<mark ref={highlighted}>{content.slice(mark.start, mark.end)}</mark>{content.slice(mark.end)}</>
          : content}</p>
        {writable && <details className="source-keyboard">
          <summary>Sélectionner un passage au clavier</summary>
          <textarea aria-label="Texte source à sélectionner" readOnly rows={5} value={content}
            onSelect={captureKeyboardSelection} onKeyUp={captureKeyboardSelection} onPointerUp={captureKeyboardSelection}/>
        </details>}
      </div>
      {writable && <section className="source-annotations" aria-label="Annotations de la source">
        <h3><Highlighter size={17} aria-hidden="true"/> Annotations</h3>
        <p className="muted">Sélectionnez un passage, puis ajoutez une note ou une étiquette.</p>
        <Button variant="secondary" disabled={!validSelection || busy} onClick={() => selection && startEdit(selection)}>
          <Highlighter size={16} aria-hidden="true"/> Annoter la sélection
        </Button>
        {selection && !validSelection && <p className="muted">Sélectionnez au maximum 1 200 caractères de texte.</p>}
        {form && <form className="source-annotation-form" onSubmit={save}>
          <blockquote>{form.existing?.current === false ? 'Version précédente' : content.slice(form.range.start, form.range.end)}</blockquote>
          <DictationField clientId={source.client??''} voiceEnabled={voiceEnabled} label="Note" rows={3} maxLength={1500} disabled={busy} value={note} onValueChange={setNote}/>
          <label>Étiquettes<input value={tags} maxLength={200} onChange={event => setTags(event.target.value)} placeholder="Séparez-les par des virgules"/></label>
          <div className="source-annotation-actions">
            <Button type="submit" disabled={busy}>Enregistrer</Button>
            <Button variant="ghost" disabled={busy} onClick={() => {setForm(undefined);setError('')}}>Annuler</Button>
          </div>
        </form>}
        {error && <p role="alert" className="form-error">{error}</p>}
        {result?.error && <div role="alert"><p>{result.error}</p><Button variant="ghost" onClick={reload}>Réessayer</Button></div>}
        {!result && <Loading text="Chargement des annotations…"/>}
        {annotations.length > 0 && <ul className="source-passage-list">{annotations.map(passage => {
          const editable = user.role !== 'contributor' || passage.authorId === user.id;
          return <li key={passage.id} data-active={activeId === passage.id}>
            <div className="source-passage-meta"><small>{passage.author} · v{passage.sourceVersion}</small>
              {editable && <>
                <button type="button" className="icon-button" aria-label="Modifier cette annotation" disabled={busy} onClick={() => startEdit(passage, passage)}><Pencil size={15}/></button>
                <button type="button" className="icon-button" aria-label="Retirer cette annotation" disabled={busy} onClick={() => void remove(passage)}><Trash2 size={15}/></button>
              </>}
            </div>
            {passage.current ? <button type="button" className="text-button passage-link" aria-pressed={activeId === passage.id}
              onClick={() => {setActiveId(passage.id); if (activeId === passage.id) highlighted.current?.scrollIntoView({block:'nearest'})}}>{passage.excerpt}</button>
              : <small>Passage lié à une version précédente</small>}
            {passage.note && <p>{passage.note}</p>}
            {passage.tags.length > 0 && <PassageTags tags={passage.tags}/>}
          </li>;
        })}</ul>}
      </section>}
    </div>
  </Modal>;
}


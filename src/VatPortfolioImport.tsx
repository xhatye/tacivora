import {useId, useRef, useState, type FormEvent} from 'react';
import {ArrowDownToLine, Check, FileSpreadsheet, Upload} from 'lucide-react';
import {api} from './api';
import {portfolioFormats, readPortfolioWorkbook, type PortfolioCell, type PortfolioSheet} from './portfolio-workbook';
import {Button, dateFr, Modal} from './ui';
import type {State} from './types';
import {
  normalizePortfolioText, parisToday, portfolioFields, portfolioLimit, portfolioPeriodError, portfolioReference, portfolioRowError, validPortfolioDate,
  type PortfolioField, type PortfolioImportResult, type PortfolioImportRow,
} from './vat-portfolio';

type Mapping = Partial<Record<PortfolioField, number>>;
type Props = {
  data: State;
  campaignId?: string;
  onClose: () => void;
  onImported: (result: PortfolioImportResult) => void;
};

function cellText(cell: PortfolioCell | undefined) {
  return String(cell ?? '').trim();
}

function deadline(value: string) {
  const parts = value.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);
  if (!parts) return value;
  const [, day, month, year] = parts;
  return year + '-' + month.padStart(2, '0') + '-' + day.padStart(2, '0');
}

function sheetSetup(sheet: PortfolioSheet) {
  const headerIndex = sheet.data.findIndex(row => row.some(cell => cellText(cell)));
  const headers = (sheet.data[headerIndex] || []).map(cellText);
  const mapping: Mapping = {};
  for (const [key, , aliases] of portfolioFields) {
    const index = headers.findIndex(header => (aliases as readonly string[]).includes(normalizePortfolioText(header)));
    if (index >= 0) mapping[key] = index;
  }
  return {headers, headerIndex, mapping};
}

export default function VatPortfolioImport({data, campaignId, onClose, onImported}: Props) {
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const importId = useRef('');
  const importingCampaigns = data.campaigns.filter(campaign => ['collecte', 'revue'].includes(campaign.status));
  const [target, setTarget] = useState(importingCampaigns.some(campaign => campaign.id === campaignId) ? campaignId! : '');
  const [scope, setScope] = useState<'fictional' | 'real'>('fictional');
  const [name, setName] = useState('Reprise du portefeuille TVA');
  const [due, setDue] = useState(parisToday());
  const [sheets, setSheets] = useState<PortfolioSheet[]>([]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [mapping, setMapping] = useState<Mapping>({});
  const [filename, setFilename] = useState('');
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<'idle' | 'reading' | 'saving'>('idle');
  const sheet = sheets[sheetIndex];
  const {headers, headerIndex} = sheet ? sheetSetup(sheet) : {headers: [], headerIndex: -1};
  const mappedIndices = Object.values(mapping).filter(column => column !== undefined);
  const mappingValid = mapping.reference !== undefined && mapping.name !== undefined &&
    new Set(mappedIndices).size === mappedIndices.length;
  const rows = sheet ? sheet.data.slice(headerIndex + 1).flatMap((cells, index) => {
    const row = {line: headerIndex + index + 2} as PortfolioImportRow;
    for (const [key] of portfolioFields) {
      const column = mapping[key];
      const value = column === undefined ? '' : cellText(cells[column]);
      row[key] = key === 'deadline' ? deadline(value) : value;
    }
    return Object.keys(row).some(key => key !== 'line' && row[key as PortfolioField]) ? [row] : [];
  }) : [];
  const clientByRef = new Map(data.clients.map(client => [portfolioReference(client.reference || ''), client]));
  const periods = new Map((data.handoverPlans || []).filter(plan => plan.campaignId === target)
    .map(plan => [plan.client, plan.vat?.period]));
  const seen = new Set<string>();
  const checks = rows.slice(0, portfolioLimit).map(row => {
    const ref = portfolioReference(row.reference);
    const duplicate = Boolean(ref && seen.has(ref));
    seen.add(ref);
    const client = clientByRef.get(ref);
    const problem = portfolioRowError(row) || (duplicate ? 'Référence déjà présente dans ce fichier.' : '') ||
      (client && (client.dataScope || 'fictional') !== scope ? 'Le dossier existant est d’un autre type.' : '') ||
      (client ? portfolioPeriodError(periods.get(client.id), row.period) : '');
    return {row, client, problem};
  });
  const issues = checks.filter(check => check.problem).length;
  const busy = phase !== 'idle';

  function selectSheet(next: PortfolioSheet[], index: number) {
    setSheets(next);
    setSheetIndex(index);
    setMapping(sheetSetup(next[index]).mapping);
  }

  async function read(file: File) {
    setError('');
    setSheets([]);
    setMapping({});
    setFilename('');
    setPhase('reading');
    try {
      const workbook = await readPortfolioWorkbook(file);
      if (!workbook.length) {
        setError('Ce fichier ne contient aucune feuille.');
        return;
      }
      const first = workbook.findIndex(item => {
        const columns = sheetSetup(item).mapping;
        return columns.reference !== undefined && columns.name !== undefined;
      });
      selectSheet(workbook, first < 0 ? 0 : first);
      setFilename(file.name);
      importId.current = crypto.randomUUID();
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setPhase('idle');
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if(data.user.role!=='admin'){setError('L’administration du cabinet doit confirmer cet import. Vous pouvez préparer le tableau et télécharger le modèle.');return;}
    if (busy || !rows.length || issues || !mappingValid || rows.length > portfolioLimit) return;
    setPhase('saving');
    setError('');
    try {
      const result = await api<PortfolioImportResult>('/vat/portfolio-import', 'POST', {
        rows, importId: importId.current, campaignId: target, dataScope: scope, name, due,
      });
      onImported(result);
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setPhase('idle');
    }
  }

  return <Modal title="Importer un portefeuille TVA" subtitle="Préparez un tableau avec une ligne par dossier TVA." wide className="vd-flow-dialog"
    onClose={() => {if (!busy) onClose();}}
    footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>Annuler</Button>
      <button type="submit" className="button" form={id}
        disabled={data.user.role!=='admin' || busy || !mappingValid || !rows.length || rows.length > portfolioLimit || Boolean(issues) || (!target && (!name.trim() || !due))}>
        <Check size={16}/>{phase === 'saving' ? 'Import en cours…' : rows.length ? 'Importer ' + rows.length + (rows.length === 1 ? ' dossier' : ' dossiers') : 'Importer les dossiers'}
      </button></>}>
    <form id={id} className="vd-flow-form" onSubmit={event => void submit(event)}>{data.user.role!=='admin'&&<p className="hw-note">Vous pouvez préparer le tableur et télécharger le modèle. L’administration du cabinet confirme l’import des dossiers.</p>}
      <div className="vd-upload">
        <span className="vd-flow-icon"><FileSpreadsheet size={22}/></span>
        <div><strong>{filename || 'Sélectionnez votre fichier'}</strong><p>XLSX, XLS, ODS, CSV, TSV · 1 Mo · 100 dossiers maximum par passation</p></div>
        <input ref={fileInput} type="file" accept={portfolioFormats.join(',')} aria-label="Fichier du portefeuille" hidden disabled={busy}
          onChange={event => {const file = event.target.files?.[0]; event.target.value = ''; if (file) void read(file);}}/>
        <Button variant="secondary" disabled={busy} onClick={() => fileInput.current?.click()}>
          <Upload size={16}/>{phase === 'reading' ? 'Lecture…' : filename ? 'Changer de fichier' : 'Choisir un fichier'}
        </Button>
      </div>
      <div className="vd-import-guide">
        <a href="/examples/portefeuille-tva.xlsx" download><ArrowDownToLine size={15}/> Télécharger un exemple Excel</a>
        {data.demo && <p>Dans la démo, utilisez uniquement des données fictives.</p>}
      </div>
      {sheet && <>
        <div className="vd-flow-fields">
          <label>Ajouter les dossiers à<select value={target} disabled={busy} onChange={event => setTarget(event.target.value)}>
            <option value="">Une nouvelle passation</option>
            {importingCampaigns.map(campaign => <option value={campaign.id} key={campaign.id}>{campaign.name}</option>)}
          </select></label>
          <label>Type de dossiers<select value={scope} disabled={busy} onChange={event => setScope(event.target.value === 'real' ? 'real' : 'fictional')}>
            <option value="fictional">Fictifs</option>
            {data.realDataAllowed && <option value="real">Réels</option>}
          </select></label>
          {!target && <>
            <label>Nom de la passation<input value={name} disabled={busy} required maxLength={140} onChange={event => setName(event.target.value)}/></label>
            <label>Date de la reprise<input type="date" value={due} disabled={busy} required onChange={event => setDue(event.target.value)}/></label>
          </>}
          {sheets.length > 1 && <label>Feuille du classeur<select value={sheetIndex} disabled={busy} onChange={event => selectSheet(sheets, Number(event.target.value))}>
            {sheets.map((item, index) => <option value={index} key={index}>{item.sheet}</option>)}
          </select></label>}
        </div>
        <details className="vd-field-mapping" open={!mappingValid || undefined}>
          <summary>Correspondance des colonnes <span>{mappedIndices.length} sur {portfolioFields.length}</span></summary>
          <p>Associez « Référence dossier » et « Nom du dossier ». Vous pouvez aussi reprendre le responsable, l’échéance et les actions déjà notées.</p>
          <div className="vd-flow-fields">{portfolioFields.map(([key, label]) => <label key={key}>{label}<select value={mapping[key] ?? ''} disabled={busy}
            onChange={event => {const value = event.target.value; setMapping(current => ({...current,[key]:value === '' ? undefined : Number(value)}));}}>
            <option value="">Ignorer cette colonne</option>
            {headers.map((header,index) => header && <option key={index} value={index}>{header}</option>)}
          </select></label>)}</div>
        </details>
        {mappingValid && <section className="vd-import-preview">
          <h3>Aperçu de l’import · {rows.length} dossier{rows.length === 1 ? '' : 's'}</h3>
          <p>Les dossiers sont rapprochés par référence. L’import complète les champs vides. Les échéances affichées seront reprises telles quelles.</p>
          <p>Le responsable est repris si son nom ou son e-mail correspond à un membre déjà autorisé sur le dossier.</p>
          {rows.length > portfolioLimit ? <p role="alert" className="form-error">Cette feuille contient plus de 100 dossiers. Réduisez la liste avant de continuer.</p> :
            rows.length ? <ul aria-label="Lignes du portefeuille">{checks.map(({row, client, problem}) => <li key={row.line}>
              <div><strong>{client?.name || row.name || 'Dossier sans nom'}</strong><small>Ligne {row.line} · {row.reference || 'Référence manquante'}</small></div>
              <div><span>{row.deadline && validPortfolioDate(row.deadline) ? dateFr(row.deadline) : 'Date à confirmer'}</span><small>{row.responsible || 'À attribuer'}</small></div>
              <div>{problem ? <span className="vd-import-issue">{problem}</span> : <span className="vd-flow-tag">{client ? 'Dossier existant' : 'Nouveau dossier'}</span>}</div>
            </li>)}</ul> : <p role="alert">Cette feuille ne contient aucun dossier avec ces colonnes.</p>}
        </section>}
      </>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

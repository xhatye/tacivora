import {useEffect, useRef, useState, type FormEvent} from 'react';
import {ArrowRight, Building2, Check, CircleHelp, FileText, FolderOpen, LockKeyhole} from 'lucide-react';
import {api} from './api';
import ActivityPicker from './ActivityPicker';
import {Brand, Button} from './ui';
import type {State} from './types';
import './cabinet-onboarding.css';

const examples = [
  {name: 'Boulangerie des Tilleuls', sector: 'Boulangerie et boulangerie-pâtisserie', label: 'Boulangerie'},
  {name: 'Atelier des Dunes', sector: 'Activités spécialisées de design', label: 'Studio de design'},
  {name: 'Maison du Midi', sector: 'Restauration traditionnelle', label: 'Restaurant'}
];

function defaultDueDate() {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}

export default function CabinetOnboarding({state, onRefresh}: {state: State | null; onRefresh: () => Promise<void>}) {
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [clientName, setClientName] = useState('');
  const [sector, setSector] = useState('');
  const [due, setDue] = useState(defaultDueDate);
  const [pending, setPending] = useState<'create' | 'skip' | null>(null);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const step = state ? 2 : 1;
  const previousStep = useRef(step);
  const workspaceUrl = '/espace' + window.location.search;
  const complete = state?.tenant.onboardingStep === 4;

  useEffect(() => {
    if (previousStep.current !== step) heading.current?.focus();
    previousStep.current = step;
  }, [step]);

  async function run(action: 'create' | 'skip', work: () => Promise<void>) {
    if (pending) return;
    setPending(action);
    setError('');
    try {
      await work();
    } catch (failure) {
      setError((failure as Error).message || 'Impossible d’enregistrer. Réessayez.');
      setPending(null);
    }
  }

  function saveCabinet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !displayName.trim()) {
      setError('Renseignez le nom du cabinet et votre nom dans l’équipe.');
      return;
    }
    void run('create', async () => {
      await api('/onboarding/cabinet', 'POST', {name: name.trim(), displayName: displayName.trim()});
      await onRefresh();
      setPending(null);
    });
  }

  function saveDossier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clientName.trim()) {
      setError('Renseignez le nom du dossier fictif.');
      return;
    }
    void run('create', async () => {
      await api('/onboarding/first-passation', 'POST', {clientName: clientName.trim(), sector: sector.trim(), due, shareWithTeam: false});
      window.location.assign(workspaceUrl);
    });
  }

  function skipDossier() {
    void run('skip', async () => {
      await api('/onboarding', 'PATCH', {step: 4});
      window.location.assign(workspaceUrl);
    });
  }

  return <div className="cabinet-onboarding">
    <header className="ob-top">
      <a href="/" aria-label="Tacivora, accueil"><Brand/></a>
      <a href="/aide"><CircleHelp size={17} aria-hidden="true"/> Aide</a>
    </header>
    <main className="ob-main">
      {complete ? <section className="ob-complete">
        <span className="ob-mark"><Check size={23} aria-hidden="true"/></span>
        <h1>Votre cabinet est prêt</h1>
        <a className="button ob-primary" href={workspaceUrl}>Ouvrir le cabinet <ArrowRight size={17}/></a>
      </section> : <>
        <ol className="ob-steps" aria-label="Progression de la configuration">
          {['Votre cabinet', 'Premier dossier'].map((label, index) => <li
            key={label} aria-current={step === index + 1 ? 'step' : undefined}
            className={step > index + 1 ? 'ob-step-done' : undefined}>
            <span>{step > index + 1 ? <Check size={15} aria-label="Terminé"/> : index + 1}</span>{label}
          </li>)}
        </ol>
        <div className="ob-layout">
          <section className="ob-card" aria-labelledby="onboarding-heading">
            <header className="ob-card-heading">
              <h1 id="onboarding-heading" ref={heading} tabIndex={-1}>
                {step === 1 ? 'Créez votre cabinet' : 'Créez votre premier dossier'}
              </h1>
              <p>{step === 1
                ? 'Donnez un nom à votre espace et choisissez le nom que verra votre équipe.'
                : 'Utilisez un dossier fictif pour essayer la passation. Vous pouvez partir d’un exemple ou remplir les champs.'}</p>
            </header>
            <form className="ob-form" onSubmit={step === 1 ? saveCabinet : saveDossier}>
              <fieldset disabled={!!pending}>
                {step === 1 ? <>
                  <label>Nom du cabinet
                    <input autoComplete="organization" required maxLength={120} value={name}
                      onChange={event => setName(event.target.value)} placeholder="Ex. Cabinet Horizon"/>
                  </label>
                  <label>Votre nom dans l’équipe
                    <input autoComplete="name" required maxLength={120} value={displayName}
                      onChange={event => setDisplayName(event.target.value)} placeholder="Prénom et nom"/>
                  </label>
                </> : <>
                  <div className="ob-examples" role="group" aria-label="Exemples de dossiers fictifs">
                    {examples.map(example => <button type="button" key={example.name}
                      aria-pressed={clientName === example.name && sector === example.sector}
                      onClick={() => {setClientName(example.name); setSector(example.sector);}}>
                      <FolderOpen size={15} aria-hidden="true"/>{example.label}
                    </button>)}
                  </div>
                  <label>Nom du dossier fictif
                    <input required maxLength={120} value={clientName}
                      onChange={event => setClientName(event.target.value)} placeholder="Ex. Atelier des Dunes"/>
                  </label>
                  <ActivityPicker value={sector} onChange={setSector}/>
                  <label>Date cible de la passation
                    <input required type="date" value={due} onChange={event => setDue(event.target.value)}/>
                  </label>
                </>}
              </fieldset>
              {error && <p role="alert" className="ob-error">{error}</p>}
              <footer className="ob-actions">
                <Button type="submit" className="ob-primary" disabled={!!pending}>
                  {pending === 'create' ? 'Enregistrement…' : step === 1 ? 'Créer le cabinet' : 'Commencer la passation'}
                  <ArrowRight size={17} aria-hidden="true"/>
                </Button>
                {step === 2 && <button className="ob-skip" disabled={!!pending} type="button" onClick={skipDossier}>
                  {pending === 'skip' ? 'Ouverture du cabinet…' : 'Créer le dossier plus tard'}
                </button>}
              </footer>
            </form>
          </section>
          <aside className="ob-aside" aria-label="Aperçu de votre espace">
            <div className="ob-preview">
              <span className="ob-mark"><Building2 size={22} aria-hidden="true"/></span>
              <div><small>Cabinet</small><strong>{state?.tenant.name || name.trim() || 'Votre cabinet'}</strong></div>
            </div>
            <div className="ob-preview">
              <span className="ob-mark"><FileText size={20} aria-hidden="true"/></span>
              <div><small>Dossier fictif</small><strong>{clientName.trim() || 'Premier dossier'}</strong>{sector.trim() && <small>{sector.trim()}</small>}</div>
            </div>
            <p><LockKeyhole size={16} aria-hidden="true"/> Vous pourrez inviter vos collègues depuis votre espace après la configuration.</p>
          </aside>
        </div>
      </>}
    </main>
  </div>;
}

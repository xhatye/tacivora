import {useEffect, useRef, useState} from 'react';
import {ArrowDownRight, ArrowRight, BookOpen, CalendarDays, ChevronDown, ClipboardCheck, LifeBuoy, Search, ShieldCheck, Users, X} from 'lucide-react';
import {helpSections, searchHelp, type HelpArticle} from './help-content';
import './help-center.css';

const sectionIcons = {
  demarrer: BookOpen,
  reprise: ClipboardCheck,
  equipe: Users,
  donnees: ShieldCheck,
};

export default function HelpCenter() {
  const [query, setQuery] = useState('');
  const [hash, setHash] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const searching = Boolean(query.trim());
  const visibleSections = searchHelp(query);
  const matches = visibleSections.flatMap(section => section.articles);
  const count = matches.length;

  useEffect(() => {
    function followHash() {
      const id = window.location.hash.slice(1);
      setHash(id);
      if (helpSections.some(section => section.articles.some(article => article.id === id))) {
        requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({block: 'start'}));
      }
    }
    followHash();
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, []);

  function clearSearch() {
    setQuery('');
    input.current?.focus();
  }

  function openShortcut(id: string) {
    const answer = document.getElementById(id);
    if (answer instanceof HTMLDetailsElement) answer.open = true;
  }

  return <main className="help-center">
    <header className="help-hero" aria-labelledby="help-title">
      <div className="help-hero-inner help-container">
        <div className="help-intro">
          <p className="help-eyebrow"><LifeBuoy size={16} aria-hidden="true"/> Aide Tacivora</p>
          <h1 id="help-title">Comment peut‑on vous aider&nbsp;?</h1>
          <p className="help-lead">Préparez une passation, reprenez un dossier ou résolvez un problème d’accès au cabinet.</p>

          <form className="help-search" role="search" aria-label="Rechercher dans l’aide" onSubmit={event => {
            event.preventDefault();
            if (searching) resultsHeading.current?.focus();
          }}>
            <label htmlFor="help-search-field" className="help-search-label">Rechercher un sujet</label>
            <div className="help-search-field">
              <Search size={21} aria-hidden="true"/>
              <input ref={input} id="help-search-field" type="search" value={query} autoComplete="off"
                onChange={event => setQuery(event.target.value)} aria-controls="help-guides"
                placeholder="Invitation, reprise TVA, facture…"/>
              {searching && <button type="button" aria-label="Effacer la recherche" onClick={clearSearch}><X size={18} aria-hidden="true"/></button>}
            </div>
            <div className="help-search-feedback">
              {searching ? <>
                <span role="status">{count ? count+' réponse'+(count > 1 ? 's' : '') : 'Aucune réponse trouvée'}</span>
                {count > 0 && <a href="#help-guides">Voir les résultats <ArrowDownRight size={15} aria-hidden="true"/></a>}
              </> : <>
                <a href="#invitation-bloquee" onClick={() => openShortcut('invitation-bloquee')}>Invitation expirée</a>
                <a href="#valider-une-fiche" onClick={() => openShortcut('valider-une-fiche')}>Valider une fiche</a>
                <a href="#preparer-la-tva" onClick={() => openShortcut('preparer-la-tva')}>Reprise TVA</a>
              </>}
            </div>
          </form>
        </div>

        <aside className="help-demo" aria-labelledby="help-demo-title">
          <span className="help-demo-icon"><CalendarDays size={24} aria-hidden="true"/></span>
          <div>
            <p className="help-demo-label">Exercice sur dossier fictif</p>
            <h2 id="help-demo-title">Prenez le relais sur Atelier Lumière.</h2>
          </div>
          <p className="help-demo-summary">Repérez l’action prioritaire, vérifiez sa source et identifiez les pièces manquantes.</p>
          <a className="help-demo-link" href="/demo?parcours=tva">Essayer la reprise TVA <ArrowRight size={17} aria-hidden="true"/></a>
        </aside>
      </div>
    </header>

    {!searching && <nav className="help-topic-nav help-container" aria-label="Thèmes de l’aide">
      {helpSections.map(section => {
        const Icon = sectionIcons[section.id as keyof typeof sectionIcons];
        return <a key={section.id} href={'#'+section.id} className="help-topic">
          <span className="help-topic-icon"><Icon size={21} aria-hidden="true"/></span>
          <strong>{section.title}</strong>
          <ArrowDownRight className="help-topic-arrow" size={17} aria-hidden="true"/>
        </a>;
      })}
    </nav>}

    <div className="help-guides help-container" id="help-guides">
      <div className="help-guides-intro">
        <h2 ref={resultsHeading} tabIndex={-1}>{searching ? 'Résultats de recherche' : 'Guides et réponses'}</h2>
        {!searching && <p>Choisissez un sujet pour afficher les étapes dans le logiciel.</p>}
      </div>
      {visibleSections.length ? visibleSections.map(section => (
        <section className="help-group" key={section.id} id={section.id} aria-labelledby={'heading-'+section.id}>
          <div className="help-group-label">
            <h3 id={'heading-'+section.id}>{section.title}</h3>
            {!searching && <p>{section.description}</p>}
          </div>
          <div className="help-articles">
            {section.articles.map(article => <HelpAnswer key={article.id+(searching ? '-result' : '')}
              article={article} open={hash === article.id || (searching && count === 1)}/>)}
          </div>
        </section>
      )) : <div className="help-empty">
        <Search size={27} aria-hidden="true"/>
        <div><h3>Aucun guide pour cette recherche</h3><p>Essayez un terme plus court comme « accès », « TVA » ou « facture ».</p></div>
        <button type="button" className="help-outline-link" onClick={clearSearch}>Afficher tous les guides</button>
      </div>}
    </div>

    <section className="help-support help-container" aria-labelledby="help-support-title">
      <span className="help-topic-icon"><LifeBuoy size={23} aria-hidden="true"/></span>
      <div>
        <h2 id="help-support-title">Besoin d’un coup de main&nbsp;?</h2>
        <p>Indiquez l’écran concerné et ce que vous cherchiez à faire. Gardez les données client dans votre cabinet.</p>
      </div>
      <a className="help-outline-link" href="/contact">Contacter l’assistance <ArrowRight size={16} aria-hidden="true"/></a>
    </section>
  </main>;
}

function HelpAnswer({article, open}: {article: HelpArticle; open: boolean}) {
  return <details className="help-answer" id={article.id} open={open || undefined}>
    <summary>{article.title}<span><ChevronDown size={17} aria-hidden="true"/></span></summary>
    <div className="help-answer-body">
      {article.intro && <p>{article.intro}</p>}
      {article.steps && <ol>{article.steps.map(step => <li key={step}>{step}</li>)}</ol>}
      {article.note && <p className="help-answer-note">{article.note}</p>}
      {article.link && <a href={article.link.href}>{article.link.label}<ArrowRight size={16} aria-hidden="true"/></a>}
    </div>
  </details>;
}


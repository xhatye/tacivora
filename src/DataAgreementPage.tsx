import {ArrowRight,FileCheck2} from 'lucide-react';
import document from '../shared/data-agreement.json';
import ProviderLogo from './ProviderLogo';
import {PUBLIC_CONTACT} from './public-information';
import './public-pathways.css';

export default function DataAgreementPage(){
  return <main className="pw-page pw-agreement">
    <header className="pw-intro pv-container">
      <div><p className="pw-version">Version {document.version} · Mode documentaire</p><h1>{document.title}</h1><p>{document.operator.name} · SIREN {document.operator.siren}<br/>{document.operator.address}<br/>Contact actuel <a href={'mailto:'+PUBLIC_CONTACT}>{PUBLIC_CONTACT}</a></p></div>
      <aside className="pw-agreement-action"><span className="pw-icon"><FileCheck2 size={23}/></span><p>L’administrateur habilité du cabinet peut renseigner ses coordonnées et accepter cet accord dans son espace. Le reçu est téléchargeable dans l’espace du cabinet. La création de dossiers réels s’ouvre après confirmation de l’abonnement et acceptation de cet accord.</p><a className="pv-btn pv-dark" href="/espace?agreement=1">Renseigner l’accord de mon cabinet <ArrowRight size={17}/></a></aside>
    </header>
    <div className="pw-agreement-layout pv-container">
      <nav aria-label="Sommaire de l’accord"><strong>Dans cet accord</strong>{document.sections.map((section,index)=><a key={section.title} href={'#article-'+(index+1)}>{section.title}</a>)}<a href="#prestataires">Annexe · prestataires</a><a href="#coordonnees">Coordonnées et instructions</a><a href="#references">Références</a></nav>
      <article className="pw-agreement-text">
        {document.sections.map((section,index)=><section id={'article-'+(index+1)} key={section.title}>
          <h2>{section.title}</h2>
          {section.paragraphs.map((p,i)=><p key={i}>{p}</p>)}
          {section.paragraphs.some(p=>p.includes(document.operator.contact))&&document.operator.contact!==PUBLIC_CONTACT&&
            <p>Pour toute nouvelle demande, écrivez à <a href={'mailto:'+PUBLIC_CONTACT}>{PUBLIC_CONTACT}</a>.</p>}
        </section>)}
        <section id="prestataires"><h2>Annexe — prestataires du périmètre documentaire</h2>
          <div className="pw-provider-grid">{document.providers.map(provider=><article key={provider.name}><header><ProviderLogo name={provider.name}/><h3>{provider.name}</h3></header><p>{provider.purpose}</p><p>{provider.location}</p><div><a href={provider.dpa} target="_blank" rel="noreferrer">{provider.dpaLabel} <ArrowRight size={14}/></a><a href={provider.subprocessors} target="_blank" rel="noreferrer">{provider.subprocessorsLabel} <ArrowRight size={14}/></a></div></article>)}</div>
        </section>
        <section id="coordonnees"><h2>Coordonnées et instructions du cabinet</h2><p>Le nom légal, l’adresse professionnelle, le représentant habilité, le contact des données et la description du périmètre saisis par le cabinet sont rattachés au reçu. Les dossiers autorisés et les habilitations restent gérés dans son espace. Ne saisissez dans ce formulaire aucun nom de client, document comptable ou secret.</p></section>
        <section id="references"><h2>Références</h2><ul>{document.references.map(item=><li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a></li>)}</ul><p><a href="/confidentialite">Notice de confidentialité</a> · <a href="/conditions-vente">Conditions de vente</a></p></section>
      </article>
    </div>
  </main>;
}

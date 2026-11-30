import {useState} from 'react';
import {ArrowDown,ArrowRight,ArrowUpRight,CalendarDays,FileText,FolderOpen,ShieldCheck,Sparkles,Users} from 'lucide-react';
import LandingField from './LandingField';
import LandingClip from './LandingClip';
import MarketingWorkflow from './MarketingWorkflow';
import PublicShell from './PublicShell';
import './marketing-site.css';
import './landing-relay.css';

const examples=[
  {question:'Quelles pièces faut-il récupérer ?',answer:'Vérifiez la liste de suivi des justificatifs et rapprochez-la des pièces reçues avant la prochaine revue.',source:'Rapprochement et pièces manquantes'},
  {question:'Par quoi commencer la reprise ?',answer:'Relisez le dernier compte rendu et la liste des justificatifs en attente. Repérez ensuite les actions qui restent ouvertes dans le dossier.',source:'Première semaine de reprise'},
  {question:'Où sont les justificatifs en attente ?',answer:'Les justificatifs sont réunis dans le dossier partagé Atelier Lumière. La liste de suivi est mise à jour chaque vendredi.',source:'Collecte des justificatifs'},
] as const;

const situations=[
  {title:'Départ d’un collaborateur',detail:'Consignez les habitudes du client avant le départ.',id:'depart',Icon:Users},
  {title:'Absence ou remplacement',detail:'Transmettez les échéances et les points ouverts.',id:'absence',Icon:CalendarDays},
  {title:'Arrivée au cabinet',detail:'Donnez au nouveau collègue ses premiers repères.',id:'arrivee',Icon:FolderOpen},
] as const;

function ExampleChat(){
  const [selection,setSelection]=useState(0);
  const example=examples[selection];
  return <div className="tv-chat-demo">
    <div className="tv-chat-demo-header"><span><Sparkles size={17} aria-hidden="true"/> Chat Tacivora</span><small>Exemple fictif</small></div>
    <div className="tv-chat-demo-body">
      <div className="tv-chat-prompts" role="group" aria-label="Questions d’exemple">
        {examples.map(({question},index)=><button key={question} type="button" aria-pressed={selection===index} onClick={()=>setSelection(index)}>{question}</button>)}
      </div>
      <div aria-live="polite"><div className="tv-chat-answer" key={example.question}>
        <p>{example.answer}</p>
        <div className="tv-chat-source"><FileText size={18} aria-hidden="true"/><div><strong>{example.source}</strong><small>Atelier Lumière · fiche validée</small></div></div>
      </div></div>
    </div>
    <a href="/demo/" className="tv-chat-demo-link">Poser une question dans la démo <ArrowUpRight size={15} aria-hidden="true"/></a>
  </div>;
}

export default function PremiumLanding(){
  return <PublicShell home><main className="tv-home-main tv-relay">
    <section className="tv-relay-hero" aria-labelledby="tv-title" data-section="hero">
      <LandingField/>
      <div className="tv-wrap tv-relay-opening">
        <p className="tv-kicker">Passations en cabinet comptable</p>
        <div className="tv-relay-hero-art" aria-hidden="true">
          <picture><source media="(max-width: 700px)" srcSet="/brand/relay/object-small.webp"/><img src="/brand/relay/object.webp" alt="" width="900" height="900" fetchPriority="high"/></picture>
        </div>
        <h1 id="tv-title">Passez <em>le relais.</em></h1>
        <div className="tv-relay-opening-footer">
          <div><p className="tv-relay-lead">Une passation garde les consignes, les pièces et les actions à reprendre dans le dossier. Le collègue qui prend la suite sait par où commencer.</p>
            <div className="tv-actions"><a className="tv-button" href="/demo/">Explorer la démo <ArrowRight size={17} aria-hidden="true"/></a><a className="tv-button tv-button-quiet" href="#fonctionnement">Voir la passation <ArrowDown size={16} aria-hidden="true"/></a></div>
          </div>
          <a href="#fonctionnement" className="tv-relay-index">Entretien · Relecture · Reprise <ArrowDown size={17} aria-hidden="true"/></a>
        </div>
      </div>
    </section>

    <MarketingWorkflow/>

    <section className="tv-relay-sources" id="produit" aria-labelledby="tv-product-title">
      <div className="tv-wrap">
        <div className="tv-relay-editorial">
          <div><p className="tv-kicker">Chat du cabinet</p><h2 id="tv-product-title">Remontez <em>à la source.</em></h2><p>Posez votre question avec vos mots. Le chat s’appuie sur les fiches validées auxquelles vous avez accès et affiche les références utilisées.</p></div>
          <img src="/brand/relay/evidence.webp" width="850" height="850" alt="" loading="lazy" decoding="async"/>
        </div>
        <div className="tv-relay-chat-collage">
          <div className="tv-relay-chat-still" aria-hidden="true"><img src="/product/portfolio-recherche.webp" alt="" loading="lazy" decoding="async"/></div>
          <ExampleChat/>
        </div>
      </div>
    </section>

    <section className="tv-relay-tva" id="reprise-tva">
      <div className="tv-wrap tv-relay-tva-layout">
        <LandingClip clip="/brand/portfolio-readiness.mp4" poster="/brand/portfolio-readiness.webp" label="Aperçu de la reprise TVA"/>
        <div><p className="tv-kicker">Suivi du portefeuille TVA</p><h2>Les prochaines <em>actions,</em> en vue.</h2><p>Repérez les échéances, les responsables et les contrôles à faire. Importez un portefeuille depuis un tableur pour suivre ses dossiers au même endroit.</p><a className="tv-text-link" href="/demo/?parcours=tva">Essayer le parcours TVA <ArrowUpRight size={17} aria-hidden="true"/></a></div>
      </div>
    </section>

    <section className="tv-relay-people" id="cas-usage">
      <div className="tv-wrap tv-relay-people-layout">
        <div className="tv-relay-people-copy"><p className="tv-kicker">Au cabinet</p><h2>L’équipe <em>change.</em></h2>
          <div className="tv-situation-list">{situations.map(({title,detail,id,Icon})=><a key={id} href={'/decouvrir/?cas='+id}>
            <span className="tv-situation-icon"><Icon size={22} aria-hidden="true"/></span><div><h3>{title}</h3><p>{detail}</p></div><ArrowUpRight size={20} aria-hidden="true"/>
          </a>)}</div>
        </div>
        <figure><img src="/brand/relay/handover.webp" width="1200" height="800" alt="Deux personnes se transmettent un dossier sur une table de travail." loading="lazy" decoding="async"/></figure>
      </div>
    </section>

    <section className="tv-relay-access" aria-labelledby="tv-trust-title"><div className="tv-wrap tv-relay-access-layout">
      <div><ShieldCheck size={25} aria-hidden="true"/><h2 id="tv-trust-title">Les bons dossiers <em>aux bonnes personnes.</em></h2></div>
      <div><p>Le cabinet attribue les droits par dossier. Une personne autorisée vérifie les fiches avant leur publication.</p><a className="tv-text-link" href="/securite/">Voir la sécurité et les accès <ArrowUpRight size={17} aria-hidden="true"/></a></div>
    </div></section>

    <section className="tv-final" id="essai-en-equipe"><div className="tv-wrap tv-final-layout">
      <div><h2>À vous de passer <em>le relais.</em></h2><p>La démo est accessible sans compte, sur des dossiers fictifs.</p></div>
      <div className="tv-actions"><a className="tv-button tv-button-light" href="/demo/">Ouvrir la démo <ArrowRight size={17} aria-hidden="true"/></a><a className="tv-button tv-button-quiet" href="/tarifs/">Comparer les offres</a></div>
    </div></section>
  </main></PublicShell>;
}

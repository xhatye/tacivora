import {useState,type FormEvent} from 'react';
import {ArrowRight,CalendarDays,Check,ClipboardCheck,Clock3,Users} from 'lucide-react';
import {PUBLIC_CONTACT,DEMO_REQUEST_HREF} from './public-information';
import './public-pathways.css';

const situations=['Un départ prévu','Une absence à préparer','Un portefeuille à reprendre','Une reprise de dossiers TVA','Je découvre le produit'];
const milestones=[
  {Icon:CalendarDays,title:'Définir le périmètre',text:'Choisissez une passation, jusqu’à trois dossiers fictifs et trois questions auxquelles le repreneur devra répondre.'},
  {Icon:Users,title:'Tester les trois rôles',text:'Une personne documente, une autre vérifie la fiche et sa source, puis un collègue reprend le dossier.'},
  {Icon:ClipboardCheck,title:'Décider avec votre équipe',text:'Au bout de 14 jours, comparez les réponses, les blocages et le temps total de préparation et de recherche.'},
];

export default function PilotPage(){
  const [situation,setSituation]=useState(situations[0]);
  const [size,setSize]=useState('5 à 15 personnes');
  const [timing,setTiming]=useState('Dans les 30 jours');
  const [tool,setTool]=useState('');
  const [draft,setDraft]=useState('');
  function prepare(event:FormEvent){
    event.preventDefault();
    setDraft(['Bonjour,','','Je souhaite préparer un essai Tacivora pour notre cabinet.','','Situation : '+situation,'Taille de l’équipe : '+size,'Échéance : '+timing,'Organisation actuelle : '+(tool.trim()||'À préciser ensemble'),'','Je propose de commencer par une passation et jusqu’à trois dossiers fictifs, avec un bilan au bout de 14 jours.','','Mes disponibilités :',''].join('\n'));
  }

  return <main className="pw-page pw-pilot">
    <header className="pw-intro pv-container">
      <div><span className="pw-version">Essai en équipe</span><h1>Préparez votre première passation.</h1><p>En 20 minutes, découvrez la reprise d’un dossier ou d’un portefeuille TVA avec votre équipe. La démonstration se fait sur des exemples fictifs et ne nécessite aucune carte bancaire.</p>
        <div className="pw-actions"><a className="pv-btn pv-dark" href="#preparer">Préparer un essai <ArrowRight size={17}/></a><a className="pv-text-link" href={DEMO_REQUEST_HREF}>Demander une démo de 20 min</a></div>
      </div>
      <aside className="pw-pilot-score"><span><Clock3 size={20}/> Proposition d’essai</span><div><strong>14</strong><p>jours pour tester<br/>une vraie situation de travail.</p></div><ul><li><Check size={17}/> Une passation</li><li><Check size={17}/> Jusqu’à trois dossiers fictifs</li><li><Check size={17}/> Un bilan avec l’équipe</li></ul></aside>
    </header>
    <section className="pv-container pw-pilot-method"><h2>Du premier dossier au bilan.</h2><div className="pw-contact-grid">{milestones.map(({Icon,title,text})=><article key={title}><span className="pw-icon"><Icon size={22}/></span><h3>{title}</h3><p>{text}</p></article>)}</div></section>
    <section className="pw-pilot-prepare pv-container" id="preparer">
      <div><h2>Parlons de votre passation.</h2><p>Décrivez votre contexte pour préparer un premier échange. Votre message s’affiche ici avant d’ouvrir votre messagerie.</p><a className="pv-text-link" href="/demo?vue=tva">Voir l’exemple TVA <ArrowRight size={17}/></a>
      <div className="pw-pilot-terms"><h3>Après l’essai</h3><p>La démonstration et la découverte sur données fictives sont gratuites. Les abonnements sont à <strong>149 € et 299 € / mois</strong>, sans TVA ajoutée (art. 293 B du CGI). Les dossiers réels sont accessibles après confirmation de l’abonnement et acceptation de l’accord de traitement dans l’espace du cabinet.</p><a href="/tarifs">Comparer les offres</a></div></div>
      <form className="pw-pilot-form" onSubmit={prepare}>
        <label className="pw-field">Que préparez-vous ?<select value={situation} onChange={event=>{setSituation(event.target.value);setDraft('')}}>{situations.map(item=><option key={item}>{item}</option>)}</select></label>
        <div className="pw-form-row"><label className="pw-field">Taille de l’équipe<select value={size} onChange={event=>{setSize(event.target.value);setDraft('')}}>{['1 à 4 personnes','5 à 15 personnes','16 à 30 personnes','Plus de 30 personnes'].map(item=><option key={item}>{item}</option>)}</select></label>
        <label className="pw-field">Échéance<select value={timing} onChange={event=>{setTiming(event.target.value);setDraft('')}}>{['Dans les 30 jours','Dans les 3 mois','Plus tard','À préciser'].map(item=><option key={item}>{item}</option>)}</select></label></div>
        <label className="pw-field">Comment faites-vous aujourd’hui ? <small>Facultatif</small><input maxLength={200} value={tool} onChange={event=>{setTool(event.target.value);setDraft('')}} placeholder="Ex. notes partagées, entretien, dossier de révision"/></label>
        <p>Évitez les noms de clients et les informations confidentielles.</p>
        <button type="submit" className="pv-btn pv-dark">Préparer mon message <ArrowRight size={17}/></button>
        {draft&&<div className="pw-pilot-draft"><label className="pw-field">Votre message<textarea readOnly rows={10} value={draft}/></label><a className="pv-btn pv-dark" href={'mailto:'+PUBLIC_CONTACT+'?subject='+encodeURIComponent('Tacivora — préparer un essai')+'&body='+encodeURIComponent(draft)}>Ouvrir ma messagerie <ArrowRight size={17}/></a><p>Vous pouvez aussi copier le texte et l’envoyer à {PUBLIC_CONTACT}.</p></div>}
        <a className="pv-text-link" href="/confidentialite">Confidentialité</a>
      </form>
    </section>
  </main>;
}

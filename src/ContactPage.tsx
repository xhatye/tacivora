import {ArrowRight,BookOpen,CalendarDays,LockKeyhole,MessageSquare} from 'lucide-react';
import {PUBLIC_CONTACT} from './public-information';
import SocialLinks from './SocialLinks';
import './public-pathways.css';

const email='mailto:'+PUBLIC_CONTACT;
const topics=[
  {Icon:CalendarDays,title:'Voir le logiciel en équipe',text:'Présentez votre situation et préparez une démonstration sur un dossier fictif.',href:'/pilote',label:'Préparer une démo'},
  {Icon:BookOpen,title:'Trouver de l’aide',text:'Consultez le guide pour organiser une passation, gérer les accès et retrouver vos fiches.',href:'/aide',label:'Ouvrir le centre d’aide'},
  {Icon:LockKeyhole,title:'Parler de vos données',text:'Contactez-nous pour exercer vos droits ou poser une question sur le traitement de vos données.',href:email+'?subject='+encodeURIComponent('Tacivora — demande relative aux données'),label:'Écrire au sujet des données'},
];

export default function ContactPage(){
  return <main className="pw-page pw-contact">
    <header className="pw-intro pv-container">
      <div><h1>Contactez Tacivora.</h1><p>Une question sur le logiciel, votre espace ou un essai en équipe ? Écrivez-nous avec quelques mots sur votre besoin.</p></div>
      <section className="pw-contact-box" aria-label="Écrire à Tacivora"><span className="pw-icon"><MessageSquare size={22}/></span><div><h2>Par e-mail</h2><a href={email}>{PUBLIC_CONTACT} <ArrowRight size={18}/></a><p>Le lien ouvre votre messagerie.</p></div></section>
    </header>
    <div className="pw-contact-body pv-container"><div className="pw-contact-grid">{topics.map(({Icon,title,text,href,label})=><section key={title}><span className="pw-icon"><Icon size={22}/></span><h2>{title}</h2><p>{text}</p><a className="pv-text-link" href={href}>{label} <ArrowRight size={16}/></a></section>)}</div>
      <div className="pw-contact-note"><LockKeyhole size={19}/><p>Indiquez le sujet et, si nécessaire, le nom du cabinet. Gardez les dossiers comptables, documents sensibles et mots de passe dans vos outils habituels.</p><a href="/confidentialite">Confidentialité</a></div>
      <section className="pw-contact-socials">
        <h2>Suivre Tacivora</h2>
        <SocialLinks showLabels/>
      </section>
    </div>
  </main>;
}

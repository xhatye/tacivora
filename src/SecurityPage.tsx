import {publicCapabilities} from '../shared/public-capabilities.mjs';
import {ArrowRight,Check,Database,FileCheck2,FileDown,LockKeyhole,Server,ShieldCheck,Users} from 'lucide-react';
import {useEffect,useRef} from 'react';
import ProviderLogo from './ProviderLogo';
import PrivacyMark from './PrivacyMark';
import './public-pathways.css';
import {Brand} from './ui';
import './security-page.css';

const protections = [
 {Icon:Users,title:'Accès par cabinet et par dossier',text:'Chaque membre utilise un compte personnel avec une adresse vérifiée. Le serveur vérifie le cabinet, le rôle et les dossiers autorisés à chaque demande.'},
 {Icon:FileCheck2,title:'Relecture avant publication',text:'L’auteur soumet sa fiche à une autre personne autorisée. La fiche publiée garde sa version et ses sources.'},
 {Icon:Database,title:'Sauvegardes privées et chiffrées',text:'Une copie est planifiée chaque jour dans un stockage séparé. Les contrôles portent sur la fraîcheur des copies et leur restauration. L’objectif de conservation est de sept jours.'},
 {Icon:FileDown,title:'Export et effacement du cabinet',text:'L’administrateur peut exporter les données. L’effacement nécessite une reconnexion récente et une confirmation explicite.'},
];

const providers = [
 {name:'Supabase',role:'Dossiers et accès au cabinet',location:'Base PostgreSQL et API à Paris',href:'https://supabase.com/security'},
 {name:'Cloudflare',role:'Site public et inférence IA',location:'Pages diffuse le site. Workers AI exécute Gemma et la transcription ; les usages sur dossiers réels nécessitent l’annexe applicable.',href:'https://www.cloudflare.com/trust-hub/'},
 {name:'Netlify',role:'Sauvegardes chiffrées',location:'Stockage privé des copies à Francfort',href:'https://www.netlify.com/trust-center/'},
 {name:'Clerk',role:'Connexion et comptes',location:'Vérification de l’adresse e-mail et gestion des sessions',href:'https://clerk.com/security'},
 {name:'Stripe',role:'Paiement et facturation',location:'Paiement des abonnements et portail de facturation hébergés par Stripe.',href:'https://docs.stripe.com/security'},
 {name:'Checkly',role:'Surveillance technique',location:'Contrôle de disponibilité du site et de la fraîcheur des copies depuis Francfort.',href:'https://www.checklyhq.com/privacy/'},
];

export default function SecurityPage(){
 const aiDetails=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{
  if(window.location.hash!=='#intelligence-artificielle'||!aiDetails.current)return;
  aiDetails.current.open=true;
  aiDetails.current.scrollIntoView({block:'start'});
 },[]);
 return <main className="ac-public security-page">
  <header className="security-intro">
   <div><h1>Sécurité et accès aux dossiers</h1>
    <p>Votre cabinet décide qui peut consulter les dossiers, modifier les consignes et les valider.</p>
    <nav className="security-actions" aria-label="Documents de sécurité"><a className="button" href="/accord-traitement">Lire l’accord de traitement <ArrowRight size={15}/></a><a href="/confidentialite">Confidentialité</a></nav>
   </div>
   <div className="security-access-example">
    <Brand/>
    <div className="security-access-card">
     <div className="security-card-heading"><span><LockKeyhole size={18}/></span><div><strong>Atelier Lumière</strong><small>Exemple d’accès à un dossier</small></div></div>
     <dl><div><dt>Camille · Collaboratrice</dt><dd>Modifie les consignes</dd></div><div><dt>Léa · Responsable</dt><dd>Valide la fiche</dd></div><div><dt>Thomas · Repreneur</dt><dd>Consulte les fiches publiées</dd></div></dl>
     <p><ShieldCheck size={16}/> Vérification du rôle et du dossier côté serveur</p>
    </div>
   </div>
  </header>

  <section className="security-section" aria-labelledby="security-protections"><div className="security-privacy-heading"><h2 id="security-protections">Protections en place</h2><PrivacyMark/></div>
   <div className="security-protection-grid">{protections.map(({Icon,title,text})=><article key={title}><span className="security-icon"><Icon size={22} aria-hidden="true"/></span><h3>{title}</h3><p>{text}</p></article>)}</div>
  </section>

  <section className="security-section" aria-labelledby="security-hosting"><h2 id="security-hosting">Où sont traitées les données ?</h2>
   <p>La base et l’API des dossiers sont à Paris. La diffusion du site et certains services techniques, dont l’authentification, peuvent utiliser des infrastructures hors de l’Union européenne.</p>
   <div className="security-provider-grid">{providers.map(({name,role,location,href})=><article key={name}><div><ProviderLogo name={name}/><h3>{name}</h3></div><strong>{role}</strong><p>{location}</p><a href={href} target="_blank" rel="noreferrer" aria-label={'Informations du prestataire '+name}>Informations du prestataire <ArrowRight size={14}/></a></article>)}</div>
  </section>

  <section className="security-section security-faq" aria-labelledby="security-faq-title">
   <div><h2 id="security-faq-title">Questions fréquentes</h2><a href="/contact">Poser une question à Tacivora <ArrowRight size={15}/></a></div>
   <div>
    <details><summary>Quand peut-on créer de vrais dossiers ?</summary><p>Après confirmation du paiement et acceptation de l’accord de traitement par un représentant habilité, l’espace affiche l’accès aux dossiers réels. Le cabinet peut alors créer des dossiers en mode documentaire.</p></details>
    <p><a href="/ressources/continuite-et-export">Continuité et export</a> · <a href="/ressources/ia-et-relecture-en-cabinet">IA et relecture</a></p><details><summary>Quelles informations peut-on ajouter ?</summary><p>Consignes, contrôles, actions à reprendre et coordonnées professionnelles utiles. {publicCapabilities.formats} Les originaux comptables, pièces d’identité et identifiants bancaires restent dans les outils du cabinet.</p></details>
    <details id="intelligence-artificielle" ref={aiDetails}><summary>Quel rôle joue l’IA dans Tacivora ?</summary><p>{publicCapabilities.tools} Le chat public ne consulte aucun cabinet. Les brouillons restent à relire et les sources sont limitées aux dossiers accessibles au membre. <a href="/confidentialite">Voir les flux et les garanties</a></p></details>
    <details><summary>Comment fonctionne une invitation ?</summary><p>L’administrateur choisit le rôle et les dossiers. Le lien expire après sept jours, est à usage unique et peut être révoqué. L’adresse vérifiée doit correspondre à celle du destinataire.</p></details>
    <details><summary>Que couvre une restauration ?</summary><p>Les copies servent à restaurer les données applicatives. Les comptes de connexion et l’infrastructure sont gérés séparément. La surveillance contrôle la disponibilité et la fraîcheur des copies. Le service ne prévoit pas de permanence 24 h sur 24.</p></details>
    <details><summary>Tacivora est-il certifié ISO 27001 ?</summary><p>Tacivora ne détient pas de certification ISO/IEC 27001. Les documents ci-dessus concernent les prestataires et leurs propres périmètres.</p></details>
    <details><summary>Comment le RGPD est-il pris en compte ?</summary><p>La notice décrit les finalités, prestataires, durées et droits. L’accord du cabinet encadre les traitements documentaires ; les fonctions IA et connectées disposent d’une annexe distincte. L’administration dispose de fonctions d’export, de nettoyage et d’effacement. Les demandes individuelles sont reçues à contact@tacivora.com. <a href="/confidentialite#protection-des-donnees">Consulter les informations RGPD</a></p></details>
   </div>
  </section>
  <div className="security-document-link"><Server size={20}/><span>L’accord du cabinet détaille le périmètre et les prestataires qui interviennent sur les dossiers réels.</span><a href="/accord-traitement">Consulter l’accord <Check size={15}/></a></div>
 </main>;
}

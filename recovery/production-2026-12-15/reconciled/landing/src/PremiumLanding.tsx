import {useEffect,useState} from 'react';
import {ArrowRight,Check,FolderOpen,ShieldCheck,FileText,Users} from 'lucide-react';
import {MarketingHeader,MarketingFooter} from './MarketingChrome';
import {IncludedSection,EditorialCases,OfferGallery} from './PremiumSections';
import './premium-refinements.css';
import './landing-detail-fixes.css';
import {DossierArtwork,InterviewArtwork,ValidationArtwork,SearchArtwork,ChecklistArtwork,SourcesArtwork} from './HomepageFeatureArtwork';
import './premium-landing.css';
import './hero-photo.css';
import VisualProcess from './VisualProcess';
import DiscoveryPrompt from './DiscoveryPrompt';
import './review-corrections.css';
import './homepage-finish.css';
import {useScrollReveal} from './useScrollReveal';
import {DeviceScreen} from './DeviceScreen';
import './presentation-motion.css';
import VatFeature from './VatFeature';
import './ai-provenance.css';
import './homepage-product.css';
import './homepage-hero.css';

const features=[
 {title:'Les particularités du client',text:'Contacts, habitudes et exceptions du client.',Art:DossierArtwork},
 {title:'L’entretien de passation',text:'Documentez le contexte, les contrôles et les actions.',Art:InterviewArtwork},
 {title:'La relecture en équipe',text:'Faites valider les fiches avant publication.',Art:ValidationArtwork},
 {title:'La recherche avec ses sources',text:'Vérifiez une réponse en ouvrant la fiche validée qui la justifie.',Art:SearchArtwork},
 {title:'Checklist et reprise TVA',text:'Repérez les échéances et attribuez la prochaine action du dossier.',Art:ChecklistArtwork,href:'#reprise-tva'},
 {title:'Des informations à jour',text:'Une fiche liée à une source modifiée repasse en relecture.',Art:SourcesArtwork},
];
export default function PremiumLanding(){
 useScrollReveal();
 // The approved native-scroll release lets the browser handle wheel events.
 useEffect(()=>{if(!window.location.hash)return;let id='';try{id=decodeURIComponent(window.location.hash.slice(1))}catch{return}const frame=requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView());return()=>cancelAnimationFrame(frame)},[]);
 const[intentOpen,setIntentOpen]=useState(false);
 return <div className="pv-site pv-home"><a className="skip-link" href="#pv-main">Aller au contenu</a><MarketingHeader/>
 <main id="pv-main">
  <section className="pv-hero" data-section="hero" aria-labelledby="pv-hero-title">
   <div className="pv-hero-layout">
    <div className="pv-hero-copy">
     <span className="hi-hero-label">POUR LES CABINETS COMPTABLES</span>
     <h1 id="pv-hero-title">Quand un collaborateur part, ses dossiers restent sous contrôle.</h1>
     <p>Tacivora aide votre cabinet à documenter les consignes de chaque client, à les faire relire, puis à suivre la reprise, portefeuille TVA compris.</p>
     <div className="pv-actions">
      <a className="pv-btn pv-white" href="/demo">Ouvrir la démo <ArrowRight size={17} aria-hidden="true"/></a>
      <a className="pv-hero-guide" data-business-booking="" href="/pilote#preparer">Demander un échange de 20 min</a>
     </div>
    </div>
    <figure className="pv-hero-devices" data-screens="true">
     <img className="pv-hero-surface" src="/product/surface-laptop-1640.webp"
      srcSet="/product/surface-laptop-840.webp 840w, /product/surface-laptop-1640.webp 1640w"
      sizes="(max-width: 800px) 85vw, (max-width: 1800px) 48vw, 855px"
      width={1640} height={1038} alt="Vue d’ensemble du cabinet de démonstration sur un Surface Laptop" fetchPriority="high"/>
     <img className="pv-hero-phone" src="/product/iphone-orange-status-640.webp"
      srcSet="/product/iphone-orange-status-320.webp 320w, /product/iphone-orange-status-640.webp 640w"
      sizes="(max-width: 800px) 26vw, (max-width: 1800px) 14vw, 230px"
      width={640} height={1284} alt="Écran Reprise TVA de Tacivora sur un iPhone orange"/>
     <DeviceScreen device="surface"/>
     <DeviceScreen device="phone"/>
    </figure>
   </div>
  </section>
 <VisualProcess/><IncludedSection/><EditorialCases/>
 <section className="pv-features" id="produit" data-section="features"><div className="pv-container"><div className="pv-section-heading"><span className="pv-label">VOTRE ESPACE DE PASSATION</span><h2>Les fonctions de Tacivora.</h2><p>Entretien, relecture, recherche et suivi par dossier.</p></div><div className="pv-feature-grid">{features.map(({title,text,Art,href},i)=><a href={href||"/demo"} className={'pv-feature pv-feature-'+i} key={title}><h3>{title}</h3><p>{text}</p><div className="pv-art"><Art/></div></a>)}</div></div></section>

 <VatFeature/>
 <section id="outils-en-preparation" className="pv-flow pv-container" data-audit-tools="">
  <h2>IA et connecteurs en préparation</h2>
  <p>IA et connecteurs en préparation pour une ouverture générale. Les essais publics de l’IA portent sur des dossiers fictifs. L’activation d’outils sur des dossiers réels dépend des autorisations et de l’annexe applicables, et doit être confirmée pour votre cabinet.</p>
  <p><a href="/ressources/ia-et-relecture-en-cabinet">Voir le périmètre et les contrôles</a></p>
 </section>
 <section className="pv-difference pv-access-section" data-section="difference">
  <div className="pv-container">
   <div className="pv-access-header"><h2>Les bons accès à chaque étape.</h2>
   <p className="pv-permissions-lead">Vous attribuez les dossiers aux bonnes personnes. Tacivora vérifie ces droits quand quelqu’un ouvre un dossier, modifie une fiche ou tente de la valider.</p></div>
   <div className="pv-benefits">{[
    {Icon:FolderOpen,role:'Administrateur',title:'Attribue les dossiers',text:'Léa invite Thomas et lui donne accès aux dossiers qu’il reprend.'},
    {Icon:FileText,role:'Collaborateur',title:'Rédige les consignes',text:'Camille complète l’entretien, rattache les sources et soumet ses fiches à la relecture.'},
    {Icon:ShieldCheck,role:'Responsable autorisé',title:'Valide la fiche',text:'Une autre personne vérifie la consigne et sa source avant publication.'},
    {Icon:Users,role:'Collègue qui reprend',title:'Consulte et reprend',text:'Thomas retrouve les fiches publiées et les tâches du dossier qui lui a été attribué.'},
   ].map(({Icon,role,title,text})=><article key={role}><span className="pv-access-role-mark"><Icon aria-hidden="true"/></span><small>{role}</small><h3>{title}</h3><p>{text}</p></article>)}</div>
   <div className="pv-hosting-summary">
    <div><span className="pv-hosting-mark"><img src="/brand/providers/supabase.svg" alt="" width={19} height={20} loading="lazy"/></span><p><strong>Dossiers hébergés à Paris</strong><span>La base et l’API du cabinet utilisent Supabase.</span></p></div>
    <a className="pv-btn pv-white" href="/securite">Voir la sécurité et les accès <ArrowRight size={16}/></a>
   </div>
  </div>
 </section>
 <section className="pv-offer pv-container" id="essai-en-equipe" data-section="offer"><OfferGallery/><div className="pv-offer-copy"><span className="pv-label">POUR LES CABINETS COMPTABLES</span><h2>Essayez Tacivora avec votre équipe.</h2><p>Parcourez un dossier de démonstration ou demandez une présentation adaptée à l’organisation de votre cabinet.</p><ul>{['Entretien guidé et documents sources','Fiches relues et historique des versions','Accès par dossier et recherche sourcée','Checklist et questions de reprise','Suivi de la reprise TVA'].map(t=><li key={t}><Check size={18}/>{t}</li>)}</ul><a className="pv-btn pv-dark" href="/pilote">Demander une démonstration</a><p className="pv-offer-pricing">Offres de lancement : <strong>149 € et 299 € / mois</strong><br/>TVA non applicable, art. 293 B du CGI.</p><a href="/tarifs" className="pv-text-link">Comparer les offres</a></div></section>
 <section className="pv-final" data-section="cta"><span className="pv-label">DÉCOUVREZ LE PRODUIT</span><h2>Explorez le cabinet<br/>de démonstration.</h2><div className="pv-actions"><a className="pv-btn pv-white" href="/demo">Ouvrir la démonstration</a><a href="/pilote" className="pv-btn pv-glass">Demander une démonstration</a></div><p>Sans compte pour la démo · données fictives uniquement</p></section>
 </main><DiscoveryPrompt open={intentOpen} setOpen={setIntentOpen}/><MarketingFooter/></div>
}

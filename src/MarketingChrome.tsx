import {useEffect,useRef,useState} from 'react';
import {ArrowRight,ArrowUpRight,ChevronDown,Menu,X} from 'lucide-react';
import {Brand} from './ui';
import MarketingAssistants from './MarketingAssistants';
import SocialLinks from './SocialLinks';
import PrivacyMark from './PrivacyMark';
import './marketing-site.css';

const product=[
  {name:'Fonctionnement',href:'/#fonctionnement',detail:'De l’entretien à la reprise'},
  {name:'Assistant du cabinet',href:'/#produit',detail:'Des réponses avec leurs sources'},
  {name:'Reprise TVA',href:'/#reprise-tva',detail:'Échéances et responsables par dossier'},
  {name:'Cas de reprise',href:'/#cas-usage',detail:'Départs, absences et arrivées'},
];
const resources=[
  {name:'Guides de passation',href:'/ressources/',detail:'Des méthodes pour le cabinet'},
  {name:'Centre d’aide',href:'/aide/',detail:'Utiliser Tacivora au quotidien'},
  {name:'Questions fréquentes',href:'/faq/',detail:'Le produit, l’essai et les accès'},
  {name:'Contact',href:'/contact/',detail:'Parler à l’équipe Tacivora'},
];
const legal=[['Confidentialité','/confidentialite/'],['Accord de traitement','/accord-traitement/'],['Mentions légales','/mentions-legales/'],['Conditions de vente','/conditions-vente/']];

export function MarketingHeader(){
  const [section,setSection]=useState<string|null>(null);
  const [mobile,setMobile]=useState(false);
  const menu=useRef<HTMLDialogElement>(null);
  const button=useRef<HTMLButtonElement>(null);
  const header=useRef<HTMLElement>(null);
  const path=window.location.pathname.replace(/\/$/,'')||'/';

  useEffect(()=>{
    if(!section)return;
    function outside(event:PointerEvent){if(event.target instanceof Node&&!header.current?.contains(event.target))setSection(null);}
    document.addEventListener('pointerdown',outside);
    return()=>document.removeEventListener('pointerdown',outside);
  },[section]);

  useEffect(()=>{
    const dialog=menu.current;
    if(!dialog||!mobile)return;
    dialog.showModal();
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const desktop=matchMedia('(min-width: 901px)');
    const close=()=>{if(desktop.matches)setMobile(false);};
    desktop.addEventListener('change',close);
    return()=>{desktop.removeEventListener('change',close);document.body.style.overflow=overflow;dialog.close();button.current?.focus();};
  },[mobile]);

  return <header className="tv-header" ref={header} onKeyDown={event=>{
    if(event.key==='Escape'&&section){header.current?.querySelector<HTMLButtonElement>('button[aria-expanded=true]')?.focus();setSection(null);}
  }} data-section="header">
    <div className="tv-header-inner tv-wrap">
      <a className="tv-brand" href="/" aria-label="Tacivora, accueil"><Brand/></a>
      <nav className="tv-nav" aria-label="Navigation principale" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setSection(null);}}>
        {[{id:'produit',name:'Produit',links:product},{id:'ressources',name:'Ressources',links:resources}].map(group=><div className="tv-nav-group" key={group.id}>
          <button type="button" aria-expanded={section===group.id} aria-controls={'tv-menu-'+group.id} onClick={()=>setSection(value=>value===group.id?null:group.id)}>{group.name}<ChevronDown size={15} aria-hidden="true"/></button>
          <div className="tv-dropdown" id={'tv-menu-'+group.id} hidden={section!==group.id}>
            {group.links.map(link=><a href={link.href} key={link.href} onClick={()=>setSection(null)}><span><strong>{link.name}</strong><small>{link.detail}</small></span><ArrowUpRight size={16} aria-hidden="true"/></a>)}
          </div>
        </div>)}
        <a href="/tarifs/" aria-current={path==='/tarifs'?'page':undefined}>Tarifs</a><a href="/securite/" aria-current={path==='/securite'?'page':undefined}>Sécurité</a>
      </nav>
      <div className="tv-header-actions"><a className="tv-login" href="/connexion/">Connexion</a><a className="tv-button tv-button-small" href="/inscription/">Essayer gratuitement</a><a className="tv-sales" href="/contact/">Contact</a></div>
      <button className="tv-mobile-trigger" ref={button} type="button" aria-expanded={mobile} aria-controls="tv-mobile-nav" onClick={()=>setMobile(true)}><Menu size={18} aria-hidden="true"/> Menu</button>
    </div>
    <dialog className="tv-mobile-menu" id="tv-mobile-nav" ref={menu} aria-labelledby="tv-mobile-title" onCancel={()=>setMobile(false)}>
      <div className="tv-mobile-head"><h2 id="tv-mobile-title">Menu</h2><button type="button" aria-label="Fermer le menu" onClick={()=>setMobile(false)}><X size={22}/></button></div>
      <nav aria-label="Navigation mobile" onClick={event=>{if((event.target as HTMLElement).closest('a'))setMobile(false);}}>
        <a href="/inscription/" className="tv-button">Essayer gratuitement</a>
        {[{title:'Le produit',items:product},{title:'Ressources',items:resources}].map(group=><section key={group.title}><h3>{group.title}</h3>{group.items.map(link=><a key={link.href} href={link.href}>{link.name}</a>)}</section>)}
        <div className="tv-mobile-shortcuts"><a href="/tarifs/">Tarifs</a><a href="/securite/">Sécurité</a><a href="/connexion/">Connexion</a></div>
      </nav>
    </dialog>
  </header>;
}

export function MarketingFooter(){
  return <footer className="tv-footer" data-section="footer">
    <div className="tv-wrap tv-footer-grid">
      <div className="tv-footer-brand"><a href="/" aria-label="Tacivora, accueil"><Brand/></a><p>Dossiers, consignes et passations en cabinet d’expertise comptable.</p><SocialLinks/></div>
      <nav aria-label="Produit"><h2>Produit</h2><a href="/#fonctionnement">Fonctionnement</a><a href="/demo/">Démonstration</a><a href="/tarifs/">Tarifs</a><a href="/securite/">Sécurité</a></nav>
      <nav aria-label="Ressources"><h2>Ressources</h2><a href="/pilote/">Préparer un essai en équipe</a><a href="/ressources/">Guides de passation</a><a href="/faq/">Questions fréquentes</a><a href="/aide/">Centre d’aide</a><a href="/contact/">Contact</a></nav>
      <nav aria-label="Informations légales"><h2>Informations légales</h2>{legal.map(([name,href])=><a key={href} href={href}>{name}</a>)}</nav>
    </div>
    <div className="tv-wrap tv-footer-bottom"><span>© {new Date().getFullYear()} Tacivora</span><PrivacyMark/><MarketingAssistants/></div>
  </footer>;
}

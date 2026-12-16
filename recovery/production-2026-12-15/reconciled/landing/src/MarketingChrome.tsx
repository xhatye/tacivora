import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Brand} from './Brand';
import MarketingAssistants from './MarketingAssistants';
import SocialLinks from './SocialLinks';
import PrivacyMark from './PrivacyMark';
import './premium-landing.css';
import './marketing-typography.css';
import './marketing-menu.css';
function DotGrid(){return <span className="pv-dot-grid" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i}/>)}</span>}
export function MarketingHeader(){
 const[menu,setMenu]=useState(false);
 const header=useRef<HTMLElement>(null);
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const path=typeof window==='undefined'?'/':window.location.pathname.replace(/\/+$/,'')||'/';
 const pricing=path==='/tarifs';
 useEffect(()=>{
  const bar=header.current;
  if(!bar)return;
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0;
  let previous=-1;

  function update(){
   frame=0;
   const distance=Math.min(1,Math.max(0,window.scrollY/112));
   const progress=reducedMotion.matches?Number(window.scrollY>80):distance*distance*(3-2*distance);
   if(progress===previous)return;
   previous=progress;
   bar?.style.setProperty('--pv-fold',String(progress));
   // Switch ink at the point where the interpolated surface can support the new contrast.
   bar?.toggleAttribute('data-pv-dark',progress>=.615);
   bar?.toggleAttribute('data-pv-light-button',progress>=.375);
   bar?.toggleAttribute('data-pv-glass',progress>.7);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update)}

  update();
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('pageshow',schedule);
  reducedMotion.addEventListener('change',schedule);
  return()=>{
   cancelAnimationFrame(frame);
   window.removeEventListener('scroll',schedule);
   window.removeEventListener('pageshow',schedule);
   reducedMotion.removeEventListener('change',schedule);
  };
 },[]);
 useEffect(()=>{
  if(!menu)return;
  const panel=dialog.current;
  if(!panel)return;
  const overflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  panel.showModal();
  return()=>{panel.close();document.body.style.overflow=overflow;trigger.current?.focus({preventScroll:true})};
 },[menu]);
return (<><header ref={header} className="pv-header" data-pv-scroll-header data-section="header"><div className="pv-nav"><nav aria-label="Présentation" className="pv-links"><a href="/#fonctionnement">Comment ça marche</a><a href="/#produit">Le produit</a><a href="/faq" aria-current={path==='/faq'?'page':undefined}>FAQ</a><a href="/tarifs" aria-current={pricing?'page':undefined}>Tarifs</a><a href="/securite" aria-current={path==='/securite'?'page':undefined}>Sécurité</a></nav><a className="pv-brand" href="/" aria-label="Tacivora, accueil"><Brand/></a><div className="pv-nav-actions"><a href="/connexion" className="pv-login">Connexion</a><a className="pv-btn pv-dark" href={pricing?"#offres":"/demo"}>{pricing?"Voir les offres":"Essayer la démo"}</a><button ref={trigger} type="button" className="pv-menu-trigger" aria-controls="pv-navigation-panel" aria-haspopup="dialog" aria-expanded={menu} aria-label="Ouvrir le menu" onClick={()=>setMenu(true)}><DotGrid/></button></div></div></header>
{typeof document!=='undefined'&&createPortal(<dialog ref={dialog} id="pv-navigation-panel" className="pv-navigation-panel" aria-labelledby="pv-menu-title" onCancel={()=>setMenu(false)} onClick={e=>{if(e.target!==e.currentTarget)return;const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)setMenu(false)}}>
 <div className="pv-drawer-header"><h2 id="pv-menu-title">Menu</h2><a href="/connexion" onClick={()=>setMenu(false)}>Connexion</a><a className="pv-drawer-cta" href={pricing?"#offres":"/demo"} onClick={()=>setMenu(false)}>{pricing?"Voir les offres":"Essayer la démo"}</a><button type="button" className="pv-menu-trigger pv-menu-close" autoFocus aria-label="Fermer le menu" onClick={()=>setMenu(false)}><DotGrid/></button></div>
 <div className="pv-drawer-content"><span className="pv-drawer-label">Découvrir Tacivora</span><nav className="pv-drawer-main" aria-label="Navigation principale" onClick={e=>{if((e.target as HTMLElement).closest('a'))setMenu(false)}}>{[['Le produit','/#produit'],['Comment ça marche','/#fonctionnement'],['Les cas d’usage','/#cas-usage'],['Questions fréquentes','/faq'],...(pricing?[]:[['Préparer un essai','/pilote']]),['Les tarifs','/tarifs'],['La sécurité','/securite']].map(([label,href])=><a key={href} href={href} aria-current={path===href?'page':undefined}>{label}</a>)}</nav>
 <div className="pv-drawer-columns"><div><h3>Pour votre équipe</h3><a href="/decouvrir">Suivre une passation</a><a href="/aide" aria-current={path==='/aide'?'page':undefined}>Guide de passation</a><a href={pricing?"#offres":"/inscription"} onClick={()=>setMenu(false)}>{pricing?"Choisir un abonnement":"Créer un espace d’essai"}</a><a href="/connexion">Se connecter</a></div><div><h3>À propos</h3><a href="/contact">Nous contacter</a><a href="/confidentialite">Confidentialité</a><a href="/mentions-legales">Mentions légales</a><a href="/conditions-vente">Conditions de vente</a></div></div>
 </div>
</dialog>,document.body)}</>);}
export function MarketingFooter(){const path=typeof window==='undefined'?'/':window.location.pathname.replace(/\/+$/,'')||'/';const pricing=path==='/tarifs';return (<footer className="pv-footer" data-section="footer"><div className="pv-container pv-footer-grid"><div><Brand/><p>Le logiciel de passation<br/>pour les cabinets comptables.</p><span className="pv-origin"><img src="/brand/france-provided.png" alt=""/>Conçu en France</span><MarketingAssistants/><SocialLinks/></div><div><h3>Le produit</h3><a href="/#fonctionnement">Fonctionnement</a><a href="/#produit">Fonctionnalités</a>{!pricing&&<a href="/demo">Démonstration</a>}<a href="/tarifs" aria-current={path==='/tarifs'?'page':undefined}>Tarifs</a></div><div><h3>Pour commencer</h3>{pricing?<a href="#offres">Choisir un abonnement</a>:<><a href="/pilote">Préparer un essai en équipe</a><a href="/inscription">Créer un espace</a></>}<a href="/connexion">Connexion</a><a href="/aide">Guide de passation</a><a href="/faq">Questions fréquentes</a><a href="/ressources">Ressources pour le cabinet</a><a href="/contact">Contact</a></div><div><h3>Confidentialité</h3><a href="/accord-traitement">Accord du cabinet</a><a href="/securite" aria-current={path==='/securite'?'page':undefined}>Sécurité et accès</a><a href="/confidentialite">Traitement des données</a><a href="/mentions-legales">Mentions légales</a><a href="/conditions-vente">Conditions de vente</a></div></div><div className="pv-footer-bottom pv-container"><span>© {new Date().getFullYear()} Tacivora</span>{!pricing&&<span>Préparez votre première passation avec des données fictives.</span>}<PrivacyMark/></div></footer>);}

import {useEffect,type ReactNode} from 'react';
import {MarketingHeader,MarketingFooter} from './MarketingChrome';
import './premium-landing.css';
import './public-premium.css';
import './marketing-subpages.css';
import '../public/public-shell.css';
export default function PublicShell({children,home=false}:{children:ReactNode;home?:boolean}){
 const page=window.location.pathname.split('/').filter(Boolean)[0]??'accueil';
 useEffect(()=>{
   if(!home||!location.hash)return;
   let anchor:string;
   try{anchor=decodeURIComponent(location.hash.slice(1));}catch{return;}
   const frame=requestAnimationFrame(()=>document.getElementById(anchor)?.scrollIntoView());
   return()=>cancelAnimationFrame(frame);
 },[home]);
 return <div className={'pv-site tv-site'+(home?' tv-home':' pv-subpage tv-subpage')} data-public-page={page}>
   <a className="skip-link" href="#public-content">Aller au contenu</a><MarketingHeader/>
   <div className={home?'tv-public-content':'pv-public-content tv-public-content'} id="public-content">{children}</div><MarketingFooter/>
 </div>;
}

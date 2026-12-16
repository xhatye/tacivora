import {useEffect} from 'react';
import {installBusinessInteractions} from './business-interactions';
import {auditGuides} from './business-guides';
import ResourcePage from './ResourcePage';
import {guides} from './resource-content';
import PilotPage from './PilotPage';
import DataAgreementPage from './DataAgreementPage';
import LaunchLanding from './PremiumLanding';
import GuidedDiscovery from './GuidedDiscovery';
import PublicShell from './PublicShell';
import TrustHelp from './TrustHelp';
import {PublicPage} from './PublicPages';
import PublicAssistant from './PublicAssistant';
import FaqPage from './FaqPage';
import './account.css';
import './operations-system.css';
export default function PublicApp(){
 useEffect(()=>{installBusinessInteractions()},[]);
 const path=window.location.pathname.replace(/\/$/,'')||'/';
 const resource=path==='/ressources'||[...guides,...auditGuides].some(g=>path==='/ressources/'+g.slug);
 const page=resource?<PublicShell><ResourcePage path={path}/></PublicShell>:path==='/accord-traitement'?<PublicShell><DataAgreementPage/></PublicShell>:path==='/pilote'?<PublicShell><PilotPage/></PublicShell>:path==='/decouvrir'?<GuidedDiscovery/>:['/securite','/aide'].includes(path)?<PublicShell><TrustHelp page={path}/></PublicShell>:['/tarifs','/contact','/confidentialite','/mentions-legales','/conditions-vente'].includes(path)?<PublicShell><PublicPage page={path}/></PublicShell>:path==='/'?<LaunchLanding/>:<PublicShell><main className="ac-public"><h1>Cette page est introuvable.</h1><p>Retrouvez le produit ou les guides de passation pour votre cabinet.</p><a href="/">Accueil Tacivora</a> · <a href="/ressources">Les ressources</a></main></PublicShell>;
 return <>{path==='/faq'?<PublicShell><FaqPage/></PublicShell>:page}<PublicAssistant/></>
}

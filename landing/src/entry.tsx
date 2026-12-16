import {useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import CookiePreferences from './CookiePreferences';
import './styles.css';
import './neutral-theme.css';
import './scrollbars.css';
import {LandingPage} from './LandingPage';
import './public-premium.css';
import './marketing-subpages.css';
import './account.css';
import './presentation';

function PublicHome(){
 useEffect(()=>{
   // The original authored, below-the-fold presentation modules depend on mounted React sections.
   void import('./presentation/landing-start.js');
   void import('./presentation/chat-presentation.js');
 },[]);
 return <><LandingPage/><CookiePreferences/></>;
}
if(location.hash==='#faq')location.replace('/faq');
else createRoot(document.getElementById('root')!).render(<PublicHome/>);

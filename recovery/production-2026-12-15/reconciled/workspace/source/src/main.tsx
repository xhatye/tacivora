import CookiePreferences from './CookiePreferences';
import WorkspaceBoot from './WorkspaceBoot';
import React from 'react';
import {createRoot} from 'react-dom/client';
import {lazy,Suspense} from 'react';
import {retiredPackDestination} from './retired-pack';
import './styles.css';
import './neutral-theme.css';
import './scrollbars.css';
const path=window.location.pathname;
if(path==='/'&&window.location.hash==='#faq')window.location.replace('/faq');
// Presentation-only screenshots of the fictional demo; normal app scrolling stays visible.
if(path==='/demo'&&new URLSearchParams(window.location.search).get('capture')==='clean')document.documentElement.classList.add('capture-clean');
const account=['/demo','/connexion','/inscription','/demarrer','/espace','/compte','/invitation'].some(p=>path===p||path.startsWith(p+'/'));
function mount(Application:React.ComponentType){createRoot(document.getElementById('root')!).render(<React.StrictMode><Suspense fallback={<WorkspaceBoot/>}><Application/></Suspense><CookiePreferences/></React.StrictMode>)}
const retiredPack=account?retiredPackDestination(window.location.search):null;
if(retiredPack)window.location.replace(retiredPack);
else if(account)mount(lazy(()=>import('./AccountApp')));
// Keep the public HTML visible until its interactive code and styles are ready.
else import('./PublicApp').then(({default:Application})=>mount(Application)).catch(()=>console.error('La version interactive de Tacivora n’a pas pu être chargée.'));

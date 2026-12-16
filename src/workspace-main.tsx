import React,{Suspense,lazy} from 'react';
import {createRoot} from 'react-dom/client';
import CookiePreferences from './CookiePreferences';
import WorkspaceBoot from './WorkspaceBoot';
import {retiredPackDestination} from './retired-pack';
import './styles.css';
import './neutral-theme.css';
import './scrollbars.css';

const AccountApp=lazy(()=>import('./AccountApp'));
if(window.location.pathname==='/demo'&&new URLSearchParams(window.location.search).get('capture')==='clean')document.documentElement.classList.add('capture-clean');
const canonicalAccount=window.location.hostname==='tacivora.com'&&/^\/(?:connexion|inscription|demarrer|espace|compte|invitation)(?:\/|$)/.test(window.location.pathname);
const retiredPack=retiredPackDestination(window.location.search);
if(retiredPack)window.location.replace(retiredPack);
else if(canonicalAccount)window.location.replace('https://www.tacivora.com'+window.location.pathname+window.location.search+window.location.hash);
else createRoot(document.getElementById('root')!).render(<React.StrictMode>
  <Suspense fallback={<WorkspaceBoot/>}><AccountApp/></Suspense><CookiePreferences/>
</React.StrictMode>);

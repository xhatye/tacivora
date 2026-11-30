import {useEffect,useState} from 'react';
import './workspace-boot.css';

// Preserve the phase across the bundle and demo initialization loaders.
const bootFrame=()=>Math.floor(performance.now()/350)%3;
const symbols=[
  <><rect x="5" y="5" width="7" height="7" rx="2"/><rect x="20" y="5" width="7" height="7" rx="2"/><rect x="12.5" y="20" width="7" height="7" rx="2"/><path d="m9 12 7 8 7-8"/></>,
  <path d="m18 3-12 15h9l-1 11 12-16h-9z"/>,
  <><path d="M4 10a3 3 0 0 1 3-3h7l3 4h8a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M12 18h8m-8 4h5"/></>
];
export default function WorkspaceBoot(){
  const [frame,setFrame]=useState(bootFrame);
  useEffect(()=>{const timer=window.setInterval(()=>setFrame(bootFrame()),70);return()=>window.clearInterval(timer)},[]);
  return <div className="workspace-boot" role="status" aria-label="Chargement de Tacivora"><svg className="workspace-boot-symbols" data-frame={frame} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{symbols[frame]}</svg></div>;
}

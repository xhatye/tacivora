import {useEffect,useState} from 'react';
import {Moon,Sun} from 'lucide-react';

const preferenceKey='tacivora:workspace-theme';
const darkQuery='(prefers-color-scheme: dark)';
type Theme='light'|'dark';
export type AppearanceMode=Theme|'system';
type Mode=AppearanceMode;

function readPreference():Mode{
  try{
    const value=localStorage.getItem(preferenceKey);
    return value==='light'||value==='dark'?value:'system';
  }catch{return 'system'}
}

export function useWorkspaceAppearance(){
  const [mode,setMode]=useState(readPreference);
  const [systemDark,setSystemDark]=useState(()=>window.matchMedia(darkQuery).matches);

  useEffect(()=>{
    const media=window.matchMedia(darkQuery);
    const update=()=>setSystemDark(media.matches);
    media.addEventListener('change',update);
    update();
    return ()=>media.removeEventListener('change',update);
  },[]);

  const theme:Theme=mode==='system'?(systemDark?'dark':'light'):mode;

  function chooseMode(next:Mode){
    setMode(next);
    try{localStorage.setItem(preferenceKey,next)}catch{/* Keep the active preference when storage is unavailable. */}
  }

  return {mode,theme,chooseMode,toggle:()=>chooseMode(theme==='dark'?'light':'dark')};
}

export function WorkspaceAppearance({theme,onToggle}:{theme:Theme;onToggle:()=>void}){
  const isDark=theme==='dark';
  const Icon=isDark?Sun:Moon;

  return (
    <button
      type="button"
      className="tw-appearance"
      aria-label="Mode sombre"
      aria-pressed={isDark}
      title={isDark?'Passer en mode clair':'Passer en mode sombre'}
      onClick={onToggle}
    >
      <Icon size={16} aria-hidden="true"/>
    </button>
  );
}


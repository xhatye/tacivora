import {useEffect,useRef,useState} from 'react';

export default function LandingClip({clip,poster,label}:{clip:string;poster:string;label:string}){
  const video=useRef<HTMLVideoElement>(null);
  const [playing,setPlaying]=useState(false);
  const preference=useRef<boolean|null>(null);
  useEffect(()=>{
    const element=video.current;
    if(!element)return;
    const motion=matchMedia('(prefers-reduced-motion: no-preference)');
    let visible=false;
    function playback(){
      if(visible&&(preference.current??motion.matches))void element!.play().catch(()=>{});
      else element!.pause();
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;playback();},{threshold:.35});
    observer.observe(element);
    motion.addEventListener('change',playback);
    return()=>{observer.disconnect();motion.removeEventListener('change',playback);element.pause();};
  },[]);

  function toggle(){
    const element=video.current;
    if(!element)return;
    preference.current=element.paused;
    if(element.paused)void element.play().catch(()=>{});
    else element.pause();
  }

  return <figure className="tv-relay-clip">
    <video ref={video} src={clip} poster={poster} loop muted playsInline preload="none" aria-label={label}
      onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}/>
    <figcaption><span>{label}</span><button type="button" aria-label={(playing?'Mettre en pause':'Lire')+' · '+label} onClick={toggle}>{playing?'Pause':'Lire'}</button></figcaption>
  </figure>;
}


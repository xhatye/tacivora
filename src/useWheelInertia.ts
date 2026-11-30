import {useEffect} from 'react';

const WHEEL_TRAVEL=0.75;
const TIME_CONSTANT_MS=52;
const STOP_DISTANCE=0.75;

function usesNestedScroll(event:WheelEvent){
  for(const element of event.composedPath()){
    if(element===document.body||element===document.documentElement)break;
    if(!(element instanceof HTMLElement))continue;
    if(element.matches('dialog, [role="dialog"], input, textarea, select')||element.isContentEditable)return true;
    if(element.scrollHeight>element.clientHeight&&/^(auto|scroll|overlay)$/.test(getComputedStyle(element).overflowY))return true;
  }
  return false;
}

export function useWheelInertia(){
  useEffect(()=>{
    const root=document.scrollingElement;
    if(!root)return;
    const preference=window.matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)');
    const clamp=(value:number)=>Math.min(Math.max(0,value),Math.max(0,root.scrollHeight-root.clientHeight));
    const pageLocked=()=>document.body.style.overflow==='hidden'||document.documentElement.style.overflow==='hidden';
    let frame=0;
    let previousTime=0;
    let position=window.scrollY;
    let target=position;
    let lastWritten=position;

    function stop(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;
    }

    function animate(now:number){
      if(pageLocked()||Math.abs(window.scrollY-lastWritten)>1){stop();return}
      target=clamp(target);
      const progress=1-Math.exp(-Math.max(1,now-previousTime)/TIME_CONSTANT_MS);
      position+=(target-position)*progress;
      if(Math.abs(target-position)<=STOP_DISTANCE)position=target;
      window.scrollTo({top:position,behavior:'instant'});
      lastWritten=window.scrollY;
      previousTime=now;
      frame=position===target?0:requestAnimationFrame(animate);
    }

    function wheel(event:WheelEvent){
      const mode=event.deltaMode;
      const {deltaX,deltaY}=event;
      if(event.defaultPrevented||!event.cancelable||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||
        !deltaY||(mode===0&&Math.abs(deltaY)<4)||Math.abs(deltaX)>=Math.abs(deltaY)||
        mode===2||pageLocked()||usesNestedScroll(event)){
        stop();
        return;
      }

      if(!frame||Math.abs(window.scrollY-lastWritten)>1){
        stop();
        position=target=lastWritten=window.scrollY;
      }
      // Discard the pending distance when the visitor reverses direction.
      if((target-position)*deltaY<0)target=position;
      const next=clamp(target+deltaY*(mode===1?40:1)*WHEEL_TRAVEL);
      if(next===target)return;
      event.preventDefault();
      target=next;
      if(!frame){
        previousTime=performance.now();
        frame=requestAnimationFrame(animate);
      }
    }

    function update(){
      stop();
      window.removeEventListener('wheel',wheel);
      if(preference.matches)window.addEventListener('wheel',wheel,{passive:false});
    }

    preference.addEventListener('change',update);
    window.addEventListener('keydown',stop,true);
    window.addEventListener('pointerdown',stop,true);
    window.addEventListener('hashchange',stop);
    window.addEventListener('popstate',stop);
    update();
    return ()=>{
      stop();
      preference.removeEventListener('change',update);
      window.removeEventListener('wheel',wheel);
      window.removeEventListener('keydown',stop,true);
      window.removeEventListener('pointerdown',stop,true);
      window.removeEventListener('hashchange',stop);
      window.removeEventListener('popstate',stop);
    };
  },[]);
}

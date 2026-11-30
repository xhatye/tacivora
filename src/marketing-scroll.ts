import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';

export function mountWorkflowMotion(story:HTMLElement,select:(step:number)=>void){
  gsap.registerPlugin(ScrollTrigger);
  const media=gsap.matchMedia();
  media.add('(min-width: 961px) and (prefers-reduced-motion: no-preference)',()=>{
    const visual=story.querySelector<HTMLElement>('.tv-blueprint');
    if(!visual)return;
    story.setAttribute('data-scroll-ready','');
    let current=-1;
    const timeline=gsap.timeline({scrollTrigger:{
      trigger:story,start:'top 80px',end:'bottom bottom',scrub:.3,
      onUpdate:({progress})=>{
        const next=Math.min(2,Math.round(progress*2));
        if(next!==current){current=next;select(next);}
      },
    }});
    timeline.fromTo(visual,{'--story-progress':0},{'--story-progress':1,ease:'none',duration:1});
    timeline.fromTo('.tv-wire-sheet-back',{xPercent:-9,rotation:-13},{xPercent:24,rotation:-3,ease:'power1.inOut'},0);
    timeline.fromTo('.tv-wire-sheet-front',{xPercent:12,rotation:12},{xPercent:-23,rotation:2,ease:'power1.inOut'},0);
    return()=>story.removeAttribute('data-scroll-ready');
  },story);
  return()=>media.revert();
}

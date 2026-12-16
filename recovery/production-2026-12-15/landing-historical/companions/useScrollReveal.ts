import {useEffect} from 'react';

/** Reveal once; content stays visible without JS, observer support or motion. */
export function useScrollReveal(){
 useEffect(()=>{
  const root=document.querySelector('.pv-home');
  if(!root||!('IntersectionObserver' in window))return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(motion.matches)return;
  const previews='.pv-flow-card,.pv-vat-window';
  const nodes=Array.from(root.querySelectorAll<HTMLElement>(previews+',.pv-intro>*,.pv-flow-heading,.pv-included>*,.pv-case-heading,.pv-case-visual,.pv-case-list,.pv-section-heading,.pv-feature,.pv-ai-story-heading,.pv-difference .pv-container>*,.pv-offer>*,.pv-faq>*,.pv-final>*,.seo-home-resources>*'));
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-revealed');observer.unobserve(entry.target)}
  },{threshold:.08,rootMargin:'0px 0px -32px 0px'});
  nodes.forEach(node=>{
   if(node.getBoundingClientRect().top<innerHeight-32&&!node.matches(previews))return;
   node.classList.add('home-reveal');
   const siblings=Array.from(node.parentElement?.children??[]);
   node.style.setProperty('--reveal-delay',`${Math.min(siblings.indexOf(node),3)*70}ms`);
   observer.observe(node);
  });
  const showAll=()=>{if(motion.matches){observer.disconnect();nodes.forEach(node=>node.classList.add('is-revealed'))}};
  motion.addEventListener('change',showAll);
  return()=>{observer.disconnect();motion.removeEventListener('change',showAll);nodes.forEach(node=>{node.classList.remove('home-reveal','is-revealed');node.style.removeProperty('--reveal-delay')})};
 },[]);
}

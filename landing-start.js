import './landing-sources.js?v=sources-1';

const clamp=n=>Math.max(0,Math.min(1,n));
const reveal=(p,a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t)};
const skeleton=()=>'<span class="lr-skeleton"><i></i><i></i><i></i><i></i></span>';
const icon=paths=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
function render(){return `<div class="lr-pin"><div class="lr-composition">
 <header class="lr-heading"><h2 id="lr-title"><span class="lr-title-first">Commencez par un dossier.</span><span class="lr-title-second">Puis passez la main.</span></h2></header>
 <div class="lr-stage">
  <div class="lr-grid" aria-hidden="true">${Array.from({length:15},(_,i)=>`<span class="lr-cell${i===7?' lr-slot':''}">${i===7?'':skeleton()}</span>`).join('')}</div>
  <article class="lr-dossier" aria-label="À réunir pour votre premier essai">
   <div class="lr-cover" aria-hidden="true">${skeleton()}</div>
   <div class="lr-dossier-content">
    <h3>VOTRE PREMIER ESSAI</h3>
    <ul>
     <li>${icon('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>')}<span>Un dossier client</span></li>
     <li>${icon('<path d="m9 15 7-7a3 3 0 0 0-4-4l-8 8a5 5 0 0 0 7 7l9-9"/>')}<span>Une consigne et sa source</span></li>
     <li>${icon('<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>')}<span>Un collègue qui reprend</span></li>
    </ul>
   </div>
  </article>
 </div>
 <div class="lr-ending"><p>Le test : retrouver quoi faire sans devoir vous appeler.</p><a class="lr-cta" href="/pilote" tabindex="-1" inert><span>Préparer un essai en équipe</span></a></div>
</div></div>`}

function install(home){
 const section=document.createElement('section');section.className='lr-start';section.id='premier-dossier';section.setAttribute('aria-labelledby','lr-title');section.innerHTML=render();home.querySelector('.pv-offer').before(section);
 const pin=section.querySelector('.lr-pin'),cover=section.querySelector('.lr-cover'),slot=section.querySelector('.lr-slot'),dossier=section.querySelector('.lr-dossier'),first=section.querySelector('.lr-title-first'),second=section.querySelector('.lr-title-second'),content=section.querySelector('.lr-dossier-content'),ending=section.querySelector('.lr-ending'),cta=section.querySelector('.lr-cta'),ghost=cover.querySelector('.lr-skeleton');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),short=matchMedia('(max-height: 760px)'),events=new AbortController();let frame=0,visible=false,last=-1,ctaEnabled=false,seedX=.5,seedY=.5;
 const pinned=()=>!reduced.matches&&!short.matches;
 function draw(progress){
  const p=clamp(progress);if(p===last)return;last=p;section.dataset.progress=p.toFixed(4);
  const grow=reveal(p,.3,.56),blue=reveal(p,.28,.45);
  first.style.opacity=String(reveal(p,0,.12)*(1-.7*reveal(p,.6,.75)));second.style.opacity=String(reveal(p,.6,.75));
  cover.style.transform=`scale(${seedX+(1-seedX)*grow},${seedY+(1-seedY)*grow})`;
  cover.style.backgroundColor=`rgb(${Math.round(255*(1-blue))},${Math.round(255-184*blue)},255)`;
  cover.style.borderColor=`rgb(${Math.round(222-222*blue)},${Math.round(226-155*blue)},${Math.round(232+23*blue)})`;
  section.style.setProperty('--lr-grid-opacity',String(1-.8*reveal(p,.3,.6)));
  cover.style.setProperty('--lr-shadow',String(reveal(p,.3,.6)*.18));ghost.style.opacity=String(1-reveal(p,.3,.43));
  content.style.opacity=String(reveal(p,.56,.67));
  const end=reveal(p,.8,.93),open=reveal(p,.8,.91),label=reveal(p,.86,.93);
  ending.style.opacity=String(end);
  cta.style.setProperty('--lr-cta-inset',`${(1-open)*50}%`);
  cta.style.setProperty('--lr-cta-label-inset',`${(1-label)*100}%`);
  const enabled=label>.98;if(enabled!==ctaEnabled){cta.inert=!enabled;cta.tabIndex=enabled?0:-1;ctaEnabled=enabled}
 }
 function measure(){seedX=slot.offsetWidth/dossier.offsetWidth;seedY=slot.offsetHeight/dossier.offsetHeight;last=-1}
 function update(){frame=0;if(!pinned()){draw(1);return}if(!visible)return;const box=section.getBoundingClientRect(),top=parseFloat(getComputedStyle(pin).top),travel=section.offsetHeight-pin.offsetHeight;draw((top-box.top)/Math.max(1,travel))}
 function schedule(){if(!frame)frame=requestAnimationFrame(update)}
 function mode(){section.dataset.pinned=String(pinned());measure();if(pinned())schedule();else draw(1)}
 const options={signal:events.signal};addEventListener('scroll',schedule,{...options,passive:true});addEventListener('resize',()=>{measure();schedule()},options);reduced.addEventListener('change',mode,options);short.addEventListener('change',mode,options);
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule()},{rootMargin:'150px'});observer.observe(section);
 const resize=new ResizeObserver(()=>{measure();schedule()});resize.observe(pin);resize.observe(slot);
 measure();draw(pinned()?0:1);mode();if(location.hash==='#premier-dossier')requestAnimationFrame(()=>section.scrollIntoView({behavior:'instant',block:'start'}));
 return()=>{events.abort();observer.disconnect();resize.disconnect();cancelAnimationFrame(frame);section.remove()};
}
const root=document.getElementById('root');let current,dispose,scheduled=false;
function mount(){scheduled=false;if(current&&!current.isConnected){dispose?.();current=undefined}const home=root?.querySelector('.pv-home.lc-refined');if(home&&!current&&home.querySelector('.pv-offer')){current=home;dispose=install(home)}}
if(root){new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(mount)}}).observe(root,{childList:true,subtree:true});mount()}

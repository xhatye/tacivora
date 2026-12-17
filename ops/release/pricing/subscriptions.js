const faq={"Le premier mois est réglé sur Stripe lors de la souscription. L’abonnement se renouvelle ensuite chaque mois.":"Vous réglez la première période à la souscription. L’abonnement se renouvelle à la fréquence choisie.","Le tarif est mensuel et s’applique à l’ensemble du cabinet, dans les limites de l’offre choisie.":"Le tarif s’applique à l’ensemble du cabinet, dans les limites de l’offre choisie."};
let current=0;let previous=-1;let displayed;
function render(){
 const main=document.querySelector('main.pricing-page');
 if(!main)return;
 let active=main.querySelector('[data-audit-pricing]');
 if(!active||displayed!==active||previous!==current){
  const legacy=main.querySelector('#offres')||main.querySelector('.pricing-faq');
  const template=document.createElement('template');template.innerHTML=layouts[current];
  if(active){const target=main.querySelector('[data-audit-comparison]');target?.remove();active.replaceWith(template.content);}
  else legacy?.before(template.content);
  displayed=main.querySelector('[data-audit-pricing]');previous=current;
 }
 if(displayed)for(const old of main.querySelectorAll(':scope > :is(#offres,.pricing-after-offers,#comparer):not([data-audit-pricing],[data-audit-comparison])')){
  old.setAttribute('data-obsolete-pricing','');old.removeAttribute('id');
 }
 const description=main.querySelector('.pricing-intro > p');
 if(description&&description.textContent!=='Formules pour les cabinets comptables.')description.textContent='Formules pour les cabinets comptables.';
 for(const p of main.querySelectorAll('.pricing-questions details p'))if(faq[p.textContent])p.textContent=faq[p.textContent];
}
new MutationObserver(render).observe(document.body,{subtree:true,childList:true});
render();
fetch("https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-api/api/public/billing-offers?forceFunctionRegion=eu-west-3",{credentials:'omit',redirect:'error'}).then(response=>response.ok?response.json():null).then(value=>{
 if(value){current=value.annual===true?1:0;render();}
}).catch(()=>{});
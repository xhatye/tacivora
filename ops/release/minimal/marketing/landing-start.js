import './landing-sources.js?v=sources-1';

function renderSection(){
 const section=document.createElement('section');
 section.className='lr-start';
 section.id='premier-dossier';
 section.setAttribute('aria-labelledby','lr-title');
 section.innerHTML=`
 <div class="lr-composition">
  <header class="lr-heading">
   <p class="lr-eyebrow">Exemple de reprise TVA</p>
   <h2 id="lr-title">Reprenez un dossier sans repartir de zéro.</h2>
   <p class="lr-intro">Sur le dossier fictif Atelier Lumière, le collègue qui prend le relais retrouve la prochaine action, les pièces manquantes et la consigne à vérifier.</p>
  </header>
  <article class="lr-dossier" aria-labelledby="lr-client">
   <header class="lr-dossier-header">
    <h3 id="lr-client">Atelier Lumière</h3>
    <p>Dossier fictif</p>
   </header>
   <dl class="lr-dossier-facts">
    <div><dt>Prochaine action</dt><dd>Relancer Julie pour le second envoi de justificatifs.</dd></div>
    <div><dt>Pièces manquantes</dt><dd>La facture fournisseur et le justificatif de l’avoir.</dd></div>
    <div><dt>Consigne validée</dt><dd>« Collecte des justificatifs » indique où vérifier les pièces reçues.</dd></div>
   </dl>
  </article>
  <div class="lr-actions">
   <a class="lr-cta" href="/demo/?vue=tva&amp;reprise=demo-vat-atelier&amp;preuve=1">Ouvrir cet exemple en démo</a>
   <a class="lr-pilot-link" href="/pilote">Préparer un essai en équipe</a>
  </div>
 </div>`;
 return section;
}

const root=document.getElementById('root');
let section,scheduled=false,followedAnchor=false;
function mount(){
 scheduled=false;
 const offer=root?.querySelector('.pv-home .pv-offer');
 if(!offer)return;
 if(section?.isConnected&&section.parentNode===offer.parentNode)return;
 section?.remove();
 section=renderSection();
 offer.before(section);
 if(!followedAnchor&&location.hash==='#premier-dossier'){
  followedAnchor=true;
  requestAnimationFrame(()=>section.scrollIntoView({behavior:'instant',block:'start'}));
 }
}
if(root){
 new MutationObserver(()=>{
  if(!scheduled){scheduled=true;requestAnimationFrame(mount)}
 }).observe(root,{childList:true,subtree:true});
 mount();
}

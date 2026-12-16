import './landing-tour.js?v=grain-1';

const root=document.getElementById('root');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let mounted;
function install(home){
 const flow=home.querySelector('.pv-flow'),tour=home.querySelector('.lt-tour'),value=home.querySelector('.lv-value'),suite=home.querySelector('.product-suite');
 if(!flow||!tour||!value||!suite||!home.querySelector('.lt-footer-frame'))return;
 const story=document.createElement('div');story.className='hs-story';
 story.innerHTML=`
 <section class="hs-situation hs-wrap" aria-labelledby="hs-problem-title" id="fonctionnement">
  <div class="hs-section-intro"><span class="hs-eyebrow">UNE ABSENCE AU CABINET</span><h2 id="hs-problem-title">Thomas reprend le dossier.<br>Il lui manque les repères de Camille.</h2><p>Camille suit Atelier Lumière. Pendant son absence, Thomas doit poursuivre la collecte des pièces. Les documents sont là ; les habitudes du client et les derniers échanges sont plus difficiles à retrouver.</p></div>
  <div class="hs-situation-grid"><figure class="hs-absence"><img src="/brand/handover-absence.webp" width="1400" height="933" alt="Un poste de travail vide au cabinet, avec un dossier bleu et un ordinateur fermé." loading="lazy"><figcaption><span class="hs-person">CM</span><span><strong>Camille est absente.</strong><small>Thomas reprend Atelier Lumière.</small></span><span class="hs-handoff" aria-hidden="true">↗</span><span class="hs-person hs-person-light">TB</span></figcaption></figure>
   <div class="hs-questions"><span class="hs-eyebrow">SES QUESTIONS, AVANT D’AGIR</span><a href="#hs-collect"><span>01</span><div><h3>Où sont les pièces en attente ?</h3><p>Le document ne dit pas toujours où chercher la dernière version.</p></div><b aria-hidden="true">↗</b></a><a href="#produit"><span>02</span><div><h3>Quelle date a été convenue avec Julie ?</h3><p>La procédure n’intègre pas forcément le dernier échange.</p></div><b aria-hidden="true">↗</b></a><a href="#hs-act"><span>03</span><div><h3>Qui doit relancer Julie ?</h3><p>Le collègue doit aussi retrouver la prochaine action et son responsable.</p></div><b aria-hidden="true">↗</b></a></div>
  </div>
 </section>
 <section class="hs-collect hs-wrap" id="hs-collect" aria-labelledby="hs-collect-title">
  <div class="hs-collect-visual"><img src="/brand/handover-dossier.webp" width="1400" height="933" loading="lazy" alt="Un dossier bleu réunit une consigne, un échange, une date et une liste de vérifications."/><span class="hs-image-label">UN MÊME DOSSIER POUR LA REPRISE</span></div>
  <div class="hs-collect-copy"><span class="hs-step">01 <span>TRANSMETTRE</span></span><h2 id="hs-collect-title">Camille transmet ce que les pièces seules ne disent pas.</h2><p>L’entretien guidé l’aide à noter les habitudes du client, les contacts et les contrôles à effectuer. Une fiche relue conserve ces consignes avec leurs sources.</p>
   <article class="hs-note"><header><span class="hs-file-symbol" aria-hidden="true">↳</span><div><strong>Collecte des justificatifs</strong><small>Atelier Lumière · Consigne de reprise</small></div></header><dl><div><dt>Où chercher</dt><dd>Dans la GED, sous « Pièces à recevoir ».</dd></div><div><dt>Quel contrôle</dt><dd>Vérifier les justificatifs en attente chaque vendredi.</dd></div><div><dt>Qui contacter</dt><dd>Julie, pour compléter le dernier envoi.</dd></div></dl><footer><span>Entretien de passation</span><span>✓ Relu par Léa</span></footer></article>
  </div>
 </section>
 <section class="hs-check hs-wrap" aria-labelledby="hs-check-title"><div class="hs-step-heading"><span class="hs-step">02 <span>VÉRIFIER</span></span><h2 id="hs-check-title">Thomas vérifie les informations<br>avant de reprendre.</h2><p>Une date a changé dans un mail ? Il retrouve les deux passages et voit ce qui reste à faire confirmer.</p></div><div class="hs-evidence-slot"></div></section>
 <section class="hs-act hs-wrap" id="hs-act" aria-labelledby="hs-act-title"><div class="hs-act-copy"><span class="hs-step">03 <span>POURSUIVRE</span></span><h2 id="hs-act-title">Il sait quoi vérifier,<br>puis quoi faire.</h2><p>Thomas reprend avec une consigne relue, les sources à consulter et les actions attribuées. Les informations encore incertaines restent visibles dans le dossier.</p><div class="hs-result"><span aria-hidden="true">↳</span><p><strong>Le point de départ est préparé.</strong><br>Il peut poursuivre le dossier sans reconstituer tout l’historique.</p></div></div>
  <div class="hs-plan"><header><div><span class="hs-eyebrow">ATELIER LUMIÈRE</span><h3>Les vérifications de Thomas</h3></div><span class="hs-person hs-person-light">TB</span></header><p class="hs-plan-hint">Essayez la liste de reprise.</p><div class="hs-task-list"><label><input type="checkbox"><span><strong>Retrouver la liste des pièces en attente</strong><small>GED · Pièces à recevoir</small></span></label><label><input type="checkbox"><span><strong>Faire confirmer la date du 24 juin</strong><small>Procédure et mail de Julie · Date à confirmer</small></span></label><label><input type="checkbox"><span><strong>Préparer la relance de Julie</strong><small>Facture fournisseur · Responsable : Thomas</small></span></label></div><footer><span class="hs-progress" aria-hidden="true"><i></i></span><span class="hs-count" role="status" aria-live="polite">0 / 3 points vérifiés</span></footer></div>
 </section>
 <div class="hs-scale-heading hs-wrap"><span class="hs-eyebrow">À L’ÉCHELLE DU CABINET</span><h2>Et quand plusieurs dossiers<br>changent de main ?</h2><p>Gardez la même vue sur les responsables, les pièces manquantes et les prochaines actions.</p></div>`;
 flow.before(story);
 const slot=story.querySelector('.hs-evidence-slot');slot.append(value);
 // Reuse the real source comparison interaction once, inside the narrative.
 value.querySelector('.lv-heading h2').textContent='20 ou 24 juin ? Les deux sources sont sous les yeux.';
 value.querySelector('.lv-heading>p').textContent='La procédure prévoit le 20 juin. Le mail annonce un envoi le 24. Tacivora montre cet écart ; Thomas doit faire confirmer la date avant de modifier le suivi.';
 value.querySelector('.lv-eyebrow').textContent='LE POINT À CLARIFIER';
 const tabLabels=['Les deux dates','L’écart à vérifier','Les passages cités'];
 value.querySelectorAll('[role=tab]').forEach((tab,i)=>{const label=[...tab.childNodes].find(n=>n.nodeType===3);if(label)label.textContent=tabLabels[i];});
 // The comparison remains available through the existing product anchor.
 const name=home.querySelector('.pv-hero h1');if(name){name.textContent='Un collaborateur s’absente. Préparez la reprise de ses dossiers.';const label=document.createElement('span');label.className='hs-hero-label';label.textContent='POUR LES CABINETS COMPTABLES';name.before(label);}
 const description=home.querySelector('.pv-hero h1')?.parentElement.querySelector('p');if(description)description.textContent='Le collègue qui reprend doit savoir où trouver les pièces, quoi vérifier et qui relancer. Tacivora réunit ces repères dans chaque dossier client.';
 const heroLink=home.querySelector('.pv-hero-guide');if(heroLink){heroLink.href='#fonctionnement';heroLink.textContent='Suivre une reprise de dossier';heroLink.removeAttribute('aria-label');}
 const matrixTitle=home.querySelector('.lm-card-heading h2');if(matrixTitle)matrixTitle.textContent='Voir les reprises du cabinet.';
 const matrixCopy=home.querySelector('.lm-card-heading>p');if(matrixCopy)matrixCopy.textContent='Comparez les responsables, les échéances et les actions dans un tableau personnalisable.';
 const sharedTitle=home.querySelector('.lm-team h3');if(sharedTitle)sharedTitle.textContent='Un espace par client.';
 const sharedCopy=home.querySelector('.lm-team header>p');if(sharedCopy)sharedCopy.textContent='Les membres autorisés retrouvent les documents et les contributions liés au dossier.';
 const offer=home.querySelector('.pv-offer'),offerTitle=offer?.querySelector('h2'),offerCopy=offer?.querySelector('.pv-offer-copy>p');if(offerTitle)offerTitle.textContent='Essayez ce parcours dans le logiciel.';if(offerCopy)offerCopy.textContent='Ouvrez le cabinet de démonstration et suivez le guide jusqu’à la reprise d’un dossier.';
 const offerCta=offer?.querySelector('.pv-offer-copy a.pv-btn');if(offerCta){offerCta.href='/demo';offerCta.textContent='Ouvrir la démo';offerCta.removeAttribute('aria-label');}
 const guideIntro=home.querySelector('.lt-footer-introduction');if(guideIntro)guideIntro.textContent='Pour préparer votre première passation, consultez notre guide.';
 // Remove superseded presentations from both the visual and accessibility trees.
 if(flow.id==='fonctionnement')flow.removeAttribute('id');
 flow.hidden=true;tour.hidden=true;home.querySelector('.pv-final').hidden=true;
 home.classList.add('hs-enabled');
 const inputs=[...story.querySelectorAll('.hs-task-list input')];
 const refresh=()=>{const n=inputs.filter(i=>i.checked).length;story.querySelector('.hs-count').textContent=`${n} / 3 points vérifiés`;story.querySelector('.hs-progress i').style.width=`${n/3*100}%`;};
 inputs.forEach(input=>input.addEventListener('change',refresh));
 const reveal=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('hs-seen');reveal.unobserve(e.target)}},{threshold:.1});
 story.querySelectorAll('.hs-collect,.hs-step-heading,.hs-act,.hs-scale-heading').forEach(e=>reveal.observe(e));
 // Existing scroll anchors move with the comparison and matrix elements.
 if(location.hash)requestAnimationFrame(()=>{try{document.querySelector(location.hash)?.scrollIntoView()}catch{}});
 return {home,story,dispose:()=>{reveal.disconnect();story.remove();home.classList.remove('hs-enabled')}};
}
let scheduled=false;
function mount(){scheduled=false;const home=root?.querySelector('.pv-home');if(mounted&&!mounted.home.isConnected){mounted.dispose();mounted=undefined}if(home&&!mounted)mounted=install(home);}
const observer=new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(mount)});
if(root){observer.observe(root,{childList:true,subtree:true});mount()}

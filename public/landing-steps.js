import './landing-tour.js?v=grain-1';

const glyph=(name,size=24)=>{
 const paths={
 capture:'<path d="M8 3h12l6 6v18H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" fill="#E7EEFF"/><path d="M20 3v6h6" fill="#9CB8FF"/><path d="M10 12h8M10 17h5M10 22h7" stroke="#0047FF" stroke-width="1.7" stroke-linecap="round"/><path d="m18 21 7-7 3 3-7 7-4 1 1-4Z" fill="#0047FF"/><path d="m24 15 3 3" stroke="#fff" stroke-width="1.1"/>',
 pieces:'<path d="M8 5h14l5 5v18H8V5Z" fill="#E7EEFF"/><path d="M22 5v5h5" fill="#9CB8FF"/><path d="M12 14h10M12 19h8" stroke="#0047FF" stroke-width="1.7" stroke-linecap="round"/><path d="m6 22 6-6a4 4 0 0 1 5.7 5.7l-6 6a2.5 2.5 0 0 1-3.5-3.5l5.5-5.5" stroke="#0047FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
 date:'<rect x="4" y="7" width="24" height="22" rx="5" fill="#E7EEFF"/><path d="M4 13V9a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v4H4Z" fill="#0047FF"/><path d="M10 3v6M22 3v6" stroke="#0047FF" stroke-width="2.3" stroke-linecap="round"/><path d="M10 18h3M19 18h3M10 24h3" stroke="#0047FF" stroke-width="2" stroke-linecap="round"/><circle cx="23" cy="25" r="5" fill="#fff" stroke="#0047FF" stroke-width="1.6"/><path d="M23 22v3h2" stroke="#0047FF" stroke-width="1.5" stroke-linecap="round"/>',
 owner:'<circle cx="13" cy="10" r="6" fill="#A7C0FF"/><path d="M3 29v-4a10 10 0 0 1 20 0v4H3Z" fill="#E7EEFF"/><path d="M20 15h9m-4-4 4 4-4 4" stroke="#0047FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 26v-2a5 5 0 0 1 10 0v2" stroke="#0047FF" stroke-width="1.8" stroke-linecap="round"/>',
 review:'<path d="M7 3h12l6 6v16H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" fill="#E7EEFF"/><path d="M19 3v6h6" fill="#9CB8FF"/><path d="M9 13h8M9 18h5" stroke="#0047FF" stroke-width="1.7" stroke-linecap="round"/><circle cx="22" cy="22" r="6" fill="#fff" stroke="#0047FF" stroke-width="2"/><path d="m26 26 4 4" stroke="#0047FF" stroke-width="2.2" stroke-linecap="round"/>',
 check:'<circle cx="16" cy="16" r="14" fill="#0047FF"/><path d="m9 16 5 5 9-10" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'
 };
 return `<svg data-hi-icon="${name}" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true">${paths[name]||paths.capture}</svg>`;
};
function renderCards(sources){
 const contents=[
  {title:'Rassemblez les consignes',copy:'Où sont les pièces ? Qui contacter ? L’entretien guidé conserve les repères utiles avec les documents du dossier.',visual:`<img class="hi-photo" src="${sources[0]}" alt="Une collaboratrice note les consignes pendant un entretien." loading="lazy" decoding="async"><div class="hi-capture"><span class="hi-symbol">${glyph('capture',32)}</span><div class="hi-capture-copy"><strong>Consigne enregistrée</strong><span>Atelier Lumière</span></div><span class="hi-save-status">${glyph('check',16)}</span><span class="hi-capture-source">Entretien de passation · Collecte des pièces</span></div>`},
  {title:'Gardez une référence relue',copy:'Une fiche réunit la consigne et ses sources. Une personne habilitée la relit avant sa publication.',visual:`<div class="hi-phone"><span class="hi-phone-camera" aria-hidden="true"></span><img src="${sources[1]}" alt="Le dossier Atelier Lumière sur mobile, en mode clair." width="780" height="1688" loading="lazy" decoding="async"></div><span class="hi-mobile-tag">Fiche et sources réunies</span>`},
  {title:'Préparez la prochaine action',copy:'Précisez le responsable, les pièces manquantes et l’échéance à confirmer pour le collègue qui reprend.',visual:`<img class="hi-photo" src="${sources[2]}" alt="Un collaborateur consulte le dossier sur son téléphone." loading="lazy" decoding="async"><div class="hi-actions"><header><span>Prochaines actions</span><b>3</b></header><div class="hi-action"><span class="hi-action-symbol">${glyph('pieces',25)}</span><span><strong>Réunir les pièces</strong><small>Justificatifs manquants</small></span></div><div class="hi-action"><span class="hi-action-symbol">${glyph('date',25)}</span><span><strong>Confirmer la date</strong><small>Échéance du dossier</small></span></div><div class="hi-action"><span class="hi-action-symbol">${glyph('owner',25)}</span><span><strong>Attribuer la relance</strong><small>Responsable désigné</small></span></div></div>`},
  {title:'Repérez les fiches à relire',copy:'Distinguez les fiches validées, celles à relire et les sources à vérifier avant de poursuivre.',visual:`<img class="hi-photo" src="${sources[3]}" alt="Une collaboratrice examine les informations du dossier." loading="lazy" decoding="async"><div class="hi-review"><header>${glyph('review',23)}<strong>État des fiches</strong><span>10 fiches</span></header><div class="hi-review-body"><div class="hi-ring" aria-hidden="true"><svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="28" fill="none" stroke="#d7e2ff" stroke-width="6"/><circle cx="36" cy="36" r="28" fill="none" stroke="#0047ff" stroke-width="6" pathLength="100" stroke-dasharray="70 30" transform="rotate(-90 36 36)" stroke-linecap="round"/></svg><span><b>7</b><small>validées</small></span></div><div class="hi-review-open"><strong>3</strong><span>fiches à relire</span></div></div><footer><span class="hi-source-dot" aria-hidden="true"></span>Sources à vérifier<span>0</span></footer></div>`}
 ];
 return contents.map((c,i)=>`<li class="lt-card hi-card hi-card-${i+1}"><div class="hi-visual"><span class="hi-number">${i+1}</span>${c.visual}</div><h3 class="lt-card-title">${c.title}</h3><p>${c.copy}</p></li>`).join('');
}
const root=document.getElementById('root');let current,scheduled=false;
function mount(){
 scheduled=false;
 const home=root?.querySelector('.pv-home'),cards=home?.querySelector('.lt-cards'),matrix=home?.querySelector('.lm-section');
 if(current&&!current.isConnected)current=undefined;
 if(!home||current||!cards||!matrix||!home.querySelector('.lt-footer-frame'))return;
 const sources=[...cards.querySelectorAll('.lt-card-picture>img')].map(e=>e.getAttribute('src'));if(sources.length!==4)return;
 cards.innerHTML=renderCards(sources);
 const flow=home.querySelector('.pv-flow');flow.dataset.hiRefined='';
 const subtitle=flow.querySelector('.lt-flow-subtitle');if(subtitle)subtitle.textContent='Quatre étapes pour préparer la reprise d’un dossier client.';
 const title=home.querySelector('.pv-hero h1');if(title){title.textContent='Un collaborateur s’absente. Préparez la reprise de ses dossiers.';const label=document.createElement('span');label.className='hi-hero-label';label.textContent='POUR LES CABINETS COMPTABLES';title.before(label);}
 const copy=title?.parentElement.querySelector('p');if(copy)copy.textContent='Le collègue qui reprend doit savoir où trouver les pièces, quoi vérifier et qui relancer. Tacivora réunit ces repères dans chaque dossier client.';
 const guide=home.querySelector('.pv-hero-guide');if(guide){guide.textContent='Suivre une reprise de dossier';guide.href='#fonctionnement';guide.removeAttribute('aria-label');}
 const scale=document.createElement('header');scale.className='hi-scale-heading';scale.innerHTML='<span>À L’ÉCHELLE DU CABINET</span><h2>Et quand plusieurs dossiers<br>changent de main ?</h2><p>Gardez la même vue sur les responsables, les pièces manquantes et les prochaines actions.</p>';matrix.before(scale);
 const shared=matrix.querySelector('.lm-team h3');if(shared)shared.textContent='Un espace par client.';
 const matrixTitle=matrix.querySelector('.lm-card-heading h2');if(matrixTitle)matrixTitle.textContent='Voir les reprises du cabinet.';
 home.classList.add('hi-refined');current=home;
}
if(root){new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(mount)}}).observe(root,{childList:true,subtree:true});mount()}

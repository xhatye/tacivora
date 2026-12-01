// Editable homepage enhancement. The current public React bundle is deliberately untouched.
export const copy = {
  category: 'Logiciel de passation pour cabinets comptables',
  title: 'Transmettez vos dossiers clients sans perdre les consignes essentielles.',
  description: 'Documentez les particularités de chaque client, faites valider les consignes et transmettez les actions en cours.',
  note: 'Sans compte · Données fictives',
  cta: 'Essayer la démo'
};
export const trustHTML = '<section class="yc-trust" aria-label="Les garanties de Tacivora"><a href="/securite"><strong>Base et API à Paris</strong><span>Hébergement Supabase</span></a><a href="/securite"><strong>Accès par dossier</strong><span>Droits réservés aux membres autorisés</span></a><a href="#fonctionnement"><strong>Consignes relues</strong><span>Validation par votre équipe</span></a></section>';
export function processCards() {
  const grid = document.createElement('ol');
  grid.className = 'lt-cards yc-process';
  grid.innerHTML = [
    ['01','Documentez les consignes','Rassemblez les contacts, les habitudes, les contrôles et les documents du client.'],
    ['02','Faites valider les fiches','Un membre habilité vérifie les consignes et les sources avant publication.'],
    ['03','Reprenez les actions','Retrouvez les fiches validées, les pièces attendues et la prochaine action.']
  ].map(([n,title,body])=>'<li class="yc-step"><span>'+n+'</span><h3>'+title+'</h3><p>'+body+'</p></li>').join('');
  return grid;
}
export function installYC(home, process, cards, tour) {
  const hero = home.querySelector('.pv-hero');
  const copyBox = hero?.querySelector('.pv-hero-copy');
  const title = copyBox?.querySelector('h1'), desc = copyBox?.querySelector(':scope > p:not(.yc-category):not(.yc-demo-note)');
  const cta = copyBox?.querySelector('a[href="/demo"]');
  if (!hero || !copyBox || !title || !desc || !cta) throw Error('Expected Tacivora hero missing');
  const previous = {title:title.textContent,desc:desc.textContent,cta:cta.innerHTML};
  title.textContent=copy.title;desc.textContent=copy.description;
  const svg=cta.querySelector('svg');
  cta.replaceChildren(document.createTextNode(copy.cta+' ')); if(svg)cta.append(svg);
  let category=copyBox.querySelector('.yc-category');
  if(!category){category=document.createElement('p');category.className='yc-category';title.before(category);}
  category.textContent=copy.category;
  let note=copyBox.querySelector('.yc-demo-note');
  if(!note){note=document.createElement('p');note.className='yc-demo-note';copyBox.append(note);}
  note.textContent=copy.note;
  let trust=home.querySelector('.yc-trust');
  if(!trust){const temp=document.createElement('template');temp.innerHTML=trustHTML;trust=temp.content.firstElementChild;hero.after(trust);}
  const heading=process.querySelector('.pv-flow-heading>h2');
  const intro=process.querySelector('.pv-flow-heading>p:not(.lt-flow-subtitle)');
  const subtitle=process.querySelector('.lt-flow-subtitle');
  const prevHeading=heading?.textContent,prevIntro=intro?.textContent;
  if(heading)heading.textContent='Une passation en trois étapes';
  if(intro)intro.textContent='Du départ d’un collaborateur à la reprise de son portefeuille.';
  if(subtitle)subtitle.hidden=true;
  const cases=document.createElement('section');cases.className='yc-cases';cases.setAttribute('aria-labelledby','yc-cases-title');
  cases.innerHTML='<h2 id="yc-cases-title">Quand utiliser Tacivora ?</h2><div><a href="/decouvrir?cas=depart"><strong>Départ d’un collaborateur</strong><span>Transmettre les dossiers avant son départ.</span></a><a href="/decouvrir?cas=absence"><strong>Congé ou absence</strong><span>Organiser un remplacement.</span></a><a href="/decouvrir?cas=arrivee"><strong>Arrivée dans l’équipe</strong><span>Confier un portefeuille à un collègue.</span></a></div>';
  cards.after(cases);
  const detail=document.createElement('details');detail.className='yc-details';
  const summary=document.createElement('summary');summary.textContent='Voir le parcours détaillé dans le cabinet de démonstration';
  detail.append(summary);tour.before(detail);detail.append(tour);
  // Preserve direct links to the walkthrough and legacy feature anchors.
  const revealHash=()=>{if(location.hash==='#parcours-anime'||location.hash==='#lt-tour-title'){detail.open=true;requestAnimationFrame(()=>tour.scrollIntoView());}};
  window.addEventListener('hashchange',revealHash);revealHash();
  // Retain full connector and matrix demonstrations; replace duplicate sales/security
  // presentations with a compact factual reassurance strip and one final CTA.
  const extra=[...home.querySelectorAll('.lv-security,.pv-offer')];
  const saved=extra.map(node=>({node,hidden:node.hidden}));
  extra.forEach(node=>{node.hidden=true;node.classList.add('yc-superseded');});
  const final=home.querySelector('.pv-final');
  const price=document.createElement('p');price.className='yc-price';
  price.innerHTML='À partir de <strong>149 €/mois par cabinet.</strong> <a href="/tarifs">Comparer les offres</a>';
  const finalActions=final?.querySelector('.pv-actions');
  if(finalActions)finalActions.before(price);
  const oldFinal=final?.querySelector('a[href="/demo"]');const prevFinal=oldFinal?.textContent;
  if(oldFinal)oldFinal.textContent=copy.cta;
  const offer=home.querySelector('.pv-offer');const offerId=offer?.id;
  if(offerId&&final){offer.removeAttribute('id');final.id=offerId;}
  const labels=[...home.querySelectorAll('.lv-demo-link,.lm-footer a[href="/demo"]')].map(a=>[a,a.textContent]);
  labels.forEach(([a])=>a.textContent=copy.cta);
  home.dataset.ycReady='v1';
  return ()=>{
    delete home.dataset.ycReady;window.removeEventListener('hashchange',revealHash);
    title.textContent=previous.title;desc.textContent=previous.desc;cta.innerHTML=previous.cta;
    category.remove();note.remove();trust.remove();cases.remove();price.remove();
    if(heading)heading.textContent=prevHeading;if(intro)intro.textContent=prevIntro;if(subtitle)subtitle.hidden=false;
    if(detail.parentNode)detail.before(tour);detail.remove();
    saved.forEach(({node,hidden})=>{node.hidden=hidden;node.classList.remove('yc-superseded');});
    if(offerId&&final){final.removeAttribute('id');offer.id=offerId;}
    if(oldFinal)oldFinal.textContent=prevFinal;labels.forEach(([a,label])=>a.textContent=label);
  };
}

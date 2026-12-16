import {renderInfoDetail} from './landing-details.js?v=info-details-1';
import {installLandingValue} from './landing-value.js?v=product-suite-1';

const chapters = [
  {
    tab: 'Entretien', title: 'Recueillir les consignes', heading: 'Renseignez les consignes dans un entretien guidé.',
    summary: 'Documentez les contacts, les habitudes du client et les contrôles à effectuer. Les réponses restent associées au dossier.',
    photo: 'parcours-entretien.webp', card: 'parcours-entretien.webp', screen: 'portfolio-entretien',
    next: 'portfolio-dossier', label: 'Entretien de passation', notice: 'Réponse enregistrée', detail: 'Atelier Lumière · Collecte des justificatifs',
    bits: ['Habitudes du client', 'Pièces à vérifier'],
    questions: [
      ['Que faut-il transmettre pendant l’entretien ?', 'Notez où le client dépose ses pièces, qui contacter en cas d’oubli et quels contrôles effectuer avant la prochaine échéance. Dans le dossier fictif Atelier Lumière, la consigne indique de vérifier les pièces le vendredi.', 'Guide de passation', '/aide'],
      ['Comment joindre les documents utiles ?', 'Ouvrez le dossier client et ajoutez les documents qui expliquent la consigne. La démo permet de suivre le parcours avec des fichiers fictifs et de vérifier comment une source est rattachée à une fiche.', 'Voir les dossiers de démonstration', '/demo'],
    ],
  },
  {
    tab: 'Relecture', title: 'Faire relire les fiches', heading: 'Consultez les fiches et les étapes de reprise.',
    summary: 'Chaque fiche réunit la consigne, son auteur, son statut et ses sources. La checklist permet de suivre la prise en main du dossier.',
    photo: 'parcours-relecture.webp', screen: 'portfolio-fiche', next: 'portfolio-dossier', label: 'Fiche et dossier client',
    notice: 'Fiche validée', detail: 'Collecte des justificatifs · Atelier Lumière',
    bits: ['Note de collecte', 'Entretien de passation'],
    questions: [
      ['Que vérifie le relecteur ?', 'Il compare la consigne au document ou à l’entretien cité, vérifie que l’action est réalisable et signale ce qui reste à confirmer. La fiche validée devient ensuite une référence pour la reprise.', 'Voir la démo', '/demo'],
      ['Qui peut consulter les fiches ?', 'Les fiches d’un dossier sont accessibles aux membres autorisés à consulter ce dossier. Les droits du cabinet déterminent les actions que chaque membre peut effectuer.', 'Consulter les accès', '/securite'],
    ],
  },
  {
    tab: 'Reprise TVA', title: 'Suivre les actions', heading: 'Attribuez les actions et suivez les pièces manquantes.',
    summary: 'Dans le suivi TVA, renseignez le responsable, la prochaine action et la date confirmée. Retrouvez les pièces attendues et le dernier contrôle effectué.',
    photo: 'parcours-reprise.webp', card: 'parcours-reprise.webp', screen: 'portfolio-tva', next: 'portfolio-passations',
    label: 'Suivi de la reprise TVA', notice: 'Prochaine action', detail: 'Relancer Julie pour les justificatifs',
    bits: ['Responsable désigné', 'Échéance à confirmer'],
    questions: [
      ['Que voit le collègue qui reprend un portefeuille ?', 'Il retrouve les échéances renseignées, le responsable et la prochaine action à effectuer. Les points encore ouverts restent visibles pendant la reprise.', 'Explorer la reprise TVA', '#produit'],
      ['Peut-on partir d’un tableur ?', 'Le parcours d’import accepte un tableur de dossiers TVA. Vérifiez les colonnes et les correspondances avant de confirmer l’import dans le cabinet.', 'Essayer avec des données fictives', '/demo'],
    ],
  },
  {
    tab: 'IA & connecteurs', title: 'Une IA connectée au cabinet', heading: 'Une IA connectée pour préparer vos reprises.',
    summary: 'SharePoint, OneDrive, Pennylane, Gmail : l’IA croise vos sources, crée les dossiers de reprise et renseigne les tâches.',
    photo: 'parcours-chat.webp', card: 'parcours-chat.webp', screen: 'portfolio-recherche', next: 'portfolio-fiche',
    label: 'Chat et fiche citée', notice: 'Source retrouvée', detail: 'Fiche validée · Collecte des justificatifs',
    bits: ['Où sont les pièces en attente ?', 'Dans la GED, sous « Pièces à recevoir ».'],
    questions: [
      ['Que peut préparer l’IA pour une reprise ?', 'Demandez-lui de réunir les consignes d’un dossier, de croiser les documents et les messages, puis de créer le dossier de reprise avec les tâches, le responsable et les pièces attendues. Vous retrouvez les sources utilisées avec le résultat.', 'Découvrir le cabinet de démonstration', '/demo'],
      ['À quoi servent les connecteurs ?', 'Ils apportent le contexte de vos outils : procédures SharePoint, documents OneDrive, exports Pennylane et échanges Gmail. L’IA rapproche ces informations pour préparer une reprise concrète, plutôt que de répondre à partir d’un seul document.', 'Explorer la démo', '/demo'],
    ],
  },
];

const productImage = name => '/product/' + name + '.webp';
const brandImage = name => '/brand/' + name;
const duration = 12000;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
// Keep scene identity separate from its numbered position in the walkthrough.
const chapterOrder = [3, 1, 2, 0];

function chapterTabs() {
  return chapterOrder.map((scene, index) => { const chapter=chapters[scene]; return (
    `<button type="button" data-chapter="${index}" aria-label="${index + 1} ${chapter.tab}" aria-pressed="false" aria-controls="lt-panel"><span class="lt-nav-number">${index + 1}<svg class="lt-nav-ring" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" pathLength="100"/></svg></span><span class="lt-tab-title">${chapter.tab}</span></button>`
  ); }).join('');
}

function cardAnnotation(chapter, index) {
  if (index === 2) return '<span class="lt-card-actions"><span class="lt-actions-caption"><i aria-hidden="true"></i>Les prochaines actions du dossier</span><span class="lt-actions-list"><span><i aria-hidden="true">↗</i><span>Réunir les justificatifs<small>Pièces manquantes</small></span></span><span><i aria-hidden="true">◷</i><span>Confirmer les dates<small>Échéances de reprise</small></span></span><span><i aria-hidden="true">✓</i><span>Attribuer les actions<small>Responsable désigné</small></span></span></span></span>';
  if (index === 3) return '<span class="lt-card-trend"><span class="lt-trend-label">Source retrouvée</span><span class="lt-trend-axis">À clarifier</span><svg viewBox="0 0 240 160" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lt-trend-color"><stop stop-color="#8c7963"/><stop offset=".5" stop-color="#e0df37"/><stop offset="1" stop-color="#13bf8c"/></linearGradient></defs><path class="lt-trend-line" d="M8 139 L120 103 L232 40" fill="none" stroke="url(#lt-trend-color)" stroke-width="2"/><circle cx="8" cy="139" r="6" fill="#8c7963"/><circle class="lt-trend-middle" cx="120" cy="103" r="6" fill="#d5db23"/><circle class="lt-trend-end" cx="232" cy="40" r="7" fill="#0ebc87"/></svg><span class="lt-trend-ticks"><span>Question</span><span>Fiche</span><span>Source</span></span><span class="lt-trend-result">Vérifiée</span></span>';
  return `<span class="lt-card-signal lt-card-confirmation"><i aria-hidden="true">✓</i><span>${chapter.notice}<small>Atelier Lumière · Entretien de passation</small></span><b aria-hidden="true">✓</b></span>`;
}

const overview = [
  {title:'Rassemblez les consignes',text:'Notez où trouver les pièces, qui contacter et quels contrôles effectuer. L’entretien guidé conserve ces repères avec les documents du dossier.'},
  {title:'Gardez une référence relue',text:'Une fiche réunit la consigne, son auteur, sa version et ses sources. Un membre habilité la vérifie avant sa publication.'},
  {title:'Préparez la prochaine action',text:'Dans la reprise TVA, précisez le responsable, les pièces manquantes et la date à confirmer. Le collègue retrouve le point de départ du dossier.'},
  {title:'Repérez les fiches à relire',text:'Le tableau de bord distingue les fiches validées, celles à relire et les sources à vérifier. Ouvrez la bibliothèque pour examiner chaque fiche.'},
];
function processCards() {
  const grid = document.createElement('ol');
  grid.className = 'lt-cards';
  grid.innerHTML = overview.map((item,index) => {
    const mobile=index===1;
    const src=mobile?'/product/atelier-lumiere-mobile-light.png':brandImage(chapters[index].card);
    const annotation=index===3?'<span class="lt-card-knowledge" aria-label="État des fiches : 7 validées, 3 à relire et 0 source à vérifier"><span class="lg-knowledge-heading">État des fiches<span aria-hidden="true">↗</span></span><span class="lg-knowledge-track" aria-hidden="true"></span><span class="lg-knowledge-stats"><span><i></i>Validées<b>7</b></span><span><i></i>À relire<b>3</b></span><span><i></i>Sources à vérifier<b>0</b></span></span></span>':mobile?'':cardAnnotation(chapters[index],index);
    return `<li class="lt-card"><div class="lt-card-picture ${mobile?'lt-card-interface':''}">
      <img src="${src}" alt="${mobile?'Dossier Atelier Lumière dans la démo actuelle, en mode clair sur mobile':''}" loading="lazy" decoding="async">
      <span class="lt-card-number">${index+1}</span>${annotation}</div>
      <h3 class="lt-card-title">${item.title}</h3><p>${item.text}</p></li>`;
  }).join('');
  return grid;
}

function buildWalkthrough() {
  const tour = document.createElement('section');
  tour.className = 'lt-tour';
  tour.id = 'parcours-anime';
  tour.setAttribute('aria-labelledby', 'lt-tour-title');
  tour.innerHTML = `<header class="lt-tour-header">
    <p>Le dossier fictif Atelier Lumière</p>
    <h2 id="lt-tour-title">Suivez une passation de bout en bout.</h2>
  </header>
  <div class="lt-tour-stage" data-current="1">
    <div class="lt-navigation">
      <div class="lt-chapters" role="group" aria-label="Chapitres de la démonstration">${chapterTabs()}</div>
    </div>
    <div class="lt-panel" id="lt-panel"></div>
  </div>
  <dialog class="lt-dialog" aria-labelledby="lt-question-title">
    <form method="dialog"><button aria-label="Fermer la réponse" autofocus>×</button></form>
    <div class="lt-dialog-content"></div>
  </dialog>`;
  return tour;
}

function aiConversation() {
  return `<div class="lt-ai-video" aria-hidden="true"><video muted loop playsinline preload="none" poster="/product/video/ia-connecteurs-poster.jpg"><source data-src="/product/video/ia-connecteurs.mp4" type="video/mp4"></video></div>
  <div class="lt-ai-chat" aria-label="Exemple de conversation avec l’IA Tacivora">
    <div class="lt-ai-chat-label"><img src="/brand/tacivora-symbol.svg" alt="" width="21" height="21"><span>IA TACIVORA</span><span class="lt-ai-connected">Sources connectées</span></div>
    <div class="lt-ai-row lt-ai-question lt-ai-first"><div><p>Crée la reprise d’Atelier Lumière à partir de SharePoint et du mail de Julie. Prépare les tâches pour Thomas.</p></div></div>
    <div class="lt-ai-row lt-ai-thinking"><div><span class="lt-ai-orbit" aria-hidden="true"></span><span>Lecture des sources<br><small>Préparation du dossier et des tâches</small></span></div></div>
    <div class="lt-ai-row lt-ai-answer lt-ai-result"><div><p>Le dossier de reprise est créé. J’ai croisé la procédure SharePoint avec le mail de Julie et préparé <b>3 tâches pour Thomas.</b></p><div class="lt-ai-tasks"><span class="lt-ai-task-title">↳ Reprise · Atelier Lumière</span><span><i>□</i>Vérifier la liste des pièces en attente</span><span><i>□</i>Relancer Julie pour la facture fournisseur</span><span><i>□</i>Contrôler le justificatif de l’avoir</span><footer><span><img src="/connectors/sharepoint.svg" alt="" width="15" height="15">Procédure de collecte</span><span><img src="/connectors/gmail.svg" alt="" width="15" height="15">Mail de Julie</span></footer></div></div></div>
    <div class="lt-ai-row lt-ai-question lt-ai-followup"><div><p>Ajoute un contrôle des pièces vendredi.</p></div></div>
    <div class="lt-ai-row lt-ai-answer lt-ai-confirm"><div><p><span class="lt-ai-done" aria-hidden="true">✓</span> Ajouté à la checklist de Thomas, avec les sources liées au dossier.</p></div></div>
  </div>`;
}

function sceneStory(index) {
  if(index===0) return `<div class="lt-story lt-story-tablet">
    <div class="lt-story-invite"><div class="lt-story-app"><img src="/brand/tacivora-symbol.svg" alt="" width="24" height="24"><span>TACIVORA · PASSATION</span><small>À compléter</small></div>
    <strong>Qui suit le dossier Atelier Lumière ?</strong><p>Précisez le contact principal et la personne qui le remplace en son absence.</p>
    <button type="button" data-open-interview>Ouvrir l’entretien <span aria-hidden="true">↗</span></button></div>
    <div class="lt-story-prompt"><span class="lt-story-step">01 / 06 · CONTEXTE</span><strong>Un contact. Un relais.</strong><p>Deux repères à transmettre pour que le prochain collègue sache qui appeler.</p></div>
  </div>`;
  if(index===1) return `<div class="lt-story lt-story-phone">
    <div class="lt-story-paper"><div class="lt-story-source"><span class="lt-story-kicker">CONSIGNE VALIDÉE</span><span class="lt-story-check" aria-hidden="true">✓</span><strong>Chaque vendredi,<br>mettre la liste à jour.</strong><p>Camille actualise le suivi des justificatifs en attente avant la revue mensuelle.</p><footer><span>Source</span>Entretien de passation<br><small>Collecte des justificatifs · Atelier Lumière</small></footer></div></div>
    <div class="lt-story-checklist"><div class="lt-story-next"><span class="lt-story-kicker">VOTRE PRISE EN MAIN</span><div class="lt-story-progress"><b>1 <small>/ 3</small></b><span>étape terminée</span></div><div class="lt-story-track"><i></i></div><p><span aria-hidden="true">✓</span> Dernière revue lue</p><strong><span aria-hidden="true">□</span> Vérifier la liste des pièces en attente</strong><small>Puis prévoir le premier échange avec Julie.</small></div></div>
  </div>`;
  return `<div class="lt-story lt-story-studio"><div class="lt-story-dossier"><span aria-hidden="true">↳</span> Atelier Lumière <small>REPRISE TVA</small></div>
    <div class="lt-story-plan"><header><span class="lt-story-kicker">PROCHAINE ACTION</span><span class="lt-story-owner"><i>TB</i> Thomas Bernard</span></header><strong>Relancer Julie pour le second envoi de justificatifs.</strong><div class="lt-story-missing"><span aria-hidden="true">↳</span><div><b>Deux pièces à obtenir</b><p>Facture fournisseur et justificatif de l’avoir.</p></div></div><footer><span class="lt-story-date"><b>01</b><em>DÉC.</em></span><span>Date confirmée par le cabinet<small>Le responsable et les pièces attendues restent réunis dans le plan de reprise.</small></span></footer></div>
  </div>`;
}

function renderChapter(panel, position) {
  const index = chapterOrder[position];
  const chapter = chapters[index];
  const backgrounds = ['parcours-tablette-scene.webp', 'parcours-telephone-scene.webp', 'parcours-actions-scene.webp', chapter.photo];
  const backdrop = backgrounds[index];
  const screen = index === 1 ? '/product/fiche-full-mobile.png' : index === 2 ? '/product/parcours-tva-mobile.webp' : productImage(chapter.screen);
  const nextScreen = index === 1 || index === 2 ? '/product/dossier-full-mobile.png' : productImage(chapter.next);
  panel.dataset.scene = String(index + 1);
  panel.classList.toggle('lt-custom-mockup',index<3);
  panel.classList.toggle('lt-ai-scene',index===3);
  panel.innerHTML = `<img class="lt-backdrop" src="${brandImage(backdrop)}" alt="" aria-hidden="true" width="1000" height="720"><div class="lt-chapter-copy">
    <span class="lt-chapter-name">0${position + 1} / 04 · ${chapter.tab}</span>
    <h3>${chapter.heading}</h3><p>${chapter.summary}</p>
    <div class="lt-questions">${chapter.questions.map(([title], question) =>
      `<button type="button" data-question="${question}" aria-haspopup="dialog">${title}<span aria-hidden="true">+</span></button>`
    ).join('')}</div>
  </div>
  <div class="lt-composite" aria-hidden="true"><div class="lt-tablet-screen"><img src="${screen}" alt=""><img class="lt-screen-next" src="${nextScreen}" alt=""></div></div>
  <div class="lt-art" aria-hidden="true">
    <img class="lt-photo" src="${brandImage(chapter.photo)}" alt="" width="1000" height="720" decoding="async">
    <div class="lt-device">
      <div class="lt-device-bar"><i></i><i></i><i></i><span>${chapter.label}</span></div>
      <div class="lt-screen"><img src="${productImage(chapter.screen)}" alt="" decoding="async" width="1400" height="1000">
      <img class="lt-screen-next" src="${productImage(chapter.next)}" alt="" decoding="async" width="1400" height="1000"></div>
    </div>
    <div class="lt-toast"><img src="/brand/tacivora-symbol.svg" width="28" height="28" alt=""><div><b>${chapter.notice}</b><small>${chapter.detail}</small></div></div>
    <div class="lt-float lt-float-first">${chapter.bits[0]}</div><div class="lt-float lt-float-second">${chapter.bits[1]}</div>
    ${index === 3 ? '<div class="lt-float lt-float-third">Ouvrir la fiche citée ↗</div>' : ''}
  </div>`;
  if(index<3){
    const pairs=[['ipad-dossier','ipad-entretien'],['iphone-collecte-cafe','iphone-checklist-cafe'],['studio-suivi','studio-organiser']];
    panel.querySelectorAll('.lt-backdrop,.lt-composite,.lt-art').forEach(node=>node.remove());
    const visual=document.createElement('div');
    visual.className='lt-mockup-visual';visual.setAttribute('aria-hidden','true');
    visual.innerHTML=pairs[index].map((name,i)=>`<img class="lt-mockup-photo${i?' lt-mockup-next':''}" src="/product/mockups/${name}.png" alt="" decoding="async">`).join('');
    panel.prepend(visual);
    panel.insertAdjacentHTML('beforeend',sceneStory(index));
    panel.querySelector('[data-open-interview]')?.addEventListener('click',()=>{
      if(reducedMotion.matches) panel.classList.add('lt-story-open');
      else panel.querySelectorAll('.lt-mockup-next,.lt-story-invite,.lt-story-prompt').forEach(node=>node.getAnimations().forEach(animation=>{animation.currentTime=6600;}));
      document.querySelector(`[data-chapter="${chapterOrder.indexOf(0)}"]`)?.focus({preventScroll:true});
    });
  }
  if(index===3){
    panel.querySelectorAll('.lt-backdrop,.lt-composite,.lt-art').forEach(node=>node.remove());
    panel.insertAdjacentHTML('beforeend',aiConversation());

  }
}

function positionTablet(panel) {
  const screen = panel.querySelector('.lt-tablet-screen');
  if (!screen) return;
  const width = panel.clientWidth;
  const height = panel.clientHeight;
  const phone = panel.dataset.scene === '2' || panel.dataset.scene === '3';
  const coordinates = panel.dataset.scene === '3' ? [[.568,.148],[.735,.096],[.845,.785],[.678,.841]] : phone ? [[.625,.113],[.823,.132],[.776,.889],[.576,.855]] : [[.4492,.2713],[.8313,.1160],[.9073,.5862],[.5299,.7734]];
  const screenHeight = phone ? 2200 : 700;
  screen.style.height = screenHeight + 'px';
  const points = coordinates.map(([x,y]) => [x*width,y*height]);
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = points;
  const deltaX1=x1-x2, deltaX2=x3-x2, sumX=x0-x1+x2-x3;
  const deltaY1=y1-y2, deltaY2=y3-y2, sumY=y0-y1+y2-y3;
  const denominator=deltaX1*deltaY2-deltaX2*deltaY1;
  const projectX=(sumX*deltaY2-deltaX2*sumY)/denominator;
  const projectY=(deltaX1*sumY-sumX*deltaY1)/denominator;
  const a=x1-x0+projectX*x1, b=x3-x0+projectY*x3;
  const d=y1-y0+projectX*y1, e=y3-y0+projectY*y3;
  screen.style.transform = `matrix3d(${a/1000},${d/1000},0,${projectX/1000},${b/screenHeight},${e/screenHeight},0,${projectY/screenHeight},0,0,1,0,${x0},${y0},0,1)`;
}

function install(process, footer) {
  const cards = processCards();
  const tour = buildWalkthrough();
  const original = process.querySelector('.pv-flow-grid');
  if (!original) return;

  original.after(cards);
  process.after(tour);
  const disposeValue=installLandingValue(process.closest('.pv-home'),tour);
  process.dataset.storyEnhanced = '';
  const footerParent = footer.parentNode;
  const footerNext = footer.nextSibling;
  const finale = process.closest('.pv-home').querySelector('.pv-final');
  const finaleParent = finale.parentNode;
  const finaleNext = finale.nextSibling;
  const footerFrame = document.createElement('div');
  footerFrame.className = 'lt-footer-frame';
  finale.before(footerFrame);
  footerFrame.append(finale, footer);
  const subtitle = document.createElement('p');
  subtitle.className = 'lt-flow-subtitle';
  subtitle.textContent = 'De l’entretien aux fiches validées, puis à la reprise du dossier.';
  process.querySelector('.pv-flow-heading')?.append(subtitle);
  const footerBar = document.createElement('div');
  footerBar.className = 'lt-footer-links';
  footerBar.innerHTML = '<a href="/confidentialite">Confidentialité</a><a href="/mentions-legales">Mentions légales</a><button type="button" aria-haspopup="dialog" aria-controls="tc-preferences">Préférences de cookies</button>';
  footerBar.querySelector('button').addEventListener('click', () => window.dispatchEvent(new Event('tacivora:open-cookies')));
  const guide = document.createElement('a');
  guide.className = 'lt-footer-guide';
  guide.href = '/aide';
  guide.textContent = 'Le guide';
  const introduction = document.createElement('p');
  introduction.className = 'lt-footer-introduction';
  introduction.textContent = 'Première passation ? Notre guide vous aide à transmettre les consignes, les sources et les prochaines actions du dossier.';
  footer.querySelector('.pv-footer-grid > div:first-child > p')?.after(guide);
  guide.before(introduction);
  const mobileDemo = document.createElement('a');
  mobileDemo.className = 'lt-footer-mobile';
  mobileDemo.href = '/demo';
  mobileDemo.innerHTML = '<img src="/brand/demo-qr.png" width="112" height="112" alt="QR code ouvrant la démo Tacivora"><span>Ouvrir la démo sur mobile</span>';
  guide.after(mobileDemo);
  const socials = footer.querySelector('.pv-socials');
  const socialParent = socials?.parentNode;
  const socialNext = socials?.nextSibling;
  const connections = document.createElement('section');
  connections.className = 'lt-footer-connections';
  connections.innerHTML = '<h3>Retrouver Tacivora</h3>';
  footer.querySelector('.pv-footer-grid > div:nth-child(3)')?.append(connections);
  if (socials) connections.append(socials);
  const footerBottom = footer.querySelector('.pv-footer-bottom');
  footerBottom?.append(footerBar);
  const footerGrid = footer.querySelector('.pv-footer-grid');
  const originalColumns = [...footerGrid.children].slice(1);
  const navigation = document.createElement('nav');
  navigation.className = 'lt-footer-navigation';
  navigation.setAttribute('aria-label', 'Navigation du pied de page');
  const group = (title, links) => {
    const section = document.createElement('section');
    section.className = 'lt-footer-group';
    const heading = document.createElement('h3');
    heading.textContent = title;
    section.append(heading);
    links.forEach(link => section.append(link.cloneNode(true)));
    return section;
  };
  const productLinks = [...originalColumns[0].querySelectorAll(':scope > a')];
  const startLinks = [...originalColumns[1].querySelectorAll(':scope > a')];
  const privacyLinks = [...originalColumns[2].querySelectorAll(':scope > a')];
  const productColumn = document.createElement('div');
  productColumn.className = 'lt-footer-navigation-column';
  productColumn.append(group('Le produit', productLinks), group('Ressources', startLinks.slice(3)));
  const startColumn = document.createElement('div');
  startColumn.className = 'lt-footer-navigation-column';
  startColumn.append(group('Pour commencer', startLinks.slice(0, 3)), connections);
  const privacyColumn = document.createElement('div');
  privacyColumn.className = 'lt-footer-navigation-column';
  privacyColumn.append(group('Confidentialité', privacyLinks));
  navigation.append(productColumn, startColumn, privacyColumn);
  originalColumns.forEach(column => column.classList.add('lt-footer-original-column'));
  footerGrid.append(navigation);
  footerGrid.firstElementChild.classList.add('lt-footer-brand-panel');
  const origin = footer.querySelector('.pv-origin');
  const originParent = origin?.parentNode;
  const originNext = origin?.nextSibling;
  if (origin) footerBottom?.append(origin);
  const footerMobile = matchMedia('(max-width: 991px)');
  const utilities=document.createElement('div');utilities.className='lt-footer-utilities';
  const positionMobileDemo=()=>{const panel=footerGrid.firstElementChild;const links=panel.querySelector('.pv-assistant-links');if(links)links.before(utilities);else panel.append(utilities);utilities.append(mobileDemo,guide)};
  positionMobileDemo();
  footerMobile.addEventListener('change', positionMobileDemo);

  const tabs = [...tour.querySelectorAll('.lt-chapters button')];
  const tracks = [...tour.querySelectorAll('.lt-nav-ring circle')];
  const stage = tour.querySelector('.lt-tour-stage');
  const panel = tour.querySelector('.lt-panel');
  const dialog = tour.querySelector('dialog');
  const dialogBody = dialog.querySelector('.lt-dialog-content');
  let current = 0;
  let elapsed = 0;
  let last = 0;
  let visible = false;
  let frame = 0;
  let paused = reducedMotion.matches;
  let questionTrigger;
  let previousOverflow;

  function select(index) {
    stage.querySelectorAll('.lt-panel-outgoing').forEach(node => node.remove());
    const outgoing=panel.firstElementChild&&!reducedMotion.matches?panel.cloneNode(true):null;
    if(outgoing){
      outgoing.removeAttribute('id');
      outgoing.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
      outgoing.classList.add('lt-panel-outgoing');
      outgoing.setAttribute('aria-hidden','true');outgoing.inert=true;
      panel.after(outgoing);
    }
    current = index;
    elapsed = 0;
    last = 0;
    tabs.forEach((tab, position) => tab.setAttribute('aria-pressed', String(position === index)));
    tracks.forEach(track => { track.style.strokeDashoffset = '100'; });
    renderChapter(panel, index);
    stage.dataset.current = String(chapterOrder[index] + 1);
    stage.dataset.position = String(index + 1);
    positionTablet(panel);
    updatePlay();
    if(outgoing){
      panel.animate([{opacity:0},{opacity:1}],{duration:550,easing:'ease-in-out'});
      outgoing.animate([{opacity:1},{opacity:0}],{duration:550,easing:'ease-in-out'}).finished.then(()=>outgoing.remove(),()=>outgoing.remove());
    }
  }

  function updatePlay() {
    stage.classList.toggle('lt-auto-stopped', paused);
    stage.classList.toggle('lt-paused', !visible || document.hidden || dialog.open || reducedMotion.matches || !!document.querySelector('dialog[open]'));
    const video=panel.querySelector('video');
    if(!video)return;
    if(stage.classList.contains('lt-paused')){
      video.pause();
      return;
    }
    const source=video.querySelector('source[data-src]');
    if(source){
      source.src=source.dataset.src;
      source.removeAttribute('data-src');
      video.load();
    }
    if(video.paused)video.play().catch(()=>{});
  }

  function tick(time) {
    frame = 0;
    if (!active()) return;
    if (last) elapsed += Math.min(time - last, 100);
    last = time;
    const chapterDuration=chapterOrder[current]===3?18000:duration;
    if (elapsed >= chapterDuration) select((current + 1) % chapters.length);
    tracks[current].style.strokeDashoffset = String(100 * (1 - elapsed / (chapterOrder[current]===3?18000:duration)));
    frame = requestAnimationFrame(tick);
  }

  function active() {
    return visible && !paused && !dialog.open && !document.hidden && !panel.contains(document.activeElement) && !document.querySelector('dialog[open]');
  }

  function sync() {
    updatePlay();
    if (active()) {
      if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  }

  function setPaused(value) {
    paused = value;
    sync();
  }

  stage.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-chapter')) {
      select(Number(button.dataset.chapter));
      setPaused(true);
      tracks[current].style.strokeDashoffset = '0';
      return;
    }
    if (!button.hasAttribute('data-question')) return;
    const chapter = chapters[chapterOrder[current]];
    dialogBody.innerHTML = renderInfoDetail(chapterOrder[current],Number(button.dataset.question),chapter);
    questionTrigger = button;
    previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    dialog.scrollTop = 0;
    sync();
  });

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    questionTrigger?.focus({preventScroll:true});
    sync();
  });

  const events = new AbortController();
  const options = {signal: events.signal};
  document.addEventListener('visibilitychange', sync, options);
  document.addEventListener('focusin', sync, options);
  document.addEventListener('focusout', () => queueMicrotask(sync), options);
  reducedMotion.addEventListener('change', event => setPaused(event.matches), options);
  const resizeObserver = new ResizeObserver(() => positionTablet(panel));
  resizeObserver.observe(panel);
  const stageObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, {threshold:.25});
  const cardObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    cards.classList.add('lt-revealed');
    cardObserver.disconnect();
  }, {threshold:.16});
  const dialogObserver = new MutationObserver(sync);
  for (const otherDialog of document.querySelectorAll('dialog:not(.lt-dialog)')) dialogObserver.observe(otherDialog, {attributes:true,attributeFilter:['open']});
  select(0);
  sync();
  stageObserver.observe(stage);
  cardObserver.observe(cards);
  return () => {
    visible = false;
    sync();
    events.abort();
    stageObserver.disconnect();
    resizeObserver.disconnect();
    cardObserver.disconnect();
    dialogObserver.disconnect();
    if (dialog.open) { dialog.close(); document.body.style.overflow = previousOverflow; }
    footerBar.remove();
    utilities.remove();
    guide.remove();
    introduction.remove();
    mobileDemo.remove();
    if (footerParent.isConnected) footerParent.insertBefore(footer, footerNext?.parentNode === footerParent ? footerNext : null);
    if (finaleParent.isConnected) finaleParent.insertBefore(finale, finaleNext?.parentNode === finaleParent ? finaleNext : null);
    footerFrame.remove();
    footerMobile.removeEventListener('change', positionMobileDemo);
    originalColumns.forEach(column => column.classList.remove('lt-footer-original-column'));
    footerGrid.firstElementChild.classList.remove('lt-footer-brand-panel');
    if (origin && originParent) originParent.insertBefore(origin, originNext);
    if (socials && socialParent) socialParent.insertBefore(socials, socialNext);
    connections.remove();
    navigation.remove();
    delete process.dataset.storyEnhanced;
    subtitle.remove();
    cards.remove();
    tour.remove();
    disposeValue();
  };
}

let installed;
let dispose;
const root = document.querySelector('#root');
function mount() {
  const process = root?.querySelector('.pv-home .pv-flow');
  const footer = root?.querySelector('.pv-home .pv-footer');
  if (installed && (!installed.process.isConnected || !installed.footer.isConnected)) {
    dispose?.();
    installed = undefined;
  }
  if (!installed && process && footer && process.querySelector('.pv-flow-grid')) {
    installed = {process, footer};
    dispose = install(process, footer);
  }
}
if (root) {
  new MutationObserver(mount).observe(root, {childList:true,subtree:true});
  mount();
}


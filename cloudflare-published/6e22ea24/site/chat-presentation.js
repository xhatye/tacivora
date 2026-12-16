const prompts=[
  '@ pour le contexte · Posez votre question',
  '@ pour le contexte · Retrouvez une consigne',
  '@ pour le contexte · Cherchez une pièce',
  '@ pour le contexte · Préparez la reprise',
];
const composer='.home-search-composer textarea';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

// Presentation of the public assistant; conversation behavior stays in the app.
function refreshPublicAssistant(){
  const panel=document.querySelector('.tg-panel');
  if(!panel)return;
  const pending=panel.querySelector('.tg-answer[role="status"]');
  if(pending&&!pending.classList.contains('tg-typing')){
    pending.classList.add('tg-typing');
    const label=document.createElement('span');
    label.className='tg-sr';label.textContent='Réponse en cours';
    const dots=document.createElement('span');
    dots.className='tg-typing-dots';dots.setAttribute('aria-hidden','true');
    for(let i=0;i<3;i++)dots.append(document.createElement('i'));
    pending.replaceChildren(label,dots);
  }
  const greeting=panel.querySelector('.tg-greeting .tg-answer p');
  const welcome='Bonjour et bienvenue chez Tacivora. Je vous aide à découvrir le logiciel, les passations et les offres. Comment puis-je vous aider ?';
  if(greeting&&greeting.textContent!==welcome)greeting.textContent=welcome;
  const byline=panel.querySelector('.tg-greeting > span');
  if(byline&&byline.textContent!=='Assistant Tacivora · À l’instant')byline.textContent='Assistant Tacivora · À l’instant';
  const input=panel.querySelector('#tg-question');
  if(input&&input.placeholder!=='Votre message…')input.placeholder='Votre message…';
}
new MutationObserver(refreshPublicAssistant).observe(document.getElementById('root'),{childList:true,subtree:true});
refreshPublicAssistant();

if(/^\/(demo|espace)(\/|$)/.test(location.pathname)){
  let position=0;
  let field=null;
  const root=document.getElementById('root');
  const refresh=()=>{
    if(!field?.isConnected){
      field=root?.querySelector(composer);
      if(field)field.placeholder=prompts[position];
    }
  };
  const observer=new MutationObserver(refresh);
  if(root)observer.observe(root,{childList:true,subtree:true});
  refresh();
  setInterval(()=>{
    refresh();
    if(!field||field.value||field===document.activeElement||document.hidden||reduced.matches)return;
    position=(position+1)%prompts.length;
    field.placeholder=prompts[position];
    field.classList.remove('tc-placeholder-change');
    requestAnimationFrame(()=>requestAnimationFrame(()=>field?.classList.add('tc-placeholder-change')));
  },6500);
}

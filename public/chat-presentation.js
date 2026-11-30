const prompts=[
  '@ pour le contexte · Posez votre question',
  '@ pour le contexte · Retrouvez une consigne',
  '@ pour le contexte · Cherchez une pièce',
  '@ pour le contexte · Préparez la reprise',
];
const composer='.home-search-composer textarea';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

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

const icons={lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',users:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m3 11v-3a6 6 0 0 0-3-5"/>',history:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7m2-5v6l4 2"/>',shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6"/>'};
const facts=[['lock','Connexions HTTPS','Les échanges avec le service sont chiffrés pendant leur transmission.','/securite'],['users','Droits par dossier','Les membres accèdent aux dossiers et aux actions autorisés pour leur rôle.','/securite'],['history','Modifications tracées','Retrouvez l’auteur et la date des modifications dans le journal d’activité.','/securite'],['shield','RGPD · vos droits','Consultez les finalités, les durées et les modalités d’exercice de vos droits.','/confidentialite']];
function install(){
 for(const parent of document.querySelectorAll('.lv-security>.lv-wrap,.security-page')){
  if(parent.querySelector(':scope > .trust-facts'))continue;
  const group=document.createElement('div');group.className='trust-facts';group.setAttribute('aria-label','Protection des données et accès');
  group.innerHTML=facts.map(([icon,title,text,href])=>`<a class="trust-fact" href="${href}"><svg aria-hidden="true" viewBox="0 0 24 24">${icons[icon]}</svg><strong>${title}</strong><p>${text}</p></a>`).join('');
  const intro=parent.matches('.security-page')?parent.querySelector('.security-intro'):null;
  if(intro)intro.after(group);else parent.append(group);
 }
}
let scheduled=false;
const observer=new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;install()})});
setTimeout(()=>{install();observer.observe(document.getElementById('root')||document.body,{childList:true,subtree:true})},600);

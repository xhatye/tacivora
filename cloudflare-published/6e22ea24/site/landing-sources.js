import './landing-steps.js?v=steps-1';

const providers=[['SharePoint','sharepoint.svg'],['OneDrive','onedrive.svg'],['Pennylane','pennylane.png'],['Gmail','gmail.svg']];
const providerNames='SharePoint, OneDrive, Pennylane, Gmail :';
function addProviderLogos(home){
 for(const p of home.querySelectorAll('.lt-ai-scene .lt-chapter-copy>p')){
  if(p.querySelector('.lc-ai-tools')||!p.textContent.includes(providerNames))continue;
  const summary=p.textContent.replace(providerNames,'').trim();
  const row=document.createElement('span');row.className='lc-ai-tools';
  for(const [name,file] of providers){const tool=document.createElement('span'),img=document.createElement('img');img.src='/connectors/'+file;img.alt='';img.width=22;img.height=22;tool.append(img,document.createTextNode(name));row.append(tool)}
  const body=document.createElement('span');body.className='lc-ai-summary';body.textContent=summary;p.replaceChildren(row,body);
 }
}
const root=document.getElementById('root');let current,scheduled=false;
function mount(){
 scheduled=false;
 const home=root?.querySelector('.pv-home.hi-refined');if(current&&!current.isConnected)current=undefined;
 if(!home)return;
 if(!current){
  const value=home.querySelector('.lv-value'),stage=value?.querySelector('.lv-stage'),tabs=value?.querySelector('.lv-tabs'),wall=value?.querySelector('.lv-source-wall');
  if(!value||!stage||!tabs||!wall||!home.querySelector('.lt-footer-utilities'))return;
  const layout=document.createElement('div');layout.className='lc-layout';
  const sources=document.createElement('div');sources.className='lc-sources';
  const caption=document.createElement('p');caption.className='lc-sources-caption';caption.textContent='Les outils que vous utilisez déjà, reliés au dossier.';
  sources.append(caption,wall);
  const demoLink=value.querySelector('.lv-demo-link');if(demoLink)sources.append(demoLink);
  const demo=document.createElement('div');demo.className='lc-demo';
  value.querySelector('.lv-wrap').append(layout);layout.append(sources,demo);demo.append(tabs,stage);
  value.querySelector('.lv-heading>p').textContent='Posez une question au dossier et retrouvez les passages qui permettent de vérifier la réponse.';
  const names=['La réponse','La date à vérifier','Les sources'];
  tabs.querySelectorAll('[role=tab]').forEach((tab,i)=>{const label=[...tab.childNodes].find(n=>n.nodeType===3);if(label)label.textContent=names[i]});
  wall.querySelector('.lv-wall-label').textContent='VOS SOURCES CONNECTÉES';
  home.classList.add('lc-refined');current=home;
 }
 addProviderLogos(home);
}
if(root){new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(mount)}}).observe(root,{childList:true,subtree:true});mount()}

import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,join,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
if(!process.argv[2])throw Error('Usage: node ops/release/smooth-chat/check-dock.mjs PACKAGED_PAGES_TREE');
const root=resolve(process.argv[2]);
const out=process.env.QA_DOCK_SHOTS;
const mode=process.env.QA_DOCK_MODE||'assert';
const cases=JSON.parse(process.env.QA_DOCK_CASES||'[[390,740,"no-preference"],[1440,900,"no-preference"],[390,740,"reduce"],[1440,900,"reduce"]]');
const types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(q,s)=>{
 if(q.method!=='GET')return s.writeHead(405).end();
 const url=new URL(q.url,'http://127.0.0.1');
 const route=/^\/demo\/?$/.test(url.pathname)?'/_demo-vat-dec16.html':url.pathname;
 const file=resolve(root,'.'+route);
 if(!file.startsWith(root+sep)||!(await stat(file).catch(()=>null))?.isFile())return s.writeHead(404).end();
 s.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});createReadStream(file).pipe(s);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,
 args:['--disable-gpu','--renderer-process-limit=3']});
const report=[];
const labels={menu:'Ouvrir la navigation', opener:'Ouvrir le chat latéral', closer:'Fermer le chat latéral', expand:'Ouvrir le chat en plein écran'};
const Q='À quoi sert Tacivora ?', A='Réponse fictive conservée pendant la fermeture.';
const motionEnd=async p=>p.waitForFunction(()=>{const q=document.querySelector('.workspace-side-chat[data-dock-state=open]');const shell=document.querySelector('.app-shell');return q&&!q.getAnimations().some(a=>a.playState==='running')&&!shell?.getAnimations().some(a=>a.playState==='running')});
const settleClose=p=>p.waitForFunction(()=>!document.querySelector('.workspace-side-chat[data-dock-state]'));
const active=el=>el.evaluate(n=>n===document.activeElement);
async function capture(p,trigger){
 await p.evaluate(({trigger,labels})=>{
  const hook=trigger==='key'?'keydown':'click';
  window.__dockTrace=new Promise(done=>{
   function record(event){
    if(hook==='keydown'&&event.key!=='Escape')return;
    if(hook==='click'&&!(event.target instanceof Element&&event.target.closest('button[aria-label="'+labels.closer+'"]')))return;
    window.removeEventListener(hook,record,true);
    const start=performance.now(),frames=[];
    const read=()=>{
     const main=document.querySelector('.workspace-main');
     const node=document.querySelector('.workspace-side-chat[data-dock-state]');
     const shell=document.querySelector('.app-shell');
     const view=document.querySelector('#main-content');
     const box=node?.getBoundingClientRect(), mainBox=main.getBoundingClientRect();
     const ns=node&&getComputedStyle(node), os=getComputedStyle(shell);
     const nested=node?.querySelector('.dossier-assistant');
     const nestedOpacity=nested?Number(getComputedStyle(nested).opacity):null;
     const a=document.activeElement;
     frames.push({t:Math.round((performance.now()-start)*10)/10,state:node?.dataset.dockState??'gone',
      contentOpacity:view?Number(getComputedStyle(view).opacity):null,contentAnimating:!!view?.getAnimations().some(a=>a.playState==='running'),
      mainRight:Math.round(mainBox.right*10)/10,dockLeft:box?Math.round(box.left*10)/10:null,
      dockWidth:box?Math.round(box.width*10)/10:null, gap:box?Math.round((box.left-mainBox.right)*10)/10:null,
      opacity:ns?Number((Number(ns.opacity)*(nestedOpacity??1)).toFixed(3)):null,outerOpacity:ns?Number(ns.opacity):null,
      visibility:ns?.visibility??null,clip:ns?.clipPath??null,transform:ns?.transform??null,pointerEvents:ns?.pointerEvents??null,
      inert:!!node?.inert,padding:parseFloat(os.paddingInlineEnd),animation:ns?.animationName??null,
      focus:a?.getAttribute('aria-label')||a?.tagName});
    };
    read();
    function step(){read();if(performance.now()-start<550)requestAnimationFrame(step);else done(frames)}
    requestAnimationFrame(step);
   }
   window.addEventListener(hook,record,true);
  });
 },{trigger,labels});
}
function summarize(frames){
 const open=frames[0],close=frames.filter(f=>f.state==='closing');
 const moving=frames.filter(f=>f.state!=='gone'&&f.opacity!==null&&f.opacity>.03&&f.opacity<.995);
 const left=frames.find(f=>f.state==='gone');
 const stable=frames.at(-1),start=frames.find(f=>f.state==='closing');
 const maxOverlap=Math.max(0,...close.filter(f=>f.opacity>.1).map(f=>-(f.gap??0)));
 const maxFadedGap=Math.max(0,...close.filter(f=>f.opacity>.1).map(f=>f.gap??0));
 const move=frames.some(f=>f.t>0&&Math.abs(f.mainRight-open.mainRight)>2);
 const firstVisibleMovement=frames.find(f=>f.t>0&&(Math.abs(f.mainRight-open.mainRight)>2||
    (f.opacity!==null&&f.opacity<.96)||(f.dockLeft!==null&&Math.abs(f.dockLeft-open.dockLeft)>1)))?.t??null;
 return {open,visibleFrames:moving.length,closingFrames:close.length,firstVisibleMovement,closeStateAt:start?.t??null,
   visuallyGoneAt:frames.find(f=>f.t>0&&(f.state==='gone'||f.opacity<=.02))?.t??null,removedAt:left?.t??null,
   maxOverlapVisible:maxOverlap,maxFadedGap,move,stable,closingAnimation:[...new Set(close.map(f=>f.animation))],contentFaded:frames.some(f=>f.t>0&&f.contentOpacity!==null&&f.contentOpacity<.995),
   immediateSafe:close.every(f=>f.inert&&f.pointerEvents==='none')};
}
try{
 for(const [width,height,pref] of cases){
  const c=await browser.newContext({viewport:{width,height},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block',reducedMotion:pref});
  try{
   const p=await c.newPage();p.setDefaultTimeout(6500);const errors=[],unexpected=[],requests=[];
   let release;
   p.on('pageerror',e=>errors.push(e.message));
   await c.route('**/*',async r=>{
    const url=new URL(r.request().url()),q=r.request();
    if(url.pathname.endsWith('/api/public/ai-usage')&&q.method()==='GET')return r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':origin},json:{quotas:[],windows:[]}});
    if(url.pathname.endsWith('/api/public/demo-ontology-chat')){
     const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST,OPTIONS'};
     if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
     if(q.method()!=='POST'){unexpected.push(url.pathname);return r.abort();}
     const body=q.postDataJSON();requests.push({question:body.question,scope:body.scope});
     await new Promise(resolve=>{release=resolve});
     return r.fulfill({status:200,headers,json:{engine:'ai',answer:A,questions:[],actions:[],references:[]}})
    }
    if(url.origin!==origin||q.method()!=='GET'||url.pathname.startsWith('/api/')){unexpected.push(q.method()+' '+url.pathname);return r.abort();}
    return r.continue();
   });
   await c.addInitScript(origin=>{
    if(location.origin!==origin||self!==top)return;
    sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');
    localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
    localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
   },origin);
   await p.goto(origin+'/demo/',{waitUntil:'domcontentloaded'});
   await p.locator('.app-shell').waitFor();
   const menu=p.getByRole('button',{name:labels.menu,exact:true});
   const opener=p.getByRole('button',{name:labels.opener,exact:true});
   const dock=p.getByRole('complementary',{name:'Chat latéral'});
   async function openDock(){
    if(width<=900)await menu.click();
    await opener.click();await dock.waitFor();await motionEnd(p);
   }
   async function focusRestored(){
    const visibleLauncher=width<=900?menu:opener;
    await visibleLauncher.waitFor();
    assert(await active(visibleLauncher),'focus was not returned to the visible launch control');
   }
   await openDock();
   const draft='Brouillon fictif à conserver au même endroit.';
   let text=dock.locator('textarea').first();
   await text.fill(draft);
   await text.evaluate(e=>{e.dataset.qaDraftIdentity='same'});
   await capture(p,'click');
   await dock.getByRole('button',{name:labels.closer,exact:true}).click();
   await focusRestored();
   let frames=await p.evaluate(()=>window.__dockTrace);const click=summarize(frames);
   if(out){await mkdir(out,{recursive:true});await writeFile(join(out,`trace-${width}-${pref}.json`),JSON.stringify(frames,null,2));}
   assert(click.immediateSafe,'closing dock must not send focus or pointer events to hidden content');
   if(pref==='reduce')assert.equal(click.closingFrames,0,'reduced motion should not run close animation');
   if(pref==='no-preference'&&mode==='assert'){
    assert(click.visibleFrames>=4,'exit animation did not render several intermediate frames');
    assert(click.closingAnimation.includes('workspace-dock-out'),'close motion was overridden: '+JSON.stringify(click.closingAnimation));
    assert(click.firstVisibleMovement!==null&&click.firstVisibleMovement<=115,'close looked delayed');
    assert(click.visuallyGoneAt&&click.visuallyGoneAt<=350,'close did not visibly settle');
    assert(!click.contentFaded,'underlying page re-entered or faded just because the dock closed');
    if(width>=1200)assert(click.maxOverlapVisible<=18,'workspace grew over the still-visible dock: '+JSON.stringify(click));
   }
   await settleClose(p);
   await openDock();
   text=dock.locator('textarea').first();
   assert.equal(await text.inputValue(),draft);
   assert.equal(await text.getAttribute('data-qa-draft-identity'),'same','composer remounted');
   const esc=dock.getByRole('button',{name:labels.closer,exact:true});
   await esc.focus();await capture(p,'key');
   await p.keyboard.press('Escape');
   const escTrace=await p.evaluate(()=>window.__dockTrace);
   const escape=summarize(escTrace);
   assert(escape.immediateSafe);await focusRestored();await settleClose(p);
   if(pref==='no-preference'&&mode==='assert'){
    assert(escape.visibleFrames>=4&&escape.closingAnimation.includes('workspace-dock-out'),'Escape did not use the same accessible visual exit');
    assert(!escape.contentFaded,'Escape unnecessarily reanimated the underlying page');
    if(width>=1200)assert(escape.maxOverlapVisible<=18,'Escape grew workspace underneath visible dock');
   }
   if(width>=1200&&pref==='no-preference'){
    await openDock();
    await dock.getByRole('button',{name:labels.closer,exact:true}).click();
    await opener.evaluate(e=>e.click());
    await dock.waitFor();await motionEnd(p);
    assert.equal(await dock.locator('textarea').first().getAttribute('data-qa-draft-identity'),'same');
   }else await openDock();
   if(pref==='no-preference'){
    await dock.locator('textarea').first().fill(Q);
    await dock.getByRole('button',{name:'Envoyer la question',exact:true}).click();
    await dock.locator('.exchange[data-pending]').waitFor();
    for(let i=0;!release&&i<150;i++){await p.waitForTimeout(20)}
    assert.deepEqual(requests,[{question:Q,scope:'@cabinet'}]);
    await dock.getByRole('button',{name:labels.closer,exact:true}).click();await settleClose(p);
    release();
    await openDock();await dock.getByText(A,{exact:true}).waitFor();
    assert.equal(await dock.getByText(A,{exact:true}).count(),1);
    await dock.getByRole('button',{name:labels.expand,exact:true}).click();
    const pageChat=p.locator('.workspace-chat-page');
    await pageChat.getByText(A,{exact:true}).waitFor();
    const history=pageChat.getByRole('navigation',{name:'Historique des chats',exact:true});
    const historyEvidence=await p.evaluate(()=>Object.entries(localStorage).some(([k,v])=>k.includes('chat')&&v.includes('Réponse fictive conservée pendant la fermeture.')));
    assert(historyEvidence||await history.locator('button').count()>0,'history lost after closing');
    assert.equal(requests.length,1,'must not send a duplicate model request');
   }
   assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
   report.push({width,height,pref,pass:true,click,escape,pendingPreserved:pref==='no-preference',historyPreserved:pref==='no-preference',requests:requests.length});
  }catch(e){report.push({width,height,pref,pass:false,error:String(e.message).slice(0,2000),line:e.stack?.split('\n').find(l=>l.includes('dock-close.browser.mjs:'))});}
  finally{await c.close();}
 }
 console.log(JSON.stringify({root,mode,report},null,2));process.exitCode=Number(report.some(row=>!row.pass));
}finally{await browser.close();await new Promise(r=>server.close(r));}

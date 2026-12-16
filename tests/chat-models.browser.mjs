import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir} from 'node:fs/promises';
const out=resolve('artifacts/chat-models-qa');
await mkdir(out,{recursive:true});
const result=await build({stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {useState} from 'react';
import Selector from './src/RollbackModelSelector';
import Settings from './src/ModelSettings';
import {askOntology} from './src/OntologyPlan';
const list=[['gpt-5.6-luna','GPT-5.6 Luna','OpenAI'],['gpt-5.6-terra','GPT-5.6 Terra','OpenAI'],['claude-sonnet-5-5','Claude Sonnet 5.5','Anthropic'],['claude-opus-5-5','Claude Opus 5.5','Anthropic'],['Qwen/model','Qwen 3.5','Private'],['deepseek-ai/model','DeepSeek V3.2','Private']];
function Fixture(){
 const [tab,setTab]=useState('chat');
 const [models,setModels]=useState(list.map(([id,label,provider])=>({id,label,provider,limit:40,enabled:true,eu:provider==='Private',euOnly:false,binding:id,revision:0,version:'v1',policyUrl:'https://example.org',host:'example.org'})));
 const data={user:{role:'admin',id:'u'},tenant:{id:'t',name:'Cabinet'},demo:location.search==='?demo',ai:{models:[],dailyLimit:60,realDataEnabled:true,chatModels:models}};
 window.ask=()=>askOntology(data,{text:'Que reste-t-il à faire ?',documents:[]},[{text:'private',answer:'message',ontology:{modelId:'claude-opus-5-5'}}]);
 return tab==='models'?<Settings data={data} go={setTab} mutate={async(path,method,body)=>{window.saved=body;setModels(models.map(m=>({...m,euOnly:body.euOnly,enabled:body.euOnly&&!m.eu?false:body.changes.find(c=>c.modelId===m.id)?.enabled??m.enabled})))}}/>:<div className="fixture"><Selector data={data} navigate={(view,client,tab)=>setTab(tab)}/></div>
}
createRoot(document.getElementById('root')).render(<Fixture/>);`},bundle:true,jsx:'automatic',write:false,outfile:'qa.js',define:{'import.meta.env.VITE_TACIVORA_EDGE_URL':'undefined','process.env.NODE_ENV':'"production"'}});
const css=result.outputFiles.find(f=>f.path.endsWith('.css')).text;
const js=result.outputFiles.find(f=>f.path.endsWith('.js')).text;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||resolve('capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe')});
try{
 for(const [width,height,theme] of [[1200,820,'dark'],[390,844,'light'],[320,580,'dark'],[970,760,'light']]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<600,reducedMotion:'reduce'});p.setDefaultTimeout(4000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 let chat;
 await p.route('**/*',r=>{
  const url=new URL(r.request().url());
  if(url.pathname.startsWith('/model-icons/'))return r.fulfill({path:resolve('public'+url.pathname),contentType:'image/svg+xml'});
  if(url.pathname==='/api/ontology/chat'){chat=r.request().postDataJSON();return r.fulfill({json:{answer:'ok'}})}
  if(url.pathname.startsWith('/api/'))return r.fulfill({json:{windows:['daily','weekly'].map(kind=>({kind,limit:50,used:1,remaining:49,resetAt:'2026-12-30T00:00:00Z'}))}});
  return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{margin:0;font:14px Arial,sans-serif}*{box-sizing:border-box}#root{background:var(--ui-background);color:var(--ui-text);min-height:100vh;padding:18px}.fixture{display:flex;justify-content:center;padding-top:12vh}.tc-settings{margin:2vh auto}.text-button{background:none;color:inherit;border:0}</style><div class="app-shell sw-workspace tc-workbench rollback-neutral" data-theme="'+theme+'" id="root"></div>'})
 });
 async function load(path){await p.goto('http://localhost:5173/'+path);await p.addStyleTag({content:css});await p.addScriptTag({content:js})}
 await load('');
 const trigger=p.locator('.rollback-model-trigger');
 await trigger.click();
 await p.getByText('Plus de modèles').click();
 const vendor=p.locator('[data-vendor=OpenAI]');
 if(width>600)await vendor.hover();else await vendor.tap();
 const item=p.locator('.model-flyout button').first();await item.waitFor();await item.scrollIntoViewIfNeeded();
 const box=await item.boundingBox();assert(box&&box.x>=0&&box.x+box.width<=width&&box.y+box.height<=height,JSON.stringify(box));
 await p.screenshot({path:resolve(out,'menu-'+width+'.png')});
 await item.click();await p.waitForFunction(()=>document.querySelector('.rollback-model-trigger').textContent.includes('Luna'));
 await p.evaluate(()=>window.ask());assert.equal(chat.modelId,'gpt-5.6-luna');assert.deepEqual(chat.history,[]);
 await trigger.click();await p.getByRole('menuitemradio',{name:/Standard/}).click();
 await p.evaluate(()=>window.ask());assert.equal(chat.modelId,'gpt-5.6-terra');
 await trigger.click();await p.getByText('Paramètres des modèles').click();
 await p.getByText('Modèles supplémentaires',{exact:true}).waitFor();
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.screenshot({path:resolve(out,'settings-'+width+'.png'),fullPage:true});
 const sw=p.getByRole('switch',{name:'OpenAI'});await sw.click();await p.waitForFunction(()=>window.saved?.changes?.length===2);
 await sw.click();await p.getByText('Accepter les conditions et autoriser').click();
 await p.getByRole('switch',{name:/Hébergement/}).click();assert(await sw.isDisabled());
 await load('?demo');await trigger.click();await p.getByRole('menuitemradio',{name:/Standard/}).waitFor();assert.equal(await p.getByText('Plus de modèles').count(),0);
 assert.deepEqual(errors,[]);await p.close();console.log(width,theme,'OK')
 }
}finally{await browser.close()}

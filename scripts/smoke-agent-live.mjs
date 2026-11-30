import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
const page=await browser.newPage({viewport:{width:1440,height:1100},reducedMotion:'reduce'});
const root=process.env.TACIVORA_TEST_ROOT||'https://www.tacivora.com';
const folder='artifacts/agent-workflow-qa';
try{
 await page.addInitScript(()=>{
  sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');
  localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
  localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
 });
 await page.goto(root+'/demo/',{waitUntil:'domcontentloaded'});
 const field=page.locator('.home-search .search-composer textarea');await field.waitFor();
 await field.fill('Prépare la reprise de Atelier Lumière avec trois tâches concrètes et attribue-les à Thomas.');await field.press('Enter');
 const apply=page.getByRole('button',{name:'Créer la reprise et ses tâches',exact:true});await apply.waitFor({timeout:60000});
 const plan=page.locator('.agent-plan').last(),count=await plan.locator('.agent-task-list>li').count();assert(count>0&&count<=8);
 assert.equal(await plan.getByLabel('Responsable',{exact:true}).inputValue(),'user-thomas');
 await plan.screenshot({path:folder+'/live-proposition.png'});await apply.click();
 await plan.getByRole('heading',{name:count+(count===1?' tâche enregistrée':' tâches enregistrées'),exact:true}).waitFor();
 const db=await page.evaluate(()=>JSON.parse(localStorage.getItem('tacivora:fictional-demo:v1')));
 const tasks=db.tasks.filter(task=>task.agentRequestId);assert.equal(tasks.length,count);
 for(const task of tasks){
  assert.equal(task.ownerId,'user-thomas');const ref=task.evidence;
  const row=(ref.kind==='card'?db.cards:db.sources).find(row=>row.id===ref.id&&row.version===ref.version);
  assert(row);assert((row.content??row.text).includes(ref.quote));assert(db.campaigns.some(campaign=>campaign.id===task.campaignId));
 }
 await page.reload({waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Chat',exact:true}).click();
 await page.getByRole('heading',{name:count+(count===1?' tâche enregistrée':' tâches enregistrées'),exact:true}).waitFor();
 const report={root,checkedAt:new Date().toISOString(),liveModel:true,createdTasks:count,owner:'user-thomas',exactEvidence:true,persistedAfterReload:true};
 await writeFile(folder+'/live-workflow.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}catch(error){await page.screenshot({path:folder+'/live-failure.png',fullPage:true});throw error}
finally{await browser.close()}

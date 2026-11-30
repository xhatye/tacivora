import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {PUBLIC_CONTACT} from '../src/public-information.ts';
const origin='https://www.tacivora.com';
const pages=JSON.parse(await readFile('artifacts/seo-pages.json','utf8'));
const results=[];
for(let i=0;i<pages.length;i+=4){
 const batch=await Promise.all(pages.slice(i,i+4).map(async p=>{
  const r=await fetch(origin+p.path,{signal:AbortSignal.timeout(30000)}),html=await r.text();
  assert.equal(r.status,200,p.path);assert.equal(r.url,origin+p.path);
  assert(html.includes('rel="canonical" href="'+origin+p.path+'"'),p.path);
  assert(html.includes('property="og:url" content="'+origin+p.path+'"'),p.path);
  assert(html.includes('"email":"'+PUBLIC_CONTACT+'"'),p.path);
  assert(!html.includes('mailto:tacivora@protonmail.com'),p.path);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,p.path);
  assert(html.includes('content="'+(p.noindex?'noindex,follow':'index,follow,max-image-preview:large')+'"'),p.path);
  assert(!r.headers.get('x-robots-tag')?.includes('noindex')||p.noindex,p.path);
  if(p.path!=='/'){
   const slash=await fetch(origin+p.path+'/',{redirect:'manual',signal:AbortSignal.timeout(10000)});
   assert([301,308].includes(slash.status),p.path+' trailing slash');
   assert.equal(new URL(slash.headers.get('location'),origin).href,origin+p.path);
  }
  return {path:p.path,status:r.status,indexable:!p.noindex,h1:1,canonical:true};
 }));results.push(...batch);
}
for(const slug of ['connexion','inscription','demo','espace']){
 const r=await fetch(origin+'/'+slug),h=await r.text();assert.equal(r.status,200);assert(h.includes('noindex,follow'));assert(r.headers.get('x-robots-tag')?.includes('noindex'));results.push({path:'/'+slug,status:r.status,indexable:false});
}
for(const [p,type]of [['/sitemap.xml','application/xml'],['/robots.txt','text/plain'],['/brand/social-card.png','image/png'],['/favicon.png','image/png']]){
 const r=await fetch(origin+p);assert.equal(r.status,200);assert(r.headers.get('content-type')?.includes(type));
 if(p==='/sitemap.xml')assert.deepEqual([...((await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g))].map(match=>match[1]),pages.filter(page=>!page.noindex).map(page=>origin+page.path));
 results.push({path:p,status:r.status,type:r.headers.get('content-type')});
}
const r404=await fetch(origin+'/seo-verification-missing-page');assert.equal(r404.status,404);results.push({path:'/seo-verification-missing-page',status:r404.status});
const apiBase=process.env.TACIVORA_EDGE_QA_URL||origin;
function api(path){
 const url=new URL(apiBase+'/api'+path);
 if(apiBase!==origin)url.searchParams.set('forceFunctionRegion','eu-west-3');
 return fetch(url,{signal:AbortSignal.timeout(15000)});
}
const healthResponse=await api('/health');assert.equal(healthResponse.status,200);
const health=await healthResponse.json();assert.equal(health.ok,true);
const privateResponse=await api('/state');assert.equal(privateResponse.status,401);
const apex=await fetch('https://tacivora.com/',{redirect:'manual'});assert([301,308].includes(apex.status));assert.equal(apex.headers.get('location'),origin+'/');
const report={checkedAt:new Date().toISOString(),ok:true,health,protectedStateStatus:privateResponse.status,apexRedirect:apex.status,results};
await writeFile('artifacts/seo-live-check.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));

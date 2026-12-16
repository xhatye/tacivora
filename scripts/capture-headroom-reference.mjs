import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out='capture/headroom-reference';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
 const robots=await context.request.get('https://headroom.com/robots.txt');await writeFile(out+'/robots.txt',await robots.text());
 await page.goto('https://headroom.com/',{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
 const title=page.getByText('Standardization is a commodity.',{exact:true}).first();await title.waitFor();
 const survey=await title.evaluate(el=>{const ancestors=[];for(let e=el,i=0;e&&i<7;e=e.parentElement,i++){const r=e.getBoundingClientRect(),s=getComputedStyle(e);ancestors.push({tag:e.tagName,class:e.className,id:e.id,text:e.textContent.slice(0,200),box:{x:r.x,y:r.y,width:r.width,height:r.height,top:r.top+scrollY},style:{position:s.position,top:s.top,fontSize:s.fontSize,lineHeight:s.lineHeight,gap:s.gap,padding:s.padding,display:s.display}})}return ancestors});
 await writeFile(out+'/survey.json',JSON.stringify(survey,null,2));console.log(JSON.stringify(survey));
 const section=page.locator('#edge');await writeFile(out+'/rendered-section.html',await section.evaluate(e=>e.outerHTML));
 const g=await section.evaluate(e=>({top:e.getBoundingClientRect().top+scrollY,travel:e.offsetHeight-innerHeight})),states=[];
 for(const p of [0,.12,.25,.4,.55,.72,1]){
  await page.evaluate(({g,p})=>scrollTo({top:g.top+g.travel*p,behavior:'instant'}),{g,p});await page.waitForTimeout(300);
  states.push(await section.evaluate((e,p)=>({p,nodes:[...e.querySelectorAll('div,span,h2,p')].map(x=>{const b=x.getBoundingClientRect(),s=getComputedStyle(x);return {tag:x.tagName,class:x.className,text:x.children.length?undefined:x.textContent,box:{x:b.x,y:b.y,width:b.width,height:b.height},opacity:s.opacity,transform:s.transform,background:s.backgroundColor,radius:s.borderRadius,gap:s.gap,padding:s.padding}})}),p));
  await page.screenshot({path:out+'/stage-'+Math.round(p*100)+'-1440.png'});
 }
 await writeFile(out+'/states.json',JSON.stringify(states,null,2));
 await context.close();
}finally{await browser.close()}

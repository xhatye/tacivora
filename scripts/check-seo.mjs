import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import path from 'node:path';
import {PUBLIC_CONTACT,PUBLIC_SOCIALS} from '../src/public-information.ts';
const origin='https://www.tacivora.com';
const dist=process.env.TACIVORA_BUILD_DIR||'dist';
const pages=JSON.parse(await readFile('artifacts/seo-pages.json','utf8'));
const sitemap=await readFile(dist+'/sitemap.xml','utf8');
const robots=await readFile(dist+'/robots.txt','utf8');
const titles=new Set(),descriptions=new Set();
const report=[];
async function readPage(route){
 if(route==='/')return readFile(dist+'/index.html','utf8');
 try{return await readFile(dist+route+'.html','utf8')}
 catch(error){if(error.code!=='ENOENT')throw error;return readFile(dist+route+'/index.html','utf8')}
}
for(const p of pages){
 const html=await readPage(p.path);
 const title=html.match(/<title>(.*?)<\/title>/s)?.[1];
 const description=html.match(/<meta name="description" content="([^"]+)"/s)?.[1];
 assert(title&&!titles.has(title),'Missing/duplicate title: '+p.path);titles.add(title);
 assert(description&&!descriptions.has(description),'Missing/duplicate description: '+p.path);descriptions.add(description);
 assert.equal((html.match(/<h1\b/g)||[]).length,1,'One H1: '+p.path);
 assert.equal((html.match(/rel="canonical"/g)||[]).length,1);
 assert(html.includes('rel="canonical" href="'+origin+p.path+'"'));
 assert(html.includes('property="og:url" content="'+origin+p.path+'"'),p.path);
 assert(html.includes('property="og:image:alt"')&&html.includes('name="twitter:image:alt"'),p.path);
 assert(html.includes('rel="icon"')&&html.includes('name="google-site-verification"'),p.path);
 assert(!html.includes('mailto:tacivora@protonmail.com'),'Old public contact link: '+p.path);
 assert(html.includes('<html lang="fr"'));
 assert(html.includes('content="'+(p.noindex?'noindex,follow':'index,follow,max-image-preview:large')+'"'));
 assert.equal(sitemap.includes('<loc>'+origin+p.path+'</loc>'),!p.noindex);
 for(const [,data]of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)){
  const schema=JSON.parse(data);assert(schema['@graph'].length>=3);
  const organization=schema['@graph'].find(node=>node['@type']==='Organization');
  assert.equal(organization?.email,PUBLIC_CONTACT);
  assert.deepEqual(organization?.sameAs,PUBLIC_SOCIALS.map(({url})=>url),p.path);
  assert(!schema['@graph'].some(node=>node['@type']==='Person'),'Use the brand in structured data: '+p.path);
  assert(!data.includes('aggregateRating'),'No fabricated review scores');
 }
 for(const [,asset]of html.matchAll(/(?:src|href)="(\/(?:assets|brand|fonts|product)\/[^"?#]+)"/g))await access(path.join(dist,decodeURI(asset)));
 assert(html.includes('<main'),'Rendered content missing: '+p.path);
 const footer=html.match(/<footer\b[^>]*data-section="footer"[^>]*>.*?<\/footer>/s)?.[0];
 for(const {id,label,url} of PUBLIC_SOCIALS){
  assert(footer?.includes('href="'+url+'"')&&footer.includes('aria-label="Tacivora sur '+label+'"'),p.path+' '+id);
 }
 report.push({path:p.path,indexable:!p.noindex,h1:1,canonical:true,renderedHtmlBytes:Buffer.byteLength(html)});
}
assert(robots.includes('Sitemap: '+origin+'/sitemap.xml'));
assert(!robots.includes('Disallow: /\n'));
const config=JSON.parse(await readFile('vercel.json','utf8'));
assert(!config.rewrites.some(r=>r.source.includes('?!assets')),'No soft-404 catch-all');
for(const slug of ['demo','connexion','inscription','demarrer','espace','compte','invitation']){
 const html=await readFile(dist+'/'+slug+'/index.html','utf8');assert(html.includes('noindex,follow'));
 assert(!sitemap.includes('<loc>'+origin+'/'+slug+'</loc>'));
}
const missing=await readFile(dist+'/404.html','utf8');assert(missing.includes('noindex,follow'));assert(missing.includes('introuvable'));
await access(dist+'/brand/social-card.png');
// Every public internal link must target a built page or a real asset.
const paths=new Set([...pages.map(p=>p.path),'/demo','/connexion','/inscription','/demarrer','/espace','/compte','/invitation']);
for(const p of pages){
 const html=await readPage(p.path);
 for(const [,href]of html.matchAll(/<a\b[^>]*href="(\/[^"?]*)(?:\?[^"#]*)?"/g)){
  const dest=href.split('#')[0].replace(/\/$/,'')||'/';
  if(/^\/examples\/[a-z0-9-]+\.xlsx$/.test(dest)||/^\/modeles\/[a-z0-9-]+\.csv$/.test(dest))await access(path.join(dist,dest));
  else assert(paths.has(dest),'Broken internal page link: '+p.path+' -> '+href);
 }
}
await (await import('node:fs/promises')).writeFile('artifacts/seo-build-check.json',JSON.stringify({ok:true,pages:report},null,2));
console.log(JSON.stringify({ok:true,indexablePages:pages.filter(p=>!p.noindex).length,publicPagesChecked:pages.length,privateRoutesExcluded:7,checks:['rendered HTML','unique titles and descriptions','canonicals','one H1','structured data','sitemap','robots','assets','internal links','404']},null,2));

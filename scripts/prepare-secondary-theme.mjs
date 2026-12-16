import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
const base=resolve('artifacts/grain-landing-release/site'),out=resolve('artifacts/secondary-theme-release/site');
assert.notEqual(base,out);await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
for(const name of ['public-theme.css','favicon.svg','favicon.png','favicon.ico','apple-touch-icon.png'])await cp(join('public',name),join(out,name));
const icons='<link rel="icon" type="image/vnd.microsoft.icon" sizes="32x32 48x48 180x180" href="/favicon.ico?v=blue-20261203"><link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg?v=blue-20261203"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=blue-20261203">';
function patch(html,css){
 html=html.replace(/<link\b[^>]*rel=["'](?:icon|shortcut icon|apple-touch-icon)["'][^>]*>/gi,'');
 html=html.replace('</head>',icons+(css&&!html.includes('/public-theme.css')?'<link rel="stylesheet" href="/public-theme.css?v=secondary-1">':'')+'</head>');
 return html;
}
const changed=[];let preserved=0;
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const f=join(dir,e.name);if(e.isDirectory()){await walk(f);continue}
 const name=relative(base,f).replaceAll('\\','/'),old=await readFile(f);let bytes=old;
 if(name.endsWith('.html')){const html=old.toString();bytes=Buffer.from(patch(html,/class="pv-(?:site|home)/.test(html)||name==='index.html'));await writeFile(join(out,name),bytes)}
 if(name==='favicon.png'){changed.push(name);continue}
 if(!old.equals(bytes))changed.push(name);else{assert.equal(createHash('sha256').update(old).digest('hex'),createHash('sha256').update(await readFile(join(out,name))).digest('hex'),name);preserved++}
}}
await walk(base);
await writeFile('index.html',patch(await readFile('index.html','utf8'),true));
await writeFile('artifacts/secondary-theme-release/checks.json',JSON.stringify({baseline:base,preservedBaselineFiles:preserved,changed,added:['public-theme.css','favicon.svg','favicon.ico','apple-touch-icon.png'],scope:'Four public pages; shared launcher and tab icon. All application bundles unchanged.'},null,2));
console.log(JSON.stringify({out,preservedBaselineFiles:preserved,changedFiles:changed.length}));

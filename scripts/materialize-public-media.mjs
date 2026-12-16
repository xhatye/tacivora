import {createHash} from 'node:crypto';
import {lstat,mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,extname,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const manifestPath = join(repo,'landing/public-media-recovery.json');
const immutable = 'https://6e22ea24.tacivora.pages.dev';
const maxBytes = 8 * 1024 * 1024;
const approvedRootNames=new Set(['apple-touch-icon.png','favicon.ico','favicon.svg']);
const approvedFolders=new Set(['brand','connectors','fonts','product']);
const parseExtensions = new Set(['.png','.webp','.svg','.mp4','.woff2','.jpg','.ico']);
const dirParts = path => path.split('/');
const valid = name => typeof name === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(name) &&
 dirParts(name).every(part => !!part && !part.startsWith('.')) &&
 (approvedRootNames.has(name)||approvedFolders.has(dirParts(name)[0])&&dirParts(name).length>1) &&
 parseExtensions.has(extname(name).toLowerCase());
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const ensureExact = (entry,bytes) => bytes.length===entry.size && sha(bytes)===entry.sha256;
const absent = async path => {
 try { return await lstat(path); } catch(error) { if(error.code==='ENOENT') return null; throw error; }
};

async function contained(repoPath,relative,create=false) {
 const parts=dirParts(relative), last=parts.pop();
 let path=repoPath;
 for(const part of parts) {
  path=join(path,part);
  let stat=await absent(path);
  if(!stat&&create) { await mkdir(path); stat=await lstat(path); }
  if(!stat) return null;
  if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Non-directory or symlink refused: '+relative);
 }
 return path+sep+last;
}
async function fromRoot(entry) {
 const path=await contained(repo,'public/'+entry.path);
 if(!path) return null;
 const stat=await absent(path);
 if(!stat) return null;
 if(!stat.isFile()||stat.isSymbolicLink()) throw Error('Invalid source asset: '+entry.path);
 if(stat.size!==entry.size) return null;
 const bytes=await readFile(path);
 return ensureExact(entry,bytes)?bytes:null;
}
async function fromRelease(entry) {
 const url=new URL('/'+entry.path,immutable);
 if(url.origin!==immutable||url.search||url.hash)throw Error('Release URL not allowed');
 const response=await fetch(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(25000)});
 if(response.status!==200||response.url!==url.href||!response.body)throw Error('Published asset unavailable: '+entry.path);
 if((response.headers.get('content-type')??'').includes('text/html'))throw Error('HTML fallback refused: '+entry.path);
 const chunks=[];let total=0;
 const reader=response.body.getReader();
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   total+=value.byteLength;
   if(total>entry.size){await reader.cancel();throw Error('Media exceeds approved size: '+entry.path);}
   chunks.push(Buffer.from(value));
  }
 }finally{reader.releaseLock();}
 const bytes=Buffer.concat(chunks,total);
 if(!ensureExact(entry,bytes))throw Error('Published bytes do not match approved SHA-256: '+entry.path);
 return bytes;
}
const entries=JSON.parse(await readFile(manifestPath,'utf8'));
if(!Array.isArray(entries)||entries.length>120||new Set(entries.map(o=>String(o?.path).toLowerCase())).size!==entries.length||
 entries.some(o=>!o||!valid(o.path)||!Number.isSafeInteger(o.size)||o.size<1||o.size>maxBytes||
 !/^[a-f0-9]{64}$/.test(o.sha256)||!['repository','immutable-release'].includes(o.source))||
 entries.reduce((sum,o)=>sum+o.size,0)>48*1024*1024)throw Error('Invalid reviewed media manifest');

const localOnly=process.argv.includes('--offline');
let installed=0,kept=0; const missing=[];
for(const entry of entries){
 const into=await contained(repo,'landing/public/'+entry.path,true);
 const previous=await absent(into);
 if(previous){
  if(!previous.isFile()||previous.isSymbolicLink()||previous.size!==entry.size||!ensureExact(entry,await readFile(into)))
   throw Error('Existing file differs; refused to overwrite '+entry.path);
  kept++;continue;
 }
 let bytes=await fromRoot(entry);
 if(!bytes&&entry.source==='immutable-release'&&!localOnly)bytes=await fromRelease(entry);
 if(!bytes){missing.push(entry.path);continue;}
 await writeFile(into,bytes,{flag:'wx',mode:0o644});installed++;
}
console.log(JSON.stringify({installed,kept,missing},null,2));
if(missing.length)process.exitCode=2;

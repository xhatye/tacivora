import http from 'node:http';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {spawn} from 'node:child_process';
const base=fileURLToPath(new URL('./dist/',import.meta.url));
const aliases=JSON.parse(await fs.readFile(new URL('./asset-aliases.json',import.meta.url),'utf8'));
const csp="default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-src 'self'; form-action 'none'";
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpeg':'image/jpeg','.jpg':'image/jpeg','.avif':'image/avif','.woff2':'font/woff2','.woff':'font/woff','.ico':'image/x-icon','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','.pdf':'application/pdf','.mp4':'video/mp4','.webm':'video/webm','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',csp);res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return}
  try{
    const decoded=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    if(decoded.includes('\\')||decoded.split('/').some(s=>s==='..'||s==='.'||s.startsWith('.'))){res.writeHead(400).end();return}
    if(decoded==='/api/public/billing-offers'){res.writeHead(200,{'Content-Type':'application/json'}).end('{"annual":false,"pack":false}');return}
    if(decoded.startsWith('/api/')){res.writeHead(404,{'Content-Type':'application/json'}).end('{"error":"Service non connecté dans cet aperçu local."}');return}
    const relative=decoded.slice(1);
    let file=path.join(base,Object.hasOwn(aliases,relative)?aliases[relative]:relative), stat;
    if(/^\/(?:demo|tarifs|conditions-vente|decouvrir|connexion|inscription)(?:\/|$)/.test(decoded)){
      const shell=path.join(base,'_workspace.html');
      file=await fs.stat(shell).then(()=>shell,()=>path.join(base,'demo','index.html'));
    }
    try{stat=await fs.stat(file);if(stat.isDirectory()){file=path.join(file,'index.html');stat=await fs.stat(file)}}catch{
      try{file=path.join(base,decoded.replace(/\/$/,'').slice(1)+'.html');stat=await fs.stat(file)}catch{stat=null}
    }
    if(!stat?.isFile()){res.writeHead(404).end('Non disponible dans cet aperçu.');return}
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
    res.setHeader('Accept-Ranges','bytes');
    const range=req.headers.range;
    let start=0,end=stat.size-1;
    if(range){
      const m=/^bytes=(\d*)-(\d*)$/.exec(range);
      if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':'bytes */'+stat.size}).end();return}
      if(!m[1]){start=Math.max(0,stat.size-Number(m[2]));}else{start=Number(m[1]);end=m[2]?Math.min(end,Number(m[2])):end;}
      if(start> end||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)){res.writeHead(416,{'Content-Range':'bytes */'+stat.size}).end();return}
      res.statusCode=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+stat.size);
    }
    res.setHeader('Content-Length',Math.max(0,end-start+1));
    if(req.method==='HEAD'||!stat.size)res.end();else createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404).end('Non disponible dans cet aperçu.')}
});
server.listen(0,'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/';
  console.log('Tacivora source reconstruction preview: '+url+'\nKeep this window open. Press Ctrl+C to stop.');
  if(process.platform==='win32'&&!process.argv.includes('--no-open'))spawn('cmd.exe',['/c','start','',url],{stdio:'ignore'}).on('error',()=>{});
});

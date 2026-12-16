import {chromium} from 'playwright';
import {readFile,mkdir,stat,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const out=resolve('artifacts/brand-exports');await mkdir(out,{recursive:true});
const font=(await readFile('public/fonts/MonaSansVF.woff2')).toString('base64');
const symbol=await readFile('public/brand/tacivora-symbol.svg','utf8');
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
try{
 const page=await browser.newPage({viewport:{width:400,height:300},deviceScaleFactor:1});
 await page.setContent(`<html><head><style>@font-face{font-family:Mona;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:200 900}*{box-sizing:border-box}html,body{margin:0;width:400px;height:300px;background:#fff}body{display:grid;place-items:center}.brand{display:flex;align-items:center;gap:12px;white-space:nowrap;transform:translateX(-2px)}svg{display:block;width:62px;height:62px}.name{font-family:Mona,sans-serif;font-size:46px;font-weight:650;letter-spacing:-2px;line-height:62px;color:#25282b}.period{color:#0047ff}</style></head><body><div class="brand">${symbol}<span class="name">tacivora<span class="period">.</span></span></div></body></html>`);
 await page.evaluate(()=>document.fonts.ready);
 const file=resolve(out,'tacivora-trustpilot-400x300.png');await page.screenshot({path:file,type:'png'});
 const bytes=await readFile(file);const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);if(width!==400||height!==300||bytes.length>1000000)throw Error('Export invalid');
 const metadata={file,width,height,bytes:bytes.length,background:'white',source:'Existing Tacivora SVG and Mona Sans wordmark'};await writeFile(resolve(out,'trustpilot-export.json'),JSON.stringify(metadata,null,2));console.log(JSON.stringify(metadata));
}finally{await browser.close()}

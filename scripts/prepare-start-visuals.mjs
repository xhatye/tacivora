import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{const page=await browser.newPage();for(const key of ['source']){
 const original=await readFile('artifacts/start-visuals/original/'+key+'.png');
 const item=await page.evaluate(async data=>{const img=new Image();img.src=data;await img.decode();const ratio=Math.min(1,384/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(img.naturalWidth*ratio);canvas.height=Math.round(img.naturalHeight*ratio);const context=canvas.getContext('2d');context.drawImage(img,0,0,canvas.width,canvas.height);const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;let transparent=0,opaque=0,maxAlpha=0;for(let i=3;i<pixels.length;i+=4){if(pixels[i]===0)transparent++;if(pixels[i]>=240)opaque++;maxAlpha=Math.max(maxAlpha,pixels[i])}return {width:canvas.width,height:canvas.height,sourceWidth:img.naturalWidth,sourceHeight:img.naturalHeight,transparent,opaque,maxAlpha,data:canvas.toDataURL('image/webp',.9).split(',')[1]}},'data:image/png;base64,'+original.toString('base64'));
 assert.ok(item.transparent>100,'transparent cutout background');assert.ok(item.opaque>100,'opaque subject '+JSON.stringify({key,maxAlpha:item.maxAlpha,opaque:item.opaque,transparent:item.transparent}));const asset='public/brand/start-'+key+'.webp',bytes=Buffer.from(item.data,'base64');await writeFile(asset,bytes);const {data,...info}=item;results.push({key,asset,...info,bytes:bytes.length});
}}finally{await browser.close()}
await mkdir('artifacts/start-visuals',{recursive:true});await writeFile('artifacts/start-visuals/processing.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));

import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {chromium} from '../capture/tools/node_modules/playwright/index.mjs';

const path = name => fileURLToPath(new URL('../' + name, import.meta.url));
const server = await createServer({root:path(''),optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null,ws:false},appType:'custom'});
let markup;
try {
  const {default:VisualProcess} = await server.ssrLoadModule('/src/VisualProcess.tsx');
  markup = renderToStaticMarkup(createElement(VisualProcess));
} finally {
  await server.close();
}

const font = readFileSync(path('public/fonts/MonaSansVF.woff2')).toString('base64');
const theme = readFileSync(path('src/browser-showcase.css'),'utf8');
const recorderStyles = `
 @font-face{font-family:Mona;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-display:block}
 *{box-sizing:border-box}
 body{margin:0;font-family:Mona,Arial,sans-serif}
 .pv-flow-heading,.pv-flow-copy,.pv-flow-clip{display:none}
 .pv-flow-grid,.pv-flow-card{display:block;border:0;border-radius:0}
 .pv-flow-visual{width:450px;height:250px}
 .pv-mini-footer{position:relative;display:grid;justify-items:start}
 .pv-mini-footer>*{grid-area:1/1}
 .pv-record-action{display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:6px;background:#265fdb;color:#fff;font-size:11px;line-height:1.1;font-weight:700}
 .pv-record-action svg{width:12px;height:12px}
 .pv-record-cursor{position:absolute;left:0;top:0;z-index:2;width:20px;height:20px;color:#225ade;filter:drop-shadow(0 1px 2px #16326655)}
 .pv-record-cursor svg{width:100%;height:100%}
 .pv-record-ring{position:absolute;left:-2px;top:-3px;width:15px;height:15px;border:1.5px solid #4e7bf1;border-radius:50%}
 [data-flow-typing]{border-color:#9ebaff;background:#f0f5ff}
 [data-flow-typing]::after{content:'';display:inline-block;width:1px;height:.96em;margin-left:2px;background:#2763e8;vertical-align:-.08em}
 .pv-record-result-stack{align-self:stretch;display:grid;min-width:0}
 .pv-record-result-stack>*{grid-area:1/1}
 .pv-record-skeleton{display:grid;align-content:center;gap:6px;padding:3px 0}
 .pv-record-skeleton i{height:7px;width:74%;border-radius:4px;background:#edf2f9}
 .pv-record-skeleton i:nth-child(2){width:52%}
 .pv-record-skeleton i:nth-child(3){width:104px;height:15px;background:#eef4ff}
 .pv-record-reset{pointer-events:none;z-index:3}
`;
const cursorMarkup = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" d="M4 2.8 20.2 13l-7.1 1.1-3.3 6.1z"/></svg><i class="pv-record-ring"></i>';
const browserPath = 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe';
const executablePath = process.env.TACIVORA_RENDER_BROWSER || (existsSync(browserPath) ? browserPath : undefined);
const browser = await chromium.launch({executablePath,headless:true});
const fps = 24;
const duration = 7.5;

async function render(name,index,action) {
  const page = await browser.newPage({viewport:{width:450,height:250},deviceScaleFactor:2});
  let encoder;
  try {
    await page.setContent('<meta charset="utf-8"><style>' + theme + recorderStyles + '</style>' + markup);
    await page.evaluate(({index,action,cursorMarkup}) => {
      const cards=Array.from(document.querySelectorAll('.pv-flow-card'));
      cards.forEach((card,i)=>{if(i!==index)card.style.display='none'});
      const visual=cards[index].querySelector('.pv-flow-visual');
      const scene=visual.querySelector('.pv-mini-window');
      const input=scene.querySelector('[data-flow-input]');
      const source=scene.querySelector('[data-flow-source]');
      const result=scene.querySelector('[data-flow-result]');
      const flag=scene.querySelector('.pv-mini-flag');
      const fullText=input?.textContent??'';
      const startText=index===0?'Dans la GED':'Où trouver';
      const button=document.createElement('span');
      button.className='pv-record-action';
      button.textContent=action;
      flag.before(button);

      let skeleton;
      if(result){
        const stack=document.createElement('div');
        stack.className='pv-record-result-stack';
        skeleton=document.createElement('div');
        skeleton.className='pv-record-skeleton';
        skeleton.innerHTML='<i></i><i></i><i></i>';
        result.replaceWith(stack);
        stack.append(skeleton,result);
      }

      const pointer=document.createElement('div');
      pointer.className='pv-record-cursor';
      pointer.innerHTML=cursorMarkup;
      visual.append(pointer);
      const ring=pointer.querySelector('i');
      const ease=x=>{
        const clamped=Math.min(1,Math.max(0,x));
        return clamped*clamped*(3-2*clamped);
      };
      const move=(from,to,progress)=>from.map((value,i)=>value+(to[i]-value)*ease(progress));
      const target=(element,ratio=.57)=>{
        if(!element)return [90,115];
        const rect=element.getBoundingClientRect();
        return [rect.left+Math.min(rect.width*ratio,180),rect.top+rect.height*.55];
      };
      const clickAt=[3.1,2.85,2.75][index];
      const readyAt=clickAt+(result ? .42 : .10);
      const start=[330,170];
      let reset;

      window.seek=time=>{
        const ready=ease((time-readyAt)/.28);
        if(input){
          const typing=ease((time-.62)/(index===0?1.7:1.4));
          input.textContent=fullText.slice(0,startText.length+Math.floor((fullText.length-startText.length)*typing));
          input.toggleAttribute('data-flow-typing',time>.35&&time<clickAt-.25);
        }
        if(result&&skeleton){
          const found=ease((time-clickAt-.25)/.35);
          result.style.opacity=found;
          skeleton.style.opacity=1-found;
        }
        if(source)source.style.backgroundColor=time>.9&&time<1.78?'#dceaff':'';
        button.style.opacity=1-ease((time-clickAt)/.19);
        flag.style.opacity=ready;
        flag.style.transform='translateY('+((1-ready)*3)+'px)';

        const first=target(input??source);
        const actionPoint=target(button,.55);
        let location=time<clickAt-.75
          ? move(start,first,(time-.18)/.57)
          : move(first,actionPoint,(time-(clickAt-.75))/.65);
        if(result&&time>clickAt+.6){
          location=move(actionPoint,target(result.querySelector('.pv-mini-source'),.77),(time-clickAt-.6)/.62);
        }
        const tap=time-clickAt;
        pointer.style.transform='translate('+location[0]+'px,'+location[1]+'px)';
        pointer.style.opacity=ease(time/.35)*(1-ease((time-5.9)/.56));
        ring.style.opacity=.78*(tap>=0?1-ease(tap/.43):0);
        ring.style.transform='scale('+(1+ease(tap/.43)*1.75)+')';
        if(reset)reset.style.opacity=ease((time-6.95)/.5);
      };
      window.seek(0);
      reset=scene.cloneNode(true);
      reset.classList.add('pv-record-reset');
      reset.style.opacity=0;
      visual.append(reset);
    },{index,action,cursorMarkup});
    await page.evaluate(()=>document.fonts.ready);
    encoder=spawn('ffmpeg',[
      '-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
      '-an','-threads','3','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',
      path('public/brand/flow-'+name+'.mp4')
    ],{stdio:['pipe','ignore','inherit']});
    const complete=once(encoder,'close');
    for(let frame=0;frame<duration*fps;frame++){
      await page.evaluate(time=>window.seek(time),frame/fps);
      const image=await page.screenshot({type:'jpeg',quality:93});
      if(!encoder.stdin.write(image))await once(encoder.stdin,'drain');
    }
    encoder.stdin.end();
    if((await complete)[0]!==0)throw Error('Unable to render '+name);
  } finally {
    if(encoder?.exitCode===null)encoder.kill();
    await page.close();
  }
}

try {
  await Promise.all([['interview','Enregistrer'],['review','Valider la fiche'],['search','Rechercher']]
    .map(([name,action],index)=>render(name,index,action)));
  console.log('Rendered three silent 7.5-second product loops.');
} finally {
  await browser.close();
}

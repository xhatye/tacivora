import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root=new URL('../public/brand/',import.meta.url);
const symbol=await readFile(new URL('tacivora-symbol.svg',root));
const font=await readFile(new URL('../fonts/MonaSansVF.woff2',root));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
try{
  const page=await browser.newPage({viewport:{width:1200,height:630}});
  await page.setContent(`<!doctype html><html lang="fr"><meta charset="utf-8"><style>
    @font-face{font-family:Mona;src:url(data:font/woff2;base64,${font.toString('base64')});font-weight:200 900}
    *{box-sizing:border-box}body{margin:0;background:linear-gradient(120deg,#f8faff,#e7efff);color:#102752;font-family:Mona,sans-serif}
    main{height:630px;padding:54px 64px;overflow:hidden;position:relative}
    .brand{display:flex;align-items:center;gap:10px;font-size:38px;font-weight:730;letter-spacing:-3px}
    small{display:block;margin-top:75px;color:#1857da;font-size:17px;font-weight:680}
    h1{margin:16px 0;font-size:77px;font-weight:670;max-width:710px;line-height:1.02;letter-spacing:-3.4px}
    h1 span{display:block;color:#1c51ac}p{font-size:22px;color:#455a76}
    figure{margin:0;position:absolute;right:64px;top:180px;width:345px;height:278px;display:grid;place-items:center}
    figure::before{content:'';position:absolute;inset:-60px;background:radial-gradient(#658bc56a 1px,transparent 1px) 0 0/14px 14px;mask-image:radial-gradient(#000,transparent 70%)}
    article{z-index:1;width:290px;padding:26px;border:1px solid #b8ceed;border-radius:12px;background:#fff;box-shadow:15px 15px 0 #d3e3fc,30px 30px 0 #b7cff5,0 18px 40px #31548d38}
    article span{color:#345a8c;font-size:13px}article strong{display:block;margin-top:9px;font-size:26px}
    article div{margin-top:19px;padding-top:15px;border-top:1px solid #c9d9ef;font-size:14px}article b{float:right;color:#126652}
    .rail{position:absolute;bottom:50px;left:64px;right:64px;border-top:1px solid #acbfdf;padding-top:14px;font-size:14px;color:#355279}
  </style><main><div class="brand"><img src="data:image/svg+xml;base64,${symbol.toString('base64')}" width="42" height="42" alt="">tacivora.</div>
  <small>Le logiciel de passation des cabinets comptables</small>
  <h1>Passez le relais <span>dossier par dossier.</span></h1><p>Consignes sourcées, relecture et actions de reprise.</p>
  <figure><article><span>Dossier de démonstration</span><strong>Atelier Lumière</strong><div>Collecte des justificatifs<b>✓</b></div></article></figure>
  <div class="rail">tacivora.com</div></main></html>`);
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:fileURLToPath(new URL('social-card.png',root))});
}finally{await browser.close();}

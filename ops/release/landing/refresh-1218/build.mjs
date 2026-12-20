// Run on a separate copy of the complete Pages tree. Preserve legacy assets and routing.
import fs from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const input=resolve(process.argv[2]), output=resolve(process.argv[3])
assert.notEqual(fs.realpathSync(input),fs.realpathSync(output))
const read=file=>fs.readFileSync(join(input,file),'utf8')
const local=file=>fs.readFileSync(new URL(file,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')
const write=(file,data)=>fs.writeFileSync(join(output,file),data)
const hash=data=>createHash('sha256').update(data).digest('hex')
const checks={
  'index.html':'18ecbc1bf55a88f298b7b88ad9714b338c1337b2bffd464547f0b7c15f741fa7',
  'faq.html':'5dac5171be64a2fc563424d872e35a2de8fe8512e490ff1e7c7a6b0eeeb5c738',
  'landing-steps.js':'711aaacf2ea21d3ded5f26f9b89776fa4f8e9ae14c7121afa8ffd63ca816c016',
  'visuels-gallery-20261217.js':'bf4b3e1102d15f69b0c2f62bb657d777015d8f8be4ec848edf74a222c9ef3efb',
  'public-shell.css':'967fc577d73cba5094c4094ac35945140695778c0cdac98457c7f432293fec00'
}
for(const [file,digest] of Object.entries(checks))assert.equal(hash(read(file)),digest,file)
for(const name of ['_headers','_redirects','_demo-vat-dec16.html'])assert.equal(read(name),fs.readFileSync(join(output,name),'utf8'))
function swap(html,needle,replacement){
  const next=html.replace(needle,()=>replacement)
  assert.notEqual(html,next,String(needle))
  return next
}
const prefix='/product/parcours-1218/'
const media=['accueil','dossier','entretien','fiche','passations','tva','recherche']
fs.mkdirSync(join(output,prefix),{recursive:true})
for(const file of [...media.map(x=>x+'.webp'),'assistant.mp4','laptop.webp','iphone.webp']){
  fs.copyFileSync(new URL('media/'+file,import.meta.url),join(output,prefix,file))
}
write('landing-steps.js',swap(read('landing-steps.js'),/<div class="hi-phone">.*?Fiche et sources réunies<\/span>/,local('review.html').trim()))
write('public-shell.css',read('public-shell.css')+'\n'+local('menu.css'))
write('landing-1218.css',local('landing.css')+'\n')
write('connectors-1218.js',local('connectors.mjs'))
write('faq-1218.js',local('faq.mjs')+'\n')
const gallery=swap(read('visuels-gallery-20261217.js'),/const slide=gallery.*pv-gallery-slide.\)/,
  `for(const image of gallery?.querySelectorAll('.pv-gallery-slide img') ?? []){
      const src=image.getAttribute('src')
      if(src.startsWith('/product/portfolio-')) image.src=src.replace('/product/portfolio-','${prefix}')
    }
    const slide=gallery?.querySelector('img[src$="${prefix}recherche.webp"]')?.closest('.pv-gallery-slide')`)
write('gallery-1218.js',swap(gallery,"'/product/assistant.mp4'","'"+prefix+"assistant.mp4'"))
let home=swap(read('index.html'),'/visuels-gallery-20261217.js','/gallery-1218.js')
home=swap(home,/    const dossierPhone=[\s\S]*?    const hero=/,'    const hero=')
home=home.replaceAll('.pv-hero-devices,.hi-card-2','.pv-hero-devices')
// Render identical mockups on first paint and after the public app remounts.
const devices=local('devices.html').trim()
home=swap(home,/<figure class="pv-hero-devices"[^>]*>[^]*?<\/figure>/,
  '<figure class="pv-hero-devices">'+devices+'</figure>')
home=swap(home,/    if\(figure&&[^]*?    const hero=/,
  '    if(figure && !figure.querySelector(".tc-laptop")) figure.innerHTML='+JSON.stringify(devices)+';\n    const hero=')
home=swap(home,/\.pv-home \.pv-hero-devices:not[^]*?<\/style>/,local('devices.css')+'</style>')
home=home.replace(/<link rel="preload" as="image" [^>]*(?:surface-laptop|iphone-orange)[^>]*>/gi,'')
home=swap(home,'/product/ecran-atelier-dossier-20261217.webp',prefix+'laptop.webp')
home=swap(home,'/product/ecran-atelier-tva-20261217.webp',prefix+'iphone.webp')
for(const id of media)home=swap(home,'/product/portfolio-'+id+'.webp',prefix+id+'.webp')
home=swap(home,'</head>','<link rel="stylesheet" href="/landing-1218.css"><script type="module" src="/connectors-1218.js"></script></head>')
const faq=swap(read('faq.html'),'</head>','<script type="module" src="/faq-1218.js"></script></head>')
for(const [file,html] of [['index.html',home],['faq.html',faq]])write(file,swap(html,'/public-shell.css?v=075625c81d','/public-shell.css?v=1218'))

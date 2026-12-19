import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const [from,to]=process.argv.slice(2)
const png=fs.readFileSync(new URL('imac-silver.png',import.meta.url))
assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[4000,2666])
const html=fs.readFileSync(join(from,'index.html'),'utf8')
 .replaceAll('/product/parcours-1218/laptop.webp','/product/imac-silver.png')
 .replaceAll('Accueil du cabinet en thème clair sur ordinateur','Accueil du cabinet sur iMac')
 .replace('<link rel="preload" as="image" href="/product/accueil-clair.png">','')
 .replaceAll('tc-laptop','tc-imac')
 .replace(/\.tc-imac \{\s+left:0;[^}]+\}/,`.pv-home.pv-site .pv-hero-devices {
  aspect-ratio:1.35;
}
.pv-home.pv-site .pv-hero-devices::before {
  inset:auto auto -1% 27%;
  width:30%;
  height:5%;
  filter:blur(3px);
}
.tc-imac {
  left:0;
  bottom:2.5%;
  width:84%;
  aspect-ratio:2504/2139;
}`)
 .replace('width:23%;\n  aspect-ratio:1551/3205;', 'width:20.5%;\n  aspect-ratio:1551/3205;')
 .replace(/\.tc-imac img \{[^}]+\}/,`.tc-imac img {
  width:calc(100% * 4000 / 2504);
  left:calc(-100% * 748 / 2504);
  top:calc(-100% * 317 / 2139);
}`)
 .replace('.tc-phone { width:26% }',`.tc-imac { left:auto;right:0 }
  .tc-phone { width:22%;left:0;right:auto }
  .pv-home.pv-site .pv-hero-devices::before { left:43% }`)
assert.equal(html.split('/product/imac-silver.png').length,4)
assert.ok(!/laptop|accueil-clair\.png/.test(html)&&html.includes('width:20.5%'))
fs.writeFileSync(join(to,'product/imac-silver.png'),png)
fs.writeFileSync(join(to,'index.html'),html)

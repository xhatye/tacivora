import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const [sales,out,qa]=process.argv.slice(2)
const m=JSON.parse(fs.readFileSync(join(qa,'static-manifest.json')))
assert.equal(m.namespace,'assets/tacivora-workspace-20261220-clarity')
for(const a of m.newAssetsOnly){
 const bytes=fs.readFileSync(join(qa,'assets-only',a.path))
 assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256)
 fs.mkdirSync(join(out,m.namespace),{recursive:true})
 fs.writeFileSync(join(out,a.path),bytes)
}
for(const f of ['_workspace.html','_demo-vat-dec16.html']){
 let h=fs.readFileSync(join(sales,f),'utf8')
 for(const [key,file] of Object.entries({entry:'workspace-B7wrMbba.js',css:'workspace-CBKxe9im.css'})){
  const prev='/assets/tacivora-workspace-20261218-model-access/'+file
  assert.ok(h.includes(prev))
  h=h.replaceAll(prev,m.next[key])
 }
 fs.writeFileSync(join(out,f),h)
}

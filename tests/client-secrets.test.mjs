import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const scanner=fileURLToPath(new URL('../scripts/check-client-secrets.mjs',import.meta.url));
function scan(t,content,env={},files={}){
  const cwd=mkdtempSync(join(tmpdir(),'tacivora-client-check-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  mkdirSync(join(cwd,'dist','assets'),{recursive:true});
  if(content!==null)writeFileSync(join(cwd,'dist','assets','app.js'),content);
  for(const [name,value] of Object.entries(files))writeFileSync(join(cwd,name),value);
  return spawnSync(process.execPath,[scanner],{cwd,encoding:'utf8',env});
}

test('Build-only variables are checked without logging their values',t=>{
  const marker='synthetic-build-marker';
  const check=scan(t,marker,{EXAMPLE_TOKEN:marker});
  assert.equal(check.status,1);
  assert.match(check.stderr,/EXAMPLE_TOKEN/);
  assert.ok(!(check.stdout+check.stderr).includes(marker));
});
test('Both file versions remain in scope when a variable is overridden',t=>{
  const files={'.env':'EXAMPLE_SECRET=synthetic-base-marker','.env.production':'EXAMPLE_SECRET=synthetic-override-marker'};
  const check=scan(t,'synthetic-base-marker',{},files);
  assert.equal(check.status,1);
  assert.match(check.stderr,/EXAMPLE_SECRET/);
  const clean=scan(t,'safe content',{},files);
  assert.equal(clean.status,0);
  assert.equal(JSON.parse(clean.stdout).secretValuesChecked,2);
});
test('A public key alone does not count as a scanned secret',t=>{
  const check=scan(t,'synthetic-publishable',{VITE_CLERK_PUBLISHABLE_KEY:'synthetic-publishable'});
  assert.equal(check.status,0);
  assert.equal(JSON.parse(check.stdout).secretsInClient,null);
});
test('An empty output cannot pass as a clean client build',t=>{
  const check=scan(t,null);
  assert.equal(check.status,1);
  assert.match(check.stderr,/Aucun fichier/);
});

import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/workspace-views.ts'],bundle:true,write:false,format:'esm'});const {defaultDossierFilter,indexDossierWork,parsePersonalViews,filterDossiers,visibleKnowledge,workspaceScope}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const fixture=()=>({tenant:{id:'firm-a'},user:{id:'user-a',role:'manager'},clients:[{id:'a',name:'Atelier Lumière',sector:'Création',reference:'AL',owner:'Léa',status:'active'},{id:'b',name:'Rivage',sector:'Services',reference:'MR',owner:'Camille',status:'active'}],cards:[{id:'published',client:'a',status:'published'},{id:'draft',client:'a',status:'draft'},{id:'stale',client:'a',status:'published',invalidated:true},{id:'archived',client:'a',status:'archived'},{id:'foreign',client:'unavailable',status:'published'},{id:'cabinet',client:null,status:'published'}],tasks:[{client:'b',done:false},{client:'a',done:true}],points:[{client:'a',status:'closed'}]});
test('personal views reject corrupted storage and restrict saved configuration',()=>{assert.deepEqual(parsePersonalViews('garbage'),[]);assert.deepEqual(parsePersonalViews('{}'),[]);const rows=parsePersonalViews(JSON.stringify([{id:'one',name:'  Reprise  ',filter:{columns:['owner','unknown','owner'],sort:'unknown',layout:'invalid'}},{id:'one',name:'duplicate',filter:{}},null]));assert.equal(rows.length,1);assert.equal(rows[0].name,'Reprise');assert.deepEqual(rows[0].filter.columns,['owner']);assert.equal(rows[0].filter.sort,'updated');assert.equal(rows[0].filter.layout,'list');assert.equal(parsePersonalViews(JSON.stringify(Array.from({length:20},(_,i)=>({id:String(i),name:'View',filter:{}})))).length,12)});
test('dossier views combine accent-insensitive search, owner and actual work',()=>{const data=fixture(),base=defaultDossierFilter();assert.deepEqual(filterDossiers(data,{...base,query:'lumiere',owner:'Léa',work:'pending'}).map(c=>c.id),['a']);assert.deepEqual(filterDossiers(data,{...base,work:'open'}).map(c=>c.id),['b']);assert.deepEqual(filterDossiers(data,{...base,owner:'Camille',work:'pending'}),[]);data.user.role='reader';assert.deepEqual(filterDossiers(data,{...base,work:'pending'}),[])});
test('knowledge reader never exposes drafts, invalid cards or inaccessible dossiers to readers',()=>{const data=fixture();assert.deepEqual(visibleKnowledge(data).map(c=>c.id),['published','draft','stale','cabinet']);data.user.role='reader';assert.deepEqual(visibleKnowledge(data).map(c=>c.id),['published','cabinet']);assert.deepEqual(visibleKnowledge(data,true),[])});
test('personal preferences are isolated by cabinet, user and role',()=>{const data=fixture(),first=workspaceScope(data);assert.notEqual(first,workspaceScope({...data,user:{...data.user,id:'user-b'}}));assert.notEqual(first,workspaceScope({...data,tenant:{id:'firm-b'}}));assert.notEqual(first,workspaceScope({...data,user:{...data.user,role:'reader'}}))});

test('work counts are scoped, role-aware and shared across successive filters',()=>{
 const data=fixture();
 data.points.push({client:'a',status:'open'},{client:null,status:'open'});
 const [a,b]=data.clients;
 const lookup=indexDossierWork(data);
 assert.deepEqual(lookup(a),{validated:1,pending:2,open:1});
 assert.deepEqual(lookup(b),{validated:0,pending:0,open:1});
 assert.deepEqual(lookup({id:'unavailable'}),{validated:0,pending:0,open:0});
 const reader=indexDossierWork({...data,user:{...data.user,role:'reader'}});
 assert.deepEqual(reader(a),{validated:1,pending:0,open:1});
 const filter={...defaultDossierFilter(),work:'pending'};
 assert.deepEqual(filterDossiers(data,filter,lookup),[a]);
 assert.deepEqual(filterDossiers(data,{...filter,query:'lumiere'},lookup),[a]);
 assert.deepEqual(indexDossierWork({...data,cards:[]})(a),{validated:0,pending:0,open:1});
});

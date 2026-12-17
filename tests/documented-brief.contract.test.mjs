import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const server=resolve(process.env.QA_SERVER||fileURLToPath(new URL('../server',import.meta.url)));
const {registerAiRoutes}=await import(pathToFileURL(resolve(server,'ai-routes.mjs')));
const {rankResumptionBrief}=await import(pathToFileURL(resolve(server,'resumption-brief.mjs')));
const TENANT='fictif-cabinet-a', OTHER='fictif-cabinet-b';
const CLIENT='fictif-dossier-a', FOREIGN='fictif-dossier-b';
const JAN='fictif-campagne-jan', FEB='fictif-campagne-fev';
const PLAN='fictif-plan-jan-a', OTHER_PLAN='fictif-plan-jan-b', FEB_PLAN='fictif-plan-fev-a';
const ACTOR='fictif-compte';
const OWNER='fictif-titulaire', ACTIVE='fictif-remplacant-a', HOMONYM='fictif-remplacant-b';
const COVER='fictif-journal-a', ENTRY='fictif-entree-a';
const VALID='fictif-justificatif-courant', CARD='fictif-consigne-publiee';
const TEXT='Marqueur synthétique: le texte du document ne fait pas partie du brief.';
const RAW='Marqueur synthétique: fichier entier et contenu brut hors du brief.';
const WRONG='Marqueur synthétique: une autre période n’est jamais utilisée.';
const PATH='/api/clients/:id/resumption-brief';
const DATE='2026-12-17T10:00:00Z';
const asError=(message,status)=>Object.assign(new Error(message),{status});
const common=(extra={})=>({tenant:TENANT,client:CLIENT,campaignId:JAN,version:4,created:DATE,updated:DATE,...extra});
const task=(id,fields={})=>common({id,title:'Vérification fictive',ownerId:OWNER,due:'2026-12-21',done:false,...fields});
const card=(id,fields={})=>common({id,title:'Contrôle fictif validé',status:'published',sourceIds:[],sourceVersions:{},content:TEXT,body:RAW,...fields});
const source=(id,fields={})=>common({id,name:'Justificatif fictif courant',status:'ready',deleted:false,text:TEXT,base64:RAW,...fields});
const ref=(id,version=4,kind='source')=>({kind,id,version,quote:RAW});
const follow=(id,fields={})=>task(id,{vatFollowUp:{planId:PLAN,coverId:COVER,entryId:ENTRY},...fields});
const fixtures=()=>({
  clients:[common({id:CLIENT,name:'Atelier Fictif',status:'Actif',dataScope:'fictional'}),common({id:FOREIGN,name:'Atelier Fictif B',status:'Actif',dataScope:'fictional'})],
  campaigns:[common({id:JAN,clientIds:[CLIENT,FOREIGN],status:'revue'}),common({id:FEB,clientIds:[CLIENT],status:'collecte',title:WRONG})],
  'handover-plans':[
   common({id:PLAN,ownerId:OWNER,nextAction:'Relancer pour la facture fictive.',blocker:'Facture fictive manquante.',due:'2026-12-31',
    vat:{period:'Décembre (fictif)',deadline:'2026-12-20',missingDocuments:'Facture fictive.',documentStatus:'expected',completed:false,cardId:CARD}}),
   common({id:OTHER_PLAN,client:FOREIGN,ownerId:HOMONYM,nextAction:WRONG,blocker:WRONG,vat:{period:WRONG,deadline:'2026-12-21'}}),
   common({id:FEB_PLAN,campaignId:FEB,ownerId:OWNER,nextAction:WRONG,blocker:WRONG,
    vat:{period:WRONG,deadline:'2026-12-24',missingDocuments:WRONG}}),
  ],
  'vat-covers':[
   common({id:COVER,planId:PLAN,start:'2000-01-01',end:'2099-12-31',returnedAt:null,ownerId:OWNER,replacementId:ACTIVE,
    entries:[{id:ENTRY,done:false,text:'Relance fictive',at:DATE}]}),
   common({id:'fictif-journal-autre-periode',planId:FEB_PLAN,campaignId:FEB,start:'2000-01-01',end:'2099-12-31',returnedAt:null,ownerId:OWNER,replacementId:HOMONYM,
    entries:[{id:'fictif-entree-autre',done:false,text:WRONG,at:DATE}]}),
  ],
  sources:[source(VALID),source('fictif-source-stale',{version:5}),source('fictif-source-revoquee',{deleted:true}),
    source('fictif-source-en-attente',{status:'pending'}),source('fictif-source-non-validee'),
    source('fictif-source-autre-dossier',{client:FOREIGN}),source('fictif-source-autre-cabinet',{tenant:OTHER})],
  cards:[card(CARD,{sourceIds:[VALID,'fictif-source-stale','fictif-source-revoquee','fictif-source-en-attente','fictif-source-autre-dossier','fictif-source-autre-cabinet'],
    sourceVersions:{[VALID]:4,'fictif-source-stale':4,'fictif-source-revoquee':4,'fictif-source-en-attente':4,'fictif-source-autre-dossier':4,'fictif-source-autre-cabinet':4}}),
    card('fictif-consigne-archivee',{status:'archived'}),card('fictif-consigne-brouillon',{status:'draft'}),
    card('fictif-consigne-invalidee',{invalidated:true})],
  tasks:[
   follow('fictif-suivi-valide',{evidence:ref(VALID)}),
   ...['fictif-source-stale','fictif-source-revoquee','fictif-source-en-attente','fictif-source-non-validee',
       'fictif-source-autre-dossier','fictif-source-autre-cabinet'].map((id,i)=>task('fictif-tache-'+i,{evidence:ref(id)})),
   ...['fictif-consigne-archivee','fictif-consigne-brouillon','fictif-consigne-invalidee'].map((id,i)=>task('fictif-tache-note-'+i,{evidence:ref(id,4,'card')})),
   task('fictif-tache-autre-periode',{campaignId:FEB,title:WRONG,evidence:ref(FEB_PLAN,4,'card')}),
   task('fictif-tache-mauvais-plan',{title:WRONG,vatFollowUp:{planId:OTHER_PLAN,coverId:COVER,entryId:ENTRY},evidence:ref('fictif-source-non-validee')}),
  ],
  members:[
   {id:OWNER,name:'Sacha (fictif)',tenant:TENANT,role:'admin',active:true,email:'titulaire@example.invalid',access:[]},
   {id:ACTIVE,name:'Alex (fictif)',tenant:TENANT,role:'contributor',active:true,email:'a@example.invalid',access:[CLIENT]},
   {id:HOMONYM,name:'Alex (fictif)',tenant:TENANT,role:'contributor',active:true,email:'b@example.invalid',access:[FOREIGN]},
  ],
});
function harness(t){
 const tables=fixtures(), reads=[], queries=[], headers=new Map(), writes=[];
 const user={id:ACTOR,tenant:TENANT,role:'reader',active:true,access:[CLIENT],name:'Acteur de test'};
 const routes=new Map();
 const app={get:(p,cb)=>routes.set('GET '+p,cb),post:(p,cb)=>routes.set('POST '+p,cb),patch:(p,cb)=>routes.set('PATCH '+p,cb),put:(p,cb)=>routes.set('PUT '+p,cb)};
 const scoped=(kind,tenant)=>{assert.equal(tenant,TENANT,'requested tenant must come from the authenticated actor');return structuredClone(tables[kind]??[])};
 const store={
  get:async(id,kind,tenant)=>{reads.push([kind,id]);return scoped(kind,tenant).find(x=>x.id===id)??null},
  list:async(kind,tenant)=>{reads.push([kind]);return scoped(kind,tenant)},
  portfolioMembers:async tenant=>scoped('members',tenant).filter(x=>x.active),
  member:async(id,tenant)=>scoped('members',tenant).find(x=>x.id===id&&x.active)??null,
  put:async(kind,tenant,client,value,id)=>{
   assert.equal(kind,'vat-review-receipts');assert.equal(tenant,TENANT);assert.equal(client,CLIENT);
   assert.match(id,/^vat-period-review:[0-9a-f]{64}$/);assert.equal(value.authorId,user.id);
   assert.ok(!(tables[kind]??[]).some(row=>row.id===id),'no duplicate receipt');
   const row={...value,id,tenant,client,version:1};(tables[kind]??=[]).push(row);writes.push({op:'put',row});
   return structuredClone(row);
  },
  update:async(row,expected,value)=>{
   assert.equal(row.version,expected);
   const ix=tables['vat-review-receipts'].findIndex(r=>r.id===row.id&&r.version===expected);
   assert.ok(ix>=0,'existing baseline only');
   const next={...value,id:row.id,tenant:row.tenant,client:row.client,version:expected+1};
   tables['vat-review-receipts'][ix]=next;writes.push({op:'update',row:next});
   return structuredClone(next);
  },
  remove:async()=>assert.fail('no dataset removal'),audit:async()=>assert.fail('no side effect on the business log')
 };
 const db={query:async(sql,params)=>{
  queries.push([sql,params]);assert.match(sql.trim(),/^select\b/i,'GET never writes or reserves AI quota');
  if(sql.includes('members'))return {rows:structuredClone(tables.members).filter(x=>x.active)};
  return {rows:[]};
 }};
 let realAllowed=false;
 t.mock.method(globalThis,'fetch',async()=>assert.fail('No hosted model/network call is allowed'));
 registerAiRoutes(app,{tenantWork:async(id,fn)=>{
  if(id!==user.id||!user.active)throw asError('Fictional unauthenticated member',401);
  return fn(db,store,user);
 },budgetNamespace:'synthetic-brief-qa',realCabinetAllowed:async()=>realAllowed});
 const request=async(method,query,params,options)=>{
  const cb=routes.get(method+' '+PATH);assert.equal(typeof cb,'function','documented brief endpoint not mounted');
  const set=(key,v)=>{if(typeof key==='string')headers.set(key.toLowerCase(),v);else for(const [k,val] of Object.entries(key))headers.set(k.toLowerCase(),val);return res};
  const res={json:value=>structuredClone(value),set,setHeader:set,header:set,status:()=>res};
  return cb({accountId:user.id,params,query,...options},res);
 };
 const get=(query={campaignId:JAN,planId:PLAN},params={id:CLIENT},options={})=>request('GET',query,params,options);
 const put=(reviewToken,patch={},params={id:CLIENT})=>request('PUT',null,params,{body:{campaignId:JAN,planId:PLAN,confirmed:true,reviewToken,...patch}});
 return {tables,user,routes,reads,queries,headers,writes,get,put,allowReal:()=>{realAllowed=true}};
}
const forbidden=[TEXT,RAW,WRONG,'@example.invalid','fictif-source-autre','fictif-source-stale','fictif-source-revoquee','fictif-source-en-attente','fictif-source-non-validee','fictif-consigne-archivee','fictif-consigne-brouillon','fictif-consigne-invalidee'];
function verifyOutput(response){
 const raw=JSON.stringify(response);
 for(const marker of forbidden)assert(!raw.includes(marker),'output should omit '+marker);
 assert.deepEqual(Object.keys(response).filter(k=>k!=='comparison').sort(),['blocker','campaignId','clientId','contract','deadline','evidence','missingDocuments','nextStep','owner','period','planId','planVersion','status']);
 for(const evidence of response.evidence)
  assert.deepEqual(Object.keys(evidence).sort(),['id','kind','title','version']);
}
test('exact open January case: correct active replacement despite same name, separate dates, exact accessible proofs, no writes or model',async t=>{
 const h=harness(t),self=structuredClone(h.tables);const output=await h.get();
 verifyOutput(output);
 assert.equal(output.contract,'vat-handoff-v1');
 assert.equal(output.status,'open');assert.equal(output.period,'Décembre (fictif)');
 assert.deepEqual([output.clientId,output.campaignId,output.planId,output.planVersion],[CLIENT,JAN,PLAN,4]);
 assert.equal(output.deadline,'2026-12-20','only recorded VAT deadline, not generic action date');
 assert.deepEqual(output.owner,{name:'Alex (fictif)',kind:'replacement'});
 assert.match(h.headers.get('cache-control')||'',/private/);
 assert.match(h.headers.get('cache-control')||'',/no-store/);
 assert.equal(output.blocker,'Facture fictive manquante.');assert.equal(output.missingDocuments,'Facture fictive.');
 assert.equal(output.nextStep?.kind,'resolve-blocker');assert.ok(output.nextStep.text.trim());
 assert.deepEqual(new Set(output.evidence.map(e=>e.id)),new Set([CARD,VALID]));
 assert.ok(output.evidence.every(e=>e.version===4));
 assert.equal(output.comparison.state,'no-baseline');
 assert.match(output.comparison.reviewToken,/^[a-f0-9]{64}$/);
 assert.deepEqual(h.tables,self,'read-only state preserved');
 assert.ok(h.routes.has('POST '+PATH),'older AI opt-in route remains available');
});
test('client access, exact period/plan, unauthenticated member, malformed and archived/missing refuse without revealing identity',async t=>{
 const h=harness(t);
 await assert.rejects(h.get({campaignId:JAN,planId:FEB_PLAN}),{status:404});
 await assert.rejects(h.get({campaignId:JAN,planId:OTHER_PLAN}),{status:404});
 await assert.rejects(h.get({campaignId:JAN,planId:PLAN},{id:FOREIGN}),{status:404});
 await assert.rejects(h.get({campaignId:FEB}),{status:400});
 await assert.rejects(h.get({campaignId:[JAN],planId:PLAN}),{status:400});
 h.user.access=[];await assert.rejects(h.get(),{status:404});
 h.user.access=[CLIENT];h.tables.clients[0].status='Archivé';
 await assert.rejects(h.get(),{status:404});
 h.tables.clients[0].status='Actif';h.tables.clients[0].tenant=OTHER;
 await assert.rejects(h.get(),{status:404});
 h.tables.clients[0].tenant=TENANT;h.user.active=false;
 await assert.rejects(h.get(),{status:401});
});
test('documentary use gate unchanged: real dossier without applicable cabinet consent stays out',async t=>{
 const h=harness(t);h.tables.clients[0].dataScope='real';
 await assert.rejects(h.get(),{status:403});
});
test('same id in another period cannot substitute; closed or completed work never emits actionable details or proofs',async t=>{
 const h=harness(t);
 for(const finish of ['campaign','vat']){
  h.tables.campaigns[0].status=finish==='campaign'?'clôturée':'revue';
  h.tables['handover-plans'][0].vat.completed=finish==='vat';
  const output=await h.get();verifyOutput(output);assert.equal(output.status,'closed');
  for(const field of ['owner','deadline','blocker','missingDocuments','nextStep'])assert.equal(output[field],null,field);
  assert.deepEqual(output.evidence,[]);
 }
});
test('returned cover or revoked/removed membership cannot leak the previous replacement; picks exact still-authorized identity only',async t=>{
 const h=harness(t);
 h.tables['vat-covers'][0].returnedAt=DATE;
 assert.deepEqual((await h.get()).owner,{name:'Sacha (fictif)',kind:'plan'});
 h.tables['vat-covers'][0].returnedAt=null;
 h.tables.members.find(row=>row.id===ACTIVE).active=false;
 const withoutMember=await h.get();
 assert.equal(withoutMember.owner,null,'no guess or stale principal fallback');
 h.tables.members.find(row=>row.id===ACTIVE).active=true;
 h.tables.members.find(row=>row.id===ACTIVE).access=[];
 const withoutDossier=await h.get();
 assert.equal(withoutDossier.owner,null,'another authorized name must not replace the exact member');
 h.tables.members.find(row=>row.id===ACTIVE).access=[CLIENT];
 h.tables['vat-covers'][0].replacementId=HOMONYM;
 assert.equal((await h.get()).owner,null,'out-of-scope homonym is never identified as active replacement');
});
test('proofs disappear if the approved source version or publishing card ceases to be current',async t=>{
 const h=harness(t),src=h.tables.sources.find(row=>row.id===VALID);
 src.version++;
 const changed=await h.get();assert(!changed.evidence.some(p=>p.id===VALID));
 src.version--;h.tables.cards.find(row=>row.id===CARD).status='archived';
 const unpublished=await h.get();assert(!unpublished.evidence.some(p=>[CARD,VALID].includes(p.id)));
});
test('untrusted optional notes or attachments cannot alter GET result, invoke a model or stage writes',async t=>{
 const h=harness(t);const scope={campaignId:JAN,planId:PLAN};
 const expected=await h.get(scope);
 try{
  const actual=await h.get({...scope,notes:'Fixture text outside the documented GET contract'},{id:CLIENT},{body:{uploads:[{text:TEXT,blob:RAW}]}});
  assert.deepEqual(actual,expected);
 }catch(e){if(e?.status!==400)throw e;}
});
test('AI ranking provider receives only fixed labels, urgency, and assigned indices; text or extra output is rejected',async()=>{
 const facts=[{ref:{kind:'blocker',id:PLAN,version:4,title:TEXT},urgency:'today'},{ref:{kind:'task',id:CLIENT,version:4,untrustedAttachments:[RAW]},urgency:'later'}];
 const input={facts,modelId:'fixture-model'};
 const order=await rankResumptionBrief(input,async req=>{
  const prompt=JSON.parse(req.prompt);
  assert.deepEqual(prompt,{count:2,facts:[{index:0,kind:'blocker',urgency:'today'},{index:1,kind:'task',urgency:'later'}]});
  for(const marker of [PLAN,CLIENT,TEXT,RAW])assert.ok(!JSON.stringify(req).includes(marker));
  return {output:{order:[0,1]}};
 });
 assert.deepEqual(order,[0,1]);
 await assert.rejects(rankResumptionBrief(input,async()=>({output:{order:[0,1],comment:'Unrecognized extra synthetic text'}})),{status:502});
 await assert.rejects(rankResumptionBrief(input,async()=>({output:{order:[0,2]}})),{status:502});
});

test('only an explicit fresh confirmation establishes your own exact VAT baseline, repeating is idempotent',async t=>{
 const h=harness(t);
 h.tables['handover-receipts']=[common({id:'historic-own',authorId:ACTOR,confirmedAt:DATE,
  cardVersions:[{id:CARD,version:4}],snapshot:'legacy snapshot',answers:['a private legacy answer']})];
 h.tables['vat-covers'][0].acknowledgedAt=DATE;
 const before=await h.get(),token=before.comparison.reviewToken;
 assert.equal(before.comparison.state,'no-baseline');
 assert.deepEqual(h.writes,[]);
 await assert.rejects(h.put(token,{confirmed:false}),{status:400});
 await assert.rejects(h.put(token,{content:'do not accept extra data'}),{status:400});
 const after=await h.put(token);
 assert.match(h.headers.get('cache-control'),/no-store/);
 assert.equal(after.comparison.state,'unchanged');
 assert.equal(h.writes.length,1);assert.equal(h.writes[0].op,'put');
 const baseline=h.writes[0].row;
 assert.equal(baseline.period,before.period);assert.equal(baseline.authorId,ACTOR);
 assert.deepEqual(baseline.evidence.map(r=>Object.keys(r).sort()),[['id','kind','version'],['id','kind','version']]);
 assert(!JSON.stringify(baseline).includes('Relancer'));assert(!JSON.stringify(baseline).includes('Alex'));
 assert.deepEqual(await h.put(token),after);
 assert.deepEqual(await h.get(),after);
 assert.equal(h.writes.length,1);
 h.user.id='another-author';
 assert.equal((await h.get()).comparison.state,'no-baseline');
 await assert.rejects(h.put(token),{status:409});
 h.user.id=ACTOR;
 h.tables['handover-plans'][0].vat.period='Janvier 2027';
 assert.equal((await h.get()).comparison.state,'no-baseline');
 await assert.rejects(h.put(token),{status:409});
 assert.equal(h.writes.length,1);
});

test('reports only an authorized updated proof, removes old metadata, preserves versions and handles uncertain plan changes',async t=>{
 const h=harness(t);
 const token=(await h.get()).comparison.reviewToken;
 await h.put(token);
 const plan=h.tables['handover-plans'][0], linked=h.tables.cards[0];
 plan.version++;plan.vat.deadline='2026-12-29';
 const unknown=(await h.get()).comparison;
 assert.equal(unknown.state,'unknown');assert.equal(unknown.planVersionChanged,true);
 assert.deepEqual(unknown.changes,[]);assert.ok(!JSON.stringify(unknown).includes('2026-12-20'));
 await assert.rejects(h.put(token),{status:409});
 linked.version++;
 const newer=(await h.get()).comparison;
 assert.equal(newer.state,'changed');
 assert.deepEqual(newer.changes,[{kind:'proof-version-changed',evidence:{kind:'card',id:CARD,title:linked.title,version:5}}]);
 assert.equal(h.writes.length,1);
 const accepted=await h.put(newer.reviewToken);
 assert.equal(accepted.comparison.state,'unchanged');assert.equal(h.writes[1].op,'update');
 linked.invalidated=true;
 const removed=(await h.get()).comparison;
 assert.equal(removed.state,'unknown');
 assert.equal(removed.reviewToken,null);
 assert.deepEqual(removed.changes,[{kind:'proof-unavailable',evidence:null}]);
 assert(!JSON.stringify(removed).includes(CARD));assert(!JSON.stringify(removed).includes(VALID));
 await assert.rejects(h.put(newer.reviewToken),{status:409});
 assert.equal(h.writes.length,2);
});

test('fresh authorization, no guessing missing or overlong months, and no new proof writes for completed work',async t=>{
 const h=harness(t),open=await h.get();
 h.user.access=[];await assert.rejects(h.put(open.comparison.reviewToken),{status:404});
 h.user.access=[CLIENT];
 h.tables.clients[0].dataScope='real';
 await assert.rejects(h.put(open.comparison.reviewToken),{status:403});
 h.tables.clients[0].dataScope='fictional';
 const vat=h.tables['handover-plans'][0].vat;
 vat.period='x'.repeat(81);assert.equal((await h.get()).comparison,undefined);
 await assert.rejects(h.put(open.comparison.reviewToken),{status:409});
 vat.period=open.period;vat.completed=true;
 assert.equal((await h.get()).comparison,undefined);
 await assert.rejects(h.put(open.comparison.reviewToken),{status:409});
 assert.equal(h.writes.length,0);
});

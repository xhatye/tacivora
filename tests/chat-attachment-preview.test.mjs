import test from 'node:test';
import assert from 'node:assert/strict';
import {registerAiRoutes} from '../server/ai-routes.mjs';
import {parseChatAttachmentPreview,previewContextFromExcerpts,readChatAttachmentAnswer} from '../shared/chat-attachment-preview.mjs';

const excerpt={location:'Page 2',text:'Seulement ce passage fictif est visible.'};
const input={question:'Qu’indique le passage ?',excerpts:[excerpt],processingConsent:true};
test('attachment inputs reject full files, extras, missing consent, unbounded sections, and spoofed references',()=>{
 assert.deepEqual(parseChatAttachmentPreview(input),{question:input.question,excerpts:[excerpt]});
 for(const body of [{...input,processingConsent:false},{...input,uploads:[]},{...input,excerpts:[{...excerpt,fileName:'full.pdf'}]},{...input,excerpts:[{...excerpt,text:'a'.repeat(401)}]},{...input,excerpts:Array(5).fill(excerpt)}])assert.throws(()=>parseChatAttachmentPreview(body));
 const ctx=previewContextFromExcerpts([excerpt]);assert.equal(ctx[0].text,excerpt.text);
 assert.deepEqual(readChatAttachmentAnswer({answer:'Réponse [source:0]',references:[{id:'attachment:0',version:1,kind:'source',quote:excerpt.text}]},[excerpt]).excerpts,[{index:0,quote:excerpt.text}]);
 for(const ref of [{id:'different-dossier',quote:excerpt.text},{id:'attachment:0',quote:'Une réponse non présente dans les sources.'}])
   assert.deepEqual(readChatAttachmentAnswer({answer:'invention',references:[{kind:'source',version:1,...ref}],revision:{secret:'must not return'}},[excerpt]).excerpts,[]);
});
test('signed attachment reading only sends excerpts; it reserves existing quota but persists no draft, uploads or history',async()=>{
 const env=process.env.TACIVORA_AI_ENABLED;process.env.TACIVORA_AI_ENABLED='true';
 const tenant='fixture',client='fic-dossier';let version=1,changeDuring=false,modelCalls=0,appWrites=0,quota=0;
 const user={tenant,id:'fake-contributor',role:'contributor',access:[client]};
 const store={get:async(id,kind)=>kind==='clients'&&id===client?{id,tenant,version,dataScope:'fictional'}:null,
  list:async kind=>kind==='ai-settings'?[{enabled:true}]:[],
  put:async()=>{appWrites++;throw Error('Unexpected app write');}};
 const routes=new Map(),app=new Proxy({}, {get:(_,m)=>(path,fn)=>routes.set(m+':'+path,fn)});
 registerAiRoutes(app,{tenantWork:(_id,fn)=>fn({query:async sql=>{if(sql.startsWith('insert'))quota++;return {rows:[]};}},store,user),contextModel:async options=>{
   modelCalls++;assert.equal(options.question,input.question);assert.equal(options.editable,false);assert.deepEqual(options.items,previewContextFromExcerpts([excerpt]));
   if(changeDuring)version++;
   return {answer:'Passage choisi [source:0]',references:[{id:'attachment:0',version:1,kind:'source',quote:excerpt.text}],revision:{secret:'not returned'}};
 }});
 const route=routes.get('post:/api/clients/:id/chat-attachment-preview'),req={accountId:user.id,params:{id:client},body:input};
 let res;const json=x=>{res=x;};
 try{
  await assert.rejects(route({...req,params:{id:'other-dossier'}},{json}),{status:404});assert.equal(modelCalls,0);
  await route(req,{json});assert.ok(res.answer.includes('Passage choisi'));assert.equal('revision' in res,false);
  assert.equal(appWrites,0);assert.ok(quota>0);changeDuring=true;
  await assert.rejects(route(req,{json}),{status:409});assert.equal(appWrites,0);
 }finally{if(env===undefined)delete process.env.TACIVORA_AI_ENABLED;else process.env.TACIVORA_AI_ENABLED=env;}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../server/app.mjs';
import {createStore} from '../server/store.mjs';
import {cardBody,plainCardDocument} from '../shared/card-content.mjs';

test('les ressources et le texte canonique restent isolés du balisage de la fiche',()=>{
  const document=plainCardDocument('Julie vérifie la GED.');
  document.content[0].content[0].marks=[{type:'bold',attrs:{target:'discarded'}}];
  const body=cardBody({}, {content:'Julie vérifie la GED.',richContent:document});
  assert.deepEqual(body.richContent.content[0].content[0].marks,[{type:'bold'}]);
  assert.deepEqual(cardBody(body,{content:body.content}),body);
  assert.equal(cardBody(body,{content:'Autre texte'}).richContent,null);
  assert.throws(()=>cardBody({}, {content:'Autre texte',richContent:document}),{status:400});
  assert.throws(()=>cardBody({}, {content:'Test',richContent:{type:'doc',content:[{type:'image',attrs:{src:'https://example.invalid'}}]}}),{status:400});
});

test('les annotations versionnées et la mise en forme persistent, avec contrôle des accès',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'tacivora-knowledge-'));
  const filename=join(folder,'fixture.sqlite');
  let store=createStore(filename);
  let instance=createApp(store).listen(0,'127.0.0.1');
  await once(instance,'listening');
  const base='http://127.0.0.1:'+instance.address().port+'/api';
  async function request(path,{method='GET',body,cookie}={}){
    const response=await fetch(base+path,{method,headers:{
      ...(cookie?{Cookie:cookie}:{}), ...(body?{'Content-Type':'application/json'}:{}),
    },body:body?JSON.stringify(body):undefined});
    return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
  }
  async function session(persona){return (await request('/demo',{method:'POST',body:{persona}})).cookie}
  const admin=await session('user-lea');
  const reader=await session('user-thomas');
  const contributor=await session('user-camille');
  const source=store.list('sources','demo-conseil').find(s=>s.client==='client-atelier'&&s.text?.length>=20&&!s.deleted);
  const path='/sources/'+source.id+'/passages';
  const draft={start:0,end:18,sourceVersion:source.version,note:'Vérifier avec le responsable',tags:['TVA','tva','Collecte']};
  try{
    assert.equal((await request(path)).status,401);
    assert.equal((await request(path,{cookie:reader})).status,403);
    assert.equal((await request(path,{method:'POST',body:draft,cookie:reader})).status,403);
    assert.equal((await request(path,{method:'POST',body:{...draft,end:source.text.length+1},cookie:admin})).status,400);
    const created=await request(path,{method:'POST',body:draft,cookie:admin});
    assert.equal(created.status,200);
    const passage=created.body;
    assert.equal(passage.excerpt,source.text.slice(0,18));
    assert.deepEqual(passage.tags,['tva','Collecte']);
    assert.equal((await request(path,{method:'POST',body:draft,cookie:admin})).body.id,passage.id);
    const editPath='/source-passages/'+passage.id;
    const edit={version:passage.version,note:'Échéance confirmée',tags:['Collecte'],theme:'Contrôle'};
    assert.equal((await request(editPath,{method:'PATCH',body:edit,cookie:contributor})).status,403);
    const edited=await request(editPath,{method:'PATCH',body:edit,cookie:admin});
    assert.equal(edited.body.version,passage.version+1);
    assert.equal(edited.body.theme,'Contrôle');
    assert.deepEqual(edited.body.tags,['Collecte']);
    assert.equal((await request(editPath,{method:'PATCH',body:edit,cookie:admin})).status,409);
    assert.equal((await request('/clients/client-atelier/source-passages',{cookie:admin})).body[0].note,edit.note);
    const newer=await request('/sources/'+source.id+'/content',{method:'PATCH',cookie:admin,body:{
      version:source.version, content:'La source fictive a été mise à jour pour les tests.',
    }});
    assert.equal(newer.status,200);
    const historical=(await request(path,{cookie:admin})).body[0];
    assert.equal(historical.current,false);
    assert.equal(historical.excerpt,null);
    assert.equal((await request(path,{method:'POST',body:draft,cookie:admin})).status,409);
    const card=store.list('cards','demo-conseil').find(item=>item.client==='client-atelier');
    const content='Vérifier la liste des pièces';
    const document=plainCardDocument(content);
    document.content[0].type='heading';
    document.content[0].attrs={level:2};
    const cardResponse=await request('/cards/'+card.id,{method:'PATCH',cookie:admin,body:{
      title:card.title,content,richContent:document,version:card.version,
    }});
    assert.equal(cardResponse.status,200);
    assert.equal(cardResponse.body.status,'draft');
    await new Promise(resolve=>instance.close(resolve));
    instance=null;
    store.close();
    store=createStore(filename);
    assert.equal(store.get(passage.id,'source-passages').note,edit.note);
    assert.equal(store.get(card.id,'cards').content,content);
    assert.equal(store.get(card.id,'cards').richContent.content[0].type,'heading');
  }finally{
    if(instance)await new Promise(resolve=>instance.close(resolve));
    store.close();
    await Promise.all(['','-wal','-shm'].map(suffix=>unlink(filename+suffix).catch(error=>{if(error.code!=='ENOENT')throw error})));
    await rmdir(folder);
  }
});

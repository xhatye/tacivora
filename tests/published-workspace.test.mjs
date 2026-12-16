import test from 'node:test';
import assert from 'node:assert/strict';
import {resetLegacyWorkspaceStart} from '../src/workspace-rollback-preferences.ts';
import {INTERVIEW_TEMPLATES,templateId} from '../src/workflow-model.ts';

test('rollback resets legacy start/sidebar settings once and preserves subsequent choices',()=>{
 const key='tacivora:workspace-home',side='tacivora:hide-sidebar';
 const prefs=new Map([[key,'assistant'],[side,'1'],['tacivora:workspace-theme','dark']]);
 const storage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v)};
 resetLegacyWorkspaceStart(storage,key);
 assert.equal(prefs.get(key),'dashboard');
 assert.equal(prefs.get(side),'0');
 assert.equal(prefs.get('tacivora:workspace-theme'),'dark');
 prefs.set(key,'vat');prefs.set(side,'1');
 resetLegacyWorkspaceStart(storage,key);
 assert.equal(prefs.get(key),'vat');assert.equal(prefs.get(side),'1');
});
test('workspace keeps the five interview templates in the published release',()=>{
 assert.deepEqual(Object.keys(INTERVIEW_TEMPLATES),['general','vat','revision','closing','collection']);
 assert.equal(templateId('closing'),'closing');
 assert.equal(INTERVIEW_TEMPLATES.closing.version,1);
 assert.equal(INTERVIEW_TEMPLATES.closing.questions.length,6);
 assert.throws(()=>templateId('einvoice'),{status:400});
});

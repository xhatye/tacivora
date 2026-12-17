import test from 'node:test';
import assert from 'node:assert/strict';
import {checkHandoverProposalRequest,requireApprovedHandoverNote,handoverActionExcerpts,narrowHandoverActionProposal,checkHandoverApplyRequest} from '../shared/guided-handover-actions.mjs';

const content='Rapprocher les deux factures fournisseurs.\nNe pas transmettre le dossier complet.';
const note={id:'approved-note',version:2,tenant:'A',client:'dossier-A',status:'published',handoverIntakeHash:'original',content};
const scope={noteId:note.id,version:note.version,tenant:note.tenant,client:note.client};
const input={noteId:note.id,version:note.version,processingConsent:true,selections:[{start:0,end:41}]};
const ref={kind:'card',id:note.id,version:note.version,quote:content.slice(0,41)};
const apply={noteId:note.id,version:note.version,requestId:'42124a6f-acbf-3893-d38c-202459b21c98',ownerId:'member-A',campaignId:'current',confirmed:true,tasks:[{title:'Rapprocher les factures',evidence:ref}]};

test('proposal only sends exact selected UTF-16 passages',()=>{
 const valid=checkHandoverProposalRequest(input);
 const chosen=handoverActionExcerpts(requireApprovedHandoverNote(note,scope),valid.selections);
 assert.equal(chosen.length,1);assert.equal(chosen[0].text,ref.quote);assert.ok(!JSON.stringify(chosen).includes('dossier complet'));
 assert.throws(()=>checkHandoverProposalRequest({...input,processingConsent:false}));
 assert.throws(()=>checkHandoverProposalRequest({...input,question:'extra file'}));
 assert.throws(()=>checkHandoverProposalRequest({...input,selections:[{start:0,end:41},{start:12,end:50}]}),/chevaucher/);
 assert.throws(()=>handoverActionExcerpts(note,[{start:5,end:999}]),/changé/);
});
test('unpublished, outdated, foreign or already invalidated notes cannot be source',()=>{
 for(const delta of [{status:'draft'},{version:1},{tenant:'B'},{client:'dossier-B'},{handoverIntakeHash:undefined},{invalidated:true}])
  assert.throws(()=>requireApprovedHandoverNote({...note,...delta},scope),e=>e.status===409);
});
test('result is task-only and every proof belongs to chosen text',()=>{
 const chosen=handoverActionExcerpts(note,input.selections);
 const formatted=narrowHandoverActionProposal({summary:'À reprendre',tasks:[apply.tasks[0],apply.tasks[0]],other:['ignored']},chosen);
 assert.deepEqual(formatted,{summary:'À reprendre',tasks:apply.tasks});
 assert.throws(()=>narrowHandoverActionProposal({summary:'x',tasks:[{...apply.tasks[0],evidence:{...ref,quote:'Ne pas transmettre le dossier complet.'}}]},chosen),e=>e.status===422);
 assert.throws(()=>narrowHandoverActionProposal({summary:'x',tasks:[{...apply.tasks[0],evidence:{...ref,id:'another-note'}}]},chosen));
});
test('application is explicit, never creates passations, and cannot widen evidence',()=>{
 assert.equal(checkHandoverApplyRequest(apply).create,false);
 assert.throws(()=>checkHandoverApplyRequest({...apply,confirmed:false}));
 assert.throws(()=>checkHandoverApplyRequest({...apply,create:true}));
 assert.throws(()=>checkHandoverApplyRequest({...apply,tasks:[{...apply.tasks[0],due:'2026-12-19'}]}));
 assert.throws(()=>checkHandoverApplyRequest({...apply,tasks:[{...apply.tasks[0],evidence:{...ref,version:1}}]}));
});

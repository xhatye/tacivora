import test from 'node:test';import assert from 'node:assert/strict';import{validateFollowups}from'../server/grounded-ai.mjs';import{validateAudio,validateTranscript}from'../server/voice-input.mjs';
export function fakeWav(seconds=0.1){const b=Buffer.alloc(44+seconds*32000);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40);return b}
test('IA : questions complémentaires avec preuves exactes uniquement',()=>{const items=[{id:'s',text:'Julie collecte les pièces du dossier chaque vendredi.'}];const valid={questions:[{category:'context',question:'Qui remplace Julie en son absence ?',evidence:[{id:'s',quote:items[0].text}]}]};assert.equal(validateFollowups(valid,items).questions.length,1);assert.throws(()=>validateFollowups({questions:[{...valid.questions[0],evidence:[{id:'foreign',quote:items[0].text}]}]},items));assert.throws(()=>validateFollowups({questions:Array(7).fill(valid.questions[0])},items))});
test('audio : consentement, format WAV strict, taille et texte à relire',()=>{const b=fakeWav();assert.equal(validateAudio({audioConsent:true,audio:b.toString('base64')}).length,b.length);assert.throws(()=>validateAudio({audioConsent:false,audio:b.toString('base64')}));b.writeUInt32LE(48000,24);assert.throws(()=>validateAudio({audioConsent:true,audio:b.toString('base64')}));assert.throws(()=>validateAudio({audioConsent:true,audio:Buffer.alloc(700000).toString('base64')}));assert.throws(()=>validateTranscript({transcript:''}));assert.equal(validateTranscript({transcript:' Vérifier les pièces. '}).transcript,'Vérifier les pièces.')});

test('audio : accepte un WAV de 30 secondes et rejette un extrait plus long',()=>{
  const exact=fakeWav(30);
  assert.deepEqual(validateAudio({audioConsent:true,audio:exact.toString('base64')}),exact);
  const tooLong=fakeWav(30.1);
  assert.throws(()=>validateAudio({audioConsent:true,audio:tooLong.toString('base64')}),/30 secondes/);
});

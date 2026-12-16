import test from 'node:test';
import assert from 'node:assert/strict';
import {INTERVIEW_ANSWER_LIMIT,withConfirmation} from '../src/interview-answer.ts';

const note = 'À confirmer avec le chef de mission.';

test('À confirmer : conserve le libellé habituel sur une réponse vide',()=>{
  assert.equal(withConfirmation(''),note);
});

test('À confirmer : conserve chaque caractère du brouillon et ajoute une seule mention',()=>{
  const text = '  Voir Chloé le jeudi.\n\n📁 Dossier de janvier.  ';
  const marked = withConfirmation(text);
  assert.equal(marked,text+'\n\n'+note);
  assert.equal(withConfirmation(marked),marked);
  assert.equal(withConfirmation(note),note);
  assert.equal(withConfirmation(marked+'\nSuite.'),marked+'\nSuite.');
});

test('À confirmer : respecte la limite du champ sans jamais tronquer',()=>{
  assert.equal(INTERVIEW_ANSWER_LIMIT,10_000);
  const exact = 'x'.repeat(INTERVIEW_ANSWER_LIMIT-note.length-2);
  assert.equal(withConfirmation(exact),exact+'\n\n'+note);
  assert.equal(withConfirmation(exact+'y'),null);
  assert.equal(withConfirmation('x'.repeat(INTERVIEW_ANSWER_LIMIT)),null);
});

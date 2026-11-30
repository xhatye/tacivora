import {BLOCKS} from './types.ts';

export const INSTRUCTION_LIMIT = 10_000;
export const INSTRUCTION_TITLE_LIMIT = 110;
export const INSTRUCTION_ACTION_LIMIT = 300;
export const instructionCategories = BLOCKS.map(block => block.key);

export type InstructionSuggestion = {title:string; category:string; action:string};

export function suggestInstruction(content:string):InstructionSuggestion {
  const sentences = content.trim().split(/(?<=[.!?;])\s+|\n+/u).filter(Boolean);
  const first = (sentences[0] || '').trim().replace(/[.!?;]+$/u, '').replace(/\s+/gu, ' ');
  const shortTitle = first.slice(0, INSTRUCTION_TITLE_LIMIT - 1).replace(/\s+\S*$/u, '');
  const title = first.length <= INSTRUCTION_TITLE_LIMIT ? first : (shortTitle || first.slice(0, INSTRUCTION_TITLE_LIMIT - 1)) + '…';
  const action = sentences.map(sentence => sentence.trim()).find(sentence =>
    sentence.length <= INSTRUCTION_ACTION_LIMIT &&
    /^(?:vérifi(?:ez|er)|confirm(?:ez|er)|relanc(?:ez|er)|réclam(?:ez|er)|demand(?:ez|er)|contrôl(?:ez|er)|envoy(?:ez|er)|complét(?:ez|er)|prépar(?:ez|er)|ouvr(?:ez|ir)|contact(?:ez|er)|rapproch(?:ez|er))\b/iu.test(sentence)
  ) || '';
  const category = /\b(?:sauf|exception|uniquement|particularité)\b/iu.test(content) ? 'specifics'
    : /\b(?:chaque|tous les|toutes les|hebdomadaire|mensuel)\b/iu.test(content) ? 'cycle'
    : /\b(?:vérifi\p{L}*|contrôl\p{L}*|rapproch\p{L}*)\b/iu.test(content) ? 'controls'
    : /\b(?:en attente|manquant|à confirmer|en cours)\b/iu.test(content) ? 'ongoing'
    : action ? 'handover' : 'context';
  return {title,category,action};
}

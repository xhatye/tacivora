const children = {
  doc: ['paragraph', 'heading', 'bulletList', 'orderedList', 'blockquote'],
  paragraph: ['text', 'hardBreak'],
  heading: ['text', 'hardBreak'],
  bulletList: ['listItem'],
  orderedList: ['listItem'],
  listItem: ['paragraph', 'bulletList', 'orderedList', 'blockquote'],
  blockquote: ['paragraph', 'heading', 'bulletList', 'orderedList', 'blockquote'],
};
const cardLimit = 10000;

function invalidCard() {
  throw Object.assign(new Error('La mise en forme de la fiche est invalide ou trop longue.'), {status: 400});
}

export function normalizeCardDocument(document) {
  let nodes = 0;
  let characters = 0;
  function visit(node, parent, depth) {
    if (!node || typeof node !== 'object' || ++nodes > 2400 || depth > 16) invalidCard();
    const {type} = node;
    if (parent ? !children[parent].includes(type) : type !== 'doc') invalidCard();
    if (type === 'text') {
      if (typeof node.text !== 'string' || !node.text.length) invalidCard();
      characters += node.text.length;
      if (characters > cardLimit) invalidCard();
      const marks = node.marks ?? [];
      if (!Array.isArray(marks) || marks.length > 2 || marks.some(mark => !['bold', 'italic'].includes(mark?.type))) invalidCard();
      return {type, text: node.text, ...(marks.length ? {marks: marks.map(({type}) => ({type}))} : {})};
    }
    if (type === 'hardBreak') return {type};
    const content = node.content ?? [];
    if (!Array.isArray(content) || content.length > 2400) invalidCard();
    if (type === 'listItem' && content[0]?.type !== 'paragraph') invalidCard();
    const normalized = {type, content: content.map(child => visit(child, type, depth + 1))};
    if (type === 'heading') normalized.attrs = {level: node.attrs?.level === 3 ? 3 : 2};
    if (type === 'orderedList') {
      const start = node.attrs?.start;
      normalized.attrs = {start: Number.isInteger(start) && start > 0 && start < 10000 ? start : 1};
    }
    return normalized;
  }
  return visit(document, null, 0);
}

export function plainCardDocument(text) {
  return {type: 'doc', content: text.split('\n').map(line => ({
    type: 'paragraph', content: line ? [{type: 'text', text: line}] : [],
  }))};
}

export function richCardText(node) {
  if (node.type === 'text') return node.text;
  if (node.type === 'hardBreak') return '\n';
  const separator = node.type === 'paragraph' || node.type === 'heading' ? '' : '\n';
  return (node.content ?? []).map(richCardText).join(separator);
}

export function cardBody(previous, body) {
  const {content: draft, richContent} = body;
  if (typeof draft !== 'string' || draft.length > cardLimit || !draft.trim()) invalidCard();
  const content = draft.trim();
  if (richContent === undefined) {
    return {content, richContent: content === previous.content ? previous.richContent ?? null : null};
  }
  if (richContent === null) return {content, richContent: null};
  const document = normalizeCardDocument(richContent);
  if (richCardText(document).trim() !== content) invalidCard();
  return {content, richContent: document};
}

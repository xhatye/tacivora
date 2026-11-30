import {Fragment, type ReactNode} from 'react';
import type {RichCardNode} from '../shared/card-content.mjs';
import type {Card} from './types';
import './card-rich-text.css';

function RichNode({node}: {node: RichCardNode}) {
  const content = node.content?.map((child, index) => <RichNode key={index} node={child}/>);
  switch (node.type) {
    case 'doc': return <>{content}</>;
    case 'paragraph': return <p>{content?.length ? content : <br/>}</p>;
    case 'heading': return node.attrs?.level === 3 ? <h4>{content}</h4> : <h3>{content}</h3>;
    case 'blockquote': return <blockquote>{content}</blockquote>;
    case 'bulletList': return <ul>{content}</ul>;
    case 'orderedList': return <ol start={node.attrs?.start ?? 1}>{content}</ol>;
    case 'listItem': return <li>{content}</li>;
    case 'hardBreak': return <br/>;
    case 'text': return <Fragment>{(node.marks ?? []).reduce<ReactNode>((child, mark) => {
      if (mark.type === 'bold') return <strong>{child}</strong>;
      if (mark.type === 'italic') return <em>{child}</em>;
      return child;
    }, node.text)}</Fragment>;
    default: return null;
  }
}

export default function CardRichContent({card}: {card: Pick<Card,'content'|'richContent'>}) {
  return <div className={'card-content'+(card.richContent?' card-rich-content':'')}>
    {card.richContent ? <RichNode node={card.richContent}/> : card.content}
  </div>;
}

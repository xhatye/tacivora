import {Fragment,type ReactNode} from 'react';
import './chat-answer.css';

export type AnswerSource={index:number;label:string;open:()=>void};
// Render a deliberately small text format as React nodes, never HTML from the model.
export default function ChatAnswer({text,sources=[]}:{text:string;sources?:AnswerSource[]}){
 function inline(value:string):ReactNode[]{
  return value.split(/(\*\*[^*]+\*\*|`[^`]+`|\[source:\s*\d+(?:\s*,\s*\d+)*\s*\])/g).map((part,i)=>{
   const match=part.match(/^\[source:\s*(\d+(?:\s*,\s*\d+)*)\s*\]$/);
   if(match)return <Fragment key={i}>{[...new Set(match[1].split(',').map(Number))].map(index=>{const source=sources.find(item=>item.index===index);return source?<button key={index} type="button" className="answer-source" title={source.label} aria-label={'Ouvrir la source : '+source.label} onClick={source.open}>{source.index+1}</button>:null})}</Fragment>;
   if(part.startsWith('**')&&part.endsWith('**'))return <strong key={i}>{part.slice(2,-2)}</strong>;
   if(part.startsWith('`')&&part.endsWith('`'))return <code key={i}>{part.slice(1,-1)}</code>;
   return <Fragment key={i}>{part}</Fragment>;
  });
 }
 const lines=text.replace(/\r\n/g,'\n').split('\n'),blocks:ReactNode[]=[];
 for(let i=0;i<lines.length;){
  const line=lines[i].trim();if(!line){i++;continue}
  const heading=line.match(/^#{1,6}\s+(.+)$/);
  if(heading){blocks.push(<h3 key={i}>{inline(heading[1])}</h3>);i++;continue}
  if(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/.test(line)){
   const start=i,ordered=/^\d+[.)]/.test(line),items:ReactNode[]=[];
   while(i<lines.length){const match=lines[i].trim().match(ordered?/^\d+[.)]\s+(.+)$/:/^[-*+]\s+(.+)$/);if(!match)break;items.push(<li key={i}>{inline(match[1])}</li>);i++}
   blocks.push(ordered?<ol key={start}>{items}</ol>:<ul key={start}>{items}</ul>);continue;
  }
  const start=i,paragraph:string[]=[lines[i++]];
  while(i<lines.length&&lines[i].trim()&&!/^\s*(?:#{1,6}\s|[-*+]\s|\d+[.)]\s)/.test(lines[i]))paragraph.push(lines[i++]);
  blocks.push(<p key={start}>{paragraph.map((part,index)=><Fragment key={index}>{index>0&&<br/>}{inline(part)}</Fragment>)}</p>);
 }
 return <div className="answer-text chat-answer" data-aui-quote-selectable="">{blocks}</div>;
}

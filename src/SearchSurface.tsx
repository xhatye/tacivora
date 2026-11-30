import {useEffect,useId,useState,type KeyboardEvent,type ReactNode} from 'react';
import './home-search.css';

const glyphs='·0/123%+7:∆47>';
const glyphRows=[3,13].map(offset=>Array.from({length:13},(_,row)=>
  Array.from({length:20},(_,column)=>glyphs[(column*7+row*11+(row+2)*column+offset)%glyphs.length]).join(' '),
));

export function useSearchExample(examples:readonly string[],paused:boolean){
  const [example,setExample]=useState<{current:number;previous?:number}>({current:0});
  useEffect(()=>{
    if(paused)return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const timer=window.setInterval(()=>{
      if(!motion.matches&&!document.hidden)setExample(({current})=>({
        current:(current+1)%examples.length,previous:current,
      }));
    },6000);
    return()=>window.clearInterval(timer);
  },[examples,paused]);
  useEffect(()=>{
    if(example.previous===undefined)return;
    const timer=window.setTimeout(()=>setExample(({current})=>({current})),400);
    return()=>window.clearTimeout(timer);
  },[example]);
  return {
    current:examples[example.current],
    previous:example.previous===undefined?undefined:examples[example.previous],
  };
}

export function focusSearchSuggestion(event:KeyboardEvent,input:HTMLTextAreaElement|null,list:HTMLUListElement|null){
  if(!list||event.shiftKey||event.nativeEvent.isComposing||!['ArrowDown','ArrowUp'].includes(event.key))return;
  const controls=Array.from(list.querySelectorAll('button'));
  const active=controls.findIndex(button=>button===document.activeElement);
  if(event.target===input?input?.value.includes('\n'):active<0)return;
  if(!controls.length)return;
  event.preventDefault();
  const index=active+(event.key==='ArrowDown'?1:-1);
  const target=active<0&&event.key==='ArrowUp'?controls.at(-1):index>=0&&index<controls.length?controls[index]:input;
  target?.focus({preventScroll:target===input});
}

export default function SearchSurface({title,description,image,children,className=''}:{title:string;description:string;image:string;children:ReactNode;className?:string}){
  const titleId=useId();
  return <section className={'home-search '+className} aria-labelledby={titleId} onPointerMove={event=>{
    if(event.pointerType!=='mouse')return;
    const bounds=event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--search-x',event.clientX-bounds.left+'px');
    event.currentTarget.style.setProperty('--search-y',event.clientY-bounds.top+'px');
  }}>
    <div aria-hidden="true" className="home-search-pattern">
      {glyphRows.map((rows,side)=><div className="home-search-glyphs" key={side}>
        {rows.map((row,index)=><span key={index}>{row}</span>)}
      </div>)}
    </div>
    <div className="home-search-inner">
      <header className="home-search-greeting">
        <h1 id={titleId}><img src={image} width={36} height={36} alt=""/>{title}</h1>
        <p>{description}</p>
      </header>
      {children}
    </div>
  </section>;
}

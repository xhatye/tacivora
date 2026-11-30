import {useRef,useState,type ReactNode} from 'react';
import {DndContext, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors} from '@dnd-kit/core';
import {GripVertical} from 'lucide-react';
import type {SourcePassage, User} from './types';

type Theme = {id: string; label: string};
type OpenSource = (id: string, passageId?: string) => void;
const untagged={id:'',label:'Sans étiquette'};
const themeKey=(tag:string)=>tag.toLocaleLowerCase('fr');
const primaryTheme=(passage:SourcePassage)=>themeKey(passage.theme??passage.tags[0]??'');

function PassageTile({passage,themes,editable,saving,onSource,move}: {
  passage:SourcePassage; themes:Theme[]; editable:boolean; saving:boolean; onSource:OpenSource; move:(passage:SourcePassage,theme:string)=>void;
}){
  const {setNodeRef,attributes,listeners,transform,isDragging}=useDraggable({id:passage.id,disabled:!editable||saving});
  return <li ref={setNodeRef} data-dragging={isDragging} style={transform?{transform:`translate3d(${transform.x}px, ${transform.y}px, 0)`}:undefined}>
    <div className="passage-tile-head">
      <button type="button" className="text-button passage-link" onClick={()=>onSource(passage.sourceId,passage.id)}>{passage.sourceName}</button>
      {editable&&themes.length>0&&<button type="button" className="icon-button passage-grip" {...attributes} {...listeners}
        tabIndex={-1} aria-label="Glisser vers un autre thème" title="Glisser vers un autre thème"><GripVertical size={16}/></button>}
    </div>
    <blockquote>{passage.excerpt}</blockquote>
    {passage.note&&<p>{passage.note}</p>}
    {editable&&themes.length>0&&<select value={primaryTheme(passage)} disabled={saving} aria-label={'Thème principal de '+passage.sourceName}
      onChange={event=>move(passage,event.target.value)}>
      {!primaryTheme(passage)&&<option value="" disabled>Sans étiquette</option>}
      {themes.map(theme=><option key={theme.id} value={theme.id}>{theme.label}</option>)}
    </select>}
  </li>;
}

function ThemeColumn({theme,entries,children}: {theme:Theme; entries:SourcePassage[]; children:ReactNode}){
  const {setNodeRef,isOver}=useDroppable({id:'theme:'+theme.id,disabled:!theme.id});
  return <section className="passage-theme" ref={setNodeRef} data-over={isOver} aria-label={theme.label}>
    <h4>{theme.label} <small>{entries.length}</small></h4>
    <ul className="source-passage-list">{children}</ul>
  </section>;
}

export default function PassageBoard({entries,user,onSource,mutate}: {
  entries: SourcePassage[]; user: User; onSource: OpenSource;
  mutate: (path:string,method:string,body?:unknown,message?:string)=>Promise<unknown>;
}){
  const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:6}}));
  const moving=useRef(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const themes=[...new Map(entries.flatMap(passage=>(passage.theme?[passage.theme,...passage.tags]:passage.tags)
    .map(tag=>[themeKey(tag),{id:themeKey(tag),label:tag}] as const))).values()]
    .sort((a,b)=>a.label.localeCompare(b.label,'fr'));
  const columns=entries.some(passage=>!primaryTheme(passage))?[untagged,...themes]:themes;
  const canMove=(passage:SourcePassage)=>user.role!=='contributor'||user.id===passage.authorId;

  async function move(passage:SourcePassage,themeId:string){
    const theme=themes.find(option=>option.id===themeId);
    if(moving.current||!canMove(passage)||!theme||primaryTheme(passage)===theme.id)return;
    moving.current=true;
    setSaving(true);
    setError('');
    try{
      await mutate('/source-passages/'+passage.id,'PATCH',{version:passage.version,note:passage.note,tags:passage.tags,theme:theme.label},'Thème du passage enregistré.');
    }catch(error){
      setError((error as Error).message);
    }finally{
      moving.current=false;
      setSaving(false);
    }
  }

  if(!entries.length)return <p className="muted">Aucun passage annoté dans les versions actuelles.</p>;
  return <>
    {error&&<p role="alert" className="form-error">{error}</p>}
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={({active,over})=>{
      const passage=entries.find(item=>item.id===active.id);
      if(passage&&over)void move(passage,String(over.id).slice('theme:'.length));
    }}>
      <div className="passage-board" aria-label="Tableau des thèmes">
        {columns.map(theme=>{
          const subjects=entries.filter(passage=>primaryTheme(passage)===theme.id);
          return <ThemeColumn key={theme.id} theme={theme} entries={subjects}>{subjects.map(passage=><PassageTile key={passage.id}
            passage={passage} themes={themes} editable={canMove(passage)} saving={saving} onSource={onSource}
            move={(entry,id)=>void move(entry,id)}/>)}</ThemeColumn>;
        })}
      </div>
    </DndContext>
  </>;
}

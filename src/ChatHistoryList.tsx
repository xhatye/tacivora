import {useId,useState} from 'react';
import {Archive,ArchiveRestore,Building2,FolderInput,MoreHorizontal,Pencil,Pin,PinOff,Trash2} from 'lucide-react';
import type {HistoryChat,ChatSettings} from './chat-history';
import {workbenchDate} from './chat-workspace';
import {WorkspaceIcon} from './WorkspaceIcons';
import type {Client} from './types';
import {Button,Modal} from './ui';
import './chat-history-list.css';

type Props={items:HistoryChat[];clients:Client[];selected:string|null;disabled:boolean;
  onSelect:(thread:HistoryChat)=>void;onChange:(thread:HistoryChat,patch:ChatSettings|'delete')=>boolean};

export default function ChatHistoryList({items,clients,selected,disabled,onSelect,onChange}:Props){
  const listId=useId();
  const [action,setAction]=useState<{kind:'rename'|'move'|'delete';thread:HistoryChat;value:string}|null>(null);
  const dossiers=new Map(clients.map(client=>[client.id,client]));
  return <>
    {items.map((thread,index)=>{
      const dossier=dossiers.get(thread.scope);
      const folder=thread.folder?dossiers.get(thread.folder):undefined;
      const menuId=listId+'-'+index;
      return <div key={thread.id} className="chat-history-item">
        <button type="button" className="chat-history-row" aria-current={thread.id===selected?'true':undefined}
          title={thread.title} disabled={disabled} onClick={()=>onSelect(thread)}>
          {dossier?<WorkspaceIcon clientId={dossier.id} size={16}/>:<Building2 size={16} aria-hidden="true"/>}
          <span><strong>{thread.title}</strong><small>{folder?'Classé dans '+folder.name:dossier?.name??'Tout le cabinet'}</small></span>
          {thread.pinned&&<Pin size={12} aria-label="Épinglé"/>}
          <time dateTime={thread.updated} title={new Date(thread.updated).toLocaleString('fr-FR')}>{workbenchDate(thread.updated)}</time>
        </button>
        <button type="button" className="chat-history-more-trigger" popoverTarget={menuId} disabled={disabled}
          aria-label={'Actions pour '+thread.title} title="Actions"><MoreHorizontal size={18}/></button>
        <div id={menuId} popover="auto" className="chat-history-popover" aria-label="Actions de la conversation"
          onToggle={event=>{
            if(!event.currentTarget.matches(':popover-open'))return;
            const menu=event.currentTarget,trigger=menu.previousElementSibling?.getBoundingClientRect();
            if(!trigger)return;
            menu.style.left=Math.max(8,Math.min(trigger.right-menu.offsetWidth,innerWidth-menu.offsetWidth-8))+'px';
            menu.style.top=(trigger.bottom+menu.offsetHeight+12<innerHeight?trigger.bottom+4:Math.max(8,trigger.top-menu.offsetHeight-4))+'px';
          }}>
          <button type="button" popoverTarget={menuId} popoverTargetAction="hide" disabled={thread.archived}
            onClick={()=>onChange(thread,{pinned:!thread.pinned})}>
            {thread.pinned?<PinOff size={15}/>:<Pin size={15}/>} {thread.pinned?'Désépingler':'Épingler'}
          </button>
          <button type="button" popoverTarget={menuId} popoverTargetAction="hide" onClick={()=>setAction({kind:'rename',thread,value:thread.title})}><Pencil size={15}/>Renommer</button>
          <button type="button" popoverTarget={menuId} popoverTargetAction="hide" onClick={()=>setAction({kind:'move',thread,value:thread.folder??''})}><FolderInput size={15}/>Déplacer</button>
          <button type="button" popoverTarget={menuId} popoverTargetAction="hide" onClick={()=>onChange(thread,thread.archived?{archived:false}:{archived:true,pinned:false})}>
            {thread.archived?<ArchiveRestore size={15}/>:<Archive size={15}/>} {thread.archived?'Restaurer':'Archiver'}
          </button>
          <button type="button" popoverTarget={menuId} popoverTargetAction="hide" className="chat-history-delete" onClick={()=>setAction({kind:'delete',thread,value:''})}><Trash2 size={15}/>Supprimer</button>
        </div>
      </div>;
    })}
    {action&&<Modal title={action.kind==='rename'?'Renommer le chat':action.kind==='move'?'Déplacer le chat':'Supprimer le chat'}
      onClose={()=>setAction(null)}>
      <form className="form-stack" onSubmit={event=>{
        event.preventDefault();
        const value=action.value.trim();
        if(action.kind==='rename'&&!value)return;
        if(onChange(action.thread,action.kind==='delete'?'delete':action.kind==='rename'?{title:value}:{folder:value||undefined}))setAction(null);
      }}>
        {action.kind==='rename'&&<label>Nom du chat<input autoComplete="off" data-modal-focus maxLength={100} required value={action.value}
          onChange={event=>setAction({...action,value:event.target.value})}/></label>}
        {action.kind==='move'&&<>
          <label>Classer dans<select data-modal-focus value={action.value} onChange={event=>setAction({...action,value:event.target.value})}>
            <option value="">Historique général</option>
            {clients.map(client=><option key={client.id} value={client.id}>{client.name}</option>)}
          </select></label>
          <p className="muted">Ce classement est personnel. Le chat garde les sources et les droits de son dossier d’origine.</p>
        </>}
        {action.kind==='delete'&&<p>Supprimer « {action.thread.title} » de l’historique sur cet appareil ?</p>}
        <div className="modal-actions">
          <Button variant="secondary" onClick={()=>setAction(null)}>Annuler</Button>
          <Button type="submit" variant={action.kind==='delete'?'danger':''} disabled={action.kind==='rename'&&!action.value.trim()}>
            {action.kind==='delete'?'Supprimer le chat':action.kind==='rename'?'Enregistrer le nom':'Déplacer le chat'}
          </Button>
        </div>
      </form>
    </Modal>}
  </>;
}

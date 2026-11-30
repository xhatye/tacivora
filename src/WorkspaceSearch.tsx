import {useRef,useState} from 'react';
import {ArrowUpRight,FileText,FolderOpen,Search} from 'lucide-react';
import {Badge,Modal} from './ui';
import {normalizeSearch} from './workspace-search';
import type {Card,Client,State} from './types';

export default function WorkspaceSearch({data,onClose,onClient,onCard}: {
  data:State;onClose:()=>void;onClient:(client:Client)=>void;onCard:(card:Card)=>void;
}) {
  const [value,setValue] = useState('');
  const results = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const query = normalizeSearch(value);
  const matchedClients = data.clients.filter(client=>normalizeSearch(client.name+' '+client.reference).includes(query)).slice(0,6);
  const matchedCards = query ? data.cards.filter(card=>card.status!=='archived'&&
    normalizeSearch(card.title+' '+card.content+' '+card.author).includes(query)).slice(0,6) : [];
  const total = matchedClients.length+matchedCards.length;

  function shiftFocus(step:number) {
    const buttons = Array.from(results.current?.querySelectorAll<HTMLButtonElement>('button') || []);
    if (!buttons.length) return;
    const current = buttons.findIndex(button=>button===document.activeElement);
    const index = current<0&&step<0 ? buttons.length-1 : current+step;
    if (index<0||index>=buttons.length) input.current?.focus();
    else buttons[index].focus();
  }

  return <Modal title="Rechercher dans le cabinet" className="workspace-search-dialog" onClose={onClose}>
    <div className="desk-search" onKeyDown={event=>{
      if(event.key==='Escape'){event.preventDefault();onClose();}
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();shiftFocus(event.key==='ArrowDown'?1:-1);}
    }}>
      <label className="input-search global-search"><Search size={20}/>
        <input ref={input} type="search" data-modal-focus value={value} onChange={event=>setValue(event.target.value)}
          placeholder="Nom, référence ou consigne…" aria-label="Rechercher dans le cabinet" onKeyDown={event=>{
            if(event.key==='Enter'&&total){event.preventDefault();if(matchedClients[0])onClient(matchedClients[0]);else onCard(matchedCards[0]);}
          }}/>
      </label>
      <div className="desk-search-results" ref={results}>
        {!total&&<p role="status">Aucun résultat. Essayez un nom, une référence ou un autre mot.</p>}
        {matchedClients.length>0&&<section aria-label="Dossiers"><h3>Dossiers</h3>
          {matchedClients.map(client=><button type="button" key={client.id} onClick={()=>onClient(client)}>
            <span className="desk-icon"><FolderOpen size={17}/></span><span><strong>{client.name}</strong><small>{client.reference} · {client.sector}</small></span><ArrowUpRight size={16}/>
          </button>)}</section>}
        {matchedCards.length>0&&<section aria-label="Fiches"><h3>Fiches</h3>
          {matchedCards.map(card=><button type="button" key={card.id} onClick={()=>onCard(card)}>
            <span className="desk-icon" data-tone="violet"><FileText size={17}/></span><span><strong>{card.title}</strong>
              <small>{data.clients.find(client=>client.id===card.client)?.name || 'Cabinet'}</small></span><Badge status={card.invalidated?'invalidated':card.status}/>
          </button>)}</section>}
      </div>
    </div>
  </Modal>;
}

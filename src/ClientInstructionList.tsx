import {ChevronRight,FileText} from 'lucide-react';
import {Badge,dateFr} from './ui';
import {BLOCKS,type Card} from './types';

export default function ClientInstructionList({cards,onCard}:{cards:Card[];onCard:(card:Card)=>void}) {
  const sorted = [...cards].sort((a,b)=>b.updated.localeCompare(a.updated));
  const sections = [
    {label:'À relire',items:sorted.filter(card=>card.status!=='published'||card.invalidated)},
    {label:'Validées',items:sorted.filter(card=>card.status==='published'&&!card.invalidated)},
  ];
  if(!sorted.length)return <p className="dossier-consigne-empty">Aucune fiche dans ce dossier.</p>;

  return <div className="dossier-consignes">
    {sections.filter(section=>section.items.length>0).map(section=><section key={section.label} className="dossier-consigne-section">
      <h2>{section.label} <span>{section.items.length}</span></h2>
      <ul>
        {section.items.map(card=><li key={card.id}>
          <button type="button" className="dossier-consigne-row" onClick={()=>onCard(card)}>
            <FileText size={17} aria-hidden="true"/>
            <span className="dossier-consigne-copy">
              <strong>{card.title}</strong>
              <small>{BLOCKS.find(block=>block.key===card.category)?.name || 'Consigne'} · {card.author} · {dateFr(card.updated)}</small>
            </span>
            <Badge status={card.invalidated?'invalidated':card.status}/>
            <ChevronRight size={15} aria-hidden="true"/>
          </button>
        </li>)}
      </ul>
    </section>)}
  </div>;
}

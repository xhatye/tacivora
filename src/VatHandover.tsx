import {CalendarDays,FileCheck2,FileText} from 'lucide-react';
import DictationField from './DictationField';
import type {Card,HandoverPlan,VatHandover} from './types';
import {dateFr} from './ui';
import {vatDeadlineProposal,vatMissingDetails,vatStatus} from './workbench-model';

export const vatDocumentStatus = {expected:'Attendues',received:'Reçues',review:'À vérifier'} as const;

export const emptyVat:VatHandover={period:'',deadline:null,missingDocuments:'',lastCheck:'',cardId:null,completed:false};

export function VatSummary({plan,card,onCard}:{plan:HandoverPlan;card?:Card;onCard:(card:Card)=>void}){
 const vat=plan.vat;
 if(!vat)return null;
 const priority=vatStatus(plan);
 const missing=vatMissingDetails(plan,card);
 return <section className="tw-vat-summary" aria-label="Reprise TVA">
  <header><h3><CalendarDays size={15}/> Reprise TVA</h3><span className={'tw-vat-chip'+(priority?' priority':'')}>{vat.completed?'Traitée':priority?.label||'À suivre'}</span></header>
  <dl>
   <div><dt>Période</dt><dd>{vat.period||'À confirmer'}</dd></div>
   <div><dt>Échéance TVA</dt><dd>{vat.deadline?dateFr(vat.deadline):'À confirmer'}</dd></div>
   <div><dt>Pièces manquantes</dt><dd>{vat.missingDocuments||'Aucune signalée'}</dd></div>
   <div><dt>Dernier contrôle</dt><dd>{vat.lastCheck||'À renseigner'}{vat.lastCheckDate&&<small> · {dateFr(vat.lastCheckDate)}</small>}</dd></div>
  </dl>
  {!!missing.length&&<div className="tw-vat-missing">
   <strong>À compléter avant la reprise</strong>
   <ul>{missing.map(detail=><li key={detail}>{detail}</li>)}</ul>
  </div>}
  {card?<button className="tw-vat-source" onClick={()=>onCard(card)}><FileCheck2 size={16}/><span><strong>Ouvrir la fiche validée</strong><small>{card.title}</small></span></button>:vat.cardId?<p className="tw-vat-source-unavailable"><FileText size={15}/> La fiche associée doit être vérifiée avant consultation.</p>:null}
 </section>;
}

export function VatFields({vat,cards,onChange,clientId,voiceEnabled,disabled,children}:{children?:React.ReactNode;vat:VatHandover|null;cards:Card[];onChange:(value:VatHandover|null)=>void;clientId:string;voiceEnabled:boolean;disabled?:boolean}){
 const proposal=vat&&!vat.deadline?vatDeadlineProposal(cards.find(card=>card.id===vat.cardId)):null;
 return <div className="tw-vat-fields"><fieldset>
  <legend>Reprise TVA</legend>
  <label className="tw-vat-check"><input type="checkbox" checked={!!vat} onChange={event=>onChange(event.target.checked?{...emptyVat}:null)}/> Suivre la TVA pour ce dossier</label>
  {vat&&<>
   {children}
   <div className="tw-vat-field-row">
    <label>Période de TVA<input value={vat.period} maxLength={80} placeholder="Ex. novembre 2026" onChange={event=>onChange({...vat,period:event.target.value})}/></label>
    <label>Échéance TVA confirmée<input type="date" value={vat.deadline||''} onChange={event=>onChange({...vat,deadline:event.target.value||null})}/></label>
   </div>
   {proposal&&<div className="vd-field-proposal"><strong>Échéance trouvée dans la fiche validée</strong><q>{proposal.quote}</q><button type="button" onClick={()=>onChange({...vat,deadline:proposal.date})}>Reprendre cette date</button></div>}
   <label>État des pièces<select value={vat.documentStatus||''} onChange={event=>onChange({...vat,documentStatus:(event.target.value||null) as VatHandover['documentStatus']})}>
    <option value="">Non précisé</option>{Object.entries(vatDocumentStatus).map(([id,label])=><option value={id} key={id}>{label}</option>)}
   </select></label>
   <DictationField clientId={clientId} voiceEnabled={voiceEnabled} disabled={disabled} label="Pièces à suivre" rows={2} maxLength={1000} value={vat.missingDocuments} onValueChange={value=>onChange({...vat,missingDocuments:value})} placeholder="Ex. Facture du fournisseur et justificatif de l’avoir"/>
   <DictationField clientId={clientId} voiceEnabled={voiceEnabled} disabled={disabled} label="Dernier contrôle effectué" rows={2} maxLength={1000} value={vat.lastCheck} onValueChange={value=>onChange({...vat,lastCheck:value})} placeholder="Ex. Rapprochement des règlements avec les factures enregistrées"/>
   <DictationField clientId={clientId} voiceEnabled={voiceEnabled} disabled={disabled} label="Point de vigilance · facultatif" rows={2} maxLength={1000} value={vat.watchPoint||''} onValueChange={value=>onChange({...vat,watchPoint:value})}/>
   <label>Date du dernier contrôle <small>Facultatif</small><input type="date" value={vat.lastCheckDate||''} onChange={event=>onChange({...vat,lastCheckDate:event.target.value||null})}/></label>
   <label>Fiche validée à consulter<select value={vat.cardId||''} onChange={event=>onChange({...vat,cardId:event.target.value||null})}><option value="">Choisir plus tard</option>{vat.cardId&&!cards.some(card=>card.id===vat.cardId)&&<option value={vat.cardId}>Fiche associée à vérifier</option>}{cards.map(card=><option key={card.id} value={card.id}>{card.title}</option>)}</select></label>
   <label className="tw-vat-check"><input type="checkbox" checked={vat.completed} onChange={event=>onChange({...vat,completed:event.target.checked})}/> Action TVA de reprise traitée</label>
   <p className="muted">Le cabinet saisit l’échéance et les contrôles effectués.</p>
  </>}
 </fieldset></div>;
}

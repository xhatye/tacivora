import {useEffect, useRef, useState} from 'react';
import {ArrowRight, CalendarDays, Check, FileCheck2, FolderOpen, LayoutList, MousePointer2, Pause, Play} from 'lucide-react';
import {usePreviewMotion} from './usePreviewMotion';
import VatPortfolioShowcase from './VatPortfolioShowcase';
import './vat-preview.css';

export const VAT_DEMO_PATH = '/demo?parcours=tva';

const dossiers = [
  {name:'Atelier Lumière', deadline:'Vendredi', status:'Pièces manquantes', priority:true, missing:'Facture fournisseur et justificatif de l’avoir', check:'Règlements rapprochés avec les factures reçues', action:'Thomas relance Julie mardi.'},
  {name:'Studio Rivage', deadline:'Semaine suivante', status:'À suivre', priority:false, missing:'Aucune signalée', check:'Pièces de la période vérifiées', action:'Nora vérifie la liste avant la revue.'},
  {name:'Maison Orme', deadline:'À confirmer', status:'Échéance à confirmer', priority:true, missing:'Aucune signalée', check:'Liste des justificatifs reçus vérifiée', action:'Camille confirme la date avec le chef de mission.'},
];

export default function VatFeature() {
  const [selected, setSelected] = useState(dossiers[0]);
  const [priorityOnly, setPriorityOnly] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [taken, setTaken] = useState(false);
  const [playing, setPlaying] = useState(true);
  const windowRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const active = usePreviewMotion(windowRef, playing);
  const visible = priorityOnly ? dossiers.filter(dossier => dossier.priority) : dossiers;

  useEffect(() => {
    const frame = windowRef.current;
    const cursor = cursorRef.current;
    if (!active || !frame || !cursor) return;
    const steps = [
      {target:'priority', dwell:1250, apply:()=>setPriorityOnly(true)},
      {target:'check-date', dwell:1850, apply:()=>setSelected(dossiers[2])},
      {target:'missing-pieces', dwell:1550, apply:()=>setSelected(dossiers[0])},
      {target:'proof', dwell:2450, apply:()=>setProofOpen(true)},
      {target:'take-over', dwell:1600, apply:()=>setTaken(true)},
      {target:'all', dwell:1250, apply:()=>{setTaken(false);setProofOpen(false);setPriorityOnly(false);}},
    ];
    let timer: number;
    let highlight: Animation | undefined;
    setSelected(dossiers[0]);
    setPriorityOnly(false);
    setProofOpen(false);
    setTaken(false);

    const advance = (index: number) => {
      const step=steps[index];
      const button=frame.querySelector<HTMLElement>('[data-vat-step="'+step.target+'"]');
      if (!button) {
        timer=window.setTimeout(()=>advance((index+1)%steps.length),step.dwell);
        return;
      }
      const box=button.getBoundingClientRect();
      const bounds=frame.getBoundingClientRect();
      cursor.style.transform='translate('+(box.left-bounds.left+Math.min(box.width*.62,130))+'px,'+(box.top-bounds.top+box.height*.65)+'px)';
      cursor.dataset.visible='true';
      timer=window.setTimeout(()=>{
        step.apply();
        highlight?.cancel();
        highlight=button.animate([{boxShadow:'inset 0 0 0 2px #3677feaa'},{boxShadow:'inset 0 0 0 2px transparent'}],{duration:520,easing:'ease-out'});
        cursor.firstElementChild?.animate([{scale:'1'},{scale:'.77'},{scale:'1'}],{duration:270});
        timer=window.setTimeout(()=>advance((index+1)%steps.length),step.dwell);
      },580);
    };

    timer=window.setTimeout(()=>advance(0),850);
    return () => {
      window.clearTimeout(timer);
      highlight?.cancel();
      cursor.dataset.visible='false';
    };
  }, [active]);

  function chooseFilter(priority: boolean) {
    setPlaying(false);
    setPriorityOnly(priority);
    if (priority && !selected.priority) {
      setSelected(dossiers[0]);
      setProofOpen(false);
      setTaken(false);
    }
  }

  return (
    <section className="pv-vat-showcase pv-container" id="reprise-tva" aria-labelledby="pv-vat-title" data-section="reprise-tva">
      <header className="pv-vat-heading">
        <div>
          <h2 id="pv-vat-title">Reprenez un portefeuille TVA</h2>
          <p>Ouvrez un dossier prioritaire, vérifiez la consigne qui justifie la prochaine action, puis prenez le relais.</p>
        </div>
        <a className="pv-btn pv-dark" href={VAT_DEMO_PATH}>Faire une reprise guidée <ArrowRight size={16}/></a>
      </header>

      <div className="pv-vat-window" ref={windowRef} onFocusCapture={event=>{
        if (!(event.target as HTMLElement).closest('.pv-preview-toggle')) setPlaying(false);
      }}>
        <div className="pv-vat-chrome">
          <span className="pv-window-dots" aria-hidden="true"><i/><i/><i/></span>
          <span className="pv-vat-address">tacivora.com / espace du cabinet</span>
        </div>
        <div className="pv-vat-appbar">
          <span className="pv-vat-brand"><img src="/brand/tacivora-symbol.svg" alt=""/><strong>tacivora<span>.</span></strong></span>
          <span className="pv-vat-app-path">Cabinet Horizon <span aria-hidden="true">/</span> Passations</span>
          <span className="pv-vat-demo">Exemple fictif</span>
          <button className="pv-preview-toggle" type="button" aria-label={playing?'Mettre l’aperçu TVA en pause':'Relancer l’aperçu TVA'} onClick={()=>setPlaying(value=>!value)}>
            {playing?<Pause size={14} aria-hidden="true"/>:<Play size={14} aria-hidden="true"/>}
          </button>
        </div>

        <div className="pv-vat-workbench">
          <aside className="pv-vat-nav" aria-hidden="true">
            <span><FolderOpen/> Dossiers clients</span>
            <strong><LayoutList/> Passations</strong>
            <span className="pv-vat-nav-current"><CalendarDays/> Suivi TVA</span>
          </aside>

          <div className="pv-vat-list">
            <h3>Mes reprises TVA</h3>
            <div className="pv-vat-filters" role="group" aria-label="Filtrer l’exemple de portefeuille">
              <button type="button" data-vat-step="all" aria-pressed={!priorityOnly} onClick={() => chooseFilter(false)}>Tous</button>
              <button type="button" data-vat-step="priority" aria-pressed={priorityOnly} onClick={() => chooseFilter(true)}>À traiter en priorité</button>
            </div>
            <div className="pv-vat-table-heading" aria-hidden="true"><span>Dossier client</span><span>Échéance</span><span>Suivi</span></div>
            <ul className="pv-vat-rows" aria-label="Dossiers de démonstration">
              {visible.map(dossier => (
                <li key={dossier.name}>
                  <button type="button" data-vat-step={dossier===dossiers[0]?'missing-pieces':dossier===dossiers[2]?'check-date':undefined} aria-pressed={selected === dossier} aria-controls="pv-vat-inspector" onClick={() => {
                    setPlaying(false);
                    setSelected(dossier);
                    setProofOpen(false);
                    setTaken(false);
                  }}>
                    <strong>{dossier.name}</strong>
                    <span>{dossier.deadline}</span>
                    <span className={dossier.priority ? 'pv-vat-alert' : 'pv-vat-status'}>{dossier.status}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <article className="pv-vat-inspector" id="pv-vat-inspector" aria-live={active?'off':'polite'} aria-atomic="true">
            <span className="pv-vat-detail-label"><CalendarDays size={16}/> Reprise TVA</span>
            <h3>{selected.name}</h3>
            <div className="pv-vat-next"><Check size={14}/><div><strong>Prochaine action</strong><p>{selected.action}</p></div></div>
            <dl>
              <div><dt>Pièces manquantes</dt><dd>{selected.missing}</dd></div>
              <div><dt>Dernier contrôle</dt><dd>{selected.check}</dd></div>
            </dl>
            {selected === dossiers[0] && (
              <details className="pv-vat-proof" open={proofOpen}>
                <summary data-vat-step="proof" onClick={event=>{
                  event.preventDefault();
                  setPlaying(false);
                  setProofOpen(value=>!value);
                }}><FileCheck2 size={15}/> Voir la source validée</summary>
                <p>Contrôle des justificatifs · Les règlements ont été rapprochés des factures reçues. Relancer Julie pour les deux pièces encore manquantes.</p>
              </details>
            )}
            {proofOpen&&selected===dossiers[0]&&<button className="pv-vat-take" type="button" data-vat-step="take-over" aria-pressed={taken} onClick={()=>{setPlaying(false);setTaken(value=>!value)}}><Check size={14}/>{taken?'Prise en charge confirmée':'Prendre en charge'}</button>}
          </article>
        </div>
        <span className="pv-vat-cursor" ref={cursorRef} aria-hidden="true"><MousePointer2 fill="currentColor" stroke="white" strokeWidth={1.4}/></span>
      </div>
      <VatPortfolioShowcase/>
    </section>
  );
}



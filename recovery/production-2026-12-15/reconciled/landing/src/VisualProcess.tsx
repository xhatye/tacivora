import type {ReactNode} from 'react';
import {ArrowUpRight, Check, FileText, MessageSquare, Search, ShieldCheck} from 'lucide-react';
import FlowClip from './FlowClip';
import './browser-showcase.css';

function CaseWindow({icon,label,context,children}:{icon:ReactNode;label:string;context:string;children:ReactNode}){
  return <div className="pv-mini-window">
    <div className="pv-mini-bar">
      <span className="pv-window-dots"><i/><i/><i/></span>
      <span className="pv-mini-path">Dossiers clients <span>/</span> <b>Atelier Lumière</b></span>
    </div>
    <div className="pv-mini-body">
      <header className="pv-mini-section">
        <span className="pv-mini-kicker">{icon}{label}</span>
        <span className="pv-mini-meta">{context}</span>
      </header>
      {children}
    </div>
  </div>;
}

export default function VisualProcess(){
  return (
    <section className="pv-flow pv-container" id="fonctionnement" aria-labelledby="pv-flow-title" data-section="process">
      <header className="pv-flow-heading">
        <h2 id="pv-flow-title">Comment fonctionne Tacivora ?</h2>
        <p>Un collaborateur quitte le cabinet. Son remplaçant doit savoir où trouver les pièces du client, quand les vérifier et qui relancer.</p>
      </header>

      <ol className="pv-flow-grid">
        <li className="pv-flow-card">
          <FlowClip name="interview">
            <CaseWindow icon={<MessageSquare/>} label="Entretien de passation" context="Cycle de travail">
              <div className="pv-mini-sheet">
                <strong>Où le client dépose-t-il ses pièces ?</strong>
                <p className="pv-mini-input" data-flow-input>Dans la GED, sous « Pièces à recevoir ». Relancer Julie si une pièce manque.</p>
              </div>
              <div className="pv-mini-footer">
                <span className="pv-mini-flag"><Check/> Réponse enregistrée</span>
              </div>
            </CaseWindow>
          </FlowClip>
          <div className="pv-flow-copy"><h3>Documentez les consignes</h3><p>Notez les contacts, les habitudes et les contrôles de chaque client dans l’entretien guidé.</p></div>
        </li>
        <li className="pv-flow-card">
          <FlowClip name="review">
            <CaseWindow icon={<ShieldCheck/>} label="Relecture de la fiche" context="Version 1">
              <div className="pv-mini-sheet">
                <strong>Collecte des justificatifs</strong>
                <p>Vérifier chaque vendredi les pièces manquantes et relancer Julie si nécessaire.</p>
                <span className="pv-mini-source" data-flow-source><FileText/> Entretien de Camille</span>
              </div>
              <div className="pv-mini-footer">
                <span className="pv-mini-flag"><Check/> Validée par Léa Martin</span>
              </div>
            </CaseWindow>
          </FlowClip>
          <div className="pv-flow-copy"><h3>Faites relire la fiche</h3><p>Un collègue vérifie la consigne et sa source, puis publie la fiche dans le dossier.</p></div>
        </li>
        <li className="pv-flow-card">
          <FlowClip name="search">
            <CaseWindow icon={<Search/>} label="Recherche sourcée" context="Fiches validées">
              <div className="pv-mini-sheet">
                <strong className="pv-mini-query" data-flow-input>Où trouver les pièces en attente ?</strong>
                <div className="pv-mini-result" data-flow-result>
                  <p>Dans la GED, sous « Pièces à recevoir ». Faites le point chaque vendredi.</p>
                  <span className="pv-mini-source"><FileText/> Collecte des justificatifs <ArrowUpRight/></span>
                </div>
              </div>
              <div className="pv-mini-footer">
                <span className="pv-mini-flag"><Check/> Source retrouvée</span>
              </div>
            </CaseWindow>
          </FlowClip>
          <div className="pv-flow-copy"><h3>Retrouvez quoi faire à la reprise</h3><p>Le repreneur pose sa question et retrouve la consigne validée et sa source.</p></div>
        </li>
      </ol>
    </section>
  );
}

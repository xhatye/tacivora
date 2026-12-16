import type {ReactNode} from 'react';
import {ArrowUpRight, CalendarDays, Check, CircleAlert, FileText, FolderOpen, Link2, Mic, ShieldCheck} from 'lucide-react';
import './homepage-feature-artwork.css';

function Artwork({variant, children}: {variant: string; children: ReactNode}) {
  return <div className={'pv-feature-artwork ' + variant} aria-hidden="true">
    <div className="pf-composition">{children}</div>
  </div>;
}

export function DossierArtwork() {
  return <Artwork variant="pf-dossier">
    <div className="pf-panel">
      <div className="pf-heading">
        <span className="pf-icon"><FolderOpen/></span>
        <span className="pf-heading-copy"><strong>Atelier Lumière</strong><small>Artisanat et création · SAS</small></span>
        <span className="pf-badge">En passation</span>
      </div>
      <div className="pf-dossier-summary">
        <span><ShieldCheck/> 4 fiches validées</span>
        <span><CircleAlert/> 1 point à clarifier</span>
      </div>
      <div className="pf-dossier-inside">
        <div>
          <small>Cycle de travail</small>
          <strong>Collecte des justificatifs</strong>
          <span>Vérifier les pièces avant la revue mensuelle.</span>
        </div>
        <div>
          <small>Point ouvert</small>
          <strong>Annexes fournisseurs</strong>
          <span>Confirmer les pièces manquantes.</span>
        </div>
      </div>
    </div>
  </Artwork>;
}

export function InterviewArtwork() {
  return <Artwork variant="pf-interview">
    <div className="pf-panel">
      <div className="pf-panel-top"><span>Cycle de travail</span><small>Étape 2 sur 6</small></div>
      <strong className="pf-card-title">Comment se déroule la collecte des pièces&nbsp;?</strong>
      <div className="pf-response">Julie centralise les justificatifs. La liste est revue chaque vendredi.</div>
      <div className="pf-dictated"><Mic/><span>Consigne dictée</span></div>
    </div>
    <div className="pf-byline">
      <span className="pf-avatar">CM</span>
      <span>Camille Moreau<small>Entretien rattaché au dossier</small></span>
    </div>
  </Artwork>;
}

export function ValidationArtwork() {
  return <Artwork variant="pf-validation">
    <div className="pf-panel">
      <span className="pf-seal"><ShieldCheck/></span>
      <span className="pf-badge pf-valid"><Check/> Validée</span>
      <strong className="pf-card-title">Collecte des justificatifs</strong>
      <div className="pf-people">
        <div><span className="pf-avatar">CM</span><span><strong>Camille Moreau</strong><small>Rédaction</small></span></div>
        <div><span className="pf-avatar">LM</span><span><strong>Léa Martin</strong><small>Relecture et validation</small></span></div>
      </div>
      <div className="pf-panel-foot"><FileText/> Version 1 · source conservée</div>
    </div>
  </Artwork>;
}

export function SearchArtwork() {
  return <Artwork variant="pf-search">
    <img className="pf-search-phone" src="/product/recherche-iphone-noir.webp" width={480} height={962}
      alt="" loading="lazy" decoding="async"/>
    <div className="pf-search-caption">
      <span className="pf-badge"><Check/> Source retrouvée</span>
      <div className="pf-panel">
        <span className="pf-icon"><FileText/></span>
        <strong>Collecte des justificatifs</strong>
        <small>Fiche validée · version 1</small>
      </div>
    </div>
  </Artwork>;
}

export function ChecklistArtwork() {
  return <Artwork variant="pf-checklist">
    <div className="pf-panel">
      <div className="pf-heading">
        <span className="pf-icon"><CalendarDays/></span>
        <span className="pf-heading-copy"><strong>Préparer la reprise TVA</strong><small>Atelier Lumière</small></span>
      </div>
      <div className="pf-check-progress"><span>1 action terminée sur 3</span><span className="pf-progress-track"><i/><i/><i/></span></div>
      <ul className="pf-check-list">
        <li><span><Check/></span><del>Lire la dernière revue</del></li>
        <li><span/>Vérifier les pièces en attente</li>
        <li><span/>Préparer la relance de Julie</li>
      </ul>
    </div>
  </Artwork>;
}

export function SourcesArtwork() {
  return <Artwork variant="pf-sources">
    <div className="pf-panel pf-source-input">
      <div className="pf-heading">
        <span className="pf-icon"><FileText/></span>
        <span className="pf-heading-copy"><strong>Entretien de passation</strong><small>Cycle de travail · Camille Moreau</small></span>
      </div>
      <span className="pf-panel-foot">Source modifiée</span>
    </div>
    <div className="pf-source-connector"><Link2/></div>
    <div className="pf-panel pf-source-result">
      <div className="pf-panel-top"><span>Fiche liée</span><span className="pf-badge pf-review">À relire</span></div>
      <strong className="pf-card-title">Collecte des justificatifs</strong>
      <div className="pf-panel-foot"><ArrowUpRight/> Consulter la source de la consigne</div>
    </div>
  </Artwork>;
}

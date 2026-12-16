import {useEffect, useRef, useState} from 'react';
import {ArrowRight, Timer} from 'lucide-react';
import {usePreviewMotion} from './usePreviewMotion';
import './vat-portfolio-showcase.css';

const clips = [
  {
    id:'import',
    title:'Importez votre portefeuille',
    description:'Associez les colonnes et vérifiez les références avant d’ajouter les dossiers à la passation.',
  },
  {
    id:'readiness',
    title:'Réglez les points en suspens',
    description:'Retrouvez les dossiers sans responsable, les échéances à confirmer et les fiches à faire valider.',
  },
  {
    id:'cover',
    title:'Organisez un remplacement',
    description:'Désignez le collègue qui prend le relais. Le titulaire retrouve les actions et les points ouverts à son retour.',
  },
] as const;

function PortfolioClip({id, delay}: {id: string; delay: number}) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const active = usePreviewMotion(frame, true);
  const asset = '/brand/portfolio-' + id;

  useEffect(() => {
    if (!active || enabled) return;
    const timer = window.setTimeout(() => setEnabled(true), delay);
    return () => window.clearTimeout(timer);
  }, [active, enabled, delay]);

  useEffect(() => {
    const player = video.current;
    if (!player || !enabled) return;
    if (active) void player.play().catch(() => {});
    else player.pause();
  }, [active, enabled]);

  return <div className="pv-portfolio-preview" ref={frame}>
    <img src={asset+'.webp'} alt="" width={720} height={450} loading="lazy" decoding="async"/>
    <video ref={video} className="pv-portfolio-video" data-visible={hasFrame}
      src={enabled ? asset+'.mp4' : undefined} preload="none" playsInline muted loop aria-hidden="true"
      onPlaying={() => setHasFrame(true)}
      onError={() => setHasFrame(false)}/>
  </div>;
}

export default function VatPortfolioShowcase() {
  return <div className="pv-portfolio" id="organiser-portefeuille">
    <div className="pv-portfolio-heading">
      <h3>Du <span className="pv-portfolio-file">tableau <img src="/brand/excel.svg" width={32} height={33} alt="Excel"/></span> à la prise en charge</h3>
      <p>Préparez le portefeuille avant un départ et réutilisez les mêmes consignes pendant les congés.</p>
    </div>
    <div className="pv-portfolio-grid">
      {clips.map(({id, title, description}, index) => <article key={id}>
        <PortfolioClip id={id} delay={index * 420}/>
        <div className="pv-portfolio-copy"><h4>{title}</h4><p>{description}</p></div>
      </article>)}
    </div>
    <div className="pv-portfolio-pilot">
      <span className="pv-portfolio-clock"><Timer size={22}/></span>
      <div><h4>Mesurez le temps gagné sur une reprise</h4>
        <p>Comparez votre méthode actuelle avec Tacivora, en incluant la préparation et la relecture.</p></div>
      <a className="pv-text-link" href="/pilote">Préparer un essai <ArrowRight size={17}/></a>
    </div>
  </div>;
}

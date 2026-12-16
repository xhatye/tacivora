import {Fragment, useEffect, useRef, useState} from 'react';
import {ArrowRight, ChevronDown, CircleCheck, FileText, FolderOpen, MessageSquare, Mic, Pause, PenLine, Play, RotateCcw, Search} from 'lucide-react';
import './ai-provenance.css';

const modelName = import.meta.env.VITE_TACIVORA_EDGE_URL ? 'Gemma' : 'Gemini';
const excerpt = 'Julie dépose les justificatifs dans la GED, dans le dossier « Pièces à recevoir ». Chaque vendredi, je vérifie les pièces manquantes et je lui demande de les envoyer.';
const voiceDuration = 8.02;
const waveHeights = [8,13,19,11,23,16,25,14,21,11,15,8];
// These cues follow the recorded speech with a short delay.
const voiceCues: {at: number; text: string; partial?: {at: number; text: string}}[] = [
  {at: .42, text: 'Chaque'},
  {at: .99, text: 'vendredi,'},
  {at: 1.55, text: 'vérifiez'},
  {at: 1.73, text: 'les'},
  {at: 2.42, text: 'justificatifs', partial: {at: 2.10, text: 'justificati…'}},
  {at: 2.72, text: 'dans la'},
  {at: 3.76, text: 'GED.', partial: {at: 3.02, text: 'G…'}},
  {at: 4.47, text: 'S’il manque'},
  {at: 5.32, text: 'des pièces,'},
  {at: 5.86, text: 'relancez'},
  {at: 6.23, text: 'Julie'},
  {at: 6.65, text: 'avant'},
  {at: 7.78, text: '16 h.'},
];
const voiceText = voiceCues.map(cue => cue.text).join(' ');

function DictationExample() {
  const audio = useRef<HTMLAudioElement>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'paused' | 'ended'>('ready');
  const [playhead, setPlayhead] = useState(0);
  const [duration, setDuration] = useState(voiceDuration);
  const [failed, setFailed] = useState(false);
  const playing = phase === 'playing';
  const reveal = playing || phase === 'paused';
  const action = playing ? 'Mettre en pause' : phase === 'paused' ? 'Reprendre la dictée' :
    phase === 'ended' ? 'Réécouter la dictée' : 'Écouter la dictée';
  const ActionIcon = playing ? Pause : phase === 'ended' ? RotateCcw : Play;
  const elapsed = Math.min(duration, playhead);
  const displaySeconds = phase === 'ready' || phase === 'ended' ? Math.round(duration) : Math.floor(elapsed);

  useEffect(() => {
    const media = audio.current;
    return () => media?.pause();
  }, []);

  useEffect(() => {
    const media = audio.current;
    if (!playing || !media) return;
    let frame: number;
    const sync = () => {
      setPlayhead(Math.floor(media.currentTime * 25) / 25);
      frame = requestAnimationFrame(sync);
    };
    frame = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function audioError() {
    setFailed(true);
    setPhase('ready');
    setPlayhead(0);
  }

  function toggle() {
    const media = audio.current;
    if (!media) return;
    if (!media.paused && !media.ended) {
      media.pause();
      return;
    }
    setFailed(false);
    if (media.error) media.load();
    if (media.ended || phase === 'ended') {
      media.currentTime = 0;
      setPlayhead(0);
    }
    void media.play().catch(error => {
      if (error.name !== 'AbortError') audioError();
    });
  }

  return (
    <div className="pv-ai-demo-stack">
      <div className="pv-ai-note pv-ai-voice-note" data-playing={playing}>
        <audio
          ref={audio}
          src="/examples/dictee-camille.mp3"
          preload="none"
          onLoadedMetadata={event => {
            const actualDuration = event.currentTarget.duration;
            if (Number.isFinite(actualDuration) && actualDuration > 0) setDuration(actualDuration);
          }}
          onPlay={() => setPhase('playing')}
          onPause={event => {
            const media = event.currentTarget;
            setPlayhead(media.currentTime);
            setPhase(media.ended ? 'ended' : 'paused');
          }}
          onEnded={event => {
            setPlayhead(event.currentTarget.duration);
            setPhase('ended');
          }}
          onError={audioError}
        />
        <button type="button" className="pv-ai-voice-toggle" onClick={toggle} aria-label={action}>
          <span className="pv-ai-voice-icon"><ActionIcon size={18} aria-hidden="true"/></span>
          <span className="pv-ai-voice-title"><span className="pv-ai-note-label">Dictée de Camille</span><small>{action}</small></span>
          <span className="pv-ai-wave" aria-hidden="true">
            {waveHeights.map((height,index)=><i key={index} style={{height}}/>)}
          </span>
          <span className="pv-ai-voice-time" aria-hidden="true">
            0:{String(displaySeconds).padStart(2, '0')}
          </span>
        </button>
        <div className="pv-ai-voice-progress" aria-hidden="true">
          <span style={{transform: 'scaleX(' + (elapsed / duration) + ')'}}/>
        </div>
      </div>
      {failed && <p className="pv-ai-voice-error" role="status">La lecture audio a échoué. Vous pouvez réessayer.</p>}
      <article className="pv-ai-record">
        <div className="pv-ai-record-top">
          <span><FileText size={16} aria-hidden="true"/> Exemple de transcription</span><span className="pv-ai-status">À relire</span>
        </div>
        <p className="pv-ai-transcript">
          <span className="visually-hidden">{voiceText}</span>
          <span aria-hidden="true">
            {voiceCues.map((cue, index) => {
              const stage = !reveal || elapsed >= cue.at ? 'final' :
                cue.partial && elapsed >= cue.partial.at ? 'partial' : 'pending';
              return <Fragment key={cue.at}>{index > 0 && ' '}
                <span className="pv-ai-cue" data-stage={stage}>
                  <span className="pv-ai-cue-text">{cue.text}</span>
                  {cue.partial && <span className="pv-ai-cue-partial">{cue.partial.text}</span>}
                </span>
              </Fragment>;
            })}
          </span>
        </p>
      </article>
      <a className="pv-ai-voice-link" href="/demo?dictee=1">Essayer la dictée <ArrowRight size={16} aria-hidden="true"/></a>
    </div>
  );
}

export default function AiProvenance() {
  const [view, setView] = useState<'voice' | 'draft' | 'source'>('voice');

  return (
    <section className="pv-ai-story pv-container" id="intelligence-artificielle" aria-labelledby="pv-ai-title" data-section="intelligence-artificielle">
      <header className="pv-ai-story-heading">
        <div>
          <p className="pv-ai-provider">IA dans Tacivora <span>{modelName} de Google</span></p>
          <h2 id="pv-ai-title">De l’entretien à la fiche de passation</h2>
        </div>
        <p>Dictez une consigne ou notez-la pendant l’entretien. Après relecture et validation de la fiche, le repreneur peut retrouver la consigne et sa source.</p>
      </header>

      <div className="pv-ai-story-grid">
        <div className="pv-ai-story-photo">
          <img src="/brand/pexels-silverkblack-36733333.jpg" alt="" width={3800} height={2138} loading="lazy" decoding="async"/>
        </div>

        <div className="pv-ai-workspace">
          <div className="pv-ai-workspace-bar">
            <span><FolderOpen size={17} aria-hidden="true"/> Atelier Lumière</span>
            <small>Exemple fictif</small>
          </div>
          <div className="pv-ai-switch" role="group" aria-label="Choisir un exemple">
            <button type="button" aria-pressed={view==='voice'} aria-controls="pv-ai-example" onClick={()=>setView('voice')}><Mic size={16} aria-hidden="true"/> Dicter une consigne</button>
            <button type="button" aria-pressed={view==='draft'} aria-controls="pv-ai-example" onClick={()=>setView('draft')}><PenLine size={16} aria-hidden="true"/> Préparer une fiche</button>
            <button type="button" aria-pressed={view==='source'} aria-controls="pv-ai-example" onClick={()=>setView('source')}><Search size={16} aria-hidden="true"/> Vérifier une réponse</button>
          </div>

          <div id="pv-ai-example" className="pv-ai-example" aria-live={view==='voice' ? 'off' : 'polite'}>
            {view==='voice' ? (
              <DictationExample/>
            ) : view==='draft' ? (
              <div className="pv-ai-demo-stack" key="draft">
                <div className="pv-ai-note">
                  <div className="pv-ai-note-label"><MessageSquare size={15} aria-hidden="true"/> Entretien de Camille</div>
                  <blockquote>« {excerpt} »</blockquote>
                </div>
                <article className="pv-ai-record">
                  <div className="pv-ai-record-top">
                    <span><FileText size={16} aria-hidden="true"/> Proposition de {modelName}</span><span className="pv-ai-status">À relire</span>
                  </div>
                  <h3>Collecte des justificatifs</h3>
                  <p>Chaque vendredi, vérifiez les pièces manquantes dans la GED et relancez Julie.</p>
                </article>
              </div>
            ) : (
              <div className="pv-ai-demo-stack" key="source">
                <div className="pv-ai-note">
                  <div className="pv-ai-note-label"><Search size={15} aria-hidden="true"/> Question du repreneur</div>
                  <p>Où trouver les justificatifs en attente&nbsp;?</p>
                </div>
                <article className="pv-ai-record">
                  <div className="pv-ai-record-top">
                    <span><FileText size={16} aria-hidden="true"/> Collecte des justificatifs</span><span className="pv-ai-status is-validated">Validée</span>
                  </div>
                  <p>Dans la GED, dossier <strong>« Pièces à recevoir »</strong>.</p>
                  <span className="pv-ai-reviewer"><CircleCheck size={15} aria-hidden="true"/> Relue par Léa Martin · version 1</span>
                  <details className="pv-ai-origin">
                    <summary><span>Lire l’entretien d’origine</span><ChevronDown size={16} aria-hidden="true"/></summary>
                    <blockquote>« {excerpt} »</blockquote>
                    <p>Si l’entretien est modifié, la fiche doit être relue.</p>
                  </details>
                </article>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="pv-ai-story-footer">
        <p>La dictée et {modelName} sont réservés aux dossiers fictifs. Le mode documentaire utilise les fiches validées du cabinet.</p>
        <div>
          <a href="/demo">Essayer dans la démo <ArrowRight size={16} aria-hidden="true"/></a>
          <a href="/securite#intelligence-artificielle">Voir le périmètre de l’IA <ArrowRight size={16} aria-hidden="true"/></a>
        </div>
      </div>
    </section>
  );
}

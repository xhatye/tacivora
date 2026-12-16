import {useEffect, useImperativeHandle, useRef, useState, type Ref} from 'react';
import {ArrowUp, ChevronDown, LoaderCircle, Mic, Plus, Square, Trash2, Upload, Waves, X} from 'lucide-react';
import {voiceMaxSeconds as maxSeconds, voiceSampleRate as sampleRate} from '../shared/voice-settings.mjs';
import {api, hostedDemo} from './api';
import {askPublicAi} from './public-ai-client';
import type {Client, State} from './types';
import {Button} from './ui';
import {createMicrophoneMeter, summarizeWaveform, waveformSize} from './voice-waveform';
import './voice-input.css';

const maxBytes = 2 * 1024 * 1024;
const maxImportBytes = 16 * 1024 * 1024;
const quietWaveform = Array<number>(waveformSize).fill(0);
let activeDictation: {owner:symbol;cancel:()=>void}|null=null;

type Phase = 'idle' | 'permission' | 'recording' | 'preparing' | 'review' | 'sending' | 'edit';
type Recording = {recorder: MediaRecorder; stream: MediaStream; timer: number};
type Transcript = {transcript: string};
type Clip = {blob: Blob; levels: number[]; duration: number};
export type VoiceInputHandle = {start: () => void};

export function canDictate(data: State, client?: Client) {
  return Boolean(client && data.user.role !== 'reader' &&
    (hostedDemo && data.demo || client.dataScope==='fictional' || client.dataScope==='real'));
}

function appendDictation(value: string, transcript: string) {
  return [value.trimEnd(), transcript].filter(Boolean).join('\n\n');
}

function encodeWav(samples: Float32Array) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const tag = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  tag(0, 'RIFF');
  view.setUint32(4, buffer.byteLength - 8, true);
  tag(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, sample * (sample < 0 ? 32768 : 32767), true);
  }
  return new Blob([buffer], {type: 'audio/wav'});
}

async function prepareAudio(blob: Blob, imported=false) {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    if (imported && decoded.duration > maxSeconds) {
      throw new Error(`Choisissez un extrait audio de ${maxSeconds} secondes maximum.`);
    }
    const samples = Math.min(sampleRate * maxSeconds, Math.floor(decoded.duration * sampleRate));
    if (samples < sampleRate / 4) throw new Error('Dictez au moins quelques mots avant d’arrêter.');
    const output = new OfflineAudioContext(1, samples, sampleRate);
    const source = output.createBufferSource();
    source.buffer = decoded;
    source.connect(output.destination);
    source.start();
    const waveform = (await output.startRendering()).getChannelData(0);
    return {blob: encodeWav(waveform), levels: summarizeWaveform(waveform), duration: samples / sampleRate};
  } finally {
    void context.close().catch(() => {});
  }
}

async function toBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

function stopCapture(capture: Recording) {
  window.clearTimeout(capture.timer);
  if (capture.recorder.state !== 'inactive') capture.recorder.stop();
  capture.stream.getTracks().forEach(track => track.stop());
}

function discardCapture(capture: Recording) {
  capture.recorder.onstop = null;
  capture.recorder.ondataavailable = null;
  capture.recorder.onerror = null;
  stopCapture(capture);
}

function Waveform({levels, progress}: {levels: number[]; progress?: number}) {
  return <span className="voice-waveform" aria-hidden="true">
    {levels.map((level, index) => <i key={index}
      data-played={progress !== undefined && (index + 1) / levels.length <= progress}
      style={{height: 2 + Math.round(level * 28)}}/>)}
  </span>;
}

export default function VoiceInput({clientId, value, maxLength, onAppend, initiallyOpen=false, mode='note', ref, onClose, onActivityChange}: {
  clientId: string;
  value: string;
  maxLength: number;
  onAppend: (value: string) => void;
  initiallyOpen?: boolean;
  mode?: 'note' | 'question';
  ref?: Ref<VoiceInputHandle>;
  onClose?: (transcribed:boolean) => void;
  onActivityChange?: (active:boolean) => void;
}) {
  const isQuestion = mode === 'question';
  const [open, setOpen] = useState(initiallyOpen);
  const [phase, setPhase] = useState<Phase>('idle');
  const [startedAt, setStartedAt] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [liveLevels, setLiveLevels] = useState(quietWaveform);
  const [clip, setClip] = useState<Clip | null>(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [playhead, setPlayhead] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [revealed, setRevealed] = useState<number | null>(null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const recording = useRef<Recording | null>(null);
  const captureCycle = useRef(0);
  const transcribeOnStop = useRef(false);
  const meter = useRef<ReturnType<typeof createMicrophoneMeter> | null>(null);
  const request = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const playback = useRef<HTMLAudioElement>(null);
  const reviewTitle = useRef<HTMLSpanElement>(null);
  const captureBody = useRef<HTMLDivElement>(null);
  const audioFile = useRef<HTMLInputElement>(null);
  const owner = useRef(Symbol('dictation'));
  useEffect(()=>{onActivityChange?.(open&&phase!=='idle');return()=>onActivityChange?.(false)},[open,phase,onActivityChange]);
  const latest = useRef({value,onAppend,maxLength});
  latest.current = {value,onAppend,maxLength};

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      captureCycle.current++;
      if(activeDictation?.owner===owner.current)activeDictation=null;
      request.current?.abort();
      closeMeter();
      if (recording.current) {
        discardCapture(recording.current);
        recording.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!clip || isQuestion) return;
    const url = URL.createObjectURL(clip.blob);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [clip, isQuestion]);

  useEffect(() => {
    const media = playback.current;
    if (audioUrl && media) return () => media.pause();
  }, [audioUrl]);

  useEffect(() => {
    if (phase !== 'recording') return;
    const interval = window.setInterval(() => {
      setSeconds(Math.min(maxSeconds, Math.floor((Date.now() - startedAt) / 1000)));
    }, 200);
    return () => window.clearInterval(interval);
  }, [phase, startedAt]);

  useEffect(() => {
    if (phase === 'edit') reviewTitle.current?.focus({preventScroll: true});
  }, [phase]);

  useEffect(() => {
    if (!isQuestion || !open) return;
    if (phase === 'permission' || phase === 'idle') {
      captureBody.current?.querySelector<HTMLButtonElement>('button')?.focus({preventScroll: true});
    } else if (phase === 'recording' || phase === 'review') {
      captureBody.current?.querySelector<HTMLButtonElement>('.send-button')?.focus({preventScroll: true});
    }
  }, [isQuestion, open, phase]);

  const revealing = revealed !== null;
  useEffect(() => {
    if (!revealing) return;
    const wordEnds = Array.from(transcript.matchAll(/\S+\s*/g), match => (match.index ?? 0) + match[0].length);
    const duration = Math.min(1000, Math.max(360, wordEnds.length * 36));
    const start = performance.now();
    let frame: number;
    const reveal = (now: number) => {
      const count = Math.floor((now - start) / duration * wordEnds.length);
      if (count >= wordEnds.length) {
        setRevealed(null);
        return;
      }
      setRevealed(count ? wordEnds[count - 1] : 0);
      frame = requestAnimationFrame(reveal);
    };
    frame = requestAnimationFrame(reveal);
    return () => cancelAnimationFrame(frame);
  }, [revealing, transcript]);

  const busy = phase === 'permission' || phase === 'preparing' || phase === 'sending';
  const canClose = phase === 'idle';
  const edited = transcript.trim();
  const nextValue = appendDictation(value, edited);
  const tooLong = nextValue.length > maxLength;

  function reset() {
    captureCycle.current++;
    transcribeOnStop.current = false;
    setClip(null);
    setAudioUrl('');
    setPlayhead(0);
    setTranscript('');
    setRevealed(null);
    setConsent(false);
    setError('');
    setPhase('idle');
  }

  function close(transcribed=false) {
    request.current?.abort();
    request.current=null;
    if(activeDictation?.owner===owner.current)activeDictation=null;
    closeMeter();
    if (recording.current) {
      discardCapture(recording.current);
      recording.current = null;
    }
    reset();
    setOpen(false);
    onClose?.(transcribed);
  }

  function discard() {
    if (isQuestion) close();
    else reset();
  }

  function closeMeter() {
    meter.current?.close();
    meter.current = null;
  }

  function stop() {
    if (!recording.current) return;
    setPhase('preparing');
    closeMeter();
    stopCapture(recording.current);
  }

  function cancelRecording() {
    const capture = recording.current;
    if (!capture) return;
    recording.current = null;
    closeMeter();
    discardCapture(capture);
    discard();
  }

  async function start() {
    if(activeDictation?.owner!==owner.current)activeDictation?.cancel();
    activeDictation={owner:owner.current,cancel:()=>close()};
    const cycle = ++captureCycle.current;
    const isCurrent = () => mounted.current && captureCycle.current === cycle;
    setPhase('permission');
    setError('');
    setConsent(false);
    let stream: MediaStream | undefined;
    try {
      if(!hostedDemo)await api('/clients/'+clientId+'/ai-access');
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        throw new Error('L’enregistrement est indisponible dans ce navigateur. La saisie au clavier reste accessible.');
      }
      try { meter.current = createMicrophoneMeter(); } catch { /* Recording can continue without a meter. */ }
      stream = await navigator.mediaDevices.getUserMedia({audio: true, video: false});
      if (!isCurrent()) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const recorder = new MediaRecorder(stream, {audioBitsPerSecond: 64000});
      const chunks: Blob[] = [];
      let bytes = 0;
      let failure = '';
      recorder.ondataavailable = event => {
        bytes += event.data.size;
        if (bytes > maxBytes) {
          failure = 'L’extrait est trop volumineux. Dictez une phrase plus courte.';
          stop();
        } else if (event.data.size) {
          chunks.push(event.data);
        }
      };
      recorder.onerror = () => {
        failure = 'L’enregistrement a été interrompu. Réessayez.';
        stop();
      };
      recorder.onstop = async () => {
        if (!isCurrent()) return;
        closeMeter();
        if (recording.current) stopCapture(recording.current);
        recording.current = null;
        setPhase('preparing');
        try {
          if (failure || !chunks.length) throw new Error(failure || 'Aucun son n’a été enregistré.');
          const result = await prepareAudio(new Blob(chunks, {type: recorder.mimeType}));
          if (!isCurrent()) return;
          const shouldTranscribe = transcribeOnStop.current;
          transcribeOnStop.current = false;
          setClip(result);
          if (shouldTranscribe) void transcribe(result, true);
          else setPhase('review');
        } catch (error) {
          if (!isCurrent()) return;
          transcribeOnStop.current = false;
          setError(error instanceof DOMException ? 'Impossible de lire cet extrait. Réessayez avec une phrase courte.' : (error as Error).message);
          setPhase('idle');
        }
      };
      recorder.start(250);
      recording.current = {recorder, stream, timer: window.setTimeout(stop, maxSeconds * 1000)};
      setLiveLevels(quietWaveform);
      try {
        meter.current?.connect(stream, level => setLiveLevels(previous => [...previous.slice(1), level]));
      } catch {
        closeMeter();
      }
      setSeconds(0);
      setStartedAt(Date.now());
      setPhase('recording');
    } catch (error) {
      stream?.getTracks().forEach(track => track.stop());
      if (!isCurrent()) return;
      closeMeter();
      const {name, message} = error as Error;
      setError(name === 'NotAllowedError' ? 'Autorisez le micro dans votre navigateur pour réessayer.' :
        name === 'NotFoundError' ? 'Aucun micro détecté. Branchez-en un pour réessayer.' :
        name === 'NotReadableError' ? 'Le micro est occupé ou inaccessible. Vérifiez ses réglages.' : message);
      setPhase('idle');
    }
  }

  async function transcribe(source: Clip | null, authorized: boolean) {
    if (!source || !authorized || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPhase('sending');
    setError('');
    try {
      const payload = {audio: await toBase64(source.blob), audioConsent: true};
      if (controller.signal.aborted) return;
      const result = hostedDemo
        ? await askPublicAi<Transcript>('demo-transcribe', payload, controller.signal)
        : await api<Transcript>('/clients/' + clientId + '/transcribe', 'POST', {...payload, engine: 'ai'});
      if (controller.signal.aborted) return;
      const text = result.transcript?.trim();
      if (!text) throw new Error('Aucune parole n’a été reconnue. Vérifiez l’extrait ou réenregistrez-le.');
      if (isQuestion) {
        const next=appendDictation(latest.current.value,text);
        if(next.length>latest.current.maxLength)throw new Error(`Le texte dépasse la limite de ${latest.current.maxLength} caractères. Raccourcissez-le avant de réessayer.`);
        latest.current.onAppend(next);
        close(true);
        return;
      }
      setTranscript(text);
      setRevealed(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? null : 0);
      setPhase('edit');
    } catch (error) {
      if (controller.signal.aborted) return;
      setError((error as Error).message);
      setPhase('review');
    } finally {
      if(request.current===controller)request.current = null;
    }
  }

  async function importAudio(file: File) {
    setError('');
    if (!file.size || file.size > maxImportBytes) {
      setError('Choisissez un fichier audio de 16 Mo maximum.');
      return;
    }
    setPhase('preparing');
    try {
      const result = await prepareAudio(file, true);
      if (!mounted.current) return;
      setClip(result);
      setPhase('review');
    } catch (error) {
      if (!mounted.current) return;
      setError(error instanceof DOMException ? 'Ce fichier audio ne peut pas être lu. Essayez un MP3, un M4A ou un WAV.' : (error as Error).message);
      setPhase('idle');
    }
  }

  useImperativeHandle(ref, () => ({
    start() {
      if (open) return;
      setOpen(true);
      void start();
    },
  }));

  if (isQuestion) {
    if (!open) return null;
    const canTranscribe = phase==='recording'||phase==='review';
    const status = phase === 'permission' ? 'Accès au micro…'
      : phase === 'preparing' ? 'Préparation…'
      : phase === 'sending' ? 'Transcription…' : '';
    function transcribeVoice() {
      if (phase==='recording') {
        transcribeOnStop.current = true;
        stop();
      } else if (phase==='review') {
        void transcribe(clip, true);
      }
    }

    return <div className="chat-voice" role="group" aria-label="Question vocale" ref={captureBody}
      onKeyDown={event=>{
        if (event.key==='Escape' && phase!=='sending' && !event.nativeEvent.isComposing) {
          event.stopPropagation();
          close();
        }
      }}>
      <div className="chat-compose-row chat-voice-row">
        <button type="button" className="chat-mic-button" onClick={()=>close()} disabled={phase==='sending'}
          aria-label="Annuler la dictée" title="Annuler la dictée"><X size={18} aria-hidden="true"/></button>
        <div className="chat-voice-signal">
            {status ? <span className="voice-working" role="status">
              <LoaderCircle size={15} className="spin" aria-hidden="true"/>{status}</span>
              : phase==='idle' ? <button type="button" className="chat-voice-retry" onClick={()=>void start()}>Relancer le micro</button>
              : <>
                <Waveform levels={phase==='recording'?liveLevels:clip?.levels??quietWaveform}/>
                {phase==='recording'&&<progress className="visually-hidden" value={seconds} max={maxSeconds}
                  aria-label="Durée de l’extrait"/>}
              </>}
        </div>
        {phase==='recording'&&<button type="button" className="chat-mic-button" onClick={stop}
          aria-label="Arrêter l’enregistrement" title="Arrêter l’enregistrement">
          <Square size={13} fill="currentColor" aria-hidden="true"/>
        </button>}
        {phase!=='idle'&&<button type="button" className="send-button" onClick={transcribeVoice}
          disabled={!canTranscribe} aria-label="Transcrire l’audio"
          aria-description="Envoie cet extrait au service de transcription."
          title="Transcrire l’audio et relire le texte">
          <ArrowUp size={19} aria-hidden="true"/>
        </button>}
      </div>
      {error&&<p className="chat-voice-error" role="alert">{error}</p>}
    </div>;
  }

  const title = 'Dictée vocale';
  return (
    <section className="voice-input" aria-label={title}>
      <div className="voice-input-head">
        <span className="voice-input-icon"><Mic size={18} aria-hidden="true"/></span>
        <div>
          <strong>{title}</strong>
          <small>En français</small>
        </div>
        {canClose && <button type="button" className="voice-input-toggle" aria-expanded={open}
          onClick={() => {if (open) close(); else setOpen(true)}}>
          {open ? 'Fermer' : 'Dicter'} <ChevronDown size={16} aria-hidden="true"/>
        </button>}
      </div>

      {open && <div className="voice-input-body" ref={captureBody} aria-busy={busy}>
        {phase === 'idle' && <>
          <p>Dictez une consigne de {maxSeconds} secondes maximum, puis relisez le texte avant de l’ajouter.</p>
          <div className="voice-input-actions">
            <Button variant="secondary" onClick={() => void start()}><Mic size={16} aria-hidden="true"/> Démarrer le micro</Button>
            <Button variant="ghost" onClick={() => audioFile.current?.click()}><Upload size={16} aria-hidden="true"/> Importer un fichier audio</Button>
            <input ref={audioFile} type="file" hidden aria-label="Fichier audio à transcrire"
              accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm" onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void importAudio(file);
              }}/>
          </div>
        </>}
        {phase === 'recording' && <div className="voice-recording">
          <div className="voice-recording-meta">
            <span className="voice-recording-state" role="status"><i aria-hidden="true"/> Enregistrement en cours</span>
            <span className="voice-time" aria-hidden="true">0:{String(seconds).padStart(2, '0')} / 0:{maxSeconds}</span>
            <progress className="visually-hidden" value={seconds} max={maxSeconds} aria-label="Durée de l’extrait"/>
          </div>
          <div className="voice-capture">
            <button type="button" className="voice-capture-cancel" onClick={cancelRecording} aria-label="Annuler l’enregistrement" title="Annuler l’enregistrement">
              <X size={17} aria-hidden="true"/>
            </button>
            <Waveform levels={liveLevels}/>
            <button type="button" className="voice-capture-stop" onClick={stop} aria-label="Arrêter l’enregistrement" title="Arrêter l’enregistrement">
              <Square size={14} fill="currentColor" aria-hidden="true"/>
            </button>
          </div>
        </div>}
        {(phase === 'permission' || phase === 'preparing') && <p className="voice-working" role="status">
          <LoaderCircle size={16} className="spin" aria-hidden="true"/>
          {phase === 'permission' ? 'En attente de l’accès au micro…' : 'Préparation de l’extrait…'}
        </p>}
        {clip && audioUrl && <div className="voice-clip">
          <Waveform levels={clip.levels} progress={playhead / clip.duration}/>
          <audio ref={playback} controls preload="metadata" src={audioUrl} aria-label="Réécouter l’extrait enregistré"
            onTimeUpdate={event => setPlayhead(event.currentTarget.currentTime)}/>
        </div>}
        {(phase === 'review' || phase === 'sending') && <>
          <label className="voice-consent">
            <input type="checkbox" checked={consent} disabled={busy} onChange={event => setConsent(event.target.checked)}/>
            <span>J’autorise l’envoi de cet extrait au service de transcription.</span>
          </label>
          <div className="voice-input-actions">
            <Button disabled={!consent || busy} onClick={() => void transcribe(clip, consent)}>
              {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true"/> : <Waves size={16} aria-hidden="true"/>}
              {busy ? 'Transcription en cours…' : 'Transcrire l’extrait'}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={discard}><Trash2 size={16} aria-hidden="true"/> Effacer l’extrait</Button>
          </div>
        </>}
        {phase === 'edit' && <>
          <label className="voice-review">
            <span ref={reviewTitle} tabIndex={-1}>Relire la transcription</span>
            <span className="voice-review-field" data-revealing={revealing}>
              <textarea rows={4} value={transcript} maxLength={6000} onFocus={() => setRevealed(null)}
                onChange={event => setTranscript(event.target.value)}/>
              {revealed !== null && <span className="voice-reveal-text" aria-hidden="true">{transcript.slice(0, revealed)}</span>}
            </span>
          </label>
          <p>Vérifiez les noms, les dates et les montants.</p>
          {tooLong && <p className="form-error" role="alert">Raccourcissez le texte pour l’ajouter au champ.</p>}
          <div className="voice-input-actions">
            <Button disabled={!edited || tooLong} onClick={() => {onAppend(nextValue); close()}}>
              <Plus size={16} aria-hidden="true"/> Ajouter au texte
            </Button>
            <Button variant="ghost" onClick={discard}><Trash2 size={16} aria-hidden="true"/> Effacer la dictée</Button>
          </div>
        </>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>}
    </section>
  );
}

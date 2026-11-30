import {fail,text} from './cloud-store.mjs';
import {voiceMaxSeconds,voiceSampleRate} from '../shared/voice-settings.mjs';

const bytesPerSecond=voiceSampleRate*2;
const maxAudioBytes=44+voiceMaxSeconds*bytesPerSecond;
const maxEncodedLength=4*Math.ceil(maxAudioBytes/3);
const invalidWav=`Utilisez un extrait WAV mono de ${voiceMaxSeconds} secondes au maximum.`;

// Canonical mono PCM WAV, 16 kHz, 16 bit. Never saved or included in logs.
export function validateAudio(body){
 if(body.audioConsent!==true)fail('Confirmez l’envoi de cet extrait au service de transcription.');
 if(typeof body.audio!=='string')fail('Extrait audio invalide.');
 if(body.audio.length>maxEncodedLength)fail(invalidWav);
 if(!/^[A-Za-z0-9+/]+={0,2}$/.test(body.audio))fail('Extrait audio invalide.');
 const b=Buffer.from(body.audio,'base64');
 if(b.length<3244||b.length>maxAudioBytes||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WAVE'||b.toString('ascii',12,16)!=='fmt '||b.readUInt32LE(16)!==16||b.readUInt16LE(20)!==1||b.readUInt16LE(22)!==1||b.readUInt32LE(24)!==voiceSampleRate||b.readUInt32LE(28)!==bytesPerSecond||b.readUInt16LE(32)!==2||b.readUInt16LE(34)!==16||b.toString('ascii',36,40)!=='data'||b.readUInt32LE(40)!==b.length-44||b.readUInt32LE(4)!==b.length-8||b.length%2)fail(invalidWav);
 return b;
}
export function validateTranscript(output){return {transcript:text(output?.transcript,6000),engine:'ai'}};

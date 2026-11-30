import {timingSafeEqual} from 'node:crypto';
import {callDirectGemini, directGeminiModels} from '../../server/gemini-provider.mjs';

const headers = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
const respond = (status, body) => Response.json(body, {status, headers});
const maxBytes = 1_500_000;

export default async function handler(request) {
  if (request.method !== 'POST') return respond(405, {error:'Method not allowed'});
  const secret = process.env.TACIVORA_GEMINI_RELAY_KEY;
  const supplied = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from('Bearer ' + secret);
  if (!secret || secret.length < 32 || supplied.length !== expected.length
    || !timingSafeEqual(supplied, expected)) return respond(401, {error:'Unauthorized'});
  if (Number(request.headers.get('content-length')) > maxBytes) return respond(413, {error:'Request too large'});
  try {
    const text = await request.text();
    if (Buffer.byteLength(text) > maxBytes) return respond(413, {error:'Request too large'});
    const {system,prompt,schema,maxOutputTokens,modelId,audio} = JSON.parse(text);
    if (typeof system !== 'string' || system.length > 3500 || typeof prompt !== 'string' || prompt.length > 30000
      || schema?.type !== 'object' || !Number.isInteger(maxOutputTokens) || maxOutputTokens < 1 || maxOutputTokens > 3000
      || !directGeminiModels().some(model => model.id === modelId)
      || (audio !== undefined && (typeof audio !== 'string' || !/^[a-zA-Z0-9+/=]+$/.test(audio)))) {
      return respond(400, {error:'Invalid inference request'});
    }
    return respond(200, await callDirectGemini({
      system,prompt,schema,maxOutputTokens,modelId,audio:audio?Buffer.from(audio,'base64'):undefined,
    }));
  } catch {
    return respond(503, {error:'Gemini temporarily unavailable'});
  }
}

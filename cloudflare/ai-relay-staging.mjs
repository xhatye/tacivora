import relay from './ai-relay.mjs';

const authority = 'tacivora-ai-staging.eythax-eythube.workers.dev';
const response = (status) => Response.json({error:'Staging inference unavailable'}, {
 status, headers:{'Cache-Control':'no-store'}
});
export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  if (url.protocol !== 'https:' || url.host !== authority || url.pathname !== '/inference' || url.search) return response(404);
  if (request.method !== 'POST') return response(405);
  if (env.TACIVORA_STAGING_INFERENCE_ENABLED !== 'true' || !env.AI) return response(503);
  // Never run the production relay's optional audio transcription in QA.
  const textOnlyAI = {run(model, input) {
    if (model === '@cf/openai/whisper-large-v3-turbo' || 'audio' in input) {
      throw new Error('Unsupported staging request');
    }
    return env.AI.run(model, input);
  }};
  return relay.fetch(request, {AI:textOnlyAI, TACIVORA_AI_RELAY_KEY:env.TACIVORA_AI_RELAY_KEY});
 }
};

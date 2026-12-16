import {isIP} from 'node:net';
import {createCloudApp} from './cloud-app.mjs';

const methods = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']);
const retainedHeaders = new Set([
  'authorization', 'content-type', 'content-length', 'content-encoding', 'transfer-encoding',
  'origin', 'stripe-signature', 'user-agent', 'dnt', 'sec-gpc',
]);

export function createSupabaseHandler({
  app = createCloudApp(),
  origin = process.env.APP_ORIGIN,
  region = process.env.SB_REGION,
} = {}) {
  return function handle(request, response) {
    const url = new URL(request.url, 'https://tacivora.invalid');
    const path = url.pathname.match(/^\/(?:functions\/v1\/)?tacivora-api(\/api\/.*)$/)?.[1];
    const incomingOrigin = request.headers.origin;
    const allowedOrigin = incomingOrigin && incomingOrigin === origin ? incomingOrigin : null;
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('X-Robots-Tag', 'noindex, nofollow');
    response.setHeader('Vary', 'Origin');
    if (allowedOrigin) response.setHeader('Access-Control-Allow-Origin', allowedOrigin);

    function error(message, status) {
      response.statusCode = status;
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.end(JSON.stringify({error: message}));
    }
    if (!path) return error('Route introuvable.', 404);
    if (incomingOrigin && !allowedOrigin) return error('Origine non autorisée.', 403);
    if (region !== 'eu-west-3') return error('Région d’exécution indisponible.', 503);
    if (request.method === 'OPTIONS') {
      if (!allowedOrigin || !methods.has(request.headers['access-control-request-method'])) {
        return error('Origine ou méthode non autorisée.', 403);
      }
      response.setHeader('Access-Control-Allow-Methods', [...methods].join(', '));
      response.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
      response.setHeader('Access-Control-Max-Age', '300');
      response.setHeader('Vary', 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers');
      response.statusCode = 204;
      return response.end();
    }
    if (!methods.has(request.method)) return error('Méthode non autorisée.', 405);
    const webhook = path === '/api/billing/webhook' && request.method === 'POST';
    if (!allowedOrigin && !webhook && !['GET', 'HEAD'].includes(request.method)) {
      return error('Origine non autorisée.', 403);
    }

    const address = request.headers['cf-connecting-ip'];
    const clientIp = typeof address === 'string' && isIP(address) ? address : 'unknown';
    for (const key of Object.keys(request.headers)) {
      if (!retainedHeaders.has(key)) delete request.headers[key];
    }
    request.headers['x-forwarded-for'] = clientIp;
    request.headers['x-tacivora-client-ip'] = clientIp;
    url.searchParams.delete('forceFunctionRegion');
    request.url = path + url.search;
    return app(request, response);
  };
}

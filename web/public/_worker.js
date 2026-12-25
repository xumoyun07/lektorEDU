// Cloudflare Pages advanced mode: static SPA + /api/* proxy to the Express API on Render.
// Pages gives the app a hostname whose certificate chains to Google Trust Services -> GlobalSign,
// which older phones/trust stores accept; *.workers.dev currently uses Let's Encrypt Generation Y.
// This is the same proxy contract as cloudflare/worker/src/index.ts (the Workers mirror).
const API_ORIGIN = 'https://lektor-api-5uoj.onrender.com';

function apiRequest(request, url, apiOrigin) {
  const target = new URL(url.pathname + url.search, apiOrigin);
  const headers = new Headers(request.headers);
  headers.delete('host');
  // rate-limit per real visitor, not per Cloudflare egress IP
  headers.delete('x-forwarded-for');
  headers.delete('x-real-ip');
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) headers.set('x-forwarded-for', ip);
  headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
  const method = request.method.toUpperCase();
  return new Request(target, {
    method,
    headers,
    body: method === 'GET' || method === 'HEAD' ? null : request.body,
    redirect: 'manual',
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return fetch(apiRequest(request, url, (env && env.API_ORIGIN) || API_ORIGIN));
    }
    const response = await env.ASSETS.fetch(request);
    // Client-side routes (/app, /result/:id, /s/:slug, ...) are served by index.html.
    if (
      response.status === 404 &&
      request.method === 'GET' &&
      (request.headers.get('accept') || '').includes('text/html')
    ) {
      const index = new URL('/', url);
      return env.ASSETS.fetch(new Request(index.toString(), { method: 'GET', headers: request.headers }));
    }
    return response;
  },
};

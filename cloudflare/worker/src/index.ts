// Cloudflare Worker (Free plan): serves the built SPA from static assets and proxies /api/*
// to the Express API running on a free host (Render). Same-origin for the browser, so cookies
// and CORS stay simple. The Worker only shuffles bytes; no Node APIs, no containers.

interface Env {
  ASSETS: Fetcher;
  API_ORIGIN: string;
}

function apiRequest(request: Request, env: Env, url: URL): Request {
  const target = new URL(url.pathname + url.search, env.API_ORIGIN);
  const headers = new Headers(request.headers);
  headers.delete('host');
  // let the API rate-limit per real visitor instead of per Cloudflare egress IP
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
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return fetch(apiRequest(request, env, url));
    }
    return env.ASSETS.fetch(request);
  },

  // Keeps the free API instance warm: Render spins a free service down after 15 idle minutes.
  // Hits /api/ping, which does not touch the database, so the free Postgres can sleep too.
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      fetch(new URL('/api/ping', env.API_ORIGIN))
        .then(response => response.body?.cancel())
        .catch(() => {}),
    );
  },
} as ExportedHandler<Env>;

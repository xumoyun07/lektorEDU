// Cloudflare Worker front door: static SPA from ./web/dist, /api/* forwarded to an
// Express API running inside a Cloudflare Container (one Durable Object instance).
import { DurableObject } from 'cloudflare:workers';

interface Env {
  API_CONTAINER: DurableObjectNamespace;
  ASSETS: Fetcher;
  DATABASE_URL: string;
  WEB_ORIGIN?: string;
  SCORING_MODE?: string;
  DEEPSEEK_API_KEY?: string;
  GEMINI_API_KEY?: string;
  DEEPSEEK_MODEL?: string;
  GEMINI_MODEL?: string;
  DEEPSEEK_BASE_URL?: string;
  GEMINI_BASE_URL?: string;
  LLM_PROVIDERS?: string;
  LLM_TIMEOUT_MS?: string;
  LLM_PRICE_IN?: string;
  LLM_PRICE_OUT?: string;
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
  STORAGE?: string;
  R2_ACCOUNT_ID?: string;
  R2_BUCKET?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  MEDIA_RETENTION_DAYS?: string;
  ATTEMPT_ABANDON_DAYS?: string;
  RETENTION_DISABLED?: string;
}

const PORT = 5555;
const INACTIVITY_TIMEOUT_MS = 5 * 60 * 1000;

// Everything the container needs. Empty values are dropped so the API's own defaults apply.
const PASS_THROUGH = [
  'DATABASE_URL', 'WEB_ORIGIN', 'SCORING_MODE', 'DEEPSEEK_API_KEY', 'GEMINI_API_KEY',
  'DEEPSEEK_MODEL', 'GEMINI_MODEL', 'DEEPSEEK_BASE_URL', 'GEMINI_BASE_URL', 'LLM_PROVIDERS',
  'LLM_TIMEOUT_MS', 'LLM_PRICE_IN', 'LLM_PRICE_OUT', 'RESEND_API_KEY', 'MAIL_FROM', 'STORAGE',
  'R2_ACCOUNT_ID', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY',
  'MEDIA_RETENTION_DAYS', 'ATTEMPT_ABANDON_DAYS', 'RETENTION_DISABLED',
] as const;

function containerEnv(env: Env): Record<string, string> {
  const out: Record<string, string> = { NODE_ENV: 'production', PORT: String(PORT) };
  for (const key of PASS_THROUGH) {
    const value = env[key];
    if (typeof value === 'string' && value !== '') out[key] = value;
  }
  return out;
}

export class LektorContainer extends DurableObject<Env> {
  private starting: Promise<void> | undefined;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const container = ctx.container;
    if (container?.running) {
      void ctx.blockConcurrencyWhile(() => container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS));
    }
  }

  async fetch(request: Request): Promise<Response> {
    this.starting ??= this.startAndWaitForPort().finally(() => {
      this.starting = undefined;
    });
    await this.starting;
    const url = new URL(request.url);
    url.protocol = 'http:';
    url.host = 'container';
    const forwarded = new Request(url, request);
    forwarded.headers.delete('host');
    return this.ctx.container!.getTcpPort(PORT).fetch(forwarded);
  }

  private async startAndWaitForPort(): Promise<void> {
    const container = this.ctx.container!;
    if (!container.running) {
      container.start({
        image: container.images.base,
        instance: 'basic',
        enableInternet: true,
        env: containerEnv(this.env),
      });
    }
    await container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS);
    const port = container.getTcpPort(PORT);
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        const response = await port.fetch('http://container/api/health', { signal: AbortSignal.timeout(1000) });
        await response.body?.cancel();
        if (response.ok) return;
      } catch {
        // port not listening yet
      }
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error('API container did not become ready on port ' + PORT);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      const id = env.API_CONTAINER.idFromName('api');
      return env.API_CONTAINER.get(id).fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
} as ExportedHandler<Env>;


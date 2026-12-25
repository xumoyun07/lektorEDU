import fs from 'node:fs';
import path from 'node:path';

// tiny .env loader: no dotenv dependency, no surprises
function loadEnv() {
  const file = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!m || m[2] === '') continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
loadEnv();

// The public app prefers the Pages host (Google Trust Services -> GlobalSign chain). Older phones
// reject the Let's Encrypt Generation Y chain currently served on *.workers.dev. When WEB_ORIGIN
// is the workers.dev mirror, the canonical origin is the matching <worker>.pages.dev project;
// PUBLIC_ORIGIN can override this for a custom domain.
function pagesTwin(base: string): string | null {
  try {
    const url = new URL(base);
    if (!url.hostname.endsWith('.workers.dev')) return null;
    const worker = url.hostname.split('.')[0];
    return worker ? `https://${worker}.pages.dev` : null;
  } catch {
    return null;
  }
}

function originSet(base: string): string[] {
  const list = new Set<string>([base]);
  try {
    const url = new URL(base);
    const twin = url.hostname === 'localhost' ? '127.0.0.1' : url.hostname === '127.0.0.1' ? 'localhost' : null;
    if (twin) list.add(`${url.protocol}//${twin}:${url.port}`);
  } catch {
    // a malformed WEB_ORIGIN should not stop the server; the allowlist stays as given
  }
  return [...list];
}

const trimSlash = (origin: string) => origin.replace(/\/+$/, '');
const webOrigin = trimSlash(process.env.WEB_ORIGIN ?? 'http://localhost:5173');
const publicOrigin = trimSlash(process.env.PUBLIC_ORIGIN || pagesTwin(webOrigin) || webOrigin);

export const config = {
  port: Number(process.env.PORT ?? 5555),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://postgres:pw@localhost:55432/lektor',
  webOrigin,
  publicOrigin,
  // accept the Workers mirror, its Pages twin and the canonical origin (plus localhost twins)
  get webOrigins(): string[] {
    const twin = pagesTwin(this.webOrigin);
    return [...new Set([...originSet(this.webOrigin), ...(twin ? originSet(twin) : []), ...originSet(this.publicOrigin)])];
  },
  dataDir: path.resolve(process.cwd(), '.data'),
  sessionTtlMs: 30 * 24 * 60 * 60 * 1000,
  sessionCookie: 'lektor_session',
  isProd: process.env.NODE_ENV === 'production',
  // 'auto' uses the model when a key exists and the rubric otherwise,
  // 'model' refuses to start without a key, 'rubric' never calls out
  scoringMode: (process.env.SCORING_MODE ?? 'auto') as 'auto' | 'model' | 'rubric',
};

export const uploadsDir = path.join(config.dataDir, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
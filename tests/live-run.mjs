// Full live run through the deployed stack (Worker -> Render -> Neon), then cleanup.
import fs from 'node:fs';
import pg from 'pg';
const base = process.env.LIVE_APP_URL ?? 'https://lektor-edu.oilaviy-gazna.workers.dev';
let cookie = '';
async function call(method, path, body, timeoutMs = 180000) {
  const res = await fetch(base + path, { method, headers: { ...(cookie ? { cookie } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) });
  const set = res.headers.getSetCookie?.() ?? [];
  if (set.length) cookie = set.map(c => c.split(';')[0]).join('; ');
  const text = await res.text(); let json = null; try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
  return { status: res.status, json };
}
const words = 'The photograph shows a quiet street in the early morning. A woman carries a basket towards the market and two children wait near the bus stop. The light is soft, so the scene feels calm rather than busy, and the street is almost empty. In my view the image is about routine and the small habits that hold a neighbourhood together. '.repeat(2);
function answerFor(item) {
  const p = item.payload;
  if (p.kind === 'single_choice' || p.kind === 'gap_choice' || p.kind === 'yes_no' || p.kind === 'audio_dialogue') return { choice: 0 };
  if (p.kind === 'multi_gap') return { choices: p.gaps.map(() => 0) };
  if (p.kind === 'fill_letters') return { text: 'x' };
  if (p.kind === 'c_test') return { texts: p.segments.filter(s => typeof s !== 'string').map(() => 'x') };
  if (p.kind === 'highlight_passage') return { text: p.passage.split(/(?<=[.!?])\s+/)[0] };
  if (p.kind === 'listen_type') return { text: p.audioText };
  if (p.kind === 'interactive_write') return { text: words, followUp: words };
  if (p.kind === 'write_photo' || p.kind === 'write_prompt') return { text: words };
  return { mediaKey: 'demo.webm', durationMs: 30000, transcript: words };
}
const email = 'live-run+' + Date.now() + '@example.com';
let signup = await call('POST', '/api/auth/signup', { email, password: 'correct-horse-9', name: 'Live Run' });
console.log('signup', signup.status);
const start = await call('POST', '/api/attempts', {});
console.log('start attempt', start.status, start.json?.attempt?.id);
const attemptId = start.json.attempt.id;
let item = start.json.item; let count = 0;
while (item) {
  count += 1;
  const out = await call('POST', '/api/attempts/' + attemptId + '/answer', { position: item.position, response: answerFor(item), timeMs: 500 });
  if (out.status !== 200) { console.log('answer failed', item.position, out.status, JSON.stringify(out.json).slice(0, 160)); break; }
  if (out.json.done) break;
  item = out.json.item;
}
console.log('answered', count);
const submit = await call('POST', '/api/attempts/' + attemptId + '/submit', {}, 240000);
console.log('submit', submit.status, submit.json?.error ?? 'scores=' + JSON.stringify(submit.json?.scores?.overall ?? null));
let result = await call('GET', '/api/attempts/' + attemptId + '/result');
for (let i = 0; i < 40 && !result.json?.scores; i++) { await new Promise(r => setTimeout(r, 3000)); result = await call('GET', '/api/attempts/' + attemptId + '/result'); }
console.log('result', result.status, 'scored=' + Boolean(result.json?.scores), 'overall=' + (result.json?.scores?.overall ?? 'none'), 'items=' + (result.json?.items?.length ?? 0), 'status=' + result.json?.attempt?.status);
const share = await call('POST', '/api/attempts/' + attemptId + '/share', {});
console.log('share', share.status, share.json?.slug ? 'slug-created' : JSON.stringify(share.json).slice(0, 80));
if (share.json?.slug) {
  const pub = await call('GET', '/api/public/shares/' + share.json.slug);
  console.log('public share', pub.status, 'overall matches=' + (pub.json?.result?.overall === result.json?.scores?.overall));
  const rev = await call('DELETE', '/api/shares/' + share.json.id);
  const dead = await call('GET', '/api/public/shares/' + share.json.slug);
  console.log('revoke', rev.status, 'public after revoke', dead.status);
}
function envValue(text, key) {
  const line = text.split(/\r?\n/).find(l => l.startsWith(key + '='));
  if (!line) return undefined;
  let v = line.slice(key.length + 1).trim();
  if (/^['"].*['"]$/.test(v)) v = v.slice(1, -1);
  return v;
}
const envText = fs.readFileSync('Z:/training/det-clone/.env', 'utf8');
const cleanupUrl = process.env.LIVE_DATABASE_URL || envValue(envText, 'DATABASE_URL_UNPOOLED') || envValue(envText, 'DATABASE_URL');
const c = new pg.Client({ connectionString: cleanupUrl, ssl: { rejectUnauthorized: false } });
await c.connect();
const del = await c.query('delete from users where email = $1 returning id', [email]);
console.log('cleanup removed test users:', del.rowCount);
await c.end();
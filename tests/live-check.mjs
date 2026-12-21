// Live end-to-end check against the deployed stack, then clean up the test user.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const pg = (await import('pg')).default;
const app = process.env.LIVE_APP_URL ?? 'https://lektor-edu.oilaviy-gazna.workers.dev';
const email = 'live-check+' + Date.now() + '@example.com';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
p.setDefaultTimeout(120000);
await p.goto(app + '/login?mode=signup', { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.fill('#name', 'Live Check');
await p.fill('#email', email);
await p.fill('#password', 'correct-horse-9');
await p.click('button[type=submit]');
await p.waitForURL(app + '/app', { timeout: 120000 });
console.log('signup through live Worker: ok, landed on /app');
const greeting = await p.locator('h1').first().innerText();
console.log('home heading:', JSON.stringify(greeting.slice(0, 50)));
const started = await p.evaluate(async () => {
  const r = await fetch('/api/attempts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  return { status: r.status, body: (await r.text()).slice(0, 160) };
});
console.log('POST /api/attempts via live Worker:', started.status, started.body);
const listed = await p.evaluate(async () => { const r = await fetch('/api/attempts'); const j = await r.json(); return { status: r.status, n: j.attempts ? j.attempts.length : -1 }; });
console.log('GET /api/attempts:', JSON.stringify(listed));
await b.close();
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
import { createRequire } from 'node:module';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const b = await chromium.launch();
const ctx = await b.newContext();
const p = await ctx.newPage();
p.on('console', m => { if (m.type() === 'error') console.log('console error:', m.text().slice(0, 120)); });
await p.goto('http://127.0.0.1:4175/', { waitUntil: 'networkidle' });
p.on('requestfailed', r => console.log('failed:', r.url().slice(0, 110), r.failure() && r.failure().errorText));
await p.evaluate(async () => navigator.serviceWorker.ready);
await p.waitForTimeout(2500);
const info = await p.evaluate(async () => {
  const keys = await caches.keys();
  const out = {};
  for (const k of keys) { const c = await caches.open(k); const reqs = await c.keys(); out[k] = reqs.map(r => { const u = new URL(r.url); return u.pathname; }); }
  return out;
});
console.log('caches:', JSON.stringify(info).slice(0, 500));
console.log('controller:', await p.evaluate(() => navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : 'NONE'));
await ctx.setOffline(true);
try { await p.reload({ waitUntil: 'domcontentloaded', timeout: 10000 }); } catch (e) { console.log('reload err', String(e).slice(0, 100)); }
await p.waitForTimeout(1500);
console.log('urls', JSON.stringify(await p.evaluate(() => [...document.scripts].map(s => s.src && new URL(s.src).pathname))));
console.log('body len', (await p.locator('body').innerHTML().catch(() => '')).length, '| text', (await p.locator('body').innerText().catch(() => '')).slice(0, 60));
await b.close();
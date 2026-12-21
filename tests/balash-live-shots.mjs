import { createRequire } from 'node:module';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const app = 'https://lektor-edu.oilaviy-gazna.workers.dev';
const out = 'Z:/training/det-clone/replica/balash-audit/after';
const b = await chromium.launch();
const d = await b.newContext({ viewport: { width: 1440, height: 1000 } });
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
for (const [ctx, path, name, full] of [[d, '/', 'live-landing-1440', true], [m, '/login?mode=signup', 'live-signup-390', false], [d, '/login?mode=login', 'live-login-1440', false]]) {
  const p = await ctx.newPage();
  await p.goto(app + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/' + name + '.png', fullPage: full });
  console.log(name, await p.locator('h1').first().innerText().catch(() => '(no h1)'));
  await p.close();
}
await b.close();
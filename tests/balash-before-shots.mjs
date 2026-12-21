import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const app = 'http://127.0.0.1:5174';
const out = 'Z:/training/det-clone/replica/balash-audit/before';
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
async function shot(ctx, path, name, fullPage = true) {
  const p = await ctx.newPage();
  await p.goto(app + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + '/' + name + '.png', fullPage });
  await p.close();
}
const desktop = await b.newContext({ viewport: { width: 1440, height: 1000 } });
const mobile = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await shot(desktop, '/', 'landing-1440');
await shot(mobile, '/', 'landing-390');
await shot(desktop, '/login?mode=signup', 'signup-1440', false);
await shot(mobile, '/login?mode=signup', 'signup-390', false);
await shot(desktop, '/help', 'help-1440');
await shot(desktop, '/s/5fshncpsadw7fji4', 'share-1440');
await shot(desktop, '/s/5fshncpsadw7fji4/certificate', 'certificate-1440');
// logged-in pages
const email = 'smoke+1797847708711@example.com';
await desktop.request.post(app + '/api/auth/login', { data: { email, password: 'correct-horse-9' } });
await mobile.request.post(app + '/api/auth/login', { data: { email, password: 'correct-horse-9' } });
await shot(desktop, '/app', 'home-1440');
await shot(mobile, '/app', 'home-390');
await shot(desktop, '/result/2e9e6de5-b8ed-4a95-9a5c-e48861e79bdf', 'result-1440');
await shot(mobile, '/result/2e9e6de5-b8ed-4a95-9a5c-e48861e79bdf', 'result-390');
await shot(desktop, '/settings', 'settings-1440');
await shot(desktop, '/start', 'setup-1440');
await shot(desktop, '/certificate/2e9e6de5-b8ed-4a95-9a5c-e48861e79bdf', 'certificate-own-1440');
await b.close();
console.log('shots:', fs.readdirSync(out).join(', '));
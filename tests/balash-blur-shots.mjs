import { createRequire } from 'node:module';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const app = 'http://127.0.0.1:5174';
const out = 'Z:/training/det-clone/replica/balash-audit/after';
const b = await chromium.launch();
const d = await b.newContext({ viewport: { width: 1440, height: 1000 } });
await d.request.post(app + '/api/auth/login', { data: { email: 'smoke+1797847708711@example.com', password: 'correct-horse-9' } });
for (const [name, path] of [['landing-blur-1440', '/'], ['home-blur-1440', '/app']]) {
  const p = await d.newPage();
  await p.goto(app + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(400);
  await p.evaluate(() => { document.body.style.filter = 'blur(14px)'; });
  await p.screenshot({ path: out + '/' + name + '.png', fullPage: false });
  await p.close();
}
await b.close();
console.log('blur screenshots done');
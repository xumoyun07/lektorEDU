import { createRequire } from 'node:module';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const out = 'Z:/training/det-clone/replica/clone-screens';
const b = await chromium.launch();

// Russian landing, logged out
const ru = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ru.addInitScript(() => window.localStorage.setItem('lektor_lang', 'ru'));
const rp = await ru.newPage();
await rp.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await rp.waitForTimeout(700);
await rp.screenshot({ path: out + '/S00-landing-ru.png', fullPage: true });
console.log('shot landing ru');

// admin with a support ticket
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://127.0.0.1:5173/login', { waitUntil: 'networkidle' });
await p.getByRole('tab', { name: 'Sign in' }).click();
await p.fill('#email', 'demo+1797027210988@example.com');
await p.fill('#password', 'correct-horse-9');
await p.click('button[type=submit]');
await p.waitForURL('http://127.0.0.1:5173/app');
await p.goto('http://127.0.0.1:5173/admin', { waitUntil: 'networkidle' });
await p.waitForTimeout(600);
await p.getByRole('tab', { name: /Support/i }).click();
await p.waitForTimeout(400);
await p.screenshot({ path: out + '/S28-admin-support.png', fullPage: true });
console.log('shot admin support');
await b.close();
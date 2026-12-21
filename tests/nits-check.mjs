import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const app = 'http://127.0.0.1:5174';
const out = 'Z:/training/det-clone/replica/balash-audit/after';
const smoke = { email: 'smoke+1797847708711@example.com', password: 'correct-horse-9' };
const demo = { email: 'demo+1797027210988@example.com', password: 'correct-horse-9' };
const resultId = '2e9e6de5-b8ed-4a95-9a5c-e48861e79bdf';
const b = await chromium.launch();
const outLine = (k, v) => console.log((v ? 'ok   ' : 'FAIL ') + k);

const light = await b.newContext({ viewport: { width: 1440, height: 1000 } });
const dark = await b.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' });
const darkMobile = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', deviceScaleFactor: 2 });

// theme parity: automatic light/dark follows prefers-color-scheme
let p = await light.newPage();
await p.goto(app + '/', { waitUntil: 'networkidle' });
const lightBg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
outLine('light theme uses the light canvas', lightBg === 'rgb(246, 247, 251)');
await p.close();
p = await dark.newPage();
await p.goto(app + '/', { waitUntil: 'networkidle' });
const darkBg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
outLine('dark theme switches the canvas (prefers-color-scheme)', darkBg === 'rgb(11, 15, 21)');
await p.screenshot({ path: out + '/dark-landing-1440.png', fullPage: true });
await p.close();
p = await darkMobile.newPage();
await p.goto(app + '/login?mode=signup', { waitUntil: 'networkidle' });
await p.screenshot({ path: out + '/dark-signup-390.png' });
await p.close();
p = await dark.newPage();
await p.goto(app + '/login?mode=login', { waitUntil: 'networkidle' });
await p.screenshot({ path: out + '/dark-login-1440.png' });
await p.close();

await dark.request.post(app + '/api/auth/login', { data: smoke });
p = await dark.newPage();
await p.goto(app + '/app', { waitUntil: 'networkidle' });
await p.screenshot({ path: out + '/dark-home-1440.png' });
await p.goto(app + '/result/' + resultId, { waitUntil: 'networkidle' });
await p.waitForTimeout(500);
await p.screenshot({ path: out + '/dark-result-1440.png', fullPage: true });
await p.goto(app + '/settings', { waitUntil: 'networkidle' });
await p.screenshot({ path: out + '/dark-settings-1440.png', fullPage: true });
await p.close();

// Settings: radiogroup language, pointer ripple, dialog focus return
await light.request.post(app + '/api/auth/login', { data: smoke });
p = await light.newPage();
await p.goto(app + '/settings', { waitUntil: 'networkidle' });
const group = p.locator('[role=radiogroup][aria-labelledby="locale-label"]');
outLine('settings language is a role=radiogroup', (await group.count()) === 1);
outLine('language has two radio options and one is checked', (await group.locator('[role=radio]').count()) === 2 && (await group.locator('[role=radio][aria-checked=true]').count()) === 1);
const opener = p.getByRole('button', { name: /Delete my account/i });
await opener.scrollIntoViewIfNeeded();
const box = await opener.boundingBox();
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await p.mouse.down();
await p.waitForTimeout(60);
outLine('pointerdown creates a ripple inside the button', (await p.locator('.ripple').count()) === 1);
await p.mouse.up();
await p.waitForTimeout(800);
outLine('ripple is removed after the animation', (await p.locator('.ripple').count()) === 0);
outLine('pressing the delete action opens the dialog', (await p.locator('[role=dialog]').count()) === 1);
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
outLine('Escape closes the dialog', (await p.locator('[role=dialog]').count()) === 0);
const focused = await p.evaluate(() => document.activeElement && document.activeElement.textContent);
outLine('focus returns to the delete opener', typeof focused === 'string' && /Delete my account/i.test(focused));
await p.close();

// Optimistic admin status change: flip immediately, revert when the server refuses
await light.request.post(app + '/api/auth/login', { data: demo });
p = await light.newPage();
await p.goto(app + '/admin', { waitUntil: 'networkidle' });
await p.waitForTimeout(600);
let patched = false;
await p.route('**/api/admin/items/*', async route => {
  if (route.request().method() === 'PATCH') {
    patched = true;
    await new Promise(r => setTimeout(r, 500));
    await route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"forced"}' });
  } else {
    await route.continue();
  }
});
const rows = p.locator('.list li.attempt-row');
let idx = -1;
for (let i = 0; i < Math.min(await rows.count(), 80); i++) {
  if (await rows.nth(i).getByRole('button', { name: 'Retire' }).count()) { idx = i; break; }
}
if (idx >= 0) {
  const row = rows.nth(idx);
  const before = (await row.locator('.pill').first().innerText()).trim();
  await row.getByRole('button', { name: 'Retire' }).click();
  await p.waitForTimeout(120);
  const optimistic = (await row.locator('.pill').first().innerText()).trim();
  await p.waitForTimeout(900);
  const reverted = (await row.locator('.pill').first().innerText()).trim();
  const shownError = (await p.locator('.error').count()) > 0;
  outLine('admin status flips before the request resolves (' + before + ' -> ' + optimistic + ')', patched && before === 'published' && optimistic === 'retired');
  outLine('admin status reverts and an error appears when the request fails', reverted === 'published' && shownError);
} else {
  console.log('(no published admin row found; optimistic UI check skipped)');
}
await p.close();

await b.close();
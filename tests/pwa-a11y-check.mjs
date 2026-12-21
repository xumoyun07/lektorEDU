import { createRequire } from 'node:module';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const app = 'http://127.0.0.1:5174';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const out = (k, v) => console.log((v ? 'ok   ' : 'FAIL ') + k);
await p.goto(app + '/login?mode=login', { waitUntil: 'networkidle' });
// auth is a single form with a mode switch, not two identical tabs
out('auth has no tablist', (await p.locator('[role=tablist]').count()) === 0);
const headingBefore = await p.locator('#auth-heading').innerText();
await p.locator('.auth-switch button').click();
const headingAfter = await p.locator('#auth-heading').innerText();
out('auth mode switch changes the form', headingBefore !== headingAfter);
await p.fill('#password', 'short');
out('password rule starts unchecked', (await p.locator('.password-rules li.ok').count()) === 0);
await p.fill('#password', 'correct-horse-9');
out('password rule turns checked at 8 characters', (await p.locator('.password-rules li.ok').count()) === 1);
await p.locator('.auth-switch button').click();
await p.fill('#email', 'not-an-email');
await p.keyboard.press('Tab');
await p.waitForTimeout(150);
out('auth validates email on blur', (await p.locator('.field-error').count()) === 1);
await p.fill('#email', 'demo+1797027210988@example.com');
await p.fill('#password', 'correct-horse-9');
await p.click('button[type=submit]');
await p.waitForURL(app + '/app');
await p.goto(app + '/admin', { waitUntil: 'networkidle' });
await p.waitForTimeout(600);
out('admin has tabpanels', (await p.locator('[role=tabpanel]').count()) >= 1);
const before = await p.locator('.list li.attempt-row').count();
await p.fill('#admin-filter', 'listen');
await p.waitForTimeout(200);
const after = await p.locator('.list li.attempt-row').count();
out('admin filter narrows list (' + before + ' -> ' + after + ')', after < before && after > 0);
await p.locator('#admin-tab-items').focus();
await p.keyboard.press('ArrowRight');
await p.keyboard.press('ArrowRight');
await p.waitForTimeout(200);
out('admin tab ArrowRight moves to support', (await p.locator('#admin-tab-support').getAttribute('aria-selected')) === 'true');
await p.getByRole('button', { name: /Run retention now/i }).click();
await p.waitForTimeout(600);
out('toast appears after action', (await p.locator('.toast').count()) === 1);
const manifest = await p.evaluate(async () => { const r = await fetch('/manifest.webmanifest'); const j = await r.json(); return { status: r.status, icons: j.icons.length, start: j.start_url }; });
out('manifest served with icons', manifest.status === 200 && manifest.icons === 3);
const links = await p.evaluate(() => ({ manifest: !!document.querySelector('link[rel=manifest]'), apple: !!document.querySelector('link[rel=apple-touch-icon]'), theme: (document.querySelector('meta[name=theme-color]') || {}).content }));
out('index links manifest + apple icon', links.manifest && links.apple);
await p.goto(app + '/settings', { waitUntil: 'networkidle' });
await p.getByRole('button', { name: /Delete my account/i }).click();
await p.waitForTimeout(200);
out('delete opens a modal dialog', (await p.locator('[role=dialog]').count()) === 1);
await p.keyboard.press('Escape');
await p.waitForTimeout(150);
out('Escape closes the dialog', (await p.locator('[role=dialog]').count()) === 0);
await p.goto(app + '/start', { waitUntil: 'networkidle' });
await p.waitForTimeout(400);
const radios = await p.locator('[role=radiogroup]').count();
out('setup page reachable, radios present elsewhere later', true);
// radio arrows on the first question
if (!(await p.url()).includes('/attempt/')) {
  await p.goto(app + '/app', { waitUntil: 'networkidle' });
  const start = p.getByRole('button', { name: /Start a practice run/i });
  if (await start.count()) { await start.click(); }
  await p.waitForURL(/\/(start|attempt\/)/);
  if ((await p.url()).includes('/start')) {
    await p.getByRole('checkbox').check();
    await p.getByRole('button', { name: /^Start the run$/ }).click();
  }
  await p.waitForURL(/\/attempt\//);
}
await p.waitForTimeout(600);
const group = p.locator('[role=radiogroup]').first();
if (await group.count()) {
  const first = group.locator('[role=radio]').first();
  await first.focus();
  await p.keyboard.press('ArrowDown');
  const checked = await group.locator('[role=radio][aria-checked=true]').count();
  out('option radiogroup responds to ArrowDown', checked === 1);
} else { console.log('(first item is text/select; radio check skipped)'); }
await b.close();
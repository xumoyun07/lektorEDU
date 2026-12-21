// Screenshots of the running clone, for replica-diff and for the build log.
//   node tests/shots.mjs <email> <password> <attemptId> <slug>
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');

const [, , email, password, attemptId, slug] = process.argv;
const app = 'http://127.0.0.1:5173';
const outDir = 'Z:/training/det-clone/replica/clone-screens';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', err => errors.push(String(err)));

async function shot(name, url, full = false) {
  await page.goto(app + url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: full });
  console.log('shot', name, url);
}

await shot('S00-landing', '/', true);
await shot('S03-login', '/login');

await page.getByRole('tab', { name: 'Sign in' }).click();
await page.fill('#email', email);
await page.fill('#password', password);
await page.click('button[type=submit]');
await page.waitForURL(`${app}/app`);
await page.waitForTimeout(700);
await page.screenshot({ path: `${outDir}/S06-home.png`, fullPage: true });
console.log('shot S06-home /');

await shot('S21-result', `/result/${attemptId}`, true);
await shot('S25b-public-share', `/s/${slug}`, true);
await shot('S28-admin', '/admin', true);
await page.getByRole('button', { name: /Add an item/i }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: outDir + '/S28-admin-new-item.png', fullPage: true });
console.log('shot S28-admin-new-item');
await shot('S14-setup', '/start', true);
await shot('S24-settings', '/settings', true);
await shot('S05-forgot', '/forgot');
await shot('S25-help', '/help', true);

// a live attempt: question one
await page.goto(`${app}/app`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Start a practice run/i }).click();
await page.waitForURL(/\/start/);
await page.waitForTimeout(300);
await page.getByRole('checkbox').check();
await page.getByRole('button', { name: /^Start the run$/ }).click();
await page.waitForURL(/\/attempt\//);
await page.waitForTimeout(600);
await page.screenshot({ path: `${outDir}/S12-item-1.png`, fullPage: true });
console.log('shot S12-item-1', page.url());

// answer the first question to see the second one
const firstOption = page.locator('.option').first();
if (await firstOption.count()) {
  await firstOption.click();
  await page.getByRole('button', { name: /Next question/i }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${outDir}/S12-item-2.png`, fullPage: true });
  console.log('shot S12-item-2');
}

// certificate
await shot('S23-certificate', '/certificate/' + attemptId, true);

// Russian interface: the same home screen with the language set
const ru = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ru.addInitScript(() => window.localStorage.setItem('lektor_lang', 'ru'));
const rupage = await ru.newPage();
await rupage.goto(app + '/login', { waitUntil: 'networkidle' });
await rupage.getByRole('tab', { name: /Войти/i }).click();
await rupage.fill('#email', email);
await rupage.fill('#password', password);
await rupage.click('button[type=submit]');
await rupage.waitForURL(app + '/app');
await rupage.waitForTimeout(700);
await rupage.screenshot({ path: outDir + '/S06-home-ru.png', fullPage: true });
console.log('shot S06-home-ru');
await rupage.goto(app + '/result/' + attemptId, { waitUntil: 'networkidle' });
await rupage.waitForTimeout(600);
await rupage.screenshot({ path: outDir + '/S21-result-ru.png', fullPage: true });
console.log('shot S21-result-ru');
await rupage.goto(app + '/settings', { waitUntil: 'networkidle' });
await rupage.waitForTimeout(500);
await rupage.screenshot({ path: outDir + '/S24-settings-ru.png', fullPage: true });
console.log('shot S24-settings-ru');

// mobile
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const mpage = await mobile.newPage();
await mpage.goto(app + '/login', { waitUntil: 'networkidle' });
await mpage.screenshot({ path: `${outDir}/S03-login-mobile.png`, fullPage: true });
await mpage.getByRole('tab', { name: 'Sign in' }).click();
await mpage.fill('#email', email);
await mpage.fill('#password', password);
await mpage.click('button[type=submit]');
await mpage.waitForURL(`${app}/app`);
await mpage.waitForTimeout(600);
await mpage.screenshot({ path: `${outDir}/S06-home-mobile.png`, fullPage: true });
await mpage.goto(`${app}/result/${attemptId}`, { waitUntil: 'networkidle' });
await mpage.waitForTimeout(500);
await mpage.screenshot({ path: `${outDir}/S21-result-mobile.png`, fullPage: true });
console.log('shot mobile');

await browser.close();
if (errors.length) {
  console.log('CONSOLE ERRORS:');
  for (const error of [...new Set(errors)]) console.log(' -', error.slice(0, 200));
} else {
  console.log('no console errors');
}
import { createRequire } from 'node:module';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const app = 'http://127.0.0.1:5174';
const out = 'Z:/training/det-clone/replica/ui-audit/after';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addInitScript(() => window.localStorage.setItem('lektor_lang', 'ru'));
const p = await ctx.newPage();
const pages = [
  ['help-ru', '/help'],
  ['login-ru', '/login?mode=login'],
  ['forgot-ru', '/forgot'],
  ['verify-bad-ru', '/verify?token=not-a-token'],
  ['share-ru', '/s/' + process.argv[2]],
  ['certificate-ru', '/s/' + process.argv[2] + '/certificate'],
];
for (const [name, path] of pages) {
  await p.goto(app + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);
  const lang = await p.evaluate(() => document.documentElement.lang);
  const heading = await p.locator('h1').first().innerText().catch(() => '');
  const langBtn = await p.getByRole('button', { name: /Interface language/i }).first().innerText().catch(() => '(none)');
  console.log(name, '| lang=' + lang, '| h1=' + JSON.stringify(heading.slice(0, 50)), '| switch=' + JSON.stringify(langBtn));
  await p.screenshot({ path: out + '/' + name + '.png', fullPage: name === 'help-ru' });
}
await b.close();
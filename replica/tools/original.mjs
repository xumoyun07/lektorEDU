// Screenshots of the ORIGINAL from public pages only, at the clone's viewport.
// Heavy JS marketing sites never reach networkidle, so a timeout is tolerated:
// we wait, screenshot, and record whatever the page rendered by then.
//   node tests/original.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');

const outDir = 'Z:/training/det-clone/replica/screens';
fs.mkdirSync(outDir, { recursive: true });

const targets = [
  { name: 'O-S01-home', url: 'https://englishtest.duolingo.com/' },
  { name: 'O-S02-pricing', url: 'https://englishtest.duolingo.com/pricing' },
  { name: 'O-S03-help-structure', url: 'https://testcenter.zendesk.com/hc/en-us/articles/39104891663245-Test-Structure' },
];

async function capture(page, url, file) {
  try {
    await page.goto(url, { waitUntil: 'commit', timeout: 30000 });
  } catch {
    console.log('     (navigation still settling, capturing anyway)');
  }
  await page.waitForTimeout(5000);
  await page.screenshot({ path: file });
  const title = await page.title().catch(() => '');
  const text = await page.locator('body').innerText().then(t => t.replace(/\s+/g, ' ').slice(0, 140)).catch(() => '');
  console.log('ok   ' + file.split('/').pop() + '  title=' + JSON.stringify(title));
  console.log('     ' + text);
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

for (const target of targets) {
  await capture(page, target.url, outDir + '/' + target.name + '.png');
}

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const mpage = await mobile.newPage();
await capture(mpage, 'https://englishtest.duolingo.com/', outDir + '/O-S01-home-mobile.png');

await browser.close();

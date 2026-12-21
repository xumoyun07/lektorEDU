import { createRequire } from 'node:module';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const app = 'http://127.0.0.1:5174';
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['microphone', 'camera'] });
const page = await context.newPage();
const email = `kinds+${Date.now()}@example.com`;
await page.goto(app + '/login?mode=signup', { waitUntil: 'networkidle' });
await page.fill('#name', 'Kinds Test');
await page.fill('#email', email);
await page.fill('#password', 'correct-horse-9');
await page.click('button[type=submit]');
await page.waitForURL(app + '/app');
await page.getByRole('button', { name: /Start a practice run/i }).click();
await page.waitForURL(/\/start/);
await page.getByRole('checkbox').check();
await page.getByRole('button', { name: /^Start the run$/ }).click();
await page.waitForURL(/\/attempt\//);
const id = page.url().split('/attempt/')[1];
const seen = [];
const errors = [];
page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
const filler = 'The photograph shows a quiet street in the early morning. A woman carries a basket towards the market, and two children wait near the bus stop. The light is soft, so the scene feels calm rather than busy, and the street is almost empty. In my view the image is about routine and the small habits that hold a neighbourhood together, which is why I find it quietly hopeful. '.repeat(2);
for (let step = 0; step < 14; step++) {
  await page.waitForTimeout(400);
  const state = await page.evaluate(async (attemptId) => {
    const res = await fetch('/api/attempts/' + attemptId);
    return res.json();
  }, id);
  const item = state.item;
  if (!item) break;
  const kind = item.payload.kind;
  seen.push(kind);
  console.log('step', step, 'kind', kind);
  const blank = await page.locator('.app-main .card h2').count();
  if (!blank) { console.log('BLANK card at step', step, kind); break; }
  if (kind === 'single_choice' || kind === 'gap_choice' || kind === 'yes_no' || kind === 'audio_dialogue') {
    await page.locator('.option').first().click();
  } else if (kind === 'highlight_passage') {
    await page.locator('.option').first().click();
  } else if (kind === 'multi_gap') {
    const selects = page.locator('select.option');
    const count = await selects.count();
    for (let i = 0; i < count; i++) await selects.nth(i).selectOption({ index: 1 });
  } else if (kind === 'fill_letters' || kind === 'c_test') {
    const inputs = page.locator('.card input[type=text]');
    const count = await inputs.count();
    for (let i = 0; i < count; i++) await inputs.nth(i).fill('test');
  } else if (kind === 'write_photo' || kind === 'write_prompt') {
    await page.locator('textarea').first().fill(filler);
  } else if (kind === 'interactive_write') {
    await page.locator('textarea').first().fill(filler);
    const areas = page.locator('textarea');
    if (await areas.count() > 1) await areas.nth(1).fill(filler);
  } else if (kind === 'listen_type') {
    await page.locator('textarea').first().fill('The bus leaves at eight in the morning.');
  } else if (kind === 'speak_photo' || kind === 'speak_prompt') {
    await page.getByRole('button', { name: /Record answer/i }).click();
    await page.waitForTimeout(1500);
    const uiState = await page.locator('.recorder').innerText().catch(() => '');
    console.log('     recorder shows:', uiState.replace(/\s+/g, ' ').slice(0, 400));
    const stopButton = page.getByRole('button', { name: /Stop/i });
    if (await stopButton.count()) {
      await stopButton.click();
      await page.waitForTimeout(2500);
    } else {
      console.log('     no Stop button, skipping this item');
      break;
    }
  }
  const next = page.getByRole('button', { name: /Next question/i });
  await next.waitFor();
  if (await next.isDisabled()) { console.log('DISABLED next at step', step, kind); break; }
  await next.click();
  await page.waitForTimeout(700);
  if (page.url().includes('/result/')) break;
}
console.log('kind sequence:', seen.join(', '));
const distinct = new Set(seen);
console.log('distinct kinds:', [...distinct].join(', '));
console.log('new kinds seen:', [...distinct].filter(k => ['yes_no','fill_letters','c_test','highlight_passage','interactive_write','audio_dialogue'].includes(k)).join(', ') || '(none in this run)');
console.log('page errors:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
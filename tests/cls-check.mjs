import { createRequire } from 'node:module';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const app = process.argv[2] ?? 'http://127.0.0.1:5174';
const slug = process.argv[3];
const attemptId = process.argv[4];
const owner = process.argv[5] ?? 'demo+1797027210988@example.com';
const b = await chromium.launch();
async function measure(ctx, path, login) {
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  const client = await ctx.newCDPSession(page);
  await client.send('Network.enable');
  await client.send('Network.setCacheDisabled', { cacheDisabled: true });
  await client.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  if (login) {
    await ctx.request.post(app + '/api/auth/login', { data: { email: login.email, password: login.password } });
  }
  await page.goto(app + path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  const v = await page.evaluate(() => window.__cls);
  console.log(path.padEnd(34), 'CLS', v.toFixed(3));
  await page.close();
}
const mctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await measure(mctx, '/', null);
await measure(mctx, '/login', null);
await measure(mctx, '/help', null);
await measure(mctx, '/s/' + slug, null);
await measure(mctx, '/s/' + slug + '/certificate', null);
const actx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await measure(actx, '/result/' + attemptId, { email: owner, password: 'correct-horse-9' });
await measure(actx, '/app', { email: owner, password: 'correct-horse-9' });
await b.close();
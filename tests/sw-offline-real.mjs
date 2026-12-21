import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require = createRequire('Z:/training/fitbod-clone/package.json');
const { chromium } = require('playwright');
const b = await chromium.launch();
const ctx = await b.newContext();
const p = await ctx.newPage();
await p.goto('http://127.0.0.1:4175/', { waitUntil: 'networkidle' });
await p.evaluate(async () => navigator.serviceWorker.ready);
await p.waitForTimeout(2500);
// stop the preview server for real, not via emulation
execFileSync('powershell', ['-NoProfile', '-Command', "$c = Get-NetTCPConnection -State Listen -LocalPort 4175 -ErrorAction SilentlyContinue; foreach ($x in $c) { Stop-Process -Id $x.OwningProcess -Force -ErrorAction SilentlyContinue }"], { stdio: 'ignore' });
await p.waitForTimeout(800);
try { await p.reload({ waitUntil: 'domcontentloaded', timeout: 15000 }); } catch (e) { console.log('reload err:', String(e).slice(0, 90)); }
await p.waitForTimeout(1200);
const text = await p.locator('body').innerText().catch(() => '');
console.log('offline (server stopped) body:', JSON.stringify(text.slice(0, 90).replace(/\s+/g, ' ')));
await b.close();
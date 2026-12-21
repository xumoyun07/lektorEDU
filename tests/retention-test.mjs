// Retention, end to end: an old recording is deleted, a fresh one survives,
// and the report counts what happened.
//   node tests/retention-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const base = process.argv[2] ?? 'http://127.0.0.1:5555';
const uploads = path.resolve('.data/uploads');
fs.mkdirSync(uploads, { recursive: true });

let cookie = '';
async function call(method, pathname, body) {
  const res = await fetch(base + pathname, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  if (setCookie.length) cookie = setCookie.map(c => c.split(';')[0]).join('; ');
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
  return { status: res.status, json };
}

const results = [];
function check(ok, label) {
  results.push(ok);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`);
}

// fixtures: one ancient recording, one from a minute ago
const oldFile = path.join(uploads, 'retention-old.webm');
const freshFile = path.join(uploads, 'retention-fresh.webm');
fs.writeFileSync(oldFile, Buffer.alloc(2048));
fs.writeFileSync(freshFile, Buffer.alloc(1024));
const ancient = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
fs.utimesSync(oldFile, ancient, ancient);

const adminEmail = `retention+${Date.now()}@example.com`;
await call('POST', '/api/auth/signup', { email: adminEmail, password: 'correct-horse-9', name: 'Retention' });
execFileSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'server/src/promote.ts', adminEmail], { stdio: 'pipe' });

const forbidden = await (async () => {
  const saved = cookie;
  cookie = '';
  await call('POST', '/api/auth/signup', { email: `plain+${Date.now()}@example.com`, password: 'correct-horse-9' });
  const res = await call('POST', '/api/admin/retention', {});
  cookie = saved;
  return res.status;
})();
check(forbidden === 403, 'a plain user cannot run retention');

const run = await call('POST', '/api/admin/retention', {});
check(run.status === 200, 'admin runs retention');
check(run.json.report.mediaDeleted >= 1, `deleted ${run.json.report.mediaDeleted} old media file(s)`);
check(!fs.existsSync(oldFile), 'the 90 day old recording is gone');
check(fs.existsSync(freshFile), 'the fresh recording is untouched');
check(run.json.report.bytesFreed >= 2048, `freed ${run.json.report.bytesFreed} bytes`);

const again = await call('POST', '/api/admin/retention', {});
check(again.status === 200 && again.json.report.mediaDeleted === 0, 'a second run deletes nothing new (idempotent)');

fs.unlinkSync(freshFile);
const failed = results.filter(r => !r).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

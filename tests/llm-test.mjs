// Proves the model-grading path without a real key: a stub stands in for DeepSeek.
//   node node_modules/tsx/dist/cli.mjs tests/llm-test.mjs
// Checks: a stub verdict is parsed into points, the result is cached, a broken
// provider falls through to the offline rubric instead of failing the submit.
import http from 'node:http';
import { spawn } from 'node:child_process';

const STUB_PORT = 5599;
const API_PORT = 5560;
const BASE = `http://127.0.0.1:${API_PORT}`;
let mode = 'ok';
let calls = 0;

const stub = http.createServer((req, res) => {
  if (!req.url?.includes('/chat/completions')) { res.writeHead(404).end(); return; }
  calls += 1;
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    if (mode === 'fail') {
      res.writeHead(500, { 'content-type': 'application/json' }).end('{"error":"boom"}');
      return;
    }
    const verdict = JSON.stringify({ task: 8, language: 7, cohesion: 6, note: 'stub verdict' });
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
      choices: [{ message: { content: verdict } }],
    }));
  });
});

await new Promise(resolve => stub.listen(STUB_PORT, '127.0.0.1', resolve));

const child = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'server/src/index.ts'], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    PORT: String(API_PORT),
    DEEPSEEK_API_KEY: 'stub-key',
    DEEPSEEK_BASE_URL: `http://127.0.0.1:${STUB_PORT}`,
    GEMINI_API_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
child.stdout.on('data', () => {});
child.stderr.on('data', d => process.stderr.write('[api] ' + d));

async function waitForApi() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error('api did not start');
}

let cookie = '';
async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  if (setCookie.length) cookie = setCookie.map(c => c.split(';')[0]).join('; ');
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

function answerFor(item, nonce) {
  const p = item.payload;
  if (p.kind === 'single_choice' || p.kind === 'gap_choice') return { choice: 0 };
  if (p.kind === 'multi_gap') return { choices: p.gaps.map(() => 0) };
  if (p.kind === 'listen_type') return { text: p.audioText };
  // the nonce makes each run a cache miss, exactly like a candidate writing fresh words
  if (p.kind === 'write_photo' || p.kind === 'write_prompt')
    return { text: 'Cities change slowly, and then all at once. I would make the river path safe for cyclists first, because it links three schools and the hospital. However, a path only works if it is continuous, so the budget should follow the route rather than the neighbourhood. ' + nonce };
  return { mediaKey: 'stub.webm', durationMs: 40000, transcript: 'I would describe the scene as calm and a little nostalgic. The people seem relaxed, the street is quiet, and the light suggests it is early in the morning. ' + nonce };
}

async function runAttempt(nonce = 'alpha') {
  const email = `llm+${Date.now()}@example.com`;
  const signup = await call('POST', '/api/auth/signup', { email, password: 'correct-horse-9', name: 'LLM Test' });
  if (signup.status !== 201) throw new Error('signup failed ' + signup.status);
  const start = await call('POST', '/api/attempts', {});
  let item = start.json.item;
  while (item) {
    const out = await call('POST', `/api/attempts/${start.json.attempt.id}/answer`, {
      position: item.position, response: answerFor(item, nonce), timeMs: 3000,
    });
    if (out.status !== 200) throw new Error('answer failed ' + JSON.stringify(out.json));
    if (out.json.done) break;
    item = out.json.item;
  }
  const submit = await call('POST', `/api/attempts/${start.json.attempt.id}/submit`);
  return { attemptId: start.json.attempt.id, submit };
}

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`);
}

try {
  await waitForApi();

  // 1. a working provider
  mode = 'ok';
  const first = await runAttempt('alpha-' + Date.now());
  check(first.submit.status === 200, 'submit returns 200 with a model configured');
  check(Number.isInteger(first.submit.json.scores?.overall), 'scores come back with the model path');
  check(calls > 0, `the model was actually called (${calls} calls)`);

  // 2. the cache, tested directly instead of through a run: same words, one call
  process.env.DEEPSEEK_API_KEY = 'stub-key';
  process.env.DEEPSEEK_BASE_URL = `http://127.0.0.1:${STUB_PORT}`;
  const { gradeText } = await import('../server/src/llm.ts');
  const pg = (await import('pg')).default;
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://postgres:pw@localhost:55432/lektor' });
  const { rows } = await pool.query('select id from items limit 1');
  const itemId = rows[0].id;
  const before = calls;
  const unique = 'cache-probe-' + Date.now();
  const v1 = await gradeText({ itemId, prompt: 'Describe the photo', answer: 'A calm morning street. ' + unique, minWords: 30, kind: 'write_prompt' });
  const v2 = await gradeText({ itemId, prompt: 'Describe the photo', answer: 'A calm morning street. ' + unique, minWords: 30, kind: 'write_prompt' });
  check(Boolean(v1 && v2) && v1.points === v2.points, 'the same answer gets the same verdict twice');
  check(calls - before === 1, `the second identical answer costs nothing (calls: ${calls - before})`);
  check(v1.model === 'deepseek-chat', 'the verdict records which model graded it');
  const cached = await pool.query('select count(*)::int as n from scoring_cache');
  check(cached.rows[0].n > 0, `verdicts are cached in the database (${cached.rows[0].n} rows)`);
  await pool.end();

  // 3. a broken provider must not break the submit
  mode = 'fail';
  calls = 0;
  const broken = await runAttempt('broken-' + Date.now());
  check(broken.submit.status === 200, 'submit still succeeds when the model is down');
  check(Number.isInteger(broken.submit.json.scores?.overall), 'the offline rubric fills in');
  check(calls >= 3, `retries happened before giving up (${calls} calls)`);
} finally {
  child.kill();
  stub.close();
}

const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
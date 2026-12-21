// Live probe of the real model path. Needs a key in .env, not a stub.
//   node node_modules/tsx/dist/cli.mjs tests/live-llm.mjs
// It grades one written answer through the same gradeText() the API uses,
// then the same answer again to prove the cache, and reports cost and latency.
import fs from 'node:fs';
import path from 'node:path';

// load .env the same way the server does
const envFile = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!match || match[2] === '') continue;
    if (process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

const hasKey = Boolean(process.env.DEEPSEEK_API_KEY || process.env.GEMINI_API_KEY);
if (!hasKey) {
  console.error('No key found. Put DEEPSEEK_API_KEY=... in .env, or set SCORING_MODE=model to make this fail loudly everywhere.');
  process.exit(2);
}

const { gradeText, scoringStatus } = await import('../server/src/llm.ts');
const { pool, q } = await import('../server/src/db.ts');

const status = scoringStatus();
console.log('engine:', JSON.stringify(status));

const rows = await q('select id from items limit 1');
if (!rows.length) {
  console.error('The item bank is empty. Run npm run db:seed first.');
  process.exit(2);
}

const answer = 'The photograph shows a narrow street just after sunrise. A woman carries a basket towards the market, and two children wait by the bus stop. The light is soft, so the scene feels calm rather than busy. In my view the image is about routine and the small habits that hold a neighbourhood together, which is why I find it quietly hopeful.';
const unique = ' probe-' + Date.now();

const started = Date.now();
const first = await gradeText({ itemId: rows[0].id, prompt: 'Describe the photo and say what you think is happening.', answer: answer + unique, minWords: 40, kind: 'write_prompt' });
const firstMs = Date.now() - started;

if (!first) {
  console.error('The provider returned nothing usable. Check the key, the model name and the network.');
  await pool.end();
  process.exit(1);
}

const secondStart = Date.now();
const second = await gradeText({ itemId: rows[0].id, prompt: 'Describe the photo and say what you think is happening.', answer: answer + unique, minWords: 40, kind: 'write_prompt' });
const secondMs = Date.now() - secondStart;

const results = [];
const check = (ok, label) => { results.push(ok); console.log((ok ? 'ok   ' : 'FAIL ') + label); };

check(Number.isFinite(first.points) && first.points >= 0 && first.points <= 10, `a verdict came back: ${first.points}/10 from ${first.model}`);
check(firstMs < 25000, `first call took ${firstMs} ms`);
check(Boolean(second), 'the second identical call returned a verdict');
check(second.model.includes('cached'), `the second call was served from cache: ${second.model}`);
check(secondMs < 1000, `cache hit took ${secondMs} ms`);
check(first.points === second.points, 'the same answer got the same number twice');

const cached = await q('select count(*)::int as n from scoring_cache');
check(cached[0].n > 0, `scoring_cache holds ${cached[0].n} verdicts`);

await pool.end();
const failed = results.filter(r => !r).length;
console.log('\n' + (results.length - failed) + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
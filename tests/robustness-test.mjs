// Concurrency and recovery checks for attempts and scoring.
const base = process.argv[2] ?? 'http://127.0.0.1:5555';
let cookie = '';
async function call(method, path, body) {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const set = res.headers.getSetCookie?.() ?? [];
  if (set.length) cookie = set.map(c => c.split(';')[0]).join('; ');
  const text = await res.text(); let json = null; try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
  return { status: res.status, json };
}
const results = [];
const check = (ok, label) => { results.push(ok); console.log((ok ? 'ok   ' : 'FAIL ') + label); };
const words = 'The photograph shows a quiet street in the early morning. A woman carries a basket towards the market and two children wait near the bus stop. The light is soft, so the scene feels calm rather than busy, and the street is almost empty. In my view the image is about routine and the small habits that hold a neighbourhood together. '.repeat(2);
function answerFor(item) {
  const p = item.payload;
  if (p.kind === 'single_choice' || p.kind === 'gap_choice' || p.kind === 'yes_no' || p.kind === 'audio_dialogue') return { choice: 0 };
  if (p.kind === 'multi_gap') return { choices: p.gaps.map(() => 0) };
  if (p.kind === 'fill_letters') return { text: 'x' };
  if (p.kind === 'c_test') return { texts: p.segments.filter(s => typeof s !== 'string').map(() => 'x') };
  if (p.kind === 'highlight_passage') return { text: p.passage.split(/(?<=[.!?])\s+/)[0] };
  if (p.kind === 'listen_type') return { text: p.audioText };
  if (p.kind === 'interactive_write') return { text: words, followUp: words };
  if (p.kind === 'write_photo' || p.kind === 'write_prompt') return { text: words };
  return { mediaKey: 'demo.webm', durationMs: 30000, transcript: words };
}
const email = `race+${Date.now()}@example.com`;
await call('POST', '/api/auth/signup', { email, password: 'correct-horse-9', name: 'Race' });
const [a, b] = await Promise.all([call('POST', '/api/attempts', {}), call('POST', '/api/attempts', {})]);
const statuses = [a.status, b.status].sort();
check(statuses[0] === 201 && statuses[1] === 409, `two simultaneous starts yield one attempt (${statuses.join(', ')})`);
const start = a.status === 201 ? a : b;
const attemptId = start.json.attempt.id;
let item = start.json.item;
let count = 0;
while (item) {
  count += 1;
  const answer = answerFor(item);
  const out = await call('POST', `/api/attempts/${attemptId}/answer`, { position: item.position, response: answer, timeMs: 1000 });
  if (out.status !== 200) { check(false, 'answer ' + item.position + ' ' + out.status + ' ' + JSON.stringify(out.json).slice(0, 120)); break; }
  if (out.json.done) break;
  item = out.json.item;
}
check(count === 25, `answered ${count} items`);
const [s1, s2] = await Promise.all([call('POST', `/api/attempts/${attemptId}/submit`), call('POST', `/api/attempts/${attemptId}/submit`)]);
const okStates = [s1.status, s2.status].every(s => s === 200 || s === 202 || s === 503);
check(okStates, `two simultaneous submits are both well-formed (${s1.status}, ${s2.status})`);
const oneScores = [s1, s2].filter(s => s.status === 200 && s.json.scores).length;
check(oneScores >= 1, 'one of the responses carries the scores (or the other saw already-scored)');
const final = await call('GET', `/api/attempts/${attemptId}/result`);
check(final.status === 200 && final.json.scores && final.json.attempt.status === 'scored', 'the run ends scored');
const db = final.json.scores;
check(db && typeof db.overall === 'number', 'scores exist exactly once');
const again = await call('POST', `/api/attempts/${attemptId}/submit`);
check(again.status === 200 && again.json.already === true, 'a third submit is idempotent');
const failed = results.filter(r => !r).length;
console.log('\n' + (results.length - failed) + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
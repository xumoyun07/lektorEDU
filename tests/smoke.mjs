// End-to-end smoke test against a running API. Standard library only.
//   node tests/smoke.mjs [baseUrl]
const base = process.argv[2] ?? 'http://localhost:5555';
let cookie = '';

async function call(method, path, body, extraHeaders = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...extraHeaders },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  if (setCookie.length) cookie = setCookie.map(c => c.split(';')[0]).join('; ');
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
  return { status: res.status, json };
}

function assert(cond, message) {
  if (!cond) { console.error('FAIL', message); process.exitCode = 1; throw new Error(message); }
  console.log('ok  ', message);
}

function answerFor(item) {
  const p = item.payload;
  if (p.kind === 'single_choice' || p.kind === 'gap_choice') return { choice: 0 };
  if (p.kind === 'multi_gap') return { choices: p.gaps.map(() => 0) };
  if (p.kind === 'listen_type') return { text: p.audioText };
  if (p.kind === 'write_photo' || p.kind === 'write_prompt')
    return { text: 'The photo shows a quiet street in the early morning. A woman is walking towards the market with a basket, and two children are waiting near the bus stop. The light is soft because the sun has only just risen. In my opinion this scene is about routine and the small habits that hold a neighbourhood together, which is why I find it interesting to describe in detail.' };
  return { mediaKey: 'demo.webm', durationMs: (p.seconds ?? 30) * 1000, transcript: 'I would describe this photo as a calm morning scene. The people look relaxed and the street is almost empty, which makes it feel peaceful and a little bit nostalgic.' };
}

const email = `smoke+${Date.now()}@example.com`;
const signup = await call('POST', '/api/auth/signup', { email, password: 'correct-horse-9', name: 'Smoke Test' });
assert(signup.status === 201, `signup 201 (got ${signup.status})`);

const me = await call('GET', '/api/auth/me');
assert(me.status === 200 && me.json.user.email === email, 'session cookie works');

const start = await call('POST', '/api/attempts');
assert(start.status === 201, `attempt created (got ${start.status})`);
const attemptId = start.json.attempt.id;

let item = start.json.item;
let served = 1;
const seenTypes = new Set();
while (item) {
  seenTypes.add(item.type);
  const answer = answerFor(item);
  const out = await call('POST', `/api/attempts/${attemptId}/answer`, {
    position: item.position,
    response: answer,
    ...(answer.mediaKey ? { mediaKey: answer.mediaKey } : {}),
    timeMs: 4000,
  });
  if (out.status !== 200) {
    console.error('     answer failed', out.status, JSON.stringify(out.json));
    break;
  }
  process.stdout.write(`     served ${item.position}: ${item.type}\n`);
  if (out.json.done) break;
  item = out.json.item;
  served += 1;
}
assert(served === 25, `served ${served} of 25 items`);
assert(seenTypes.size >= 10, `saw ${seenTypes.size} distinct item types`);

const submit = await call('POST', `/api/attempts/${attemptId}/submit`);
assert(submit.status === 200 && typeof submit.json.scores?.overall === 'number', 'submitted and scored');
const s = submit.json.scores;
console.log('     scores', JSON.stringify(s));
assert(s.overall >= 10 && s.overall <= 160 && s.overall % 5 === 0, 'overall on the 10-160 scale, in steps of 5');
assert(s.literacy === Math.round((s.reading + s.writing) / 2), 'literacy = mean(reading, writing)');
assert(s.conversation === Math.round((s.speaking + s.listening) / 2), 'conversation = mean(speaking, listening)');

const result = await call('GET', `/api/attempts/${attemptId}/result`);
assert(result.status === 200 && result.json.items.length === 25, 'result page lists 25 answers');
assert(result.json.items.some(i => typeof i.media_key === 'string' && i.media_key.length > 0), 'speaking answer carries its recording key for review');

const certBefore = await call('GET', `/api/attempts/${attemptId}/certificate`);
assert(certBefore.status === 200 && certBefore.json.certificate.scores.overall === s.overall, 'certificate carries the same overall score');
assert(certBefore.json.certificate.verification === null, 'a private certificate has no verification code yet');

const share = await call('POST', `/api/attempts/${attemptId}/share`);
assert(share.status === 201 || share.status === 200, 'share link minted');
const slug = share.json.slug;

const publicView = await fetch(`${base}/api/public/shares/${slug}`).then(r => r.json());
assert(publicView.result.overall === s.overall, 'public link shows the same score');

// certificate and the result mail
const certAfterShare = await call('GET', `/api/attempts/${attemptId}/certificate`);
assert(certAfterShare.json.certificate.verification === slug, 'once shared, the certificate carries the share slug as its code');

const publicCert = await fetch(`${base}/api/public/shares/${slug}/certificate`).then(r => r.json());
assert(publicCert.certificate.scores.overall === s.overall, 'the public certificate matches');

const revoked = await call('DELETE', `/api/shares/${share.json.id}`);
assert(revoked.status === 204, 'owner can revoke the share link');
const deadLink = await fetch(`${base}/api/public/shares/${slug}`, { signal: AbortSignal.timeout(5000) });
assert(deadLink.status === 404, 'revoked link is dead');


const outbox = await fetch(`${base}/api/dev/outbox`).then(r => r.json());
const resultMail = (outbox.mails ?? []).find(m => m.to === email && /result is ready/i.test(m.subject));
assert(Boolean(resultMail), 'the "result is ready" mail was queued');
assert(Boolean(resultMail.link) && resultMail.link.includes(attemptId), 'the mail links to the result');

const otherCookie = cookie;
cookie = '';
await call('POST', '/api/auth/signup', { email: `intruder+${Date.now()}@example.com`, password: 'correct-horse-9' });
const steal = await call('GET', `/api/attempts/${attemptId}`);
assert(steal.status === 404, 'a second user cannot read the attempt');
cookie = otherCookie;

const logout = await call('POST', '/api/auth/logout');
assert(logout.status === 204, 'logout');
const after = await call('GET', '/api/auth/me');
assert(after.status === 401, 'session is gone after logout');

console.log('\nall smoke checks passed');
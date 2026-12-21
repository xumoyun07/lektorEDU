// Creates a demo user with a completed, shared attempt. Prints JSON for the
// screenshot script. Dev-only: it talks to a local API.
const base = process.argv[2] ?? 'http://127.0.0.1:5555';
let cookie = '';

async function call(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  if (setCookie.length) cookie = setCookie.map(c => c.split(';')[0]).join('; ');
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

function answerFor(item) {
  const p = item.payload;
  if (p.kind === 'single_choice' || p.kind === 'gap_choice') return { choice: 0 };
  if (p.kind === 'multi_gap') return { choices: p.gaps.map(() => 0) };
  if (p.kind === 'listen_type') return { text: p.audioText };
  if (p.kind === 'write_photo' || p.kind === 'write_prompt')
    return { text: 'The photo shows a quiet street in the early morning. A woman walks towards the market with a basket, and two children wait near the bus stop. The light is soft because the sun has only just risen. This scene is about routine, the small habits that hold a neighbourhood together, and I find that quietly hopeful.' };
  return {
    mediaKey: 'demo.webm',
    durationMs: (p.seconds ?? 30) * 1000,
    transcript: 'I would describe this photo as a calm morning scene. The people look relaxed and the street is almost empty, which makes it feel peaceful and slightly nostalgic to me.',
  };
}

const email = `demo+${Date.now()}@example.com`;
const password = 'correct-horse-9';
const signup = await call('POST', '/api/auth/signup', { email, password, name: 'Aziza Karimova' });
if (signup.status !== 201) throw new Error('signup failed: ' + signup.status);

const start = await call('POST', '/api/attempts', {});
if (start.status !== 201) throw new Error('attempt failed: ' + JSON.stringify(start.json));
const attemptId = start.json.attempt.id;

let item = start.json.item;
while (item) {
  const out = await call('POST', `/api/attempts/${attemptId}/answer`, {
    position: item.position,
    response: answerFor(item),
    timeMs: 5000,
  });
  if (out.status !== 200) throw new Error('answer failed: ' + JSON.stringify(out.json));
  if (out.json.done) break;
  item = out.json.item;
}

const submit = await call('POST', `/api/attempts/${attemptId}/submit`);
if (submit.status !== 200) throw new Error('submit failed');
const share = await call('POST', `/api/attempts/${attemptId}/share`);

console.log(JSON.stringify({ email, password, attemptId, slug: share.json?.slug, scores: submit.json.scores }, null, 2));

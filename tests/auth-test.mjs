// Onboarding and admin, end to end, against a running API.
//   node tests/auth-test.mjs
// Mail has no provider here, so the dev outbox stands in for the inbox.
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
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
  return { status: res.status, json };
}

const results = [];
function check(ok, label) {
  results.push(ok);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`);
}

async function latestMail(to) {
  const out = await fetch(`${base}/api/dev/outbox`).then(r => r.json());
  return (out.mails ?? []).find(m => m.to === to);
}

const email = `auth+${Date.now()}@example.com`;
const password = 'correct-horse-9';

// 1. sign up, and the verification mail exists
const signup = await call('POST', '/api/auth/signup', { email, password, name: 'Auth Test' });
check(signup.status === 201, 'signup 201');
check(signup.json.user.email_verified_at === null, 'a new account starts unverified');
const verifyMail = await latestMail(email);
check(Boolean(verifyMail?.link), 'a verification link was sent');

// 2. the link actually verifies, and a used link does not work twice
const token = new URL(verifyMail.link).searchParams.get('token');
const verified = await call('POST', '/api/auth/verify-email', { token });
check(verified.status === 200, 'verify-email 200');
const me1 = await call('GET', '/api/auth/me');
check(Boolean(me1.json.user.email_verified_at), 'the account is marked verified');
const replay = await call('POST', '/api/auth/verify-email', { token });
check(replay.status === 400, 'a used verification link is rejected');

// 3. password reset, and the old password stops working
check((await call('POST', '/api/auth/forgot-password', { email })).status === 202, 'forgot-password 202');
check((await call('POST', '/api/auth/forgot-password', { email: 'nobody@example.com' })).status === 202, 'an unknown email also gets 202 (no account leak)');
const resetMail = await latestMail(email);
check(Boolean(resetMail?.link), 'a reset link was sent');
const resetToken = new URL(resetMail.link).searchParams.get('token');
const reset = await call('POST', '/api/auth/reset-password', { token: resetToken, password: 'brand-new-pass-1' });
check(reset.status === 200, 'reset-password 200');
check((await call('POST', '/api/auth/login', { email, password })).status === 401, 'the old password no longer works');
check((await call('POST', '/api/auth/login', { email, password: 'brand-new-pass-1' })).status === 200, 'the new password works');

// 4. profile, export, delete
const patched = await call('PATCH', '/api/me', { full_name: 'Renamed Person', country: 'UZ', locale: 'ru' });
check(patched.status === 200 && patched.json.user.full_name === 'Renamed Person', 'profile patch');
const exported = await call('GET', '/api/me/export');
check(exported.status === 200 && Array.isArray(exported.json.attempts), 'export returns the account data');
const wrongDelete = await call('DELETE', '/api/me', { password: 'not-my-password' });
check(wrongDelete.status === 401, 'delete needs the right password');

// 5. admin: create an item, publish it, and it lands in the bank
const adminEmail = `admin+${Date.now()}@example.com`;
await call('POST', '/api/auth/signup', { email: adminEmail, password, name: 'Admin Test' });
const promote = await import('node:child_process');
promote.execFileSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'server/src/promote.ts', adminEmail], { stdio: 'pipe' });

const created = await call('POST', '/api/admin/items', {
  type: 'read_and_select',
  cefr: 'B1',
  difficulty: 3,
  payload: { kind: 'single_choice', prompt: 'Which one is a real English word?', options: ['harvest', 'harvist', 'harvset', 'harvesst'] },
  answer_key: { choice: 1 },
});
check(created.status === 201 && created.json.item.status === 'draft', 'admin creates a draft item');
const published = await call('PATCH', `/api/admin/items/${created.json.item.id}`, { status: 'published' });
check(published.status === 200 && published.json.item.status === 'published', 'admin publishes it');
const bank = await call('GET', '/api/admin/items');
check(bank.json.items.some(i => i.id === created.json.item.id), 'it shows up in the item bank');
check((await call('POST', '/api/admin/items', { type: 'not_a_type', cefr: 'B1', difficulty: 3, payload: {} })).status === 400, 'an unknown item type is rejected');

// 6. a non-admin cannot touch the bank
await call('POST', '/api/auth/signup', { email: `nosy+${Date.now()}@example.com`, password });
check((await call('GET', '/api/admin/items')).status === 403, 'a plain user gets 403 from admin routes');

// 7. delete the account we made at the start
await call('POST', '/api/auth/login', { email, password: 'brand-new-pass-1' });
const deleted = await call('DELETE', '/api/me', { password: 'brand-new-pass-1' });
check(deleted.status === 204, 'account deleted');
check((await call('POST', '/api/auth/login', { email, password: 'brand-new-pass-1' })).status === 401, 'the deleted account cannot sign in');

const failed = results.filter(r => !r).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

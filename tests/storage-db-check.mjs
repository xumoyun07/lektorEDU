// Media roundtrip through STORAGE=db (Postgres bytea) on a test API instance.
const base = process.argv[2] ?? 'http://127.0.0.1:5559';
let cookie = '';
async function call(method, path, body, type) {
  const headers = { ...(type ? { 'content-type': type } : {}), ...(cookie ? { cookie } : {}), ...(body && !type ? { 'content-type': 'application/json' } : {}) };
  const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : (type ? body : JSON.stringify(body)) });
  const set = res.headers.getSetCookie?.() ?? [];
  if (set.length) cookie = set.map(c => c.split(';')[0]).join('; ');
  return res;
}
const email = `media+${Date.now()}@example.com`;
const signup = await call('POST', '/api/auth/signup', { email, password: 'correct-horse-9', name: 'Media' });
console.log((signup.status === 201 ? 'ok   ' : 'FAIL ') + 'signup ' + signup.status);
const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4, 5, 6, 7, 8]);
const up = await call('POST', '/api/uploads?ext=png', bytes, 'image/png');
const upJson = await up.json();
console.log((up.status === 201 && upJson.key ? 'ok   ' : 'FAIL ') + 'upload ' + up.status + ' ' + upJson.key);
const media = await call('GET', '/api/media/' + upJson.key);
const got = Buffer.from(await media.arrayBuffer());
console.log((media.status === 200 && got.equals(bytes) ? 'ok   ' : 'FAIL ') + 'media roundtrip ' + media.status + ' ' + media.headers.get('content-type') + ' ' + got.length + ' bytes');
const missing = await call('GET', '/api/media/does-not-exist.png');
console.log((missing.status === 404 ? 'ok   ' : 'FAIL ') + 'missing key is 404');
console.log('KEY=' + upJson.key);
const base = 'http://127.0.0.1:5555';
for (const path of ['/', '/app', '/login?mode=login', '/manifest.webmanifest', '/api/health']) {
  const r = await fetch(base + path, { redirect: 'manual' });
  const type = r.headers.get('content-type') || '';
  console.log(path, r.status, type.split(';')[0], (await r.text()).length);
}
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ email: 'nobody@example.com', password: 'wrong-password' }) });
console.log('same-origin POST with Origin:', login.status, (await login.text()).slice(0, 80));
const bad = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: JSON.stringify({ email: 'nobody@example.com', password: 'wrong-password' }) });
console.log('cross-origin POST with unknown Origin:', bad.status);
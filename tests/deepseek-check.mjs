// Direct check of DeepSeek: balance, then one tiny chat completion.
// Prints status codes and timing, never the key.
import fs from 'node:fs';
const key = (/^DEEPSEEK_API_KEY=(.*)$/m.exec(fs.readFileSync('.env', 'utf8')) || [])[1].trim();
const base = (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, '');
const headers = { authorization: 'Bearer ' + key, 'content-type': 'application/json' };

if (!key) { console.log('no key in .env'); process.exit(2); }
console.log('key present, length', key.length, '| base', base);

try {
  const started = Date.now();
  const res = await fetch(base + '/user/balance', { headers });
  const text = await res.text();
  console.log('GET /user/balance ->', res.status, (Date.now() - started) + 'ms', text.replace(/\s+/g, ' ').slice(0, 300));
} catch (err) {
  console.log('balance check failed:', err.message);
}

try {
  const started = Date.now();
  const res = await fetch(base + '/chat/completions', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Reply with JSON only: {"task":0-10,"language":0-10,"cohesion":0-10,"note":"one sentence"}.' },
        { role: 'user', content: 'Grade this answer: "The photograph shows a quiet street in the early morning. A woman walks to the market with a basket and two children wait by the bus stop."' },
      ],
    }),
    signal: AbortSignal.timeout(45000),
  });
  const ms = Date.now() - started;
  const text = await res.text();
  console.log('POST /chat/completions ->', res.status, ms + 'ms', text.replace(/\s+/g, ' ').slice(0, 260));
} catch (err) {
  console.log('chat call failed:', err.message);
}
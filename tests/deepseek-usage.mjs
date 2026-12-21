import fs from 'node:fs';
const key = (/^DEEPSEEK_API_KEY=(.*)$/m.exec(fs.readFileSync('.env', 'utf8')) || [])[1].trim();
const prompt = 'Grade this answer on task, language and cohesion, JSON only: "The photograph shows a quiet street in the early morning. A woman walks to the market with a basket and two children wait by the bus stop. The light is soft, so the scene feels calm rather than busy."';
const started = Date.now();
const res = await fetch('https://api.deepseek.com/chat/completions', {
  method: 'POST',
  headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
  body: JSON.stringify({ model: 'deepseek-chat', temperature: 0, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: 'Reply with JSON: {"task":0-10,"language":0-10,"cohesion":0-10,"note":"one sentence"}.' }, { role: 'user', content: prompt }] }),
});
const json = await res.json();
console.log('status', res.status, 'in', (Date.now() - started) + 'ms');
console.log('served by model:', json.model);
console.log('tokens:', JSON.stringify(json.usage));
console.log('verdict:', json.choices?.[0]?.message?.content);
import fs from 'node:fs';
const key = (/^GEMINI_API_KEY=(.*)$/m.exec(fs.readFileSync('.env', 'utf8')) || [])[1].trim();
const body = { contents: [{ role: 'user', parts: [{ text: 'Reply with JSON: {"ok":true}' }] }], generationConfig: { responseMimeType: 'application/json' } };
const paths = [
  'v1beta/models/gemini-2.5-flash:generateContent',
  'v1/models/gemini-2.5-flash:generateContent',
  'v1beta/models/gemini-flash-latest:generateContent',
  'v1beta/models/gemini-2.5-flash-lite:generateContent',
];
for (const path of paths) {
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/' + path + '?key=' + key, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    console.log(path, '->', res.status, text.replace(/\s+/g, ' ').slice(0, 220));
  } catch (err) {
    console.log(path, '-> fetch error', err.message);
  }
}
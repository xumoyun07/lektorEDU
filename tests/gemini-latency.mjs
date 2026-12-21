import fs from 'node:fs';
const key = (/^GEMINI_API_KEY=(.*)$/m.exec(fs.readFileSync('.env', 'utf8')) || [])[1].trim();
const answer = 'The photograph shows a narrow street just after sunrise. A woman carries a basket towards the market and two children wait by the bus stop. The light is soft, so the scene feels calm rather than busy. In my view the image is about routine, the small habits that hold a neighbourhood together, and I find that quietly hopeful. '.repeat(2);
const prompt = 'Task type: write_prompt.\nPrompt: Describe the photo and say what you think is happening.\nExpected length: at least 40 words.\nCandidate answer:\n' + answer;
const body = {
  systemInstruction: { parts: [{ text: 'You grade English test answers. Reply with JSON only: {"task":0-10,"language":0-10,"cohesion":0-10,"note":"one sentence"}.' }] },
  contents: [{ role: 'user', parts: [{ text: prompt }] }],
  generationConfig: { temperature: 0, responseMimeType: 'application/json' },
};
const models = ['gemini-flash-latest', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-2.5-flash'];
for (const model of models) {
  const started = Date.now();
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000),
    });
    const ms = Date.now() - started;
    const json = await res.json();
    if (!res.ok) { console.log(model, '->', res.status, JSON.stringify(json).slice(0, 120)); continue; }
    const text = json.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join('') ?? '';
    console.log(model, '->', ms + 'ms', text.replace(/\s+/g, ' ').slice(0, 90));
  } catch (err) {
    console.log(model, '->', 'error', (Date.now() - started) + 'ms', err.message.slice(0, 80));
  }
}
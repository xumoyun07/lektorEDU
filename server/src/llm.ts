import crypto from 'node:crypto';
import { config } from './config.ts';
import { one, q } from './db.ts';

export const PROMPT_VERSION = 'rubric-v1';
export type Verdict = { points: number; model: string; rationales: string[] };

let lastUsage = 0;

export function lastCallCost(): number { return lastUsage; }

const SYSTEM_PROMPT = [
  'You grade English test answers. You are strict but fair, and you never inflate.',
  'Reply with JSON only: {"task":0-10,"language":0-10,"cohesion":0-10,"note":"one sentence"}.',
  'task is how fully the answer does what the prompt asked, language is grammar and vocabulary,',
  'cohesion is how well the sentences hold together. Judge the answer, never the person.',
].join(' ');

export function llmConfigured(): boolean {
  if (config.scoringMode === 'rubric') return false;
  return Boolean(process.env.DEEPSEEK_API_KEY || process.env.GEMINI_API_KEY);
}

/** What will actually grade a free-text answer, for the health endpoint and the admin header. */
export function scoringStatus() {
  const providers: string[] = [];
  if (process.env.DEEPSEEK_API_KEY) providers.push(process.env.DEEPSEEK_MODEL ?? 'deepseek-chat');
  if (process.env.GEMINI_API_KEY) providers.push(process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite');
  const mode = config.scoringMode;
  return {
    mode,
    engine: mode === 'rubric' || providers.length === 0 ? 'offline-rubric' : 'model',
    providers,
    parked: [...parked.keys()],
    fallback: 'offline-rubric',
  };
}

// rough money per million tokens, only used to log and to warn about a runaway attempt
const PRICE_IN = Number(process.env.LLM_PRICE_IN ?? 0.27);
const PRICE_OUT = Number(process.env.LLM_PRICE_OUT ?? 1.1);

function costOf(usage: { prompt_tokens?: number; completion_tokens?: number } | undefined): number {
  if (!usage) return 0;
  const input = (usage.prompt_tokens ?? 0) / 1_000_000 * PRICE_IN;
  const output = (usage.completion_tokens ?? 0) / 1_000_000 * PRICE_OUT;
  return Math.round((input + output) * 1e6) / 1e6;
}

export function answerKey(itemId: string, answer: string): string {
  return crypto.createHash('sha256').update(`${itemId}|${PROMPT_VERSION}|${answer.trim()}`).digest('hex');
}

function buildPrompt(input: { prompt: string; answer: string; minWords: number; kind: string }): string {
  return [
    `Task type: ${input.kind}.`,
    `Prompt given to the candidate: ${input.prompt}`,
    input.minWords ? `Expected length: at least ${input.minWords} words.` : '',
    'Candidate answer, between triple backticks:',
    '```',
    input.answer,
    '```',
  ].filter(Boolean).join('\n');
}

function firstJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function toPoints(parsed: Record<string, unknown>): { points: number; note: string } | null {
  const task = Number(parsed.task);
  const language = Number(parsed.language);
  const cohesion = Number(parsed.cohesion);
  if (![task, language, cohesion].every(n => Number.isFinite(n) && n >= 0 && n <= 10)) return null;
  const points = Math.round(((task * 0.5 + language * 0.3 + cohesion * 0.2)) * 100) / 100;
  return { points: Math.min(10, Math.max(0, points)), note: String(parsed.note ?? '') };
}

async function callDeepSeek(prompt: string): Promise<string> {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new Error('no_deepseek_key');
  const base = process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com';
  const model = process.env.DEEPSEEK_MODEL ?? 'deepseek-chat';
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(Number(process.env.LLM_TIMEOUT_MS ?? 45000)),
  });
  if (!res.ok) throw new Error(`deepseek_${res.status}`);
  const json = await res.json() as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error('deepseek_empty');
  lastUsage = costOf(json.usage);
  return content;
}

async function callGemini(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('no_gemini_key');
  const model = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite';
  const base = process.env.GEMINI_BASE_URL ?? 'https://generativelanguage.googleapis.com';
  const res = await fetch(
    `${base}/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!res.ok) throw new Error(`gemini_${res.status}`);
  const json = await res.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const content = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) throw new Error('gemini_empty');
  return content;
}

type Provider = { name: string; call: (prompt: string) => Promise<string> };

// A provider answering 401/402/403 will not answer better on the next item, so
// it is parked for the life of the process instead of burning a round trip
// on every single answer.
const parked = new Map<string, string>();

export function parkedProviders(): Array<{ provider: string; reason: string }> {
  return [...parked.entries()].map(([provider, reason]) => ({ provider, reason }));
}

function parkIfFatal(provider: string, err: unknown) {
  const message = (err as Error).message ?? '';
  if (/_(401|402|403)$/.test(message)) {
    parked.set(provider, message);
    console.warn('[llm] ' + provider + ' parked for this session: ' + message);
  }
}

function providers(): Provider[] {
  const list: Provider[] = [];
  const known: Record<string, Provider> = {
    deepseek: { name: process.env.DEEPSEEK_MODEL ?? 'deepseek-chat', call: callDeepSeek },
    gemini: { name: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite', call: callGemini },
  };
  const order = (process.env.LLM_PROVIDERS ?? 'deepseek,gemini').split(',').map(part => part.trim().toLowerCase());
  for (const key of order) {
    const provider = known[key];
    if (!provider) continue;
    if (key === 'deepseek' && !process.env.DEEPSEEK_API_KEY) continue;
    if (key === 'gemini' && !process.env.GEMINI_API_KEY) continue;
    if (parked.has(provider.name)) continue;
    list.push(provider);
  }
  return list;
}

/**
 * Grade one free-text answer with the first provider that answers. Cached by
 * (item, prompt version, answer text), so a retake of the same words is free.
 * Returns null when no provider is configured or every one of them fails -
 * the caller then falls back to the offline rubric.
 */
export async function gradeText(input: {
  itemId: string;
  prompt: string;
  answer: string;
  minWords: number;
  kind: string;
}): Promise<Verdict | null> {
  const text = (input.answer ?? '').trim();
  if (!text) return null;

  const key = answerKey(input.itemId, text);
  const cached = await one<{ points: string; model: string }>(
    'select points, model from scoring_cache where cache_key = $1', [key],
  );
  if (cached) return { points: Number(cached.points), model: `${cached.model} (cached)`, rationales: [] };

  const prompt = buildPrompt({ prompt: input.prompt, answer: text, minWords: input.minWords, kind: input.kind });
  for (const provider of providers()) {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const raw = await provider.call(prompt);
        const parsed = firstJson(raw);
        const verdict = parsed ? toPoints(parsed) : null;
        if (!verdict) throw new Error('unparseable');
        await q(
          `insert into scoring_cache (cache_key, item_id, prompt_version, points, detail, model)
           values ($1, $2, $3, $4, $5::jsonb, $6) on conflict (cache_key) do nothing`,
          [key, input.itemId, PROMPT_VERSION, verdict.points, JSON.stringify({ note: verdict.note }), provider.name],
        );
        return { points: verdict.points, model: provider.name, rationales: [verdict.note] };
      } catch (err) {
        parkIfFatal(provider.name, err);
        if (parked.has(provider.name)) break;
        if (attempt === 3) console.warn(`[llm] ${provider.name} gave up: ${(err as Error).message}`);
        else await new Promise(r => setTimeout(r, 250 * attempt));
      }
    }
  }
  return null;
}
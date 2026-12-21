import type { AnswerKey, ItemRow, Payload, Skill } from './items.ts';
import { SKILL_OF } from './items.ts';

export type Response =
  | { choice: number }
  | { choices: number[] }
  | { text: string }
  | { texts: string[] }
  | { text: string; followUp?: string }
  | { mediaKey: string; transcript?: string; durationMs?: number }
  | { text: string; mediaKey?: string; durationMs?: number };

export function normalise(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const prev = new Array<number>(b.length + 1);
  const cur = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = cur[j];
  }
  return prev[b.length];
}

const COHESION = ['however', 'because', 'therefore', 'although', 'first', 'then', 'finally', 'also', 'while', 'for example', 'in addition', 'whereas'];

/**
 * Offline rubric for free text. Deliberately simple and explainable: length,
 * lexical variety, cohesion markers, sentence discipline. 0-10.
 * With an LLM key configured, scoring.ts is swapped for the model call.
 */
export function scoreText(raw: string, minWords: number): { points: number; notes: Record<string, number> } {
  const text = (raw ?? '').trim();
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return { points: 0, notes: {} };
  const lower = text.toLowerCase();
  const lengthRatio = Math.min(1, words.length / Math.max(10, minWords));
  const unique = new Set(words.map(w => w.toLowerCase().replace(/[^a-z']/g, ''))).size / words.length;
  const variety = Math.min(1, unique / 0.55);
  const markers = COHESION.filter(m => lower.includes(m)).length;
  const cohesion = Math.min(1, markers / 3);
  const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  const disciplined = sentences.length ? sentences.filter(s => /^[A-Z"']/.test(s) && s.split(/\s+/).length >= 3).length / sentences.length : 0;
  const points = 10 * (0.45 * lengthRatio + 0.2 * variety + 0.2 * cohesion + 0.15 * disciplined);
  return {
    points: Math.round(points * 100) / 100,
    notes: { words: words.length, lengthRatio, variety, cohesion, disciplined },
  };
}

function asText(response: Response): string {
  return 'text' in response && typeof response.text === 'string' ? response.text : '';
}

export function scoreItem(item: ItemRow, response: Response): number {
  const key = item.answer_key as AnswerKey;
  const payload = item.payload as Payload;

  if (payload.kind === 'single_choice' || payload.kind === 'gap_choice') {
    const picked = 'choice' in response ? response.choice : -1;
    return 'choice' in key && picked === key.choice ? 10 : 0;
  }

  if (payload.kind === 'multi_gap') {
    const picked = 'choices' in response ? response.choices : [];
    if (!('choices' in key)) return 0;
    const total = key.choices.length;
    const right = key.choices.reduce((acc, expected, i) => acc + (picked[i] === expected ? 1 : 0), 0);
    return total === 0 ? 0 : Math.round((right / total) * 1000) / 100;
  }

  if (payload.kind === 'listen_type') {
    const expected = 'text' in key ? normalise(key.text) : '';
    const got = normalise(asText(response));
    if (!got) return 0;
    const expectedWords = expected.split(' ').filter(Boolean);
    const gotWords = got.split(' ').filter(Boolean);
    if (expectedWords.length === gotWords.length) {
      const right = expectedWords.reduce((acc, w, i) => acc + (levenshtein(w, gotWords[i] ?? '') <= 1 ? 1 : 0), 0);
      return Math.round((right / expectedWords.length) * 1000) / 100;
    }
    return Math.round((1 - levenshtein(expected, got) / Math.max(expected.length, got.length, 1)) * 1000) / 100;
  }

  if (payload.kind === 'write_photo' || payload.kind === 'write_prompt') {
    return scoreText(asText(response), payload.minWords).points;
  }

  // ---- kinds from the December bank expansion ----

  if (payload.kind === 'yes_no') {
    const picked = 'choice' in response ? response.choice : -1;
    const expected = 'isReal' in key && key.isReal ? 0 : 1;
    return picked === expected ? 10 : 0;
  }

  if (payload.kind === 'audio_dialogue') {
    const picked = 'choice' in response ? response.choice : -1;
    return 'choice' in key && picked === key.choice ? 10 : 0;
  }

  if (payload.kind === 'fill_letters') {
    const expected = 'word' in key ? normalise(key.word) : '';
    const got = normalise(asText(response));
    if (!got || !expected) return 0;
    if (got === expected) return 10;
    return Math.max(0, Math.round((1 - levenshtein(expected, got) / Math.max(expected.length, got.length, 1)) * 10 * 100) / 100);
  }

  if (payload.kind === 'c_test') {
    const expected = 'words' in key ? key.words.map(normalise) : [];
    const got = ('texts' in response && Array.isArray(response.texts) ? response.texts : []).map(value => normalise(String(value ?? '')));
    if (expected.length === 0) return 0;
    let credit = 0;
    expected.forEach((word, index) => {
      const answer = got[index] ?? '';
      if (!answer) return;
      if (answer === word) credit += 1;
      else credit += Math.max(0, 1 - levenshtein(word, answer) / Math.max(word.length, answer.length, 1));
    });
    return Math.round((credit / expected.length) * 10 * 100) / 100;
  }

  if (payload.kind === 'highlight_passage') {
    const expected = 'expectedText' in key ? normalise(key.expectedText) : '';
    const got = normalise(asText(response));
    if (!got || !expected) return 0;
    if (got === expected) return 10;
    const expectedWords = expected.split(' ').filter(Boolean);
    const expectedSet = new Set(expectedWords);
    const gotWords = got.split(' ').filter(Boolean);
    if (gotWords.length === 0) return 0;
    // precision: how much of what was selected is in the answer; coverage: how much
    // of the answer was selected. Selecting one word of a correct sentence is not 10.
    const matched = gotWords.filter(word => expectedSet.has(word)).length;
    const precision = matched / gotWords.length;
    const coverage = Math.min(1, matched / expectedWords.length);
    return Math.round(precision * coverage * 10 * 100) / 100;
  }

  if (payload.kind === 'interactive_write') {
    const main = scoreText(asText(response), payload.minWords).points;
    const followUp = 'followUp' in response && typeof response.followUp === 'string' ? response.followUp : '';
    if (payload.followUpPrompt) {
      const second = scoreText(followUp, payload.followUpMinWords ?? 50).points;
      return Math.round(((main + second) / 2) * 100) / 100;
    }
    return main;
  }

  // speaking: a transcript if the browser produced one, otherwise delivery only
  const transcript = 'transcript' in response && typeof response.transcript === 'string' ? response.transcript : '';
  if (transcript) return scoreText(transcript, 40).points;
  const durationMs = 'durationMs' in response && typeof response.durationMs === 'number' ? response.durationMs : 0;
  const target = 'seconds' in payload ? payload.seconds * 1000 : 30000;
  return Math.round(Math.min(1, durationMs / target) * 6 * 100) / 100;
}

export type ScoreSet = {
  overall: number;
  reading: number;
  writing: number;
  speaking: number;
  listening: number;
  literacy: number;
  comprehension: number;
  conversation: number;
  production: number;
};

function toScale(avgPoints: number): number {
  const raw = 10 + (avgPoints / 10) * 150;
  return Math.min(160, Math.max(10, Math.round(raw / 5) * 5));
}

/**
 * D26, the arithmetic from the product's own subscore article:
 * four individual subscores, their mean rounded to 5 is the overall,
 * and each integrated subscore is the mean of its pair.
 * The database re-checks all of this in `scores`, so a drift is an insert error.
 */
export function computeScoreSet(bySkill: Record<Skill, number[]>): ScoreSet {
  const skillAvg = (skill: Skill) => {
    const points = bySkill[skill];
    if (points.length === 0) return 0;
    return points.reduce((a, b) => a + b, 0) / points.length;
  };
  const reading = toScale(skillAvg('reading'));
  const writing = toScale(skillAvg('writing'));
  const speaking = toScale(skillAvg('speaking'));
  const listening = toScale(skillAvg('listening'));
  const overall = Math.round((reading + writing + speaking + listening) / 4 / 5) * 5;
  return {
    overall,
    reading,
    writing,
    speaking,
    listening,
    literacy: Math.round((reading + writing) / 2),
    comprehension: Math.round((reading + listening) / 2),
    conversation: Math.round((speaking + listening) / 2),
    production: Math.round((writing + speaking) / 2),
  };
}

export function skillOf(type: string): Skill {
  return SKILL_OF[type as keyof typeof SKILL_OF] ?? 'reading';
}

import type { PoolClient } from 'pg';
import { q } from './db.ts';

// Exactly the 19 values of item_type in replica/schema.sql, interleaved so a
// candidate meets a mix of skills early. index.ts compares this list with the
// live enum at boot and refuses to start if they drift apart.
export const TYPE_ORDER = [
  'read_and_select',
  'fill_in_the_blanks',
  'write_about_photo',
  'listen_and_type',
  'read_and_complete',
  'speak_about_photo',
  'ir_highlight_answer',
  'read_then_speak',
  'il_listen_respond',
  'ir_title_passage',
  'writing_sample',
  'ir_identify_idea',
  'il_listen_complete',
  'interactive_writing',
  'ir_complete_sentences',
  'interactive_speaking',
  'ir_complete_passage',
  'il_summarize',
  'speaking_sample',
] as const;

export type ItemType = (typeof TYPE_ORDER)[number];
export type Skill = 'reading' | 'listening' | 'writing' | 'speaking';

export const SKILL_OF: Record<ItemType, Skill> = {
  read_and_select: 'reading',
  fill_in_the_blanks: 'reading',
  read_and_complete: 'reading',
  ir_highlight_answer: 'reading',
  ir_title_passage: 'reading',
  ir_identify_idea: 'reading',
  ir_complete_sentences: 'reading',
  ir_complete_passage: 'reading',
  listen_and_type: 'listening',
  il_listen_respond: 'listening',
  il_listen_complete: 'listening',
  il_summarize: 'listening',
  write_about_photo: 'writing',
  interactive_writing: 'writing',
  writing_sample: 'writing',
  speak_about_photo: 'speaking',
  read_then_speak: 'speaking',
  interactive_speaking: 'speaking',
  speaking_sample: 'speaking',
} as Record<ItemType, Skill>;

export type Payload =
  | { kind: 'single_choice'; prompt: string; options: string[] }
  | { kind: 'gap_choice'; prompt: string; before: string; after: string; options: string[] }
  | { kind: 'multi_gap'; prompt: string; passage: string; gaps: { options: string[] }[] }
  | { kind: 'listen_type'; prompt: string; audioText: string }
  | { kind: 'write_photo'; prompt: string; imageUrl: string; minWords: number }
  | { kind: 'write_prompt'; prompt: string; minWords: number }
  | { kind: 'speak_photo'; prompt: string; imageUrl: string; seconds: number }
  | { kind: 'speak_prompt'; prompt: string; passage?: string; seconds: number }
  // Kinds that arrived with the December bank expansion. Each one has its own
  // rendering and scoring path; unknown kinds are refused by the picker.
  | { kind: 'yes_no'; word: string; prompt: string }
  | { kind: 'fill_letters'; prompt: string; before: string; after: string; blanks: number; prefix: string }
  | { kind: 'c_test'; title?: string; prompt: string; segments: Array<string | { blanks: number; prefix: string }> }
  | { kind: 'highlight_passage'; title?: string; prompt: string; passage: string; question: string }
  | { kind: 'interactive_write'; prompt: string; minWords: number; followUpPrompt?: string; followUpMinWords?: number }
  | { kind: 'audio_dialogue'; prompt: string; turns: Array<{ text: string; speaker: string }>; options: string[]; scenario?: string; maxReplays?: number };

export type AnswerKey =
  | { choice: number }
  | { choices: number[] }
  | { text: string }
  | { isReal: boolean }
  | { word: string }
  | { words: string[] }
  | { expectedText: string };

export interface ItemRow {
  id: string;
  type: ItemType;
  cefr: string;
  difficulty: number;
  payload: Payload;
  answer_key: AnswerKey;
  media_key: string | null;
}

export function typeForPosition(position: number): ItemType {
  return TYPE_ORDER[(position - 1) % TYPE_ORDER.length];
}

/**
 * Adaptive pick: the type the rotation asks for, at a difficulty as close as
 * possible to the candidate's current estimate, never an item already served
 * in this attempt. If the bank has nothing of that type, any unseen item wins.
 */
export async function nextItemFor(
  attemptId: string,
  position: number,
  difficulty: number,
  client?: PoolClient,
): Promise<ItemRow | null> {
  const run = async <T>(text: string, params: unknown[]): Promise<T[]> =>
    client ? (await client.query(text, params)).rows as T[] : q<T>(text, params);
  const wanted = typeForPosition(position);
  const preferred = await run<ItemRow>(
    `select i.id, i.type, i.cefr, i.difficulty, i.payload, i.answer_key, i.media_key
       from items i
      where i.status = 'published'
        and i.type = $1::item_type
        and not exists (select 1 from attempt_items ai where ai.attempt_id = $2 and ai.item_id = i.id)
      order by abs(i.difficulty - $3), random()
      limit 1`,
    [wanted, attemptId, difficulty],
  );
  if (preferred[0]) return preferred[0];

  const fallback = await run<ItemRow>(
    `select i.id, i.type, i.cefr, i.difficulty, i.payload, i.answer_key, i.media_key
       from items i
      where i.status = 'published'
        and not exists (select 1 from attempt_items ai where ai.attempt_id = $1 and ai.item_id = i.id)
      order by abs(i.difficulty - $2), random()
      limit 1`,
    [attemptId, difficulty],
  );
  return fallback[0] ?? null;
}

export function publicItem(row: ItemRow) {
  return {
    id: row.id,
    type: row.type,
    cefr: row.cefr,
    difficulty: row.difficulty,
    payload: row.payload,
  };
}
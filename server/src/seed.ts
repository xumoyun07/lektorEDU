import fs from 'node:fs';
import { pool, q } from './db.ts';
import type { ItemType } from './items.ts';

type Draft = {
  type: ItemType;
  cefr: 'A2' | 'B1' | 'B2' | 'C1';
  difficulty: 1 | 2 | 3 | 4 | 5;
  payload: Record<string, unknown>;
  answerKey: Record<string, unknown>;
  rubric?: unknown;
  mediaKey?: string | null;
};

// The full published item bank lives in seed-bank.json (exported from replica data, 317 items).
// Edit that file to add or change items; seed.ts only loads it into a fresh database.
const drafts: Draft[] = JSON.parse(
  fs.readFileSync(new URL('./seed-bank.json', import.meta.url), 'utf8'),
) as Draft[];


// dev-only reset: dependent rows first, because attempt_items.item_id is RESTRICT
await q('delete from shares');
await q('delete from scoring_jobs');
await q('delete from scores');
await q('delete from attempt_items');
await q('delete from attempts');
await q('delete from items');
let published = 0;
for (const d of drafts) {
  await q(
    `insert into items (type, cefr, difficulty, payload, answer_key, status, published_at)
     values ($1::item_type, $2, $3, $4::jsonb, $5::jsonb, 'published', now())`,
    [d.type, d.cefr, d.difficulty, JSON.stringify(d.payload), JSON.stringify(d.answerKey)],
  );
  published += 1;
}
const counts = await q<{ type: string; n: number }>('select type::text as type, count(*)::int as n from items group by type order by type');
console.log(`seeded ${published} published items across ${counts.length} types`);
for (const row of counts) console.log(`  ${row.type.padEnd(24)} ${row.n}`);
await pool.end();
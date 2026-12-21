import { pool, q } from './db.ts';
import type { ItemType } from './items.ts';

type Draft = {
  type: ItemType;
  cefr: 'A2' | 'B1' | 'B2' | 'C1';
  difficulty: 1 | 2 | 3 | 4 | 5;
  payload: Record<string, unknown>;
  answerKey: Record<string, unknown>;
};

const PHOTO = (n: number) => `/img/scene-${n}.svg`;

const drafts: Draft[] = [
  // ---- read and select: pick the word that exists in English
  { type: 'read_and_select', cefr: 'A2', difficulty: 1, payload: { kind: 'single_choice', prompt: 'Which one is a real English word?', options: ['thunder', 'thundre', 'thundar', 'thundir'] }, answerKey: { choice: 0 } },
  { type: 'read_and_select', cefr: 'B1', difficulty: 2, payload: { kind: 'single_choice', prompt: 'Which one is a real English word?', options: ['neighboor', 'neighbour', 'neigbour', 'neighbourr'] }, answerKey: { choice: 1 } },
  { type: 'read_and_select', cefr: 'B2', difficulty: 3, payload: { kind: 'single_choice', prompt: 'Which one is a real English word?', options: ['conscientious', 'conscientous', 'consciencious', 'conscientiuos'] }, answerKey: { choice: 0 } },
  { type: 'read_and_select', cefr: 'C1', difficulty: 4, payload: { kind: 'single_choice', prompt: 'Which one is a real English word?', options: ['idiosyncrasy', 'idiosyncracy', 'idiosincrasy', 'idiosyncrasi'] }, answerKey: { choice: 0 } },

  // ---- fill in the blanks
  { type: 'fill_in_the_blanks', cefr: 'A2', difficulty: 1, payload: { kind: 'gap_choice', prompt: 'Choose the word that fits.', before: 'The cat', after: 'on the warm mat.', options: ['sleeps', 'sleep', 'sleeping', 'slept'] }, answerKey: { choice: 0 } },
  { type: 'fill_in_the_blanks', cefr: 'B1', difficulty: 2, payload: { kind: 'gap_choice', prompt: 'Choose the word that fits.', before: 'She has been living here', after: '2019.', options: ['since', 'for', 'from', 'during'] }, answerKey: { choice: 0 } },
  { type: 'fill_in_the_blanks', cefr: 'B2', difficulty: 3, payload: { kind: 'gap_choice', prompt: 'Choose the word that fits.', before: 'The report was', after: 'by the committee before the deadline.', options: ['submitted', 'submitting', 'submit', 'submits'] }, answerKey: { choice: 0 } },
  { type: 'fill_in_the_blanks', cefr: 'C1', difficulty: 4, payload: { kind: 'gap_choice', prompt: 'Choose the word that fits.', before: 'The findings', after: 'the assumptions of the earlier study.', options: ['undermine', 'underlying', 'underneath', 'underwrite'] }, answerKey: { choice: 0 } },

  // ---- read and complete: one passage, several gaps
  { type: 'read_and_complete', cefr: 'B1', difficulty: 2, payload: { kind: 'multi_gap', prompt: 'Complete the passage.', passage: 'Last summer we [1] to the coast for two weeks. The weather was perfect, so we [2] every morning before breakfast.', gaps: [{ options: ['drove', 'drived', 'drive', 'driving'] }, { options: ['swim', 'swam', 'swum', 'swimming'] }] }, answerKey: { choices: [0, 1] } },
  { type: 'read_and_complete', cefr: 'B2', difficulty: 3, payload: { kind: 'multi_gap', prompt: 'Complete the passage.', passage: 'Remote work has changed how teams [1]. Many managers now [2] results rather than hours at a desk.', gaps: [{ options: ['collaborate', 'collaborates', 'collaborating', 'collaboration'] }, { options: ['measure', 'measures', 'measuring', 'measured'] }] }, answerKey: { choices: [0, 0] } },
  { type: 'read_and_complete', cefr: 'C1', difficulty: 4, payload: { kind: 'multi_gap', prompt: 'Complete the passage.', passage: 'The argument [1] on a fragile premise. Once that premise is questioned, the conclusion [2] apart.', gaps: [{ options: ['rests', 'rest', 'resting', 'rested'] }, { options: ['falls', 'fall', 'fell', 'falling'] }] }, answerKey: { choices: [0, 0] } },

  // ---- listen and type
  { type: 'listen_and_type', cefr: 'A2', difficulty: 1, payload: { kind: 'listen_type', prompt: 'Type what you hear.', audioText: 'The bus leaves at eight in the morning.' }, answerKey: { text: 'The bus leaves at eight in the morning.' } },
  { type: 'listen_and_type', cefr: 'B1', difficulty: 2, payload: { kind: 'listen_type', prompt: 'Type what you hear.', audioText: 'We should have booked the tickets earlier.' }, answerKey: { text: 'We should have booked the tickets earlier.' } },
  { type: 'listen_and_type', cefr: 'B2', difficulty: 3, payload: { kind: 'listen_type', prompt: 'Type what you hear.', audioText: 'The researchers were surprised by how quickly the results changed.' }, answerKey: { text: 'The researchers were surprised by how quickly the results changed.' } },
  { type: 'listen_and_type', cefr: 'C1', difficulty: 5, payload: { kind: 'listen_type', prompt: 'Type what you hear.', audioText: 'Had the committee consulted the residents, the proposal might have survived.' }, answerKey: { text: 'Had the committee consulted the residents, the proposal might have survived.' } },

  // ---- interactive reading: highlight the answer
  { type: 'ir_highlight_answer', cefr: 'B1', difficulty: 2, payload: { kind: 'single_choice', prompt: 'Why did the team postpone the launch?', options: ['The testing was incomplete.', 'The budget was cut.', 'The design was rejected.', 'The office moved.'] }, answerKey: { choice: 0 } },
  { type: 'ir_highlight_answer', cefr: 'B2', difficulty: 3, payload: { kind: 'single_choice', prompt: 'What is the author most concerned about?', options: ['The pace of automation.', 'The cost of software.', 'The length of meetings.', 'The number of graduates.'] }, answerKey: { choice: 0 } },

  // ---- interactive reading: title the passage
  { type: 'ir_title_passage', cefr: 'B1', difficulty: 2, payload: { kind: 'single_choice', prompt: 'Choose the best title.', options: ['How Cities Learned to Breathe', 'The History of Traffic Lights', 'Why Trains Are Slow', 'A Guide to City Hall'] }, answerKey: { choice: 0 } },
  { type: 'ir_title_passage', cefr: 'B2', difficulty: 4, payload: { kind: 'single_choice', prompt: 'Choose the best title.', options: ['When Memory Does Not Match the Record', 'A Short History of Writing', 'How to Read Faster', 'Why Libraries Matter'] }, answerKey: { choice: 0 } },

  // ---- interactive listening: respond
  { type: 'il_listen_respond', cefr: 'A2', difficulty: 1, payload: { kind: 'single_choice', prompt: 'You hear: "Could you close the window, please?" What do you say?', options: ['Sure, no problem.', 'You are welcome.', 'It is Tuesday.', 'I am from Tashkent.'] }, answerKey: { choice: 0 } },
  { type: 'il_listen_respond', cefr: 'B2', difficulty: 3, payload: { kind: 'single_choice', prompt: 'You hear: "Would you mind if we moved the meeting to Friday?" What do you say?', options: ['Not at all, Friday works.', 'Yes, I did mind it.', 'No, I do not have one.', 'Friday is a day.'] }, answerKey: { choice: 0 } },

  // ---- write about the photo
  { type: 'write_about_photo', cefr: 'A2', difficulty: 1, payload: { kind: 'write_photo', prompt: 'Describe the scene in 2-3 sentences. What is happening, and where?', imageUrl: PHOTO(1), minWords: 25 }, answerKey: {} },
  { type: 'write_about_photo', cefr: 'B1', difficulty: 2, payload: { kind: 'write_photo', prompt: 'Describe what you see. Mention the setting, the people and one detail that stands out.', imageUrl: PHOTO(2), minWords: 40 }, answerKey: {} },
  { type: 'write_about_photo', cefr: 'B2', difficulty: 4, payload: { kind: 'write_photo', prompt: 'Describe the scene, then say what you think happened just before it.', imageUrl: PHOTO(3), minWords: 60 }, answerKey: {} },

  // ---- writing sample / prompt
  { type: 'writing_sample', cefr: 'B2', difficulty: 3, payload: { kind: 'write_prompt', prompt: 'Some people say students should choose their own subjects at 15. Others disagree. Write your opinion with reasons.', minWords: 100 }, answerKey: {} },
  { type: 'writing_sample', cefr: 'C1', difficulty: 5, payload: { kind: 'write_prompt', prompt: 'Should workplaces ban AI tools for writing? Give your view and address the strongest argument against it.', minWords: 140 }, answerKey: {} },
  { type: 'interactive_writing', cefr: 'B1', difficulty: 2, payload: { kind: 'write_prompt', prompt: 'You left a bag on a train. Write a message to the station asking for help.', minWords: 60 }, answerKey: {} },

  // ---- speaking
  { type: 'speak_about_photo', cefr: 'A2', difficulty: 1, payload: { kind: 'speak_photo', prompt: 'Describe the photo for 30 seconds.', imageUrl: PHOTO(1), seconds: 30 }, answerKey: {} },
  { type: 'speak_about_photo', cefr: 'B2', difficulty: 3, payload: { kind: 'speak_photo', prompt: 'Describe the scene and say what might happen next.', imageUrl: PHOTO(3), seconds: 45 }, answerKey: {} },
  { type: 'read_then_speak', cefr: 'B1', difficulty: 2, payload: { kind: 'speak_prompt', prompt: 'Read the text, then say what it is about in your own words.', passage: 'Public libraries in many cities now lend tools, seeds and musical instruments alongside books. Supporters say it turns them into community hubs; critics call it mission creep.', seconds: 30 }, answerKey: {} },
  { type: 'speak_about_photo', cefr: 'C1', difficulty: 5, payload: { kind: 'speak_photo', prompt: 'Describe the photo and give your interpretation of the mood.', imageUrl: PHOTO(2), seconds: 60 }, answerKey: {} },
  { type: 'interactive_speaking', cefr: 'B1', difficulty: 2, payload: { kind: 'speak_prompt', prompt: 'Answer in 2-3 sentences: what did you do last weekend?', seconds: 30 }, answerKey: {} },
  { type: 'interactive_speaking', cefr: 'B2', difficulty: 3, payload: { kind: 'speak_prompt', prompt: 'Answer in 3-4 sentences: should cities make public transport free?', seconds: 45 }, answerKey: {} },
  { type: 'speaking_sample', cefr: 'C1', difficulty: 4, payload: { kind: 'speak_prompt', prompt: 'Explain a change you would make in your city and why people should support it.', seconds: 90 }, answerKey: {} },

  // ---- reading: complete sentences and passage-level types reuse single_choice
  { type: 'ir_complete_sentences', cefr: 'B1', difficulty: 2, payload: { kind: 'single_choice', prompt: 'Complete the idea: the writer suggests that the plan was', options: ['too ambitious for the budget.', 'opposed by everyone.', 'finished ahead of time.', 'never discussed.'] }, answerKey: { choice: 0 } },
  { type: 'ir_identify_idea', cefr: 'B2', difficulty: 3, payload: { kind: 'single_choice', prompt: 'Which idea is central to the passage?', options: ['Tradition and innovation can coexist.', 'Technology always replaces craft.', 'Museums should close.', 'Students learn faster by testing.'] }, answerKey: { choice: 0 } },
  { type: 'ir_complete_passage', cefr: 'C1', difficulty: 4, payload: { kind: 'multi_gap', prompt: 'Complete the passage.', passage: 'The study was small, [1] its conclusions were widely reported. Later replications [2] to reproduce the effect.', gaps: [{ options: ['yet', 'so', 'because', 'unless'] }, { options: ['failed', 'fails', 'failing', 'fail'] }] }, answerKey: { choices: [0, 0] } },
  { type: 'il_listen_complete', cefr: 'B1', difficulty: 2, payload: { kind: 'single_choice', prompt: 'You hear a short announcement. What must passengers do?', options: ['Move to platform two.', 'Buy a new ticket.', 'Wait in the lounge.', 'Leave their luggage.'] }, answerKey: { choice: 0 } },
  { type: 'il_summarize', cefr: 'B2', difficulty: 4, payload: { kind: 'write_prompt', prompt: 'Summarise the argument you just heard in 3 sentences.', minWords: 45 }, answerKey: {} },
];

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

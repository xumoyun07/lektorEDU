// Scoring checks for the six payload kinds that arrived with the December bank.
import { scoreItem } from '../server/src/scoring.ts';
const base = { id: 'x', type: 'read_and_select', cefr: 'B1', difficulty: 3, media_key: null };
const results = [];
const check = (ok, label) => { results.push(ok); console.log((ok ? 'ok   ' : 'FAIL ') + label); };
const score = (payload, answer_key, response) => scoreItem({ ...base, payload, answer_key }, response);

check(score({ kind: 'yes_no', word: 'umbrella', prompt: 'x' }, { isReal: true }, { choice: 0 }) === 10, 'yes_no correct');
check(score({ kind: 'yes_no', word: 'umbrellla', prompt: 'x' }, { isReal: false }, { choice: 1 }) === 10, 'yes_no not-a-word correct');
check(score({ kind: 'yes_no', word: 'umbrella', prompt: 'x' }, { isReal: true }, { choice: 1 }) === 0, 'yes_no wrong');
check(score({ kind: 'fill_letters', prompt: 'x', before: 'a', after: 'b', blanks: 5, prefix: 'subm' }, { word: 'itted' }, { text: 'itted' }) === 10, 'fill_letters exact');
const partial = score({ kind: 'fill_letters', prompt: 'x', before: 'a', after: 'b', blanks: 5, prefix: 'subm' }, { word: 'itted' }, { text: 'iterd' });
check(partial > 0 && partial < 10, 'fill_letters partial credit (' + partial + ')');
check(score({ kind: 'c_test', prompt: 'x', segments: [] }, { words: ['structure', 'orb', 't'] }, { texts: ['structure', 'orb', 't'] }) === 10, 'c_test all gaps');
check(score({ kind: 'c_test', prompt: 'x', segments: [] }, { words: ['structure', 'orb', 't'] }, { texts: ['structure', '', 'x'] }) < 5, 'c_test two empty/wrong gaps');
check(score({ kind: 'highlight_passage', prompt: 'x', passage: 'p', question: 'q' }, { expectedText: 'Night markets open after sunset.' }, { text: 'Night markets open after sunset.' }) === 10, 'highlight exact sentence');
const hl = score({ kind: 'highlight_passage', prompt: 'x', passage: 'p', question: 'q' }, { expectedText: 'Night markets open after sunset when the streets become cooler.' }, { text: 'Night markets open after sunset.' });
check(hl > 0 && hl < 10, 'highlight partial sentence (' + hl + ')');
const iw = score({ kind: 'interactive_write', prompt: 'x', minWords: 20, followUpPrompt: 'y', followUpMinWords: 10 }, {}, { text: 'This is a longer answer about free transit and its benefits and drawbacks. However, costs matter because someone must pay for it.', followUp: 'The city could pay through taxes, which is fair because everyone benefits from buses and trams every day.' });
check(iw > 5 && iw <= 10, 'interactive_write graded both parts (' + iw + ')');
check(score({ kind: 'audio_dialogue', prompt: 'x', turns: [], options: [] }, { choice: 2 }, { choice: 2 }) === 10, 'audio_dialogue correct choice');
check(score({ kind: 'audio_dialogue', prompt: 'x', turns: [], options: [] }, { choice: 2 }, { choice: 0 }) === 0, 'audio_dialogue wrong choice');

const failed = results.filter(r => !r).length;
console.log('\n' + (results.length - failed) + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);

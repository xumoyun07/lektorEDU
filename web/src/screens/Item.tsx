import { useEffect, useMemo, useState } from 'react';
import type { Item } from '../api.ts';
import { Recorder } from './Recorder.tsx';

type Answer = { response: unknown; mediaKey?: string };

const SPEAK_TYPES = new Set(['speak_photo', 'speak_prompt']);
const WRITE_TYPES = new Set(['write_photo', 'write_prompt']);

function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function ItemView({
  item,
  onSubmit,
  busy,
}: {
  item: Item;
  onSubmit: (answer: Answer) => void;
  busy: boolean;
}) {
  const p = item.payload;
  const [choice, setChoice] = useState<number | null>(null);
  const [choices, setChoices] = useState<number[]>([]);
  const [text, setText] = useState('');
  const [media, setMedia] = useState<{ mediaKey: string; durationMs: number; transcript?: string; snapshotKey?: string } | null>(null);

  useEffect(() => {
    setChoice(null);
    setText('');
    setMedia(null);
    setChoices(p.kind === 'multi_gap' ? p.gaps.map(() => -1) : []);
  }, [item.id]);

  const ready = useMemo(() => {
    if (p.kind === 'single_choice' || p.kind === 'gap_choice') return choice !== null;
    if (p.kind === 'multi_gap') return choices.length === p.gaps.length && choices.every(c => c >= 0);
    if (p.kind === 'listen_type') return text.trim().length > 0;
    if (p.kind === 'write_photo' || p.kind === 'write_prompt') return wordCount(text) >= Math.max(10, Math.round(p.minWords * 0.5));
    return media !== null;
  }, [p, choice, choices, text, media]);

  function next() {
    if (p.kind === 'single_choice' || p.kind === 'gap_choice') onSubmit({ response: { choice } });
    else if (p.kind === 'multi_gap') onSubmit({ response: { choices } });
    else if (p.kind === 'listen_type' || WRITE_TYPES.has(p.kind)) onSubmit({ response: { text } });
    else if (media) onSubmit({ response: { mediaKey: media.mediaKey, durationMs: media.durationMs, transcript: media.transcript, snapshotKey: media.snapshotKey }, mediaKey: media.mediaKey });
  }

  function speak() {
    if (p.kind !== 'listen_type') return;
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(p.audioText);
    utterance.lang = 'en-US';
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div>
      <p className="tiny muted" style={{ marginBottom: 10 }}>
        {item.type.replace(/_/g, ' ')} - {item.cefr} - difficulty {item.difficulty} of 5
      </p>

      {(p.kind === 'single_choice' || p.kind === 'gap_choice') && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          {p.kind === 'gap_choice' && (
            <p className="gap-line" style={{ marginBottom: 12 }}>
              {p.before} <span className="gap-slot">{choice !== null ? p.options[choice] : '?'}</span> {p.after}
            </p>
          )}
          <div className="options" role="group" aria-label={p.prompt}>
            {p.options.map((option, index) => (
              <button
                key={option + index}
                type="button"
                className="option"
                aria-pressed={choice === index}
                onClick={() => setChoice(index)}
              >
                {option}
              </button>
            ))}
          </div>
        </>
      )}

      {p.kind === 'multi_gap' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          <div className="options">
            {p.gaps.map((gap, index) => (
              <label key={index} className="row" style={{ gap: 12 }}>
                <span className="tiny muted" style={{ minWidth: 42 }}>Gap {index + 1}</span>
                <select
                  className="option"
                  style={{ flex: 1 }}
                  value={choices[index] ?? -1}
                  onChange={event => {
                    const nextChoices = [...choices];
                    nextChoices[index] = Number(event.target.value);
                    setChoices(nextChoices);
                  }}
                >
                  <option value={-1}>Choose a word</option>
                  {gap.options.map((option, optionIndex) => (
                    <option key={option + optionIndex} value={optionIndex}>{option}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <p className="small muted" style={{ marginTop: 12, whiteSpace: 'pre-wrap' }}>{p.passage}</p>
        </>
      )}

      {p.kind === 'listen_type' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          <div className="row" style={{ marginBottom: 14 }}>
            <button className="btn secondary" type="button" onClick={speak}>Play the sentence</button>
            <span className="tiny muted">You can replay it as often as you like.</span>
          </div>
          <textarea
            aria-label="Type what you hear"
            value={text}
            onChange={event => setText(event.target.value)}
            placeholder="Type the sentence you heard..."
          />
        </>
      )}

      {p.kind === 'write_photo' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          <img className="photo" src={p.imageUrl} alt="Scene to describe" style={{ marginBottom: 14 }} />
          <textarea
            aria-label="Your answer"
            value={text}
            onChange={event => setText(event.target.value)}
            placeholder="Write your answer here..."
          />
          <p className="tiny muted" style={{ marginTop: 6 }}>
            {wordCount(text)} words - aim for at least {p.minWords}
          </p>
        </>
      )}

      {p.kind === 'write_prompt' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          <textarea
            aria-label="Your answer"
            value={text}
            onChange={event => setText(event.target.value)}
            placeholder="Write your answer here..."
          />
          <p className="tiny muted" style={{ marginTop: 6 }}>
            {wordCount(text)} words - aim for at least {p.minWords}
          </p>
        </>
      )}

      {p.kind === 'speak_photo' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          <img className="photo" src={p.imageUrl} alt="Scene to describe" style={{ marginBottom: 14 }} />
          <Recorder seconds={p.seconds} onReady={setMedia} />
        </>
      )}

      {p.kind === 'speak_prompt' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          {p.passage && <p className="small" style={{ background: 'var(--surface-2)', padding: 14, borderRadius: 12, marginBottom: 14 }}>{p.passage}</p>}
          <Recorder seconds={p.seconds} onReady={setMedia} />
        </>
      )}

      <div className="row" style={{ marginTop: 22, justifyContent: 'flex-end' }}>
        <button className="btn" type="button" onClick={next} disabled={!ready || busy}>
          {busy ? 'Saving...' : 'Next question'}
        </button>
      </div>
    </div>
  );
}
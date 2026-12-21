import { useEffect, useMemo, useState } from 'react';
import type { Item } from '../api.ts';
import { Recorder } from './Recorder.tsx';

type Answer = { response: unknown; mediaKey?: string };

function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function splitSentences(passage: string): string[] {
  return passage
    .split(/(?<=[.!?])\s+/)
    .map(sentence => sentence.trim())
    .filter(Boolean);
}

export function ItemView({
  item,
  onSubmit,
  busy,
  isLast = false,
}: {
  item: Item;
  onSubmit: (answer: Answer) => void;
  busy: boolean;
  isLast?: boolean;
}) {
  const p = item.payload;
  const [choice, setChoice] = useState<number | null>(null);
  const [choices, setChoices] = useState<number[]>([]);
  const [text, setText] = useState('');
  const [texts, setTexts] = useState<string[]>([]);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [followUp, setFollowUp] = useState('');
  const [replays, setReplays] = useState(0);
  const [media, setMedia] = useState<{ mediaKey: string; durationMs: number; transcript?: string; snapshotKey?: string } | null>(null);

  const gapCount = p.kind === 'c_test' ? p.segments.filter(s => typeof s !== 'string').length : 0;

  useEffect(() => {
    setChoice(null);
    setText('');
    setTexts([]);
    setHighlight(null);
    setFollowUp('');
    setReplays(0);
    setMedia(null);
    setChoices(p.kind === 'multi_gap' ? p.gaps.map(() => -1) : []);
  }, [item.id]);

  const ready = useMemo(() => {
    if (p.kind === 'single_choice' || p.kind === 'gap_choice' || p.kind === 'yes_no' || p.kind === 'audio_dialogue') return choice !== null;
    if (p.kind === 'multi_gap') return choices.length === p.gaps.length && choices.every(c => c >= 0);
    if (p.kind === 'listen_type') return text.trim().length > 0;
    if (p.kind === 'fill_letters') return text.trim().length >= Math.max(1, Math.min(3, p.blanks));
    if (p.kind === 'c_test') return texts.length === gapCount && texts.every(value => value.trim().length > 0);
    if (p.kind === 'highlight_passage') return highlight !== null;
    if (p.kind === 'interactive_write') {
      const mainOk = wordCount(text) >= Math.max(10, Math.round(p.minWords * 0.5));
      const followOk = !p.followUpPrompt || wordCount(followUp) >= Math.max(8, Math.round((p.followUpMinWords ?? 50) * 0.5));
      return mainOk && followOk;
    }
    if (p.kind === 'write_photo' || p.kind === 'write_prompt') return wordCount(text) >= Math.max(10, Math.round(p.minWords * 0.5));
    return media !== null;
  }, [p, choice, choices, text, texts, highlight, followUp, gapCount, media]);

  function next() {
    if (p.kind === 'single_choice' || p.kind === 'gap_choice' || p.kind === 'yes_no' || p.kind === 'audio_dialogue') onSubmit({ response: { choice } });
    else if (p.kind === 'multi_gap') onSubmit({ response: { choices } });
    else if (p.kind === 'c_test') onSubmit({ response: { texts } });
    else if (p.kind === 'highlight_passage') onSubmit({ response: { text: highlight } });
    else if (p.kind === 'interactive_write') onSubmit({ response: { text, followUp } });
    else if (p.kind === 'listen_type' || p.kind === 'fill_letters' || p.kind === 'write_photo' || p.kind === 'write_prompt') onSubmit({ response: { text } });
    else if (media) onSubmit({ response: { mediaKey: media.mediaKey, durationMs: media.durationMs, transcript: media.transcript, snapshotKey: media.snapshotKey }, mediaKey: media.mediaKey });
  }

  function speak() {
    if (!('speechSynthesis' in window)) return;
    if (p.kind === 'listen_type') {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(p.audioText);
      utterance.lang = 'en-US';
      utterance.rate = 0.92;
      window.speechSynthesis.speak(utterance);
    }
    if (p.kind === 'audio_dialogue') {
      if (replays >= (p.maxReplays ?? 2)) return;
      window.speechSynthesis.cancel();
      for (const turn of p.turns) {
        const utterance = new SpeechSynthesisUtterance(turn.text);
        utterance.lang = 'en-US';
        utterance.rate = 0.92;
        window.speechSynthesis.speak(utterance);
      }
      setReplays(count => count + 1);
    }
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

      {p.kind === 'yes_no' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          <p style={{ fontSize: 30, fontWeight: 650, letterSpacing: '-0.01em', marginBottom: 14 }}>{p.word}</p>
          <div className="options" role="group" aria-label={p.prompt}>
            {['Yes, it is a word', 'No, it is not'].map((label, index) => (
              <button
                key={label}
                type="button"
                className="option"
                aria-pressed={choice === index}
                onClick={() => setChoice(index)}
              >
                {label}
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

      {p.kind === 'fill_letters' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          <p className="gap-line" style={{ marginBottom: 12 }}>
            {p.before} <span className="gap-slot">{p.prefix}</span>
            <input
              aria-label={`Missing ${p.blanks} letters`}
              type="text"
              value={text}
              onChange={event => setText(event.target.value)}
              maxLength={p.blanks + 3}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              style={{ display: 'inline-block', width: 150, margin: '0 6px', padding: '6px 10px' }}
            />
            {p.after}
          </p>
          <p className="tiny muted">Type only the missing letters. {p.blanks} of them are missing.</p>
        </>
      )}

      {p.kind === 'c_test' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.title ? p.title + ' - ' + p.prompt : p.prompt}</h2>
          <p className="gap-line" style={{ marginBottom: 12 }}>
            {p.segments.map((segment, index) => {
              if (typeof segment === 'string') return <span key={'s' + index}>{segment}</span>;
              const gapIndex = p.segments.slice(0, index).filter(s => typeof s !== 'string').length;
              return (
                <span key={'g' + index} style={{ whiteSpace: 'nowrap' }}>
                  <span className="gap-slot">{segment.prefix}</span>
                  <input
                    aria-label={`Missing ${segment.blanks} letters, gap ${gapIndex + 1}`}
                    type="text"
                    value={texts[gapIndex] ?? ''}
                    onChange={event => {
                      const nextTexts = [...texts];
                      nextTexts[gapIndex] = event.target.value;
                      setTexts(nextTexts);
                    }}
                    maxLength={segment.blanks + 2}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    style={{ display: 'inline-block', width: 28 + segment.blanks * 10, margin: '0 4px', padding: '4px 8px' }}
                  />
                </span>
              );
            })}
          </p>
        </>
      )}

      {p.kind === 'highlight_passage' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          {p.title && <p className="tiny muted" style={{ marginBottom: 6 }}>{p.title}</p>}
          <p className="small" style={{ marginBottom: 10, fontWeight: 600 }}>{p.question}</p>
          <div className="options" role="group" aria-label="Select the sentence that answers the question">
            {splitSentences(p.passage).map((sentence, index) => (
              <button
                key={index}
                type="button"
                className="option"
                aria-pressed={highlight === sentence}
                onClick={() => setHighlight(sentence)}
              >
                {sentence}
              </button>
            ))}
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>Pick the sentence in the passage that answers the question.</p>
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

      {p.kind === 'audio_dialogue' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          {p.scenario && <p className="small muted" style={{ marginBottom: 10 }}>{p.scenario}</p>}
          <div className="row" style={{ marginBottom: 14 }}>
            <button
              className="btn secondary"
              type="button"
              onClick={speak}
              disabled={replays >= (p.maxReplays ?? 2)}
            >
              {replays === 0 ? 'Play the dialogue' : 'Play again'}
            </button>
            <span className="tiny muted">
              {Math.max(0, (p.maxReplays ?? 2) - replays)} replay(s) left
            </span>
          </div>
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
            {wordCount(text)} {wordCount(text) === 1 ? 'word' : 'words'} - aim for at least {p.minWords}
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
            {wordCount(text)} {wordCount(text) === 1 ? 'word' : 'words'} - aim for at least {p.minWords}
          </p>
        </>
      )}

      {p.kind === 'interactive_write' && (
        <>
          <h2 style={{ marginBottom: 14 }}>{p.prompt}</h2>
          <textarea
            aria-label="Your answer"
            value={text}
            onChange={event => setText(event.target.value)}
            placeholder="Write your answer here..."
          />
          <p className="tiny muted" style={{ marginTop: 6 }}>
            {wordCount(text)} {wordCount(text) === 1 ? 'word' : 'words'} - aim for at least {p.minWords}
          </p>
          {p.followUpPrompt && (
            <>
              <h3 style={{ marginTop: 18, marginBottom: 8 }}>{p.followUpPrompt}</h3>
              <textarea
                aria-label="Follow-up answer"
                value={followUp}
                onChange={event => setFollowUp(event.target.value)}
                placeholder="Follow-up answer..."
                style={{ minHeight: 110 }}
              />
              <p className="tiny muted" style={{ marginTop: 6 }}>
                {wordCount(followUp)} {wordCount(followUp) === 1 ? 'word' : 'words'} - aim for at least {p.followUpMinWords ?? 50}
              </p>
            </>
          )}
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
          {busy ? 'Saving...' : isLast ? 'Finish and see your result' : 'Next question'}
        </button>
      </div>
    </div>
  );
}
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.ts';
import { Brand, LanguageButton, useSession } from '../App.tsx';

type Article = { topic: string; question: string; answer: string };

const ARTICLES: Article[] = [
  { topic: 'The run', question: 'How long does a run take?', answer: 'About fifteen minutes: 25 questions, no timer that cuts you off. You can close the tab and come back; the run continues where you stopped.' },
  { topic: 'The run', question: 'Why did the questions suddenly get harder?', answer: 'They are supposed to. Answer one well and the next is a step harder; miss one and it steps back. That is how 25 questions find your edge.' },
  { topic: 'The run', question: 'Can I use my phone?', answer: 'Yes. The site works in Safari and Chrome on a phone, and the camera preview works there too.' },
  { topic: 'The run', question: 'What if my camera does not work?', answer: 'Speaking questions need a microphone. Reading, listening and writing do not. If the browser blocks the camera, allow it in the address bar and check again from the setup screen.' },
  { topic: 'Scoring', question: 'How is the score calculated?', answer: 'Each answer earns 0 to 10 points. Points are averaged per skill, scaled to 10-160, and the overall is the mean of the four skills rounded to the nearest five. Integrated subscores are the means of their pairs.' },
  { topic: 'Scoring', question: 'Who grades the written and spoken answers?', answer: 'A language model with a rubric covering task response, language and cohesion. Answers are cached, so retaking with the same words returns the same score.' },
  { topic: 'Scoring', question: 'Why do I see "scoring your answers" sometimes?', answer: 'Free-text answers are graded one at a time after you submit. It usually takes a few seconds.' },
  { topic: 'Results', question: 'Is this a certificate?', answer: 'No. It is a practice estimate. Every result and every shared page says so, because a university would be wrong to treat it as anything else.' },
  { topic: 'Results', question: 'What is the verification code?', answer: 'Creating a public link turns the link slug into a verification code printed on the certificate. Anyone holding the link can open the same result and see it is genuine.' },
  { topic: 'Results', question: 'Can I delete a shared link?', answer: 'Yes. Revoking it kills the link and the code with it. The result itself stays in your account.' },
  { topic: 'Account', question: 'I did not get the confirmation email.', answer: 'There may be no mail provider configured on this deployment. The home screen shows the link directly when that is the case. If it does not, use "send it again".' },
  { topic: 'Account', question: 'I forgot my password.', answer: 'Use the reset link on the sign-in screen. The link works once and for an hour, and it signs out every other device.' },
  { topic: 'Account', question: 'How do I delete my account?', answer: 'Settings, then Delete the account, then your password. It removes the account, the runs, the recordings and the links. There is no undo.' },
  { topic: 'Privacy', question: 'What do you store?', answer: 'Email, name if you give one, country if you set one, and the runs themselves: answers, audio, and scores. No passport, no precise location, no trackers beyond a page view counter.' },
  { topic: 'Privacy', question: 'Can I take my data elsewhere?', answer: 'Settings, Download JSON. It contains the account, every run, every answer and every share link.' },
];

export function HelpScreen() {
  const { user } = useSession();
  const [query, setQuery] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return ARTICLES;
    return ARTICLES.filter(article =>
      (article.question + ' ' + article.answer + ' ' + article.topic).toLowerCase().includes(needle),
    );
  }, [query]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.support({ email, subject, body });
      setSent(true);
      setSubject('');
      setBody('');
    } catch {
      setError('Could not send it. Check the fields and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="landing" style={{ maxWidth: 760 }}>
      <nav className="landing-nav">
        <Brand />
        <div className="row"><LanguageButton /><Link className="btn ghost" to={user ? '/app' : '/'}>{user ? 'Your runs' : 'Home'}</Link></div>
      </nav>

      <h1 style={{ marginTop: 8 }}>Help</h1>
      <p className="muted small" style={{ marginTop: 8 }}>
        Fifteen answers, and a form at the bottom if none of them fits.
      </p>

      <div className="field" style={{ marginTop: 20 }}>
        <label htmlFor="help-search" className="sr-only">Search help</label>
        <input
          id="help-search"
          className="faq-search"
          type="search"
          placeholder="Search: score, camera, delete, password..."
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </div>

      <div className="faq" style={{ marginTop: 18 }}>
        {shown.map(article => (
          <details key={article.question}>
            <summary>{article.question}</summary>
            <p className="muted small" style={{ marginTop: 8 }}>{article.answer}</p>
            <p className="tiny muted" style={{ marginTop: 6 }}>{article.topic}</p>
          </details>
        ))}
        {shown.length === 0 && <p className="muted small">Nothing matches that. Write to us below.</p>}
      </div>

      <section className="card" style={{ marginTop: 32 }}>
        <h2>Still stuck?</h2>
        {sent ? (
          <p className="notice" style={{ marginTop: 12 }}>
            Got it - your message is saved. This server is run by one person, so a reply may take a while.
          </p>
        ) : (
          <form className="ticket-form" onSubmit={submit}>
            <div className="field">
              <label htmlFor="ticket-email">Your email</label>
              <input id="ticket-email" type="email" required value={email} onChange={event => setEmail(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="ticket-subject">Subject</label>
              <input id="ticket-subject" type="text" required minLength={3} maxLength={160} value={subject} onChange={event => setSubject(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="ticket-body">What happened?</label>
              <textarea id="ticket-body" required minLength={10} maxLength={5000} value={body} onChange={event => setBody(event.target.value)} />
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <div>
              <button className="btn" type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send it'}</button>
            </div>
          </form>
        )}
      </section>

      <footer className="landing-footer">
        <span>lektor EDU</span>
        <span>Not affiliated with, endorsed by, or connected to Duolingo.</span>
      </footer>
    </div>
  );
}
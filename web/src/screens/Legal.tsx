import { Link, useParams } from 'react-router-dom';
import { Brand } from '../App.tsx';

const CONTENT: Record<string, { title: string; updated: string; sections: Array<[string, string[]]> }> = {
  terms: {
    title: 'Terms of use',
    updated: 'Last updated: 21 December 2026',
    sections: [
      ['What this is', ['lektor EDU is a free practice test for English. A score is an estimate produced by a published method. It is not a certificate, not an official examination result and must not be presented as one to any institution.']],
      ['No affiliation', ['lektor EDU is not affiliated with, endorsed by, or connected to Duolingo, or to any other test provider. The item formats follow publicly documented examination practice; the questions, texts and images are our own.']],
      ['Acceptable use', ['Use the service for your own practice. Do not attempt to break it, automate it against its limits, or upload unlawful content. Accounts found doing so may be suspended.']],
      ['Availability and changes', ['The service is provided as is, without warranty of availability. Features may change or be withdrawn. The free price is not a promise that the service will always exist.']],
      ['Contact', ['Questions about these terms go through the support form in the Help centre.']],
    ],
  },
  privacy: {
    title: 'Privacy policy',
    updated: 'Last updated: 21 December 2026',
    sections: [
      ['What we store', ['Account: email address, password hash (scrypt), optional name and country, interface language. Runs: the items served, your answers, recordings of spoken answers, optional camera snapshots, points and scores. Sharing: public link slugs you create and their view counts. Support: tickets you send, with the email address you give.']],
      ['Why', ['To run the test, grade it, show your history and let you share a result. Grading of written and spoken answers is done by a language model; the transcript of a spoken answer may come from your browser speech recognition.']],
      ['Processors', ['DeepSeek (model grading of free-text answers, primary) and Google Gemini (fallback), both by official API; Resend (transactional email) when configured by the operator. Audio and images are stored on the server operated for this service. No analytics or advertising tracker is installed.']],
      ['How long', ['Recordings and snapshots are deleted automatically 30 days after upload. A run abandoned for a week is closed. Account, runs and scores stay until you delete the account. Deleting the account removes the account, runs, recordings and links; there is no backup copy we can restore.']],
      ['Your rights', ['Settings -> Download JSON exports the account, every run, every answer and every share link. Settings -> Delete the account deletes it after a password confirmation. You can also write through the support form.']],
    ],
  },
  cookies: {
    title: 'Cookies and local storage',
    updated: 'Last updated: 21 December 2026',
    sections: [
      ['Essential only', ['One httpOnly session cookie (lektor_session) keeps you signed in. It is required and expires after 30 days of inactivity.']],
      ['Local preferences', ['Your interface language is stored in localStorage (lektor_lang). No tracking cookies, no advertising identifiers, no third-party embeds.']],
      ['Offline shell', ['The built app keeps a copy of its own static files (HTML, CSS, JS, icons) in the browser Cache Storage so it can open without a connection. API responses are never cached.']],
    ],
  },
};

export function LegalScreen() {
  const { page } = useParams<{ page: string }>();
  const doc = page ? CONTENT[page] : undefined;
  if (!doc) {
    return (
      <div className="landing" style={{ maxWidth: 760 }}>
        <nav className="landing-nav"><Brand /></nav>
        <h1>Page not found</h1>
        <p className="muted small" style={{ marginTop: 10 }}><Link to="/">Back to the home page</Link></p>
      </div>
    );
  }
  return (
    <div className="landing" style={{ maxWidth: 760 }}>
      <nav className="landing-nav"><Brand /><Link className="btn ghost" to="/">Home</Link></nav>
      <h1 style={{ marginTop: 8 }}>{doc.title}</h1>
      <p className="tiny muted" style={{ marginTop: 6 }}>{doc.updated}</p>
      {doc.sections.map(([heading, paragraphs]) => (
        <section key={heading} style={{ marginTop: 24 }}>
          <h2>{heading}</h2>
          {paragraphs.map(text => <p key={text} className="muted small" style={{ marginTop: 8 }}>{text}</p>)}
        </section>
      ))}
      <footer className="landing-footer">
        <span><Link to="/legal/terms">Terms</Link> - <Link to="/legal/privacy">Privacy</Link> - <Link to="/legal/cookies">Cookies</Link></span>
        <span>Not affiliated with, endorsed by, or connected to Duolingo.</span>
      </footer>
    </div>
  );
}


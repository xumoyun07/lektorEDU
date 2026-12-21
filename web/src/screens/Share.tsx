import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type Scores } from '../api.ts';

const dateFmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' });

export function ShareScreen() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<(Scores & { full_name: string; started_at: string }) | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api.publicShare(slug)
      .then(r => setData(r.result))
      .catch(() => setMissing(true));
  }, [slug]);

  if (missing) {
    return (
      <main className="center">
        <div className="card">
          <h1>Link not found</h1>
          <p className="muted small" style={{ marginTop: 8 }}>This result was removed or never existed.</p>
          <p style={{ marginTop: 18 }}><Link className="btn" to="/login">Try the test yourself</Link></p>
        </div>
      </main>
    );
  }

  if (!data) return <main className="center"><p className="muted">Opening the result...</p></main>;

  const bars: Array<[keyof Scores, string]> = [
    ['reading', 'Reading'], ['writing', 'Writing'], ['speaking', 'Speaking'], ['listening', 'Listening'],
    ['literacy', 'Literacy'], ['comprehension', 'Comprehension'], ['conversation', 'Conversation'], ['production', 'Production'],
  ];

  return (
    <main style={{ maxWidth: 640, margin: '0 auto' }}>
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">l</span>
          lektor <span className="tag">EDU</span>
        </Link>
      </header>
      <section className="card" style={{ textAlign: 'center' }}>
        <p className="tiny muted">English estimate</p>
        <div className="gauge-value" style={{ fontSize: 72 }}>{data.overall}</div>
        <p className="small muted">out of 160</p>
        <p className="small" style={{ marginTop: 14 }}>
          {data.full_name || 'A lektor candidate'} - {dateFmt.format(new Date(data.started_at))}
        </p>
        <div className="notice" style={{ marginTop: 18, textAlign: 'left' }}>
          Self-administered practice estimate. Not a proctored certificate, and not a Duolingo English Test score.
        </div>
      </section>
      <section className="card">
        <div className="subscores">
          {bars.map(([key, label]) => (
            <div className="subscore" key={key}>
              <div className="spread"><span className="small">{label}</span><strong className="small">{data[key]}</strong></div>
              <div className="bar"><span style={{ width: `${Math.max(0, ((data[key] - 10) / 150) * 100)}%` }} /></div>
            </div>
          ))}
        </div>
      </section>
      <p style={{ textAlign: 'center', marginTop: 20 }}>
        <Link className="btn secondary" to={'/s/' + slug + '/certificate'} style={{ marginRight: 10 }}>Certificate</Link>
        <Link className="btn" to="/login">Measure your own English</Link>
      </p>
    </main>
  );
}
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type Certificate } from '../api.ts';

const dateFmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' });

function Document({ data }: { data: Certificate }) {
  const rows: Array<[string, number]> = [
    ['Reading', data.scores.reading],
    ['Writing', data.scores.writing],
    ['Speaking', data.scores.speaking],
    ['Listening', data.scores.listening],
    ['Literacy', data.scores.literacy],
    ['Comprehension', data.scores.comprehension],
    ['Conversation', data.scores.conversation],
    ['Production', data.scores.production],
  ];

  return (
    <article className="certificate" aria-label="Certificate of English level">
      <header className="cert-head">
        <div className="brand" style={{ fontSize: 18 }}>
          <span className="brand-mark" aria-hidden="true">l</span>
          lektor <span className="tag">EDU</span>
        </div>
        <div className="tiny muted">English proficiency estimate</div>
      </header>

      <h1 className="cert-name">{data.name}</h1>
      <p className="muted small">took the 25-question adaptive run on {dateFmt.format(new Date(data.date))}</p>

      <div className="cert-score">
        <div className="cert-overall">{data.scores.overall}</div>
        <div className="tiny muted">out of 160</div>
      </div>

      <div className="cert-grid">
        {rows.map(([label, value]) => (
          <div key={label} className="cert-row">
            <span className="small">{label}</span>
            <strong className="small">{value}</strong>
          </div>
        ))}
      </div>

      <footer className="cert-foot">
        <div className="tiny">
          {data.verification
            ? 'Verification code: ' + data.verification
            : 'Private result: make a share link to give this a verification code.'}
        </div>
        <div className="tiny muted" style={{ marginTop: 8 }}>
          Self-administered practice estimate. Not a proctored certification and not a score from any other
          test. The camera preview was on while the candidate spoke, and spoken answers were recorded.
        </div>
      </footer>
    </article>
  );
}

export function CertificateScreen() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Certificate | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api.certificate(id).then(r => setData(r.certificate)).catch(() => setError('No certificate for that run yet.'));
  }, [id]);

  if (error) return <main className="center"><p className="error">{error}</p></main>;
  if (!data) return <main className="center"><p className="muted">Preparing the certificate...</p></main>;

  return (
    <main>
      <div className="no-print row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
        <Link className="btn secondary" to={'/result/' + id}>Back to the result</Link>
        <button className="btn" type="button" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <Document data={data} />
    </main>
  );
}

export function PublicCertificateScreen() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<Certificate | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api.publicCertificate(slug).then(r => setData(r.certificate)).catch(() => setMissing(true));
  }, [slug]);

  if (missing) return <main className="center"><p className="error">This certificate is not public.</p></main>;
  if (!data) return <main className="center"><p className="muted">Opening the certificate...</p></main>;

  return (
    <main>
      <div className="no-print row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
        <Link className="btn secondary" to={'/s/' + slug}>Back to the result</Link>
        <button className="btn" type="button" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <Document data={data} />
    </main>
  );
}

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type Certificate } from '../api.ts';
import { BrandMark, LanguageButton, useI18n } from '../App.tsx';

function Document({ data }: { data: Certificate }) {
  const { t, lang } = useI18n();
  const dateFmt = new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'long' });
  const rows: Array<[string, number]> = [
    ['skill.reading', data.scores.reading],
    ['skill.writing', data.scores.writing],
    ['skill.speaking', data.scores.speaking],
    ['skill.listening', data.scores.listening],
    ['skill.literacy', data.scores.literacy],
    ['skill.comprehension', data.scores.comprehension],
    ['skill.conversation', data.scores.conversation],
    ['skill.production', data.scores.production],
  ];

  return (
    <article className="certificate" aria-label="Certificate of English level">
      <header className="cert-head">
        <div className="brand" style={{ fontSize: 18 }}>
          <BrandMark />
          lektor <span className="tag">EDU</span>
        </div>
        <div className="tiny muted">{t('cert.kind')}</div>
      </header>

      <h1 className="cert-name">{data.name}</h1>
      <p className="muted small">{t('cert.took')} {dateFmt.format(new Date(data.date))}</p>

      <div className="cert-score">
        <div className="cert-overall">{data.scores.overall}</div>
        <div className="tiny muted">{t('cert.outOf')}</div>
      </div>

      <div className="cert-grid">
        {rows.map(([label, value]) => (
          <div key={label} className="cert-row">
            <span className="small">{t(label)}</span>
            <strong className="small">{value}</strong>
          </div>
        ))}
      </div>

      <footer className="cert-foot">
        <div className="tiny">
          {data.verification ? t('cert.verified') + ' ' + data.verification : t('cert.private')}
        </div>
        <div className="tiny muted" style={{ marginTop: 8 }}>{t('cert.footer')}</div>
      </footer>
    </article>
  );
}

export function CertificateScreen() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();
  const [data, setData] = useState<Certificate | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api.certificate(id).then(r => setData(r.certificate)).catch(() => setError(t('cert.no')));
  }, [id, t]);

  if (error) return <main className="center"><p className="error">{error}</p></main>;
  if (!data) return <main><div className="certificate" style={{ minHeight: 640 }} aria-busy="true"><div className="skeleton" style={{ minHeight: 600, height: '100%' }} /></div></main>;

  return (
    <main>
      <div className="no-print row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
        <Link className="btn secondary" to={'/result/' + id}>{t('cert.back')}</Link>
        <div className="row">
          <LanguageButton />
          <button className="btn" type="button" onClick={() => window.print()}>{t('cert.print')}</button>
        </div>
      </div>
      <Document data={data} />
    </main>
  );
}

export function PublicCertificateScreen() {
  const { slug } = useParams<{ slug: string }>();
  const { t } = useI18n();
  const [data, setData] = useState<Certificate | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api.publicCertificate(slug).then(r => setData(r.certificate)).catch(() => setMissing(true));
  }, [slug]);

  if (missing) return <main className="cert-page"><p className="error">{t('share.certMissing')}</p></main>;
  if (!data) return <main className="cert-page"><div className="certificate" style={{ minHeight: 640 }} aria-busy="true"><div className="skeleton" style={{ minHeight: 600, height: '100%' }} /></div></main>;

  return (
    <main className="cert-page">
      <div className="no-print row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
        <Link className="btn secondary" to={'/s/' + slug}>{t('cert.back')}</Link>
        <div className="row">
          <LanguageButton />
          <button className="btn" type="button" onClick={() => window.print()}>{t('cert.print')}</button>
        </div>
      </div>
      <Document data={data} />
    </main>
  );
}
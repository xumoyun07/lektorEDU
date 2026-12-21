import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type Scores } from '../api.ts';
import { Brand, LanguageButton, useI18n } from '../App.tsx';

export function ShareScreen() {
  const { slug } = useParams<{ slug: string }>();
  const { t, lang } = useI18n();
  const dateFmt = new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'long' });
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
          <h1>{t('share.missing.title')}</h1>
          <p className="muted small" style={{ marginTop: 8 }}>{t('share.missing.body')}</p>
          <p style={{ marginTop: 18 }}><Link className="btn" to="/login">{t('share.cta')}</Link></p>
        </div>
      </main>
    );
  }

  if (!data) return <main className="center"><p className="muted">{t('share.opening')}</p></main>;

  const bars: Array<[keyof Scores, string]> = [
    ['reading', 'skill.reading'], ['writing', 'skill.writing'], ['speaking', 'skill.speaking'], ['listening', 'skill.listening'],
    ['literacy', 'skill.literacy'], ['comprehension', 'skill.comprehension'], ['conversation', 'skill.conversation'], ['production', 'skill.production'],
  ];

  return (
    <main style={{ maxWidth: 640, margin: '0 auto' }}>
      <header className="topbar">
        <Brand />
        <LanguageButton />
      </header>
      <section className="card" style={{ textAlign: 'center' }}>
        <p className="tiny muted">{t('share.estimate')}</p>
        <div className="gauge-value" style={{ fontSize: 72 }}>{data.overall}</div>
        <p className="small muted">{t('share.outOf')}</p>
        <p className="small" style={{ marginTop: 14 }}>
          {data.full_name || t('share.candidate')} - {dateFmt.format(new Date(data.started_at))}
        </p>
        <div className="notice" style={{ marginTop: 18, textAlign: 'left' }}>{t('share.notice')}</div>
      </section>
      <section className="card">
        <div className="subscores">
          {bars.map(([key, label]) => (
            <div className="subscore" key={key}>
              <div className="spread"><span className="small">{t(label)}</span><strong className="small">{data[key]}</strong></div>
              <div className="bar"><span style={{ width: Math.max(0, ((data[key] - 10) / 150) * 100) + '%' }} /></div>
            </div>
          ))}
        </div>
      </section>
      <p style={{ textAlign: 'center', marginTop: 20 }}>
        <Link className="btn secondary" to={'/s/' + slug + '/certificate'} style={{ marginRight: 10 }}>{t('share.cert')}</Link>
        <Link className="btn" to="/login">{t('share.measure')}</Link>
      </p>
    </main>
  );
}


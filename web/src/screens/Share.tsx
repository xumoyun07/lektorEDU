import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type Scores } from '../api.ts';
import { Brand, LanguageButton, useI18n } from '../App.tsx';
import { ScoreScale, ScoreValue } from '../components/Score.tsx';

const INDIVIDUAL: Array<[keyof Scores, string]> = [
  ['reading', 'skill.reading'],
  ['writing', 'skill.writing'],
  ['speaking', 'skill.speaking'],
  ['listening', 'skill.listening'],
];
const INTEGRATED: Array<[keyof Scores, string]> = [
  ['literacy', 'skill.literacy'],
  ['comprehension', 'skill.comprehension'],
  ['conversation', 'skill.conversation'],
  ['production', 'skill.production'],
];

function Bar({ label, value, integrated }: { label: string; value: number; integrated?: boolean }) {
  const pct = Math.min(100, Math.max(0, ((value - 10) / 150) * 100));
  return (
    <div className={'subscore' + (integrated ? ' integrated' : '')}>
      <div className="spread">
        <span className="small">{label}</span>
        <strong className="small">{value}</strong>
      </div>
      <div className="bar"><span style={{ width: pct + '%' }} /></div>
    </div>
  );
}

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

  if (!data) {
    return (
      <div className="share-page" aria-busy="true" aria-label={t('share.opening')}>
        <header className="topbar"><Brand /><LanguageButton /></header>
        <section className="card score-card" style={{ minHeight: 260 }}>
          <div className="skeleton" style={{ width: 130, height: 12 }} />
          <div className="skeleton" style={{ width: 190, height: 84, marginTop: 18 }} />
          <div className="skeleton" style={{ width: '100%', maxWidth: 520, height: 8, marginTop: 24 }} />
          <div className="skeleton" style={{ width: 220, height: 14, marginTop: 20 }} />
        </section>
        <section className="card" style={{ minHeight: 250 }}>
          <div className="subscores">
            {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
              <div className="subscore" key={i}>
                <div className="skeleton" style={{ width: '55%', height: 12 }} />
                <div className="skeleton" style={{ width: '100%', height: 8 }} />
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="share-page">
      <header className="topbar">
        <Brand />
        <LanguageButton />
      </header>
      <section className="card score-card">
        <p className="kicker">{t('share.estimate')}</p>
        <ScoreValue value={data.overall} unit={t('share.outOf')} />
        <ScoreScale value={data.overall} label={t('result.scale')} />
        <p className="small" style={{ marginTop: 16 }}>
          {data.full_name || t('share.candidate')} · {dateFmt.format(new Date(data.started_at))}
        </p>
        <p className="result-disclosure">{t('share.notice')}</p>
      </section>
      <section className="card">
        <h2 style={{ marginBottom: 18 }}>{t('result.breakdown')}</h2>
        <div className="subscores">
          {INDIVIDUAL.map(([key, label]) => (
            <Bar key={key} label={t(label)} value={data[key]} />
          ))}
        </div>
        <h3 className="muted" style={{ marginTop: 26, marginBottom: 12 }}>{t('result.integrated')}</h3>
        <div className="subscores">
          {INTEGRATED.map(([key, label]) => (
            <Bar key={key} label={t(label)} value={data[key]} integrated />
          ))}
        </div>
      </section>
      <div className="result-actions" style={{ marginTop: 20 }}>
        <Link className="btn" to="/login">{t('share.measure')}</Link>
        <Link className="btn secondary" to={'/s/' + slug + '/certificate'}>{t('share.cert')}</Link>
      </div>
    </div>
  );
}


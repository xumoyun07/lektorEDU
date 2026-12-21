import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type ResultItem, type Scores } from '../api.ts';
import { useI18n } from '../App.tsx';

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

function Gauge({ value, caption }: { value: number; caption: string }) {
  const pct = Math.min(1, Math.max(0, (value - 10) / 150));
  const radius = 74;
  const circumference = Math.PI * radius;
  return (
    <div className="gauge">
      <svg width="190" height="110" viewBox="0 0 190 110" role="img" aria-label={caption}>
        <path d="M 21 100 A 74 74 0 0 1 169 100" fill="none" stroke="var(--surface-2)" strokeWidth="14" strokeLinecap="round" />
        <path
          d="M 21 100 A 74 74 0 0 1 169 100"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={pct * circumference + ' ' + circumference}
        />
      </svg>
      <div className="gauge-value" style={{ marginTop: -34 }}>{value}</div>
      <div className="tiny muted">{caption}</div>
    </div>
  );
}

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

export function ResultScreen() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();
  const [scores, setScores] = useState<Scores | null>(null);
  const [items, setItems] = useState<ResultItem[]>([]);
  const [slug, setSlug] = useState<string | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scoring, setScoring] = useState(true);
  const [failed, setFailed] = useState(false);
  const [slow, setSlow] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!id) return;
    let timer: number | undefined;
    let cancelled = false;
    let polls = 0;
    setFailed(false);
    setSlow(false);

    const load = () => {
      api.result(id)
        .then(r => {
          if (cancelled) return;
          if (r.scores) {
            setScores(r.scores);
            setItems(r.items);
            setSlug(r.share ? r.share.slug : null);
            setShareId(r.share ? r.share.id : null);
            setScoring(false);
            return;
          }
          if (r.attempt && (r.attempt as { status?: string }).status === 'failed') {
            setScoring(false);
            setFailed(true);
            return;
          }
          polls += 1;
          if (polls >= 45) {
            setScoring(false);
            setSlow(true);
            return;
          }
          timer = window.setTimeout(load, 2000);
        })
        .catch(() => setError(t('result.notReady')));
    };

    load();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [id, t, nonce]);

  async function retryScoring() {
    if (!id) return;
    setFailed(false);
    setSlow(false);
    setScoring(true);
    await api.submit(id).catch(() => {});
    setNonce(n => n + 1);
  }

  async function revoke() {
    if (!shareId) return;
    await api.revokeShare(shareId).catch(() => {});
    setShareId(null);
    setSlug(null);
    setShared(false);
  }

  async function share() {
    if (!id) return;
    if (slug) {
      await navigator.clipboard?.writeText(window.location.origin + '/s/' + slug).catch(() => {});
      setShared(true);
      return;
    }
    const out = await api.share(id);
    setSlug(out.slug);
    setShareId(out.id);
    setShared(true);
    await navigator.clipboard?.writeText(window.location.origin + '/s/' + out.slug).catch(() => {});
  }

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!scores) {
    if (failed || slow) {
      return (
        <main className="center">
          <div className="card" style={{ textAlign: 'center' }}>
            <h2>{t(failed ? 'result.failedTitle' : 'result.slowTitle')}</h2>
            <p className="muted small" style={{ marginTop: 10 }}>{t(failed ? 'result.failedBody' : 'result.slowBody')}</p>
            <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
              <button className="btn" type="button" onClick={retryScoring}>
                {t(failed ? 'result.retry' : 'result.checkAgain')}
              </button>
            </div>
          </div>
        </main>
      );
    }
    return (
      <main className="center">
        <div className="card" style={{ textAlign: 'center', minHeight: 260, display: 'grid', alignContent: 'center' }}>
          <h2>{scoring ? t('result.scoring') : t('result.almost')}</h2>
          <p className="muted small" style={{ marginTop: 10 }}>{t('result.scoringBody')}</p>
          <div className="progress indeterminate" style={{ marginTop: 18 }}><span /></div>
        </div>
      </main>
    );
  }

  const total = items.reduce((acc, item) => acc + Number(item.points ?? 0), 0);

  return (
    <main>
      <section className="card" style={{ textAlign: 'center' }}>
        <p className="tiny muted">{t('result.estimate')}</p>
        <div className="reveal" style={{ ['--i' as string]: 0 }}>
          <Gauge value={scores.overall} caption={t('result.outOf')} />
        </div>
        <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
          <span className="pill">{items.length} {t('result.answered')}</span>
          <span className="pill">{total.toFixed(0)} {t('result.of')} {items.length * 10} {t('result.points')}</span>
        </div>
        <div className="notice" style={{ marginTop: 20, textAlign: 'left' }}>
          {t('result.disclosure')}
        </div>
      </section>

      <section className="card">
        <h2 style={{ marginBottom: 16 }}>{t('result.breakdown')}</h2>
        <div className="subscores">
          {INDIVIDUAL.map(([key, label], index) => (
            <div key={key} className="reveal" style={{ ['--i' as string]: index + 1 }}>
              <Bar label={t(label)} value={scores[key]} />
            </div>
          ))}
        </div>
        <h3 style={{ marginTop: 24, marginBottom: 12 }} className="muted">{t('result.integrated')}</h3>
        <div className="subscores">
          {INTEGRATED.map(([key, label], index) => (
            <div key={key} className="reveal" style={{ ['--i' as string]: index + 5 }}>
              <Bar label={t(label)} value={scores[key]} integrated />
            </div>
          ))}
        </div>
        <p className="tiny muted" style={{ marginTop: 18 }}>{t('result.arithmetic')}</p>
      </section>

      <section className="card">
        <h2 style={{ marginBottom: 14 }}>{t('result.shareTitle')}</h2>
        {slug ? (
          <div className="row">
            <code className="small" style={{ background: 'var(--surface-2)', padding: '10px 14px', borderRadius: 10, wordBreak: 'break-all' }}>
              {window.location.origin}/s/{slug}
            </code>
            <button className="btn secondary" type="button" onClick={share}>{t('result.copy')}</button>
            <button className="btn ghost" type="button" onClick={revoke}>{t('result.revoke')}</button>
          </div>
        ) : (
          <div className="row">
            <button className="btn" type="button" onClick={share}>{t('result.createLink')}</button>
            <span className="tiny muted">{t('result.linkHint')}</span>
          </div>
        )}
        <p className="tiny" style={{ marginTop: 10, minHeight: 20, color: 'var(--success)' }}>{shared ? t('result.copied') : ''}</p>
        <p style={{ marginTop: 16 }}>
          <Link className="btn secondary" to={'/certificate/' + id}>{t('result.certificate')}</Link>
          <span className="tiny muted" style={{ marginLeft: 10 }}>{t('result.certHint')}</span>
        </p>
      </section>

      <section className="card">
        <h2 style={{ marginBottom: 14 }}>{t('result.every')}</h2>
        <ul className="list">
          {items.map(item => (
            <li key={item.position} className="attempt-row" style={{ alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <div className="small">
                  <strong>{item.position}.</strong> {String((item.payload as { prompt?: string }).prompt || item.type).slice(0, 90)}
                </div>
                {typeof (item.response as { snapshotKey?: string }).snapshotKey === 'string' && (
                  <img
                    src={'/api/media/' + (item.response as { snapshotKey: string }).snapshotKey}
                    alt="Photo taken during this answer"
                    style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 8, marginTop: 6, border: '1px solid var(--border)' }}
                  />
                )}
                {typeof item.media_key === 'string' && item.media_key.length > 0 && (
                  <audio
                    controls
                    preload="none"
                    src={'/api/media/' + item.media_key}
                    style={{ width: '100%', maxWidth: 340, marginTop: 8, display: 'block' }}
                    aria-label={'Recorded answer to question ' + item.position}
                  />
                )}
                <div className="tiny muted">
                  {item.type.replace(/_/g, ' ')} - {item.cefr}
                  {typeof (item.response as { text?: string }).text === 'string' && (item.response as { text: string }).text
                    ? ' - ' + (item.response as { text: string }).text.slice(0, 80)
                    : ''}
                </div>
              </div>
              <strong className="small">{Number(item.points ?? 0).toFixed(0)}/10</strong>
            </li>
          ))}
        </ul>
      </section>

      <p style={{ textAlign: 'center', marginTop: 20 }}>
        <Link className="btn secondary" to="/app">{t('result.back')}</Link>
      </p>
    </main>
  );
}
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, type AttemptSummary } from '../api.ts';
import { useI18n, useSession } from '../App.tsx';

export function HomeScreen() {
  const { user } = useSession();
  const { t, lang } = useI18n();
  const locale = lang === 'ru' ? 'ru-RU' : 'en-GB';
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const shortFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const longFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
  const navigate = useNavigate();
  const [attempts, setAttempts] = useState<AttemptSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifyLink, setVerifyLink] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  async function resend() {
    await api.resendVerification().catch(() => null);
    setResent(true);
    const outbox = await api.devOutbox().catch(() => null);
    const mail = outbox ? outbox.mails.find(m => m.to === user?.email) : undefined;
    if (mail && mail.link) setVerifyLink(mail.link);
  }

  useEffect(() => {
    api.attempts().then(r => setAttempts(r.attempts)).catch(() => setError(t('home.loadError')));
  }, []);

  function start() {
    navigate('/start');
  }

  const scored = (attempts ?? []).filter(a => a.overall !== null);
  const best = scored.reduce((acc, a) => Math.max(acc, a.overall ?? 0), 0);
  const latest = scored[0];

  return (
    <main>
      <div className="page-head">
        <div>
          <h1>{t('home.title')}</h1>
          <p className="page-date">{longFmt.format(new Date())}</p>
        </div>
      </div>

      <section className="card">
        <div className="kpi-hero">
          <div className="kpi-main">
            <p className="tiny muted">{t('home.latest')}</p>
            {attempts === null ? (
              <>
                <div className="skeleton" style={{ width: 170, height: 84, marginTop: 12 }} />
                <div className="skeleton" style={{ width: 220, height: 14, marginTop: 18 }} />
              </>
            ) : latest ? (
              <>
                <div className="score-line">
                  <span className="score-number">{latest.overall}</span>
                  <span className="score-unit">{t('result.outOf')}</span>
                </div>
                <div className="row" style={{ marginTop: 14 }}>
                  <span className="pill">{dateFmt.format(new Date(latest.started_at))}</span>
                </div>
                <Link className="text-link" to={'/result/' + latest.id} style={{ marginTop: 4 }}>
                  {t('home.openResult')}
                </Link>
              </>
            ) : (
              <p className="kpi-empty">{t('home.latestEmpty')}</p>
            )}
          </div>

          <div className="kpi-side">
            <dl className="kpi-stats">
              <div><dt>{t('home.best')}</dt><dd>{attempts === null ? '-' : (best || '-')}</dd></div>
              <div><dt>{t('home.statRuns')}</dt><dd>{attempts === null ? '-' : scored.length}</dd></div>
              <div><dt>{t('home.statLast')}</dt><dd>{latest ? shortFmt.format(new Date(latest.started_at)) : '-'}</dd></div>
            </dl>
          </div>

          <div className="kpi-actions">
            <button className="btn" onClick={start}>
              {t('home.start')}
            </button>
            <span className="tiny muted">{t('home.free')}</span>
          </div>
        </div>

        <p className="fineprint">{t('home.fineprint')}</p>

        {user && !user.email_verified_at && (
          <div className="inline-note">
            <span className="small"><strong>{t('home.verifyTitle')}</strong> {t('home.verifyBody')}</span>
            <div className="row">
              <button className="btn secondary" type="button" onClick={resend}>
                {resent ? t('home.verifyAgain') : t('home.verifySend')}
              </button>
            </div>
            {verifyLink && (
              <span className="tiny muted">
                {t('home.verifyNow')} <a href={verifyLink}>{t('home.verifyConfirm')}</a>.
              </span>
            )}
          </div>
        )}
      </section>

      <section className="card">
        <h2 style={{ marginBottom: 4 }}>{t('home.history')}</h2>
        {error && <p className="error" role="alert" style={{ marginTop: 12 }}>{error}</p>}
        {attempts === null && (
          <ul className="list" aria-busy="true" aria-label={t('home.loading')}>
            {[0, 1].map(i => (
              <li key={i}>
                <div className="attempt-row" style={{ minHeight: 66 }}>
                  <div>
                    <div className="skeleton" style={{ width: 150, height: 14 }} />
                    <div className="skeleton" style={{ width: 100, height: 12, marginTop: 8 }} />
                  </div>
                  <div className="skeleton" style={{ width: 64, height: 20 }} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {attempts && attempts.length === 0 && (
          <div className="empty-state">
            <p className="muted">{t('home.empty')}</p>
            <Link className="btn secondary" to="/start">{t('home.start')}</Link>
          </div>
        )}
        <ul className="list">
          {(attempts ?? []).map(a => (
            <li key={a.id}>
              <Link
                to={a.status === 'scored' ? `/result/${a.id}` : `/attempt/${a.id}`}
                className="attempt-row"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{dateFmt.format(new Date(a.started_at))}</div>
                  <div className="tiny muted">
                    {a.status === 'scoring' || a.status === 'submitted'
                      ? t('home.scoring')
                      : a.items_served + ' ' + t('attempt.of') + ' ' + a.item_target + ' ' + t('home.answered')}
                  </div>
                </div>
                <div className="row">
                  <span className="pill">
                    {a.status === 'scored' ? t('home.scored') : a.status === 'in_progress' ? t('home.inProgress') : a.status}
                  </span>
                  <strong style={{ fontSize: 20, fontFamily: 'var(--display)' }}>
                    {a.overall !== null ? a.overall : '-'}
                  </strong>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

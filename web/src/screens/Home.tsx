import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, type AttemptSummary } from '../api.ts';
import { useI18n, useSession } from '../App.tsx';


export function HomeScreen() {
  const { user } = useSession();
  const { t, lang } = useI18n();
  const dateFmt = new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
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

  return (
    <main>
      <section className="card">
        <div className="spread">
          <div>
            <h1>{t('home.hello')}{user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}.</h1>
            <p className="muted small" style={{ marginTop: 8 }}>
              {t('home.sub')}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="tiny muted">{t('home.best')}</div>
            <div style={{ fontSize: 30, fontFamily: 'var(--display)' }}>{best || '-'}</div>
          </div>
        </div>

        {user && !user.email_verified_at && (
          <div className="notice" style={{ marginTop: 20 }}>
            <strong>{t('home.verifyTitle')}</strong> {" "}{t('home.verifyBody')} {" "}
            <button className="btn ghost" type="button" onClick={resend} style={{ padding: 0, minHeight: 0, textDecoration: 'underline' }}>
              {resent ? t('home.verifyAgain') : t('home.verifySend')}
            </button>
            {verifyLink && (
              <div className="tiny" style={{ marginTop: 8 }}>
                {t('home.verifyNow')} <a href={verifyLink}>{t('home.verifyConfirm')}</a>.
              </div>
            )}
          </div>
        )}

        <div className="notice" style={{ marginTop: 20 }}>
          <strong>{t('home.noticeTitle')}</strong> {" "}{t('home.noticeBody')}
        </div>

        <div className="row" style={{ marginTop: 20 }}>
          <button className="btn" onClick={start}>
            {t('home.start')}
          </button>
          <span className="tiny muted">{t('home.free')}</span>
        </div>
        {error && <p className="error" role="alert" style={{ marginTop: 12 }}>{error}</p>}
      </section>

      <section className="card">
        <h2 style={{ marginBottom: 16 }}>{t('home.runs')}</h2>
        {attempts === null && (
          <ul className="list" aria-busy="true" aria-label={t('home.loading')}>
            {[0, 1].map(i => (
              <li key={i} className="attempt-row" style={{ minHeight: 66 }}>
                <div className="skeleton" style={{ width: '58%', height: 14 }} />
                <div className="skeleton" style={{ width: 64, height: 20 }} />
              </li>
            ))}
          </ul>
        )}
        {attempts && attempts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '28px 0' }}>
            <p className="muted">{t('home.empty')}</p>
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
                      ? 'scoring - ready in under a minute'
                      : a.items_served + ' ' + t('attempt.of') + ' ' + a.item_target + ' ' + t('home.answered')}
                  </div>
                </div>
                <div className="row">
                  <span className={`pill ${a.status === 'scored' ? 'live' : ''}`}>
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
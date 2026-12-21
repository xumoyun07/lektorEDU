import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.ts';
import { LanguageButton, useI18n } from '../App.tsx';

export function ForgotScreen() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.forgotPassword(email);
      setSent(true);
      const outbox = await api.devOutbox().catch(() => null);
      const mail = outbox ? outbox.mails.find(m => m.to === email) : undefined;
      if (mail && mail.link) setDevLink(mail.link);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="center">
      <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 8 }}><LanguageButton /></div>
      <div className="card">
        <h1>{t('pw.forgot.title')}</h1>
        {sent ? (
          <>
            <p className="muted small" style={{ marginTop: 10 }}>{t('pw.forgot.sent')}</p>
            {devLink && (
              <p className="notice" style={{ marginTop: 16 }}>
                {t('pw.forgot.devLink')} <a href={devLink}>{t('pw.open')}</a>.
              </p>
            )}
            <p style={{ marginTop: 18 }}><Link to="/login">{t('pw.back')}</Link></p>
          </>
        ) : (
          <form onSubmit={submit} style={{ marginTop: 14 }}>
            <div className="field">
              <label htmlFor="email">{t('pw.email')}</label>
              <input id="email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <button className="btn" type="submit" disabled={busy} style={{ width: '100%' }}>
              {busy ? t('pw.sending') : t('pw.send')}
            </button>
            <p className="tiny muted" style={{ marginTop: 12 }}><Link to="/login">{t('pw.back')}</Link></p>
          </form>
        )}
      </div>
    </main>
  );
}

export function ResetScreen() {
  const [params] = useSearchParams();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.resetPassword(params.get('token') || '', password);
      navigate('/login');
    } catch {
      setError(t('pw.reset.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="center">
      <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 8 }}><LanguageButton /></div>
      <div className="card">
        <h1>{t('pw.reset.title')}</h1>
        <p className="muted small" style={{ marginTop: 8 }}>{t('pw.reset.sub')}</p>
        <form onSubmit={submit} style={{ marginTop: 16 }}>
          <div className="field">
            <label htmlFor="password">{t('pw.reset.new')}</label>
            <input id="password" type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} />
            <span className="tiny muted">{t('pw.reset.hint')}</span>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={busy} style={{ width: '100%' }}>
            {busy ? t('pw.reset.saving') : t('pw.reset.save')}
          </button>
        </form>
      </div>
    </main>
  );
}


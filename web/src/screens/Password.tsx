import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.ts';

export function ForgotScreen() {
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
      <div className="card">
        <h1>Reset your password</h1>
        {sent ? (
          <>
            <p className="muted small" style={{ marginTop: 10 }}>
              If that address has an account, a one-hour link is on its way. It works once.
            </p>
            {devLink && (
              <p className="notice" style={{ marginTop: 16 }}>
                No mail provider on this machine, so here is the link: <a href={devLink}>open it</a>.
              </p>
            )}
            <p style={{ marginTop: 18 }}><Link to="/login">Back to sign in</Link></p>
          </>
        ) : (
          <form onSubmit={submit} style={{ marginTop: 14 }}>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <button className="btn" type="submit" disabled={busy} style={{ width: '100%' }}>
              {busy ? 'Sending...' : 'Send the link'}
            </button>
            <p className="tiny muted" style={{ marginTop: 12 }}><Link to="/login">Back to sign in</Link></p>
          </form>
        )}
      </div>
    </main>
  );
}

export function ResetScreen() {
  const [params] = useSearchParams();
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
      setError('That link is used or expired. Ask for a new one.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="center">
      <div className="card">
        <h1>Choose a new password</h1>
        <p className="muted small" style={{ marginTop: 8 }}>Setting it signs out every other device.</p>
        <form onSubmit={submit} style={{ marginTop: 16 }}>
          <div className="field">
            <label htmlFor="password">New password</label>
            <input id="password" type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} />
            <span className="tiny muted">At least 8 characters.</span>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Saving...' : 'Set the password'}
          </button>
        </form>
      </div>
    </main>
  );
}

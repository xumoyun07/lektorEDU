import { useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.ts';
import { LanguageButton, useI18n, useSession } from '../App.tsx';

export function AuthScreen() {
  const { setUser } = useSession();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'signup' | 'login'>(params.get('mode') === 'login' ? 'login' : 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const buttons = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
    const index = buttons.indexOf(event.currentTarget);
    if (index < 0) return;
    const nextIndex = (index + (event.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length;
    setMode(nextIndex === 0 ? 'signup' : 'login');
    buttons[nextIndex]?.focus();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const out = mode === 'signup'
        ? await api.signup(email, password, name)
        : await api.login(email, password);
      setUser(out.user);
      navigate('/app');
    } catch (err) {
      const code = (err as Error).message;
      setError(
        code === 'email_taken' ? t('auth.emailTaken')
        : code === 'wrong_credentials' ? t('auth.wrong')
        : code === 'slow_down' ? t('auth.slow')
        : t('auth.generic'),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="center">
      <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 8 }}><LanguageButton /></div>
      <div className="card">
        <h1>{t('auth.title')}</h1>
        <p className="muted small" style={{ marginTop: 8, marginBottom: 22 }}>
          {t('auth.sub')}

        </p>

        <div className="tabs" role="tablist" aria-label="Sign up or sign in">
          <button id="auth-tab-signup" type="button" role="tab" aria-selected={mode === 'signup'} aria-controls="auth-panel" tabIndex={mode === 'signup' ? 0 : -1} onKeyDown={onTabKey} onClick={() => setMode('signup')}>{t('auth.signup')}</button>
          <button id="auth-tab-login" type="button" role="tab" aria-selected={mode === 'login'} aria-controls="auth-panel" tabIndex={mode === 'login' ? 0 : -1} onKeyDown={onTabKey} onClick={() => setMode('login')}>{t('auth.login')}</button>
        </div>

        <div id="auth-panel" role="tabpanel" aria-labelledby={mode === 'signup' ? 'auth-tab-signup' : 'auth-tab-login'}>
        <form onSubmit={submit}>
          {mode === 'signup' && (
            <div className="field">
              <label htmlFor="name">{t('auth.name')}</label>
              <input id="name" type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">{t('auth.email')}</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">{t('auth.password')}</label>
            <input id="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} />
            <span className="tiny muted">{t('auth.hint')}</span>
          </div>
          <p className="error" role="alert" style={{ minHeight: 21 }}>{error ?? ''}</p>
          {mode === 'login' && (
            <p className="tiny muted" style={{ marginTop: 4 }}>
              <Link to="/forgot">{t('auth.forgot')}</Link>
            </p>
          )}
          <button className="btn" type="submit" disabled={busy} style={{ width: '100%', marginTop: 8 }}>
            {busy ? t('auth.working') : mode === 'signup' ? t('auth.submitSignup') : t('auth.submitLogin')}
          </button>
        </form>
        </div>
      </div>
      <p className="tiny muted" style={{ marginTop: 16, textAlign: 'center' }}>
        {t('auth.disclaimer')}
      </p>
    </main>
  );
}
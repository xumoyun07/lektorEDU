import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.ts';
import { Brand, LanguageButton, useI18n, useSession } from '../App.tsx';
import { landingCopy } from '../landing-copy.ts';
import { IconCheck } from '../icons.tsx';
import { PasswordRules } from '../components/PasswordRules.tsx';

export function AuthScreen() {
  const { setUser } = useSession();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'signup' | 'login'>(params.get('mode') === 'login' ? 'login' : 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);
  const story = landingCopy(lang);

  function validateEmail(value: string): string | undefined {
    if (!value.trim()) return t('auth.emailRequired');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return t('auth.emailInvalid');
    return undefined;
  }

  function validatePassword(value: string): string | undefined {
    if (!value) return t('auth.passwordRequired');
    if (value.length < 8) return t('auth.passwordShort');
    return undefined;
  }

  function onEmailChange(value: string) {
    setEmail(value);
    if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: validateEmail(value) }));
  }

  function onPasswordChange(value: string) {
    setPassword(value);
    if (fieldErrors.password) setFieldErrors(prev => ({ ...prev, password: validatePassword(value) }));
  }

  function switchMode(next: 'signup' | 'login') {
    setMode(next);
    setError(null);
    setFieldErrors({});
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors = { email: validateEmail(email), password: validatePassword(password) };
    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;
    setBusy(true);
    setError(null);
    try {
      const out = mode === 'signup'
        ? await api.signup(email.trim(), password, name)
        : await api.login(email.trim(), password);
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
    <main className="auth-page">
      <header className="auth-topbar">
        <Brand />
        <LanguageButton />
      </header>

      <div className="auth-layout">
        <section className="auth-story">
          <p className="kicker">{story.heroKicker}</p>
          <h1>{story.heroTitle}</h1>
          <p className="sub">{story.heroSub}</p>
          <ul className="auth-points">
            {story.stats.map(fact => (
              <li key={fact.label}>
                <IconCheck />
                <span><strong>{fact.value}</strong> {fact.label}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="auth-form-card" aria-labelledby="auth-heading">
          <h2 id="auth-heading">{mode === 'signup' ? t('auth.signup') : t('auth.login')}</h2>
          <p className="auth-form-lead">
            {mode === 'signup' ? t('auth.signupLead') : t('auth.loginLead')}
          </p>

          <form onSubmit={submit} noValidate style={{ marginTop: 20 }}>
            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="name">{t('auth.name')}</label>
                <input id="name" type="text" autoComplete="name" value={name} onChange={event => setName(event.target.value)} />
              </div>
            )}
            <div className="field">
              <label htmlFor="email">{t('auth.email')}</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={event => onEmailChange(event.target.value)}
                onBlur={() => setFieldErrors(prev => ({ ...prev, email: validateEmail(email) }))}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
              />
              {fieldErrors.email && <span className="field-error" id="email-error">{fieldErrors.email}</span>}
            </div>
            <div className="field">
              <label htmlFor="password">{t('auth.password')}</label>
              <input
                id="password"
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={event => onPasswordChange(event.target.value)}
                onBlur={() => setFieldErrors(prev => ({ ...prev, password: validatePassword(password) }))}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={mode === 'signup' ? 'password-rules' : fieldErrors.password ? 'password-error' : undefined}
              />
              {fieldErrors.password && <span className="field-error" id="password-error">{fieldErrors.password}</span>}
              {mode === 'signup' && (
                <div id="password-rules">
                  <PasswordRules value={password} minLength={8} label={t('auth.hint')} />
                </div>
              )}
            </div>

            <p className="error" role="alert" style={{ minHeight: 21 }}>{error ?? ''}</p>
            {mode === 'login' && (
              <p className="tiny muted" style={{ marginBottom: 10 }}>
                <Link to="/forgot">{t('auth.forgot')}</Link>
              </p>
            )}
            <button className="btn" type="submit" disabled={busy} aria-busy={busy} style={{ width: '100%' }}>
              {busy && <span className="spinner" aria-hidden="true" />}
              {busy ? t('auth.working') : mode === 'signup' ? t('auth.submitSignup') : t('auth.submitLogin')}
            </button>
          </form>

          <p className="auth-switch">
            {mode === 'signup' ? t('auth.switchToLogin') : t('auth.switchToSignup')} {' '}
            <button type="button" className="link-button" onClick={() => switchMode(mode === 'signup' ? 'login' : 'signup')}>
              {mode === 'signup' ? t('auth.login') : t('auth.signup')}
            </button>
          </p>
        </section>
      </div>

      <p className="tiny muted" style={{ marginTop: 24, maxWidth: 720 }}>
        {t('auth.disclaimer')} {' '}
        <Link to="/legal/terms">{story.legalTerms}</Link> · <Link to="/legal/privacy">{story.legalPrivacy}</Link>
      </p>
    </main>
  );
}

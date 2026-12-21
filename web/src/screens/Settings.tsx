import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.ts';
import { useI18n, useSession } from '../App.tsx';
import { IconDownload, IconTrash, IconX } from '../icons.tsx';
import { PasswordRules } from '../components/PasswordRules.tsx';

export function SettingsScreen() {
  const { user, setUser } = useSession();
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.full_name ?? '');
  const [country, setCountry] = useState((user as unknown as { country?: string | null })?.country ?? '');
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [password, setPassword] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const savedTimer = useRef<number | null>(null);
  const deleteOpenerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => () => {
    if (savedTimer.current) window.clearTimeout(savedTimer.current);
  }, []);

  useEffect(() => {
    if (!confirming) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeConfirm();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirming]);

  function closeConfirm() {
    setConfirming(false);
    setPassword('');
    setDeleteError(null);
    // put the keyboard user back on the button that opened the dialog
    window.requestAnimationFrame(() => deleteOpenerRef.current?.focus());
  }

  function onLocaleKey(event: ReactKeyboardEvent<HTMLButtonElement>, code: 'en' | 'ru') {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'en' : event.key === 'End' ? 'ru' : code === 'en' ? 'ru' : 'en';
    setLang(next);
    const target = event.currentTarget.parentElement?.querySelector<HTMLButtonElement>('[data-locale="' + next + '"]');
    target?.focus();
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const out = await api.updateMe({ full_name: name, country: country ? country.toUpperCase() : null, locale: lang });
      setUser({ ...user!, ...out.user });
      setSaved(t('settings.saved'));
      if (savedTimer.current) window.clearTimeout(savedTimer.current);
      savedTimer.current = window.setTimeout(() => setSaved(null), 4000);
    } catch {
      setError(t('settings.saveError'));
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await api.changePassword(current, next);
      setUser(null);
      navigate('/login');
    } catch {
      setError(t('settings.wrongCurrent'));
    }
  }

  async function exportData() {
    const res = await fetch('/api/me/export', { credentials: 'include' });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lektor-export.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function deleteAccount(event: React.FormEvent) {
    event.preventDefault();
    setDeleteError(null);
    try {
      await api.deleteMe(password);
      setUser(null);
      navigate('/login');
    } catch {
      setDeleteError(t('settings.deleteWrong'));
    }
  }

  if (!user) return null;

  return (
    <main>
      <section className="card">
        <h1>{t('settings.title')}</h1>
        <p className="muted small" style={{ marginTop: 6 }}>
          {user.email} - {user.email_verified_at ? t('settings.verified') : t('settings.unverified')}
        </p>
        {error && <p className="error" role="alert" style={{ marginTop: 12 }}>{error}</p>}
        <p className="tiny" style={{ color: 'var(--success)', marginTop: 12, minHeight: 19 }}>{saved ?? ''}</p>

        <form onSubmit={saveProfile} style={{ marginTop: 20 }}>
          <div className="field">
            <label htmlFor="name">{t('settings.name')}</label>
            <input id="name" type="text" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="row" style={{ gap: 16, alignItems: 'flex-end' }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="country">{t('settings.country')}</label>
              <input id="country" type="text" maxLength={2} placeholder="UZ" value={country} onChange={e => setCountry(e.target.value)} />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <span id="locale-label" style={{ fontSize: 14, fontWeight: 600 }}>{t('settings.language')}</span>
              <div className="options" role="radiogroup" aria-labelledby="locale-label" style={{ gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 0 }}>
                {(['en', 'ru'] as const).map(code => (
                  <button
                    key={code}
                    type="button"
                    role="radio"
                    aria-checked={lang === code}
                    tabIndex={lang === code ? 0 : -1}
                    className="option"
                    data-locale={code}
                    style={{ minHeight: 44, padding: '10px 14px' }}
                    onClick={() => setLang(code)}
                    onKeyDown={event => onLocaleKey(event, code)}
                  >
                    {code === 'en' ? 'English' : 'Русский'}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button className="btn" type="submit">{t('settings.save')}</button>
        </form>
      </section>

      <section className="card">
        <h2>{t('settings.password')}</h2>
        <form onSubmit={changePassword} style={{ marginTop: 14 }}>
          <div className="field">
            <label htmlFor="current">{t('settings.current')}</label>
            <input id="current" type="password" autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="next">{t('settings.new')}</label>
            <input id="next" type="password" autoComplete="new-password" required minLength={8} value={next} onChange={e => setNext(e.target.value)} />
            <PasswordRules value={next} minLength={8} label={t('auth.hint')} />
          </div>
          <button className="btn secondary" type="submit">{t('settings.change')}</button>
          <span className="tiny muted" style={{ marginLeft: 12 }}>{t('settings.changeNote')}</span>
        </form>
      </section>

      <section className="card">
        <h2>{t('settings.data')}</h2>
        <p className="muted small" style={{ marginTop: 8 }}>{t('settings.dataBody')}</p>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn secondary" type="button" onClick={exportData}><IconDownload /> {t('settings.download')}</button>
        </div>
      </section>

      <section className="card danger-zone">
        <h2>{t('settings.deleteTitle')}</h2>
        <p className="muted small" style={{ marginTop: 8 }}>{t('settings.deleteBody')}</p>
        <button className="btn secondary danger-text" type="button" style={{ marginTop: 14 }} onClick={() => setConfirming(true)} ref={deleteOpenerRef}>
          <IconTrash /> {t('settings.delete')}
        </button>
      </section>

      {confirming && (
        <div
          className="dialog-backdrop"
          onMouseDown={event => { if (event.target === event.currentTarget) closeConfirm(); }}
        >
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-desc">
            <button className="icon-btn dialog-close" type="button" aria-label={t('settings.cancel')} onClick={closeConfirm}>
              <IconX />
            </button>
            <h2 id="delete-title">{t('settings.deleteDialogTitle')}</h2>
            <p className="muted small" id="delete-desc" style={{ marginTop: 10 }}>
              {t('settings.deleteDialogBody').replace('{email}', user.email)}
            </p>
            <form onSubmit={deleteAccount} style={{ marginTop: 18 }}>
              <div className="field">
                <label htmlFor="confirm-password">{t('settings.password')}</label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  autoFocus
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>
              {deleteError && <p className="error" role="alert">{deleteError}</p>}
              <div className="dialog-actions">
                <button className="btn secondary" type="button" onClick={closeConfirm}>{t('settings.cancel')}</button>
                <button className="btn danger" type="submit">{t('settings.forever')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
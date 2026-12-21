import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.ts';
import { useI18n, useSession } from '../App.tsx';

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
  const savedTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (savedTimer.current) window.clearTimeout(savedTimer.current);
  }, []);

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
    setError(null);
    try {
      await api.deleteMe(password);
      setUser(null);
      navigate('/login');
    } catch {
      setError(t('settings.deleteWrong'));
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
              <label htmlFor="locale">{t('settings.language')}</label>
              <select id="locale" className="option" value={lang} onChange={e => setLang(e.target.value === 'ru' ? 'ru' : 'en')}>
                <option value="en">English</option>
                <option value="ru">Русский</option>
              </select>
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
            <input id="current" type="password" required value={current} onChange={e => setCurrent(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="next">{t('settings.new')}</label>
            <input id="next" type="password" required minLength={8} value={next} onChange={e => setNext(e.target.value)} />
          </div>
          <button className="btn" type="submit">{t('settings.change')}</button>
          <span className="tiny muted" style={{ marginLeft: 12 }}>{t('settings.changeNote')}</span>
        </form>
      </section>

      <section className="card">
        <h2>{t('settings.data')}</h2>
        <p className="muted small" style={{ marginTop: 8 }}>{t('settings.dataBody')}</p>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn secondary" type="button" onClick={exportData}>{t('settings.download')}</button>
        </div>
      </section>

      <section className="card" style={{ borderColor: '#f2c3bd' }}>
        <h2>{t('settings.deleteTitle')}</h2>
        <p className="muted small" style={{ marginTop: 8 }}>{t('settings.deleteBody')}</p>
        {confirming ? (
          <form onSubmit={deleteAccount} style={{ marginTop: 14 }}>
            <div className="field">
              <label htmlFor="confirm-password">{t('settings.password')}</label>
              <input id="confirm-password" type="password" required value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <div className="row">
              <button className="btn" type="submit" style={{ background: 'var(--danger)' }}>{t('settings.forever')}</button>
              <button className="btn secondary" type="button" onClick={() => setConfirming(false)}>{t('settings.keep')}</button>
            </div>
          </form>
        ) : (
          <button className="btn secondary" type="button" style={{ marginTop: 14, color: 'var(--danger)' }} onClick={() => setConfirming(true)}>
            {t('settings.delete')}
          </button>
        )}
      </section>
    </main>
  );
}
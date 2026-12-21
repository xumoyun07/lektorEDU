import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { api, type User } from './api.ts';
import { translate, type Lang } from './i18n.ts';
import { AuthScreen } from './screens/Auth.tsx';
import { HomeScreen } from './screens/Home.tsx';
import { AttemptScreen } from './screens/Attempt.tsx';
import { ResultScreen } from './screens/Result.tsx';
import { ShareScreen } from './screens/Share.tsx';
import { AdminScreen } from './screens/Admin.tsx';
import { SettingsScreen } from './screens/Settings.tsx';
import { SetupScreen } from './screens/Setup.tsx';
import { CertificateScreen, PublicCertificateScreen } from './screens/Certificate.tsx';
import { VerifyScreen } from './screens/Verify.tsx';
import { ForgotScreen, ResetScreen } from './screens/Password.tsx';
import { LandingScreen } from './screens/Landing.tsx';
import { HelpScreen } from './screens/Help.tsx';
import { LegalScreen } from './screens/Legal.tsx';
import { IconHelp, IconList, IconPlus, IconSettings, IconShield } from './icons.tsx';

type Session = {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
};

const SessionContext = createContext<Session>({ user: null, loading: true, setUser: () => {} });
export const useSession = () => useContext(SessionContext);

type I18n = { lang: Lang; setLang: (lang: Lang) => void; t: (key: string) => string };
const LangContext = createContext<I18n>({ lang: 'en', setLang: () => {}, t: key => key });
export const useI18n = () => useContext(LangContext);

export function BrandMark() {
  return (
    <svg className="brand-mark" width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <rect x="10" y="8" width="4" height="16" rx="2" fill="#fff" />
      <circle cx="21" cy="10" r="3" fill="var(--warm)" />
    </svg>
  );
}

export function Brand() {
  return (
    <Link to="/" className="brand">
      <BrandMark />
      lektor <span className="tag">EDU</span>
    </Link>
  );
}

export function LanguageButton() {
  const { lang, setLang } = useI18n();
  return (
    <button
      className="btn ghost"
      type="button"
      aria-label="Interface language"
      onClick={() => setLang(lang === 'en' ? 'ru' : 'en')}
    >
      {lang === 'en' ? 'Русский' : 'English'}
    </button>
  );
}

function AccountBar() {
  const { user, setUser } = useSession();
  const { t } = useI18n();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <div className="account-bar">
      <LanguageButton />
      <button
        className="btn ghost"
        onClick={async () => {
          await api.logout();
          setUser(null);
          navigate('/');
        }}
      >
        {t('nav.signOut')}
      </button>
    </div>
  );
}

function Guard({ children }: { children: ReactNode }) {
  const { user, loading } = useSession();
  if (loading) {
    return (
      <main aria-busy="true">
        <div className="card">
          <div className="skeleton" style={{ width: 180, height: 30 }} />
          <div className="skeleton" style={{ width: '70%', height: 14, marginTop: 18 }} />
          <div className="skeleton" style={{ width: '45%', height: 14, marginTop: 8 }} />
        </div>
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function navItems(t: (key: string) => string, isAdmin: boolean) {
  return [
    { to: '/app', label: t('nav.runs'), icon: IconList },
    { to: '/start', label: t('nav.newRun'), icon: IconPlus },
    { to: '/help', label: t('nav.help'), icon: IconHelp },
    { to: '/settings', label: t('nav.settings'), icon: IconSettings },
    ...(isAdmin ? [{ to: '/admin', label: t('nav.admin'), icon: IconShield }] : []),
  ];
}

function Sidebar() {
  const { user } = useSession();
  const { t } = useI18n();
  return (
    <aside className="sidebar" aria-label="Main">
      {navItems(t, user?.role === 'admin').map(item => (
        <NavLink key={item.to} to={item.to} end={item.to === '/app'} className={({ isActive }) => (isActive ? 'active' : '')}>
          <item.icon />
          {item.label}
        </NavLink>
      ))}
      <div className="sidebar-foot">
        lektor EDU
        <br />
        {t('nav.footer')}
      </div>
    </aside>
  );
}

function BottomNav() {
  const { user } = useSession();
  const { t } = useI18n();
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {navItems(t, user?.role === 'admin').map(item => (
        <NavLink key={item.to} to={item.to} end={item.to === '/app'} className={({ isActive }) => (isActive ? 'active' : '')}>
          <item.icon />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function AppShell() {
  return (
    <div>
      <div className="shell" style={{ paddingBottom: 0 }}>
        <header className="topbar">
          <Brand />
          <AccountBar />
        </header>
      </div>
      <div className="app-layout">
        <Sidebar />
        <div className="app-main">
          <Outlet />
        </div>
      </div>
      <BottomNav />
    </div>
  );
}

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLangState] = useState<Lang>(() => {
    const query = new URLSearchParams(window.location.search).get('lang');
    if (query === 'en' || query === 'ru') {
      window.localStorage.setItem('lektor_lang', query);
      return query;
    }
    const stored = window.localStorage.getItem('lektor_lang');
    if (stored === 'en' || stored === 'ru') return stored;
    return navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en';
  });

  const setLang = (next: Lang) => {
    setLangState(next);
    window.localStorage.setItem('lektor_lang', next);
    if (user) api.updateMe({ locale: next }).catch(() => {});
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    api.me()
      .then(r => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <LangContext.Provider value={{ lang, setLang, t: (key: string) => translate(key, lang) }}>
      <SessionContext.Provider value={{ user, loading, setUser }}>
        <Routes>
          <Route path="/" element={<LandingScreen />} />
          <Route path="/help" element={<HelpScreen />} />
          <Route path="/legal/:page" element={<LegalScreen />} />
          <Route path="/login" element={user ? <Navigate to="/app" replace /> : <AuthScreen />} />
          <Route path="/verify" element={<VerifyScreen />} />
          <Route path="/forgot" element={<ForgotScreen />} />
          <Route path="/reset" element={<ResetScreen />} />
          <Route path="/s/:slug" element={<ShareScreen />} />
          <Route path="/s/:slug/certificate" element={<PublicCertificateScreen />} />
          <Route element={<Guard><AppShell /></Guard>}>
            <Route path="/app" element={<HomeScreen />} />
            <Route path="/start" element={<SetupScreen />} />
            <Route path="/attempt/:id" element={<AttemptScreen />} />
            <Route path="/result/:id" element={<ResultScreen />} />
            <Route path="/certificate/:id" element={<CertificateScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="/admin" element={<AdminScreen />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionContext.Provider>
    </LangContext.Provider>
  );
}
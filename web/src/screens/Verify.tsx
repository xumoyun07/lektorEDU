import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.ts';
import { Brand, LanguageButton, useI18n, useSession } from '../App.tsx';

export function VerifyScreen() {
  const [params] = useSearchParams();
  const { setUser } = useSession();
  const { t } = useI18n();
  const [state, setState] = useState<'working' | 'done' | 'failed'>('working');

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setState('failed');
      return;
    }
    api.verifyEmail(token)
      .then(async () => {
        setState('done');
        const me = await api.me().catch(() => null);
        if (me) setUser(me.user);
      })
      .catch(() => setState('failed'));
  }, [params, setUser]);

  const key = state === 'done' ? 'done' : state === 'failed' ? 'fail' : 'working';

  return (
    <main className="center">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}><Brand /><LanguageButton /></div>
      <div className="card">
        <h1>{t(`verify.${key}.title`)}</h1>
        <p className="muted small" style={{ marginTop: 10 }}>{t(`verify.${key}.body`)}</p>
        <p style={{ marginTop: 20 }}><Link className="btn" to="/app">{t('verify.go')}</Link></p>
      </div>
    </main>
  );
}
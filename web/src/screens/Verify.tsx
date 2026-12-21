import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.ts';
import { useSession } from '../App.tsx';

export function VerifyScreen() {
  const [params] = useSearchParams();
  const { setUser } = useSession();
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

  const title = state === 'done' ? 'Email confirmed' : state === 'failed' ? 'That link did not work' : 'Confirming...';
  const body = state === 'done'
    ? 'Your address is verified. Nothing changes in the test itself, this is just proof the address is yours.'
    : state === 'failed'
      ? 'The link is used or expired. Sign in and ask for a new one from your settings.'
      : 'One moment.';

  return (
    <main className="center">
      <div className="card" style={{ textAlign: 'center' }}>
        <h1>{title}</h1>
        <p className="muted small" style={{ marginTop: 10 }}>{body}</p>
        <p style={{ marginTop: 20 }}><Link className="btn" to="/app">Go to your runs</Link></p>
      </div>
    </main>
  );
}
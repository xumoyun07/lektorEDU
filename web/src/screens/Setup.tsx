import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.ts';
import { useI18n } from '../App.tsx';

const RULES = ['setup.r1', 'setup.r2', 'setup.r3', 'setup.r4'];

export function SetupScreen() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [devices, setDevices] = useState<'idle' | 'checking' | 'ok' | 'failed'>('idle');
  const [detail, setDetail] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  async function checkDevices() {
    setDevices('checking');
    setDetail(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      const audio = stream.getAudioTracks()[0];
      const video = stream.getVideoTracks()[0];
      setDevices('ok');
      setDetail([audio ? 'microphone ok' : 'no microphone', video ? 'camera ok' : 'no camera'].join(' - '));
    } catch {
      setDevices('failed');
      setDetail(t('setup.denied'));
    }
  }

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const out = await api.startAttempt();
      streamRef.current?.getTracks().forEach(track => track.stop());
      navigate('/attempt/' + out.attempt.id);
    } catch (err) {
      const e = err as Error & { body?: { attemptId?: string } };
      if (e.message === 'attempt_in_progress' && e.body?.attemptId) {
        navigate('/attempt/' + e.body.attemptId);
        return;
      }
      setError(t('setup.error'));
      setBusy(false);
    }
  }

  return (
    <main>
      <section className="card">
        <h1>{t('setup.title')}</h1>
        <p className="muted small" style={{ marginTop: 8 }}>
          {t('setup.sub')}
        </p>

        <h2 style={{ marginTop: 24, marginBottom: 10 }}>{t('setup.rules')}</h2>
        <ul className="list">
          {RULES.map(rule => (
            <li key={rule} className="small" style={{ display: 'flex', gap: 10 }}>
              <span aria-hidden="true" style={{ color: 'var(--accent)' }}>-</span>
              <span>{t(rule)}</span>
            </li>
          ))}
        </ul>

        <h2 style={{ marginTop: 24, marginBottom: 10 }}>{t('setup.gear')}</h2>
        <div className="row" style={{ alignItems: 'flex-start', gap: 16 }}>
          <video ref={videoRef} className="cam" muted playsInline aria-label="Camera preview" style={{ width: 180, height: 120 }} />
          <div style={{ flex: 1 }}>
            <button className="btn secondary" type="button" onClick={checkDevices} disabled={devices === 'checking'}>
              {devices === 'checking' ? t('setup.checking') : devices === 'ok' ? t('setup.again') : t('setup.check')}
            </button>
            {devices === 'ok' && <p className="tiny" style={{ color: 'var(--success)', marginTop: 8 }}>{detail}</p>}
            {devices === 'failed' && <p className="error" style={{ marginTop: 8 }}>{detail}</p>}
            {devices === 'idle' && (
              <p className="tiny muted" style={{ marginTop: 8 }}>
                {t('setup.hint')}
              </p>
            )}
          </div>
        </div>

        <label className="row" style={{ gap: 10, marginTop: 24, alignItems: 'flex-start' }}>
          <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} style={{ marginTop: 3 }} />
          <span className="small">
            {t('setup.agree')}
          </span>
        </label>

        {error && <p className="error" role="alert" style={{ marginTop: 12 }}>{error}</p>}

        <div className="row" style={{ marginTop: 20 }}>
          <button className="btn" type="button" onClick={start} disabled={!agreed || busy}>
            {busy ? t('setup.starting') : t('setup.start')}
          </button>
          <span className="tiny muted">{t('setup.note')}</span>
        </div>
      </section>
    </main>
  );
}
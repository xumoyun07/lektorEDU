import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type AttemptSummary, type Item } from '../api.ts';
import { useI18n } from '../App.tsx';
import { ItemView } from './Item.tsx';

export function AttemptScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [attempt, setAttempt] = useState<AttemptSummary | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const itemStart = useRef(Date.now());

  useEffect(() => {
    if (!id) return;
    api.attempt(id)
      .then(r => {
        setAttempt(r.attempt);
        setItem(r.item);
        itemStart.current = Date.now();
        if (!r.item && r.attempt.status === 'in_progress') {
          return api.submit(id).then(() => navigate(`/result/${id}`, { replace: true }));
        }
        return undefined;
      })
      .catch(() => setError('Could not open this run.'));
  }, [id, navigate]);

  async function handleAnswer(answer: { response: unknown; mediaKey?: string }) {
    if (!id || !item) return;
    setBusy(true);
    setError(null);
    try {
      const out = await api.answer(id, {
        position: item.position,
        response: answer.response,
        timeMs: Date.now() - itemStart.current,
        mediaKey: answer.mediaKey,
      });
      itemStart.current = Date.now();
      if (out.done || !out.item) {
        await api.submit(id);
        navigate(`/result/${id}`, { replace: true });
        return;
      }
      setItem(out.item);
      setAttempt(prev => prev ? { ...prev, items_served: out.item!.position } : prev);
    } catch {
      setError('The answer did not save. Check your connection and press Next again.');
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!attempt || !item) return <p className="muted">{t('attempt.loading')}</p>;

  const progress = Math.round(((item.position - 1) / attempt.item_target) * 100);

  return (
    <main>
      <div className="spread" style={{ marginBottom: 10 }}>
        <span className="small muted">{t('attempt.question')} {item.position} {t('attempt.of')} {attempt.item_target}</span>
        <span className="pill">~{Math.max(1, Math.round((attempt.item_target - item.position + 1) * 0.7))} {t('attempt.left')}</span>
      </div>
      <div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Test progress">
        <span style={{ transform: `scaleX(${progress / 100})` }} />
      </div>
      <section className="card question-card" key={item.id} style={{ marginTop: 18 }}>
        <ItemView key={item.id} item={item} onSubmit={handleAnswer} busy={busy} isLast={item.position >= attempt.item_target} />
      </section>
      <p className="tiny muted" style={{ marginTop: 14 }}>
        {t('attempt.note')}
      </p>
    </main>
  );
}
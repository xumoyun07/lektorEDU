import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { api, type AdminAttempt, type AdminItem, type Health, type SupportTicket } from '../api.ts';

const dateFmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'short', timeStyle: 'short' });

const TYPES = [
  'read_and_select', 'fill_in_the_blanks', 'read_and_complete', 'listen_and_type',
  'ir_complete_sentences', 'ir_complete_passage', 'ir_highlight_answer', 'ir_identify_idea',
  'ir_title_passage', 'il_listen_complete', 'il_listen_respond', 'il_summarize',
  'write_about_photo', 'interactive_writing', 'writing_sample', 'speak_about_photo',
  'read_then_speak', 'interactive_speaking', 'speaking_sample',
];

const KIND: Record<string, string> = {
  read_and_select: 'single_choice', ir_highlight_answer: 'single_choice', ir_title_passage: 'single_choice',
  il_listen_respond: 'single_choice', il_listen_complete: 'single_choice', ir_identify_idea: 'single_choice',
  ir_complete_sentences: 'single_choice', fill_in_the_blanks: 'gap_choice',
  read_and_complete: 'multi_gap', ir_complete_passage: 'multi_gap', listen_and_type: 'listen_type',
  write_about_photo: 'write_photo', interactive_writing: 'write_prompt', writing_sample: 'write_prompt',
  il_summarize: 'write_prompt', speak_about_photo: 'speak_photo', read_then_speak: 'speak_prompt',
  interactive_speaking: 'speak_prompt', speaking_sample: 'speak_prompt',
};

function template(type: string): { payload: string; answer: string } {
  const kind = KIND[type] ?? 'single_choice';
  if (kind === 'single_choice') {
    return {
      payload: JSON.stringify({ kind, prompt: 'Your question here', options: ['a', 'b', 'c', 'd'] }, null, 2),
      answer: JSON.stringify({ choice: 0 }, null, 2),
    };
  }
  if (kind === 'gap_choice') {
    return {
      payload: JSON.stringify({ kind, prompt: 'Choose the word that fits.', before: 'She has been here', after: '2019.', options: ['since', 'for', 'from', 'during'] }, null, 2),
      answer: JSON.stringify({ choice: 0 }, null, 2),
    };
  }
  if (kind === 'multi_gap') {
    return {
      payload: JSON.stringify({ kind, prompt: 'Complete the passage.', passage: 'We [1] there and [2] late.', gaps: [{ options: ['went', 'go'] }, { options: ['left', 'leave'] }] }, null, 2),
      answer: JSON.stringify({ choices: [0, 0] }, null, 2),
    };
  }
  if (kind === 'listen_type') {
    return {
      payload: JSON.stringify({ kind, prompt: 'Type what you hear.', audioText: 'The train leaves at six.' }, null, 2),
      answer: JSON.stringify({ text: 'The train leaves at six.' }, null, 2),
    };
  }
  if (kind === 'write_photo') {
    return {
      payload: JSON.stringify({ kind, prompt: 'Describe the photo.', imageUrl: '/img/scene-2.svg', minWords: 40 }, null, 2),
      answer: JSON.stringify({}, null, 2),
    };
  }
  if (kind === 'speak_photo') {
    return {
      payload: JSON.stringify({ kind, prompt: 'Describe the photo.', imageUrl: '/img/scene-2.svg', seconds: 30 }, null, 2),
      answer: JSON.stringify({}, null, 2),
    };
  }
  return {
    payload: JSON.stringify({ kind: 'write_prompt', prompt: 'Your question here', minWords: 100 }, null, 2),
    answer: JSON.stringify({}, null, 2),
  };
}

export function AdminScreen() {
  const [tab, setTab] = useState<'items' | 'attempts' | 'support'>('items');
  const [items, setItems] = useState<AdminItem[]>([]);
  const [counts, setCounts] = useState<Array<{ status: string; n: number }>>([]);
  const [attempts, setAttempts] = useState<AdminAttempt[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [creating, setCreating] = useState(false);
  const [type, setType] = useState('read_and_select');
  const [cefr, setCefr] = useState('B1');
  const [difficulty, setDifficulty] = useState(3);
  const [payload, setPayload] = useState(template('read_and_select').payload);
  const [answer, setAnswer] = useState(template('read_and_select').answer);

  function load() {
    api.adminItems().then(r => { setItems(r.items); setCounts(r.counts); }).catch(() => setError('Admin only.'));
    api.adminAttempts().then(r => setAttempts(r.attempts)).catch(() => {});
    api.adminSupport().then(r => setTickets(r.tickets)).catch(() => {});
    api.health().then(setHealth).catch(() => {});
  }

  useEffect(load, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(id);
  }, [notice]);

  const visibleItems = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter(item => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!needle) return true;
      return (item.prompt + ' ' + item.type + ' ' + item.cefr).toLowerCase().includes(needle);
    });
  }, [items, query, statusFilter]);

  const tabs: Array<{ id: 'items' | 'attempts' | 'support'; label: string }> = [
    { id: 'items', label: 'Item bank' },
    { id: 'attempts', label: 'Attempts' },
    { id: 'support', label: 'Support (' + tickets.length + ')' },
  ];

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const buttons = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
    const index = buttons.indexOf(event.currentTarget);
    if (index < 0) return;
    const nextIndex = (index + (event.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length;
    setTab(tabs[nextIndex].id);
    buttons[nextIndex]?.focus();
  }

  function pickType(next: string) {
    setType(next);
    const t = template(next);
    setPayload(t.payload);
    setAnswer(t.answer);
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await api.adminCreateItem({
        type, cefr, difficulty,
        payload: JSON.parse(payload),
        answer_key: JSON.parse(answer),
      });
      setCreating(false);
      setNotice('Draft created. Publish it when you are happy with it.');
      load();
    } catch {
      setError('Could not create the item. The payload must be valid JSON for the type.');
    }
  }

  async function setStatus(item: AdminItem, status: string) {
    const previous = item.status;
    setBusyId(item.id);
    setError(null);
    // optimistic: publishing or retiring should feel immediate; revert if the request fails
    setItems(prev => prev.map(row => row.id === item.id ? { ...row, status: status as AdminItem['status'] } : row));
    try {
      await api.adminSetItemStatus(item.id, status);
    } catch {
      setItems(prev => prev.map(row => row.id === item.id ? { ...row, status: previous } : row));
      setError('Could not update that item.');
    } finally {
      setBusyId(null);
    }
  }

  async function rescore(attempt: AdminAttempt) {
    setBusyId(attempt.id);
    setError(null);
    try {
      const out = await api.adminRescore(attempt.id);
      setNotice('Regraded ' + out.regraded + ' answers, overall is now ' + out.scores.overall + '.');
      load();
    } catch {
      setError('Rescore failed.');
    } finally {
      setBusyId(null);
    }
  }

  const published = counts.find(c => c.status === 'published')?.n ?? 0;
  const total = counts.reduce((sum, row) => sum + row.n, 0);

  return (
    <main>
      <section className="card">
        <h1>Admin</h1>
        <p className="muted small" style={{ marginTop: 6 }}>
          {total} items in the bank, {published} published. Retire an item and it leaves the rotation without
          breaking the runs already using it.
        </p>
        {health && (
          <p className="small" style={{ marginTop: 10 }}>
            <span className={'pill ' + (health.scoring.engine === 'model' ? 'live' : '')}>
              grading: {health.scoring.engine}
            </span>{' '}
            <span className="tiny muted">
              mode {health.scoring.mode}
              {health.scoring.providers.length > 0 ? ' - ' + health.scoring.providers.join(', ') : ' - no provider key'}
              {' - fallback ' + health.scoring.fallback}
            </span>
          </p>
        )}
        {error && <p className="error" role="alert" style={{ marginTop: 12 }}>{error}</p>}
        <div className="tabs" role="tablist" style={{ marginTop: 20, marginBottom: 0 }}>
          {tabs.map(item => (
            <button
              key={item.id}
              id={'admin-tab-' + item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              aria-controls={'admin-panel-' + item.id}
              tabIndex={tab === item.id ? 0 : -1}
              onKeyDown={onTabKey}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {tab === 'items' && (
        <div role="tabpanel" id="admin-panel-items" aria-labelledby="admin-tab-items">
          <section className="card">
            <div className="row" style={{ gap: 12 }}>
              <div className="field" style={{ flex: 2, minWidth: 200, marginBottom: 0 }}>
                <label htmlFor="admin-filter">Filter items</label>
                <input id="admin-filter" type="search" placeholder="Prompt, type or CEFR..." value={query} onChange={e => setQuery(e.target.value)} />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="admin-status">Status</label>
                <select id="admin-status" className="option" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="all">All</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
              <span className="tiny muted" style={{ alignSelf: 'flex-end', paddingBottom: 12 }}>{visibleItems.length} of {items.length}</span>
            </div>
          </section>

          <section className="card">
            <div className="spread">
              <h2>New item</h2>
              <button className="btn secondary" type="button" onClick={() => setCreating(v => !v)}>
                {creating ? 'Cancel' : 'Add an item'}
              </button>
            </div>
            {creating && (
              <form onSubmit={create} style={{ marginTop: 16 }}>
                <div className="row" style={{ gap: 12, alignItems: 'flex-end' }}>
                  <div className="field" style={{ flex: 2 }}>
                    <label htmlFor="type">Type</label>
                    <select id="type" className="option" value={type} onChange={e => pickType(e.target.value)}>
                      {TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="cefr">CEFR</label>
                    <select id="cefr" className="option" value={cefr} onChange={e => setCefr(e.target.value)}>
                      {['A2', 'B1', 'B2', 'C1'].map(level => <option key={level} value={level}>{level}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="difficulty">Difficulty</label>
                    <select id="difficulty" className="option" value={difficulty} onChange={e => setDifficulty(Number(e.target.value))}>
                      {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="payload">Payload (JSON for the selected type)</label>
                  <textarea id="payload" style={{ minHeight: 150, fontFamily: 'ui-monospace, monospace', fontSize: 13 }} value={payload} onChange={e => setPayload(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="answer">Answer key (JSON)</label>
                  <textarea id="answer" style={{ minHeight: 70, fontFamily: 'ui-monospace, monospace', fontSize: 13 }} value={answer} onChange={e => setAnswer(e.target.value)} />
                </div>
                <button className="btn" type="submit">Create draft</button>
              </form>
            )}
          </section>

          <section className="card">
            <ul className="list">
              {visibleItems.map(item => (
                <li key={item.id} className="attempt-row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.prompt || '(no prompt)'}
                    </div>
                    <div className="tiny muted">
                      {item.type.replace(/_/g, ' ')} - {item.cefr} - difficulty {item.difficulty}/5
                    </div>
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <span className={`pill ${item.status === 'published' ? 'live' : ''}`}>{item.status}</span>
                    {item.status === 'published' ? (
                      <button className="btn secondary" disabled={busyId === item.id} onClick={() => setStatus(item, 'retired')}>Retire</button>
                    ) : (
                      <button className="btn secondary" disabled={busyId === item.id} onClick={() => setStatus(item, 'published')}>Publish</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {tab === 'support' && (
        <div role="tabpanel" id="admin-panel-support" aria-labelledby="admin-tab-support">
        <section className="card">
          <div className="spread">
            <h2>Support tickets</h2>
            <button className="btn secondary" type="button" onClick={async () => {
              const out = await api.adminRetention();
              setNotice('Retention: ' + out.report.mediaDeleted + ' media files, ' + out.report.sessionsDeleted + ' sessions, ' + out.report.attemptsAbandoned + ' abandoned runs.');
              load();
            }}>Run retention now</button>
          </div>
          {tickets.length === 0 && <p className="muted small" style={{ marginTop: 12 }}>Nothing yet.</p>}
          <ul className="list" style={{ marginTop: 14 }}>
            {tickets.map(ticket => (
              <li key={ticket.id} className="attempt-row" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="small"><strong>{ticket.subject}</strong></div>
                  <div className="tiny muted" style={{ marginTop: 4 }}>{ticket.body}</div>
                  <div className="tiny muted" style={{ marginTop: 6 }}>{ticket.email} - {dateFmt.format(new Date(ticket.created_at))}</div>
                </div>
                <span className="pill">{ticket.status}</span>
              </li>
            ))}
          </ul>
        </section>
        </div>
      )}

      {tab === 'attempts' && (
        <div role="tabpanel" id="admin-panel-attempts" aria-labelledby="admin-tab-attempts">
        <section className="card">
          <ul className="list">
            {attempts.map(attempt => (
              <li key={attempt.id} className="attempt-row">
                <div>
                  <div className="small">{attempt.email}</div>
                  <div className="tiny muted">
                    {dateFmt.format(new Date(attempt.started_at))} - {attempt.items_served} items
                    {attempt.model ? ' - ' + attempt.model : ''}
                  </div>
                </div>
                <div className="row">
                  <span className={`pill ${attempt.status === 'scored' ? 'live' : ''}`}>{attempt.status}</span>
                  <strong style={{ fontFamily: 'var(--display)' }}>{attempt.overall ?? '-'}</strong>
                  <button className="btn secondary" disabled={busyId === attempt.id || attempt.status !== 'scored'} onClick={() => rescore(attempt)}>
                    Rescore
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
        </div>
      )}

      {notice && <div className="toast" role="status">{notice}</div>}
    </main>
  );
}
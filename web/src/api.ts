export type User = {
  id: string;
  email: string;
  full_name: string;
  locale: 'en' | 'ru';
  role: 'user' | 'admin';
  email_verified_at: string | null;
  created_at: string;
};

export type AttemptSummary = {
  id: string;
  status: 'in_progress' | 'submitted' | 'scoring' | 'scored' | 'failed';
  items_served: number;
  item_target: number;
  started_at: string;
  submitted_at: string | null;
  overall: number | null;
};

export type Payload =
  | { kind: 'single_choice'; prompt: string; options: string[] }
  | { kind: 'gap_choice'; prompt: string; before: string; after: string; options: string[] }
  | { kind: 'multi_gap'; prompt: string; passage: string; gaps: { options: string[] }[] }
  | { kind: 'listen_type'; prompt: string; audioText: string }
  | { kind: 'write_photo'; prompt: string; imageUrl: string; minWords: number }
  | { kind: 'write_prompt'; prompt: string; minWords: number }
  | { kind: 'speak_photo'; prompt: string; imageUrl: string; seconds: number }
  | { kind: 'speak_prompt'; prompt: string; passage?: string; seconds: number }
  | { kind: 'yes_no'; word: string; prompt: string }
  | { kind: 'fill_letters'; prompt: string; before: string; after: string; blanks: number; prefix: string }
  | { kind: 'c_test'; title?: string; prompt: string; segments: Array<string | { blanks: number; prefix: string }> }
  | { kind: 'highlight_passage'; title?: string; prompt: string; passage: string; question: string }
  | { kind: 'interactive_write'; prompt: string; minWords: number; followUpPrompt?: string; followUpMinWords?: number }
  | { kind: 'audio_dialogue'; prompt: string; turns: Array<{ text: string; speaker: string }>; options: string[]; scenario?: string; maxReplays?: number };

export type Item = {
  id: string;
  type: string;
  cefr: string;
  difficulty: number;
  payload: Payload;
  position: number;
};

export type Scores = {
  overall: number;
  reading: number;
  writing: number;
  speaking: number;
  listening: number;
  literacy: number;
  comprehension: number;
  conversation: number;
  production: number;
};

export type ResultItem = {
  position: number;
  type: string;
  cefr: string;
  difficulty: number;
  payload: Payload;
  points: string | null;
  response: Record<string, unknown>;
  media_key: string | null;
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: init.body instanceof Blob ? {} : { 'content-type': 'application/json' },
    ...init,
  });
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error(body?.error ?? `http_${res.status}`) as Error & { status?: number; body?: unknown };
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body as T;
}

export type Health = { ok: boolean; db: boolean; scoring: { mode: string; engine: string; providers: string[]; fallback: string } };

export const api = {
  health: () => request<Health>('/health'),
  me: () => request<{ user: User }>('/auth/me'),
  signup: (email: string, password: string, name: string) =>
    request<{ user: User }>('/auth/signup', { method: 'POST', body: JSON.stringify({ email, password, ...(name.trim() ? { name: name.trim() } : {}) }) }),
  login: (email: string, password: string) =>
    request<{ user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
  verifyEmail: (token: string) => request<{ verified: boolean }>('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) }),
  resendVerification: () => request<{ sent?: boolean; already?: boolean }>('/auth/resend-verification', { method: 'POST', body: '{}' }),
  forgotPassword: (email: string) => request<{ sent: boolean }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token: string, password: string) => request<{ reset: boolean }>('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }),
  updateMe: (patch: { full_name?: string; country?: string | null; locale?: string }) =>
    request<{ user: User }>('/me', { method: 'PATCH', body: JSON.stringify(patch) }),
  changePassword: (current: string, next: string) =>
    request<{ changed: boolean }>('/me/password', { method: 'POST', body: JSON.stringify({ current, next }) }),
  deleteMe: (password: string) => request<void>('/me', { method: 'DELETE', body: JSON.stringify({ password }) }),
  support: (body: { email: string; subject: string; body: string }) => request<{ received: boolean }>('/support', { method: 'POST', body: JSON.stringify(body) }),
  devOutbox: () => request<{ mode: string; mails: Array<{ to: string; subject: string; link?: string }> }>('/dev/outbox'),
  adminCreateItem: (body: unknown) => request<{ item: { id: string; status: string } }>('/admin/items', { method: 'POST', body: JSON.stringify(body) }),
  adminRescore: (id: string) => request<{ reset: number; regraded: number; scores: Scores }>('/admin/attempts/' + id + '/rescore', { method: 'POST', body: '{}' }),

  attempts: () => request<{ attempts: AttemptSummary[] }>('/attempts'),
  startAttempt: () => request<{ attempt: { id: string; itemTarget: number; itemsServed: number }; item: Item | null }>('/attempts', { method: 'POST', body: '{}' }),
  attempt: (id: string) => request<{ attempt: AttemptSummary; item: Item | null }>(`/attempts/${id}`),
  answer: (id: string, payload: { position: number; response: unknown; timeMs: number; mediaKey?: string }) =>
    request<{ done: boolean; item: Item | null }>(`/attempts/${id}/answer`, { method: 'POST', body: JSON.stringify(payload) }),
  submit: (id: string) => request<{ scores?: Scores; already?: boolean; scoring?: boolean }>(`/attempts/${id}/submit`, { method: 'POST', body: '{}' }),
  result: (id: string) => request<{ attempt: AttemptSummary; scores: Scores | null; items: ResultItem[]; share: { id: string; slug: string } | null; scored: boolean }>(`/attempts/${id}/result`),
  adminItems: () => request<{ items: AdminItem[]; counts: Array<{ status: string; n: number }> }>('/admin/items'),
  adminSetItemStatus: (id: string, status: string) =>
    request<{ item: { id: string; status: string } }>(`/admin/items/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  adminSupport: () => request<{ tickets: SupportTicket[] }>('/admin/support'),
  adminRetention: () => request<{ report: { mediaDeleted: number; bytesFreed: number; sessionsDeleted: number; tokensDeleted: number; attemptsAbandoned: number } }>('/admin/retention', { method: 'POST', body: '{}' }),
  adminAttempts: () => request<{ attempts: AdminAttempt[] }>('/admin/attempts'),
  share: (id: string) => request<{ id: string; slug: string }>(`/attempts/${id}/share`, { method: 'POST', body: '{}' }),
  revokeShare: (id: string) => request<void>(`/shares/${id}`, { method: 'DELETE' }),
  certificate: (id: string) => request<{ certificate: Certificate }>('/attempts/' + id + '/certificate'),
  publicCertificate: (slug: string) => request<{ certificate: Certificate }>('/public/shares/' + slug + '/certificate'),
  publicShare: (slug: string) => request<{ result: Scores & { full_name: string; created_at: string; started_at: string } }>(`/public/shares/${slug}`),
  upload: async (blob: Blob, ext: string) => {
    const res = await fetch(`/api/uploads?ext=${ext}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': blob.type || 'application/octet-stream' },
      body: blob,
    });
    if (!res.ok) throw new Error('upload_failed');
    return (await res.json()) as { key: string };
  },
};
export type AdminItem = {
  id: string;
  type: string;
  cefr: string;
  difficulty: number;
  status: 'draft' | 'review' | 'published' | 'retired';
  published_at: string | null;
  prompt: string;
};

export type AdminAttempt = {
  id: string;
  email: string;
  status: string;
  items_served: number;
  started_at: string;
  submitted_at: string | null;
  overall: number | null;
  model: string | null;
};
export type Certificate = {
  attemptId: string;
  name: string;
  date: string;
  verification: string | null;
  scores: Scores;
};
export type SupportTicket = {
  id: string;
  email: string;
  subject: string;
  body: string;
  status: string;
  created_at: string;
};
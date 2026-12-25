import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { config, uploadsDir } from './config.ts';
import { one, q, tx } from './db.ts';
import {
  clearSessionCookie, createSession, currentUser, destroySession, hashPassword,
  rateLimit, requireAdmin, requireAuth, sessionUser, setSessionCookie, verifyPassword, type SessionUser,
} from './auth.ts';
import { nextItemFor, publicItem, TYPE_ORDER, type ItemRow, type Payload } from './items.ts';
import type { PoolClient } from 'pg';
import { computeScoreSet, scoreItem, skillOf, type Response as Answer } from './scoring.ts';
import { gradeText, llmConfigured, scoringStatus } from './llm.ts';
import { mailMode, readOutbox, sendMail } from './mailer.ts';
import { runRetention, startRetention } from './retention.ts';
import { getObject, putObject } from './storage.ts';
import { consumeToken, issueToken } from './tokens.ts';

const app = express();

// behind the Cloudflare Worker proxy: use X-Forwarded-For for per-visitor rate limits
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// cookies without a dependency
app.use((req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.cookie ?? '';
  const jar: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    jar[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  (req as Request & { cookies: Record<string, string> }).cookies = jar;
  next();
});

// explicit allowlist for state-changing calls: Workers mirror + canonical Pages host
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  // also accept the API's own origin: the SPA is served from this process on Render as a fallback host
  const self = req.headers.host ? `${req.protocol}://${req.headers.host}` : null;
  const allowed = origin ? (config.webOrigins.includes(origin) || origin === self) : false;
  if (origin && allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  if (req.method !== 'GET' && origin && !allowed) {
    return res.status(403).json({ error: 'bad_origin' });
  }
  next();
});

// The SPA can also be served from this process (web/dist), which gives the app a second
// HTTPS hostname on Render. Vite serves it in development; in the image it is built in.
const distDir = path.resolve(process.cwd(), 'web', 'dist');
const hasSpa = fs.existsSync(path.join(distDir, 'index.html'));
if (hasSpa) app.use(express.static(distDir, { index: false }));

const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { fn(req, res).catch(next); };

const clientIp = (req: Request) => req.ip ?? 'local';

// ---------------------------------------------------------------- auth

const credentials = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
  name: z.string().max(120).optional(),
});

app.post('/api/auth/signup', wrap(async (req, res) => {
  if (!rateLimit(`signup:${clientIp(req)}`, 10, 10 * 60 * 1000)) return res.status(429).json({ error: 'slow_down' });
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input', detail: parsed.error.issues[0]?.message });
  const { email, password, name } = parsed.data;
  const exists = await one('select id from users where email = $1', [email]);
  if (exists) return res.status(409).json({ error: 'email_taken' });
  const rows = await q<{ id: string }>(
    `insert into users (email, password_hash, full_name) values ($1, $2, $3) returning id`,
    [email, hashPassword(password), name ?? ''],
  );
  const { token, expiresAt } = await createSession(rows[0].id);
  setSessionCookie(res, token, expiresAt);
  await sendVerification(email);
  res.status(201).json({ user: await sessionUser({ ...req, cookies: { [config.sessionCookie]: token } } as Request) });
}));

async function sendVerification(email: string) {
  const token = await issueToken(email, 'verify_email', 24 * 60 * 60 * 1000);
  const link = `${config.publicOrigin}/verify?token=${token}`;
  await sendMail({
    to: email,
    subject: 'Confirm your lektor EDU account',
    text: `Open this link to confirm your email: ${link}\n\nIf it was not you, ignore this message.`,
    link,
  });
}

app.post('/api/auth/login', wrap(async (req, res) => {
  if (!rateLimit(`login:${clientIp(req)}`, 20, 10 * 60 * 1000)) return res.status(429).json({ error: 'slow_down' });
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });
  const user = await one<{ id: string; password_hash: string | null }>(
    'select id, password_hash from users where email = $1', [parsed.data.email],
  );
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return res.status(401).json({ error: 'wrong_credentials' });
  }
  const { token, expiresAt } = await createSession(user.id);
  setSessionCookie(res, token, expiresAt);
  res.json({ user: await sessionUser({ ...req, cookies: { [config.sessionCookie]: token } } as Request) });
}));

app.post('/api/auth/logout', wrap(async (req, res) => {
  await destroySession(req);
  clearSessionCookie(res);
  res.sendStatus(204);
}));

app.get('/api/auth/me', wrap(async (req, res) => {
  const user = await sessionUser(req);
  if (!user) return res.status(401).json({ error: 'unauthenticated' });
  res.json({ user });
}));

// ------------------------------------------------- email and passwords

app.post('/api/auth/verify-email', wrap(async (req, res) => {
  const token = String((req.body as { token?: string }).token ?? '');
  if (!token) return res.status(400).json({ error: 'invalid_input' });
  const email = await consumeToken(token, 'verify_email');
  if (!email) return res.status(400).json({ error: 'invalid_token' });
  await q('update users set email_verified_at = now() where email = $1 and email_verified_at is null', [email]);
  res.json({ verified: true });
}));

app.post('/api/auth/resend-verification', requireAuth, wrap(async (_req, res) => {
  const user = currentUser(res);
  if (user.email_verified_at) return res.json({ already: true });
  await sendVerification(user.email);
  res.status(202).json({ sent: true });
}));

app.post('/api/auth/forgot-password', wrap(async (req, res) => {
  if (!rateLimit('forgot:' + clientIp(req), 5, 10 * 60 * 1000)) return res.status(429).json({ error: 'slow_down' });
  const email = String((req.body as { email?: string }).email ?? '').trim();
  // always 202: this endpoint must not say whether an account exists
  if (email) {
    const user = await one('select id from users where email = $1', [email]);
    if (user) {
      const token = await issueToken(email, 'reset_password', 60 * 60 * 1000);
      const link = `${config.publicOrigin}/reset?token=${token}`;
      await sendMail({
        to: email,
        subject: 'Reset your lektor EDU password',
        text: `Open this link to choose a new password: ${link}\n\nThe link works once, for one hour.`,
        link,
      });
    }
  }
  res.status(202).json({ sent: true });
}));

app.post('/api/auth/reset-password', wrap(async (req, res) => {
  const body = req.body as { token?: string; password?: string };
  const parsed = z.object({ token: z.string().min(10), password: z.string().min(8).max(200) }).safeParse(body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });
  const email = await consumeToken(parsed.data.token, 'reset_password');
  if (!email) return res.status(400).json({ error: 'invalid_token' });
  await q('update users set password_hash = $2 where email = $1', [email, hashPassword(parsed.data.password)]);
  // a reset signs every other device out
  await q('delete from sessions where user_id = (select id from users where email = $1)', [email]);
  res.json({ reset: true });
}));

// ------------------------------------------------------------- profile

app.patch('/api/me', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  const parsed = z.object({
    full_name: z.string().max(120).optional(),
    country: z.string().length(2).nullable().optional(),
    locale: z.enum(['en', 'ru']).optional(),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });
  const updated = await one(
    `update users set
        full_name = coalesce($2, full_name),
        country   = case when $3::boolean then $4 else country end,
        locale    = coalesce($5, locale)
      where id = $1
      returning id, email::text as email, full_name, country, locale, role, email_verified_at, created_at`,
    [user.id, parsed.data.full_name ?? null, parsed.data.country !== undefined, parsed.data.country ?? null, parsed.data.locale ?? null],
  );
  res.json({ user: updated });
}));

app.post('/api/me/password', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  const parsed = z.object({ current: z.string().min(1), next: z.string().min(8).max(200) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });
  const row = await one<{ password_hash: string | null }>('select password_hash from users where id = $1', [user.id]);
  if (!row || !verifyPassword(parsed.data.current, row.password_hash)) {
    return res.status(401).json({ error: 'wrong_password' });
  }
  await q('update users set password_hash = $2 where id = $1', [user.id, hashPassword(parsed.data.next)]);
  await q('delete from sessions where user_id = $1', [user.id]);
  clearSessionCookie(res);
  res.json({ changed: true });
}));

app.get('/api/me/export', requireAuth, wrap(async (_req, res) => {
  const user = currentUser(res);
  const attempts = await q(
    `select a.id, a.status::text as status, a.item_target, a.items_served, a.started_at, a.submitted_at,
            s.overall, s.reading, s.writing, s.speaking, s.listening,
            s.literacy, s.comprehension, s.conversation, s.production, s.model
       from attempts a left join scores s on s.attempt_id = a.id
      where a.user_id = $1 order by a.started_at`,
    [user.id],
  );
  const answers = await q(
    `select ai.attempt_id, ai.position, i.type::text as type, ai.points, ai.time_ms, ai.response
       from attempt_items ai
       join items i on i.id = ai.item_id
       join attempts a on a.id = ai.attempt_id
      where a.user_id = $1 order by ai.attempt_id, ai.position`,
    [user.id],
  );
  const shares = await q(
    `select sh.slug, sh.created_at, sh.revoked_at from shares sh
       join attempts a on a.id = sh.attempt_id where a.user_id = $1`,
    [user.id],
  );
  res.setHeader('content-disposition', 'attachment; filename="lektor-export.json"');
  res.json({ exported_at: new Date().toISOString(), user, attempts, answers, shares });
}));

app.delete('/api/me', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  const row = await one<{ password_hash: string | null }>('select password_hash from users where id = $1', [user.id]);
  const password = String((req.body as { password?: string }).password ?? '');
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'wrong_password' });
  }
  // sessions, attempts, items served, scores, shares and jobs all cascade
  await q('delete from users where id = $1', [user.id]);
  clearSessionCookie(res);
  res.sendStatus(204);
}));

// The dev outbox holds live verification and reset links, so it is opt-in and
// never public in production. DEV_OUTBOX=1 is a deliberate local decision.
app.get('/api/dev/outbox', wrap(async (_req, res) => {
  if (process.env.NODE_ENV === 'production' || process.env.DEV_OUTBOX !== '1') {
    return res.status(404).json({ error: 'not_found' });
  }
  if (mailMode() !== 'file') return res.status(404).json({ error: 'not_found' });
  res.json({ mode: 'file', mails: readOutbox(10) });
}));

// ------------------------------------------------------------ attempts

const ITEM_TARGET = 25;

type Client = Parameters<Parameters<typeof tx>[0]>[0];

async function serveNext(client: Client, attemptId: string, position: number, difficulty: number) {
  const item = await nextItemFor(attemptId, position, difficulty, client);
  if (!item) return null;
  await client.query(
    `insert into attempt_items (attempt_id, item_id, position, difficulty_served)
     values ($1, $2, $3, $4)`,
    [attemptId, item.id, position, item.difficulty],
  );
  await client.query('update attempts set items_served = $2 where id = $1', [attemptId, position]);
  return item;
}

app.post('/api/attempts', requireAuth, wrap(async (_req, res) => {
  const user = currentUser(res);
  const open = await one<{ id: string }>(
    `select id from attempts where user_id = $1 and status = 'in_progress' order by started_at desc limit 1`,
    [user.id],
  );
  if (open) return res.status(409).json({ error: 'attempt_in_progress', attemptId: open.id });
  let created: { attemptId: string; item: Awaited<ReturnType<typeof serveNext>> };
  try {
    created = await tx(async (client) => {
      const rows = await client.query(
        `insert into attempts (user_id, item_target, supervision_ack_at)
         values ($1, $2, now()) returning id`,
        [user.id, ITEM_TARGET],
      );
      const attemptId = rows.rows[0].id as string;
      const item = await serveNext(client, attemptId, 1, 2);
      return { attemptId, item };
    });
  } catch (err) {
    // the partial unique index caught two simultaneous starts; hand back the winner
    if ((err as { code?: string }).code === '23505') {
      const winner = await one<{ id: string }>(
        `select id from attempts where user_id = $1 and status = 'in_progress' limit 1`,
        [user.id],
      );
      return res.status(409).json({ error: 'attempt_in_progress', attemptId: winner?.id });
    }
    throw err;
  }
  res.status(201).json({
    attempt: { id: created.attemptId, itemTarget: ITEM_TARGET, itemsServed: 1 },
    item: created.item && { ...publicItem(created.item), position: 1 },
  });
}));

app.get('/api/attempts', requireAuth, wrap(async (_req, res) => {
  const user = currentUser(res);
  const rows = await q(
    `select a.id, a.status, a.items_served, a.item_target, a.started_at, a.submitted_at,
            s.overall
       from attempts a left join scores s on s.attempt_id = a.id
      where a.user_id = $1 order by a.started_at desc limit 50`,
    [user.id],
  );
  res.json({ attempts: rows });
}));

app.get('/api/attempts/:id', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  const attempt = await one(
    `select id, status, items_served, item_target, started_at, submitted_at
       from attempts where id = $1 and user_id = $2`,
    [String(req.params.id), user.id],
  );
  if (!attempt) return res.status(404).json({ error: 'not_found' });
  const pending = await one<{ position: number } & ItemRow>(
    `select ai.position, i.id, i.type, i.cefr, i.difficulty, i.payload, i.answer_key, i.media_key
       from attempt_items ai join items i on i.id = ai.item_id
      where ai.attempt_id = $1 and ai.response = '{}'::jsonb
      order by ai.position limit 1`,
    [String(req.params.id)],
  );
  res.json({ attempt, item: pending ? { ...publicItem(pending), position: pending.position } : null });
}));

const answerBody = z.object({
  position: z.number().int().min(1).max(60),
  response: z.record(z.unknown()).default({}),
  timeMs: z.number().int().min(0).max(3_600_000).default(0),
  mediaKey: z.string().max(200).optional(),
});

app.post('/api/attempts/:id/answer', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  const parsed = answerBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });
  const { position, response, timeMs, mediaKey } = parsed.data;
  // older clients sent the recording key only inside the response object
  const recordingKey = mediaKey ?? (typeof (response as { mediaKey?: unknown }).mediaKey === 'string' ? (response as { mediaKey: string }).mediaKey : undefined);

  const out = await tx(async (client) => {
    const attempt = await client.query(
      `select id, status, items_served, item_target from attempts
        where id = $1 and user_id = $2 for update`,
      [String(req.params.id), user.id],
    );
    const row = attempt.rows[0];
    if (!row) return { status: 404, body: { error: 'not_found' } };
    if (row.status !== 'in_progress') return { status: 409, body: { error: 'attempt_closed' } };
    if (position !== row.items_served) return { status: 409, body: { error: 'out_of_order', expected: row.items_served } };

    const itemRow = await client.query(
      `select ai.id as attempt_item_id, ai.difficulty_served, i.id, i.type, i.cefr, i.difficulty, i.payload, i.answer_key, i.media_key
         from attempt_items ai join items i on i.id = ai.item_id
        where ai.attempt_id = $1 and ai.position = $2 for update`,
      [String(req.params.id), position],
    );
    const served = itemRow.rows[0];
    if (!served) return { status: 409, body: { error: 'no_item' } };
    if (served.response_answered) return { status: 409, body: { error: 'already_answered' } };

    const kind = (served.payload as Payload).kind;
    const freeText = kind === 'write_photo' || kind === 'write_prompt' || kind === 'speak_photo' || kind === 'speak_prompt' || kind === 'interactive_write';
    // the offline rubric is used immediately for adaptivity, but a free-text item is only
    // really scored at submit, by the model when a key is configured
    const points = scoreItem(served as ItemRow, response as Answer);
    await client.query(
      `update attempt_items
          set response = $2::jsonb, time_ms = $3, media_key = $4, points = $5,
              scored_by = $6::score_source, scored_at = case when $7 then null else now() end
        where id = $1`,
      [served.attempt_item_id, JSON.stringify(response), timeMs, recordingKey ?? null,
       freeText ? null : points, freeText ? 'pending' : 'answer_key', freeText],
    );

    if (position >= row.item_target) {
      return { status: 200, body: { done: true } };
    }
    const nextDifficulty = Math.min(5, Math.max(1, served.difficulty_served + (points >= 5 ? 1 : -1)));
    const next = await serveNext(client, String(req.params.id), position + 1, nextDifficulty);
    return {
      status: 200,
      body: { done: false, item: next ? { ...publicItem(next), position: position + 1 } : null },
    };
  });

  res.status(out.status).json(out.body);
}));

type PendingRow = {
  attempt_item_id: string;
  item_id: string;
  type: string;
  cefr: string;
  difficulty: number;
  payload: Payload;
  answer_key: unknown;
  media_key: string | null;
  response: Record<string, unknown>;
};

async function gradePending(row: PendingRow): Promise<{ points: number; source: 'llm' | 'manual' }> {
  const payload = row.payload;
  const response = row.response ?? {};
  const spoken = typeof response.transcript === 'string' ? response.transcript : '';
  const written = typeof response.text === 'string' ? response.text : '';
  const followUp = typeof response.followUp === 'string' ? response.followUp : '';
  const answerText = (written || spoken) + (followUp ? '\n\nFollow-up: ' + followUp : '');
  const minWords = 'minWords' in payload ? payload.minWords : 40;

  if (answerText.trim()) {
    const verdict = await gradeText({
      itemId: row.item_id,
      prompt: payload.prompt,
      answer: answerText,
      minWords,
      kind: payload.kind,
    });
    if (verdict) return { points: verdict.points, source: 'llm' };
  }
  const item: ItemRow = {
    id: row.item_id,
    type: row.type as ItemRow['type'],
    cefr: row.cefr,
    difficulty: row.difficulty,
    payload,
    answer_key: row.answer_key as ItemRow['answer_key'],
    media_key: row.media_key,
  };
  return { points: scoreItem(item, response as Answer), source: 'manual' };
}

async function gradePendingFor(attemptId: string): Promise<number> {
  const pending = await q<PendingRow>(
    `select ai.id as attempt_item_id, i.id as item_id, i.type::text as type, i.cefr, i.difficulty,
            i.payload, i.answer_key, i.media_key, ai.response
       from attempt_items ai join items i on i.id = ai.item_id
      where ai.attempt_id = $1 and ai.scored_by = 'pending'
      order by ai.position`,
    [attemptId],
  );

  // three at a time: fast enough to answer inside one request, gentle on the provider
  for (let i = 0; i < pending.length; i += 3) {
    const batch = pending.slice(i, i + 3);
    const graded = await Promise.all(batch.map(gradePending));
    await Promise.all(batch.map((row, index) => q(
      `update attempt_items set points = $2, scored_by = $3, scored_at = now() where id = $1`,
      [row.attempt_item_id, graded[index].points, graded[index].source],
    )));
  }
  return pending.length;
}

async function writeScores(attemptId: string) {
  return tx(async (client) => {
    const served = await client.query(
      `select ai.points, i.type from attempt_items ai join items i on i.id = ai.item_id
        where ai.attempt_id = $1 order by ai.position`,
      [attemptId],
    );
    const bySkill: Record<'reading' | 'listening' | 'writing' | 'speaking', number[]> = {
      reading: [], listening: [], writing: [], speaking: [],
    };
    for (const row of served.rows) bySkill[skillOf(row.type)].push(Number(row.points ?? 0));

    const computed = computeScoreSet(bySkill);
    const engine = llmConfigured() ? 'lektor-llm+rubric' : 'lektor-local-rubric';
    await client.query(
      `insert into scores (attempt_id, overall, reading, writing, speaking, listening,
                           literacy, comprehension, conversation, production, model, prompt_version)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       on conflict (attempt_id) do update set
         overall = excluded.overall, reading = excluded.reading, writing = excluded.writing,
         speaking = excluded.speaking, listening = excluded.listening, literacy = excluded.literacy,
         comprehension = excluded.comprehension, conversation = excluded.conversation,
         production = excluded.production, model = excluded.model, prompt_version = excluded.prompt_version,
         computed_at = now()`,
      [attemptId, computed.overall, computed.reading, computed.writing, computed.speaking, computed.listening,
       computed.literacy, computed.comprehension, computed.conversation, computed.production,
       engine, 'rubric-v1'],
    );
    await client.query(
      `update attempts set status = 'scored', scored_at = now(),
              duration_ms = extract(epoch from (now() - started_at)) * 1000
        where id = $1`,
      [attemptId],
    );
    return computed;
  });
}

app.post('/api/attempts/:id/submit', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  const attemptId = String(req.params.id);

  // one atomic claim: a run is graded by exactly one request. A failed run can be retried.
  const claimed = await tx(async (client) => {
    const updated = await client.query(
      `update attempts set status = 'scoring', submitted_at = coalesce(submitted_at, now())
        where id = $1 and user_id = $2 and status in ('in_progress', 'failed')
        returning id`,
      [attemptId, user.id],
    );
    if (updated.rowCount) return 'claimed';
    const found = await client.query('select id, status from attempts where id = $1 and user_id = $2', [attemptId, user.id]);
    const row = found.rows[0];
    if (!row) return 'not_found';
    if (row.status === 'scored') return 'already';
    return 'in_flight';
  });

  if (claimed === 'not_found') return res.status(404).json({ error: 'not_found' });
  if (claimed === 'in_flight') return res.status(202).json({ scoring: true });
  if (claimed === 'already') {
    const existing = await one('select * from scores where attempt_id = $1', [attemptId]);
    return res.json({ scores: existing, already: true });
  }

  let scores;
  try {
    await gradePendingFor(attemptId);
    scores = await writeScores(attemptId);
  } catch (err) {
    console.error('[submit] grading failed:', (err as Error).message);
    await q(`update attempts set status = 'failed' where id = $1 and status = 'scoring'`, [attemptId]);
    return res.status(503).json({ error: 'scoring_failed', retry: true });
  }

  // the result mail is a courtesy, never a condition for the response
  const owner = await one<{ email: string; full_name: string }>(
    'select u.email::text as email, u.full_name from attempts a join users u on u.id = a.user_id where a.id = $1',
    [attemptId],
  );
  if (owner) {
    const link = `${config.publicOrigin}/result/${attemptId}`;
    sendMail({
      to: owner.email,
      subject: `Your lektor result is ready: ${scores.overall}`,
      text: `Overall ${scores.overall} of 160, with eight subscores.\n\nOpen it: ${link}\n\nSelf-administered practice estimate, not a proctored certificate.`,
      link,
    }).catch((err) => console.warn('[mail] result mail failed:', (err as Error).message));
  }

  res.json({ scores });
}));

app.get('/api/attempts/:id/result', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  const attempt = await one(
    `select id, status, started_at, submitted_at, items_served, item_target
       from attempts where id = $1 and user_id = $2`,
    [String(req.params.id), user.id],
  );
  if (!attempt) return res.status(404).json({ error: 'not_found' });
  const scores = await one('select * from scores where attempt_id = $1', [String(req.params.id)]);
  const items = await q(
    `select ai.position, i.type, i.cefr, i.difficulty, i.payload, ai.points, ai.response, ai.media_key
       from attempt_items ai join items i on i.id = ai.item_id
      where ai.attempt_id = $1 order by ai.position`,
    [String(req.params.id)],
  );
  const share = await one('select id, slug from shares where attempt_id = $1 and revoked_at is null', [String(req.params.id)]);
  res.json({ attempt, scores: scores ?? null, items, share, scored: Boolean(scores) });
}));

// -------------------------------------------------------------- shares

function makeSlug() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (const byte of crypto.randomBytes(16)) out += alphabet[byte % alphabet.length];
  return out;
}

app.post('/api/attempts/:id/share', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  const attempt = await one<{ id: string; status: string }>(
    'select id, status from attempts where id = $1 and user_id = $2', [String(req.params.id), user.id],
  );
  if (!attempt) return res.status(404).json({ error: 'not_found' });
  if (attempt.status !== 'scored') return res.status(409).json({ error: 'not_scored' });
  const existing = await one<{ id: string; slug: string }>('select id, slug from shares where attempt_id = $1', [attempt.id]);
  if (existing) return res.json({ id: existing.id, slug: existing.slug });
  const rows = await q<{ id: string; slug: string }>('insert into shares (attempt_id, slug) values ($1, $2) returning id, slug', [attempt.id, makeSlug()]);
  const link = `${config.publicOrigin}/s/${rows[0].slug}`;
  sendMail({
    to: user.email,
    subject: 'Your lektor result link is live',
    text: `Anyone with this link sees your score and subscores, never your answers.\n\n${link}\n\nRevoke it any time from the result page.`,
    link,
  }).catch(() => {});
  res.status(201).json({ id: rows[0].id, slug: rows[0].slug });
}));

app.delete('/api/shares/:id', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  await q(
    `update shares set revoked_at = now()
      where id = $1 and attempt_id in (select id from attempts where user_id = $2)`,
    [String(req.params.id), user.id],
  );
  res.sendStatus(204);
}));

app.get('/api/public/shares/:slug', wrap(async (req, res) => {
  const row = await one(
    `select s.overall, s.reading, s.writing, s.speaking, s.listening,
            s.literacy, s.comprehension, s.conversation, s.production,
            sh.slug, sh.created_at, a.started_at, u.full_name
       from shares sh
       join attempts a on a.id = sh.attempt_id
       join scores s on s.attempt_id = a.id
       join users u on u.id = a.user_id
      where sh.slug = $1 and sh.is_public and sh.revoked_at is null`,
    [String(req.params.slug)],
  );
  if (!row) return res.status(404).json({ error: 'not_found' });
  await q('update shares set view_count = view_count + 1 where slug = $1', [String(req.params.slug)]);
  res.json({ result: row });
}));

// ------------------------------------------------------------- uploads

app.post('/api/uploads', requireAuth, express.raw({ type: '*/*', limit: '12mb' }), wrap(async (req, res) => {
  const ext = String(req.query.ext ?? 'webm').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'webm';
  const body = req.body as Buffer;
  if (!Buffer.isBuffer(body) || body.length === 0) return res.status(400).json({ error: 'empty' });
  const key = `${crypto.randomUUID()}.${ext}`;
  await putObject(key, body, String(req.headers['content-type'] ?? ''));
  res.status(201).json({ key });
}));

app.get('/api/media/:key', wrap(async (req, res) => {
  const key = String(req.params.key).replace(/[^a-z0-9.-]/gi, '');
  const object = await getObject(key);
  if (!object) return res.status(404).end();
  res.setHeader('content-type', object.contentType);
  res.setHeader('cache-control', 'private, max-age=300');
  res.send(object.body);
}));

// ---------------------------------------------------------- certificate

function certificateOf(row: Record<string, unknown>, verification: string | null) {
  return {
    attemptId: row.attempt_id as string,
    name: (row.full_name as string) || 'A lektor candidate',
    date: row.started_at as string,
    verification,
    scores: {
      overall: Number(row.overall),
      reading: Number(row.reading),
      writing: Number(row.writing),
      speaking: Number(row.speaking),
      listening: Number(row.listening),
      literacy: Number(row.literacy),
      comprehension: Number(row.comprehension),
      conversation: Number(row.conversation),
      production: Number(row.production),
    },
  };
}

app.get('/api/attempts/:id/certificate', requireAuth, wrap(async (req, res) => {
  const user = currentUser(res);
  const row = await one(
    `select a.id as attempt_id, a.started_at, u.full_name, s.overall, s.reading, s.writing,
            s.speaking, s.listening, s.literacy, s.comprehension, s.conversation, s.production
       from attempts a
       join users u on u.id = a.user_id
       join scores s on s.attempt_id = a.id
      where a.id = $1 and a.user_id = $2`,
    [String(req.params.id), user.id],
  );
  if (!row) return res.status(404).json({ error: 'not_found' });
  const share = await one<{ slug: string }>(
    'select slug from shares where attempt_id = $1 and revoked_at is null',
    [String(req.params.id)],
  );
  res.json({ certificate: certificateOf(row, share?.slug ?? null) });
}));

app.get('/api/public/shares/:slug/certificate', wrap(async (req, res) => {
  const row = await one(
    `select a.id as attempt_id, a.started_at, u.full_name, s.overall, s.reading, s.writing,
            s.speaking, s.listening, s.literacy, s.comprehension, s.conversation, s.production
       from shares sh
       join attempts a on a.id = sh.attempt_id
       join users u on u.id = a.user_id
       join scores s on s.attempt_id = a.id
      where sh.slug = $1 and sh.is_public and sh.revoked_at is null`,
    [String(req.params.slug)],
  );
  if (!row) return res.status(404).json({ error: 'not_found' });
  res.json({ certificate: certificateOf(row, String(req.params.slug)) });
}));

// --------------------------------------------------------------- support

app.post('/api/support', wrap(async (req, res) => {
  if (!rateLimit('support:' + clientIp(req), 5, 60 * 60 * 1000)) return res.status(429).json({ error: 'slow_down' });
  const parsed = z.object({
    email: z.string().email().max(200),
    subject: z.string().min(3).max(160),
    body: z.string().min(10).max(5000),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });

  const user = await sessionUser(req);
  const rows = await q<{ id: string }>(
    `insert into support_tickets (user_id, email, subject, body)
     values ($1, $2, $3, $4) returning id`,
    [user?.id ?? null, parsed.data.email, parsed.data.subject, parsed.data.body],
  );
  res.status(201).json({ ticket: rows[0], received: true });
}));

app.post('/api/admin/retention', requireAuth, requireAdmin, wrap(async (_req, res) => {
  const report = await runRetention();
  res.json({ report });
}));

app.get('/api/admin/support', requireAuth, requireAdmin, wrap(async (_req, res) => {
  const rows = await q(
    `select id, email::text as email, subject, body, status, created_at
       from support_tickets order by created_at desc limit 200`,
  );
  res.json({ tickets: rows });
}));

// ---------------------------------------------------------------- admin

app.get('/api/admin/items', requireAuth, requireAdmin, wrap(async (req, res) => {
  const status = String(req.query.status ?? '');
  const type = String(req.query.type ?? '');
  const rows = await q(
    `select i.id, i.type::text as type, i.cefr, i.difficulty, i.status::text as status,
            i.published_at, coalesce(i.payload->>'prompt', '') as prompt
       from items i
      where ($1 = '' or i.status::text = $1) and ($2 = '' or i.type::text = $2)
      order by i.type, i.difficulty
      limit 500`,
    [status, type],
  );
  const counts = await q('select status::text as status, count(*)::int as n from items group by status');
  res.json({ items: rows, counts });
}));

const itemPatch = z.object({
  status: z.enum(['draft', 'review', 'published', 'retired']).optional(),
  cefr: z.enum(['A2', 'B1', 'B2', 'C1']).optional(),
  difficulty: z.number().int().min(1).max(5).optional(),
  payload: z.record(z.unknown()).optional(),
  answer_key: z.record(z.unknown()).optional(),
});

app.post('/api/admin/items', requireAuth, requireAdmin, wrap(async (req, res) => {
  const parsed = z.object({
    type: z.enum(TYPE_ORDER as unknown as [string, ...string[]]),
    cefr: z.enum(['A2', 'B1', 'B2', 'C1']),
    difficulty: z.number().int().min(1).max(5),
    payload: z.record(z.unknown()),
    answer_key: z.record(z.unknown()).default({}),
  }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'invalid_input', detail: parsed.error.issues[0]?.message });
  }
  const rows = await q(
    `insert into items (type, cefr, difficulty, payload, answer_key, status, created_by)
     values ($1::item_type, $2, $3, $4::jsonb, $5::jsonb, 'draft', $6)
     returning id, status::text as status`,
    [parsed.data.type, parsed.data.cefr, parsed.data.difficulty,
     JSON.stringify(parsed.data.payload), JSON.stringify(parsed.data.answer_key), currentUser(res).id],
  );
  res.status(201).json({ item: rows[0] });
}));

app.patch('/api/admin/items/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const parsed = itemPatch.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input', detail: parsed.error.issues[0]?.message });
  const p = parsed.data;
  const updated = await q(
    `update items set
        status = coalesce($2::item_status, status),
        published_at = case when $2 = 'published' then coalesce(published_at, now()) else published_at end,
        cefr = coalesce($3, cefr),
        difficulty = coalesce($4, difficulty),
        payload = coalesce($5::jsonb, payload),
        answer_key = coalesce($6::jsonb, answer_key)
      where id = $1
      returning id, status::text as status, cefr, difficulty`,
    [String(req.params.id), p.status ?? null, p.cefr ?? null, p.difficulty ?? null,
     p.payload ? JSON.stringify(p.payload) : null, p.answer_key ? JSON.stringify(p.answer_key) : null],
  );
  if (!updated.length) return res.status(404).json({ error: 'not_found' });
  res.json({ item: updated[0] });
}));

app.post('/api/admin/attempts/:id/rescore', requireAuth, requireAdmin, wrap(async (req, res) => {
  const attemptId = String(req.params.id);
  const attempt = await one('select id from attempts where id = $1', [attemptId]);
  if (!attempt) return res.status(404).json({ error: 'not_found' });
  const reset = await q(
    `update attempt_items set points = null, scored_by = 'pending', scored_at = null
      where attempt_id = $1 and scored_by in ('llm', 'manual')
      returning id`,
    [attemptId],
  );
  const regraded = await gradePendingFor(attemptId);
  const scores = await writeScores(attemptId);
  res.json({ reset: reset.length, regraded, scores });
}));

app.get('/api/admin/attempts', requireAuth, requireAdmin, wrap(async (_req, res) => {
  const rows = await q(
    `select a.id, u.email::text as email, a.status::text as status, a.items_served,
            a.started_at, a.submitted_at, s.overall, s.model
       from attempts a
       join users u on u.id = a.user_id
       left join scores s on s.attempt_id = a.id
      order by a.started_at desc
      limit 100`,
  );
  res.json({ attempts: rows });
}));

// lightweight liveness check for the Worker cron: it must not wake the free database
app.get('/api/ping', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/health', wrap(async (_req, res) => {
  let db = true;
  try {
    await q('select 1');
  } catch {
    db = false;
  }
  res.status(db ? 200 : 503).json({ ok: db, db, scoring: scoringStatus() });
}));

// SPA fallback for routes that are not API endpoints (onrender.com fallback host).
if (hasSpa) {
  app.use((req: Request, res: Response, next: NextFunction) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && req.path !== '/api' && !req.path.startsWith('/api/')) {
      res.setHeader('cache-control', 'no-cache');
      return res.sendFile(path.join(distDir, 'index.html'));
    }
    next();
  });
}

// --------------------------------------------------------------- errors

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[api]', err.message);
  res.status(500).json({ error: 'server_error' });
});

async function assertTypesMatchDatabase() {
  const rows = await q<{ type: string }>('select unnest(enum_range(null::item_type))::text as type');
  const inDb = new Set(rows.map(r => r.type));
  const missing = TYPE_ORDER.filter(t => !inDb.has(t));
  const unused = [...inDb].filter(t => !(TYPE_ORDER as readonly string[]).includes(t));
  if (missing.length || unused.length) {
    console.error('item type drift:', { missing, unused });
    process.exit(1);
  }
}

await assertTypesMatchDatabase();

if (config.scoringMode === 'model' && !llmConfigured()) {
  console.error('[scoring] SCORING_MODE=model but no provider key is set. Add DEEPSEEK_API_KEY or set SCORING_MODE=auto.');
  process.exit(1);
}
app.listen(config.port, () => {
  console.log(`lektor api on http://localhost:${config.port}`);
  const status = scoringStatus();
  console.log(`[scoring] engine=${status.engine} mode=${status.mode} providers=${status.providers.join(',') || 'none'}`);
  startRetention();
});
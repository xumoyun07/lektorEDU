import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { config } from './config.ts';
import { one, q } from './db.ts';

export type SessionUser = {
  id: string;
  email: string;
  full_name: string;
  locale: 'en' | 'ru';
  role: 'user' | 'admin';
  email_verified_at: string | null;
  created_at: string;
};

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  const [algo, salt, hash] = stored.split(':');
  if (algo !== 'scrypt' || !salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + config.sessionTtlMs);
  await q('insert into sessions (session_token, user_id, expires_at) values ($1, $2, $3)', [
    sha256(token), userId, expiresAt,
  ]);
  return { token, expiresAt };
}

export function setSessionCookie(res: Response, token: string, expiresAt: Date) {
  res.cookie(config.sessionCookie, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    expires: expiresAt,
    path: '/',
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(config.sessionCookie, { path: '/' });
}

export async function sessionUser(req: Request): Promise<SessionUser | null> {
  const token = req.cookies?.[config.sessionCookie] as string | undefined;
  if (!token) return null;
  const row = await one<SessionUser & { session_id: string }>(
    `select u.id, u.email::text as email, u.full_name, u.country, u.locale, u.role, u.email_verified_at, u.created_at, s.id as session_id
       from sessions s join users u on u.id = s.user_id
      where s.session_token = $1 and s.expires_at > now()`,
    [sha256(token)],
  );
  return row ?? null;
}

export async function destroySession(req: Request) {
  const token = req.cookies?.[config.sessionCookie] as string | undefined;
  if (token) await q('delete from sessions where session_token = $1', [sha256(token)]);
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await sessionUser(req);
    if (!user) return res.status(401).json({ error: 'unauthenticated' });
    (res.locals as { user?: SessionUser }).user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function currentUser(res: Response): SessionUser {
  const user = (res.locals as { user?: SessionUser }).user;
  if (!user) throw new Error('requireAuth missing');
  return user;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = (res.locals as { user?: SessionUser }).user;
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  next();
}

// in-memory rate limit: good enough for one local instance, no redis
const hits = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const slot = hits.get(key);
  if (!slot || slot.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  slot.count += 1;
  return slot.count <= limit;
}
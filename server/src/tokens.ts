import crypto from 'node:crypto';
import { q } from './db.ts';

export type Purpose = 'verify_email' | 'reset_password';

/** Tokens are stored hashed: a leaked database row cannot be replayed. */
export async function issueToken(identifier: string, purpose: Purpose, ttlMs: number): Promise<string> {
  const token = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  await q('update verification_tokens set consumed_at = now() where identifier = $1 and purpose = $2 and consumed_at is null', [identifier, purpose]);
  await q(
    'insert into verification_tokens (identifier, token_hash, purpose, expires_at) values ($1, $2, $3, $4)',
    [identifier, hash, purpose, new Date(Date.now() + ttlMs)],
  );
  return token;
}

export async function consumeToken(token: string, purpose: Purpose): Promise<string | null> {
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const rows = await q<{ identifier: string }>(
    `update verification_tokens set consumed_at = now()
      where token_hash = $1 and purpose = $2 and consumed_at is null and expires_at > now()
      returning identifier::text as identifier`,
    [hash, purpose],
  );
  return rows[0]?.identifier ?? null;
}


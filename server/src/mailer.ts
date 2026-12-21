import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.ts';

export type Mail = { to: string; subject: string; text: string; link?: string };

const outbox = path.join(config.dataDir, 'outbox');
fs.mkdirSync(outbox, { recursive: true });

/**
 * One mailer, two modes. With RESEND_API_KEY it sends for real; without it
 * the message is written to .data/outbox and the link is printed, which is
 * enough to finish onboarding on a laptop with no email provider and no
 * network. Nothing here ever pretends an email was delivered.
 */
export async function sendMail(mail: Mail): Promise<{ mode: 'resend' | 'file'; delivered: boolean }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM ?? 'lektor EDU <noreply@lektor.local>';

  if (key) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from, to: mail.to, subject: mail.subject, text: mail.text }),
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) return { mode: 'resend', delivered: true };
      console.warn(`[mail] resend said ${res.status}, falling back to the dev outbox`);
    } catch (err) {
      console.warn(`[mail] resend failed: ${(err as Error).message}`);
    }
  }

  const id = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  fs.writeFileSync(path.join(outbox, `${id}.json`), JSON.stringify({ ...mail, sentAt: new Date().toISOString() }, null, 2));
  // the link stays in the outbox file: real links in a stdout log are a leak
  console.log(`[mail] ${mail.subject} -> ${mail.to} (written to .data/outbox; DEV_OUTBOX=1 to view)`);
  return { mode: 'file', delivered: false };
}

export function mailMode(): 'resend' | 'file' {
  return process.env.RESEND_API_KEY ? 'resend' : 'file';
}

/** The dev outbox, newest first. Only exposed while there is no provider. */
export function readOutbox(limit = 20): Mail[] {
  const files = fs.readdirSync(outbox).filter(f => f.endsWith('.json')).sort().reverse().slice(0, limit);
  return files.map(file => {
    try {
      return JSON.parse(fs.readFileSync(path.join(outbox, file), 'utf8')) as Mail;
    } catch {
      return null;
    }
  }).filter((mail): mail is Mail => mail !== null);
}

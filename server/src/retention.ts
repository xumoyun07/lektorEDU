import fs from 'node:fs';
import path from 'node:path';
import { config, uploadsDir } from './config.ts';
import { q } from './db.ts';

export type RetentionReport = {
  mediaDeleted: number;
  bytesFreed: number;
  sessionsDeleted: number;
  tokensDeleted: number;
  attemptsAbandoned: number;
  ranAt: string;
};

const MEDIA_DAYS = Number(process.env.MEDIA_RETENTION_DAYS ?? 30);
const ABANDON_DAYS = Number(process.env.ATTEMPT_ABANDON_DAYS ?? 7);

/**
 * D33 and D34 made real: recordings live 30 days, abandoned runs are closed
 * instead of sitting in progress forever, and dead sessions and tokens stop
 * accumulating. Safe to run twice; nothing here deletes a scored result.
 */
export async function runRetention(now = new Date()): Promise<RetentionReport> {
  const mediaCutoff = new Date(now.getTime() - MEDIA_DAYS * 24 * 60 * 60 * 1000);
  let mediaDeleted = 0;
  let bytesFreed = 0;

  for (const entry of fs.readdirSync(uploadsDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(uploadsDir, entry.name);
    try {
      const stat = fs.statSync(file);
      if (stat.mtime < mediaCutoff) {
        bytesFreed += stat.size;
        fs.unlinkSync(file);
        mediaDeleted += 1;
      }
    } catch {
      // a file that vanished between readdir and stat is already gone
    }
  }

  const sessions = await q<{ id: string }>(
    'delete from sessions where expires_at < now() returning id',
  );

  const tokens = await q<{ id: string }>(
    `delete from verification_tokens
      where expires_at < now() or (consumed_at is not null and consumed_at < now() - interval '7 days')
      returning id`,
  );

  const abandoned = await q<{ id: string }>(
    `update attempts set status = 'failed', submitted_at = coalesce(submitted_at, now())
      where status = 'in_progress' and started_at < now() - ($1 || ' days')::interval
      returning id`,
    [String(ABANDON_DAYS)],
  );

  return {
    mediaDeleted,
    bytesFreed,
    sessionsDeleted: sessions.length,
    tokensDeleted: tokens.length,
    attemptsAbandoned: abandoned.length,
    ranAt: now.toISOString(),
  };
}

let timer: NodeJS.Timeout | null = null;

export function startRetention() {
  if (process.env.RETENTION_DISABLED === '1') return;
  if (timer) return;
  const everyMs = 6 * 60 * 60 * 1000;
  timer = setInterval(() => {
    runRetention()
      .then(report => {
        if (report.mediaDeleted || report.sessionsDeleted || report.attemptsAbandoned) {
          console.log(`[retention] ${JSON.stringify(report)}`);
        }
      })
      .catch(err => console.warn('[retention] failed:', (err as Error).message));
  }, everyMs);
  timer.unref?.();
  console.log(`[retention] every 6h, media kept ${MEDIA_DAYS} days, empty runs closed after ${ABANDON_DAYS}`);
}


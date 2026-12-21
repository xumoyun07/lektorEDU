import fs from 'node:fs';
import path from 'node:path';
import { AwsClient } from 'aws4fetch';
import { uploadsDir } from './config.ts';
import { q } from './db.ts';

export type StoredObject = { body: Buffer; contentType: string };

/**
 * STORAGE=local (default) keeps recordings on disk for development.
 * STORAGE=r2 stores them in a Cloudflare R2 bucket through the S3 API, which
 * is what a Cloudflare Container uses because its own disk is ephemeral.
 */
export function storageMode(): 'local' | 'r2' | 'db' {
  if (process.env.STORAGE === 'db') return 'db';
  const ok = process.env.STORAGE === 'r2' && process.env.R2_BUCKET && process.env.R2_ACCOUNT_ID;
  return ok ? 'r2' : 'local';
}

let client: AwsClient | null = null;
function r2(): AwsClient {
  if (!client) {
    client = new AwsClient({
      accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
      service: 's3',
      region: 'auto',
    });
  }
  return client;
}

function bucketBase(): string {
  return `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.R2_BUCKET}`;
}

function objectUrl(key: string): string {
  return `${bucketBase()}/${encodeURIComponent(key)}`;
}

const TYPES: Record<string, string> = {
  webm: 'audio/webm', m4a: 'audio/mp4', mp4: 'audio/mp4', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', pdf: 'application/pdf',
};

function typeFor(key: string): string {
  const ext = key.split('.').pop()?.toLowerCase() ?? '';
  return TYPES[ext] ?? 'application/octet-stream';
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  if (storageMode() === 'db') {
    await q(
      `insert into media_objects (key, content_type, body) values ($1, $2, $3)
       on conflict (key) do update set content_type = excluded.content_type, body = excluded.body`,
      [key, contentType || typeFor(key), body],
    );
    return;
  }
  if (storageMode() === 'local') {
    fs.writeFileSync(path.join(uploadsDir, key), body);
    return;
  }
  const res = await r2().fetch(objectUrl(key), {
    method: 'PUT',
    body: body as unknown as BodyInit,
    headers: { 'content-type': contentType || typeFor(key) },
  });
  if (!res.ok) throw new Error(`r2 put ${res.status}`);
}

export async function getObject(key: string): Promise<StoredObject | null> {
  if (storageMode() === 'db') {
    const rows = await q<{ content_type: string; body: Buffer }>(
      'select content_type, body from media_objects where key = $1', [key],
    );
    const row = rows[0];
    if (!row) return null;
    return { body: row.body, contentType: row.content_type || typeFor(key) };
  }
  if (storageMode() === 'local') {
    const file = path.join(uploadsDir, key);
    if (!file.startsWith(uploadsDir) || !fs.existsSync(file)) return null;
    return { body: fs.readFileSync(file), contentType: typeFor(key) };
  }
  const res = await r2().fetch(objectUrl(key), { method: 'GET' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`r2 get ${res.status}`);
  return { body: Buffer.from(await res.arrayBuffer()), contentType: res.headers.get('content-type') ?? typeFor(key) };
}

async function listKeys(prefix: string): Promise<Array<{ key: string; lastModified: Date; size: number }>> {
  const out: Array<{ key: string; lastModified: Date; size: number }> = [];
  let token: string | undefined;
  do {
    const url = `${bucketBase()}?list-type=2&prefix=${encodeURIComponent(prefix)}` + (token ? `&continuation-token=${encodeURIComponent(token)}` : '');
    const res = await r2().fetch(url, { method: 'GET' });
    if (!res.ok) throw new Error(`r2 list ${res.status}`);
    const xml = await res.text();
    const re = /<Contents>([\s\S]*?)<\/Contents>/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(xml))) {
      const key = /<Key>([\s\S]*?)<\/Key>/.exec(match[1])?.[1];
      const lm = /<LastModified>([\s\S]*?)<\/LastModified>/.exec(match[1])?.[1];
      const size = Number(/<Size>(\d+)<\/Size>/.exec(match[1])?.[1] ?? 0);
      if (key && lm) out.push({ key, lastModified: new Date(lm), size });
    }
    token = /<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(xml)?.[1] || undefined;
  } while (token);
  return out;
}

export async function deleteOldObjects(cutoff: Date): Promise<{ deleted: number; bytes: number }> {
  if (storageMode() === 'db') {
    const rows = await q<{ size: string }>(
      'delete from media_objects where created_at < $1 returning octet_length(body)::text as size', [cutoff],
    );
    return { deleted: rows.length, bytes: rows.reduce((sum, row) => sum + Number(row.size), 0) };
  }
  if (storageMode() === 'local') {
    let deleted = 0;
    let bytes = 0;
    for (const entry of fs.readdirSync(uploadsDir, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const file = path.join(uploadsDir, entry.name);
      try {
        const stat = fs.statSync(file);
        if (stat.mtime < cutoff) {
          bytes += stat.size;
          fs.unlinkSync(file);
          deleted += 1;
        }
      } catch {
        // already gone
      }
    }
    return { deleted, bytes };
  }

  let deleted = 0;
  let bytes = 0;
  for (const item of await listKeys('')) {
    if (item.lastModified < cutoff) {
      const res = await r2().fetch(objectUrl(item.key), { method: 'DELETE' });
      if (res.ok) {
        deleted += 1;
        bytes += item.size;
      }
    }
  }
  return { deleted, bytes };
}

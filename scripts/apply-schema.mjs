// Apply replica/schema.sql to the database in DATABASE_URL (or DATABASE_URL_UNPOOLED).
// Safe on a fresh database; it does not drop anything, so it must not be used as a migration runner.
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const envFile = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match && process.env[match[1]] === undefined && match[2] !== '') {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL is not set'); process.exit(1); }
const sql = fs.readFileSync(path.resolve('replica', 'schema.sql'), 'utf8');
const client = new pg.Client({
  connectionString: url,
  ssl: /sslmode=(require|verify-ca|verify-full)/.test(url) ? { rejectUnauthorized: false } : undefined,
});
await client.connect();
try {
  await client.query(sql);
  const tables = await client.query("select count(*)::int as n from information_schema.tables where table_schema = 'public'");
  console.log('schema applied; tables in public: ' + tables.rows[0].n);
} finally {
  await client.end();
}

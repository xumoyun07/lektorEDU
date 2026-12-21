import fs from 'node:fs';
import path from 'node:path';
import { pool } from './db.ts';

// Local migrations: the verified schema.sql is the only source of truth.
// Re-runs are destructive by design - this is a dev database, never production.
const file = path.resolve(process.cwd(), 'replica', 'schema.sql');
const sql = fs.readFileSync(file, 'utf8');

await pool.query('drop schema public cascade');
await pool.query('create schema public');
await pool.query(sql);
// a hung transaction must never wedge the app again
await pool.query("alter database lektor set idle_in_transaction_session_timeout = '15s'");
await pool.query("alter database lektor set lock_timeout = '5s'");

const tables = await pool.query(
  "select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'",
);
console.log(`migrated ${file}: ${tables.rows[0].n} tables`);
await pool.end();

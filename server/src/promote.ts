import { pool, q } from './db.ts';

// Grant admin to an existing account:
//   node node_modules/tsx/dist/cli.mjs server/src/promote.ts you@example.com
const email = process.argv[2];
if (!email) {
  console.error('usage: promote.ts <email>');
  process.exit(1);
}
const rows = await q('update users set role = $2 where email = $1 returning email', [email, 'admin']);
if (!rows.length) {
  console.error(`no account for ${email}`);
  process.exit(1);
}
console.log(`${email} is an admin now`);
await pool.end();

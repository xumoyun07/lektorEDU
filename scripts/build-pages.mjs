// Prepare a Pages-only output directory. The advanced-mode _worker.js must not be shipped
// as a static asset by the Workers mirror (Wrangler refuses it unless explicitly allowed).
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.resolve(root, 'web', 'dist');
const out = path.resolve(root, '.pages-dist');
const worker = path.resolve(root, 'cloudflare', 'pages', '_worker.js');

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('web/dist is missing; run `npm run build` first.');
  process.exit(1);
}
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(dist, out, { recursive: true });
fs.copyFileSync(worker, path.join(out, '_worker.js'));
const count = fs.readdirSync(out, { recursive: true }).length;
console.log('Pages output ready in .pages-dist (' + count + ' entries)');

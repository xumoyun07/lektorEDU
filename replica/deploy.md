# Deploy: preflight (2026-12-21)

Nothing has gone live. This file records the preflight results and what is still required.

## Preflight results

| check | result |
| --- | --- |
| `tsc --noEmit` | pass, 0 errors |
| smoke (API, 25 items, scoring, share, revoke, audio key) | pass |
| auth (22), retention (7), new-kinds (12), llm stub (10), robustness (7) | pass |
| pwa-a11y (10) | pass |
| `npm run build` | pass, 378.96 KB (116.4 KB gzip) |
| `parity.py replica/features.csv` | 90.1; must-haves 25 of 26 |
| `sweep.py . --config replica/brand.json` | **fail: 9 hits, all legally required disclaimer strings** |
| Privacy / Terms / Cookie pages | written at /legal/terms, /legal/privacy, /legal/cookies (drafts, need lawyer) |
| Account deletion | works, covered by auth-test |
| Favicon, titles, manifest, OG description | ours; OG image not yet added |
| Playwright e2e specs (`npx playwright test`) | not built as @playwright/test specs; flows are covered by node scripts in tests/ |

### The sweep failure, honestly

All 9 hits are the string `Duolingo` inside the mandatory non-affiliation disclaimer (i18n, landing copy,
Help, Legal, DESIGN.md). The brand sweep has no allowlist. Options: (a) accept these as nominative
references (recommended, they are legally useful), documenting the exception in deploy.md; or (b) drop the
name from all copy and rely on generic wording, which weakens the disclaimer. Decision needed before launch.

### Open must-have

`Automated scoring of spoken answers` is partial: a browser transcript goes through the model path and is
graded; without a transcript the score falls back to delivery only. Whisper is not integrated.

## What the deploy needs from the user (I cannot create these)

1. A domain (buy at any registrar; decide apex or www).
2. A host account for the built SPA (Cloudflare Pages / Vercel / Netlify, free static).
3. A host account for the API (Render free web service works; needs Node 22+).
4. A production Postgres (Neon free). Separate from the dev database. Never run `npm run db:migrate` there:
   it drops the schema. On a fresh database apply `replica/schema.sql` once, then `npm run db:seed`.
5. Email provider (Resend free) + verify the sending domain; or leave unset and mail goes to the file outbox
   (not usable in production).
6. Production LLM keys: DEEPSEEK_API_KEY, GEMINI_API_KEY, with SCORING_MODE=model.
7. Storage decision: uploads are written to the API host's local `.data/uploads`. Render's free filesystem is
   ephemeral, so recordings disappear on restart. Either use a host with a persistent disk or implement the
   R2 adapter (not built yet).

## Environment variables for production (names match .env.example)

DATABASE_URL, PORT, WEB_ORIGIN, SCORING_MODE=model, DEEPSEEK_API_KEY, GEMINI_API_KEY, LLM_PROVIDERS,
LLM_TIMEOUT_MS, RESEND_API_KEY, MAIL_FROM, MEDIA_RETENTION_DAYS, ATTEMPT_ABANDON_DAYS, RETENTION_DISABLED.
Never set DEV_OUTBOX in production. SESSION cookie is Secure when NODE_ENV=production.

## Steps once the accounts exist

1. Create the production database, run `psql "$DATABASE_URL" -f replica/schema.sql`, then `npm run db:seed`
   (or generate the item bank in admin). Apply the additive migrations only if starting from an older schema.
2. Deploy the API from the repo with the env vars above; verify `GET /api/health` reports
   `engine=model, mode=model, providers deepseek,gemini`.
3. Build the web (`npm run build`), deploy `web/dist` as a static site with an SPA fallback to index.html,
   set WEB_ORIGIN to the public origin and add it to Google OAuth redirect URIs if OAuth is enabled.
4. DNS: host records to the provider (A/CNAME), email SPF, DKIM, DMARC per provider.
5. Live test: sign up, finish a run, open the result, share the link, revoke it, delete the account;
   open the site on a phone; install the PWA and check the offline landing page.

## Watch in the first week

API error log (grading failures set runs to failed and return 503), LLM spend vs the 5-cent-per-attempt budget,
retention job output every 6 h, database size, uptime on /api/health, and the first support tickets.

## What is NOT verified yet

- Nothing has been deployed or tested on a public URL.
- The offline shell works locally with the preview server stopped; not tested behind a real host/CDN.
- Legal pages are drafts, not reviewed by a lawyer.
## Cloudflare plan with Containers (superseded: paid, kept for reference)

One Worker, one origin (no CORS):

- static SPA = Workers Static Assets from `web/dist` (SPA fallback built in),
- `/api/*` = Worker route forwarded to `LektorContainer`, a Durable Object running the Express API in a
  Cloudflare Container (image built from the root `Dockerfile`), instance `basic` (1 GiB), sleeps after 5 min idle,
- Postgres = Neon free (Cloudflare does not offer managed Postgres),
- media = Cloudflare R2 through the S3 API (`STORAGE=r2`), because container disks are ephemeral.

Cost: Workers Paid is required for Containers ($5/month minimum, includes 375 vCPU-min, 25 GiB-hours memory,
200 GB-hours disk). With a 5-minute idle timeout a personal deployment should stay inside or close to the included
usage; an always-warm container would cost roughly $7/month extra. R2 free tier is 10 GB.

### What the user must do first

1. Cloudflare account, Workers Paid plan enabled, and `npx wrangler login` (opens the browser).
2. Buy/attach the domain to Cloudflare DNS.
3. Create an R2 bucket (`lektor-media`) and an R2 API token with Object Read & Write; keep the four values.
4. Create a Neon Postgres database, apply `replica/schema.sql` once to it, then `npm run db:seed` pointed at it.
5. Set the Worker secrets: DATABASE_URL, DEEPSEEK_API_KEY, GEMINI_API_KEY, R2_ACCOUNT_ID, R2_BUCKET,
   R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, MAIL_FROM (optional RESEND_API_KEY).
6. Change `WEB_ORIGIN` in wrangler.jsonc from the placeholder to the real https origin.
7. Deploy: `npm run cf:deploy` (builds the web, builds and pushes the container image, deploys the Worker).
8. On the Worker's custom domain, verify /api/health shows engine=model, then run the core flow and an
   offline reload.

### Not verified yet

- R2 storage path: written and typechecked, not run against a real R2 bucket.
- `wrangler deploy` against the real account (no login here). Docker build + container health were verified locally.
- The container's cold start and the first request after sleep have not been timed.
## Free plan (decided 2026-12-21)

Containers need Workers Paid, so they are out. Everything below is free:

| part | service | limits that matter |
| --- | --- | --- |
| Primary SPA + API proxy | **Cloudflare Pages Free** (`lektor-edu.pages.dev`, project `lektor-edu`) | free static hosting; Pages Functions 100k req/day; its `_worker.js` proxies `/api/*` and serves the SPA fallback. Its certificate chains to Google Trust Services -> GlobalSign, which older phones accept |
| SPA mirror + API proxy + cron | **Cloudflare Worker Free** (`wrangler.jsonc`) | 100k requests/day, 10 ms CPU (it only proxies and serves static assets); static assets and cron triggers included; workers.dev subdomain is free, a custom domain only costs the domain |
| API compute | **Render Free web service** (`render.yaml`, builds the root `Dockerfile`) | sleeps after 15 idle minutes, ~1 min cold start; 750 instance-hours/month (a full 31-day month is 744 h, so always-on fits); ephemeral disk |
| Postgres | **Neon Free** | external because Cloudflare has no managed Postgres; do not use Render's free Postgres (it expires after 30 days) |
| media | **Postgres** (the same Neon DB) | `STORAGE=db` keeps recordings in `media_objects` (bytea); 30-day retention; no card, no extra service. R2 remains an optional upgrade for large media |

Domain names: the free setup works on `lektor-edu.pages.dev` (primary, certificate-compatible),
`lektor-edu.<you>.workers.dev` (mirror) and `<service>.onrender.com` (API + fallback). A custom domain is
optional; point it at Cloudflare and set `PUBLIC_ORIGIN` to it.

### How the pieces talk

- Browser normally sees the Pages origin. Static files come from Pages; its `_worker.js` proxies `/api/*` to
  `API_ORIGIN` (the Render URL). The Worker mirror does the same for workers.dev. Cookies stay same-origin on
  both hosts, so no SameSite=None and no browser CORS pain. The Render API host also serves the SPA in the same
  process as a fallback.
- The Worker and the Pages `_worker.js` overwrite `X-Forwarded-For` with the visitor's `CF-Connecting-IP`; the API
  sets `trust proxy = 1` so rate limits stay per visitor.
- The Worker's cron (`*/10 * * * *`) calls `/api/ping` on Render to keep the free instance warm; `/api/ping` does not
  touch the database, so Neon's free compute hours are spent only on real requests.
- State-changing API requests check the `Origin` header against an allowlist: Render's `WEB_ORIGIN` (the Worker
  mirror origin) and the canonical Pages origin. The API derives the Pages origin by replacing
  `<name>.<account>.workers.dev` with `<name>.pages.dev`; set `PUBLIC_ORIGIN` to override it (e.g. a custom
  domain). `WEB_ORIGIN` stays the Worker origin. Server-generated verify/reset/result/share links use the canonical
  origin; client share links do the same through `web/src/public-origin.ts`.

### What the user must do

1. Cloudflare account + `npx wrangler login` (or `node node_modules/wrangler/bin/wrangler.js login`).
2. Render account, connect the GitHub repo. Either apply `render.yaml` or create a Web Service from the repo:
   runtime Docker, plan Free, health check `/api/health`.
3. Neon account: create a database, run `psql "$DATABASE_URL" -f replica/schema.sql` once (never `db:migrate`),
   then `DATABASE_URL=... npm run db:seed` locally against it.
4. (Optional) R2 bucket + API token if you later want media outside Postgres. Cloudflare may ask for a payment
   method to enable R2; the default free setup does not use it.
5. Render environment variables: `WEB_ORIGIN`, `DATABASE_URL`, `DEEPSEEK_API_KEY`, `GEMINI_API_KEY`,
   `MAIL_FROM`, optionally `RESEND_API_KEY`; `SCORING_MODE=model` and `STORAGE=db` are in `render.yaml`.
   Without an email provider, signup works (a session is created immediately) but password-reset mails do not.
6. Deploy in this order: (a) set `API_ORIGIN` in `wrangler.jsonc` and at the top of `cloudflare/pages/_worker.js`
   to the Render URL; (b) create the Pages project once: `wrangler pages project create lektor-edu --production-branch main`;
   (c) `npm run cf:pages:deploy` (builds, prepares `.pages-dist`, deploys Pages); (d) `npm run cf:deploy` for the
   Worker mirror; (e) set `WEB_ORIGIN` on Render to the Worker origin and redeploy if needed. If you prefer one
   command, `npm run cf:deploy:all` rebuilds and deploys both Cloudflare targets; if you use a custom domain, set
   `PUBLIC_ORIGIN` to it.
7. Live checks: `/api/health` through Pages and the Worker, sign up, answer a run, open a result, share and revoke,
   upload a spoken answer, delete the account, reload offline.

### Verified locally for this topology

- `wrangler dev` with the built SPA + `/api/*` proxy: signup, session cookie across reload and a POST
  (`201`) all worked through the Worker origin.
- `wrangler deploy --dry-run` exits 0 (config + bundle valid).
- The API Docker image builds and `/api/health` is ok against Postgres.

### Not verified

- Real Render deploy (build, env, free spin-down), real Neon and real R2 access.
- A real `wrangler deploy` against the account and a custom domain.
- Whether the keep-warm cron stays inside Render's 750 hours (it should: 744 h max).
## Deployed so far (2026-12-21; superseded by LIVE below)

- The first deploy was Cloudflare Worker `lektor-edu` at https://lektor-edu.oilaviy-gazna.workers.dev, with
  `API_ORIGIN` still pointing at the placeholder Render URL at that moment.
- Neon, Render and later the Pages primary host were created afterwards; the current table is under LIVE below.

## Neon linked (2026-12-21)

- `neon init` linked the existing project **lektorEDU** (`damp-tooth-06693844`), org `org-damp-truth-38561495`,
  branch `production`; region ap-southeast-1 (Singapore). `.neon` holds the link and is gitignored.
- After `neon init` the local `.env` briefly pointed at Neon. It was restored to the local Docker Postgres so
  tests and `promote.ts`/seed helpers never write to production; the Neon snapshot is kept outside the repo at
  `Z:\training\.lektor-env-neon` and the old local env at `Z:\training\.lektor-env-backup`. Render carries the
  production `DATABASE_URL`; `.neon` and `neon.ts` still link the repo to the Neon project.
- `neon.ts` created; `@neon/config` and `@neon/env` added. New script `npm run db:schema` applies
  `replica/schema.sql` through node-postgres (no local psql needed).
- Schema applied to Neon (13 tables incl. `media_objects`; active-attempt index present) and seeded: **317 items**
  across 19 types. `server/src/seed-bank.json` now holds the full bank; `seed.ts` loads it (the old inline list
  had only 39 items).
- Verified against Neon via a temporary API on port 5560: /api/health db:true, signup 201 with cookie,
  /api/auth/me 200, /api/attempts 200; test users removed.
- Neon CLI has no DeepSeek Harness target (`--agent deepseek-harness` is rejected), so agent setup was skipped;
  the `neon` and `neon-postgres` skills were fetched from
  https://github.com/neondatabase/agent-skills into `~/.dsh/skills` instead. MCP is not configured: Neon's
  installer does not target DSH and the DSH connectors UI bundle is not installed.
- Render blueprint region changed from Frankfurt to **singapore** to sit next to the Neon project. Create the
  render service in Singapore.

The Render service and the Worker are live (see below; service name `lektor-api-5uoj`).
## LIVE (2026-12-21)

| piece | live value |
| --- | --- |
| Public app (primary, Cloudflare Pages Free) | https://lektor-edu.pages.dev (project `lektor-edu`) |
| SPA mirror (Cloudflare Worker Free) | https://lektor-edu.oilaviy-gazna.workers.dev |
| API + fallback app (Render Free, Singapore, Docker) | https://lektor-api-5uoj.onrender.com |
| Database (Neon Free, Singapore) | project damp-tooth-06693844, branch production, 317 items |
| Worker cron | pings `API_ORIGIN/api/ping` every 10 minutes (no DB touch) |
| API_ORIGIN in wrangler.jsonc / Pages _worker.js | https://lektor-api-5uoj.onrender.com (name `lektor-api` was taken) |
| Certificate | `lektor-edu.pages.dev`: WE1 (Google Trust Services) <- GTS Root R4 <- GlobalSign Root CA; `*.workers.dev`: Let's Encrypt Generation Y (older devices may reject it) |

Verified on the live stack:
- `/api/health` through the Worker -> db:true, engine=model, providers deepseek-chat, gemini-3.5-flash-lite;
- browser signup through the Worker -> `/app` (the redesigned home heading is "Your runs");
- `POST /api/attempts` -> 201 with the first item;
- full 25-answer run through the Worker: submit 200, overall 95, result page scored, 25 items;
- share -> 201, public result matches, revoke -> 204, public link then 404;
- manifest 200 (application/manifest+json), sw.js 200, icons 200;
- test users removed from Neon after each check (cascades remove attempts/shares).
- 2026-12-26: signup + attempt start through Pages and through the Worker mirror both passed (`live-check`), test
  users removed; CORS matrix: Pages 401, Worker 401, Render self 401, unknown origin 403; `lektor-edu.pages.dev`
  TLS chain authorised (TLS 1.3); Pages project deployment and SPA fallback routes verified.

Operational notes:
- Render blueprint service is named `lektor-api-5uoj` (the plain `lektor-api` name was unavailable); the
  first service was created in Frankfurt from the older commit, and a Blueprint sync cannot change region, so it
  was deleted and recreated in Singapore. If a future sync reports a region error, delete and recreate the service.
- Email is not required for signup/login. Without RESEND_API_KEY + a verified sender, password-reset mail is
  written to the container outbox and not delivered (the container is ephemeral, so it is effectively lost).
  Verify a sending domain in Resend and set MAIL_FROM + RESEND_API_KEY in Render to enable it.
- `WEB_ORIGIN` on Render stays the Worker origin; the API derives and allows the Pages origin from it, so state-changing
  calls from either host work. Set `PUBLIC_ORIGIN` if you use a custom domain.
- Free limits: Cloudflare Worker 100k requests/day; Render sleeps after 15 idle minutes (the cron keeps it
  warm within 750 instance-hours/month); Neon 100 CU-hours and 1 GB storage per project.

Live test scripts: `node tests/live-check.mjs` (browser signup/start, cleans up) and `node tests/live-run.mjs`
(full 25-question run with share/revoke, cleans up). They default to the canonical Pages host; pass
`LIVE_APP_URL` to test the Worker or Render mirror. Both clean up through `LIVE_DATABASE_URL` when the local
`.env` points at Docker Postgres (set it from `Z:\training\.lektor-env-neon` without printing it).

## Canonical Pages host (2026-12-26)

The primary URL is **https://lektor-edu.pages.dev** (Cloudflare Pages project `lektor-edu`). Pages serves the SPA
and its `_worker.js` proxies `/api/*` to Render. The Worker at workers.dev remains as a mirror, and the Render API
host still serves the SPA as a fallback.

- Why: `lektor-edu.pages.dev` presents `pages.dev <- WE1 (Google Trust Services) <- GTS Root R4 <- GlobalSign Root CA`,
  while `*.workers.dev` currently presents the Let's Encrypt Generation Y chain. Some older phones/trust stores
  reject the latter before the app can load; this is the root cause of the mobile certificate error.
- Canonical origin: `server/src/config.ts` computes the public origin from `PUBLIC_ORIGIN`, else
  `<worker>.pages.dev` when `WEB_ORIGIN` is `https://<worker>.<account>.workers.dev`, else `WEB_ORIGIN`.
  The API allows both the Worker mirror and the canonical origin for state-changing requests. Emailed
  verify/reset/result/share links use the canonical origin. `web/src/public-origin.ts` makes Result share links
  canonical when the SPA is opened from the workers.dev mirror.
- Source: `cloudflare/pages/_worker.js` (Pages advanced mode), `scripts/build-pages.mjs` (copies `web/dist` to
  `.pages-dist` and adds the worker), package scripts `pages:prepare`, `cf:pages:deploy`, `cf:deploy:all`.
- Live verification 2026-12-26: Pages TLS authorised (TLS 1.3), `/` and SPA routes 200, `/api/ping` proxied,
  signup + attempt start through Pages and Worker via `live-check`, test users removed; CORS allows Pages,
  Worker and Render self, rejects unknown origins. A local production-mode run confirmed the emailed link uses
  `https://lektor-edu.pages.dev/verify?...`.
- If an affected device still cannot open the Pages URL, use the Render host `https://lektor-api-5uoj.onrender.com/`;
  if that also fails, the device/network is the issue.

## Mobile TLS note and fallback host (2026-12-21)

- A phone's Chrome rejected `https://lektor-edu.oilaviy-gazna.workers.dev` with
  `NET::ERR_CERT_AUTHORITY_INVALID`. From the dev machine the certificate chain is valid and authorised:
  leaf `oilaviy-gazna.workers.dev` <- `YE1` (Let's Encrypt, Generation Y) <- `Root YE` <- `ISRG Root X2` <-
  `ISRG Root X1`; TLS 1.3. That Generation Y chain is the likely incompatibility (devices/trust stores predating
  it, or a TLS-intercepting proxy/antivirus on the phone).
- The Render API host uses a different chain: `onrender.com` <- `WE1` (Google Trust Services) <- `GTS Root R4`
  <- `GlobalSign Root CA`, which older clients trust. The API image now builds the SPA in a multi-stage Dockerfile
  and serves it from Express (`web/dist` + index fallback for non-API GETs); CORS also accepts the request's own
  origin. **Fallback URL: https://lektor-api-5uoj.onrender.com/** (same app, same Neon database).
- Verified after the Render redeploy: `/` returns the SPA (200 HTML), `/api/health` db:true, and
  `LIVE_APP_URL=https://lektor-api-5uoj.onrender.com node tests/live-check.mjs` completes signup + attempt start
  and removes its test user. Pushing main auto-deployed the service; use Render's Manual Deploy if it lags.
- If the phone also rejects the Render URL, the issue is the device/network rather than the host: check the
  phone's date/time, disable VPN/Private DNS/antivirus TLS inspection, try Wi-Fi vs mobile data, and tap the
  certificate details in the browser. A custom domain on Cloudflare is the long-term way to choose a different
  certificate chain for the primary URL.
- Diagnostics kept in `tests/tls-check.mjs` (chain) and `tests/spa-fallback-check.mjs` (local SPA fallback).

## UI redesign (web-balash) - live 2026-12-21

The web-balash audit and redesign is implemented and deployed: `replica/balash-audit.md`, `DESIGN.md`, after
screenshots in `replica/balash-audit/after/`. Verified with `live-check` after deploy (Worker version
33b92a10-bf65-40a7-8c16-b883b251a48f); the test user was removed from Neon. Follow-up nits (ripple, optimistic
admin/revoke, language radiogroup, dialog focus return, automatic dark theme, unused image removed) are in
build-log M23; re-deployed to the Worker and the Render fallback host.
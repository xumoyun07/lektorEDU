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
## Cloudflare plan (decided 2026-12-21)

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

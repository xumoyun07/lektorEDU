# Build log

One line per screen, plus what was harder than it looked. Dates are build days.

## M0 - stack proof (2026-12-12)

| screen | state | note |
| --- | --- | --- |
| S03 auth | done | sign up, sign in, sign out. Email verification is not built yet. |
| S06 home | done | attempts list, best score, the honesty notice, start button. |
| S12 item shell | done | all 19 types render through 8 payload views; recording, TTS for listening, word counts. |
| S21 result | done | gauge, 8 subscores, disclosure, share link, per-item review. |
| S25b public share | added | a screen the original does not have; replaces the institution portal. |

## What was harder than it looked

- **One transaction per answer.** The first version served the next item through a second pool
  connection while the answer transaction was still open. Under load that wedges: an idle-in-transaction
  backend held a row lock and every later request queued behind it. Fixed by passing the transaction
  client into the item picker, and by setting `idle_in_transaction_session_timeout` on the database.
- **Item types vs the enum.** The picker had a type list with `write_prompt` in it (a payload kind, not a
  type), so the tenth question tried to insert an enum value that does not exist. There is now a boot
  check that compares the type list with `enum_range(null::item_type)` and refuses to start on drift.
- **Origins.** The SPA is served on `127.0.0.1:5173`, cookies were set for `localhost:5173`, and the
  origin allowlist rejected `127.0.0.1` with a 403 that looked like a broken login. The allowlist now
  includes both spellings of loopback in development.
- **Vite root.** `--config web/vite.config.ts` still uses the process cwd as the project root, so the
  dev server returned 404 for every route until `root` was set explicitly to the config's folder.

## Known gaps (honest list)

- Writing and speaking are scored by a **local rubric**, not by a model: length, lexical variety,
  cohesion markers, sentence discipline, plus delivery for speaking. It is deterministic and offline,
  and it is the weakest part of the product. The LLM path is the next milestone.
- Listening items speak their sentence with the browser's speech synthesis, and the sentence travels in
  the item payload. Anyone reading the network tab can see it. Fine for a local practice tool, not fine
  for anything competitive.
- No email verification, no password reset, no delete-account screen, no admin panel, no certificate PDF,
  no PWA, no RU interface yet.
- Recording is audio per answer plus a camera preview; there is no session video and no 30-second snapshot.

## M1 - model grading and the admin panel (2026-12-12)

| piece | state | note |
| --- | --- | --- |
| Model grading | done | DeepSeek first, Gemini second, three retries each, then the offline rubric. Free-text items stay `pending` while the run is live and are graded at submit. |
| Verdict cache | done | `scoring_cache`, keyed on item + prompt version + answer text. The same words never cost twice. |
| Admin - items | partial | 39 items listed, publish and retire from the UI. Creating and editing still happens in the seed script. |
| Admin - attempts | partial | every run, its status, score and which engine graded it. No forced rescore yet. |
| Result screen | done | polls while `scoring`, then renders the score. |

### How the model path is proven without a key

`tests/llm-test.mjs` starts a stub on port 5599 that speaks the DeepSeek chat format, points the API at it
with `DEEPSEEK_BASE_URL`, and asserts ten things: the submit succeeds, the verdict is parsed into points,
the same answer costs one call and not two, the cache row is written, the model name is recorded, and a
dead provider retries three times then falls back to the offline rubric without failing the submit.

```
node node_modules/tsx/dist/cli.mjs tests/llm-test.mjs   # 10 passed
```

Two real bugs came out of this milestone: a Postgres parameter used both as an enum and as text
(`inconsistent types deduced for parameter $6`), and a flaky test that assumed an empty cache while
repeated runs reused identical answer text.
## M2 - the account lifecycle (2026-12-12)

| piece | state | note |
| --- | --- | --- |
| S04 verify | done | token mail, `/verify?token=`, a used link is rejected |
| S05 forgot / reset | done | always 202 (no account leak), one-hour single-use link, reset signs every device out |
| S24 settings | done | name, country, locale, password change, JSON export, password-confirmed delete |
| S28 admin | done | create a draft from a per-type template, publish, retire, and a rescore that re-runs the grader |
| Mail | partial | Resend when `RESEND_API_KEY` is set, otherwise a file outbox in `.data/outbox` whose link the UI shows |

### What this cost

- A stale API process kept port 5555 after a restart, so the new routes answered 404 and the test failed
  for the wrong reason. `Get-NetTCPConnection -LocalPort 5555 | Stop-Process` before every restart now.
- `tests/auth-test.mjs` covers 22 assertions: signup to verified, an unknown email still gets 202, the old
  password dies after a reset, export returns data, delete needs the password, admin create/publish works,
  a plain user gets 403 from admin routes, and a deleted account cannot sign in.

```
node tests/auth-test.mjs   # 22 passed
```
## M2.5 - the pre-test gate (2026-12-12)

| piece | state | note |
| --- | --- | --- |
| S14 setup | done | the rules in plain words, a real camera and microphone check with a live preview, an explicit consent box, then the run starts |

The `Start a practice run` button no longer creates an attempt straight away: it goes to `/start`, and the
attempt is created only after the candidate has seen the rules and ticked the box. A run interrupted by a
closed tab still resumes, because the 409 from the API sends them back to their open attempt.
## M3 - certificate, mail and Russian (2026-12-12)

| piece | state | note |
| --- | --- | --- |
| S23 certificate | done | print-ready page: name, overall, eight subscores, verification code, date, the honesty footer. The browser's print dialog makes the PDF. |
| Public certificate | done | `/s/:slug/certificate` renders the same document from the share link, so a code in a CV can be checked by anyone. |
| Result mail | done | sent after scoring with the score in the subject; share links send their own mail. Resend or the file outbox. |
| EN / RU | partial | a 60-key dictionary and a toggle in the top bar; the candidate loop (auth, home, setup, the item shell) is translated, result and admin are not. |

The certificate carries no photo. The reference product puts the ID photo on it, and we do not collect one, so
the verification code is the thing that makes it checkable. Saying that out loud on the document is cheaper
than pretending.
## M4 - Russian everywhere a candidate looks, and the diff (2026-12-12)

Result and settings joined the dictionary, and the top bar with them, so the whole candidate surface is EN or
RU: auth, home, setup, item shell, result, certificate link, settings, nav. The admin panel stays English
because only the owner reads it.

### The layout diff, and why its number is low

`imgdiff.py` compared the one public surface that exists - the marketing home - with the clone's sign-in
screen: 11.0 desktop, 10.7 mobile, both "different". That is correct and expected: theirs is a landing page,
ours is a form, and the clone has no landing page yet. Folding layout in at 20% drops the overall score from
83.3 to 68.8, which is the honest arithmetic for the two pictures that exist, not a verdict on the product UI.

The product screens of the original - item shell, result page, share dialog - cannot be captured without an
account, and creating one is not something this pack does. The help-centre page returned a Cloudflare bot
wall, so it was deleted rather than scored.

Full write-up: `replica/parity.md`.
## M5 - the five gaps (2026-12-12)

| piece | state | note |
| --- | --- | --- |
| S00 landing | done | `/` is now a public landing: hero with a real product screenshot, the two complaints, three steps, a feature table, five FAQ entries, a call to action, the disclaimer in the footer. No fake proof. |
| S25 help | done | 15 answers with a client-side search, plus a ticket form writing to `support_tickets` (new table, migration 002). |
| Sidebar | done | the app moved to `/app` behind a sidebar: runs, new run, help, settings, admin. Collapses to a scroll strip under 860px. |
| Still capture | done | a photo from the live preview, uploaded, stored with the answer, shown in the result review. |
| Scoring status | partial | a scoring state that says "ready in under a minute" instead of a 48 hour countdown. |

The landing alone moved the layout score from 11.0 to 31.0 desktop and 10.7 to 20.6 mobile, and the overall
number from 68.8 to 76.3. Feature parity walked from 83.3 to 88.9 as four `partial` rows closed.

`/api/support` is public and rate limited to five an hour per address; the ticket lands in the admin panel's
table, which still has no screen of its own - it is visible through the API only.

## M6 - retention, tickets, bilingual landing (2026-12-12)

| piece | state | note |
| --- | --- | --- |
| Retention job | done | every 6 hours: deletes recordings older than 30 days, expired sessions, spent tokens, and closes runs abandoned for a week. Idempotent, and a plain user cannot trigger it. |
| Admin: support | done | a third tab listing tickets, with a "run retention now" button that prints what it removed. |
| Landing | done | English and Russian, one copy file per language, no duplicated markup. |

`tests/retention-test.mjs`: 7 assertions - a 90 day old file is deleted, a fresh one survives, the byte count
is reported, a second run deletes nothing, and a non-admin gets 403.

```
node tests/retention-test.mjs   # 7 passed
```

The scoring engine now announces itself at boot: `[scoring] model grading on` or `offline rubric (no model
key configured)`, so there is no guessing about which path a result took.
## M7 - the scoring switch (2026-12-12)

| piece | state | note |
| --- | --- | --- |
| SCORING_MODE | done | auto / model / rubric. `model` exits at boot without a key, so a downgrade cannot be silent. |
| Health | done | `/api/health` returns engine, mode, providers and fallback. |
| Admin pill | done | the header shows what will grade the next free-text answer. |
| Live probe | done | `tests/live-llm.mjs` runs the real provider and the cache, six assertions. Without a key it exits 2 with a sentence, not a stack trace. |
| Cost | done | per-call token usage priced from `LLM_PRICE_IN` / `LLM_PRICE_OUT`. |

Not done and not pretendable: the live probe has never run against a real provider, because there is no
key on this machine. `tests/llm-test.mjs` proves the plumbing - parsing, retries, cache, fallback - and
cannot prove the model's judgement.
## M8 - the key arrived, and the model path is real (2026-12-12)

`tests/live-llm.mjs`, against the real provider:

```
ok   a verdict came back: 10/10 from gemini-3.5-flash-lite
ok   first call took 1193 ms
ok   the second identical call returned a verdict
ok   the second call was served from cache: gemini-3.5-flash-lite (cached)
ok   cache hit took 2 ms
ok   the same answer got the same number twice
ok   scoring_cache holds 100 verdicts
7 passed, 0 failed
```

Database after the suite: **30 attempts** scored by `lektor-llm+rubric`, **210 answers** graded by the model,
100 cached verdicts. The whole suite - smoke, auth, retention, stub - still green with the model in the loop.

What the live run cost me in assumptions: DeepSeek 402 (no balance), two Gemini model names retired, the
`flash-latest` alias timing out past 60 s. All three are now handled in code: provider parking, configurable
timeout, and a default that was measured rather than guessed.
### DeepSeek, an hour later

The account was topped up, so the 402 is gone:

```
GET /user/balance -> 200, is_available true, total_balance 4.36 USD
POST /chat/completions -> 200 in 173 ms
served by model: deepseek-flash (the deepseek-chat alias resolves there)
tokens: 114 in, 39 out, 153 total
```

After restarting the API (parking is per process) DeepSeek is primary again and the live probe reports it:
9/10 in 634 ms, cache hit in 2 ms, seven assertions green. A full smoke attempt through the app also passed,
with 10 model-graded answers and a 120 overall.

Cost: the balance read 4.36 USD before the run and 4.36 USD after. At two decimal places an attempt does
not move it, which is the honest way of saying it costs well under a cent.
## M9 - strict mode (2026-12-12)

`SCORING_MODE=model`. Both sides proven:

```
# with the key
[scoring] engine=model mode=model providers=deepseek-chat,gemini-3.5-flash-lite
{"ok":true,"db":true,"scoring":{"mode":"model","engine":"model","parked":[]...}}

# without it, from a directory with no .env
[scoring] SCORING_MODE=model but no provider key is set. Add DEEPSEEK_API_KEY or set SCORING_MODE=auto.
exit code: 1
```

The check happens before `app.listen`, so a missing key means the process never opens a port. Every suite was
re-run with the switch on: smoke 20, auth 22, retention 7, stub 10, live 7 - all green, tsc 0, build 349 KB.

A testing trap worth writing down: in PowerShell `$env:X=''` **removes** the variable, so `.env` fills it back
and a no-key test silently tests nothing. The honest way to prove the guard is to run from a directory with
no `.env` at all, which is what the output above does.
## M10 - 31-skill UI audit (2026-12-21)

Every skill from `Z:\AUC Platform\.claude\skills` was read in full and applied to the project separately;
31 reports in `replica/ui-audit/`, one per skill, plus `SUMMARY.md`.

Fixed from the findings:
- `/api/dev/outbox` gated (was open, returned live reset links).
- six December payload kinds (`yes_no`, `fill_letters`, `c_test`, `highlight_passage`, `interactive_write`,
  `audio_dialogue`) now render and score - they were 263 of 310 published items rendering blank.
- fonts really load (fontsource), focus ring, contrast tokens, reduced-motion, transform progress bar,
  result reveal, 150ms question bridge, honest indeterminate scoring bar.
- overflow fixes (admin buttons were clipped), hero aspect ratio, responsive certificate, touch targets,
  safe-area, hover gating, recorder double-stop/time-cap/mp4 fallback/Try again.
- truthful copy about what is recorded, language switch for signed-out visitors, html lang, localised dates.

Suites after: tsc 0, smoke 20, auth 22, retention 7, llm stub 10, new-kinds 12 - all green; build 356.9 KB.
## M11 - audit follow-up, items 1 and 2 (2026-12-21)

1. Truth about recording:
   - the result review now plays back every stored spoken answer (`<audio controls>` from /api/media/<key>);
     the home notice "recorded so you can review them" is now literally true;
   - the server accepts the recording key either top-level or inside response (older clients);
   - result pill says "215 of 250 points"; settings "saved" clears after 4 s;
   - mailer no longer prints live verification/reset links to stdout, only that they were written to the outbox.
2. i18n to the end:
   - Verify, Forgot/Reset, Share, Certificate, Help (all 15 articles), Item labels and Recorder labels translated EN/RU;
   - dates use ru-RU/en-GB on Home, Share and Certificate;
   - language button now shows the target language endonym ("Русский"/"English") and `?lang=en|ru` is honoured;
   - Help article "Can I delete a shared link?" made true: share POST/result now return the share id and the result
     page has a Revoke link button (DELETE /api/shares/:id); smoke asserts the dead link returns 404;
   - Russian plural for word counters (слово/слова/слов); verify failure no longer renders a raw key.

Suites: tsc 0, smoke 20+ (with revoke and audio-key assertions), build 372.4 KB (114.5 KB gzip).
## M12 - audit follow-up, item 3 (2026-12-21)

- Motion tokens: --ease-out, --dur-hover, --dur-question, --dur-result; CSS literal curves replaced.
- Press feedback: .btn:active translateY(1px) scale(0.98); .option:active scale(0.98); both neutralised under
  prefers-reduced-motion.
- Item options are now role=radiogroup with role=radio, aria-checked, roving tabindex and arrow/Home/End keys.
- Auth tabs and Admin tabs are real tabs: ids, aria-controls, tabpanels with aria-labelledby, arrow keys
  (fixed the handler to move from the focused tab, not from stale state).
- Admin: client-side filter (text + status) with a visible count; toast for action results (4.5 s).
- PWA: manifest.webmanifest, 4 PNG icons generated from the favicon geometry (192/512/maskable/apple-touch),
  service worker (shell cache, API never cached), registration in production builds only, offline
  navigation falls back to the cached shell, first-load chunks are added to the cache after ready.
  Verified: SW active and controlling; cached JS asset served offline via SW fetch (200, 366 KB); manifest
  with 3 icons served. NOT verified: a full offline reload of the built app in Chromium still shows an
  empty body in the harness - the offline shell is partial for now.
- Mobile baseline: -webkit-text-size-adjust, touch-action, user-select none on controls, overscroll contain.

Checks: tsc 0; smoke, auth 22, retention 7, new-kinds 12, pwa-a11y 10 - green; build 375.9 KB (115.7 gzip).
## M13 - audit follow-up, item 4 (2026-12-21)

- Submit is now one atomic claim: `update attempts set status='scoring' where ... and status in ('in_progress','failed')`.
  A second concurrent submit gets 202 {scoring:true} instead of grading the same answers twice; a failed run can be
  retried. Grading and scoring are wrapped in try/catch: an exception sets the run 'failed' and returns 503
  {scoring_failed, retry:true}; the result page shows a retry button, polls 45 times (90 s) and then offers
  'Check again' instead of spinning forever.
- Migration 003: partial unique index attempts_one_in_progress_per_user on (user_id) where status='in_progress'.
  Creation catches 23505 and answers 409 with the winning attempt id.
- Skeletons: Share and Certificate render the loaded layout in grey (`.skeleton`, shimmer, off under
  reduced-motion); Result loading card has the final height; Home shows two skeleton rows while runs load.
- CLS re-measured on throttled mobile (Slow 4G, CPU x4, cache off): / 0.000, /login 0.000, /help 0.000,
  /s/:slug 0.088 (was 0.114), /s/:slug/certificate 0.000 (was 0.171), /result 0.001, /app 0.099 (was 0.121).
- DESIGN.md written (tokens, type, motion, interaction, components, voice).
- BrandMark SVG shared by header, landing, share and certificate; favicon.svg redrawn to the same geometry;
  scene placeholder images labelled 'Illustration of a scene'.

Suites: tsc 0; smoke, auth 22, retention 7, new-kinds 12, llm-stub 10, robustness 7 - all green; build 378.96 KB
(116.4 KB gzip).
## M14 - offline shell works (2026-12-21)

Root cause of the empty offline page: Vite serves assets with `Vary: Origin` and module scripts send
an Origin header, so `caches.match(request)` missed even though the entry was in the cache. The service
worker now uses `caches.match(request, { ignoreVary: true })` for same-origin static assets and for the
navigation fallback. Verified with the preview server killed (not emulated): reload shows the cached
landing page ("lektor EDU ... Find out where your English actually is...").

The debug instrumentation was removed; `web/public/sw.debug-original.js` and the sw-debug test scripts are gone.
## M15 - deploy preflight (2026-12-21)

- Added Terms, Privacy and Cookies pages (/legal/:page) with links from the landing and help footers;
  listed processors (DeepSeek, Google Gemini, Resend, host), retention and data rights.
- Wrote replica/deploy.md with the preflight table, blockers and the exact env vars / steps once accounts exist.
- Moved tests/original.mjs to replica/tools/ (research-only, not shipped).
- Feature matrix: written-answer scoring promoted to yes (live model path verified); spoken stays partial.
- Preflight: tsc 0, all suites pass, build passes, parity 90.1 (25/26 must), sweep fails on 9 mandatory
  disclaimer strings only (decision needed), no live deployment yet.
## M16 - Cloudflare deployment prep (2026-12-21)

Decided: Cloudflare hosts everything in one Worker. Static SPA via Workers Static Assets
(`not_found_handling: single-page-application`), `/api/*` forwarded to the existing Express API running in a
Cloudflare Container (Durable Object, `basic` instance, sleeps after 5 min idle). Cloudflare has no managed
Postgres, so the database stays external (Neon free); uploads move to R2 because container disks are ephemeral.
Requires the Workers Paid plan ($5/month) - Containers are not on the free plan.

- `server/src/storage.ts`: STORAGE=local|r2; put/get/list/delete via R2 S3 API (aws4fetch). Uploads, /api/media
  and the retention job now go through it. Local mode unchanged; all suites still pass.
- `cloudflare/worker/src/index.ts`, `wrangler.jsonc`, `Dockerfile`, `.dockerignore`; `wrangler` dev dependency;
  scripts `cf:deploy`, `cf:dev`, `cf:whoami`.
- Built the Docker image and ran it against the local database: /api/health returns ok with db:true.
- Not done: account login, R2 bucket (the R2 path has not been exercised against a real bucket), production
  Postgres, custom domain, secrets, deploy.
## M17 - free hosting switch (2026-12-21)

User chose free hosting, so Cloudflare Containers (Workers Paid) were dropped. Free topology:
Cloudflare Worker Free (static SPA + /api proxy + 10-minute cron keep-warm) -> Render Free web service
(Docker image, Express API) -> Neon Free Postgres, media in R2 Free.

- Worker rewritten as a proxy (no containers); wrangler.jsonc now assets + API_ORIGIN + cron, no paid features.
- render.yaml blueprint for the free Docker web service.
- API: trust proxy = 1 so per-visitor rate limits work behind the Worker; X-Forwarded-For set by the Worker.
- Verified locally: wrangler dev with built SPA; signup, cookie across reload and POST /api/attempts (201)
  through the Worker; dry-run deploy exits 0; Docker image health ok; smoke/auth/robustness green.
- Not verified: real Cloudflare/Render/Neon/R2 deploys (needs the accounts).
## M18 - first live deploy and card-free storage (2026-12-21)

- Cloudflare OAuth was already present on the machine; user only needed `node node_modules/wrangler/bin/wrangler.js`
  (npx.ps1 is blocked by the PowerShell execution policy).
- Deployed Worker `lektor-edu` live: https://lektor-edu.oilaviy-gazna.workers.dev (27 assets, cron */10).
- R2 may require a payment method, so recording storage got a third backend: STORAGE=db (Postgres
  `media_objects` bytea) via migration 004 + schema.sql. Verified upload -> /api/media roundtrip (200, image/png,
  identical bytes), missing key 404.
- Added /api/ping (no database) and pointed the Worker cron and Render health check at it, so the keep-warm
  does not burn Neon's free CU-hours. /api/health still checks Postgres.
- render.yaml: STORAGE=db, healthCheckPath=/api/ping, R2 env keys removed (optional later).
- Also fixed the /api/media route to actually use the storage abstraction (the earlier replacement had not
  matched; only local disk mode was working).
- Local checks: tsc 0; smoke, auth 22, retention 7, robustness 7 green; worker redeployed.
## M19 - Neon database linked and seeded (2026-12-21)

- Neon CLI installed (9.22.2); OAuth already approved; ran `neon init -y --no-agent-setup --org-id
  org-damp-truth-38561495 --project-id damp-tooth-06693844`; AI_AGENT=deepseek-harness for attribution because
  Neon's `--agent` list has no DeepSeek Harness.
- Linked project lektorEDU (branch production, region ap-southeast-1); .env populated with pooled and direct
  URLs; neon.ts + @neon/config + @neon/env added.
- Applied schema to Neon and seeded the full bank: exported all 317 local items into
  server/src/seed-bank.json (seed.ts previously inserted only 39), added scripts/apply-schema.mjs +
  npm run db:schema.
- Verified auth/health against Neon; removed the 4 temporary test users.
- Installed neon and neon-postgres skills into ~/.dsh/skills (Neon agent setup does not support DSH; no MCP).
- Render region moved to singapore to match the Neon project.
## M20 - live on Cloudflare Worker + Render + Neon (2026-12-21)

- Render Blueprint sync at 0c2e5ff succeeded after the Frankfurt service (created by the failed first sync) was
  deleted; the new service is `lektor-api-5uoj` in Singapore. First failure cause: DATABASE_URL was left empty.
- Updated API_ORIGIN to https://lektor-api-5uoj.onrender.com and redeployed the Worker.
- Live verified: health db:true / engine=model; browser signup -> /app; POST /api/attempts 201; full 25-answer
  run scored 95 with result, share, public match, revoke 204 -> 404; PWA manifest/sw/icons 200. Test users removed.
- Added tests/live-check.mjs and tests/live-run.mjs for repeating the live verification.
## M21 - full web-balash audit and redesign (2026-12-21)

- Installed the web-balash design-system skill (`~/.dsh/skills/web-balash-design-system`); wrote
  `replica/balash-audit.md` from live before screenshots and a full rule/screen pass.
- Reworked tokens/components: one accent, flat cards, 400/600 UI + serif display, radii 8/12/18, neutral
  notices, blue focus, score scale, password checklist, icons, bottom nav, modal, spinner, left-to-right shimmer.
- Rewrote landing, auth, home, result, share, certificate, settings, setup and adjusted verify/password/help/admin.
- Restored `.env` to the local Docker Postgres after tests showed the Neon env made spawned helpers target
  production; the Neon snapshot stays at `Z:\training\.lektor-env-neon` and in Render.
- Tests: tsc 0; smoke, auth 22, retention 7, new-kinds 12, robustness 7, llm-stub 10, pwa-a11y 15/15; build
  395.29 KB (120.45 gzip). Live deploy verified with live-check; test user removed. After screenshots incl. blur
  checks are in `replica/balash-audit/after/`.
## M22 - mobile certificate failure and Render fallback host (2026-12-21)

- A phone's Chrome rejected the workers.dev URL with NET::ERR_CERT_AUTHORITY_INVALID. Node TLS check: worker
  chain is Let's Encrypt Generation Y (YE1 <- Root YE <- ISRG Root X2 <- ISRG Root X1), valid; onrender chain is
  Google Trust Services (WE1 <- GTS Root R4 <- GlobalSign Root CA), trusted by older clients.
- Express now serves web/dist and falls back to index.html for non-API GET routes; CORS also accepts the
  request's own origin. Multi-stage Dockerfile builds the SPA, prunes dev deps and serves both.
- Render auto-deployed 197f081: https://lektor-api-5uoj.onrender.com/ returns the SPA; /api/health db:true;
  live-check through the fallback completed signup + attempt start and removed its test user.
- Tests: tests/tls-check.mjs (chain) and tests/spa-fallback-check.mjs (local SPA fallback).
## M23 - remaining nits closed (2026-12-21)

- Ripple: global pointerdown listener in main.tsx; currentColor circle, 600ms quart-out; removed on animationend
  (900ms fallback); skipped under reduced-motion. .btn got position:relative/overflow:hidden.
- Optimistic UI: Admin publish/retire flips immediately, rolls back on failed PATCH (tested with forced 500);
  Result revoke clears immediately and restores with result.revokeError when DELETE fails.
- Settings language select replaced by a 2-option radiogroup with arrow/Home/End keys and roving tabindex.
- Delete dialog returns focus to its opener on Escape/Cancel/X/backdrop.
- Automatic dark theme via prefers-color-scheme: dark tokens, dark surfaces, accent/on-accent contrast checks
  (all >= 7.6:1), print resets to light, color-scheme meta light dark, brand mark uses --brand. No manual toggle.
- Removed unused web/public/img/product-result.png and obsolete tests/hero.mjs.
- New tests/nits-check.mjs (11/11) and dark screenshots in replica/balash-audit/after/.
- Verified: tsc 0; smoke, auth 22, retention 7, new-kinds 12, robustness 7, llm-stub 10, pwa-a11y 15/15,
  nits 11/11; build 397.07 KB (121.14 gzip).
## M24 - canonical Cloudflare Pages host with a compatible certificate (2026-12-26)

- Problem: `*.workers.dev` presents Let's Encrypt Generation Y (YE1 -> Root YE -> ISRG Root X2 -> ISRG Root X1);
  some older phones/trust stores reject it before the app loads. `pages.dev` and `onrender.com` use Google Trust
  Services -> GTS Root R4 -> GlobalSign Root CA, a chain older clients accept.
- Added Pages project `lektor-edu` at https://lektor-edu.pages.dev. `cloudflare/pages/_worker.js` serves the SPA
  with an index.html fallback for client routes and proxies `/api/*` to the Render API; `scripts/build-pages.mjs`
  builds `.pages-dist` by copying `web/dist` and adding the worker. The Workers mirror never ships `_worker.js`.
- Server: canonical origin is `PUBLIC_ORIGIN` or the `<worker>.pages.dev` twin of a workers.dev `WEB_ORIGIN`.
  CORS allows the Worker mirror, its Pages twin and the canonical origin; verify/reset/result/share email links use
  the canonical origin. Client Result share links use `web/src/public-origin.ts` for the same canonicalization.
- Verification: local Pages dev full signup/session/SPA routes through a local API; local production-mode API
  tested CORS (Pages 401, Worker 401, evil 403) and generated a Pages-hosted verification link. tsc 0; smoke,
  auth 22, retention 7, new-kinds 12, robustness 7, llm-stub 10, UI and nits checks green; build 397.18 KB
  (121.22 KB gzip).
- Live: Pages certificate accepted (TLS 1.3), `/` and SPA routes 200, `/api/ping` 200; Pages `live-check` and
  Worker-mirror `live-check` both completed signup + attempt start and removed their Neon test users; CORS
  matrix corrected after Render auto-deployed. Worker mirror redeployed (version
  03527d4f-8d1c-4aef-a631-8e504111e11f) with the canonical share links.
- Refs: cfcc60d; deploy notes updated with the Pages topology and commands; `cf:pages:deploy`, `cf:deploy:all`
  added; live scripts default to Pages and accept `LIVE_APP_URL`.

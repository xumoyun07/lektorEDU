# lektor EDU

A free, self-administered English test: 25 adaptive questions across the 19 item types of the
reference format, a score from 10 to 160 with eight subscores, and a public link you can share.
No paywall, no proctoring, no sign-up wall for the practice run you already paid nothing for.

Live: https://lektor-edu.pages.dev · Mirrors: https://lektor-edu.oilaviy-gazna.workers.dev (workers.dev, older phones may reject its certificate) and https://lektor-api-5uoj.onrender.com/ · Design system: `DESIGN.md` · UI audit: `replica/balash-audit.md` · Deploy notes: `replica/deploy.md`

Built as a clean-room clone of the *flow*, never the content: the item bank is ours, the brand is
ours, and the result says out loud that it is practice, not a certificate.

## Run it locally

```bash
npm install
npm run db:up        # Postgres 16 in Docker on localhost:55432
npm run db:migrate   # replica/schema.sql -> 13 tables (destructive: dev only)
npm run db:seed      # 317 published items across all 19 types (from server/src/seed-bank.json)
npm run db:schema    # apply schema.sql to a fresh database without dropping anything
npm run api          # API on http://localhost:5555
npm run web          # SPA on http://127.0.0.1:5173
```

Then open http://127.0.0.1:5173, create an account and start a run.

Checks:

```bash
npm run check                              # tsc, no emit
node tests/smoke.mjs                       # full API round trip, 20 assertions
node tests/fixture.mjs                     # a demo user with a scored attempt
node tests/shots.mjs <email> <pass> <id> <slug>   # Playwright screenshots
```

## What is in the box

| part | what it does |
| --- | --- |
| `server/` | Express 5 API: sessions, adaptive item serving, scoring, sharing |
| `web/` | React 19 SPA: auth, home, the item shell, the result page, the public share page |
| `replica/` | recon map, feature matrix, architecture, schema, decisions, build log |
| `tests/` | API smoke test, demo fixture, Playwright screenshot run |

Stack: React 19 + Vite + TypeScript, Express 5, Postgres 16 (Docker), plain SQL, scrypt password
hashing, httpOnly session cookies. No framework magic, no ORM, no vendor lock.

## How the scoring works

Objective items are scored against the answer key, with case and whitespace normalised and a
Levenshtein tolerance of one character per word for typed answers. Written and spoken answers go
through a local rubric (length, lexical variety, cohesion markers, sentence discipline; delivery for
speaking when the browser hands us a transcript).

Four individual subscores are averaged and rounded to five to produce the overall; each integrated
subscore is the mean of its pair. **That arithmetic is a database constraint**, not a comment:

```sql
constraint overall_is_the_rounded_mean check (
  overall = (round((((reading + writing + speaking + listening)::numeric) / 4) / 5) * 5)::smallint
)
```

## Grading with a model

Three modes, set with `SCORING_MODE` in `.env`:

| mode | behaviour |
| --- | --- |
| `auto` | a model when a key is present, the offline rubric otherwise |
| `model` (**the default here since the key landed**) | refuses to start without a key, so a silent downgrade cannot happen |
| `rubric` | never calls out. For offline work and reproducible tests |

`GET /api/health` reports which engine will grade (engine, mode, providers), and the admin header shows it as a pill.

Live probe of the real provider, once a key is in `.env`:

```bash
node node_modules/tsx/dist/cli.mjs tests/live-llm.mjs
```

It grades one answer, grades it again to prove the cache, and prints latency for both.

## Model providers

Order comes from `LLM_PROVIDERS` (default `deepseek,gemini`). A provider that answers 401, 402 or 403 is
**parked for the life of the process** instead of being retried on every answer, and `/api/health` lists it
under `parked`.

Model names matter more than they should, because providers retire them:

| model | state on 2026-12-12 |
| --- | --- |
| `deepseek-chat` | 402 at first (no balance), topped up the same day: now the primary, 170-640 ms, ~153 tokens per answer |
| `gemini-2.0-flash` | retired, 404 |
| `gemini-2.5-flash` | 404 for new keys, "no longer available to new users" |
| `gemini-flash-latest` | answers, but took longer than 60 s on a 300-word prompt |
| `gemini-3.5-flash-lite` | the fallback: ~0.9-1.2 s per answer, valid JSON |

`LLM_TIMEOUT_MS` (default 45000) caps a single call.

## Model providers

With no key, writing and speaking are graded by the offline rubric. With one, they go to a model:

```bash
# in .env
DEEPSEEK_API_KEY=...        # first choice
GEMINI_API_KEY=...          # used if DeepSeek fails three times
```

Free-text items stay `pending` while the run is live and are graded at submit, three at a time. Every
verdict is cached in `scoring_cache` against the item, the prompt version and the answer text, so the
same words never cost twice. If every provider fails, the submit still completes on the offline rubric.

Prove the path with no key at all: `node node_modules/tsx/dist/cli.mjs tests/llm-test.mjs` starts a stub
provider and runs ten assertions.

## Admin

```bash
node node_modules/tsx/dist/cli.mjs server/src/promote.ts you@example.com
```

Then `/admin` lists the item bank with publish and retire, and every attempt with its status, score and
which engine graded it.

## Certificate and languages

`/certificate/:id` is a print-ready page: name, overall, eight subscores, the verification code and the
honesty footer. The browser's print dialog makes the PDF. Once a result is shared, the same document is
at `/s/:slug/certificate`, so the code can be checked by anyone holding the link.

The interface is English and Russian: the RU button in the top bar switches the candidate loop (auth,
home, setup, the item shell). The choice is stored on the account as `locale`.

## Housekeeping

`server/src/retention.ts` runs every six hours: recordings older than 30 days go, expired sessions and
spent tokens go, and a run abandoned for a week is closed as `failed` instead of hanging in progress.
The admin panel can run it on demand and prints what it removed.

Support tickets from the help centre land in `support_tickets` and appear in the admin panel's third tab.

## Honest limits

- Writing and speaking are scored by a deterministic local rubric, not by a language model. It is the
  weakest part of the product and it is next on the list.
- Listening items are spoken by the browser's speech synthesis and the sentence travels in the payload.
- No email verification, password reset, admin panel, certificate PDF or Russian interface yet.
- Recording is per-answer audio with a live camera preview; there is no session video.

See `replica/build-log.md` for the full list, and `replica/recon.md` for the map this was built from.
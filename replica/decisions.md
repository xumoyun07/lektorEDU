# Decisions: lektor EDU

Locked 2026-12-12 from the 52-question intake. D-numbers are cited by
`architecture.md`, `features.csv` and every later step.

## Product

| # | decision |
| --- | --- |
| D01 | For the owner themself. Personal project, not a business. |
| D02 | The job: know your level and watch it move, without a $200 test or a trip to a test centre. |
| D03 | Name: **lektor EDU**. Wordmark `lektor`, tag `EDU`. |
| D04 | UI in English, Russian as the second language. Item content is English only. |
| D05 | Free, no proctoring, unlimited attempts. The differentiator is honesty and access, not certification. |
| D06 | No DET account, so the 27 screens come from the help centre and public pages; `states seen` fills in during the build. |

## Scope

| # | decision |
| --- | --- |
| D07 | Full scope, not a slice: every screen in `recon.md`. |
| D08 | Everything free. No plans, no checkout, no paywall. |
| D09 | All 19 question types in the first build. |
| D10 | Our own item bank, LLM-drafted and hand-edited, CEFR-labelled A2-C1, 12 items per type to start (228). |
| D11 | 25 items per attempt, 15-20 minutes, adaptive by one rule: correct raises difficulty by 1, wrong lowers it by 1. |
| D12 | Full admin: item CRUD, publish, attempt list, rescore queue. |
| D13 | No mobile app now; later React Native, so the domain logic stays in shared TypeScript packages. |
| D20 | Responsive web (iPhone Safari, Chrome Android), installable as a PWA with an offline shell. |
| D46 | No App Store or Play listing this round. |
| D52 | Never building: desktop client, room and ear scans, human proctoring, institution portal, multi-language help centre. |

## Stack

| # | decision | why |
| --- | --- | --- |
| D13 | React 19 + Vite + TypeScript SPA | as chosen; ports to React Native later |
| D14 | Postgres in Docker locally, Postgres in production | one database, same engine both sides |
| D15 | Auth.js through `@auth/express`: email+password (argon2) and Google OAuth | NextAuth's core runs on a plain Express server; a SPA needs an API anyway |
| D16 | Cloudflare R2 for audio, photos, snapshots, PDF | S3 API, 10 GB free, no egress |
| D17 | `MediaRecorder` (webm/opus) + `getUserMedia`, 90 s cap per answer, own player | no native dependencies |
| D21 | PostHog Cloud free | funnel signup -> attempt -> result -> share |
| D22 | Sentry free; nothing bespoke | |

## Content and scoring

| # | decision |
| --- | --- |
| D23 | Objective types scored by answer key, normalised: case, whitespace, Levenshtein <= 1 for short answers. |
| D24 | Writing scored by LLM on a rubric (task response, grammar, vocabulary, cohesion), 0-10 each. DeepSeek first, Gemini as fallback. Prompt versioned, result cached. |
| D25 | Speech: Whisper transcription, then the same rubric, plus WPM, pause count and filler ratio from the audio. |
| D26 | 10-160: four individual subscores averaged and rounded to 5 is the overall; four integrated subscores are the averages of their pairs. Always labelled **estimate**. |
| D27 | LLM budget <= $0.05 per attempt, cached, 10 attempts/hour per user, queue beyond that. |
| D28 | Items are immutable per version; old attempts stay on the version they used. |
| D30 | Three retries, then status `scoring_pending` and the attempt joins the admin queue. |

## Supervision and data

| # | decision |
| --- | --- |
| D31 | Visible, honest supervision only: camera on, snapshot every 30 s, everything recorded and visible to the user. No hidden checks, no bans. |
| D32 | Result page states: *This run was self-administered. Camera was on and recorded. This is not a proctored certification.* |
| D33 | Practice recordings kept 30 days, deleted from settings on demand. |
| D34 | Stored: email, name, country, answer audio and photos. No passport, no geolocation. Export and delete must work. |
| D35 | Footer and Terms: *Not affiliated with, endorsed by, or connected to Duolingo.* |

## Money

| # | decision |
| --- | --- |
| D36-40 | No payments at all. No provider, no prices, no refunds. Every row in the payments area of `features.csv` is `skip`. |

## Brand and launch

| # | decision |
| --- | --- |
| D41 | Deep blue + warm accent + neutral grey, no green anywhere. AA floor, checked with `contrast.py`. |
| D42 | Inter (UI) and Source Serif 4 (result headings), self-hosted via fontsource. |
| D43 | Monogram SVG now, a proper logo brief later. |
| D44 | Terms, Privacy, Cookie drafts written here; a lawyer reviews before anything public. |
| D45 | Domain: undecided, picked at deploy time. |

## Process

| # | decision |
| --- | --- |
| D47 | architect -> design -> build -> backend -> test -> diff -> brand -> launch -> deploy. |
| D48 | First working thing: a new user signs up, answers 25 items, gets a 10-160 score with 8 subscores, and shares it by public link, on the real database. |
| D49 | Playwright e2e on signup->attempt->result, sharing, and retake, plus an API smoke suite. |
| D50 | Done means every state in `features.csv`, keyboard accessible, no S1-S2 bug. |
| D51 | Full web clone, no date promised. |

## Contradictions found and how they were settled

| conflict | why it bites | resolution |
| --- | --- | --- |
| InfinityFree (#18) vs Postgres (#14) and Node (#15) | InfinityFree is shared PHP hosting: MySQL only, no Node, no Postgres, no long-running API, no outbound LLM calls at any sane rate | InfinityFree, if used at all, hosts the **static SPA** only. The API and Postgres live elsewhere on free tiers: Render free web service + Neon free Postgres. Cross-origin SPA + API with credentials, CORS allowlist. |
| Auth.js (#15) vs a Vite SPA (#13) | NextAuth is a Next.js package; a SPA has no server | Use `@auth/core` with `@auth/express` on the API. Same providers, same database adapter, no Next.js. |
| 19 item types x 12 items = 228 items (#9, #10) | generating and reviewing 228 items is most of the calendar time | Items are generated in batches per type with a prompt template, reviewed in the admin panel, and the bank is seeded type-short so one attempt still shows 6-7 types |
| LLM keys in a static host (#24, #25) | keys in a browser bundle are public | All model calls happen on the API. The SPA never sees a key. |
| No payments, but `features.csv` says payments are must (#8) | 3 must-haves would be scored as failures forever | Those rows become `skip` with the reason *free product, no billing*. `parity.py` drops skip rows from the score. |
## Amendment, 2026-12-12: the hosting constraint is gone

The owner said: do not design around the host, build the best version, keep it local for now.

- The InfinityFree compromise is dropped. There is no host to fit: the app runs as a local Docker
  Postgres plus two Node processes, and every choice is made for quality rather than for a free tier.
- D18 (host) becomes *undecided by design*. When it ships, the same artefacts go anywhere that runs
  Node and Postgres; nothing in the code assumes a platform.
- The cross-origin workaround stays only because the SPA and the API are separate processes in
  development. In production both can sit behind one origin, which is the simpler setup.

## Amendment, 2026-12-12: scoring has an explicit mode

D24 said a model grades free text and the rubric is the fallback. That is now a switch, not an implicit
behaviour:

- `SCORING_MODE=auto` - model when a key exists, rubric otherwise.
- `SCORING_MODE=model` - the API refuses to start without a key. This is the setting for a machine that
  must never silently degrade.
- `SCORING_MODE=rubric` - never calls out, for offline work and tests.

`/api/health` and the admin header name the engine, so any result can be traced to what scored it.
Per-call token usage is priced from `LLM_PRICE_IN` / `LLM_PRICE_OUT` per million tokens, which makes D27's
five cents per attempt measurable rather than aspirational.
## Amendment, 2026-12-12: providers, measured instead of assumed

The first live run with real keys found three things the plan had assumed away:

- DeepSeek takes the key and answers **402**: the account has no balance. A provider that cannot bill
  cannot grade, so it is parked per process rather than retried on every answer.
- Two Gemini model names are gone (`2.0-flash`, `2.5-flash` for new keys), and the `flash-latest` alias
  answered slower than the 60 s probe allowed. `gemini-3.5-flash-lite` answers in about a second.
- The same answer written twice can score 9/10 on one model and 10/10 on another. The rubric does not
  make grading objective, it makes it consistent *per model*. That is why the cache is keyed on the
  answer text and the prompt version: a retake of the same words gets the same number.

`LLM_PROVIDERS`, `LLM_TIMEOUT_MS` and the parked set exist because of this run, not before it.
## Amendment, 2026-12-12: strict by default

`SCORING_MODE=model` is now the setting on this machine. A missing key is a startup failure, not a quiet
downgrade to the offline rubric. The rubric remains the runtime fallback when a provider dies mid-request,
which is a different situation: the answer still gets a score, and `scores.model` records which engine
produced it so nothing is ambiguous afterwards.

# Architecture: lektor EDU

Reads `recon.md`, `features.csv`, `decisions.md`. Every choice cites its D-number.

## Stack, one line each

| layer | choice | why |
| --- | --- | --- |
| web | React 19 + Vite + TypeScript SPA | as asked (D13); the same components port to React Native later |
| styling | Tailwind v4 with tokens from `replica-design` | tokens, not hex, in every component |
| routing | React Router 7 | a SPA needs no server rendering; the API is separate |
| state / data | TanStack Query + a typed `api.ts` client | cache, retries, no global store to maintain |
| API | Node 22 + Express 5 + TypeScript | Auth.js runs on Express (D15); one process, one deploy |
| auth | `@auth/core` + `@auth/express`, Argon2id, Google OAuth | email+password and Google as asked (D15) |
| db | Postgres 16 | Docker locally, Neon free in production (D14) |
| orm | Drizzle + `drizzle-kit` migrations | SQL-shaped, typed, no magic; `schema.sql` is the source of truth for v1 |
| files | Cloudflare R2 via presigned PUT | 10 GB free, no egress, keys stay on the API (D16) |
| email | Resend free | verification and password reset only |
| llm | DeepSeek (`deepseek-chat`) with Gemini fallback | writing rubric + item drafting (D24) |
| speech | Whisper (`whisper-1`) | transcription for the four speaking types (D25) |
| jobs | one in-process worker loop against `scoring_jobs` | no queue service; the table is the queue (D30) |
| analytics | PostHog Cloud free | funnel (D21) |
| errors | Sentry free | (D22) |

**Hosting: local first, host-agnostic by design.** The owner lifted the hosting constraint, so nothing
in this document is shaped by a free tier. Locally: Postgres 16 in Docker on `55432`, the API on `5555`,
the SPA on `5173` with a dev proxy. Anywhere later: one Node process and one Postgres connection string.

Development still runs the SPA and the API as separate origins, which is why the API keeps a CORS
allowlist (both spellings of loopback) and a same-origin check on state-changing calls. That is the only
hosting-shaped decision left in the code, and it costs nothing in production.


## Schema: 10 tables

`replica/schema.sql`, applied clean, verified in Postgres 16 (see `schema-check.sql`: 11 constraints
proven to fire, and one valid score accepted).

| table | job | notable constraints |
| --- | --- | --- |
| `users` | the candidate | citext email, `role` enum, locale en/ru |
| `oauth_accounts` | Google links | unique (provider, account id) |
| `sessions` | Auth.js database sessions | token unique, expires indexed |
| `verification_tokens` | email verify, password reset | stores a sha256 hash, never the token |
| `items` | the bank, immutable per version | unique (item_key, version); published needs a timestamp |
| `attempts` | one run | submitted >= started; scored needs submitted |
| `attempt_items` | one served item + its answer | unique (attempt, position); FK to items is RESTRICT so history survives |
| `scores` | the eight subscores | the DET arithmetic is a **database** constraint, not a comment |
| `scoring_jobs` | the queue | one open job per attempt (partial unique index) |
| `shares` | the public link | slug regex, one link per attempt, revocable |

The one constraint worth quoting:

```sql
constraint overall_is_the_rounded_mean check (
  overall = (round((((reading + writing + speaking + listening)::numeric) / 4) / 5) * 5)::smallint
)
```

If the API rounds differently from the database, the insert fails. That is the point: the scoring rule
from the help centre is enforced once, in SQL, and cannot drift.

**Access rules:** no RLS. The API holds the only connection string and every repository function takes
`userId` and puts it in the `where`. Two rules: nothing is read without an owner predicate, and the admin
routes sit behind one `requireAdmin` middleware. `replica-backend` adds the second-user test.

## API: 33 routes

`who`: public / session / owner / admin.

| method path | what it does | who | input -> output | flow |
| --- | --- | --- | --- | --- |
| POST `/api/auth/signup` | create an account, argon2id | public | email, password, name -> session | F01 |
| POST `/api/auth/login` | credentials sign-in | public | email, password -> session | F01 |
| GET `/api/auth/google` | start OAuth | public | -> redirect | F01 |
| GET `/api/auth/callback/google` | finish OAuth | public | -> redirect + session | F01 |
| POST `/api/auth/logout` | end the session | session | -> 204 | F01 |
| GET `/api/auth/me` | current user | session | -> user | F01 |
| POST `/api/auth/verify-email` | consume a verify token | public | token -> 200 | F01 |
| POST `/api/auth/resend-verification` | new token | session | -> 202 | F01 |
| POST `/api/auth/forgot-password` | always 202, never leaks | public | email -> 202 | F09 |
| POST `/api/auth/reset-password` | set a new password | public | token, password -> 200 | F09 |
| PATCH `/api/me` | name, country, locale | session | fields -> user | F09 |
| DELETE `/api/me` | hard delete, cascade | session | password -> 204 | F09 |
| GET `/api/me/export` | everything we hold, as JSON | session | -> json | F09 |
| POST `/api/attempts` | start a 25-item run | session | itemTarget? -> attempt + first item | F02 |
| GET `/api/attempts` | history | session | page -> list | F02 |
| GET `/api/attempts/:id` | resume | owner | -> attempt + current item | F02 |
| POST `/api/attempts/:id/answer` | save the answer, pick the next item | owner | position, response, mediaKey, timeMs -> next item | F02 |
| POST `/api/attempts/:id/submit` | close and queue scoring | owner | -> 202 | F02 |
| GET `/api/attempts/:id/result` | score, subscores, disclosure | owner | -> result | F03 |
| POST `/api/attempts/:id/rescore` | retry a failed scoring | owner | -> 202 | F03 |
| POST `/api/uploads/sign` | presigned R2 PUT | session | kind, contentType, bytes -> url, key | F02 |
| POST `/api/attempts/:id/share` | mint or rotate the public link | owner | isPublic -> slug, url | F04 |
| DELETE `/api/shares/:id` | revoke | owner | -> 204 | F04 |
| GET `/api/public/shares/:slug` | the shared result, no answers | public | -> scores + disclosure | F05 |
| GET `/api/admin/items` | browse, filter by type/status | admin | filters -> page | F06 |
| POST `/api/admin/items` | create a draft | admin | item -> item | F06 |
| PATCH `/api/admin/items/:id` | edit a draft or review | admin | fields -> item | F06 |
| POST `/api/admin/items/:id/publish` | publish, stamps the time | admin | -> item | F06 |
| POST `/api/admin/items/generate` | LLM drafts N items of a type | admin | type, count, cefr -> drafts | F06 |
| GET `/api/admin/attempts` | every run, with status | admin | filters -> page | F06 |
| POST `/api/admin/attempts/:id/rescore` | force a rescore | admin | -> 202 | F06 |
| GET `/api/admin/jobs` | the scoring queue | admin | -> list | F06 |
| GET `/api/health` | liveness + db ping | public | -> ok | - |

**Jobs** (in-process, one loop, `setInterval` 2 s, single instance so no duplicate work): take a
`queued` job, mark `running`, score the objective items from the answer key, send the free-text items to
the LLM, compute the eight subscores, write `scores`, mark the attempt `scored`. Three failures ->
`failed` + attempt `scoring_pending` (D30). A nightly cleanup deletes media older than 30 days and
expired sessions, and re-queues anything stuck `running` for 10 minutes.

**No webhooks in.** Nothing calls us. The only outbound calls are Resend, DeepSeek, Gemini, Whisper, R2.

## The parts that bite

1. **19 item types are 19 state machines.** One `<ItemShell>` plus a per-type component, one shared
   `Answer` union type on both sides. Get the union right first or every type re-implements the API.
2. **Adaptive selection.** Keep it boring: `next_difficulty = clamp(current + (correct ? 1 : -1), 1, 5)`, pick
   a published item of that difficulty and type not yet served in this attempt, fall back to the nearest
   difficulty. Concurrency: the answer handler runs in one transaction and locks the attempt row.
3. **Browser media on iOS Safari.** `getUserMedia` needs HTTPS (localhost counts), recording needs a user
   gesture, and the audio container must be `audio/webm;codecs=opus` with an `audio/mp4` fallback. Test on a
   real iPhone before calling the item types done.
4. **LLM scoring is slow, expensive and sometimes wrong.** Budget cap per attempt, cache keyed on
   (item id, prompt version, hash of the answer), 3 retries, and a visible `scoring_pending` state instead of a
   spinner that never ends.
5. **Idempotency.** `POST /submit` twice must not queue two jobs (the partial unique index on open jobs)
   and `rescore` must replace, not duplicate.
6. **Cross-origin sessions.** Cookies `SameSite=None; Secure` + `Access-Control-Allow-Credentials` + exact
   origin. This is the most likely thing to break in production and the least visible locally.

## Build order

| milestone | screens | tables | routes |
| --- | --- | --- | --- |
| **M0 stack proof** (vertical slice, ugly) | S03 signup, S06 attempts, S11 intro, S12 item shell with 2 types only, S21 result | users, sessions, items, attempts, attempt_items, scores | auth (4), attempts (5), health |
| **M1 core loop closed** | S12 with the 6 objective + 2 free-text types, S13 scoring state, S22 share, S25b public share page | + scoring_jobs, shares | answers, submit, result, share, public share, uploads |
| **M2 all 19 types** | S12 variants, S19-style runtime | - | - |
| **M3 admin + bank** | S28 item bank, S29 attempts and queue | - | admin (7) |
| **M4 product polish** | S01, S02, S04, S05, S24, S25, i18n RU, PWA, certificate PDF | - | me (3) |
| **M5 ship** | test, diff, brand, launch, deploy | - | - |

D48 is the line for M1: sign up, 25 items, a 10-160 score with eight subscores, a public link, real
database, no mocks.

## Next

`/replica-design` - tokens, type scale, and the component specs for the item shell, the score gauge and
the eight subscore bars, before any screen is written.
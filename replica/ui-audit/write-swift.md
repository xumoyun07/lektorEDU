# write-swift audit — lektor EDU

**Verdict: off-stack.** There are 0 `.swift` files and no `Package.swift` in the repo. The stack is TypeScript 5.7, React 19, Express 5 and PostgreSQL 16 (package.json:15-33). Swift 6.3/6.4 material — value-type copy-on-write, `~Copyable`, `@concurrent`, actors/`Sendable`, SwiftUI, `some`/`any`, macros, ARC, Swift Testing, Instruments — does not apply and should not be introduced. What transfers is the skill's posture: start with the simplest model, keep one writer, make failure paths visible, do not assert across untrusted boundaries, measure, test. Applied to the TypeScript/Node code, it found the issues below. No Swift was written.

Node's single-threaded runtime changes the shape of "data races": the hazards here are interleaved `await`s, check-then-act SQL, retries and multi-process state, not threads. I mapped §3-§5 and §10 to those hazards.

## Swift rule → what it maps to here

| write-swift | lektor EDU |
| --- | --- |
| §2 errors/optionals — recoverable failure needs a visible exit | API errors; `scoring`/`failed` attempt states; UI loading/error states |
| §3/§5 concurrency — one owner per operation, re-check after every await, don't lean on unstructured work | submit/start transactions and the scoring lifecycle (findings 2-3) |
| §8/§14 no illegal states, no unchecked interop | runtime casts at API/DB boundaries; stringly i18n keys (finding 4) |
| §13 Logger, correlation id, private-by-default values | `console.*`, request errors, mail tokens in logs/routes (findings 1, 5) |
| §10 ARC/ownership | effect cleanup for browser resources (finding 7) |
| §11 Swift Testing | no test runner, hand-rolled smoke scripts (finding 6) |
| §1/§4/§7/§9/§12/§15/§16 | No literal counterpart (see "Not applicable") |

## Findings (ranked by impact)

### 1. Unauthenticated dev outbox returns live reset/verification links (High, security)
`GET /api/dev/outbox` has no authentication and returns full mail objects including `link` and `text` (server/src/index.ts:248-251; server/src/mailer.ts:36-38,47-55). I verified against the running API that it returns HTTP 200 without a cookie while the server is in file-mail mode (I did not read the body). Anyone who can reach the API can request a password reset for an account and then read the link — account takeover. This also prints the token to stdout via `console.log` at mailer.ts:38, which is exactly the §13 privacy rule (values are private by default; `.private`/redaction).

Fix: gate the route (`mailMode() === 'file' && !config.isProd`), strip `link`/`text` from the response, and stop logging mail links in `sendMail`; log a mail id and a hashed/truncated recipient instead. Effort: S.

### 2. A claimed scoring run can be stranded forever; the UI has no failed path (High)
`POST /attempts/:id/submit` commits `status = 'scoring'` in its claim transaction (server/src/index.ts:492-506), then grades and writes scores outside any transaction with no `try/catch` (index.ts:515-516). If the process restarts or `writeScores` throws, the row stays `scoring`. Nothing retries: Result.tsx only GETs and polls every 2 s with no timeout and no status check (web/src/screens/Result.tsx:70-84); Attempt.tsx only submits when status is `in_progress` (Attempt.tsx:24-26) and otherwise shows "Loading..." forever when there is no item (Attempt.tsx:58-59); the runs list says "ready in under a minute" indefinitely (Home.tsx:98-99). The schema already has `scoring_jobs` with a unique open-job index (replica/schema.sql:171-183), unused by the server.
This is §2 (a recoverable failure still has to end visibly) and §5 (work must have an owner that outlives one HTTP request).

Fix: claim only from `in_progress`, own the work, and record failure:

```ts
try {
  await gradePendingFor(attemptId);
  const scores = await writeScores(attemptId);
  return res.json({ scores });
} catch (err) {
  await q("update attempts set status = 'failed' where id = $1 and status = 'scoring'", [attemptId]);
  throw err;
}
```
Then run grading through a `scoring_jobs` worker (the open-job row is the single-writer lock), or add a `scoring_started_at` lease that a retry may reclaim after N minutes; let `submit` reclaim `failed` runs with no scores. Render `failed` as an error with Retry, and stop the Result poll after N attempts.

### 3. Check-then-insert and re-claiming allow two active runs and two graders (Medium-High)
`POST /api/attempts` selects an open run, then inserts a new one in a separate transaction (index.ts:271-287); no constraint enforces one (replica/schema.sql:106-125). Two tabs or a retry can create two `in_progress` runs, which also defeats Setup.tsx:52-54's "one open run" recovery. `submit` treats an already-`scoring` row as claimable (index.ts:500), so a concurrent or retried submit both grades (duplicate provider spend) and both sends the result mail (index.ts:523-531).

Fix: put the invariant in the database, then make the claim conditional.

```sql
create unique index attempts_one_open_per_user
  on attempts (user_id) where status = 'in_progress';
```
Catch SQLSTATE `23505` in the route and return the existing run. Replace the claim with `update attempts set status = 'scoring', submitted_at = coalesce(submitted_at, now()) where id = $1 and user_id = $2 and status = 'in_progress' returning id`; when 0 rows are updated and the attempt is already `scoring`, return `202 {scoring: true}` so the result page polls instead of a second grader running. This is the actor-reentrancy fix — re-check state in the writing statement, not before an `await`.

### 4. Runtime types are asserted, not checked (Medium)
`request<T>` returns `JSON.parse(text) ... as T` (web/src/api.ts:63-79), `q<T>`/`one<T>` trust the SQL row shape (server/src/db.ts:6-14), and the server casts request bodies and JSONB columns to types (e.g. index.ts:358-362; scoring.ts:66-67). Shape drift becomes a later `undefined`/blank screen, not an error. i18n keys are plain strings and a missing key renders the key itself (web/src/i18n.ts:161-165; `t: (key: string) => string`, App.tsx:28).

Fix (§2/§8/§14, and the §16 "cheapest warnings first" order): validate responses at the client boundary with Zod (already a dependency, package.json:18) for `Item`, `Scores` and the envelope; make missing message keys a compile error:

```ts
const MESSAGES = { /* ... */ } as const satisfies Record<string, Entry>;
export type MessageKey = keyof typeof MESSAGES;
export function translate(key: MessageKey, lang: Lang): string { ... }
// App.tsx I18n: t: (key: MessageKey) => string
```
Also enable `noUncheckedIndexedAccess` (tsconfig.json:13) and add an error boundary; unchecked `rows[0].x` is the JS cousin of force-unwrapping an optional.

### 5. Logs and the error handler lose context (Medium)
The terminal error handler logs only `err.message` — no stack, route, user or request id (index.ts:826-828). Everything else is ad-hoc `console.log/warn` (mailer.ts:30-38; llm.ts:156,217; retention.ts:80,83). For §13: add request-id middleware (`crypto.randomUUID`, echo `x-request-id`), log `id method path` plus stack at error level, and consider pino with `redact`. Module-level `lastUsage` and `parked` (llm.ts:8,146) are process-local shared state — fine for the current single process, wrong under more than one instance; treat them like the skill's global/static rule.

### 6. The test suite has no runner (Medium)
There is no `test` script (package.json:5-13). tests/smoke.mjs is a manual script with a custom `assert`/process.exitCode loop against a live API (tests/smoke.mjs:1-2,21-24); the fixture and screenshot scripts have the same shape. The §11 equivalent here is the built-in `node --test` runner (zero dependencies) or Vitest: export and test the pure scoring functions (`computeScoreSet`, `scoreItem`, `scoreText`, `answerKey`) and the LLM reply parser (`toPoints` is currently private), then add one concurrency test each for findings 2-3. Keep smoke.mjs as the E2E layer.

### 7. One object URL is never released (Low)
web/src/screens/Recorder.tsx:62 creates an object URL for the recorded answer and never revokes it; `reset()` (138-144) and unmount cleanup (42-44) only drop state and stop the stream. The React analogue of ownership/cleanup is effect teardown. Fix:

```tsx
useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);
```

## Already aligned (keep)
`Payload` is a discriminated union (web/src/api.ts:21-29) — the TypeScript counterpart of Swift's associated-value enum — and tsconfig already has `strict: true`. Parameterized SQL throughout; Zod validation of request inputs on the server (index.ts:69,333,689); the answer path locks attempt and item rows with `FOR UPDATE` (index.ts:338-352); grading is bounded to three at a time (index.ts:439-446); outbound fetches have timeouts (llm.ts:103; mailer.ts:27); the Result polling effect cancels its timer (Result.tsx:87-90); `tx()` rolls back and always releases the client (db.ts:16-29).

## Not applicable
Value-type/COW design, `~Copyable`, `Sendable`/`@concurrent`/actors, SwiftUI actor isolation, protocol/`some`/`any` design, property wrappers, macros, ARC/`weak`/lifetime rules, unsafe pointers/`Span`, Instruments and the Swift 6 compiler migration have no counterpart and no useful literal translation; adding Swift or Expo tooling to this project would be wrong. The TypeScript compiler flags in finding 4 are the nearest safe analogue of §16.

## Top 3 fixes
1. **Close the token leak: gate/redact `/api/dev/outbox` and stop logging mail links; return no tokens and log mail ids instead.** Effort: S.
2. **Make scoring resumable and failure-visible: conditional claim, try/catch to `failed`, lease or `scoring_jobs` worker, UI failed/retry + polling timeout.** Effort: M.
3. **Enforce single-active-attempt and single-grader with a partial unique index and conditional UPDATE claims (202 while scoring).** Effort: S.

# learn-taste — lektor EDU

Audit date 2026-12-21. Read `SKILL.md` in full; `git log` (one commit `f8eb0b1`); `replica/build-log.md`; `replica/decisions.md` (locked from the 52-question intake + later amendments); `replica/launch/landing.md`; all 15 screens + `styles.css`; rendered `/`, `/login`, `/help` and signed-in `/app` with Playwright at 320–1440.

**No in-session user correction exists for this project** — the request is an audit, not a design review, and there is no session transcript or DESIGN.md/AGENTS.md/CLAUDE.md. The only traceable owner taste is the intake record in `replica/decisions.md`: choices the owner made and later amendments that quote the owner. Those are the signals below; nothing else is treated as the user's taste.

## Phase 1 — signals (all from the owner's record)

| Source | The owner's words | What the code does | Verdict |
| --- | --- | --- | --- |
| D41 (`decisions.md:76`) | "Deep blue + warm accent + neutral grey, no green anywhere. AA floor, checked with contrast.py." | `--success: #0f7b5f` and `.pill.live { background: #e7f6f0; color: var(--success) }` (`styles.css:14,82`). Text contrast passes (muted 5.95:1, accent 7.62:1 on white), but the focus ring `--warm` is 2.98:1 on `--bg` and 2.39:1 on `--accent` (`styles.css:63,180`) — under the 3:1 floor for rings. | Explicit rule, violated (green + AA floor). |
| D42 (`decisions.md:77`) | "Inter (UI) and Source Serif 4 (result headings), self-hosted via fontsource." | No `@fontsource` package in `package.json`; no `@font-face`, no `<link>`, no import; runtime `document.fonts` has **0 faces**. Every screen renders in fallback UI/serif faces. | Confirmed choice never shipped. |
| D50 (`decisions.md:89`) | "Done means every state in features.csv, **keyboard accessible**, no S1-S2 bug." | Only `.btn`, inputs/textarea and `.option` define `:focus-visible` (`styles.css:63,75,94`). Brand/nav links, `.tabs button`, `summary`, `select` and `.sidebar a` fall back to the UA ring (measured 1px auto). Nested `<main>` (`App.tsx:120` + `Home.tsx:37`, `Result.tsx:117`, `Setup.tsx:62`, `Settings.tsx:69`, `Attempt.tsx:64`). | Explicit rule, partially met. |
| D03 (`decisions.md:12`) | "Wordmark `lektor`, tag `EDU`." | `.brand span.tag` is uppercase, tracked 0.08em, 13px (`styles.css:46`). | Confirmed, non-obvious choice — keep it; Hallmark gate 67 flags it, so record the wordmark exception or it will be "fixed". |
| D43 (`decisions.md:78`) | "Monogram SVG now, a proper logo brief later." | Header/certificate mark is a CSS letter `l` in a rounded square (`App.tsx:35`, `styles.css:45`); only `public/img/favicon.svg` has the warm dot. Two marks for one brand. | Confirmed choice, weakly implemented. |
| D31/D32 (`decisions.md:60-61`) | "snapshot every 30 s, everything recorded" / result states "Camera was on and recorded." | `Recorder.tsx:49-56` opens audio+video but builds `MediaRecorder(stream, { mimeType: 'audio/webm…' })` — the upload is audio only; snapshots are manual. | Not taste: functional/honesty bug (see `hallmark.md`). |
| D20 (`decisions.md:28`) | "Responsive web (iPhone Safari, Chrome Android), installable as a PWA with an offline shell." | No manifest, no service worker, no `theme-color`-adjacent PWA meta in `index.html` / `public/`; no `(hover: hover)` guards. | Not taste: missing deliverable; skipped here. |

## Rules to add (proposed — nothing written)

| # | You said | Rule | Why | Where |
| --- | --- | --- | --- | --- |
| 1 | D41 "no green anywhere" + "AA floor" | Every colour is a token in `:root` (`styles.css:1-21`); never use green for any state, success included — success uses `--accent` or `--warm`; text ≥4.5:1, rings and field edges ≥3:1 against their actual surface. | Your rule. *Why inferred:* green reads as the other test's brand; ask. | DESIGN.md › Color + check |
| 2 | D42 | Interface text is Inter, result/certificate figures and names are Source Serif 4, both self-hosted via `@fontsource`, imported once in `main.tsx`, never a CDN. | Your choice. *Why inferred:* local/self-hosted keeps the app free of third-party requests. | DESIGN.md › Typography + check |
| 3 | D50 "keyboard accessible" | Every interactive element shows the same focus ring, ≥3:1 against the surface it sits on, instantly; an outline is never removed without a replacement; one `<main>` per page. | Your rule. | DESIGN.md › Interaction + check |
| 4 | D03 | The `EDU` tag stays uppercase and tracked as part of the wordmark; **no other** label, nav item, table head or caption is uppercase or letter-spaced past 0.03em. | Your wordmark choice; the exception prevents the rest of the rule being deleted to satisfy a linter. | DESIGN.md › Typography |
| 5 | D43 | One monogram source: the geometry of `favicon.svg`; the header/certificate/share mark is the same SVG, not a text `l`. | Your choice ("Monogram SVG now"). | DESIGN.md › Brand |

## Needs your answer

- Rule 1's why: is "no green" because green is the reference test's colour? Recommend confirming before writing the why.
- Is the green `--success` (`styles.css:14,82`) a later deliberate change? If yes, amend D41 instead of the code.
- Do rules 1–3 apply to the admin panel too (it stays English), or only candidate-facing surfaces? Recommend: all surfaces.
- D20's PWA/offline shell is still unimplemented — is it still in scope, and should it become a rule/check?
- Is D43 satisfied by the CSS letter mark, or must the dot be part of the header mark? Recommend: same SVG everywhere.

## Conflicts

None. There is no DESIGN.md, AGENTS.md, CLAUDE.md or project skill to conflict with. `replica/decisions.md` is the only record and no agent instruction file points at it. The one apparent conflict — Hallmark's "never tracked caps" vs the `EDU` tag — is resolved by the wordmark exception (D03).

## Make it a check

1. **No literal colour outside the tokens** — a Node test (or stylelint `color-no-hex` scoped to post-token CSS) that strips the first `:root {…}` block of `web/src/styles.css` and fails on `/#[0-9a-f]{3,8}\b|rgba?\(/i`, plus a scan of `web/src/**/*.tsx` for `style={{…'#'…}}`. Flags **11 today**: `styles.css:82,92,93,101,152,171,178,179,180,189` and `Settings.tsx:124`.
2. **No green** — convert every hex under `web/src` to HSL and fail if 90° ≤ hue ≤ 170° and saturation > 0.15. Flags `styles.css:14` and `:82` today; guards D41 as a check, not a sentence.
3. **Fonts shipped** — test asserts `@fontsource/inter` and `@fontsource/source-serif-4` are dependencies and imported in `main.tsx`; Playwright after load asserts `document.fonts.size > 0` and a loaded face matching Inter and Source Serif 4. Today 0 faces → fails.
4. **Focus ring** — Playwright: Tab through `/` and `/app`; for every focused control compare outline colour to the effective background and fail under 3:1. Flags `.cta-band .btn` (2.39:1) and every UA-default ring.
5. **DESIGN.md is loaded** — if DESIGN.md is created, the same test asserts `AGENTS.md` (or `CLAUDE.md`) contains `Before building or changing UI, read DESIGN.md.`

## Skipped

- "Camera was on and recorded" vs audio-only upload (D31/D32 vs `Recorder.tsx:49-56`): functional/honesty bug, not taste — reported in `hallmark.md`.
- Missing PWA shell (D20): a product gap, not a design rule.
- Hallmark/agent preferences not stated by the owner: Inter-as-display criticism, spacing scale, section order, tracked-caps linter findings for `EDU`, the landing's section order (from `replica/launch/landing.md`, an agent plan). None become rules.
- The landing copy's "recorded" claims and the 60% progress bar are agent work product, not owner corrections.

Nothing was written to DESIGN.md or any source file: the skill stops at the report and this audit is read-only.

Say `write all` or `write 1, 3`, and answer the questions above.

## Top 3 fixes

1. **Create `DESIGN.md` (Color, Typography, Interaction, Brand) from rules 1–5 and add the "read DESIGN.md" line to an agent file.** Today the owner's locked choices exist only in `replica/decisions.md`, read by no agent. Effort: **S**
2. **Remove the green and lift the 11 literals into tokens; fix the focus ring and field-edge contrast.** `--success`/`.pill.live` violate D41; ring is 2.39–2.98:1. Effort: **S**
3. **Ship the D42 fonts: add `@fontsource/inter` + `@fontsource/source-serif-4`, import in `main.tsx`, verify faces load; add the font test.** Zero faces load today, so every screen is in fallback type. Effort: **S** (M with the runtime check)

# improve-animations — lektor EDU motion audit

Full audit, standard effort, read-only. Stack: React 19 + Vite + React Router 7 with one plain stylesheet (`web/src/styles.css`, 204 lines); no Motion/GSAP/React Spring, no UI/component library, no JS animation. Commit `f8eb0b1`. No source was modified; per this assignment no plan files were written, so the selected plan content is embedded below.

## Phase 1 — Recon

- **Motion surface:** transitions at `styles.css:59` (`.btn`) and `:85` (`.progress > span`); one keyframe at `:102-103` (recording pulse); no JS/WAAPI/View Transitions; **zero** `prefers-reduced-motion` rules (grep across `web/src`).
- **Tokens:** no `--ease-*` or `--duration-*`; only colour, radius, shadow, and font tokens at `styles.css:1-21`. Plans add motion tokens there.
- **Personality:** calm, editorial, credible assessment product (white cards, blue accent, serif score numerals, candid disclaimers). Motion should be crisp and sparse; the result screen is the only place with a delight budget.
- **Frequency map:**
  - Run interactions — `Item.tsx:77-86` (answer options), `Attempt.tsx:72-74` (question swap): 25 per run, tens/day → near-imperceptible only.
  - Hover, sidebar, language toggle — `styles.css:61,92,116,188`; `App.tsx:41-53`: tens–100+/day → colour-only/none.
  - Recorder pulse/start-stop — `Recorder.tsx:152-164`, `styles.css:102-103`; scoring wait — `Result.tsx:102-111`; FAQ, admin tabs, delete confirm — `Landing.tsx:76-79`, `Help.tsx:86-90`, `Admin.tsx:169-173`, `Settings.tsx:127-142`: occasional → state indication.
  - Result, certificate, public share — `Result.tsx:117-195`, `Certificate.tsx:61-83`, `Share.tsx:38-71`: rare → standard + small delight.

## Phase 2–3 — Vetted findings (ordered by leverage)

| # | Severity | Category | Location | Finding | Fix summary |
| --- | --- | --- | --- | --- | --- |
| 1 | MEDIUM | Accessibility | `styles.css:59,62,85,102-103`; no match in `web/src` | No `prefers-reduced-motion` handling: the button shift, the recording pulse, and the progress transition run unconditionally. | Add a reduce block: `.btn:active { transform: none; }`, `.dot { animation: none; }`, `.progress > span { transition: none; }`; keep colour and selection state. |
| 2 | MEDIUM | Performance | `styles.css:85`; used at `Attempt.tsx:70`, `Result.tsx:108` | `.progress > span` transitions `width 200ms ease` — layout and paint every frame, with built-in easing instead of the strong curve. | Set `--pct` inline; `transform-origin: left center; transform: scaleX(var(--pct)); transition: transform 200ms var(--ease-out);`. |
| 3 | MEDIUM | Physicality | `styles.css:88-94`, `Item.tsx:77-86` | Answer `.option` buttons have hover colour/border only and no press feedback; the most-used control in the test feels inert. | `.option { transition: transform 160ms var(--ease-out), background-color 120ms ease, border-color 120ms ease; } .option:active { transform: scale(0.97); }`. |
| 4 | LOW | Physicality / cohesion | `styles.css:59,62` | `.btn` press is `translateY(1px)` on built-in `ease`, not the standard `scale(0.97)` + 160ms custom ease-out, and inconsistent with the new option feedback. | `transition: background 120ms ease, transform 160ms var(--ease-out);` and `.btn:active { transform: scale(0.97); }`. |
| 5 | LOW | Cohesion & tokens | `styles.css:1-21,59,85` | No shared motion tokens; the two transitions hard-code timing and easing. | Add `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--dur-press: 160ms`, `--dur-state: 200ms` to `:root`; use for deliberate motion, keep `ease` for colour. |

No HIGH findings: the motion surface is three rules and none is feel-breaking. Hover motion does not exist (only colour and border changes), so pointer gating is not needed today. Nothing should be deleted; the pulse is a functional recording indicator and a continuous opacity loop, where keyframes are appropriate.

## Missed opportunities (additive, ≤4)

1. **Result reveal** — `Result.tsx:19-53,117-137` (and `Share.tsx:57-66`): the gauge and eight bars appear at final value in one frame on the highest-emotion screen. Reveal bars with `transform: scaleX(0)` → value, 250ms `var(--ease-out)`, 40ms stagger; the gauge fades/scales from 0.96 over 250ms; score numerals stay still. Rare → earns the delight budget.
2. **Scoring wait** — `Result.tsx:102-111`: a fixed 60% bar while polling every 2s reads as stalled. Indeterminate `translateX(-100%)` → `translateX(300%)` sweep, 1.2s linear, on a 33.33%-wide span; reduced motion freezes it. Purpose: state indication.
3. **Question swap** — `Attempt.tsx:72-74`: content teleports between 25 questions. Keyed wrapper with `opacity`/`translateY(8px)` entrance, 150ms `var(--ease-out)`, `@starting-style`; no stagger; reduced motion opacity only. Near-imperceptible because it happens 25 times per run.
4. **FAQ `<details>`** — `Landing.tsx:76-79`, `Help.tsx:86-90`: 15 answers snap open and shove content. Measured height + opacity, 200ms `var(--ease-out)` (height is the documented accordion exception). Prefer `::details-content` + `interpolate-size: allow-keywords` where supported, with native snap as fallback; reduced motion opacity only.

## Phase 4 — Default plan selection (non-interactive)

Default top 3–5 by leverage: findings #1, #2, #3 (merging #4 into the same press-feedback plan), plus missed opportunity #1. Because this assignment permits only this report, the selected plans are embedded here as compact specs; opportunity #1 has a full build spec in `animate.md` and should be planned next.

### 01 — Reduced-motion baseline (finding #1, S)

- **Problem / scope:** `styles.css:59,62,85,102-103` apply movement, a transition, and a pulse with no media query; only `web/src/styles.css` changes. Commit `f8eb0b1`.
- **Target:**
  ```css
  @media (prefers-reduced-motion: reduce) {
    .btn:active { transform: none; }
    .dot { animation: none; }
    .progress > span { transition: none; }
  }
  ```
- **Steps:** insert after the `.dot` rule at `styles.css:103`; do not remove colour or selection feedback.
- **Verify:** `npm run check`; emulate reduced motion in DevTools → Rendering; press a button (no shift), record (dot steady, elapsed counter still updates), answer a question (bar updates instantly, still legible). Done when no movement runs under reduce and normal mode is unchanged.

### 02 — GPU progress bar (finding #2, S)

- **Problem / scope:** `styles.css:85` transitions `width`; the width is set inline at `Attempt.tsx:70` and `Result.tsx:108`. Changes: `web/src/styles.css`, `Attempt.tsx`, `Result.tsx`. Commit `f8eb0b1`.
- **Target:**
  ```css
  :root { --ease-out: cubic-bezier(0.23, 1, 0.32, 1); }
  .progress > span { display: block; height: 100%; border-radius: 999px; background: var(--accent); transform-origin: left center; transform: scaleX(var(--pct, 0)); transition: transform 200ms var(--ease-out); }
  ```
- **Steps:** add `import type { CSSProperties } from 'react'`; replace the spans with `<span style={{ '--pct': progress / 100 } as CSSProperties} />` (`Attempt.tsx:70`) and `<span style={{ '--pct': 0.6 } as CSSProperties} />` (`Result.tsx:108`, placeholder until the indeterminate spec); remove the old `width` transition from `.progress > span`.
- **Boundaries:** do not touch `.subscore .bar` or add dependencies.
- **Verify:** `npm run check`; answer a question: the bar grows from the left with no text reflow; Performance panel shows no Layout per frame; with reduced motion the length jumps instantly and remains legible.

### 03 — Press feedback on options and button (findings #3/#4, S)

- **Problem / scope:** `.option` (`styles.css:88-94`, used by `Item.tsx:77-86`) has no press state, while `.btn` (`styles.css:59-62`) uses a `translateY(1px)` cue with built-in `ease`. CSS only. Commit `f8eb0b1`.
- **Target:**
  ```css
  .btn { transition: background 120ms ease, transform 160ms var(--ease-out); }
  .btn:active { transform: scale(0.97); }
  .option { transition: transform 160ms var(--ease-out), background-color 120ms ease, border-color 120ms ease; }
  .option:active { transform: scale(0.97); }
  @media (prefers-reduced-motion: reduce) {
    .btn { transition: background 120ms ease; }
    .btn:active, .option:active { transform: none; }
    .option { transition: background-color 120ms ease, border-color 120ms ease; }
  }
  ```
- **Steps:** update the `.btn` transition and `:active` at `styles.css:59-62`; add the `.option` transition and `:active` after its base rule at `styles.css:88-91`; leave hover and `aria-pressed` styles unchanged.
- **Verify:** `npm run check`; press-and-hold a button and a single-choice and gap-choice answer: the label shrinks with the surface, selected border and focus ring stay crisp; reduced motion drops only the scale. Done when buttons and options share the `scale(0.97)`/160ms `var(--ease-out)` press.

## Top 3 fixes

1. **Reduced-motion baseline** — site-wide, no motion loss for other users. **S**.
2. **GPU progress bar** — `transform: scaleX()` + `var(--ease-out)`; remove layout animation. **S**.
3. **Press feedback** — `.btn` and `.option` at `:active { scale(0.97) }`, 160ms `var(--ease-out)`. **S**.

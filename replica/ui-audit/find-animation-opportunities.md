# find-animation-opportunities — lektor EDU

Read-only sweep across the SPA (`web/src`). Stack: React 19 + Vite + plain CSS (`styles.css`, 204 lines); no Motion/GSAP/React Spring, no UI library. Existing motion is two transitions and one pulse (`styles.css:59,85,102-103`); no easing or duration tokens (`:1-21`) and no `prefers-reduced-motion` rule. Personality: calm, editorial, credible assessment product, so restraint is the default. Commit `f8eb0b1`.

**Recon note:** all suggestions below assume `:root` gains `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, duration tokens, and a reduce-motion block; the repo has none today. Frequencies: run interactions = 25/run (tens/day); result, scoring wait, and share = once/run; FAQ = occasional; route and language changes = 100+/day.

## Part 1 — Opportunities table

| # | Location | Today | Purpose | Frequency | Suggested motion |
| --- | --- | --- | --- | --- | --- |
| 1 | `Result.tsx:19-53,117-137` (and `Share.tsx:57-66`) | Gauge and eight subscore bars paint at final value instantly; score numerals are static. | Preventing a jarring change (+ delight at the rare tier) | Rare — once per completed run | Add `:root { --ease-out: cubic-bezier(0.23, 1, 0.32, 1); --dur-reveal: 250ms; }`. Bar fills: `transform: scaleX(0)` → value, `transform-origin: left center`, `transition: transform var(--dur-reveal) var(--ease-out)`, 40ms stagger. Gauge `<svg>`: `opacity: 0; transform: scale(0.96)` → settled, 250ms. Never animate the numerals. Reduced motion: opacity only, no scale/stagger. |
| 2 | `Attempt.tsx:72-74` — card wraps `<ItemView key={item.id}>` | Question, options, and photo hard-swap 25 times per run. | Preventing a jarring change | Tens/day (25 per run) | Keyed wrapper: `transition: opacity 150ms var(--ease-out), transform 150ms var(--ease-out); @starting-style { opacity: 0; transform: translateY(8px); }`. No stagger. Reduced motion: opacity only. |
| 3 | `Result.tsx:102-111` | "Scoring" card shows a fixed 60% bar while polling every 2s; it looks frozen. | State indication | Occasional — once per run | `.progress.is-indeterminate > span { width: 33.33%; transform: translateX(-100%); animation: progress-sweep 1.2s linear infinite; } @keyframes progress-sweep { to { transform: translateX(300%); } }`. Reduced motion: `animation: none; transform: translateX(0)`. |
| 4 | `Item.tsx:77-86` + `styles.css:88-94` | `.option` answer buttons change colour on hover, but have no press feedback. | Feedback | Tens/day | `.option { transition: transform 160ms var(--ease-out), background-color 120ms ease, border-color 120ms ease; } .option:active { transform: scale(0.97); }`. Reduced motion: drop transform, keep colour. |
| 5 | `Landing.tsx:73-80`, `Help.tsx:84-93` | `<details>` FAQ answers open with no bridge and push content. | State indication / preventing a jarring change | Occasional | Measured height + opacity `200ms var(--ease-out)` (height is the sanctioned accordion exception). Use `::details-content` + `interpolate-size: allow-keywords` where supported, native snap as fallback. Reduced motion: opacity only. |

## Part 2 — Rejected candidates

- `App.tsx:41-53,85-107,153-172` — language toggle and sidebar/route navigation. **Rejected: core navigation at tens–100+/day, often keyboard-reachable; instant is correct.**
- `Result.tsx:36,48` — counting the overall score up from 0. **Rejected: functional data the user is reading; moving numerals hurt legibility. Only the bars and arc may animate.**
- `styles.css:61,92,116,188` — hover scale/lift on buttons, options, rows, and sidebar links. **Rejected: colour already signals hover, frequency is tens/day, and touch fires false hovers.**
- `Help.tsx:36-42` — animating the filtered FAQ results as the user types. **Rejected: input-driven and continuous; reordering answers while reading slows search.**
- `Settings.tsx:127-142` — hold-to-confirm for account deletion. **Rejected: password re-entry already supplies deliberate friction; a 2s hold would add effort without preventing a real slip.**

## Part 3 — Verdict

lektor EDU needs very little motion. It is a calm, text-and-score assessment tool, and its current two transitions plus one recording pulse are already close to right; most surfaces should stay instant. The single highest-leverage addition is **the result reveal (#1)**: it is the product's emotional peak, currently rendered flat, and a 250ms bar/gauge settle buys perceived polish without touching the 25-question loop. The run itself should get only the 150ms question bridge (#2) and press feedback (#4); the scoring sweep (#3) is a useful honesty fix for a wait that can reach a minute. Handoff: run `improve-animations plan <suggestion>` to turn any row into a plan; my pick is #1.

## Top 3 fixes

1. **Result reveal** — bar fills and gauge settle, `250ms var(--ease-out)`, 40ms stagger. **M**.
2. **Question-swap bridge** — keyed card, `150ms` opacity + `translateY(8px)`, no stagger. **S**.
3. **Scoring indicator** — indeterminate `translateX` sweep, `1.2s linear`; freeze under reduced motion. **S**.

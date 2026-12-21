# remove-animations — lektor EDU

Read-only audit of the live app (http://127.0.0.1:5174) against `web/src`; changes below are **proposed, not applied** (only this report was written).

**Verdict: already restrained — nothing is over-animated.** No animation library, no `transition: all`, no page transitions, no tab/list/option animation, no scroll reveals, no skeletons or spinners, no hover lift, no staggered entrances. Under the skill's strict gate exactly one animation is proposed for reduction: the infinite pulse on the recording dot.

## Recon
- Stack: React 19 + Vite + TypeScript, plain CSS (`web/src/styles.css`). `package.json:15-33` has no motion package (deps: express, pg, zod; devDeps: react, react-dom, react-router-dom, vite, tsx, TypeScript).
- Where motion lives: only `styles.css` — `.btn` (`styles.css:59`, `styles.css:62`), `.progress > span` (`styles.css:85`), `.dot`/`@keyframes pulse` (`styles.css:102-103`). `Recorder.tsx:38` is a 250ms text timer, not motion.
- Product personality: crisp utility exam app → restraint is the right register.
- Frequency map: `.btn` press — tens to 100+ per run; progress bar — 25 per run, once per answer; recording dot — only on speaking items (0–3 per run), mounted only while recording; everything else — instant.

## Sweep of the hunt list (each class cleared or listed)
| Hunt class | Result |
| --- | --- |
| Keyboard-triggered motion (palette, menus, dialogs) | None. No dialogs/menus; tabs and options switch with no transition (`Auth.tsx:49-52`, `Admin.tsx:169-173`, `Item.tsx:77-87`). |
| Seen 100+ times/day (nav, tabs, rows, routes) | No motion. Routes swap instantly (`App.tsx:153-172`); hover on rows/options is instant colour/border (`styles.css:92`, `styles.css:116`). |
| Functional data (charts, tables, numbers) | No animation. Gauge, subscores and result bars render at final values with no transition (`Result.tsx:19-53`, `Result.tsx:130-140`); no count-ups, no mount re-animation. |
| Decoration (scroll reveals, hover scale/lift, infinite loops, list stagger) | Only the `.dot` pulse (`styles.css:102-103`); no reveals, no card transforms, no stagger anywhere. |
| Over-engineering (spinners/skeletons <300ms, `transition: all`) | None. Wait card shows a static 60% bar (`Result.tsx:102-111`); no `transition: all`; no spinner/skeleton. |

## Part 1 — Removed and reduced (proposed; not applied)

| # | Location | Was | Verdict | Deciding branch |
| --- | --- | --- | --- | --- |
| 1 | `Recorder.tsx:155` / `styles.css:102-103` | Red dot with `pulse 1.4s infinite` opacity loop while recording | **Reduced → static red dot** (drop the animation, keep the dot) | Purpose = state indication; not seen tens/day; 1.4s loop is over the 300ms budget → reduce; infinite-loop row says keep the static end state. |

Counterpoint, for the record: a pulsing record dot is a live-status indicator (the class the sweep exempts when it is a loading indicator), and the Stop label + live camera preview already say "recording". Keeping it is defensible; the strict gate favours static. **Hazards: none** — keyframes only dip opacity to .35 at 50%, there is no hidden start state, no JS waits on the animation, the dot is `aria-hidden` (`Recorder.tsx:155`), and `.dot` has a static background (`styles.css:102`) so it stays visible.

## Part 2 — Kept
- `.btn` `:active` translateY(1px) + 120ms `background`/`transform` (`styles.css:59-62`) — **Kept: press feedback, occasional, 120ms; the explicit property list is correct.**
- `.progress > span` 200ms `width` (`styles.css:85`) — **Kept: shows a real value change (progress grows one step per answered question), user-triggered, under 300ms, prevents a jarring jump.** Badly built, not over-animated → hand to animation-performance: animate `transform: scaleX()`, not `width`.
- `.dot` pulse (`styles.css:102-103`) — **Kept if you apply the live-status exception; otherwise row 1 applies.**
- Not motion, listed to avoid mislabelling: Recorder elapsed interval (`Recorder.tsx:36-40`) — functional text; could tick at 1000ms instead of 250ms to cut wasted work, but that is cleanup, not animation removal.
- Focus outlines (`styles.css:63`, `styles.css:75`, `styles.css:94`) — instant, never animated; keep.
- Native `<details>` FAQ (`Landing.tsx:76`, `Help.tsx:86`) — browser default, instant; keep.

## Part 3 — Cleanup and verdict
If row 1 is applied, delete `animation: pulse 1.4s infinite` (`styles.css:102`) and `@keyframes pulse` (`styles.css:103`); grep confirms the class has no other references in `web/src`. No animation dependency to propose dropping (`package.json:15-33`). No other orphaned code. Overall the interface is close to motionless, which suits a 25-question exam; it does not feel slow because of animation. Human checks after the change: whether the static dot still reads as "recording" beside the camera preview on a real phone, and hover/press feel. All motion should also be gated behind `prefers-reduced-motion` (none exists today).

## Top 3 fixes
1. **Reduce the `.dot` pulse to a static dot** — delete the animation and its `@keyframes` (S — ~5 min).
2. **Add a `prefers-reduced-motion: reduce` block** so the kept button/progress motion and the pulse (if kept) are suppressed for users who ask (S — ~10 min).
3. **Change nothing else** — keep button feedback and the progress bar transition; only hand the latter's `width` → `transform` rebuild to animation-performance (S — ~15 min, not a removal).
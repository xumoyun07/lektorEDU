# animation-performance — lektor EDU

Read-only audit of `web/src` (React 19 + Vite, plain CSS in `web/src/styles.css`), served live at http://127.0.0.1:5174. No source files were changed.

**Verdict: low risk.** The whole app contains three motion rules — `.btn` transitions, `.progress > span` width, `.dot` pulse. Only one animates a non-composite property (`width`); there is no JS/rAF animation, no animation library, no `transition: all`, no animated blur or CSS variable, and no `will-change`.

## Phase 1 — What animates

| Element | Driver | Properties | Plays during |
| --- | --- | --- | --- |
| `.btn` (all buttons/links) | CSS transition 120ms ease (`styles.css:59`) | `background` (paint), `transform` via `:active` translateY(1px) (`styles.css:62`) | hover/press; tens of presses per run |
| `.progress > span` | CSS transition 200ms ease (`styles.css:85`) | `width` — **layout + paint** | when a new item commits (`Attempt.tsx:70`); the wait card at `Result.tsx:108` is static and never triggers it |
| `.dot` recording indicator | CSS keyframes `pulse` 1.4s infinite (`styles.css:102-103`) | `opacity` (composite) | while `state === 'recording'` (`Recorder.tsx:153-157`) |
| Recorder elapsed label | React state from `setInterval(250ms)` (`Recorder.tsx:38`) | none (text) | while recording |

Confirmed in headless Chromium on `/app`, `/help`, `/start`, `/attempt/:id`: only these rules exist; the only transition/keyframe targets seen were `.btn`, `.progress > span`, and (injected) `.dot`. Production CSS (`web/dist/assets/index-CUhnGDPT.css`) has the same rules and zero `prefers-reduced-motion`.

## Phase 2 — Findings (ranked by cost)

**[Test progress bar]**: `web/src/styles.css:85` (used at `web/src/screens/Attempt.tsx:69-71`)
Cause: animates a layout property (diagnosis step 1). It plays on the busiest moment of the exam: the bar starts on the same commit that mounts a brand-new `ItemView` (`Attempt.tsx:49`, `Attempt.tsx:73`) right after the answer request (`Attempt.tsx:37-42`).
Before: `transition: width 200ms ease` with `<span style={{ width: progress + '%' }} />`.
After:
```css
.progress > span { display:block; height:100%; width:100%; border-radius:0; transform-origin:left center; transition: transform 200ms ease; }
```
```tsx
<span style={{ transform: `scaleX(${progress / 100})` }} />
```
`border-radius:0` on the inner span because `scaleX` distorts a 999px cap; the track already clips (`border-radius:999px; overflow:hidden`, `styles.css:84`). Change the static wait bar at `Result.tsx:108` to `scaleX(0.6)` as well.
Verified: from code + computed styles in Chromium. Frame impact not recorded; the element is one 6px-high child in a fixed-width track, so real-world risk is small — measure on a mid-range phone if `width` is kept.

**[Recording timer label]**: `web/src/screens/Recorder.tsx:154-156` (button styles `styles.css:54-60`)
Cause: state-driven layout text inside the button: `Stop (9s / 30s)` → `Stop (10s / 30s)` widens the button by one digit every second, so the sibling "Take a photo" button (`Recorder.tsx:159-163`) slides sideways while the pulse animates. `setElapsed` runs every 250ms (`Recorder.tsx:38`), but React bails on equal values, so it is an effective 1 Hz render, not 4.
Before: time inside the Stop button text.
After: take the timer out of the button and reserve its width:
```tsx
<button className="btn" type="button" onClick={stop}>
  <span className="dot" aria-hidden="true" /> Stop
</button>
<span className="tiny muted" style={{ display:'inline-block', minWidth:'7ch', fontVariantNumeric:'tabular-nums' }}>{elapsed}s / {seconds}s</span>
```
Verified: from code; visible as jitter rather than dropped frames.

## Checked and cleared (do not "fix")
- No `transition: all`; both transitions name their properties (`styles.css:59`, `styles.css:85`).
- No `will-change`; do not add it. The animated properties are `transform`/`opacity` (composited) except the one `width` finding.
- No JS animation: no `requestAnimationFrame`, no WAAPI, no Motion/Framer/GSAP in `web/src` or `package.json`. Recorder's interval is not a per-frame loop.
- No blur, no animated shadows/border-radius/background-position, no JavaScript-driven CSS variables, no list that re-renders per frame.
- The pulse runs on the busiest screen (camera preview + continuous SpeechRecognition, `Recorder.tsx:49`, `Recorder.tsx:85-104`) but is opacity-only, so it stays on the compositor — the right call.
- Button hover/press paint (`background`) is one small element at 120ms — fine.

## Verification status
From code + computed styles: all of the above. Needs a real device recording: only whether the `width` transition drops frames during the item swap on a slow phone; everything else is composite-only. Browser pass done in headless Chromium (Playwright); no source edits, no recordings captured. Reduced motion is not implemented — see the interrupt-ui and remove-animations reports.

## Top 3 fixes
1. `.progress > span`: switch `width` to `transform: scaleX()` (S — ~15 min; `styles.css`, `Attempt.tsx`, plus the static value in `Result.tsx`).
2. Stabilize the recording timer: fixed-width tabular label outside the Stop button (S — ~10 min).
3. No `will-change`; add a `@media (prefers-reduced-motion: reduce)` block that kills the transitions and pulse (S — ~10 min; cross-cutting, also required by the other reports).
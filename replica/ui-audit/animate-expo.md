# animate-expo audit — lektor EDU

**Verdict: off-stack.** The skill builds React Native / Expo animations with Reanimated 4 + Worklets, Gesture Handler, expo-router and expo-haptics. lektor EDU is a React 19 + Vite browser SPA with plain CSS (package.json:26-32); it has none of those packages and none should be added. What follows applies the skill's decision sequence — gate → purpose → cheapest tool → properties → timing → reduced motion — to the real CSS/JSX. Expo-only guidance (native sheets, NativeTabs, native stack transitions, haptics) was checked and rejected as having no web equivalent here.

## Expo guidance → this stack

| animate-expo assumes | lektor EDU reality |
| --- | --- |
| Reanimated 4 / Worklets, Gesture Handler, Expo Router, expo-haptics | React Router + browser defaults; no animation/gesture/haptic dependency (package.json:15-33) |
| Reanimated CSS transition / animationName | Plain CSS transitions and @keyframes — the same "cheapest tool" rule. The app has 2 transition declarations (3 properties) and 1 keyframe: web/src/styles.css:59,85,102-103 |
| Shared value + Gesture; UI thread | No drag or scroll-linked motion exists. Web counterparts are compositor-only transform/opacity and prefers-reduced-motion; no JS animation library is needed |
| 44pt touch targets; press, not hover | Directly applicable to this touch-capable UI (findings 3-4) |
| Haptics, native sheets/tabs, native stack animation | No reliable web equivalent; skip, keep browser/React Router defaults |

## Findings (ranked by impact)

### 1. The scoring screen's progress bar is fake and frozen (High)
web/src/screens/Result.tsx:102-110 renders a bar at a hard-coded `width: 60%` while an effect polls `/result` every 2 s (Result.tsx:81) until scores arrive. LLM scoring can take tens of seconds (server/src/llm.ts:103 allows a 45 s timeout per call; free-text answers are graded in batches of three, server/src/index.ts:439-446). Gate: occasional → animate. Purpose: state indication. Today the bar reads as 60% complete and then stops, i.e. broken.

Fix — replace the fake determinate bar with a transform-only indeterminate bar (the reduced-motion fallback is in finding 2). `role="progressbar"` without `aria-valuenow` is the correct indeterminate semantics:

```tsx
<div className="progress progress-indeterminate" role="progressbar" aria-label={t('result.scoring')} aria-valuetext={t('result.scoring')}>
  <span />
</div>
```
```css
.progress-indeterminate > span { width: 35%; animation: progress-slide 1.2s linear infinite; }
@keyframes progress-slide { from { transform: translateX(-100%); } to { transform: translateX(286%); } }
@media (prefers-reduced-motion: reduce) { .progress-indeterminate > span { animation: none; width: 100%; opacity: .35; } }
```
Ingredients: constant motion → `linear`; `transform` only; compositor work, no React render per frame.

### 2. Zero reduced-motion support; the only infinite animation runs anyway (High)
web/src/styles.css:102-103 pulses `.dot` forever, and the dot is rendered for the whole recording state (web/src/screens/Recorder.tsx:153-156). A live scan of the loaded stylesheets found 0 `prefers-reduced-motion` rules and `pulse` as the only keyframes. Hard Rule 4: reduced motion ships with the animation.

Targeted fix, so colour and labels still carry state:

```css
@media (prefers-reduced-motion: reduce) {
  .dot { animation: none; }
  .btn, .progress > span { transition: none; }
  .btn:active { transform: none; }
}
```
The static red dot plus "Stop (elapsed s / limit s)" still communicates recording. `useReducedMotion` maps to this media query; no JS hook is needed.

### 3. Touch targets below the 44 px floor (Medium)
Measured on the running app at 390×844 with Playwright: `.btn.ghost` is 36 px (styles.css:67; landing "Help", language toggle and sign-out at App.tsx:41-53,64-73), auth tabs are 43 px (styles.css:119-121), FAQ `summary` rows are 25 px (styles.css:176-177; Help.tsx:86-90), and the Home "send the link" button has inline `padding: 0; minHeight: 0` (Home.tsx:55).

Fix without growing the 36 px ghost visual — give it a transparent hit area, and add height to the cheap targets:

```css
.btn.ghost { position: relative; }
.btn.ghost::after { content: ""; position: absolute; inset: -4px 0; } /* 36px visual, 44px hit area */
.tabs button { min-height: 44px; }
.faq summary { padding-block: 10px; } /* 25px text row → 45px */
```
Remove the inline `padding: 0; minHeight: 0` from Home.tsx:55 so `.btn.ghost`'s target applies; keep the underline styling if wanted.

### 4. Press feedback is hover-only and not pointer-gated (Medium)
`.btn:hover` (styles.css:61,66), `.option:hover` (92), `.attempt-row:hover` (116) and `.sidebar a:hover` (188) are not wrapped in `@media (hover: hover) and (pointer: fine)`. Touch browsers keep the hover style after a tap. More importantly, options, attempt rows, sidebar links and tabs have no `:active` state, so the press moment — the feedback the skill says must happen on press-in — is silent. The selected state itself is covered (`aria-pressed`, Item.tsx:81; active route, App.tsx:89); this is about the 100-150 ms acknowledgement.

```css
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: var(--accent-strong); }
  .option:hover { border-color: var(--accent); background: #f4f7ff; }
  .attempt-row:hover { border-color: var(--accent); }
  .sidebar a:hover { background: var(--surface-2); }
}
.option, .tabs button, .sidebar a, .attempt-row {
  transition: background-color 120ms cubic-bezier(0.23, 1, 0.32, 1), border-color 120ms cubic-bezier(0.23, 1, 0.32, 1);
}
.option:active, .tabs button:active, .sidebar a:active, .attempt-row:active { background: var(--surface-2); }
```
`.btn:active { transform: translateY(1px) }` (styles.css:62) is fine at 120 ms; leave it.

### 5. Minor: generic easing and one width transition (Low)
`.btn` uses `ease` (styles.css:59; measured as `background, transform`, 0.12 s) instead of the skill's strong ease-out; `.progress > span` transitions `width` (styles.css:85) instead of a compositor `transform: scaleX()`. Both fire once per answer/click, so impact is small. If touched: `cubic-bezier(0.23, 1, 0.32, 1)` and `transform-origin: left`.

## Deliberately left alone (the gate says no)
- No landing/hero entrance animations and no route transitions: rare/one-time decoration; React Router's default is the platform default.
- Tabs switch without sliding (styles.css:119-121): tabs are peers; no animation is the correct call.
- No haptics: `navigator.vibrate` is inconsistent and unwanted on mobile web; the visual stands alone.
- No Reanimated / GSAP / WAAPI dependency: the two CSS animations above plus the reduced-motion block cover everything this app needs.

## What to feel-check in a real browser
- Phone at 390 px: hold each control; no sticky hover, every target reaches ~44 px, press reads immediately.
- DevTools → Emulate CSS prefers-reduced-motion: reduce: recording dot static, no bar slide.
- Trigger LLM scoring and watch the whole wait: no frozen bar; the result fetch still polls every 2 s and stops on score/error.

## Top 3 fixes
1. **Replace the fake 60% scoring bar with the transform-only indeterminate bar + ARIA.** Effort: S (~20 lines across Result.tsx and styles.css).
2. **Add the reduced-motion block and stop the pulse/transitions there.** Effort: S (~8 lines).
3. **Mobile interaction pass: 44 px targets, hover gated to fine pointers, `:active` on options/rows/tabs/nav.** Effort: M (~30 lines plus Home.tsx:55).

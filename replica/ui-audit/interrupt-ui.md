# interrupt-ui — lektor EDU

Read-only audit of the live app (http://127.0.0.1:5174) against `web/src`. No files changed.

**Verdict: no animation is non-interruptible.** All motion is CSS transitions/keyframes; there are no dialogs, menus, popovers, drawers, toasts, JS animations, or `isAnimating`/`animationend`/`transitionend` guards (grep of `web/src`). Rapid-toggle testing surfaced one real robustness bug in the one stateful widget (Recorder) and a missing reduced-motion path; everything animation-related passed.

## 1. Inventory (Workflow step 1)
- `.btn` transition `background, transform 120ms`; `:active { transform: translateY(1px) }` — `styles.css:59-62`
- `.progress > span` transition `width 200ms` — `styles.css:85` (used at `Attempt.tsx:70`, `Result.tsx:108`)
- `.dot` keyframes `pulse 1.4s infinite` — `styles.css:102-103` (rendered only while recording, `Recorder.tsx:153-157`)
- Recorder elapsed interval, 250ms — `Recorder.tsx:36-40`; not motion, cleaned up on state change/unmount
- Native `<details>` accordions (`Landing.tsx:76`, `Help.tsx:86`): no CSS animation — instant open/close
- Conditional renders (admin form `Admin.tsx:185`, delete confirm `Settings.tsx:127-142`, wait card `Result.tsx:102-111`): no motion, so nothing to wait for

## 2. Findings (Required Output Format)

| Where | Interrupted by | What happened | Fix |
| --- | --- | --- | --- |
| `.progress > span` (`styles.css:85`, `Attempt.tsx:70`) | target width changed to 20% mid-flight (was ~530px on the way to 90% of a 798px track) | Reversed smoothly from the current width: 530 → 504 → 449 → 379px over consecutive frames; no jump, no restart, no click blocked | None; CSS transition is natively interruptible |
| `.btn:active` (`styles.css:59-62`) | pointer released 40ms into the 120ms press | Transform returned from 0.47px → 0.29px → none; no jump | None |
| `.dot` (`styles.css:102-103`) | Stop clicked while pulsing (dot sits inside the Stop button) | Dot stays until `onstop` sets `uploading` (`Recorder.tsx:63`), then unmounts with the Stop button; no exit animation, no `animationend` dependency, so nothing is left half-done | None |
| Stop button (`Recorder.tsx:130-136`, `Recorder.tsx:153-157`) | second click / rapid double-tap before `onstop` sets `uploading` (`Recorder.tsx:63`) | Stop is still mounted; `recorderRef.current?.stop()` runs on an `inactive` MediaRecorder → `InvalidStateError` (uncaught) | Guard the state / null the ref before stopping (below) |
| Recording timer (`Recorder.tsx:154-156`) | second rollover 9 → 10 while recording | Stop button widens; "Take a photo" button moves right (`Recorder.tsx:159-163`) | Fixed-width tabular timer outside the button (see choreograph report) |
| All motion | `prefers-reduced-motion: reduce` (Playwright emulation) | `.progress` still `width 0.2s`; injected `.dot` still `pulse 1.4s infinite`; no media query in source or dist | Add reduce block (below) |

Stop-button guard:
```tsx
function stop() {
  recognitionRef.current?.stop();
  recognitionRef.current = null;
  const rec = recorderRef.current;
  recorderRef.current = null;            // a second click now no-ops
  if (rec && rec.state !== 'inactive') rec.stop();
  streamRef.current?.getTracks().forEach(track => track.stop());
  streamRef.current = null;
}
```
Reduced motion:
```css
@media (prefers-reduced-motion: reduce) {
  .btn, .progress > span { transition: none; }
  .btn:active { transform: none; }
  .dot { animation: none; }
}
```

## 3. What I tried that did not break
- CSS transition interrupted mid-flight (progress bar, sampled above) and press feedback interrupted mid-flight (button, sampled above): both reversed from current computed values; no restart from zero, no ignored clicks.
- The only keyframe loop has no end-state dependency, no `animationend`/`transitionend` handler, no `onAnimationEnd` anywhere in the codebase, and its element is removed immediately when recording stops.
- No `isAnimating` flag or animation-timed timeout exists; buttons are disabled only for network writes ("Saving...", `Item.tsx:184`, `Attempt.tsx:34`), not animations.
- No overlays or scroll-blocking layers; Escape, click-behind and focus-return paths are N/A.
- Reduced-motion on/off was checked; see the row above (fails).
- Only code reading + headless Chromium (Playwright), no real phone/finger test. The Recorder double-tap needs a real camera/mic permission flow to reproduce on hardware.
- Caveat: the live API returned an item whose `payload.kind` (`yes_no`) current `Item.tsx` does not handle, so the full answer→next-question click-through could not be exercised; progress-bar interruption was therefore tested by changing the inline width on the real `/attempt/:id` DOM.

## Top 3 fixes
1. **`Recorder.stop()` re-entry guard** — prevents an uncaught `InvalidStateError` on fast double-clicks/taps (S — ~5 min).
2. **Add `prefers-reduced-motion` support** — verified absent; the pulse and transitions currently ignore the OS setting (S — ~10 min).
3. **Reserve the timer's width** — remove the 1 Hz horizontal jump of the recorder row (S — ~10 min).
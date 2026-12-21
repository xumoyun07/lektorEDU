# review-animations — lektor EDU

Scope: the entire motion surface in `web/src` (no diff was supplied; the whole app is reviewed). Stack: React 19 + plain CSS (`web/src/styles.css`, 204 lines), no motion library. Measured against `STANDARDS.md`; no source edited. Commit `f8eb0b1`.

## Part 1 — Findings table

| Before | After | Why |
| --- | --- | --- |
| No `prefers-reduced-motion` rule anywhere (`web/src` grep = 0); movement at `styles.css:62` and an infinite pulse at `:102-103` | `@media (prefers-reduced-motion: reduce) { .btn:active { transform: none; } .dot { animation: none; } .progress > span { transition: none; } }` | Users who ask for reduced motion still get button movement and a pulsing indicator. Drop movement, keep state legible: the button label, the "Stop (N / N s)" counter, and the bar length still communicate. |
| `styles.css:85` — `.progress > span { transition: width 200ms ease; }` (used at `Attempt.tsx:70`, `Result.tsx:108`) | Set `--pct` on the span; `transform-origin: left center; transform: scaleX(var(--pct)); transition: transform 200ms var(--ease-out);` | `width` triggers layout and paint every frame; built-in `ease` is too weak for a deliberate state change. |
| `styles.css:88-94` and `Item.tsx:77-86` — `.option` has hover colour/border only; no `:active` | `.option { transition: transform 160ms var(--ease-out), background-color 120ms ease, border-color 120ms ease; } .option:active { transform: scale(0.97); }` | The most-used control in the test has no press feedback. The standard applies to every pressable element, not just `.btn`. |
| `styles.css:62` — `.btn:active { transform: translateY(1px); }` with `transform 120ms ease` at `:59` | `:active { transform: scale(0.97); }`; `transition: background 120ms ease, transform 160ms var(--ease-out);` | A 1px shift with built-in easing reads as a glitch, not a physical press; the standard cue is `scale(0.97)` at 160ms custom ease-out. |
| `styles.css:1-21` — no easing or duration tokens; `:85` hard-codes built-in `ease` for state | Add `:root` tokens `--ease-out: cubic-bezier(0.23, 1, 0.32, 1); --dur-press: 160ms; --dur-state: 200ms;` and use them for deliberate motion; keep `ease` for colour. | Two transitions already make timing decisions independently; without shared tokens the next animations drift. |

## Part 2 — Verdict

No feel-breaking regression and nothing worth deleting. The standards are otherwise respected: no `ease-in`, `scale(0)`, `transition: all`, or animation on a keyboard/high-frequency action; all durations are in budget; transitions retarget and the pulse is a continuous loop where keyframes are correct. The complete motion surface is two transitions and one pulse.

**Performance.** `styles.css:85` is the only non-GPU animation: `width` causes layout + paint on every frame, and the fix is cheap (`scaleX`). It is unlikely to drop frames on a 6px bar, but it fails the property rule and this is an automatic block criterion.

**Origin, physicality & cohesion.** The only press state is the 1px translation on `.btn` (`styles.css:62`); `.option` answer buttons, `.tabs button`, and `.attempt-row` have none. The button cue should be `scale(0.97)` at 160ms `var(--ease-out)`, and `.option` needs the same. The pulse (`:102-103`) is an appropriate opacity loop for a live recording state, but it is not reduced-motion aware.

**Accessibility.** `prefers-reduced-motion` is not handled anywhere. Hover motion does not exist (only colour and border changes), so pointer gating is not needed today; add it if hover movement is ever introduced.

**Decision: Block** — narrowly, on two automatic criteria: the non-GPU `width` animation with an easy GPU fix, and no reduced-motion handling. The existing motion is otherwise restrained, short, and appropriate for a crisp assessment product. Once the two blockers and the press-feedback polish land, this surface is an **Approve**.

## Top 3 fixes

1. **Add a reduced-motion block** for button press, pulse, and progress — **S**.
2. **Replace the progress `width` transition** with `transform: scaleX()` and `var(--ease-out)`; tokens in `:root` — **S**.
3. **Standardise press feedback**: `.btn` to `scale(0.97)` at 160ms `var(--ease-out)` and add `:active` to `.option` — **S**.

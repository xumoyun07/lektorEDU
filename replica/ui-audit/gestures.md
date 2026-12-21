# Gestures audit — lektor EDU

**Verdict: the core of this skill is N/A; the Touch checklist still applies.** This is a plain React 19 web SPA. A source search found no `onPointer*`, `pointerdown/move/up`, `setPointerCapture`, `onTouch*`, `onDrag*`, `touchstart`, motion values, drag handlers, drawers, sheets, swipe cards, reorder, pull-to-refresh or hold interactions; there are no dialog/popover/tooltip primitives and no Motion, Vaul, Base UI, Gesture Handler or animation package in `package.json`. Only taps on buttons, links, native selects and `<details>` exist. There is nothing to carry velocity, project momentum, rubber-band, dismiss on distance-or-velocity, or hand off mid-gesture. I did not recommend adding a drawer library.

**What I checked.** Playwright with `hasTouch: true` at 390px on `/app`, `/start`, `/settings`, `/help`, `/admin`, `/`, `/login`, plus CSSOM and source. No real phone was available, so the 120Hz motion-feel check the skill asks for is still open.

## Touch checklist findings

| # | Rule | Evidence | Fix |
| --- | --- | --- | --- |
| 1 | Hit targets ≥44×44 | Brand link 120×28, account ghost buttons 43×36 and 83×36 (`web/src/styles.css:67`), “Send the link” 85×24 because of inline `padding:0; minHeight:0` (`web/src/screens/Home.tsx:55`), FAQ `<summary>` 25px high (`styles.css:177`), Help search 21px high (`Help.tsx:74-81`, missing from the base input selector at `styles.css:71`), auth tabs 43px high (`styles.css:120`). Checkbox is 13×13 but its label is the hit area (`Setup.tsx:96-101`). | `min-height:44px` on `.brand`, `.btn.ghost`, `.tabs button`; remove the inline style and use `.notice .btn.ghost { position:relative } .notice .btn.ghost::before { content:''; position:absolute; inset:-10px -8px }` so the visual layout does not grow. Add `padding-block:10px; margin-block:-10px` to `.faq summary`. Add `input[type='search']` to the base field rule. |
| 2 | Gate hover for touch | Five unconditional hover rules (`styles.css:61,66,92,116,188`); CSSOM found zero `@media (hover:hover)` blocks. Backgrounds/borders stick after a tap. | Wrap those rules in `@media (hover: hover) and (pointer: fine) { … }`. |
| 3 | Feedback on touch-down | `.btn` has `:active { transform: translateY(1px) }` (`styles.css:62`) but `.option`, the main 25-per-run control, has no `:active` at all (`styles.css:88-94`). | `.option:active { transform: scale(.985); background:#e3ebff; }` and a 100ms transform transition; prefer `scale(.97)` for `.btn:active`. |
| 4 | Reduced motion | No `prefers-reduced-motion` rule exists. Under emulated reduce, `.dot` still runs `pulse 1.4s infinite` (`styles.css:102-103`) and button transitions remain active. | `.dot { animation:none }`, disable transform transitions under `prefers-reduced-motion: reduce`. Direct tracking stays enabled wherever it exists (none here). |
| 5 | `touch-action` / pointer capture | N/A: no custom drag. The only horizontal scroller is native `overflow-x:auto` on the mobile sidebar (`styles.css:200`); do not set `touch-action:none` there. | None. |
| 6 | Track/release, snap, rubber-band, velocity, hold asymmetry, spatial consistency | N/A: the app has no drag/sheet/hold surfaces. Native `<select>` menus are positioned by the OS. Delete-account uses a confirmation form, not a hold gesture, which is appropriate. | None. |

## Why this is a short report
The skill’s hard parts — 1:1 pointer tracking, velocity-seeded release springs, distance-or-velocity dismissal, catchable mid-flight sheets, asymmetric hold gestures — require a gesture that does not exist here. Building one would be adding a feature, not fixing this UI. The four issues above are the complete applicable surface.

## Top 3 fixes
1. **Bring every tap target to 44px** — topbar/brand/ghost buttons, inline “Send the link”, FAQ summaries, Help search, tabs. Effort: **S**.
2. **Guard hover behind `(hover: hover) and (pointer: fine)`** and add the missing `.option:active` press state. Effort: **S**.
3. **Honor `prefers-reduced-motion`** for the recording pulse and remaining transitions. Effort: **S**.

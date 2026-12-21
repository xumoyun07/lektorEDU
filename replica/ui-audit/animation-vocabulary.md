# Animation Vocabulary - lektor EDU

**Verdict: off-purpose as an audit, useful as a naming pass.** `animation-vocabulary` is a reverse-lookup glossary ("what's it called when..."). It defines no audit procedure and no output format and gives no implementation values. Applied here as requested, it yields (a) the exact name for every motion that exists in lektor EDU and (b) the right words for the fix prompts. No source edited; line numbers from the 2026-12-21 tree. Glossary descriptions below are quoted verbatim.

**Concurrent-edit note (16:49):** after this snapshot, other agents moved the progress fill to `transform` with a 200ms `cubic-bezier(0.2, 0, 0, 1)` tween, added a `prefers-reduced-motion` block, a 150ms question enter (fade + 4px slide) and a 1.2s indeterminate scoring bar. In glossary terms: **Tween** via **Scale** (defect 1 fixed), an **Enter** made of **Fade in** + **Slide in** (4px), a **Loop** of **Translate**, and a **Reduced motion** rule (now present). Top fixes 1 and 2 are partly applied; the naming map for the new motion is the one below.

## Existing motion, correctly named

- **Hover effect** — Visual change when the cursor moves over an element. Button background, option border/background, sidebar row and attempt-row border (`web/src/styles.css:59,61,92,116,188`). Only `.btn` declares a transition; the others snap.
- **Press / Tap feedback** — A subtle scale-down when an element is clicked, so it feels physical. What is built is a 1px `translateY` down on `.btn:active` (`styles.css:62`), so the behaviour is better named a **Translate**; the term for the intended effect is Press / Tap feedback.
- **Pulse** — A gentle repeating scale or opacity change to draw attention. The recording dot `.dot` (opacity 1 -> .35, `styles.css:102-103`) is a **Pulse** inside a **Loop** — An animation that repeats, a set number of times or infinitely. Tied to the live recording state, so the motion is purposeful.
- **Interpolation / Tween** — Generating all the in-between frames between a start and end value, so motion is continuous. The test progress fill is tweened over 200ms through `width` (`styles.css:85`); that is a **Tween** of a layout property, not a composited **Scale**.
- **Stepped animation** — An animation that is divided into discrete steps, like a countdown timer. The recorder's "Stop (Ns / 30s)" label updates every 250ms (`web/src/screens/Recorder.tsx:36-40,154-156`). Its digits need **Tabular numbers** — Fixed-width digits so numbers don't shift around as they change. Essential for tickers, timers, and counters. No `font-variant-numeric` is set anywhere in `styles.css`.
- Tabs switch instantly: no **Enter / Exit**, no **Crossfade**, no **Page transition** (`styles.css:120-121`).

Not present anywhere in `web/src`: Fade in / Fade out, Slide in, Scale in, Pop in, Reveal, Stagger, Orchestration, Page transition, View transition, Scroll reveal, Scroll-driven animation, Parallax, Crossfade, Morph, Shared element transition, Layout animation, Accordion / Collapse, Direction-aware transition, Hold to confirm, Drag, Swipe to dismiss, Rubber-banding, Shake / Wiggle, Ripple, Spring, Marquee, Alternate, Orbit, Float, Idle animation, Skeleton / Shimmer, Text morph, Number ticker, Typewriter, Line drawing, Before / after slider. Grep for `@keyframes|animation:|transition:` returns only the four lines above (`styles.css:59,85,102-103`).

## Words that change the fixes

- **Easing** — The rate at which an animation speeds up or slows down. Every transition uses the CSS keyword `ease`. **Ease-out** — Starts fast, ends slow. The default for most UI and anything responding to the user. Use Ease-out everywhere via one **Cubic-bezier** — A custom easing curve you define for precise control. Suggestion: `cubic-bezier(0.22, 1, 0.36, 1)`. **Duration** — How long an animation takes. 120ms for press/hover and 200ms for the fill is already in range.
- **Reduced motion** — Respecting the user's prefers-reduced-motion setting by toning down or removing motion. Missing: no such rule exists, so the **Pulse** runs for everyone.
- **Purposeful animation** — Motion should serve a function — orient, give feedback, show relationships — not just decorate. Do not add a **Page transition** between questions, a **Skeleton / Shimmer** (A placeholder with a moving sheen shown while content loads.) or **Idle animation** to the result gauge; the result page's moment works as a still figure.
- **Frequency of use** — The more often a user sees an animation, the shorter and subtler it should be. The 25-question loop is the highest-frequency surface, so the progress tween is the only motion it should keep.

## Optional content moment, named
If the score is to arrive rather than just appear, the term is a **Number ticker** — Digits rolling or counting up to a value. — used once on the final score, with **Tabular numbers** and a **Reduced motion** off-switch. The glossary has no word for a gauge filling; the nearest are **Line drawing** — An SVG path that draws itself in, like an invisible pen tracing it. — and a **Tween**. It also has no term for focus rings, elevation or overlay blur; say so rather than inventing one.

## Exact fix for the two defects
```css
.progress > span { transform-origin: left; transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1); }
@media (prefers-reduced-motion: reduce) {
  .dot { animation: none; }
  *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; }
}
```

## What this skill cannot do here
It cannot judge colour, spacing, type, copy or layout, and it cannot say whether a motion is good; use unslop and taste-copywriting for those. This report only names and maps; it does not set the design.

## Top 3 fixes
1. Rebuild the fill as a **Tween** on `transform: scaleX()` (a composited **Scale**) with one **Ease-out** **Cubic-bezier**, 200ms, instead of animating `width` - **S** (15 min).
2. Add **Reduced motion** (stop the **Pulse** **Loop** and transitions), make button presses a real **Press / Tap feedback** at `scale(0.98)`, and give the recorder timer **Tabular numbers** - **S** (30 min).
3. Use four terms in review prompts - **Hover effect**, **Press / Tap feedback**, **Pulse**, **Stepped animation** - and decide whether the final score gets an optional **Number ticker** - **S** (30 min decision; **M** if built).

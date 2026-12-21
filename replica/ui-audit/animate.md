# animate — build specs for lektor EDU

Read-only application of `animate`: the skill normally writes code, so this audit writes none and instead states each build exactly. Stack: React 19 + Vite + plain CSS; no motion, icon, or component library. Commit `f8eb0b1`.

## Gate baseline

- **Motion surface:** two CSS transitions (`web/src/styles.css:59,85`), one looping keyframe (`:102-103`), no JS/WAAPI motion, and **zero** `prefers-reduced-motion` rules (grep across `web/src`). No easing or duration tokens exist (`:1-21`).
- **Personality:** calm, editorial, credible assessment product. The 25-question run should feel crisp and near-instant; the only real delight budget is the result screen, seen once per run.
- **Frequency gates:** answer options / Next / question swap = tens per day during a run, so near-imperceptible only. Result, scoring wait, certificate = occasional/rare. Sidebar, language toggle, routes = 100+/day, so no animation.
- **Token prerequisite:** add to `:root` in `web/src/styles.css` (`:1-21`): `--ease-out: cubic-bezier(0.23, 1, 0.32, 1); --dur-swap: 150ms; --dur-press: 160ms; --dur-reveal: 250ms;`. The file has no motion tokens today; reuse these names.

## 1. Result reveal — gauge + subscore bars (highest leverage)

**Where:** `web/src/screens/Result.tsx:19-53` (Gauge/Bar), rendered at `:117-137`; the same bars are in `web/src/screens/Share.tsx:57-66`.

**Gate:** Rare (once per completed run), so standard animation plus the small delight budget is allowed. Purpose: preventing a jarring change — the gauge and eight bars appear at final value in one frame. Animate structure only, never the score numerals (`Result.tsx:36,48`).

**Ingredients:** CSS transitions + `@starting-style` (no JS, no library). Bars: `transform: scaleX(0)` → `scaleX(value/100)`, origin left, 250ms `var(--ease-out)`, 40ms stagger. Gauge `<svg>`: `opacity: 0; scale(0.96)` → settled, 250ms. The track stays visible, so a zero-length fill encodes a length, not an object appearing from nothing.

```tsx
// Result.tsx — add `import type { CSSProperties } from 'react';` and a delay prop to Bar.
// Bar (line 50) span becomes:
<span style={{ '--pct': pct / 100, '--delay': `${delay}ms` } as CSSProperties} />
// Call sites: <Bar ... delay={i * 40} /> for INDIVIDUAL (i=0-3) and INTEGRATED (i=4-7). Gauge (line 25): add className="gauge-svg" to <svg>.
```

```css
.subscore .bar > span {
  transform-origin: left center; transform: scaleX(var(--pct, 0));
  transition: transform var(--dur-reveal) var(--ease-out);
  transition-delay: var(--delay, 0ms);
  @starting-style { transform: scaleX(0); }
}
.gauge-svg {
  transform-origin: center;
  transition: opacity var(--dur-reveal) var(--ease-out), transform var(--dur-reveal) var(--ease-out);
  @starting-style { opacity: 0; transform: scale(0.96); }
}
@media (prefers-reduced-motion: reduce) {
  .subscore .bar > span { transition: opacity var(--dur-reveal) var(--ease-out); transition-delay: 0ms; @starting-style { opacity: 0; transform: none; } }
  .gauge-svg { transition: opacity var(--dur-reveal) var(--ease-out); @starting-style { opacity: 0; transform: none; } }
}
```

Mirror the span markup in `Share.tsx:57-66` so shared results match, or extract the Bar component.

**Feel-check:** DevTools Animations at 10% — bars grow left→right in order, gauge settles without a pop, numerals never move. Emulate reduced motion: fades only. Let scoring poll and confirm the reveal runs once as results arrive, not on each 2s poll.

## 2. Question swap — bridge the 25 content changes

**Where:** `web/src/screens/Attempt.tsx:72-74` — the card wraps `<ItemView key={item.id}>`.

**Gate:** Tens/day (25 per run), so near-imperceptible only. Purpose: preventing a jarring change (question, options, and photo teleport). Passes only if restrained: 150ms, 8px, no stagger, never blocking.

**Ingredients:** keyed wrapper; CSS transition + `@starting-style`; `opacity` + `translateY(8px)`; 150ms `var(--ease-out)`.

```tsx
// Attempt.tsx:72-74 — the wrapper key remounts ItemView; the old ItemView key becomes redundant.
<div key={item.id} className="item-enter">
  <ItemView item={item} onSubmit={handleAnswer} busy={busy} />
</div>
```

```css
.item-enter {
  opacity: 1; transform: translateY(0);
  transition: opacity var(--dur-swap) var(--ease-out), transform var(--dur-swap) var(--ease-out);
  @starting-style { opacity: 0; transform: translateY(8px); }
}
@media (prefers-reduced-motion: reduce) {
  .item-enter { transition: opacity var(--dur-swap) var(--ease-out); @starting-style { opacity: 0; transform: none; } }
}
```

**Feel-check:** Next through several questions and double-click; no flash of the old question, no restart, input immediately usable. On a mid-tier phone the question text must not visibly lag the progress bar; reduced motion shows only a fade.

## 3. Press feedback — answer options and buttons

**Where:** `web/src/screens/Item.tsx:77-86` (`.option` buttons) and `web/src/styles.css:59-62` (`.btn`).

**Gate:** Tens/day (every answer and primary action), so near-imperceptible only. Purpose: feedback; `:active` is a real press, so no hover gating is needed.

**Ingredients:** CSS transitions; `scale(0.97)` on `:active` (within the 0.95–0.98 cue range); 160ms `var(--ease-out)` for transform; 120ms `ease` for colour.

```css
.btn { transition: background 120ms ease, transform var(--dur-press) var(--ease-out); }
.btn:active { transform: scale(0.97); }
.option { transition: background-color 120ms ease, border-color 120ms ease, transform var(--dur-press) var(--ease-out); }
.option:active { transform: scale(0.97); }
@media (prefers-reduced-motion: reduce) {
  .btn { transition: background 120ms ease; }
  .btn:active, .option:active { transform: none; }
  .option { transition: background-color 120ms ease, border-color 120ms ease; }
}
```

**Feel-check:** Hold an option and a button; the label shrinks with the surface, selected border and focus ring stay crisp. On touch there is no sticky hover. Reduced motion: colour feedback only.

## Rejected at the gate

- **Score count-up** (`Result.tsx:36,48`): functional data the user is reading; moving numerals hurt legibility. Animate the bars and gauge only.
- **Route, sidebar, and language swaps** (`App.tsx:41-53,85-107,153-172`): core navigation, 100+/day, often keyboard-reachable. No animation, ever.
- **Hover lifts on buttons/options/rows** (`styles.css:61,92,116`): colour already signals hover; tens/day, no spatial story, and touch fires false hovers.

## Top 3 fixes

1. **Result reveal** — bar and gauge mount reveal; the one place the delight budget is earned. **M** (one component + ~20 lines of CSS, plus Share parity).
2. **Question swap** — 150ms opacity/8px bridge on the keyed card. **S**.
3. **Press feedback** — `.option` and `.btn` scale(0.97) at 160ms `var(--ease-out)`. **S**.

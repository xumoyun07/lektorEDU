# hairline-create — lektor EDU

**Verdict: not applicable (off-stack for this project).** The skill writes one isometric line figure as `<name>.js` against the fixed `kernel.js`/`bench.html`, builds `hairline-<name>.html` with `build.mjs`, and checks it with `look.mjs` (which installs `playwright-core` and renders eight views). None of that machinery is present in `lektor EDU`, no figure was requested, and the deliverable — a self-contained HTML page with a pointer-driven isometric figure — is not a React component and would not ship inside this SPA. The app is React 19 + plain CSS with no animation library, no SVG library, no icon library; adding the Hairline kernel for one figure would be the largest runtime dependency in `web/`.

## What the skill's rules still say about this app

| Hairline rule | Mapping here | Verdict |
| --- | --- | --- |
| One figure, one idea; rest pose is the thumbnail | The result gauge (`Result.tsx:19-39`) is a measurement, not a figure; its rest state is the score arc, which is useful data. No second idea belongs there. | Keep the gauge static; don't turn it into a character. |
| Say it with geometry, never labels/numbers on the drawing | The gauge does the opposite correctly: the number is HTML beside the SVG (`Result.tsx:36`), the SVG carries `role="img"` + the caption. Labels live in `read.textContent`. | Pass. |
| No colour, fill or glow; one stroke, `sil`/`hi` | The app's marks/illustrations use flat fills and hard-coded hexes (`scene-1.svg`, `favicon.svg`). Not a Hairline problem, but the palette rules live only in CSS tokens (`styles.css:1-21`) while SVGs carry their own `#dbeafe` etc. | Noted, low priority. |
| Use `register(stage, tick)` with springs/tweens — no timers, rAF or CSS animation | The app's only animation is the CSS `pulse` on `.dot` (`styles.css:102-103`, 1.4s infinite), with no `prefers-reduced-motion` fallback. | The real motion gap is one media query, not a figure. |
| Test the pointer against rest/target pose, not a transient frame | No pointer-driven motion exists; nothing to test. | n/a. |
| Never build a box with twelve edges; compose parts | The empty state is one line of text (`Home.tsx:82-86`, "No runs yet. The first one takes 15 minutes."). If any place earns a figure, it is this — but one static SVG is enough; a JS figure for a free single-machine tool is cost without a job. | Recommend no figure. |
| No timer/rAF; the page's play button drives the tour | The scoring wait shows a **hard-coded 60% bar** (`Result.tsx:108`, `width: '60%'`) that never moves; Home says "ready in under a minute" (`Home.tsx:99`). That is fake state, not animation. | Fix the honesty of the state, not its motion. |
| A figure plays only via `?play=1`/tour, never itself | The `.dot` pulses on its own forever while recording; under reduced motion it should stop. | Add the media query. |

## If the owner still wants a Hairline figure

- It is a design deliverable, not app code: run the skill in its own working folder, keep `hairline-<name>.html` and its look sheet under `replica/design/`, and treat the concept choice as the owner's (the skill's step 1 needs a human to pick; this audit has no one to ask and no concept was requested).
- Do not embed the kernel in `web/` or replace the gauge, the recorder dot, or the empty state with it; nothing in the product currently needs a pointer-responsive figure. The strongest candidate would be an external illustration for the empty runs state, and a static SVG serves it better.
- There is no real figure to inspect, so no `--answer`/`--edge` check, no tour and no look sheet can be produced here; saying otherwise would be fabricated verification.

## Top 3 fixes

1. **Don't add a Hairline figure.** Keep the result gauge static and labelled; spend the effort on the real defects (a11y floors, missing fonts, the 320px overflow) listed in the sibling reports. Effort: **S** (decision, no code).
2. **If an empty-state or illustration asset is wanted, make it one static, token-coloured inline SVG** (or reuse the brand monogram), with a `prefers-reduced-motion`-safe presentation — not a JS engine. Effort: **S**
3. **Give the one existing motion a reduced-motion fallback and replace fake progress:** stop `.dot` pulse under `prefers-reduced-motion` (`styles.css:102-103`) and drop the static 60% bar in `Result.tsx:108` for an honest pending state. Effort: **S**

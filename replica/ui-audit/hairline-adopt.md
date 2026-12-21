# hairline-adopt — lektor EDU

**Verdict: not applicable as written (off-stack).** The skill takes one `.svg` the owner supplies, rebuilds its object as an isometric line figure on the engine of `@lucasmarkes/hairline`, gives it a pointer gesture, and hands over a figure built by the skill's `read.mjs` / `validate.mjs` / `look.mjs` / `bench.html`. This project is a React 19 + Vite SPA with plain CSS; `@lucasmarkes/hairline` is **not installed** (`package.json` dependencies: express, pg, zod; dev: react, react-dom, react-router-dom, vite, typescript), no `.svg` was handed over, and `web/src` contains no Hairline figure or icon set. A standalone HTML figure is not a shippable artefact of this SPA. Running the skill verbatim would create an orphan HTML file, not improve the app.

## What is actually in the repo

| Asset | What it is | Where used |
| --- | --- | --- |
| `web/public/img/favicon.svg` | Own monogram: rounded blue square, white `l` path, **warm dot** | browser tab only |
| `web/src/App.tsx:35`, `styles.css:45` | `.brand-mark`: a **text letter `l`** in a CSS square — no dot | header, certificate (`Certificate.tsx:23`), share (`Share.tsx:42`) |
| `web/public/img/scene-1..3.svg` | Flat generated street/shop illustrations (rectangles + circles), aria-labelled `<svg>` role=img | question images via `seed.ts:12` for `write_photo` prompts |
| `web/public/img/product-result.png` | Real result-screen screenshot, 1440×900 | landing hero (`Landing.tsx:30`) |
| `web/src/screens/Result.tsx:25-35` | The only inline SVG in `web/src`: the score gauge arc, data-driven, `role="img"` + `aria-label` | result screen |

There is no isometric line identity and no owner-supplied drawing. The skill's core rule — the drawing gives identity, the figure is rebuilt with its parts, never animated or traced — maps only to the monogram/illustration question.

## What genuinely maps

1. **One drawing, many places.** The brand's drawing exists twice with different geometry (`favicon.svg` has the warm dot, the React mark does not). Under this skill's logic the object and its parts are fixed: rounded square + `l` + dot. Use the SVG geometry (an inline `<BrandMark/>` or `<img src>` with the dot) in the header/certificate/share instead of the CSS letter, and pass the wordmark as text beside it (as today with `aria-hidden`). The dot comes from the brand, not decoration; at 28px it still reads.
2. **Do not animate an SVG directly; a gesture is a rebuild.** The app has no pointer-responsive art and should not grow one on the item/result screens — those are timed answering and a measured score; a pointer-driven figure next to the score is decoration competing with data. The gauge may stay a static, labelled chart.
3. **Ownership.** The monogram is the project's own (D43); the scene SVGs are generated in-repo, not third-party marks. Nothing here is someone else's logo, so the hand-over warning does not apply.
4. **Delivery mismatch.** If a figure is ever wanted, Hairline ships a single self-contained HTML file with its kernel; adopting it inside React needs a port of `kernel.js`, which adds an engine dependency for a decorative object. Recommend **not** doing that — if the owner wants the look, run `hairline-create` outside the app and keep the result in `replica/design/` as a design artifact.

## What would be needed to run it for real

- An owner-supplied `.svg` (the favicon monogram is the only candidate), then `node read.mjs favicon.svg` and the skill's build/look pipeline in its own folder; Node is available, the project uses the root `node_modules`.
- `@lucasmarkes/hairline` installed, and a decision about where the resulting figure lives. None of that exists today, so there is nothing to verify.

## Top 3 fixes that came out of its principles

1. **Unify the brand mark on the favicon geometry** — render the SVG mark (with the warm dot) in the header, certificate and share pages instead of the CSS `l` (`App.tsx:35`, `Certificate.tsx:23`/`Share.tsx:42`). One drawing, one source. Effort: **S**
2. **Decide the scene images deliberately** — `scene-1..3.svg` are flat geometric drawings standing in for `write_photo` photographs; if scenes remain vector placeholders, label them as illustrations and keep them consistent in style and palette (they currently don't use the design tokens). No Hairline required. Effort: **S**
3. **Keep pointer-responsive figures out of the test surface; if one is ever adopted, ship it as a design artifact under `replica/design/`, not in `web/src`.** No code change. Effort: **S** (decision)

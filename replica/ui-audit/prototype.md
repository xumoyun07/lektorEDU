# prototype — lektor EDU

**Verdict: not an audit skill, but on-stack for a follow-up build.** `prototype` builds several genuinely different versions of one UI piece behind a picker; it explicitly does not review existing UI. Under this read-only brief I did the Phase 1–3 work and the Phase 4 plan for the highest-leverage piece, and built nothing (Hard Rule 1).

Snapshot: `HEAD` f8eb0b1 + working tree, production build `index-DZXkiKCL.js` (2026-12-21 16:49:25). Another agent was editing `web/src` during this audit.

## Phase 1 — Scope

**Piece: the Result score hero** — the first card on `/result/:id`: `<Gauge>` + "Your estimate" + two pills + disclosure (`web/src/screens/Result.tsx:19-40`, `123-135`; styles `web/src/styles.css:111-112, 89-92`). Why this one: it is the payoff of the whole 15-minute run, the only screen every candidate reaches, and the current semicircular gauge is the most generic component in an otherwise specific product. Offer the landing hero and the question card as follow-up runs.

**Brief:** show a 10–160 practice estimate, honestly labelled as not a certificate, with the 25-question count and earned points, inside the existing result page at 390px and 1440px, using the product's tokens and voice.

## Phase 2 — Recon

- **Stack:** React 19 + Vite + TypeScript SPA, React Router 7, plain CSS, no animation/component/icon library (`web/package.json`, `web/src/main.tsx`).
- **Tokens (`web/src/styles.css:1-22`):** bg `#f6f7fb`, surface `#fff`, surface-2 `#eef1f8`, border `#dce1ec`, border-input `#7d8799`, text `#101828`, muted `#5a6478`, accent `#1f4bb8`, accent-strong `#173c96`, warm `#d97706`, warm-soft `#fdf3e4`, danger `#b42318`, success `#1d4ed8`; radii 8/12/20; one shadow; `Inter Variable` body + `Source Serif 4 Variable` display, both loaded via Fontsource (`main.tsx:4-5`). Motion: no tokens yet — inline `cubic-bezier(0.2, 0, 0, 1)`, 150–250ms, reduced-motion block at `styles.css:225-229`.
- **Personality:** plain-spoken, honest, anti-hype, document-like. Serif numerals, blue ink, warm notices, no gamification. Variants may be confident but not playful.
- **Context:** `.app-main` in a 214px-sidebar / 1fr grid (`styles.css:193`); ~756px wide on desktop, ~350px on a 390px phone; card padding 28/20, radius 20/12. It sits directly above "Where the score comes from" and the share card.
- **Must keep:** the disclosure (not proctored, not a certificate), "out of 160 - estimate", 25 answered, points earned, readable at 390px, WCAG AA, keyboard/AT semantics of the SVG (`role="img"`, `aria-label`).

## Phase 3 — Directions (3 variants, distinct axes)

| # | Variant | Axis | Wins when | Cost |
| --- | --- | --- | --- | --- |
| 1 | **Report Card** | Editorial/print document: score as a large serif numeral in a ruled table, no arc | The product's honesty and exam seriousness should lead | Less immediate progress feel; relies on typographic scale to stay strong on a phone |
| 2 | **Scale** | Spatial context: a 10–160 horizontal scale with the score marked plus the 8 subscores inline | The number alone means nothing to a first-time candidate | More elements and labels; needs a text equivalent and must not invent CEFR bands the score does not support |
| 3 | **Marquee** | Single-number hierarchy: 120px+ Source Serif numeral, no card chrome, one-line plain verdict | Result is screenshot-shared and should be remembered | Eats vertical space; subscore discovery moves lower; strongest risk of looking like a reward badge |

All three keep the same copy, disclosure, pills and tokens; they diverge on layout, hierarchy and reading model, not on colour. Motion: static by default; if a variant counts up or draws a rule, use a single 250–400ms ease-out, transform/opacity only, no layout animation, and skip it under `prefers-reduced-motion` (the skill's craft bar).

## Phase 4 — Harness plan (not built)

1. Add an isolated route `/prototypes/result-score` in `web/src/App.tsx` (outside `Guard` and not linked from production nav), with `web/src/prototypes/result-score/Harness.tsx`, `ReportCard.tsx`, `Scale.tsx`, `Marquee.tsx`. Nothing in production imports from that folder.
2. Harness renders one variant at a time, full size, in realistic surroundings: real scored result (this audit's attempt scored 110/160 with 25 answered), inside the real shell, at 390 and 1440.
3. Build the picker verbatim from `PICKER.md`: dark glass pill bottom-centre, highlight slide, `1–3`/`←`/`→` switch, `?v=2` persisted, `data-ready` after first paint, no animation on variant swap. Piece is mid-page, so no `data-position="top"` override.
4. Verify every variant, keyboard, focus, console clean, both widths; screenshot each.
5. Present the table above and stop for the user's choice; Phase 6 integrates only the picked variant and deletes the surface.

## What does not map

- No framework-specific requirement in the skill: it is stack-agnostic; the React/Vite branch (isolated route + components) applies directly.
- Phases 5–6 (verify/hand-off, promote) need a human choice, so they do not belong to an audit.
- Do not reuse the current `.gauge` SVG as a shared base for all three — that would collapse the divergence to colour/size.

## Top 3 fixes

1. **Build the picker surface** at `/prototypes/result-score` with the three variants above and the verbatim `PICKER.md` chrome, then screenshot each at 390/1440 — **M** (route + 3 components + picker wiring, ~1–2 hrs).
2. **Add shared motion tokens** (`--ease-out`, `--dur-question`, `--dur-result`) to `web/src/styles.css:1-22` and replace the inline cubic-bezier values in `styles.css:217,220` so prototypes and production share one curve — **S**.
3. **Wire real data and keep the disclosure** in every variant (pass `scores`, `items.length`, `total` from the result payload rather than hard-coded numbers) — **M**; add a `role="img"` + label or visible text equivalent for variant 2's scale.

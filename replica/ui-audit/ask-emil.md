# ask-emil — routing for lektor EDU

**Situation.** An existing React 19 + Vite SPA (15 screens, one 182-line stylesheet), past its first full build, audited read-only. The audit found verified defects, not a need for new features. Per this skill's rule I read the recommended skills' `SKILL.md` before naming them: `break-ui` and `mobile-native`.

## Recommend: `/break-ui`

**Why (one sentence):** the first confirmed break is data-shaped — a realistic long email (`averyveryverylongemailaddressforthetopbar+…@example.com`) makes the signed-in shell **573px wide at a 320px viewport** (`App.tsx:63` has no wrapping, `.topbar` at `styles.css:43` cannot shrink it) — and `/break-ui` is the skill that throws exactly that kind of data at every screen before shipping.

Evidence it would act on: `/app` at 320 with that account: `scrollWidth 573`, email span 424px, `overflow-wrap: normal`; the same account has a long hyphenated name in the greeting. Other surfaces break-ui would feed: empty runs (`Home.tsx:82-86`), 1 run, 1,000 runs; long name on `/certificate` (`cert-name` 40px, `styles.css:143`); long prompt/response slices in `/result`; long subject/body in `/help`; admin tables.

**Next after it: `/mobile-native`.** D20 (`decisions.md:28`) commits to iPhone Safari / Chrome Android and an installable PWA. The platform layer is untouched: no manifest or service worker, no `(hover: hover)` guard on `.btn:hover`, `.option:hover`, `.attempt-row:hover` (`styles.css:61,92,116`), no safe-area/tap-highlight/touch-action rules, no `::selection`/scrollbar-color. That is mobile-native's remit, not break-ui's. (Ask-emil's own rule: one skill, plus the next to reach for.)

## Other situations in this project — where they route

| Situation found | Route |
| --- | --- |
| Long emails/names/empty/one/many states in the shell | `/break-ui` — now |
| "Works in Chrome, feels wrong on my phone"; PWA (D20) | `/mobile-native` — next |
| Hero image has no intrinsic size; measured **CLS 0.054** with a 2.5s image delay (`.hero-shot`, `Landing.tsx:30`, `styles.css:164`) | `/fix-layout-shift` after the two above |
| Landing is 259 words per 900px screen and the generic hero→cards→steps→table→FAQ→CTA shape | Outside this router: `hallmark` audit (done separately) / `impeccable` |
| Inter + Source Serif 4 never load (D42) | Not a UI-library pick: install `@fontsource/inter` + `@fontsource/source-serif-4`, record it via the `learn-taste` write step |
| Should anything animate? | No. Only 3 motion lines exist (`styles.css:59,85,102`); do **not** run `/find-animation-opportunities`. The pulse's missing reduced-motion fallback is the real issue; `/remove-animations` could subtract it. |
| Admin needs a dialog/toast later | `/pick-ui-library` when that task arrives — don't hand-roll |

**Not now / off-stack here:** `/prototype` and `/ui-research` (the look is already locked by D41–D43, not unsettled); `/animate`, `/choreograph`, `/gestures`, `/animate-expo`, `/ask-sonner` (no motion system, no gestures, no React Native, no toast library installed). The main flow's step 4 (`/learn-taste`) is attempted in this audit; it cannot write until the owner answers its questions.

**Honest caveat:** ask-emil produces a route, not fixes. The defects above are proven in the sibling reports; this file only says which skill owns each.

## Top 3 fixes

1. **Run `/break-ui` on `/app`, `/settings`, `/result`, `/certificate`, `/help`, `/admin`** with one worst-case fixture (long name, long email, long prompt, empty/one/huge runs) behind the dev toggle. It will reproduce the 320px overflow and find the rest. Effort: **S** (fixture + toggle), fixes per finding after `fix all`.
2. **Run `/mobile-native` for D20:** manifest + icons + service worker/offline shell, `(hover: hover)` gating, tap-highlight and safe-area rules, then test on real iPhone Safari and Android Chrome. Effort: **M** (L with offline shell).
3. **Then `/fix-layout-shift`:** give the hero image `width`/`height` (or `aspect-ratio: 1440 / 900`) and `fetchpriority="high"`; re-measure CLS. Effort: **S**.

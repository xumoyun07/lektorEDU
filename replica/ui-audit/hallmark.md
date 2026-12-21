# Hallmark audit — lektor EDU

Target: public pages `/`, `/login`, `/help` plus the signed-in app shell (`/app`), 320–1920. Read-only; no source file changed. Method: `sloplint.mjs --url http://127.0.0.1:5174/ --url …/login --url …/help --genre editorial --render --before` → **5 FAIL, 10 REFLEX, 3 WARN**; static `sloplint web/src/styles.css` → **20 FAIL, 49 REFLEX, 4 WARN**; Playwright probes at 320/375/390/1280/1440, long-fixture sign-up, keyboard/focus walk, layout-shift trace.

**Pre-flight.** No `DESIGN.md`; the locked system is the owner's `replica/decisions.md` D41–D43: deep blue `#1f4bb8`, warm `#d97706`, neutral grey, **no green**, AA floor; Inter (UI) + Source Serif 4 (result headings), self-hosted via fontsource; monogram SVG. Stack: React 19 + Vite, 182-line plain CSS, no Tailwind/component/icon/animation library. The declared faces are not loaded (0 FontFace entries). No `.hallmark` log. Not a Hallmark build, so gate **20** (stamp) and **7b** (pure-white paper) are not assessed; the owner's system overrides Hallmark's theme preferences. Genre inferred: editorial for `/`, modern-minimal for the app.

**Read**
- **For:** a free adaptive English practice test; one visitor action: *Start a free run*.
- **Works and stays:** the real result screenshot in the hero (47c clean, 1440×900 loaded); the honesty disclosure where it matters; all hero content inside 1280×800 (h1 top y=138, CTA bottom y=401); text tokens clear AA (muted 5.95:1, accent 7.62:1, white-on-accent 7.62:1); no invented proof (46a clean); 44px controls; no horizontal scroll on `/` at 320/390; reduced to plain CSS.
- **Reads as generated:** one card recipe top to bottom — hero → two cards → three numbered steps → 8-row feature table → FAQ → full-bleed accent CTA (8/85); every section separated the same way (1px border + 48px padding, 9/59); 27px h2 under a 44px hero (78); no signature beyond the product shot; landing display uses Inter, not the system's Source Serif role.
- **Broken:** the intended type never loads; field edges 1.31:1; focus ring misses 3:1 on `--bg` and on the accent CTA; the copy says the camera was recorded when only audio is uploaded; a long email blows the app shell to 573px at 320; motion has no reduced-motion path; no `overflow-x` guard.

## Floor findings

| Gate | Where | Finding | Exact fix |
| --- | --- | --- | --- |
| 58 | `/` at 1440 from y=1250; `/help` from y=250 | **259 words** on one landing screen; **432 words** on one help screen (budget ~80) | Cut the feature table to 3–4 rows and fold the rest into steps; split `/help` articles into topic groups/sections with a head and 3–4 visible answers |
| 40 | `styles.css:5,71-75,63,180` | Field edge `#dce1ec` on `#fff` = **1.31:1** (needs 3:1, confirmed FAIL on `/login`, `/help`); focus ring `--warm` = **2.98:1** on `--bg`, **2.39:1** on `--accent` | Add `--field-border: #7d8799` (3.62:1 on white; 3.38:1 on `--bg`) for inputs/select/textarea; make the ring two-tone (3px `--on-accent` + outer `--accent-strong`) so it clears 3:1 on white and on the CTA band |
| 34 | `styles.css:24-33`; `App.tsx:63`; `styles.css:43` | `html, body` lack `overflow-x: clip`; at 320 with `avery…@example.com` `/app` is **573px** wide (email span 424px, `overflow-wrap: normal`) | `html, body { overflow-x: clip }`; give `.topbar .row { min-width: 0 }` and the email `overflow-wrap: anywhere` (or truncate it with ellipsis and a `title`) |
| 48 / 7a | `styles.css:82,92,93,101,152,171,178-180,189`; `Settings.tsx:124` | 10 colour literals outside `:root` + pure `#fff`/`#000` (static sloplint FAILs) | Lift into tokens: `--surface-success`, `--surface-hover`, `--surface-selected`, `--border-danger`, `--surface-on-accent` |
| 27 / 10a | `styles.css:85,102-103,59` | `.progress > span` transitions **width**; `.dot` runs an infinite `pulse`; no `prefers-reduced-motion` anywhere | Set progress with `transform: scaleX()`; wrap pulse/transition in `@media (prefers-reduced-motion: reduce) { .dot { animation: none } … }` |
| 26a | `styles.css:63,75,94` | Only `.btn`, `input/textarea`, `.option` have `:focus-visible`; brand/nav/sidebar/tab/summary/select use the browser 1px ring; accent-CTA ring is 2.39:1 | One global rule: `:where(a,button,select,summary):focus-visible { outline: 3px solid var(--focus-1); outline-offset: 2px; … }`, using the two-tone ring above |
| Honesty (46a spirit) | `landing-copy.ts:51,62`; `i18n.ts:46,104`; `Certificate.tsx:54` vs `Recorder.tsx:49-56` | Copy: "The run is recorded", "Camera was on and recorded" — but `MediaRecorder` is built with `mimeType: 'audio/webm…'` (`Recorder.tsx:55-56`) so only audio is uploaded; video is never recorded and the 30s snapshots (D31) don't exist | Change the four strings to what happens ("your spoken answer is recorded") until video exists, or implement recording (M/L) |
| 44d | `/help` at 1920 | "hero" block runs to 1774px past the 1920×1080 screen | Give `/help` its own simple head (no full-screen hero expectation) — it is a document, not a landing |

## Reflex findings (fix or waive)

| Gate | Where | Finding | Call |
| --- | --- | --- | --- |
| 44c | `/` at 1440 | Hero ends at y=471 of 900 — a compact hero on a product landing | **Waive**: 44b passes, everything important is above the fold; stretching it would only add air |
| 59 | `/` gaps 97px; `/help` 58px | Sections closer than 120px and every seam identical | Vary the surface ladder / raise section gap to ≥120px |
| 77 | `/` | Two thin sections (heading + short body, no visual/table/statement) | Give each a set of three, a statement, or a 300px visual |
| 78 | `/` | Section h2 renders 27px under a 44px hero | Raise h2 to `clamp(40px, 3.4vw, 52px)` for the landing |
| 72 | `/`, `/help` `details` | Text crowds the details box (bottom -14px/-60px) | Pad the `summary`/`details` to ≥ the 8px/4px rule and give a 44px summary hit area |
| 8, 42 | `/` | The stock hero/features/steps/FAQ/accent-CTA shape; nav and footer by reflex; no stamp naming them | If the page must feel owned: full redesign. Not needed for the Floor |
| 24b | `styles.css` | No spacing scale; 49 off-scale lengths | Introduce a 4px `--space-*` scale and replace |
| 69 | `/` | "Start a free run" twice, "free" in four sections | Say each fact once where it does work |
| 39b | `/help` search | Search input sits outside the 44–52px marketing control height | Give it `min-height: 44px` |

## Judged clauses (from the rendered screenshots)

6b pass (hero left-aligned, not four centred blocks). 9 fails judgementally (one rhythm at every seam). 11 pass (one hover signal, container only). 23 pass (accent CTA band is the only large accent fill). 29, 38iii, 65, 66 pass (no glow, accent word, cream look, decoration text). 47c/84 pass (real capture, not a drawn UI). 54 pass (no eyebrow). 58 fails. 62 pass (nothing hidden at rest). 63 pass (hyphens, no middle-dot chains or glued arrows). 67 **dismissed**: the uppercase tracked "EDU" is the declared wordmark (`styles.css:46`, D03), the legal exception. 85 pass (the close starts the product, not an email form).

## Finish checks

- **F23:** `<html lang="en">` is static (`index.html:2`); with `lektor_lang=ru` active the Russian landing still reports `lang="en"` (verified). Set `document.documentElement.lang = lang` in `App.tsx:137-141`; the RU `<title>`/description are also English-only.
- **F16:** no `::selection`, `caret-color` or `scrollbar-color` anywhere; add tokenised ones.
- **F26:** CTA-band heading "Fifteen minutes. No card. Find out where you are." ends on a stub at 375; add `text-wrap: balance`.
- **F15:** two filled-primary recipes (`.btn` accent and the white `.cta-band .btn`); pick one and make the band's action a secondary recipe.

## Lightest depth

**Polish** settles every Floor finding: tokens, field/focus contrast, reduced-motion, overflow, screen-budget cuts, the copy correction, global focus ring (≈1 focused day). The "generated" read (8/42/9/77/78) is not a Floor failure; a **restyle** or **full** run is only needed to give the landing a signature. Do not retrofit a Hallmark stamp or theme onto the project — it has its own locked system.

## Top 3 fixes

1. **Make the honesty copy true** (`landing-copy.ts:51,62`, `i18n.ts:46,104`, `Certificate.tsx:54`): change "camera was recorded" to audio-only or build video recording (D31). A practice test whose one differentiator is honesty cannot overstate supervision. Effort: **S** for copy, **L** for recording.
2. **Fix the accessibility floor in one pass:** `--field-border: #7d8799` (1.31:1 → 3.62:1), two-tone focus ring (2.39–2.98:1 → ≥3:1), global `:focus-visible` for all controls, `prefers-reduced-motion` block, `overflow-x: clip` + email wrapping. Effort: **M**.
3. **Ship the declared type and clean the tokens:** install `@fontsource/inter` + `@fontsource/source-serif-4`, import in `main.tsx` (0 faces today on every screen), move the 10 literals into `:root`, and cut the landing's 259-word screen to ~80 by trimming the feature table. Effort: **S** (M for the copy cut).

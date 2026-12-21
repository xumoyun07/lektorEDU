# Unslop audit - lektor EDU

Read-only redline pass; no source edited (reports only in `replica/ui-audit/`). Looked at the live app at http://127.0.0.1:5174 (1440x900, 390x844), the demo session, `replica/clone-screens/`, and all of `web/src`. Line numbers: 2026-12-21 tree; `screens/Item.tsx` was being edited concurrently, so treat its numbers as approximate.

**Concurrent-edit note (16:49):** other agents landed fixes during the audit: @fontsource Inter/Source Serif 4 imports (`web/src/main.tsx:4-5`), a global focus ring, styled `input[type='search']`, a transform-based progress fill, a `prefers-reduced-motion` block and revised camera copy. The font-loading and search-input items below are done. Still present at 16:49: no font-weight on h1-h3 (brand 650, brand-mark/step number 700), shell 920 vs 1080, 214px sidebar, hero PNG, greeting, count pills, scene SVGs and the copy gaps. Verify each line against the current tree before acting.

## 1. Audit (every sign found, one line with where it lives)

**Surfaces and colour**
- One amber `--warm` (#d97706) is doing three jobs: keyboard focus ring, notice border/background, and the integrated-subscores series (`web/src/styles.css:63,75,86,111,113`). That is a second accent; keep amber for the integrated series and let focus use the blue accent.
- Off-token hard-coded tints: `.option:hover #f4f7ff`, pressed `#eaf0ff`, active nav `#eaf0ff`, live pill `#e7f6f0`, delete-card border `#f2c3bd` (`styles.css:82,92-93,189`; `screens/Settings.tsx:124`).
- Pass: no hue gradients, no gradient text, no glow, no blob, no glass, no neon border. Accent text contrast is good (white on #1f4bb8 = 7.6:1; muted #5a6478 on #f6f7fb = 5.6:1).

**Type**
- **The chosen fonts never load.** `styles.css:19-20` names Inter and Source Serif 4, but `web/index.html` has no font link/preload and there is no `@font-face`. Measured live: `[...document.fonts]` is empty, so it renders Segoe UI and Georgia. The screenshots show the fallback, not the design.
- **Headings are 700.** `styles.css:35-38` sets no weight; h1/h2/h3 compute 32/22/17px at 700. Brand 650 (`:44`), brand-mark and step number 700 (`:45,171`).
- Negative tracking on app headings below 40px: h1 32px at -0.02em, h2 22px at -0.01em (`styles.css:36-37`).
- Ad-hoc sizes instead of a scale: 32, 26, 22, 17, 16, 14, 12.5 on one screen, plus 44/32 hero, 27 landing h2, 64 gauge, 92 certificate figure. `.tiny` is 12.5px (`styles.css:52`).
- `EDU` is uppercase with 0.08em tracking (`styles.css:46`); it is a brand tag, but 0.02em is plenty.

**Icons**
- No emoji, no icon font, no icons anywhere (`grep` for emoji = 0). Pass; nothing to convert.

**Spacing and shell**
- The shell does not line up: the topbar sits in `.shell { max-width: 920px }` (`styles.css:42`) but the body sits in `.app-layout { max-width: 1080px }` (`:184`). Measured at 1440: brand x=280, sidebar x=200 (80px apart); the content column is 798px wide in a 1440 viewport.
- Sidebar is 214px and links are 43px tall (`styles.css:184,187`) against 240-280 and 32-36. At 1440 the app reads as a narrow form page, not an app.
- Off-grid spacing: field gap 6, padding 11px 14px, margin-bottom 14 (`:69-73`); card padding 28 (`:48`); option gap 10 (`:87`); attempt row 14px 16px (`:115`); tabs button padding 9 (`:120`); subscore gap 7 (`:108`); topbar 16/24 (`:43`).

**Copy** (details in `taste-copywriting.md`)
- Greeting heading "Hello, Aziza." with trailing period (`screens/Home.tsx:41`). -> "Your runs".
- Counts and meta as pills: "25 questions answered", "215 of 250", "~16 minutes left", statuses (`screens/Result.tsx:122-123`, `screens/Attempt.tsx:67`, `screens/Home.tsx:104`).
- Raw slugs in candidate UI: "write about photo - B1 - difficulty 2 of 5" (`screens/Item.tsx:101`), "read and select - B1" (`screens/Result.tsx:181`).
- Wordy placeholder "Search: score, camera, delete, password..." (`screens/Help.tsx:78`).
- Claims that contradict the build: camera/recording/review, unlimited retakes, one-click delete, support reply (`web/src/i18n.ts:45-48,103-106`, `web/src/landing-copy.ts:51-62`, `screens/Help.tsx:99`).

**Layout and details**
- Hero preview is a bitmap (see Visuals below).
- **Help search is an unstyled browser control.** Measured: 21px tall, Arial 13.33px, 2px inset border, radius 0. The field selector at `styles.css:71` omits `input[type='search']` used at `screens/Help.tsx:74-81`.
- **Tabs fake the ARIA pattern.** `role="tab"` with no `aria-controls`, ids or tabpanel; both tabs tabIndex 0; ArrowRight does nothing (measured); no `type="button"` (`screens/Auth.tsx:49-52`, `screens/Admin.tsx:169-173`).
- Focus is inconsistent: buttons/inputs/options get 3px amber, every other link/select/summary falls back to the 1px black UA outline (measured on `.sidebar a`). Rules at `styles.css:63,75,94`; no global rule.
- Radius drift: controls 12px, cards 20px, tab inner 8px, sidebar 10px, every count a 999px pill (`styles.css:15-17,56,81,120`).
- `select.option` is 53px tall next to 49px inputs (`screens/Settings.tsx:90`, `styles.css:88-91`).

**Visuals**
- **The hero's one bright element is unreadable.** `web/public/img/product-result.png` is a 1440x900 screenshot of the result screen (`screens/Landing.tsx:30`), rendered at 464x291 on desktop and 350x220 on mobile, so its 16px text draws at roughly 4-5px. It also exposes the demo account email, "RU" and "Admin" in the sidebar.
- **The question "photos" are flat placeholders.** `web/public/img/scene-2.svg` is four `<rect>` buildings, a `<circle>` sun and two `<circle>`+`<rect>` people; scene-1/3 are the same family. Prompts still say "Describe the photo" (`screens/Item.tsx:305,366`; admin templates `screens/Admin.tsx:52,58`).
- Pass: no blobs, robots, nebulas, stock filler or images on every section.

**Motion**
- `.progress > span { transition: width 200ms ease }` (`styles.css:85`) animates a layout property.
- No `prefers-reduced-motion` rule anywhere (`grep` = 0) although `.dot` runs an infinite pulse (`styles.css:102-103`).
- No `transition-all`, no hover scale, no bounce, no parallax. Easing is the keyword `ease`, not one chosen curve.

## 2. Decision
**Light slop -> polish mode.** Keep the palette, layout, voice and the score-as-serif idea; there is no purple/glow/emoji/glass to strip. Do the passes in order: spacing, colour, icons (none), copy, type, layout, details, visuals, motion. The material problems are typography that never arrives, a hero preview you cannot read, a shell that does not line up and component drift.

## 3. Direction
- **Product.** A free, adaptive English practice test that gives a 10-160 estimate and eight skill scores in 15-20 minutes, without an appointment or proctoring.
- **Character.** calm, exact, quietly encouraging.
- **World.** An exam desk and a printed score report: white paper, ink blue, graphite, one amber highlighter mark.
- **Moments.** The score report (semicircular gauge with the serif figure, eight bars with amber only on the integrated four) and the question card's progress line.
- **Signature.** One amber highlighter stroke under the number that matters (best score, overall score), repeated on result, share and certificate.

## 4. What to change, pass by pass (proposed; not applied)
1. **Spacing.** One container for topbar and body: `max-width: 1360px; margin-inline: auto; padding: 24px 32px 64px`. `.app-layout { grid-template-columns: 248px minmax(0, 1fr); gap: 32px }`, sidebar links `padding: 8px 12px`, height 36. Snap field gap 8, field margin-bottom 16, input padding 10px 12px, card padding 24, option gap 8, attempt-row padding 16, tabs button padding 8, subscore gap 8, topbar padding 16px 0 24px.
2. **Colour.** Accent #1f4bb8 for actions, selection and focus. Global `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px }`. Add `--accent-soft:#eaf0ff`, `--success-soft:#e7f6f0`, `--danger-border:#f2c3bd`; reserve amber for the integrated series and the practice notice. Replace hard-coded values with tokens.
3. **Icons.** None; leave as is.
4. **Copy.** Apply `taste-copywriting.md`; in particular remove the greeting heading, turn count pills into `.tiny.muted` with `font-variant-numeric: tabular-nums`, use readable type labels, and fix the false claims.
5. **Type.** Load the fonts in `web/index.html` after the preconnect: `<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Source+Serif+4:opsz,wght@8..60,500;8..60,600&display=swap" rel="stylesheet">` (or self-host woff2 in `web/public/fonts` if offline matters). Then `h1,h2,h3 { font-weight: 500 }` (600 at most), brand 600, brand-mark/step number 600, no 650/700. Set app h1/h2 letter-spacing to 0; keep negative tracking only at 40px and above. Define `--text-xs:12px; --text-sm:14px; --text-base:16px; --text-lg:20px; --text-xl:28px; --text-2xl:44px` and use them; `.tiny` becomes 12px.
6. **Layout.** Keep the hero split, but shorten the visual to the result card so its type stays readable (pass 8). Apply the pass-1 container to every authenticated screen.
7. **Details.** Add `input[type='search']` to the field selector; give tabs real roving tabindex + arrow keys + `aria-controls`/ids (or use plain buttons); style `select` to 49px like inputs; controls radius 8-10, cards 12-16; replace count pills with quiet text; one focus rule for links, buttons, selects and summaries.
8. **Visuals.** Replace the hero bitmap with a coded preview of the one moment: the gauge card ("Your estimate", 135, "out of 160 - estimate", four skill bars with one amber integrated row) built from the real markup at >=12px type; on <860px keep the gauge plus two bars. Keep the PNG for the OG image only. Replace scene SVGs with licensed photos, or relabel prompts "Describe the scene" and commission richer illustrations.
9. **Motion.** `--ease: cubic-bezier(0.22, 1, 0.36, 1)`; 140ms for hover/press, 200ms for progress; drive the fill with `transform: scaleX()` and `transform-origin: left` instead of `width`; add `@media (prefers-reduced-motion: reduce) { .dot { animation: none } *, *::before, *::after { transition-duration: .01ms !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important } }`. Keep the pulse only on the live recording dot.

## 5. Checklist status
Fails: fonts loaded; weights 400-600; no negative tracking under 40px; one accent and no off-token values; shell lines up; 4px scale; readable hero product moment; no animated layout property; reduced motion; no greeting / raw slugs / wordy placeholders. Passes: no emoji, no hue gradients/glows/blobs, one icon policy (none), no `transition-all`, no bouncy motion, no template hero.

Credit: unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0.

## Top 3 fixes
1. Load Inter + Source Serif 4 (or choose the system stack on purpose), set headings to 500/600 and remove negative tracking under 40px - **S** (30-45 min).
2. Replace the hero screenshot with a readable coded result-card preview - **M** (2-3 h).
3. One shell container with an aligned topbar, 248px sidebar and the 4px spacing sweep, plus the styled search input - **M** (2-3 h; the search input alone is **S**).

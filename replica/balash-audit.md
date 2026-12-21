# Balash design-system audit: lektor EDU

System: `web-balash-design-system` (Egor Balashov / @web_balash, 81 videos). Source references are installed at
`~/.dsh/skills/web-balash-design-system` and summarised in `DESIGN.md`.
Scope: every screen of the web app (landing, auth, home, setup, attempt/item/recorder, result, share,
certificate, settings, help, legal, verify/password, admin) and the shared CSS system.
Method: live screenshots at 1440 and 390 (saved in `replica/balash-audit/before/`), source review of
`web/src/styles.css` and each screen, then a rule-by-rule pass over the five reference files.

## 1. Global findings

| # | Rule | Finding | Severity |
| --- | --- | --- | --- |
| G1 | 60-30-10, one accent per screen | Two UI accents compete: blue (#1f4bb8) and warm (#d97706). Warm fills notices, integrated bars, focus rings; blue fills nav CTA, three numbered squares, the whole CTA band. The same screen carries 6+ accent elements. | high |
| G2 | Shadows only for floating layers | Cards, certificate, the landing hero image and the active tab all carry `--shadow`. They rest on the page plane. | high |
| G3 | 1 typeface, 2 weights | Weights in use: 400, 500, 600, 650, 700 (headings get browser 700). Brand 650, step numbers 700, sidebar 500, labels 600. | medium |
| G4 | One alignment axis | Result, share, certificate, auth and loading states centre their content. Home right-aligns the best score against a left-aligned heading. | high |
| G5 | Container reduction | Every row, step, FAQ item and feature sits in its own bordered box; Home stacks two large amber notices; result answers are 25 bordered cards. | medium |
| G6 | Mobile navigation in the thumb zone | Sidebar collapses into a horizontally scrolling strip of bordered chips at the top; the topbar wraps into three rows on a phone. | high |
| G7 | 5-point icon consistency | There is no icon system at all; the sidebar has no icons. | medium |
| G8 | One primary CTA + 4 states | Landing has three filled primaries (nav Log in, hero, final band); Settings has three. Busy buttons show text only, no spinner. | medium |
| G9 | Form rules | Login/signup are tabs (Balash's mobile login pattern: never two identical auth tabs); the password rule is static text, no live checklist; validation is native and fires at submit, not on blur. | high |
| G10 | Destructive modal | Account deletion expands inline inside a card; no dialog, no explicit object/irreversibility block in a modal. | high |
| G11 | Loading psychology | Result loading card is centre-aligned; shimmer direction is not guaranteed left-to-right (keyframes run 100% -> 0). | low |
| G12 | AI-slop markers | Home opens with `Hello, Smoke.`; three identical blue numbered squares on the landing; amber warning boxes; an 8-row uniform table. | high |
| G13 | Concentric radii | Outer 20px card and inner 12px surfaces are chosen by eye, not `outer = inner + padding`. | low |
| G14 | Landing art direction | Hero is a screenshot of the previous UI (with shadow) sitting next to copy; the page opens with two negative problem cards, has no proof metrics and ends in a full-width blue band with centred text. | high |

## 2. Screen-by-screen

### Landing
- `nav`: filled `Log in` competes with the hero CTA; nav wraps on mobile (Русский / Help / Log in / brand all on separate rows).
- Hero: no kicker, no concrete facts row; art is an app screenshot with a shadow; two-button row okay.
- `Two things people say` is a negative cost/time framing that sells the pain, not the outcome.
- Steps: three identical cards with filled blue number squares (accent overuse).
- `What you get`: eight rows of a bordered table; heavy for a marketing page.
- FAQ: each question in a bordered card; fine but boxy.
- Final CTA: saturated blue panel, centred text, inverse button; adds a second full accent zone.
- Footer: English legal labels on the Russian page.

### Auth
- Tabs `Create account / Sign in` duplicate the submit button and create two identical paths (mobile-login anti-pattern).
- Centered 440px card with shadow on an empty canvas; no narrative, no proof points.
- Password rule is a static sentence; errors appear only after submission; no spinner in the busy state.

### Home
- `Hello, Smoke.` is the exact generic welcome header Balash flags; the page has no date/context.
- Best score sits right-aligned across from the heading; two large amber notices (verify email, practice disclaimer) dominate the fold.
- No latest-result hero; the run list uses bordered boxes with inner padding.
- Skeleton for the list exists (good), but the hero jumps from empty to populated.

### Setup
- Rules are dash bullets; camera preview sits bare next to the check button; inner surface has no containing panel (concentric-radius opportunity).
- Checkbox is left-aligned and the whole label is clickable (already right).

### Attempt / Item / Recorder
- Progress bar + pill + card is a sound shell; options are radio groups with arrow keys; no warm/shadow violations in the question itself.
- Meta line uses type - CEFR - difficulty with dashes (dot-separated single meta line is cleaner).
- Recorder preview/controls are inside a grey box; apply the flat/card tokens.

### Result
- Centered arc gauge, centered disclosure below, warm `integrated` bars, centered answer cards.
- The CTA mix works (create link + certificate) but could use explicit primary/secondary/tertiary hierarchy.
- 25 answers are all bordered cards; long page. Keep data, flatten the containers.

### Share
- Centered hero, centered buttons, warm notice; candidate line is centred after the score.
- One grid of eight subscores blurs individual vs integrated; same fix as Result.

### Certificate
- Centered serif score; dotted rules between rows; card shadow even though it is a document; buttons row separate.
- Print styles exist (already good); alignment and ornaments need the editorial pass.

### Settings
- Four shadowed cards; three filled primary buttons; `Delete the account` uses an inline expanding form rather than a dialog.
- Country code input has placeholder-only guidance (label exists, fine); password change has no live rule.

### Help / Legal
- Help repeats boxed FAQ rows and uses the old landing hero; legal links are English in both languages.

### Admin
- Tabs styled as white active pill with shadow; filter and lists are fine; primary/secondary hierarchy is mixed.

### Verify / Password
- Uses the old centred card layout; needs the same flat card and left-aligned heading treatment.

## 3. Redesign direction

**Ink and exam paper.** Editorial, honest, quiet. Light neutral canvas, white flat cards with 1px borders and no
shadows, one accent (the brand blue #1f4bb8), warm #d97706 only inside the logo mark. Source Serif 4 for the
hero headline and score numerals (editorial display), Inter at 400/600 for all UI text. One alignment axis:
left. No gradients, no coloured icon pills, no decorative numbers in filled squares.

1. **Tokens**: 60% canvas (#f6f7fb), 30% white surfaces, 10% accent; radius scale 8/12/18; `--shadow-float`
   reserved for dialog + toast; new ink panel colour for dark sections; unified danger tokens.
2. **Types**: 400/600 UI, headings 600, serif display 600; remove 650/700/500 weights.
3. **Components**: flat cards, hairline list rows, neutral notices, text/secondary/primary CTA hierarchy,
   `.danger` button, spinner, loading skeletons left-to-right with ease-out indeterminate state, modal dialog,
   live password checklist with check icons, on-blur validation.
4. **Icons**: one inline outline set (20px, 1.7 stroke, round joins) for the sidebar/bottom nav and actions.
5. **Shell/navigation**: desktop rail with icons (neutral active pill), mobile bottom tab bar with 4 core
   destinations in the thumb zone; compact one-line topbar; hide account email on narrow screens.
6. **Landing**: kicker + serif H1, one primary CTA + text link; code-built result preview as the single visual
   anchor; facts strip; steps as editorial numbered rows; a dark "Honest by design" proof band; features as
   borderless two-column list; hairline FAQ; dark final CTA; no more blue CTA slab or old screenshot.
7. **Auth**: split narrative/form layout on desktop, compact single column on mobile; no tabs; live password
   checklist, on-blur validation, spinner; keep `#email`, `#password`, query mode and submit behaviour.
8. **Home**: heading `Your runs` + date; one hero KPI = latest score with scale + status, three vertical
   stats (best, completed, last run); slim verification row; short fine print; flat run list; actionable empty
   state; keep the existing `Start a practice run` CTA name (tests rely on it).
9. **Result / share / certificate**: left-aligned hero with large serif score and a 10-160 scale, neutral
   disclosure, one-accent subscores (integrated = lighter blue), flat cards, grouped subscores on share,
   left-aligned editorial certificate without shadow/dotted rules.
10. **Settings**: one primary save; password change with live checklist; delete in a real dialog with email
    named, irreversibility stated, icon close, Cancel + Delete forever; danger button only inside the dialog.
11. **Copy/i18n**: replace negative landing framing, translate legal labels, add home/auth/settings strings in
    EN + RU, keep all existing keys that other screens/tests use.

## 4. What stays

- Brand name, blue accent, serif display face, warm logo dot, legal disclaimers, all scores/arithmetic and
  every API contract.
- Existing route paths, element ids used by tests (`#email`, `#password`, `#confirm-password`), form flows and
  the label of the primary run CTA.

## 5. Status: implemented (2026-12-21)

All findings above G1-G14 and the screen actions were implemented in `web/src`; the live site was redeployed.

- **Tokens and primitives** (`web/src/styles.css`): blue is the only UI accent (warm is now only the logo dot);
  resting cards and the certificate are flat with 1px borders; the only shadow is `--shadow-float` on the dialog
  and toast; UI weights are 400/600 plus Source Serif 4 for editorial display; radius scale 8/12/18 with the
  concentric rule applied to the preview, recorder and gear panel; focus rings blue; notices neutral; the
  indeterminate bar and progress transitions are ease-out; skeleton shimmer runs left to right.
- **Primitives added**: `web/src/components/Score.tsx` (score value + 10-160 scale),
  `components/PasswordRules.tsx` (live checklist), `web/src/icons.tsx` (single 1.7-stroke outline icon set with
  `IconList`, `IconPlus`, `IconHelp`, `IconSettings`, `IconShield`, `IconCheck`, `IconX`, etc.).
- **Shell**: icon sidebar with neutral active pill; fixed mobile bottom tab bar in the thumb zone (Your runs,
  New run, Help, Settings, Admin for admins); compact topbar; the account email moved to Settings; mobile shell
  has 112px bottom clearance and safe-area padding.
- **Landing**: kicker + serif H1, one primary CTA + text link, code-built dark result preview (the old app
  screenshot is no longer used), four-metric strip, editorial numbered steps, dark "Honest by design" proof band
  (not a certificate / no proctoring / free), borderless two-column feature list, hairline FAQ, left-aligned
  final CTA, localized legal footer. Copy was rewritten in EN and RU to lead with outcome and proof instead of
  the two negative cost/time cards. Nav "Log in" is secondary.
- **Auth**: split story + form card, no login/signup tabs (a mode text switch replaces them); on mobile the story
  collapses to its H1; validation on blur with actionable copy (email + password), live 8-character password
  rule, `aria-invalid`/`aria-describedby`, spinner busy state, persistent labels and 48px inputs.
- **Home**: `Hello, ...` removed; page title + full date; hero KPI = latest score with `/160`, date pill and a
  text link to the result; three key-value stats (best, completed, last run); one primary run CTA; neutral
  fineprint; slim verification row; flat history list with skeleton loading; actionable empty state; no amber
  notice boxes.
- **Result / share / certificate**: left-aligned hero with serif score and 10-160 scale; only one accent blue
  (integrated bars are a lighter blue); left-aligned disclosure text; secondary certificate link and tertiary
  back link; share link field; the public share page uses the same hero and split subscore groups; the
  certificate is a flat, left-aligned editorial document (no shadow, no dotted rules) and both certificate
  routes sit in a padded page frame.
- **Settings**: one primary save; password change secondary with live rule; delete is now a modal dialog titled
  `Delete your account?`, names the account and irreversibility, has an X, Escape/backdrop close, autofocused
  password, neutral Cancel and a red `Delete forever`. Opener is a danger-text secondary button.
- **Admin / Help / Verify / Password**: admin publish buttons are secondary, primary only for the single
  create/save action; pill tabs without shadow; Help FAQ uses hairlines, legal links localized; Verify and
  Password pages use the brand topbar and flat cards, password rules added to reset.
- **Tests**: `pwa-a11y-check.mjs` now covers the single-form auth, live password rule, on-blur email error, and
  the delete dialog (open + Escape) instead of the removed auth tabs. The live-check/live-run cleanup reads
  `LIVE_DATABASE_URL` so production checks can clean up without pointing local `.env` at production.

### Verification

| check | result |
| --- | --- |
| `tsc --noEmit` | 0 errors |
| `npm run build` | 395.29 KB (120.45 KB gzip) |
| smoke / auth / retention / new-kinds / robustness / llm-stub | pass (22, 7, 12, 7, 10 checks) |
| `pwa-a11y-check` | 15/15 checks pass |
| live deploy | Worker version `33b92a10-bf65-40a7-8c16-b883b251a48f`; live-check signup + attempt passed and removed its test user |

Artifacts: `replica/balash-audit/before/` (14 screenshots at 1440 and 390), `after/` (same set plus dialog,
mobile login, live landing/signup/login, and `landing-blur-1440.png` / `home-blur-1440.png` for the 60-30-10
blur check), scripts `tests/balash-before-shots.mjs`, `balash-after-shots.mjs`, `balash-blur-shots.mjs`,
`balash-live-shots.mjs`.

## 6. Follow-up: all remaining nits resolved (2026-12-21)

- **Click ripple** implemented with a single pointerdown listener in `web/src/main.tsx` and a currentColor CSS
  circle expanding from the pointer at 600ms quart-out; removed on animation end (900ms fallback), skipped under
  reduced motion.
- **Optimistic UI** where it is safe: Admin publish/retire flips the row + status pill immediately and rolls back
  with an error on failure (verified with a forced 500); Result revoke clears the link immediately and restores
  it with an inline error if the DELETE fails. Scoring/submission intentionally stay server-confirmed.
- **Settings language** is now a `role=radiogroup` with two `role=radio` buttons, roving tabindex and
  Arrow/Home/End keys (Balash's <=3-options rule); the old select is gone.
- **Dialog focus** returns to the delete opener when the modal closes by Escape, Cancel, X or backdrop
  (requestAnimationFrame after state change).
- **Dark theme** follows the system preference automatically (`prefers-color-scheme`), with stepped dark surfaces,
  no white cards, a light accent for links/data and dark text on the accent button. Contrast ratios measured:
  text/surface 15.7, muted/surface 8.2, accent/background 7.7, on-accent 7.7, danger 8.1. Print resets tokens to
  light. No manual theme toggle was added.
- **Unused image** `web/public/img/product-result.png` and its obsolete generator `tests/hero.mjs` are removed.

New checks: `tests/nits-check.mjs` (11/11: theme switch, language radiogroup, ripple appears and is removed,
dialog focus return, optimistic admin flip and rollback). Dark screenshots: `dark-landing-1440.png`,
`dark-home-1440.png`, `dark-result-1440.png`, `dark-settings-1440.png`, `dark-login-1440.png`,
`dark-signup-390.png` in `replica/balash-audit/after/`.

Final verification after the follow-up: tsc 0; smoke, auth 22, retention 7, new-kinds 12, robustness 7, llm-stub
10, pwa-a11y 15/15, nits 11/11; build 397.07 KB (121.14 KB gzip).


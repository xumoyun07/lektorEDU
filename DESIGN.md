# DESIGN.md: lektor EDU

The visual contract for every screen. Source of the current system: the web-balash design system
(`~/.dsh/skills/web-balash-design-system`, references from @web_balash's 81-video archive). The audit that
drove this version is `replica/balash-audit.md`; implementation tokens and components live in
`web/src/styles.css`. Owner decisions D41 palette, D42 fonts and D43 mark are in `replica/decisions.md`.

## Direction: ink and exam paper

Editorial, honest, quiet. A light neutral canvas, white flat cards with hairline borders, one accent
(brand blue), serif display for headlines and scores, Inter for every control. No gradients, no decorative
colour, no shadows on resting surfaces. The landing has one visual anchor: a code-built result preview.

## Brand

- Name **lektor** with tag **EDU**.
- Mark: rounded blue square, white vertical bar, warm dot. One drawing: `BrandMark` in `web/src/App.tsx`,
  `web/public/img/favicon.svg`, PNG icons in `web/public/icons/`.
- The warm dot is the only remaining use of #d97706; it is the logo, not a UI accent.
- Disclaimer wherever the product is described: *Not affiliated with, endorsed by, or connected to Duolingo.*

## Colour (one accent)

| token | value | role |
| --- | --- | --- |
| `--bg` | #f6f7fb | ~60% canvas |
| `--surface` | #ffffff | ~30% cards, inputs |
| `--surface-2` | #eef1f8 | muted fills, tracks, skeletons |
| `--border` | #dce1ec | hairline borders |
| `--border-strong` | #c6cedd | button/option borders |
| `--border-input` | #7d8799 | form field borders (contrast checked) |
| `--text` | #101828 | primary text, dark panels |
| `--muted` | #5a6478 | secondary text |
| `--accent` | #1f4bb8 | the single accent: primary action, links, focus, data |
| `--accent-strong` | #173c96 | accent hover |
| `--accent-soft` | #e9eefb | selected option, soft badge |
| `--on-accent` | #ffffff | text on accent |
| `--ink` | #101828 | dark sections, preview, toast background |
| `--on-ink` / `--on-ink-muted` | #f5f7fb / #b3bdd2 | text on ink |
| `--danger` / `--danger-strong` / `--danger-soft` | #b42318 / #96160f / #fdf2f1 | errors and destructive actions only |
| `--success` | #1d4ed8 | confirmed states (blue, never green) |

Rules: one accent per screen, capped at a handful of UI elements; data bars and the preview may use tints of it
(`#8aa2dd` for integrated subscores, `#9db4ef` on the dark preview). Notices are neutral `surface-2`; focus
rings are blue; no green, no purple gradients, no rainbow pills. Blur-check artifacts:
`replica/balash-audit/after/*-blur-1440.png`.

## Themes

Light is the default; dark follows the system automatically through `prefers-color-scheme: dark` (no manual
toggle). `<meta name="color-scheme" content="light dark">` and the matching CSS `color-scheme` let native
controls follow. Dark never uses white cards: stepped dark surfaces `#0b0f15` / `#131922` / `#1b2330` /
`#243044`, borders `#273246`, text `#eef2f8`, muted `#a6b2c5`, accent `#7ea1ff` with dark on-accent
`#081020`, and the brand mark keeps its own `--brand` blue. Shadows remain only on dialog and toast. Print
always resets all tokens to the light palette. Measured contrast (dark): text/surface 15.7, muted 8.2,
accent/background 7.7, on-accent 7.6, danger 8.1; light text/surface 17.8, muted 5.9.

## Typography

- UI: **Inter Variable**, weights **400 and 600 only**. Buttons, labels, strong text and active nav use 600.
- Display: **Source Serif 4 Variable** 600 for `h1`, landing section headings, the auth story, score numerals,
  certificate name and overall score. Editorial display use only; lists and controls stay Inter.
- No italics in UI. Numerals that change use `tabular-nums` where relevant.
- Fallbacks: system-ui / Georgia. Scale: 12.5 / 14 / 16 / 17 / 22 / 26-40 (h1) / 76-112 (score).

## Layout, spacing, radius

- 4px base; card padding 26px desktop / 20px mobile; section padding 56px desktop / 40px mobile.
- Radius: 8 (`--radius-sm`), 12 (`--radius`), 18 (`--radius-lg`). Concentric rule (`inner + padding = outer`):
  preview inner 12 + padding 12 = outer 24; recorder camera 8 + padding 16 = 24; gear panel camera 8 + padding 10 = 18.
- Public shell 1120px; share 760px; auth 1120px two-column; app shell 208px rail + main, max 1120px.
- Breakpoints: 860 (hero and auth stack, sidebar becomes bottom nav), 720 (facts 2x2), 640 (compact nav, cards).

## Elevation

- Cards, certificate, headers and the preview are **flat** with a 1px border; no resting shadows.
- `--shadow-float` is allowed only on floating layers: the delete dialog and the admin toast.
- Focus: 3px accent outline on buttons/options/inputs, global 2px accent `:focus-visible`.

## Motion

| token | value |
| --- | --- |
| `--ease-out` | cubic-bezier(0.2, 0, 0, 1) |
| `--dur-hover` | 160ms |
| `--dur-question` | 150ms |
| `--dur-result` | 250ms |

- Result reveal 250ms with 40ms stagger, once. Question swap 150ms, no stagger. Press: scale(0.98).
- Indeterminate scoring bar and progress transitions use `--ease-out` (never linear).
- Skeleton mirrors the loaded geometry; shimmer travels left to right; off under reduced motion.
- Recording pulse and spinner loops exist; `prefers-reduced-motion` disables all of them and press scales.
- Button ripple: pointerdown appends a currentColor circle that expands with a 600ms quart-out curve
  (`cubic-bezier(0.165, 0.84, 0.44, 1)`) from the click point; removed on animation end, skipped under reduced motion.

## Components and rules

- Buttons: `.btn` primary, `.secondary`, `.ghost`, `.danger` (inside destructive modal), `.danger-outline`,
  `.danger-text`; min-height 44px; hover/active/focus/disabled/loading (`aria-busy` + `.spinner`); a pointer-origin ripple
  adds the click microinteraction.
- Forms: persistent labels, 48px inputs, validation on blur with specific copy and instant clearing when valid
  (Auth), live password rule via `PasswordRules` (Auth signup, Settings, Reset), `aria-invalid` and
  `aria-describedby` wired. The Settings language choice is a two-option radiogroup with roving tabindex and
  arrow/Home/End keys. Checkbox labels are clickable and checkbox stays left (Setup).
- Dialog: `.dialog-backdrop` + `.dialog`; role=dialog, aria-modal, labelled title/description, X close, Escape and
  backdrop close, primary danger verb + neutral Cancel; closing returns focus to the button that opened it. Used for
  account deletion.
- Lists: `.list` rows are hairline `.attempt-row`s (no per-row cards). Cards use `.card`.
- Optimistic UI: only where the action is safe and cheap to revert - Admin publish/retire flips the row and its
  status pill immediately and rolls back with an error if the PATCH fails; Result revoke removes the link at once
  and restores it with an error if the DELETE fails. Scoring and question submission stay server-confirmed.
- Tabs (Admin): pill container, neutral active pill, arrow keys and roving tabindex.
- Icons: single inline outline set `web/src/icons.tsx` (24 viewBox, 20px default, 1.7 stroke, round joins), same
  optical size; used by the sidebar, mobile nav, dialog and key actions.
- Navigation: desktop rail with icons and a neutral active pill; mobile fixed bottom tab bar with 4-5 core
  destinations in the thumb zone; compact one-line topbar (email lives in Settings).
- Score UI: `ScoreValue` (serif number + unit) and `ScoreScale` (10-160 track), result/share hero left-aligned;
  integrated bars are a lighter blue; subscore grid switches to 2 columns where labels need room.
- Landing: kicker + serif H1 + one primary CTA + text link; code-built dark result preview as the only visual
  anchor (no screenshot); four metrics strip; editorial numbered steps; dark "Honest by design" band; borderless
  two-column feature list; hairline FAQ with +/x; left-aligned final CTA; localized legal footer.
- Auth: story (kicker, serif H1, sub, four check facts) beside a single form card; no login/signup tabs, mode is a
  text switch; on mobile the story collapses to its H1 and the form comes first.
- Home: page title + date; one hero KPI (latest score with unit), three key-value stats, primary run CTA, fine
  print, compact verification row; history list; actionable empty state.
- Certificate: flat document, left-aligned serif name and score, 2-column key-value grid, no dotted rules.
- Print: `.no-print` controls and app chrome hide; tokens reset to light so the certificate prints on white even
  from dark mode.

## Accessibility and touch

- Minimum 44px targets for buttons, tabs, nav links and summary rows; `.link-button` and `.text-link` have expanded
  hit areas. Hover styles only on hover-capable devices.
- Focus-visible on every control; semantic tabs/radios; arrow keys; modal roles; reduced motion; skip link not
  required because the layout is simple, but nav landmarks are labelled.
- Form errors use roles and associations; empty/loading/error states are actionable (retry, check again, start a run).

## Voice

Plain, honest, no exclamation marks. Say what is measured and what is not: results are self-administered
practice estimates, never proctored certificates. EN and RU strings live in `web/src/i18n.ts` and
`web/src/landing-copy.ts`; every new string gets both languages. EN/RU screenshots: `replica/balash-audit/after/`.

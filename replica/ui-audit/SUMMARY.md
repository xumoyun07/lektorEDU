# UI audit: 31 skills, one pass each

Date: 2026-12-21. Project: lektor EDU (`web/` React 19 + Vite, `server/` Express 5).
Skill sources: `Z:\AUC Platform\.claude\skills\<name>\SKILL.md`. Reports: this folder, one file per skill.
No skill was applied by reading its description only: each was read in full by a dedicated audit pass.

| # | skill | verdict | biggest finding | state |
| --- | --- | --- | --- | --- |
| 1 | animate | applicable | result reveal is the one motion worth adding | applied: 250 ms reveal, 150 ms question bridge |
| 2 | review-animations | block (narrow) | progress animated `width`; zero reduced-motion | fixed: transform scaleX, reduced-motion block |
| 3 | improve-animations | no HIGH | reduced-motion missing, width transition, result reveal | fixed |
| 4 | find-animation-opportunities | restrained | reveal, question bridge, honest indeterminate bar | applied; rejections kept rejected |
| 5 | animation-performance | low | progress bar triggered layout every frame | fixed |
| 6 | choreograph | no violations | Stop button grows every second, shoves neighbour | fixed: tabular numerals, fixed width label |
| 7 | interrupt-ui | pass | double `stop()` throws on inactive recorder | fixed: guard + time cap |
| 8 | remove-animations | restrained | only the recording pulse is candidate | kept as live status, off under reduced-motion |
| 9 | apple-design | mostly sound, craft fails | certificate clipped at 390 px | fixed: responsive certificate |
| 10 | gestures | core N/A | 24 px link, 36 px buttons, 21 px search, 25 px FAQ | fixed: 44 px minimums, search styled, hover gated |
| 11 | emil-design-eng | thin motion | Help search rendered as unstyled 21 px input; fonts never loaded | fixed |
| 12 | break-ui | breaks on long data | 103-char URL pushed a row to 11 747 px | fixed: overflow-wrap, min-width 0, minmax(0,1fr) |
| 13 | fix-layout-shift | applicable | margin collapse through #root; hero stretched 464x900 | fixed: padding, height auto, reserved status space |
| 14 | mobile-native | applicable | admin Publish/Retire clipped by overflow-x: clip | fixed; safe-area, tap highlight, hover gating |
| 15 | impeccable | 10/20 | P0 admin clipping, P1 hero stretch, CLS, bilingual claim | P0/P1 fixed; claim softened |
| 16 | prototype | not an audit skill | builds variants; nothing under read-only brief | plan only (result score, 3 directions) |
| 17 | taste-copywriting | voice fine, claims false | 'camera recorded the run' vs audio-only recording | fixed copy everywhere |
| 18 | unslop | light slop | fonts, shell misalignment, tiny hero screenshot | fonts + hero fixed; shell alignment backlog |
| 19 | ui-research | research done | no language switch for signed-out visitors, `html lang` stuck | fixed: switch on Landing/Auth/Help, lang sync, browser default |
| 20 | animation-vocabulary | naming pass | motion verbs were vague | names aligned with code (enter, loop, indeterminate) |
| 21 | astryx | not applicable | no @astryxdesign in project | kept plain CSS stack |
| 22 | ask-sonner | off-stack | no toast layer; admin feedback far from action | backlog |
| 23 | pick-ui-library | nothing to add | hand-rolled ARIA tabs, aria-pressed options | partial: native semantics backlog |
| 24 | design-taste-frontend | identity not shipped | auth entry defaulted to signup, noValidate, fonts missing | fixed: ?mode, browser validation, fonts, switch |
| 25 | learn-taste | no corrections on record | D41 'no green' broken; D42 fonts never loaded | fixed both |
| 26 | hallmark | 5 floor FAIL | honesty copy vs recorder; contrast 1.31:1; focus 2.39:1 | fixed copy, contrast tokens, focus ring |
| 27 | hairline-adopt | off-stack | hairline library absent; brand mark inconsistent | backlog (brand mark) |
| 28 | hairline-create | off-stack | no figure requested | no change; fake bar already replaced |
| 29 | ask-emil | routes | recommends break-ui, mobile-native, fix-layout-shift | all three applied this pass |
| 30 | animate-expo | off-stack | fake frozen 60% progress bar | replaced with indeterminate bar |
| 31 | write-swift | off-stack | privacy rule found unauthenticated dev outbox | fixed: DEV_OUTBOX=1 + not production |

## What was changed in the code (this pass)

- **Security**: `/api/dev/outbox` now requires `DEV_OUTBOX=1` and refuses to exist in production.
- **Correctness of the bank**: six payload kinds added in December (`yes_no`, `fill_letters`, `c_test`,
  `highlight_passage`, `interactive_write`, `audio_dialogue`) had no UI and no scoring - 263 of 310 items
  rendered blank. All six now render and score; `tests/new-kinds.mjs` = 12 assertions.
- **Fonts**: `@fontsource-variable/inter` and `@fontsource-variable/source-serif-4` installed and imported;
  stacks updated to `Inter Variable` / `Source Serif 4 Variable`.
- **Tokens**: `--border-input: #7d8799` on fields and options, `--success` moved from green to blue,
  global `:focus-visible`, `.pill.live` on the blue tint.
- **Motion**: progress via `transform: scaleX`, indeterminate scoring bar (no fake 60%), 250 ms result
  reveal with 40 ms stagger, 150 ms question bridge, `prefers-reduced-motion` disables all of it.
- **Layout resilience**: `overflow-wrap: anywhere` on cards/options/rows, `min-width: 0`, `.list` with
  `minmax(0, 1fr)`, `.center` padding instead of margin, hero `height: auto`, responsive certificate.
- **Mobile**: 44 px touch targets (ghost buttons, tabs, FAQ, sidebar, brand), search input styled,
  safe-area padding, `viewport-fit=cover`, `hover: none` overrides.
- **Recorder**: double-stop guard, automatic stop at the item's `seconds`, mp4 fallback, Try again after
  permission denial, tabular timer.
- **Truthful copy**: 'the run was recorded' became 'the camera preview was visible while you spoke and spoken
  answers were recorded' (EN + RU + certificate); landing claims about language, retakes and deletion match
  what the app does; last question button says 'Finish and see your result'; Help no longer promises a reply
  in a day.
- **i18n**: language switch on Landing, Auth and Help; `<html lang>` follows the choice; first visit follows
  the browser language; dates localised on the home screen; sidebar footer translated.
- **Other**: nested `<main>` removed, auth `?mode=`, `noValidate` removed, Copy link no longer re-POSTs,
  admin total uses full counts, Copy/Saved/Error lines reserve space (no layout jump), '1 word' grammar.

## Backlog (honest)

- Full RU translation of Help, Share, Certificate, Verify, Password and the question controls.
- Real ARIA tabs with tabpanels/arrow keys, radio-group semantics for options.
- Toast layer for admin feedback (Sonner), batch item import, forced rescore from the UI.
- PWA manifest and service worker; shell alignment (topbar 920 vs app layout 1080).
- Unified brand mark (favicon geometry vs header letterform).
- `prototype` result-score variants (plan is in `prototype.md`).
- Submit-claim hardening: grading outside a transaction has no try/catch, an exception leaves a run in `scoring`.

## Evidence

- `tests/new-kinds.mjs` - 12 passed (scoring for the six kinds).
- `tests/new-kinds-ui.mjs` - walk through an attempt: yes_no, fill_letters, c_test rendered and answered,
  no console errors.
- `tests/audit-after.mjs` - hero 464x291 (was 464x900), admin at 390 px scrollWidth 390, button right edge 332,
  certificate at 390 scrollWidth 390, Inter Variable loaded.
- `tsc` 0, production build 356.9 KB (110.28 KB gzip).

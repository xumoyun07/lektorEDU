# impeccable — lektor EDU (audit)

Context run once in the project (`impeccable context`): `NO_PRODUCT_MD`, `hasVisualImplementation:false` — no PRODUCT.md or DESIGN.md exists, so context was read from code. Detector: source scan of `web/src` → 1 warning (`side-tab`, `styles.css:119`, exit 2); URL scan of the landing at 390×844 → 0 errors, 3 advisory `straggler` paragraphs. Detector does not authenticate, so signed-in pages were checked with Playwright. Measured against the build `index-DZXkiKCL.js` / `index-DfMNNtSY.css` (2026-12-21 16:49:25); another agent edited `web/src` during the audit (some findings below may already be in flight). Read-only: nothing fixed.

### Audit Health Score

| # | Dimension | Score | Key Finding |
| --- | --- | --- | --- |
| 1 | Accessibility | 2 | No `<h1>` on /result, /attempt, /s/:slug and no per-route `document.title`; warm focus ring fails 3:1 on the page bg and CTA band; `role=tab` without the tab keyboard pattern; RU UI still leaves English controls. |
| 2 | Performance | 2 | Worst CLS .392 (public certificate) from `.center` margin collapse + placeholder swap; font swap reflows home mobile (.121); 356 KB single JS chunk; hero PNG not optimised. |
| 3 | Theming | 2 | Tokens are real and text contrast passes, but `--success` is now blue (same hue as accent), hard-coded colours remain, no dark mode, one mismatched `theme-color`. |
| 4 | Responsive | 2 | Admin's Publish/Retire buttons render at x=1230 on a 390px screen and x=1660 on 1440px (clipped, unreachable); mobile platform baseline missing; other breakpoints and 44px targets are good. |
| 5 | Implementation Integrity | 2 | Hero stretched 464×900 by a half-applied CLS fix; `overflow-x: clip` masks the admin grid bug; "The interface follows you" while Help/share/certificate are English-only. System itself is coherent. |
| **Total** | | **10/20** | **Acceptable (significant work needed)** |

### Implementation Integrity Verdict

**Pass, with verified defects.** This is a coherent, product-specific system: a small token set (styles.css:1-22), one voice (plain, honest, anti-hype), hand-written CSS (16 KB built), no library-default look. The detector's only source finding is the `.notice` side-tab (`styles.css:119`) and three straggler lines on the mobile landing. What fails is execution: the admin grid clips real actions, and the bilingual promise is not implemented outside the MESSAGES dictionary. Keep the system; fix the two failures.

### Executive Summary

- **Audit Health Score: 10/20 (Acceptable)** — Accessibility 2, Performance 2, Theming 2, Responsive 2, Integrity 2.
- **Issues: 16 total — P0 1, P1 3, P2 7, P3 5.**
- **Top critical issues:** (1) Admin item-bank actions are clipped off-screen at every width; (2) the desktop landing hero image is squashed to 464×900; (3) layout shifts on public certificate .392, public share .153, home mobile .121; (4) Russian UI leaves Help, share, certificate, password, verify and all question controls in English.
- **Next steps:** fix the admin grid (one line), add `height:auto` to the hero, then fonts/loading states; follow with the harden items (titles, headings, tabs, live regions, i18n).

### Detailed Findings by Severity

**P0 — Blocking**
- **[P0] Admin actions clipped.** Location: `web/src/styles.css:120` (`.list` grid auto track) + `web/src/screens/Admin.tsx:226` (nowrap prompt) + `styles.css:26` (`overflow-x: clip`). Category: Responsive/Integrity. Impact: on `/admin`, every item row computes to 1237px; `Retire`/`Publish` sit at x=1230 (390 viewport) and x=1660 (1440 viewport), so an admin cannot publish or retire items by mouse or touch. Verified: injecting `.list{grid-template-columns:minmax(0,1fr)}` moves them to x=245/x=1107. WCAG 1.4.10 Reflow. Recommendation: add the `minmax(0, 1fr)` track, drop the clip mask. Command: `/impeccable adapt`.

**P1 — Major**
- **[P1] Stretched hero image.** Location: `web/src/styles.css:173` + `web/src/screens/Landing.tsx:30-39`. Category: Responsive/Integrity. Impact: the new `width={1440} height={900}` attrs render as 900px high because `.hero-shot` never sets `height:auto`; on desktop the image is 464×900 (natural 1440×900, `object-fit: fill`) — visibly distorted; mobile crops to 350×320 via `max-height/object-fit:cover` (`styles.css:235`). Recommendation: `.hero-shot { height: auto; }`; remove the mobile crop unless intended. Command: `/impeccable optimize`.
- **[P1] Layout shifts on load.** Location: `.center { margin: 64px auto 0 }` (`styles.css:127`) collapsing through `#root` (`styles.css:25`); loading placeholders `Share.tsx:31`, `Certificate.tsx:72,96`, `Result.tsx:107-116`; fonts `main.tsx:4-5` (Fontsource, `font-display: swap`, no metric fallback). Category: Performance. Impact: measured CLS public certificate .171/.392, public share .153/.114, home .121 mobile, verify .097/.049, login .076/.045, forgot .076/.044, result .055/.067, certificate .052/.060, admin .033/.011. Recommendation: `#root{display:flow-root}`, padding instead of margin, loading shells at final size, generated fallback metrics or `font-display:optional`/preload. Command: `/impeccable optimize`.
- **[P1] Bilingual promise not delivered.** Location: `web/src/screens/Help.tsx:8-24,62-129`, `Share.tsx:5,19-71`, `Certificate.tsx:5,26,30-55`, `Verify.tsx:26-31`, `Password.tsx:28,73,82-90`, `Item.tsx:133,167,195,249,257-258,264,283,310,315,330,345,358,381-383`, `Home.tsx:99`, plus en-GB dates at `Share.tsx:5` and `Certificate.tsx:5`. Category: Implementation Integrity/Clarity. Impact: with RU selected, `#root` lang is now correct (`App.tsx:143-145`) but these screens stay English — Help's sidebar link, the public result and certificate, password reset, and every new-kind question instruction. The landing still claims "English and Russian — The interface follows you" (`landing-copy.ts:54`). Recommendation: move these strings into MESSAGES or mark Help/share/certificate intentionally English-only and soften the claim; use locale-formatted dates. Command: `/impeccable harden` then `/impeccable clarify`.

**P2 — Minor**
- **[P2] No page titles, missing h1.** Location: `web/index.html:6` (one static title, never updated), `Result.tsx:121-135`, `Attempt.tsx:63-79`, `Share.tsx:38-71` (no `<h1>`). Category: Accessibility. Impact: screen-reader and browser-tab users cannot tell views apart; WCAG 2.4.2. Recommendation: set `document.title` per route and make the score/question/page a real `h1` (visual size via class). Command: `/impeccable harden`.
- **[P2] Focus ring contrast.** Location: `styles.css:67,80,100` (`--warm` #d97706, 3px) and global `:focus-visible` accent (`:43`). Category: Accessibility. Impact: warm ring is 2.98:1 on `--bg`, 2.39:1 on the CTA band's accent; WCAG 1.4.11 needs 3:1. Inputs/options still draw the warm ring. Recommendation: use the accent ring with a 2px white offset, or darken `--warm` in the focus role to ≥4.5:1 (e.g. #b45309 = 5.02:1 on white). Command: `/impeccable harden`.
- **[P2] Tabs are only visually tabs.** Location: `Auth.tsx:51-54`, `Admin.tsx:170-173`. Category: Accessibility. Impact: `role="tab"`/`tablist` without `aria-controls`, `tabpanel`, roving tabindex or arrow keys; AT users are promised a widget that does not behave like one. Recommendation: implement the WAI-ARIA tabs pattern (arrow keys + `role=tabpanel` + `aria-labelledby`) or drop the tab roles and use `aria-pressed` buttons. Command: `/impeccable harden`.
- **[P2] Success messages are silent and insert into flow.** Location: `Settings.tsx:75-76`, `Home.tsx` resend, `Admin.tsx:168`, `Result.tsx:172`. Category: Accessibility/Performance. Impact: only errors have `role=alert`; "Profile saved.", "Draft created…", "Link ready and copied." are not announced, and they move the form/links below by 29–34px after the response (measured). Recommendation: one reserved status line with `role="status"` / `aria-live="polite"` per form. Command: `/impeccable harden`.
- **[P2] Mobile platform baseline missing.** Location: `web/index.html:5,8`; `styles.css` (no `-webkit-tap-highlight-color`, `touch-action`, `overscroll-behavior`, `user-select`, `env(safe-area-inset-*)`, `prefers-color-scheme`; five ungated `:hover` rules at 65, 70, 98, 125, 197). Category: Responsive. Impact: sticky hover on answer options after tap, gray tap flash, no safe-area handling, no per-scheme status bar; see `mobile-native.md` for the exact declarations. Command: `/impeccable adapt`.
- **[P2] `overflow-x: clip` is a mask.** Location: `styles.css:26`. Category: Implementation Integrity. Impact: it hides the admin grid failure and any future wide content (and can clip focus rings) instead of fixing track sizing; scrollWidth now lies (390) while children sit at x>1200. Recommendation: fix `.list`, then remove or scope the clip. Command: `/impeccable adapt`.
- **[P2] Unknown payload kinds dead-end the run.** Location: `web/src/screens/Item.tsx:50-64,379-383` (default `ready` is `media !== null`) and `web/src/screens/Attempt.tsx:58-59`. Category: Hardening. Impact: a new/legacy `payload.kind` that the client does not know renders only the metadata line with a permanently disabled Next and no message; one render exception blanks the whole app (no error boundary). The six new kinds are now handled, so this is defence for the next bank change. Recommendation: add a visible fallback question + "skip/report" path, validate kinds server-side at selection, and add an error boundary. Command: `/impeccable harden`.

**P3 — Polish**
- **[P3] Theming drift.** Location: `styles.css:15,87` (`--success` #1d4ed8 now equals accent hue; contrast 5.78:1 on its pill so it passes, but "scored" reads as a neutral pill), hard-coded `#f2c3bd` (`Settings.tsx:124`), `#fff`/`#000` in styles; no dark mode; one `theme-color` #1f4bb8 vs page top #f6f7fb. Category: Theming. Command: `/impeccable colorize` or `/impeccable audit`.
- **[P3] Detector findings.** `side-tab` accent bar on every `.notice` (`styles.css:119`) — keep only if intentional; three `straggler` lines on the 390 landing (step copy, FAQ link) — add `text-wrap: pretty` to body/paragraph copy or shorten. Command: `/impeccable polish`.
- **[P3] Touch target + copy.** `.brand` is 28px tall (`styles.css:48`; inline links are exempt); word counter says "1 words" (`Item.tsx:315` etc.); the certificate says "took the 25-question adaptive run" even if the run was shorter. Category: Accessibility/Copy. Command: `/impeccable polish`.
- **[P3] Console noise / polling.** `/api/auth/me` returns 401 on every logged-out page (console error on all public routes); `Result.tsx:91` polls with `[id, t]` where `t` is recreated every App render, restarting the timer on unrelated re-renders. Category: Performance. Recommendation: skip `me()` on public routes or treat 401 silently; memoise `t`/remove it from the effect deps. Command: `/impeccable optimize`.
- **[P3] Missing loading/scroll polish.** No `scrollbar-gutter: stable` (`styles.css:25`), no `tabular-nums` on counters (`Recorder.tsx:172`, `Item.tsx:315`), no `loading="lazy"` on the result snapshot images (`Result.tsx:188-194`), single 356 KB JS chunk (Admin/landing could be lazy). Category: Performance. Command: `/impeccable optimize`.

### Patterns & Systemic Issues

- **Late async content is inserted into flow, not into reserved space:** auth error, settings status, result copied, admin health, home attempts, all loading placeholders. One pattern, six screens.
- **Symptom fixes over cause fixes:** hero `width/height` without `height:auto`; `overflow-x: clip` over the grid track; Fontsource added without fallback metrics. Each trade created a new defect.
- **The bilingual promise stops at the dictionary:** shared/public screens and question controls hard-code English; dates use `en-GB` in three files.
- **Targets were raised to 44px, semantics were not:** tabs gained height but still lack the keyboard/ARIA contract; brand link stayed 28px.

### Positive Findings

- Tokens are real and text contrast is solid: muted 5.95:1 on white, accent 7.62:1, danger 6.57:1, success 6.70:1; the new `--border-input` #7d8799 gives inputs 3.62:1 (was 1.31:1).
- Every input has a label; images have alt text; errors use `role="alert"`; `role="progressbar"` has values; reduced-motion block now exists (`styles.css:225-229`); progress and score bars animate transform, not width.
- 16px inputs (no iOS zoom), 44px tabs/ghost buttons/summaries/sidebar links, clear focus-visible outlines on inputs/options/buttons.
- Honest, specific product voice and disclosure; no gameplay/gamification patterns; no component/icon/animation library bloat; 16 KB custom CSS.

### Recommended Actions

1. **[P0] `/impeccable adapt`** — `.list { grid-template-columns: minmax(0,1fr) }`, verify Admin Publish/Retire at 390 and 1440, then remove the `overflow-x: clip` mask.
2. **[P1] `/impeccable optimize`** — `.hero-shot { height:auto }`; `#root{display:flow-root}` + loading shells; font fallback metrics/preload.
3. **[P1] `/impeccable harden`** — page titles/h1, tabs keyboard pattern, live status regions, unknown-kind fallback + error boundary.
4. **[P1] `/impeccable clarify` + `/impeccable harden`** — translate or scope the English-only surfaces and dates, or change the landing's "interface follows you" claim.
5. **[P2] `/impeccable adapt`** — mobile platform baseline and per-scheme theme-color/safe areas.
6. **[P3] `/impeccable polish`** — detector findings, success-token semantics, brand target, copy, scrollbar gutter, tabular numbers.

You can ask me to run these one at a time, all at once, or in any order you prefer. Re-run `/impeccable audit` after fixes to see your score improve.

Not saved to Impeccable: this was a read-only audit; the report is saved at `replica/ui-audit/impeccable.md` (no `audit-storage` write was made).

## Top 3 fixes

1. **Unclip the Admin item bank** — `web/src/styles.css:120` add `grid-template-columns: minmax(0, 1fr);`, then remove `overflow-x: clip` (`styles.css:26`). Verified to restore Publish/Retire at 390 and 1440. **S** (one line + re-test).
2. **Un-stretch the landing hero** — `web/src/styles.css:173` add `height: auto;` (and drop/rethink the mobile `max-height` crop at `:235`). **S** (one line + visual check).
3. **Make loading and text arrival predictable** — loading shells at final size for Share/Certificate/Result (`styles.css:127`, `Share.tsx:31`, `Certificate.tsx:72,96`, `Result.tsx:107-116`) and a metric-matched font fallback (`styles.css:20-21`, `main.tsx:4-5`). **M** (~2–3 hrs).

# mobile-native — lektor EDU

**Verdict: on-stack and applicable.** Measured in Chromium 160 with device emulation (390×844, `isMobile`, `hasTouch`) and 1440×900 against build `index-DZXkiKCL.js` (2026-12-21 16:49:25); no physical phone was available, so every "needs a phone" item below is code/emulation evidence only. Another agent was editing `web/src` during the audit.

## What was wrong (symptom → cause → exact fix)

| Symptom | Where / evidence | Fix |
| --- | --- | --- |
| **Admin row actions are off-screen** (not in the skill's table; found while testing 390px). "Retire"/"Publish" sit at x=1230 on a 390px viewport and at x=1660 on 1440px; `overflow-x: clip` hides them instead of fixing the layout. Measured on `/admin` with 300 published items; injecting the fix moves the buttons to x=245 (390) / x=1107 (1440). | `.list` is a grid whose implicit `auto` track takes the widest item's max-content: Admin's nowrap prompt (`Admin.tsx:225`) + `display:grid` (`styles.css:120`). The new `overflow-x: clip` (`styles.css:26`) masks the symptom. | `.list { grid-template-columns: minmax(0, 1fr); }` (`styles.css:120`). Keep `overflow-wrap:anywhere`. Remove the clip once fixed. **S** |
| **Hover state stuck after tap** | Five `:hover` rules are unguarded: `styles.css:65` `.btn:hover`, `:70` `.btn.secondary:hover`, `:98` `.option:hover`, `:125` `.attempt-row:hover`, `:197` `.sidebar a:hover`. Answer options use `.option:hover` (border + `#f4f7ff`), so a tapped answer keeps the hover look. | Wrap all five in `@media (hover: hover) and (pointer: fine) { … }`; give `.option`, `.tabs button`, `.sidebar a` a real `:active` (background + scale 0.98). **Needs a phone** to confirm. **S** |
| **No tap feedback / gray flash / laggy taps** | Built CSS has no `-webkit-tap-highlight-color`, no `touch-action`, and only `.btn:active { transform: translateY(1px) }` (`styles.css:66`); options, tabs and nav links have no `:active`. | `html { -webkit-tap-highlight-color: transparent; }`, `button, a, [role=button], .option { touch-action: manipulation; }`, and an `:active` block per control. **S** |
| **Pull-to-refresh can wipe a recording** | No `overscroll-behavior` in the built CSS. The run saves per answer, but the recorder's MediaRecorder is in memory; an accidental refresh mid-answer loses the take. | `html, body { overscroll-behavior-y: none; }`; `.sidebar { overscroll-behavior-x: contain; }` (it is the only inner scroller, `styles.css:209`). **S** |
| **Content under the notch / status bar** | `web/index.html:5` is `width=device-width, initial-scale=1` only: no `viewport-fit=cover`, no `interactive-widget=resizes-content`; no `env(safe-area-inset-*)` anywhere. | `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />`; pad `.shell`/`.topbar` with `env(safe-area-inset-top)` and `.app-layout` bottom with `env(safe-area-inset-bottom, 0px)`. |
| **Status bar colour doesn't match** | `web/index.html:8` has one `theme-color=#1f4bb8` while the top of every page is `#f6f7fb`; no `color-scheme`, no per-scheme theme-color, no manifest, no apple-touch-icon. | Two `theme-color` metas (light `#f6f7fb`, dark `#101828`) + `<meta name="color-scheme" content="light dark">`; add `manifest.webmanifest` with `theme_color`/`background_color` and an `apple-touch-icon`. |
| **Long-press selects button labels** | No `user-select: none` on controls in the built CSS. | `button, [role="button"], .option, .tabs button { user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }` — never on `body`. |
| **Landscape font inflation** | `-webkit-text-size-adjust` absent. | `html { -webkit-text-size-adjust: 100%; }`. |
| **Small targets (residual)** | After the current fixes: tabs, `.btn.ghost`, summaries and sidebar links are 44px (measured). Left: `.brand` is 28px tall (all pages); inline links (`Help`, `Send the link`, 17–24px) are exempt under WCAG 2.5.8. | `.brand { min-height: 44px; }`; leave inline links alone. **S** |

**Checked and passing:** inputs/selects/textareas are 16px (measured on every page) so iOS will not zoom; no `100vh`/`100dvh` layout exists (height comes from `html, body, #root { height: 100% }`, `styles.css:25`), so the 100vh bug is N/A; no `user-scalable=no`; no user-agent sniffing; no custom carousel or drag surface; the only horizontal scroller is the sidebar chip strip, which uses native `overflow-x: auto` (good).

## What changed

**Nothing — read-only audit.** Changes above are not applied. Prior edits by another agent already landed the touch-target increases, the `prefers-reduced-motion` block (`styles.css:225-229`), font loading, and the input 16px baseline; those are no longer open findings.

## What needs a phone

- Sticky-hover behaviour on `.option`/`.btn`/sidebar, tap-highlight, the 300ms click feel, long-press callout/selection.
- Software keyboard with `interactive-widget=resizes-content`, landscape font inflation, safe-area insets (test with notch in landscape and as an installed PWA).
- Pull-to-refresh during an active recording; confirm the refresh guard does not block normal scrolling.
- Safari iOS has no `SpeechRecognition`; the recorder now falls back to `audio/mp4` (Recorder.tsx), but playback/upload on a real iPhone remains unverified.

## Top 3 fixes

1. **Fix the `.list` grid track** — `styles.css:120`, `.list { grid-template-columns: minmax(0, 1fr); }`. One line, verified in-browser to bring Admin's Publish/Retire buttons back on screen at both widths. **S**
2. **Add the mobile platform baseline** to `styles.css` — `-webkit-tap-highlight-color`, `-webkit-text-size-adjust`, `touch-action: manipulation`, `user-select: none` on controls, `overscroll-behavior`, `:active` states; wrap the five `:hover` rules in `@media (hover: hover) and (pointer: fine)`. **S**
3. **Fix the viewport and chrome** — `index.html:5,8`: add `viewport-fit=cover` + `interactive-widget=resizes-content`, safe-area padding, per-scheme `theme-color`, `color-scheme`, manifest + apple-touch-icon. **S**

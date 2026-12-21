# Apple Design audit — lektor EDU

**Scope.** Read-only audit of the React 19 SPA (`web/src`) at 1440, 390 and 320 px, plus source/CSS inspection. Measured evidence comes from Playwright. The core fluid-interface material (drag, sheets, springs, velocity handoff, momentum, rubber-banding) is not exercised: this app has no pointer/drag/touch handlers, no dialogs/popovers/tooltips, no animation or drawer library. I did not recommend adding one. The applicable parts are response, feedback, touch, frame-level smoothness, typography, reduced motion and the design foundations (craft, simplicity, flexibility).

**Verdict.** Calm, honest, mostly well-proportioned UI with a restrained motion layer. Phone-width craft and the feedback/accessibility protocol are the weak spots.

## What holds up
- The default `.btn` has a 44px minimum height and a visible press state (`web/src/styles.css:56,59-62`), and focus-visible rings are defined for buttons and fields (`:63,75,94`). (`.btn.ghost` overrides the height to 36px, covered in finding 8.)
- The motion budget is restrained: no `transition: all`, no `scale(0)`, no `ease-in`, no animation on keyboard/navigation actions. Only a 1.4s opacity pulse and two short transitions exist.
- Type hierarchy is deliberate: h1 32/1.2/-0.02em, hero 44/1.05/-0.03em, body 16/1.55 (`styles.css:35-38,162-163`).
- Delete-account has a password confirmation (`Settings.tsx:124-142`); ordinary navigation is not over-confirmed. Good agency.
- No translucent chrome is needed because there is no floating overlay. Do not add glass or springs where there is no gesture.

## Findings, ranked

### 1. Certificate loses scores at phone widths — Broken at 390/320 (Craft, Flexibility)
`web/src/styles.css:133-148` keeps `padding: 44px 56px` and `grid-template-columns: repeat(2, 1fr)` at every width; the mobile block (`:126-131`) never touches the certificate. With an ordinary name, the right-column values 130/155/150/123 are clipped at 390px. At 320px the document `scrollWidth` is 372px; `.cert-name`, `.cert-grid` and `.cert-head` all overflow (`web/src/screens/Certificate.tsx:29-44`).
Fix — extend the mobile block:
```css
@media (max-width: 640px) {
  .certificate { padding: 24px 20px; border-radius: var(--radius); }
  .cert-head { align-items: flex-start; }
  .cert-name { font-size: 30px; margin-top: 20px; }
  .cert-overall { font-size: 68px; }
  .cert-grid { grid-template-columns: 1fr; gap: 8px; }
}
```

### 2. The account bar is the first thing that breaks (Craft, Simplicity)
`web/src/App.tsx:63` prints the full email with no width bound; `.topbar` is a non-wrapping flex row (`web/src/styles.css:43`) and the inner `.row` wraps only after items keep their max-content width. At 390px the topbar is 155px tall with RU / email / Sign out stacked; with a realistic 64-character email it becomes 175px and at 320px the document widens to 351px. The header that should answer “where am I” is now a three-line block.
Fix — give the existing `row` at `App.tsx:61` an `account-bar` class, then let only the email truncate:
```tsx
<span className="tiny muted account-email" title={user.email}>{user.email}</span>
```
```css
.topbar { flex-wrap: wrap; row-gap: 8px; }
.account-bar { flex-wrap: nowrap; gap: 8px; min-width: 0; margin-left: auto; }
.account-email { min-width: 0; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 640px) { .account-email { display: none; } } /* email remains in Settings */
```

### 3. Primary answer options have no pressed state — High (Response, §1)
`.option` is the control used 25 times per run; it has hover and selected styles but no `:active` rule (`web/src/styles.css:88-94`). Buttons only shift down 1px (`:62`). Apple’s response rule is feedback on pointer-down, continuously. Add:
```css
.option { transition: border-color 120ms ease, background-color 120ms ease, transform 100ms ease-out; }
.option:active { transform: scale(.985); background: #e3ebff; }
.btn:active { transform: scale(.97); }
```

### 4. No reduced-motion protocol — High (Accessibility, §14)
There is no `prefers-reduced-motion` rule in the codebase. With `reducedMotion: 'reduce'` emulated, `.dot` still runs `pulse 1.4s infinite` (`web/src/styles.css:102-103`) and `.btn` still transitions `transform 120ms` (`:59`).
```css
@media (prefers-reduced-motion: reduce) {
  .dot { animation: none; opacity: 1; }
  .btn, .option { transition-duration: .01ms; }
  .progress > span { transition: none; }
}
```

### 5. Hover states fire on touch — Medium (Feedback, §10)
Five hover rules are unconditional (`web/src/styles.css:61,66,92,116,188`); a CSSOM audit found zero `(hover: hover)` media rules. On touch, backgrounds and borders stay stuck after a tap. Wrap every hover block in `@media (hover: hover) and (pointer: fine) { ... }`.

### 6. Font tokens are declarations that never load; text ignores user text size — Medium (Typography, §15)
`styles.css:19-20` names Inter and Source Serif 4, but the repo has no font files, no `@font-face` and no font `<link>`; CDP reports the actual rendered family as **Segoe UI** (`document.fonts` has 0 faces). `Source Serif 4` silently becomes Georgia. All sizes are px: raising root font-size to 32px leaves h2 at 22px and `.tiny` at 12.5px, so the user’s text-size setting cannot work. Either add self-hosted woff2 + `@font-face { font-display: swap }`, or commit to `ui-sans-serif, system-ui, …` and Georgia, then move the scale to rem/clamp.

### 7. Progress animates layout property `width` — Low/Medium (Frame-level smoothness, §11)
`web/src/styles.css:85` transitions `width`; `Attempt.tsx:69-70` sets `width: ${progress}%`. Use compositor-only transform:
```tsx
<span style={{ transform: `scaleX(${progress / 100})` }} />
```
```css
.progress > span { width: 100%; transform-origin: left center; transition: transform 200ms cubic-bezier(.23,1,.32,1); }
```

### 8. Several touch targets are below the ~44px tap guidance — Medium (Gesture details, §10)
Measured at 390px touch: `.brand` 120×28, ghost buttons 43×36 / 83×36, the inline “Send the link” 85×24 (`Home.tsx:55` sets `padding:0; minHeight:0`), FAQ summaries 25px high (`styles.css:177`) and Help search 21px high (`Help.tsx:74-81`, unstyled because `styles.css:71` omits `input[type=search]`). Expand with `min-height:44px` for controls and an invisible `::before { inset:-10px -8px }` hitbox for the inline link; add the search type to the base input selector.

## Top 3 fixes
1. **Make the certificate responsive** — add the 640px certificate rules above. Effort: **S**.
2. **Fit the account bar at 320px** — truncate/hide email at phone widths, keep the bar on one line. Effort: **M** (JSX + CSS).
3. **Add the feedback protocol** — `.option:active`, gate hover behind fine pointers, and honor `prefers-reduced-motion`. Effort: **S**.

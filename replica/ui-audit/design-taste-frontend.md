# design-taste-frontend — lektor EDU

**Verdict: honest, readable and token-based, but the visual identity it claims is never delivered and the first screen has the wrong form.** Ranked by user impact. Evidence: read every file in web/src, live Chromium check of http://127.0.0.1:5174 at 1440×900 and 390×844, and replica/clone-screens/*.png.

## 1. The login URL opens a signup form, and invalid input produces a generic error
- `/login` renders `AuthScreen` (App.tsx:156) whose `mode` defaults to `'signup'` (Auth.tsx:10), so the landing's "Log in" (Landing.tsx:17) and every Guard redirect (App.tsx:81) land on "Create account". S03-login.png shows the signup tab active on the login URL.
- The form has `noValidate` (Auth.tsx:54), so `type="email" required minLength={8}` (Auth.tsx:58–67) never blocks; live submit of `not-an-email` / `123` was sent and showed only "Something went wrong. Try again." — Auth.tsx:28–34 maps three server codes and lets everything else fall through to `auth.generic`.
- Fix: initialise mode from the route (`/login` → login, `/signup` → signup); remove `noValidate` or validate before fetch; map `invalid_email`/`weak_password` to field messages with `aria-invalid` + `aria-describedby`. (S)

## 2. Bilingual UI stops at the sign-in wall, and the document never says it is Russian
- The only language control is in `AccountBar` (App.tsx:41–53, rendered at :62), which returns `null` when signed out (App.tsx:59). Landing.tsx:13–19, Auth and Help have none. Live: zero RU/EN controls on `/` and `/login`; a new visitor cannot choose Russian, and the login page language can only be inherited from a previous signed-in session.
- `lang` comes only from localStorage (App.tsx:131–135) and is never applied to `<html lang>` or `document.title`. Live with `lektor_lang=ru`: Russian h1 inside `<html lang="en">`, English title. `user.locale` from `/auth/me` is ignored on load (App.tsx:143–148).
- Dates are pinned to `en-GB` (Home.tsx:6, Admin.tsx:4, Certificate.tsx:5, Share.tsx:5): RU home reads "12 Dec 2026, 06:14" (S06-home-ru.png).
- The candidate loop is not fully translated, despite i18n.ts:5–9 claiming it is. Hardcoded English: Help.tsx:8–24 and 61–127, all of Password.tsx, Verify.tsx:26–38, Certificate.tsx:8–55, Share.tsx:23–69, Item.tsx:64,97,108,124–131,141–147,155–163,185, Recorder.tsx:75,107,152–169, Home.tsx:98–106.
- Fix: put the switcher in the public header; `useEffect(() => { document.documentElement.lang = lang; document.title = t('meta.title'); }, [lang, t])`; pick `ru-RU`/`en-GB` from `lang`; seed lang from `user.locale`; finish the strings. (M)

## 3. The speaking answer breaks where MediaRecorder has no WebM, and ignores its own time cap
- `Recorder` hardcodes `audio/webm;codecs=opus` then `audio/webm` (Recorder.tsx:55–56). On browsers that only record MP4 (Safari/iOS is the one the help page promises, Help.tsx:11 — not testable here, no Safari available, but the code has no MP4 path), the constructor throws and the outer `catch` (Recorder.tsx:105–107) sets state `denied` and says "The microphone and camera are blocked" — blaming permission for a format failure.
- `seconds` (Recorder.tsx:16) is only printed in the button label (:155); nothing stops at the limit, so the UI can read "Stop (45s / 30s)".
- Fix: choose the first type in `['audio/webm;codecs=opus','audio/webm','audio/mp4']` that `MediaRecorder.isTypeSupported` accepts; separate `NotSupportedError` from `NotAllowedError` messages; add an effect that calls `stop()` when elapsed ≥ `seconds` and show a countdown. (S)

## 4. The declared type identity never ships
- styles.css:19–20 names 'Inter' and 'Source Serif 4', and decisions.md:77 (D42) says "self-hosted via fontsource". There is no fontsource package (package.json:15–33), no `@font-face` in styles.css, no `<link>` in index.html:1–15, and the live page loads zero web fonts (`document.fonts` empty). Headings render in Segoe UI; the score/certificate serif falls back to Georgia. The one distinctive idea — an exam-report serif — appears only on numbers, by accident.
- Fix: add the fontsource packages (or self-host two woff2 files with `@font-face` + preload), import them in main.tsx:1–5, and give h1/h2 the display face so the idea leads; keep body Inter. (S)
- Hero evidence is unreadable: the 1440×900 screenshot at Landing.tsx:30 renders at 464×291 (live), so its UI text is ~5px. Replace it with a live-DOM excerpt of the gauge + three subscores or a tight 2× crop. (S)

## 5. Home's hierarchy is two equal amber notices above the only CTA
- Home.tsx:52–68 stacks the email-verification notice and the permanent "This is practice" notice in the same `.notice` style (styles.css:113) above "Start a practice run" (Home.tsx:70–75); in S06-home.png the two amber bars out-weigh the primary action. The permanent disclaimer is already repeated on Result.tsx:125–127 and the certificate — demote it to quiet meta text; keep verification as a compact one-line status. (S)

## 6. Accessibility and finish
- Nested landmarks: AppShell renders `<main>` (App.tsx:120) and so do Home.tsx:37, Setup.tsx:62, Attempt.tsx:64, Result.tsx:117, Certificate.tsx:75, Settings.tsx:69, Admin.tsx:148. Live: two `<main>`, one nested. Keep only AppShell's.
- Tabs: `role="tab"` with no `role="tabpanel"`/`aria-controls`, both tabbable, no arrow-key handling (Auth.tsx:49–52, Admin.tsx:169–173). These are mode switches — use plain buttons with `aria-pressed` (or implement the full pattern).
- Single-choice items are toggle buttons with `aria-pressed` (Item.tsx:75–87); use a radiogroup (or native radios) so the single-answer model is announced.
- No skip link; `.tabs button` has no `:focus-visible` style; the recording `.dot` pulse has no `prefers-reduced-motion` (styles.css:102–103); `.tiny` is 12.5px (styles.css:52) for dates/status/hints — raise to 13–14px.
- Contrast passes for body text: muted #5a6478 on #f6f7fb = 5.56:1, white on accent = 7.62:1. The 3px `--warm` notice border on `--warm-soft` is 2.9:1 (decorative, not text).
- Colour literals still escape the tokens: styles.css:82,92,93,101,152,171,178–180,189 and Settings.tsx:124 (`#f2c3bd`).
- Sharing: "Copy link" re-POSTs `/share` (Result.tsx:93–99,149) and has no error path; scoring poll (Result.tsx:65–91) has no terminal state for `status='failed'` and shows a static 60% bar (Result.tsx:108) that implies progress it doesn't have.

## 7. Landing structure against the skill
- Live count: 5 `<section>`s (Landing.tsx:33,46,59,73,86) vs the skill's ≥8 for a full site. Add only real sections: a sample report with subscores explained, the scoring arithmetic/method, what is recorded and how long it is kept, who it is for. The material already exists in landing-copy.ts:46–56.
- The three identical numbered step cards (Landing.tsx:48–56, styles.css:169–171) are the stock "card trio" the skill asks to skip; recompose as one vertical 3-step narrative. The feature table is the better pattern here — keep it.
- Plain language is strong (landing-copy.ts:35–68): concrete, no inflated claims, disclaimers present. Don't dilute it in a redesign.

## What already works
- Honest specific copy and disclaimers on landing, auth, home, result and share (landing-copy.ts:35–68, Auth.tsx:81–83, Result.tsx:125–127).
- Consistent tokens and small primitive vocabulary; labelled inputs; `role="alert"` errors; 44px buttons; focus-visible on btn/input/option; no horizontal overflow at 390px; sidebar collapses to scrollable chips (styles.css:196–203).

## Top 3 fixes
1. **Fix the auth entry** — /login defaults to sign-in, restore validation, map errors to fields. (S)
2. **Make the speaking flow work without WebM and honour `seconds`** — format fallback, honest error, auto-stop. (S)
3. **Make language first-class** — public switcher, `<html lang>`/title, localized dates, finish RU strings. (M)

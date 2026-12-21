# Taste Copywriting audit - lektor EDU

**Scope:** every candidate-facing string in `web/src` (EN + RU) and `web/index.html`.
**Method:** read each string at its render site, opened the running app (http://127.0.0.1:5174, 1440x900 and 390x844), signed in with the demo account, and checked claims against the code. Line numbers are from the tree at 2026-12-21 16:50; `web/src/screens/Item.tsx` and `web/src/api.ts` were being edited by another agent during the audit, so their numbers may drift again.
**Verdict:** the voice is specific, plain and unsloppy - no exclamation marks, no hype words, honest about not being a certificate, counts check out (25 questions, eight subscores, 15 help answers). The failure is not tone but truth: several prominent claims describe behaviour the product does not have, and a few labels leave out the unit or the next action. Effort: S < 1 h, M 1-4 h, L > 1 day.

**Concurrent-edit note (16:49):** after this snapshot, other agents revised the camera/recording wording in `i18n.ts`, `landing-copy.ts`, `Certificate.tsx` and `Recorder.tsx`. Finding 1 is therefore partly applied; still open there: the home notice's "...so you can review them" with no review UI, "nothing is sent anywhere", and the FAQ's "only you can open them". Findings 2-10 were still present in the tree at 16:49 (verified by grep; `Item.tsx`/`api.ts` line numbers may have moved).

## Findings, by impact

### 1. The camera/recording story does not match the product (High)
Claims: `web/src/i18n.ts:45-48` (home: "Your camera stays on and the run is recorded so you can review it later. Nothing is proctored, nothing is sent anywhere..."), `web/src/landing-copy.ts:51` ("Camera on, honestly - The run is recorded and it is yours"), `web/src/landing-copy.ts:62` ("only you can open them"), `web/src/i18n.ts:103-106` (result: "Camera was on and recorded"), `web/src/screens/Certificate.tsx:53-55` (same).
Reality: the camera and microphone are requested in the setup gear check (`web/src/screens/Setup.tsx:27`) and then only when the candidate clicks "Record answer" on a speaking item (`web/src/screens/Recorder.tsx:49,152`). The MediaRecorder is created with an audio-only MIME type (`Recorder.tsx:55-56`), so video is previewed but never saved; only audio and an optional "Take a photo" snapshot are uploaded (`Recorder.tsx:65,123`; `web/src/api.ts:128-137`). No screen lists or plays recordings afterwards: Result shows snapshots only (`web/src/screens/Result.tsx:173-179`).
Exact fixes (EN / RU):
- Home notice: "This is practice, not a certificate. The camera and microphone run only while you record a speaking answer, and only your voice is saved. Nothing is proctored, and stopping halfway costs you nothing." / "Это практика, а не сертификат. Камера и микрофон работают только во время записи устного ответа, и сохраняется только голос. Прокторинга нет, а за остановку на середине ничего не будет."
- Landing feature: title "Voice answers, saved with your result", body "The camera preview and microphone run only while you record a speaking answer. Your audio is stored with your run. Nothing is proctored." / "Устные ответы сохраняются" - "Камера и микрофон работают только во время записи устного ответа. Звук хранится вместе с прогоном. Прокторинга нет."
- Result disclosure: "This run was self-administered. The camera preview was on while you recorded your speaking answers, and your voice was saved. This is not a proctored certification..." (RU mirror as above).
- Certificate: replace "The camera was on and the run was recorded." with "Speaking answers were recorded; the camera preview was on."
- Recorder note (`Recorder.tsx:166-168`): "The camera and microphone run only while you record. Your audio is saved with this answer; listen to it before you continue."
Alternative: build the review screen the home notice promises and keep the claims.

### 2. "English and Russian - The interface follows you" is not true yet (High)
`web/src/landing-copy.ts:54` promises it, but the switch exists only for signed-in users: `LanguageButton` (`web/src/App.tsx:41-53`) renders inside `AccountBar` (`App.tsx:60-76`, mounted at `App.tsx:113-115`). The landing nav has only Help and Log in (`web/src/screens/Landing.tsx:13-19`), and Auth has no switch (`web/src/screens/Auth.tsx:40-84`), so a Russian speaker cannot find RU before signing up. Still English-only: Help articles and form (`web/src/screens/Help.tsx:8-24,96-118`), Password (`Password.tsx`), Verify (`Verify.tsx:26-38`), Share labels (`Share.tsx:33-36,47-55`), Certificate labels (`Certificate.tsx:8-17,26,30,50-55`), sidebar footer (`App.tsx:100-104`, visibly English in `replica/clone-screens/S06-home-ru.png`), recorder copy (`Recorder.tsx:152-169`), item buttons/placeholders (`Item.tsx:195,313,328,343,356,381`), error strings (`Attempt.tsx:29,52,58`). Dates use `en-GB` in every language (`Home.tsx:6`, `Certificate.tsx:5`, `Share.tsx:5`); the RU home screenshot shows "12 Dec 2026, 06:14".
Fix: export `LanguageButton` and render it in the landing nav, Auth, and Help nav; or narrow the claim until the sweep is done. Replace the en-GB formatters with a function of `lang`, e.g. `new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })` (move it inside the component to read `lang`). Translate the strings listed above; until then the claim should read "English and Russian - the test flow, results and settings are in both languages."

### 3. Result numbers have no unit, and "copied" is claimed without proof (High)
`web/src/screens/Result.tsx:121-124` renders pills "25 questions answered" and "215 of 250" - a candidate cannot tell that 250 is points; `Result.tsx:187` shows "x/10" with the same gap. Add `'result.points': { en: 'points', ru: 'баллов' }` to `i18n.ts` and render `{total.toFixed(0)} of {items.length * 10} points` / `{total} из {items.length * 10} баллов`.
`Result.tsx:93-99,157`: `share()` sets `shared = true` after `navigator.clipboard?.writeText(...).catch(() => {})`, so "Link ready and copied." (`i18n.ts:117`) appears even when the clipboard failed or is unavailable. Fix: set the copied state only from a resolved `writeText`, and otherwise show "Link created. Copy it below." with the existing Copy link button.

### 4. A blocked camera is a dead end (High)
`web/src/screens/Recorder.tsx:30,105-108` sets state `'denied'`, but the controls only render for `idle | recording | uploading | done` (`Recorder.tsx:152-164`). The error says "...then try again" but there is no Try again button, and it blames both devices even when only the microphone is missing. Fix: render `<button className="btn" onClick={start}>Try again</button>` for `state === 'denied'`; say "Camera or microphone is blocked. Allow it in the address bar, then press Record answer again."

### 5. Help promises an email reply that nothing sends (Medium)
`web/src/screens/Help.tsx:99`: "Got it. A reply goes to {email}. We answer by hand, so give it a day." The server route only inserts the ticket (`server/src/index.ts:692-708`), calls no mailer, and the admin screen has no reply action; mail may not even be configured. Replace with "Message saved. We read every one." or implement the reply. "give it a day" is an invented timing.

### 6. Two landing claims overreach (Medium)
- `landing-copy.ts:53`: "Unlimited retakes - The second run is free too..." contradicts itself. Body -> "Every run is free, and the home screen keeps your best score." / RU "Каждый прогон бесплатный, а главная хранит лучший результат."
- `landing-copy.ts:55`: "delete the account in one confirmed click" - Settings requires opening the confirmation, typing the password, then clicking Delete forever (`Settings.tsx:127-137`). -> "delete the account after confirming your password" / RU "удалить аккаунт, подтвердив пароль". Same sentence at `landing-copy.ts:100` in RU.

### 7. The last action is still called "Next question", and the word gate is hidden (Medium)
`web/src/screens/Item.tsx:379-383` always says "Next question", but on item 25 pressing it submits and navigates to results (`Attempt.tsx:44-47`). Pass `isLast={attempt.item_target === item.position}` from `Attempt.tsx:73` and use `isLast ? t('attempt.finish') : t('attempt.next')`, adding `'attempt.finish': { en: 'Finish and see result', ru: 'Завершить и увидеть результат' }`.
`Item.tsx:62` (and 58-59) enables Next at half of `minWords`, while the only feedback says "aim for at least 40" (`Item.tsx:313,328,343`). Either gate on `minWords` or say "You can continue from 20 words."

### 8. The time estimate differs between screens (Medium)
Hero: "about fifteen minutes" (`landing-copy.ts:31`); home: "takes 15 to 20 minutes" (`i18n.ts:33`); empty state: "The first one takes 15 minutes" (`i18n.ts:53`); setup: "15 to 20 minutes" (`i18n.ts:61`). Use "15-20 minutes" (better: an en dash) on all four and mirror in RU ("15-20 минут").

### 9. Jargon for B2 readers, and one mistranslation (Medium)
"proctored", "self-administered" and "reference test" (`i18n.ts:104,110`, `landing-copy.ts:59`) are exam-industry terms aimed at people taking an English test. Prefer "watched exam", "you took this run on your own, at home", "the official tests". RU uses the transliteration "сабскоры" in the hero (`landing-copy.ts:76`) and "Продукция (письмо + говорение)" for Production (`i18n.ts:133`); use "оценки по навыкам" and "Речевая продукция (письмо + говорение)".

### 10. Small items (Low)
- `web/src/screens/Home.tsx:41` renders "Hello, {name}." as the page h1 - a greeting headline with a trailing period. Use "Your runs" as the heading; the greeting can stay as small muted text or go.
- `web/src/screens/Help.tsx:78` placeholder "Search: score, camera, delete, password..." -> "Search help" (the label is already sr-only "Search help").
- Raw item slugs shown to candidates: "write about photo - B1 - difficulty 2 of 5" (`Item.tsx:101`), "read and select - B1" (`Result.tsx:181`). Map type ids to readable labels and drop the difficulty number.
- `web/index.html:6` title says "...find your level, watch it move"; nothing in the product moves on the score. Use "lektor EDU - a free adaptive English practice test". `i18n.ts:42` "No mail provider here, so:" exposes deployment config; drop it outside dev.

## Claims to confirm with the owner
- "A serious English test runs two hundred dollars or more" (`landing-copy.ts:36`): true for IELTS/TOEFL, not for every test in this category. Name the exams or write "official exams can cost $200 or more".
- "Twenty seconds" for sign-up (`landing-copy.ts:42`): unmeasured; time it or drop the number.
- "only you can open them" (`landing-copy.ts:62`): true only once there is a way to open them (finding 1).

## Top 3 fixes
1. Tell the truth about camera, recording, storage and review in home, landing, result, certificate and recorder copy (EN + RU) - **M** (2-3 h).
2. Make the English/Russian claim real: switch on Landing and Auth, localized dates and untranslated candidate strings, or narrow the claim now - **L** (1-2 days for the full sweep; **S** 1 h for the switch, dates and claim).
3. Close the unit and action gaps: "points" on the result, an honest "link created" state, "Finish and see result" on item 25, and a Try again button after camera denial - **S** (1-2 h).

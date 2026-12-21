# Recon map: Duolingo English Test (web, candidate side)

Scope: the candidate web app - account, buying a test, the adaptive test run with its
19 question types, the scored result with eight subscores, and sending that result to
institutions. The desktop test client, the phone proctoring client and the reviewer
network are named as out of scope, not rebuilt.
For: the owner themself - a free personal project (see decisions.md D01-D08).
Date: 2026-12-12

## Sources

See `sources.md` - 13 rows, every one with a URL. The help center is the backbone:
it lists every feature the product has and every step of the click paths.

## Core loop

Create an account, take the free adaptive practice test, buy a certified test,
take it once under supervision, and get a 10-160 score with eight subscores in
48 hours - then send it to up to 40 institutions.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Marketing home | `/` | pitch, two CTAs (take the test / try the practice test) | hero, CTAs, logo wall | shell only - client rendered |
| S02 | How the test works | `/test` (marketing) | explain the format and the score | step list, score scale graphic | not read - client rendered |
| S03 | Sign up / log in | `/app` -> auth | create the account | email, password, social login | not read - behind auth |
| S04 | Verify your email | after signup | confirm the address | code entry, resend | not read |
| S05 | Reset password | email link | recover the account | email, new password | not read |
| S06 | My Tests dashboard | `/app` left menu -> My Tests | the home of the product: every test you own | sidebar, test cards, status pills, countdown | empty, in progress, certified, uncertified, unofficial |
| S07 | Buy a test | left menu -> Buy a test | choose 1 or a bundle, add faster results | price cards, bundle selector, add-on toggle | default, bundle selected |
| S08 | Checkout | from S07 | pay | card fields, order summary, confirmation | success, declined |
| S09 | Voucher code | checkout or settings | redeem a code | single input, inline error | valid, invalid, used |
| S10 | Payment history | settings -> payments | receipts | table, download | empty, filled |
| S11 | Practice test intro | left menu -> Practice | explain what it is before it starts | 45 min note, start button, rules summary | default |
| S12 | Practice item screen | S11 -> start | the test itself, one item at a time | item shell, timer, audio recorder, webcam frame, Next | not read - needs an account |
| S13 | Practice result | after S12 | estimated range and a nudge to buy | range gauge, subscore hints, CTA | default |
| S14 | Certified test setup | My Tests -> start test | browser checks before the desktop app | camera/mic/speaker checks, network, OS gate | pass, fail per check |
| S15 | Desktop app gate | S14 | install the app that runs the test | download buttons, QR | none / installed |
| S16 | Rules review | desktop app onboarding | consent to the rules | scrollable rules, checkbox, agree | default |
| S17 | Phone pairing | desktop app -> QR | turn the phone into the second camera | QR, 4-digit code, waiting state | waiting, paired, timeout |
| S18 | ID confirm | after S17 | check the name and date of birth read off the ID | editable fields, photo thumbnails | default, correction |
| S19 | Test in progress | desktop app | the adaptive run, ~1h | progress, item, recording indicator | 19 item types |
| S20 | Submitted | end of S19 | results pending | status, expected time, back to My Tests | standard, faster results |
| S21 | Result detail | My Tests -> a certified result | the score, read down the page | overall gauge, 8 subscores, video, Share score | certified, uncertified, unofficial |
| S22 | Share score | S21 -> Share score | choose who receives it | institution type, search, chips, application ID, counter 0/40 | empty search, results, 40 reached, sent |
| S23 | Certificate PDF | S21 -> download | a printable certificate | photo, score, verification ID, QR | default |
| S24 | Settings | left menu -> Settings | email, password, name, delete account | form, danger zone | default, saved, delete confirm |
| S25 | Help and support | footer -> help center, `/hc` form | self-serve answers, ticket | search, article list, form | empty search, results, ticket sent |
| S26 | Verify a score (public) | institution link or test ID | is this certificate real | test ID input, result panel | valid, unknown ID |
| S27 | Institution directory | public partner list | which schools accept it | search, country filter, list | empty, filtered |

Count: 27 screens. S12 and S19 are one shell each with 19 variants.

## Flows

```
F01 Sign up and take the free practice test
    S01 -> S03 -> S04 -> S06 -> S11 -> S12 (x30-40 items) -> S13
    happy path clicks: 6 before the test starts
    edge: no microphone permission, abandoned mid-test, repeat attempt

F02 Buy a certified test
    S06 -> S07 -> S08 -> confirmation -> S06 (card now says 1 test available)
    happy path clicks: 5
    edge: voucher applied, decline, bundle of 3, faster results added

F03 Take the certified test
    S06 -> S14 -> S15 -> S16 -> S17 -> S18 -> S19 -> S20
    edge: camera fails, phone never pairs, app not installed, quit mid-test

F04 Get and read the result
    S06 (status flips) -> S21
    edge: uncertified, unofficial (institutional use only), 12h vs 48h

F05 Send the result to institutions
    S21 -> S22 -> type -> search -> select -> application ID -> send -> confirmation
    happy path clicks: 7
    edge: 40 cap reached, institution not found, application ID required but empty, send twice

F06 Download the certificate
    S21 -> S23

F07 Redeem a voucher
    S07 -> S09 -> price updates -> S08
    edge: expired, already used, stacked coupons

F08 An institution verifies a score
    S26 -> enter test ID -> valid or unknown

F09 Account housekeeping
    S24 -> change email -> confirm, or delete account -> confirm
```

Nine flows. The one to beat is F01-F05 end to end: 40 items, one payment, one share.

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | primary, secondary, ghost, danger | default, hover, focus, disabled, loading | all |
| Text input | single line, password | default, focus, error, disabled | S03, S08, S22, S24 |
| Code input | 4 or 6 boxes | empty, partial, complete, wrong | S04, S17 |
| Sidebar nav | expanded | item active, item locked | S06, S24 |
| Test card | owned, used, in progress | empty, countdown, certified, uncertified | S06 |
| Status pill | neutral, info, success, warning, danger | - | S06, S20, S21 |
| Price card | single, bundle | default, selected | S07 |
| Order summary | with add-ons | default, discount applied | S08 |
| Item shell | per question type (19) | loading, answering, recording, submitted | S12, S19 |
| Audio recorder | press to record | idle, recording, recorded, playing, permission denied | S12, S19 |
| Webcam frame | square preview | off, live, captured | S12, S19 |
| Progress bar | linear | - | S12, S19 |
| Score gauge | full, compact | - | S13, S21 |
| Subscore bar | individual, integrated | - | S21 |
| Institution picker | search + checkbox list | empty, results, selected, capped at 40 | S22 |
| Modal | confirm, form | default, busy | S22, S24 |
| Toast | success, error | - | most |
| Empty state | with CTA, without | - | S06, S10, S22 |

## Inferred data model

```
User        id, email, password_hash, full_name, date_of_birth, country, created_at, suspended_at
            evidence: S03, S18, S24; help articles on password and account deletion
            confidence: high

Purchase    id, user_id, kind (single | bundle_2 | bundle_3), tests_granted, tests_used,
            amount_cents, currency, faster_results bool, voucher_id, payment_ref, created_at
            evidence: S07, S08; "up to 3 tests", bundles article, faster results article
            confidence: high

Voucher     code, kind (percent | fixed), value, partner, max_uses, used_count, expires_at
            evidence: voucher and coupon articles
            confidence: medium - stacking rules are guesswork

Attempt     id, user_id, purchase_id null for practice, mode (practice | certified),
            started_at, submitted_at, status (in_progress | submitted | scored |
            certified | uncertified | unofficial), device, duration_ms
            evidence: S06, S19, S20; Test Validity articles
            confidence: high

Item        id, type (one of 19), prompt, media_url, difficulty_b, rubric, answer_key, bank
            evidence: the 21 test-structure articles
            confidence: high for the fields, guess for difficulty_b

AttemptItem attempt_id, item_id, position, difficulty_served, response_text,
            response_audio_url, response_image_url, time_ms, points
            evidence: adaptive per-answer difficulty; S12, S19
            confidence: medium - the adaptive step is inferred, not observed

Score       attempt_id, overall, reading, writing, speaking, listening, literacy,
            comprehension, conversation, production, engine_version, computed_at
            evidence: the July 2024 subscore article gives the arithmetic exactly
            confidence: high

Certificate attempt_id, verification_id, pdf_url, issued_at
            evidence: certificate article; S23
            confidence: medium - exact ID format is unknown

Institution id, name, country, type (university | secondary | other), needs_application_id
            evidence: S22 flow, S27 directory
            confidence: high

ShareRequest attempt_id, institution_id, application_id, sent_at, status
            evidence: the share article, 40-institution cap
            confidence: high

SupportTicket id, user_id, subject, body, locale, status
            evidence: S25, Submit a request
            confidence: medium
```

Relationships: User 1-n Purchase 1-n Attempt; Attempt 1-n AttemptItem n-1 Item;
Attempt 1-1 Score, 1-0..1 Certificate; Attempt 1-n ShareRequest n-1 Institution.

## Feature matrix

See `features.csv`. 67 rows: 28 must, 28 should, 5 could, 6 skip.

## Out of scope (cannot or should not be cloned)

- The calibrated item bank: licensed content, and the whole point of the product.
- The IRT calibration data: built on millions of real responses.
- The desktop client's lock-down (fullscreen, window-switch detection, cursor confinement,
  device bans) and the phone's room and ear scans: native apps plus a security team.
- ID document verification: a third-party vendor with a KYC contract.
- Human proctoring review and the certification decision: a reviewer network, not code.
- AI behavioural proctoring models.
- The institution partner network and its admissions integrations.

A browser clone can run the same flow with honest, visible supervision - camera on,
screen shared, recording stored - and say so on the result. That is the line we hold.

## Size

Screens 27, flows 9, entities 11. Hard parts: adaptive item selection, automatic
scoring of speech and writing, in-browser audio and webcam capture, the institution
directory and its search, certificate PDF generation.
Size: L for the candidate web app with a reduced item bank and a simple adaptive
rule. XL if you also wanted the proctoring parity - do not.
## Scope update (2026-12-12, after the 52 answers)

Four decisions changed the map above; nothing was deleted, so the record stays honest.

- **Free for the owner** (D01, D08). S07 Buy, S08 Checkout, S09 Voucher, S10 Payment history are
  not built. S06 My Tests keeps only the results half of its job and becomes S06 Attempts.
- **Institution portal out** (D52). S26 Verify and S27 Directory are not built; F05 becomes
  *share by public link* (S22 becomes a link dialog, plus a public S25b share page that was not in
  the original). The recon counts stay 27 screens; 6 of them are now marked skipped.
- **All 19 item types in** (D09), 25 items per attempt (D11).
- **Full admin** (D12) adds two screens the original does not have: S28 Item bank and S29 Attempts
  and scoring queue. They are additions, `original = no`, and do not count toward parity.


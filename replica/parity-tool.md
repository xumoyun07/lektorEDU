## Parity: 76.3 / 100

features 88.9  (51 counted, must-haves 24 of 26 done)
layout   25.8  (2 screens compared)

Not shippable yet: 2 must-have features are not done.

## By area, weakest first
- localisation                   0.0  (1 features)
- supervision                    0.0  (1 features)
- sharing                       50.0  (1 features)
- notifications                 50.0  (1 features)
- marketing                     50.0  (1 features)
- results                       80.0  (4 features)
- scoring                       80.0  (5 features)
- test runtime                  81.8  (4 features)
- onboarding                    92.3  (5 features)
- shell                        100.0  (1 features)
- practice                     100.0  (3 features)
- question types               100.0  (19 features)
- media                        100.0  (2 features)
- support                      100.0  (1 features)
- admin                        100.0  (2 features)

## Missing, in build order
- [must] scoring: Automated scoring of spoken answers, partial  (browser transcript goes through the same model path; duration only when there is no transcript)
- [must] scoring: Automated scoring of written answers, partial  (DeepSeek then Gemini when a key is set, cached in SQL; offline rubric otherwise)
- [should] supervision: Camera snapshot every 30 seconds, no  (we store fewer frames, visibly)
- [should] test runtime: Full-screen single-window lock during the test, no  (the desktop app enforces it; a browser can only approximate)
- [should] marketing: Marketing site: home, test, institutions, prepare pages, partial  (one landing page at / with hero, problem, steps, features, FAQ and CTA; no institutions or prepare pages)
- [should] notifications: Email notifications: receipt, result ready, share sent, partial  (result ready and share sent, through Resend or the local file outbox; receipts do not exist in a free product)
- [should] onboarding: Account settings: email / password change, partial  (name, country, locale and password change; changing the email address itself is not wired)
- [should] results: Recorded session video attached to the result, partial  (per-answer audio, no session video)
- [should] results: Test status tracking with a results-in-48h countdown, partial  (a scoring state with "ready in under a minute"; no countdown because ours is not a 48 hour queue)
- [should] sharing: Certificate PDF with photo and verification ID, partial  (a print-ready page with the verification code that the browser turns into a PDF; no photo and no server-side PDF)
- [could] localisation: Product UI in 20+ languages, no  (the help center ships 20+ locales; the app UI is the product's own choice)

## Left out on purpose (not scored)
- Buy a single certified test: free product, no billing at all (D08, D36-40)
- Buy a bundle of 2 or 3 tests at a lower unit price: free product, no billing at all (D08, D36-40)
- Apply a voucher code at checkout: free product, no billing at all (D08, D36-40)
- Stackable coupons and cumulative bulk pricing: free product, no billing at all (D08, D36-40)
- Faster results add-on: 48h to 12h: free product, no billing at all (D08, D36-40)
- Card payment through a hosted checkout: free product, no billing at all (D08, D36-40)
- Regional payment methods and availability rules: free product, no billing at all (D08, D36-40)
- Refund request flow: free product, no billing at all (D08, D36-40)
- Payment history and receipts: free product, no billing at all (D08, D36-40)
- Share a result: institution type, search, up to 40, application ID: no institution portal by decision D52; replaced by a public link
- Institution-side score lookup by test ID: institution side is out of scope (D52)
- Public institution directory / partner search: institution side is out of scope (D52)
- ID verification: phone QR, 4-digit code, face and ID photos: third-party identity vendor plus a native phone client
- 360-degree room scan and ear scan through the phone: requires a native second-camera client
- Human proctoring review and the certification decision: the reviewer network is the asset, not a feature we can build
- AI behavioural proctoring flags (gaze, second person, screen share): proprietary models
- Account suspension and test-invalidation workflow: no proctoring, so nothing to suspend
- The calibrated question item bank: licensed proprietary content - we write our own items
- The item-calibration data and IRT parameters: research asset built on millions of responses

## Yours, not in the original (not scored)
- Interface language switch EN / RU
- Public share link with a social card
- Self-administered disclosure on every result
- LLM item drafting from a prompt template
- PWA install and offline shell

## Screens
- replica/clone-screens/S00-landing-mobile.png  20.6
- replica/clone-screens/S00-landing-1440.png  31.0

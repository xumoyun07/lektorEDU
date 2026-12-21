# Parity: lektor EDU vs Duolingo English Test (candidate web)

Updated 2026-12-12, after the landing page, the help centre, the sidebar, the still capture and the status line.

| | score |
| --- | --- |
| **Overall** (80% features + 20% layout) | **76.3 / 100** |
| Features | 88.9 - 24 of 26 must-haves done |
| Layout | 25.8 - 2 screens compared |

## What is compared, and what still cannot be

Layout is measured on the one pair that shares a job: our **landing page** against the original's **marketing
home**, at 1440x900 and 390x844. Everything else in their product is behind a login this pack will not create.

| pair | viewport | before | now |
| --- | --- | --- | --- |
| landing vs their home | 1440x900 | 11.0 | **31.0** |
| landing vs their home | 390x844 | 10.7 | **20.6** |

![diff](Z:/training/det-clone/replica/diffs/S00-landing.png)

31 is still "different", and honestly so: their hero pairs a headline with a large illustration and a wall of
university logos, ours pairs a headline with a screenshot of the product and puts the logos nowhere. Navigation,
section rhythm, a centred call to action and a footer now line up; the illustration and the university wall do not,
and should not - one is their trade dress, the other is proof we have not earned.

The earlier login-vs-home comparison is kept in `replica/diffs/S03-login*.json` as a record of what the gap
looked like before the landing existed.

## Features, weakest first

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

## Behaviour diff

| flow | original | clone | call |
| --- | --- | --- | --- |
| Sign up | SIGN UP -> form -> verify mail -> login | one form, signed in at once | fewer clicks |
| Practice run | free after signup, desktop app | free after signup, in the browser | keep, stated everywhere |
| Sitting the test | desktop client, phone camera, ID and room scans | browser, camera preview, still capture | keep |
| Result | 10-160 with eight subscores, 48 hours | same arithmetic, seconds | keep |
| Help | a Zendesk help centre with 200+ articles | 15 answers with a live search and a ticket form | narrower, honest |
| Sharing | 40 institutions, admissions network | public link with a verification code | keep |

## Verdict

**Not shippable**, by two must-haves, both honest partials: writing and speaking scoring without a model key
(the offline rubric fills in), and the results status (a scoring state instead of a 48 hour countdown, because
ours is not a 48 hour queue).

## Top five next

1. **Make the model path the default** - put a key in `.env`, flip the default, keep the rubric as the fallback.
2. **Recording retention** - the 30 day cleanup job is described in the architecture and not written.
3. **Admin: create from the item bank in bulk** - the form takes one item; a batch import would fill the bank.
4. **Landing in Russian** - the product is bilingual, the pitch is not.
5. **A second diff pass** - capture their practice and result screens with you, logged in, and compare screen
   for screen instead of landing for landing.

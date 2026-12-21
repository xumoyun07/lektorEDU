# Sources: Duolingo English Test

Read on 2026-12-12. Public pages only; no account, no login, no scraping loop.
The marketing site (englishtest.duolingo.com) is a JavaScript app and returns
an empty shell to a plain fetch, so the help center carries the weight here.

| # | source | URL | what it gives you |
| --- | --- | --- | --- |
| 1 | Help center index | https://testcenter.zendesk.com/hc/en-us | the whole feature surface, grouped: test structure, rules, taking the test, results, sharing, payments, privacy, subscores |
| 2 | Test Structure | https://testcenter.zendesk.com/hc/en-us/articles/39104891663245-Test-Structure | the 3-phase setup, the adaptive engine, the ~1 hour length |
| 3 | Question types (21 articles) | https://testcenter.zendesk.com/hc/en-us/sections/39104552844557-Test-Structure-and-Questions | the complete item-type list: read, listen, write, speak, interactive |
| 4 | Test Policies, Rules, Requirements | https://testcenter.zendesk.com/hc/en-us/articles/360052828331-Test-Policies-Rules-and-Requirements | what is banned during the test; the source of the lock-down requirements |
| 5 | Practice Test | https://testcenter.zendesk.com/hc/en-us/articles/360011076591-The-Practice-Test-Prepare-to-take-the-Duolingo-English-Test-and-estimate-your-score | free, unlimited, ~45 min, same adaptive engine, estimated range |
| 6 | Subscore Update, July 2024 | https://testcenter.zendesk.com/hc/en-us/articles/26438481805837-Subscore-Update-July-2024 | 4 individual + 4 integrated subscores, and how they average into the overall |
| 7 | Faster results | https://testcenter.zendesk.com/hc/en-us/articles/4481085600269-What-are-faster-results-When-will-my-results-be-available | 48h becomes 12h, paid add-on, non-refundable |
| 8 | Sending results to institutions | https://testcenter.zendesk.com/hc/en-us/articles/360010869252-How-do-I-send-my-Duolingo-English-Test-results-to-institutions | the exact click path: My Tests -> Share Score -> type -> search -> application ID -> send, 40 max |
| 9 | ID Verification Process | https://testcenter.zendesk.com/hc/en-us/articles/37648936717581-ID-Verification-Process | QR + 4-digit code + face and ID photos on the phone |
| 10 | DET mobile app | https://testcenter.zendesk.com/hc/en-us/articles/41079496058125-What-is-the-DET-mobile-app | the phone is the second camera; the desktop app runs the test |
| 11 | Payments section | https://testcenter.zendesk.com/hc/en-us/sections/360001860611-Payments | bundles, vouchers, coupons, refunds, regional availability |
| 12 | Test Validity section | https://testcenter.zendesk.com/hc/en-us/sections/360001972972-Test-Validity | ear scan, room scan, account suspension - what gets a test invalidated |
| 13 | Pricing page | https://englishtest.duolingo.com/pricing | USD 70 for a single test, USD 65 inside a package, USD 50 floor at volume. Client rendered, so read from a live search snippet plus two independent comparisons (witprep.com/duolingo-vs-toefl-price, actualfluency.com) - treat the exact figure as unverified until someone opens the page |

## Not available to us

- The candidate account area (`/app`), checkout and results pages: all behind a login we do not have.
- The marketing site's copy: client-rendered, so a fetch returns only the title.
- Screenshots of the test UI: none public beyond the marketing site's own imagery.

To fill the gaps: the user's own account, run together, screen by screen. That is
`replica/screens/` and the missing `states seen` column entries.


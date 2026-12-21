# Landing page: lektor EDU

Read with `brand.md` and the product screenshots. Built at `/` in the app.

**No pricing section.** The product is free with no plans, so a price table would be fiction.
**No store listing.** No App Store or Play build (D46); `listing.py` has nothing to lint.
**No proof section.** No testimonials, no user counts, no logos of universities we have not spoken to.
An empty proof section is better than an invented one.

## 1. Hero

Headline: **Find out where your English actually is.**
Sub: 25 adaptive questions, a score from 10 to 160 with eight subscores, in about fifteen minutes.
Free, no appointment, nobody watching.
Button: **Start a free run** (secondary: *See how it works*, which scrolls to step 2).
Right: the real result screen, not a mockup.

## 2. The problem

Two things people say about the big tests, paraphrased:

- **It costs a month of rent to find out.** A serious English test runs 200 dollars or more, and you
  buy it before you know whether you are close.
- **It is a whole day.** Book a slot, travel to the centre, sit in a room with a stranger watching,
  and wait days for a number.

Both are true and neither is necessary if all you want is to know where you stand today.

## 3. How it works

1. **Sign up.** Email and a password, twenty seconds, no card.
2. **Answer 25 questions.** Reading, listening, writing and speaking. The difficulty follows your
   answers, so it finds your edge in a quarter of the time a fixed test needs.
3. **Read your result.** 10 to 160, plus eight subscores, the same arithmetic the big tests publish.
   Share a link if you want to.

## 4. Features, in the order they matter

| feature | what it does for you |
| --- | --- |
| Adaptive difficulty | a hard question means the last one went well; you are not answering 40 easy ones to find your level |
| Eight subscores | reading, writing, speaking, listening, plus literacy, comprehension, conversation and production, so you know what to work on |
| Scored by a model | written and spoken answers go to an LLM with a published rubric, not to a keyword counter |
| Camera on, honestly | the run is recorded and it is yours; nothing is proctored and the result says so |
| Share link with a code | a verification code on the certificate, so a link in a CV can be checked |
| Unlimited retakes | a second run is free, and the home screen shows your best |
| English and Russian | the interface follows you; the test itself is in English, obviously |
| Your data is yours | export everything as JSON, delete the account in one confirmed click |

## 5. FAQ

- **Is this an official certificate?** No. It is a practice estimate with a published method. No
  university accepts it and none should.
- **Why is it free?** Because it runs on one machine and no one is paying for proctoring. There is no
  paid tier hiding behind this one.
- **Do I need a camera?** For the speaking questions, yes. Everything else works without one.
- **What happens to my recordings?** They stay on the server, only you can hear them, and deleting the
  account deletes them.
- **How close is it to a real test?** The item types and the score arithmetic follow the public format.
  The calibration behind any commercial test is not something an outsider can reproduce, and we say so.

## 6. Final call

**Fifteen minutes. No card. Find out where you are.** Button: *Start a free run*.

## Notes for the build

- Every number on this page must exist in the app: 25 questions, 10-160, eight subscores, 15 minutes.
- The screenshot is `web/public/img/product-result.png`, taken from this build.
- The disclaimer line goes in the footer: not affiliated with, endorsed by, or connected to Duolingo.
- Copy is written fresh; nothing is paraphrased from the original's own marketing.

